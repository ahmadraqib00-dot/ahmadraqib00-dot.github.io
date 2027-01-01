import { createClient } from "npm:@supabase/supabase-js@2";
import { Chess } from "npm:chess.js@1.0.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) return json({ error: "AUTH_REQUIRED" }, 401);
    const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return json({ error: "INVALID_SESSION" }, 401);
    const admin = createClient(url, service);
    const body = await req.json();
    const action = String(body.action || "");

    if (action === "matchmake") {\n      const { data, error } = await admin.rpc("royal_matchmake_chess", { p_user_id: user.id });\n      if (error) throw error;\n      return json(data);\n    }\n\n    if (action === "cancel_matchmaking") {\n      const { data, error } = await admin.rpc("royal_cancel_chess_matchmaking", { p_user_id: user.id });\n      if (error) throw error;\n      return json({ ok: true, cancelled: data });\n    }\n\n    if (action === "create") {
      const code = crypto.randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase();
      const { data, error } = await admin.from("royal_chess_rooms").insert({
        code, white_player: user.id, status: "waiting"
      }).select("id,code,status,fen,pgn,version,white_player,black_player").single();
      if (error) throw error;
      return json({ room: data, color: "w" });
    }

    if (action === "join") {
      const code = String(body.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (code.length !== 6) return json({ error: "INVALID_ROOM_CODE" }, 400);
      const { data: room, error: readError } = await admin.from("royal_chess_rooms")
        .select("*").eq("code", code).maybeSingle();
      if (readError) throw readError;
      if (!room) return json({ error: "ROOM_NOT_FOUND" }, 404);
      if (room.white_player === user.id) return json({ error: "CANNOT_JOIN_OWN_ROOM" }, 409);
      if (room.status !== "waiting" || room.black_player) return json({ error: "ROOM_FULL" }, 409);
      const { data: joined, error } = await admin.from("royal_chess_rooms")
        .update({ black_player: user.id, status: "active", updated_at: new Date().toISOString() })
        .eq("id", room.id).eq("status", "waiting").is("black_player", null)
        .select("id,code,status,fen,pgn,version,white_player,black_player").maybeSingle();
      if (error) throw error;
      if (!joined) return json({ error: "ROOM_JUST_FILLED" }, 409);
      return json({ room: joined, color: "b" });
    }

    const roomId = String(body.room_id || "");
    if (!roomId) return json({ error: "ROOM_ID_REQUIRED" }, 400);
    const { data: room, error: roomError } = await admin.from("royal_chess_rooms")
      .select("*").eq("id", roomId).maybeSingle();
    if (roomError) throw roomError;
    if (!room) return json({ error: "ROOM_NOT_FOUND" }, 404);
    const color = room.white_player === user.id ? "w" : room.black_player === user.id ? "b" : null;
    if (!color) return json({ error: "NOT_A_PLAYER" }, 403);

    if (action === "state") {
      return json({ room: {
        id: room.id, code: room.code, status: room.status, fen: room.fen, pgn: room.pgn,
        version: room.version, white_player: room.white_player, black_player: room.black_player,
        winner_id: room.winner_id, result: room.result
      }, color });
    }

    if (action === "move") {
      if (room.status !== "active" || !room.black_player) return json({ error: "GAME_NOT_ACTIVE" }, 409);
      if (room.fen.split(" ")[1] !== color) return json({ error: "NOT_YOUR_TURN" }, 409);
      const chess = new Chess(room.fen);
      let move;
      try { move = chess.move({ from: String(body.from || ""), to: String(body.to || ""), promotion: body.promotion || "q" }); }
      catch { move = null; }
      if (!move) return json({ error: "ILLEGAL_MOVE" }, 400);
      const nextVersion = room.version + 1;
      const { data: saved, error: saveError } = await admin.from("royal_chess_rooms")
        .update({ fen: chess.fen(), pgn: chess.pgn(), version: nextVersion, updated_at: new Date().toISOString() })
        .eq("id", room.id).eq("version", room.version).eq("status", "active")
        .select("id,code,status,fen,pgn,version,white_player,black_player").maybeSingle();
      if (saveError) throw saveError;
      if (!saved) return json({ error: "MOVE_CONFLICT_REFRESH_AND_RETRY" }, 409);

      if (chess.isGameOver()) {
        const result = chess.isCheckmate()
          ? (chess.turn() === "w" ? "black_win" : "white_win")
          : "draw";
        const winner = result === "white_win" ? room.white_player : result === "black_win" ? room.black_player : null;
        const { error: settleError } = await admin.rpc("royal_finalize_chess_match", {
          p_room_id: room.id, p_expected_version: nextVersion,
          p_winner_user_id: winner, p_result: result
        });
        if (settleError) throw settleError;
      }
      return json({ ok: true, version: nextVersion });
    }

    if (action === "resign") {
      if (room.status !== "active" || !room.black_player) return json({ error: "GAME_NOT_ACTIVE" }, 409);
      const result = color === "w" ? "black_win" : "white_win";
      const winner = color === "w" ? room.black_player : room.white_player;
      const { error } = await admin.rpc("royal_finalize_chess_match", {
        p_room_id: room.id, p_expected_version: room.version,
        p_winner_user_id: winner, p_result: result
      });
      if (error) throw error;
      return json({ ok: true, result });
    }
    return json({ error: "UNKNOWN_ACTION" }, 400);
  } catch (e) {
    console.error("royal-chess-online:", e);
    return json({ error: e?.message || "SERVER_ERROR" }, 500);
  }
});
