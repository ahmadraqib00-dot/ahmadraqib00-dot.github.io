
import { createClient } from "npm:@supabase/supabase-js@2";
import { Chess } from "npm:chess.js@1.0.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization") || "";

    if (!authHeader.startsWith("Bearer ")) {
      return json({ error: "AUTH_REQUIRED" }, 401);
    }

    const userClient = createClient(url, anon, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } =
      await userClient.auth.getUser();

    if (authError || !user) return json({ error: "INVALID_SESSION" }, 401);

    const admin = createClient(url, service);
    const body = await req.json();
    const action = String(body.action || "");

    if (action === "username_set") {
      const username = String(body.username || "").trim();

      if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
        return json({ error: "USERNAME_FORMAT" }, 400);
      }

      const { data: existing, error: findError } = await admin
        .from("royal_player_profiles")
        .select("user_id")
        .ilike("username", username)
        .maybeSingle();

      if (findError) throw findError;
      if (existing && existing.user_id !== user.id) {
        return json({ error: "USERNAME_TAKEN" }, 409);
      }

      const { error } = await admin.from("royal_player_profiles").upsert({
        user_id: user.id,
        username,
        updated_at: new Date().toISOString(),
      });

      if (error) throw error;
      return json({ ok: true, username });
    }

    if (action === "friend_search") {
      const username = String(body.username || "").trim();

      if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
        return json({ error: "USERNAME_FORMAT" }, 400);
      }

      const { data, error } = await admin
        .from("royal_player_profiles")
        .select("user_id,username")
        .ilike("username", username)
        .neq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return json({ player: data || null });
    }

    if (action === "friend_request") {
      const target = String(body.user_id || "");
      if (!target || target === user.id) {
        return json({ error: "INVALID_FRIEND" }, 400);
      }

      const { data: profile, error: pe } = await admin
        .from("royal_player_profiles")
        .select("user_id")
        .eq("user_id", target)
        .maybeSingle();

      if (pe) throw pe;
      if (!profile) return json({ error: "PLAYER_NOT_FOUND" }, 404);

      const { data: prior, error: qe } = await admin
        .from("royal_friendships")
        .select("*")
        .or(
          `and(requester_id.eq.${user.id},addressee_id.eq.${target}),and(requester_id.eq.${target},addressee_id.eq.${user.id})`
        )
        .maybeSingle();

      if (qe) throw qe;
      if (prior?.status === "accepted") {
        return json({ ok: true, status: "accepted" });
      }

      if (prior?.requester_id === target) {
        const { error } = await admin
          .from("royal_friendships")
          .update({
            status: "accepted",
            updated_at: new Date().toISOString(),
          })
          .eq("id", prior.id);

        if (error) throw error;
        return json({ ok: true, status: "accepted" });
      }

      if (!prior) {
        const { error } = await admin.from("royal_friendships").insert({
          requester_id: user.id,
          addressee_id: target,
        });

        if (error) throw error;
      }

      return json({ ok: true, status: "pending" });
    }

    if (action === "friends_list") {
      const { data: me, error: meError } = await admin
        .from("royal_player_profiles")
        .select("username")
        .eq("user_id", user.id)
        .maybeSingle();

      if (meError) throw meError;

      const { data: rows, error } = await admin
        .from("royal_friendships")
        .select("id,requester_id,addressee_id,status,created_at")
        .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const ids = [
        ...new Set(
          (rows || [])
            .flatMap((r: any) => [r.requester_id, r.addressee_id])
            .filter((id: string) => id !== user.id)
        ),
      ];

      const [
        { data: profiles, error: pe },
        { data: invites, error: ie },
      ] = await Promise.all([
        ids.length
          ? admin.from("royal_player_profiles")
              .select("user_id,username")
              .in("user_id", ids)
          : Promise.resolve({ data: [], error: null } as any),

        admin.from("royal_chess_invites")
          .select("id,room_id,sender_id,recipient_id,status,created_at")
          .eq("recipient_id", user.id)
          .eq("status", "pending")
          .order("created_at", { ascending: false }),
      ]);

      if (pe) throw pe;
      if (ie) throw ie;

      return json({
        my_username: me?.username || null,
        friends: (rows || []).map((r: any) => ({
          ...r,
          player: (profiles || []).find(
            (x: any) =>
              x.user_id ===
              (r.requester_id === user.id
                ? r.addressee_id
                : r.requester_id)
          ) || null,
        })),
        invites: invites || [],
      });
    }

    if (action === "friend_invite") {
      const target = String(body.user_id || "");

      if (!target || target === user.id) {
        return json({ error: "INVALID_FRIEND" }, 400);
      }

      const { data: friendship, error: fe } = await admin
        .from("royal_friendships")
        .select("id")
        .eq("status", "accepted")
        .or(
          `and(requester_id.eq.${user.id},addressee_id.eq.${target}),and(requester_id.eq.${target},addressee_id.eq.${user.id})`
        )
        .maybeSingle();

      if (fe) throw fe;
      if (!friendship) return json({ error: "NOT_FRIENDS" }, 403);

      const code = crypto.randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase();

      const { data: room, error: re } = await admin
        .from("royal_chess_rooms")
        .insert({
          code,
          white_player: user.id,
          status: "waiting",
        })
        .select("id")
        .single();

      if (re) throw re;

      const { data: invite, error: ie } = await admin
        .from("royal_chess_invites")
        .insert({
          room_id: room.id,
          sender_id: user.id,
          recipient_id: target,
        })
        .select("id")
        .single();

      if (ie) throw ie;
      return json({ ok: true, invite_id: invite.id });
    }

    if (action === "friend_invite_accept") {
      const inviteId = String(body.invite_id || "");

      const { data: invite, error: ie } = await admin
        .from("royal_chess_invites")
        .select("*")
        .eq("id", inviteId)
        .eq("recipient_id", user.id)
        .eq("status", "pending")
        .maybeSingle();

      if (ie) throw ie;
      if (!invite) return json({ error: "INVITE_NOT_FOUND" }, 404);

      const { data: room, error: re } = await admin
        .from("royal_chess_rooms")
        .update({
          black_player: user.id,
          status: "active",
          updated_at: new Date().toISOString(),
        })
        .eq("id", invite.room_id)
        .eq("status", "waiting")
        .is("black_player", null)
        .select("id,code,status,fen,pgn,version,white_player,black_player")
        .maybeSingle();

      if (re) throw re;
      if (!room) return json({ error: "ROOM_NOT_AVAILABLE" }, 409);

      const { error } = await admin
        .from("royal_chess_invites")
        .update({ status: "accepted" })
        .eq("id", invite.id);

      if (error) throw error;
      return json({ room, color: "b" });
    }

    if (action === "friend_invite_decline") {
      const { error } = await admin
        .from("royal_chess_invites")
        .update({ status: "declined" })
        .eq("id", String(body.invite_id || ""))
        .eq("recipient_id", user.id)
        .eq("status", "pending");

      if (error) throw error;
      return json({ ok: true });
    }

    if (action === "matchmake") {
      const { data, error } = await admin.rpc(
        "royal_matchmake_chess",
        { p_user_id: user.id }
      );

      if (error) throw error;
      return json(data);
    }

    if (action === "match_ack") {
      const roomId = String(body.room_id || "");
      if (!roomId) return json({ error: "ROOM_ID_REQUIRED" }, 400);
      const { data, error } = await admin.rpc("royal_ack_chess_match", {
        p_user_id: user.id,
        p_room_id: roomId,
      });
      if (error) throw error;
      return json({ ok: true, acknowledged: !!data });
    }

    if (action === "cancel_matchmaking") {
      const { data, error } = await admin.rpc(
        "royal_cancel_chess_matchmaking",
        { p_user_id: user.id }
      );

      if (error) throw error;
      return json({ ok: true, cancelled: data });
    }

    if (action === "create") {
      const code = crypto.randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase();

      const { data, error } = await admin
        .from("royal_chess_rooms")
        .insert({
          code,
          white_player: user.id,
          status: "waiting",
        })
        .select("id,code,status,fen,pgn,version,white_player,black_player")
        .single();

      if (error) throw error;
      return json({ room: data, color: "w" });
    }

    if (action === "join") {
      const code = String(body.code || "")
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "");

      if (code.length !== 6) return json({ error: "INVALID_ROOM_CODE" }, 400);

      const { data: room, error: readError } = await admin
        .from("royal_chess_rooms")
        .select("*")
        .eq("code", code)
        .maybeSingle();

      if (readError) throw readError;
      if (!room) return json({ error: "ROOM_NOT_FOUND" }, 404);
      if (room.white_player === user.id) {
        return json({ error: "CANNOT_JOIN_OWN_ROOM" }, 409);
      }
      if (room.status !== "waiting" || room.black_player) {
        return json({ error: "ROOM_FULL" }, 409);
      }

      const { data: joined, error } = await admin
        .from("royal_chess_rooms")
        .update({
          black_player: user.id,
          status: "active",
          updated_at: new Date().toISOString(),
        })
        .eq("id", room.id)
        .eq("status", "waiting")
        .is("black_player", null)
        .select("id,code,status,fen,pgn,version,white_player,black_player")
        .maybeSingle();

      if (error) throw error;
      if (!joined) return json({ error: "ROOM_JUST_FILLED" }, 409);
      return json({ room: joined, color: "b" });
    }

    const roomId = String(body.room_id || "");
    if (!roomId) return json({ error: "ROOM_ID_REQUIRED" }, 400);

    const { data: room, error: roomError } = await admin
      .from("royal_chess_rooms")
      .select("*")
      .eq("id", roomId)
      .maybeSingle();

    if (roomError) throw roomError;
    if (!room) return json({ error: "ROOM_NOT_FOUND" }, 404);

    const color =
      room.white_player === user.id
        ? "w"
        : room.black_player === user.id
        ? "b"
        : null;

    if (!color) return json({ error: "NOT_A_PLAYER" }, 403);

    if (action === "state") {
      return json({
        room: {
          id: room.id,
          code: room.code,
          status: room.status,
          fen: room.fen,
          pgn: room.pgn,
          version: room.version,
          white_player: room.white_player,
          black_player: room.black_player,
          winner_id: room.winner_id,
          result: room.result,
        },
        color,
      });
    }

    if (action === "move") {
      if (room.status !== "active" || !room.black_player) {
        return json({ error: "GAME_NOT_ACTIVE" }, 409);
      }

      if (room.fen.split(" ")[1] !== color) {
        return json({ error: "NOT_YOUR_TURN" }, 409);
      }

      const chess = new Chess(room.fen);
      let move;

      try {
        move = chess.move({
          from: String(body.from || ""),
          to: String(body.to || ""),
          promotion: body.promotion || "q",
        });
      } catch {
        move = null;
      }

      if (!move) return json({ error: "ILLEGAL_MOVE" }, 400);

      const nextVersion = room.version + 1;

      const { data: saved, error: saveError } = await admin
        .from("royal_chess_rooms")
        .update({
          fen: chess.fen(),
          pgn: chess.pgn(),
          version: nextVersion,
          updated_at: new Date().toISOString(),
        })
        .eq("id", room.id)
        .eq("version", room.version)
        .eq("status", "active")
        .select("id,code,status,fen,pgn,version,white_player,black_player")
        .maybeSingle();

      if (saveError) throw saveError;
      if (!saved) {
        return json({ error: "MOVE_CONFLICT_REFRESH_AND_RETRY" }, 409);
      }

      if (chess.isGameOver()) {
        const result = chess.isCheckmate()
          ? (chess.turn() === "w" ? "black_win" : "white_win")
          : "draw";

        const winner =
          result === "white_win"
            ? room.white_player
            : result === "black_win"
            ? room.black_player
            : null;

        const { error: settleError } = await admin.rpc(
          "royal_finalize_chess_match",
          {
            p_room_id: room.id,
            p_expected_version: nextVersion,
            p_winner_user_id: winner,
            p_result: result,
          }
        );

        if (settleError) throw settleError;
      }

      return json({ ok: true, version: nextVersion });
    }

    if (action === "resign") {
      if (room.status !== "active" || !room.black_player) {
        return json({ error: "GAME_NOT_ACTIVE" }, 409);
      }

      const result = color === "w" ? "black_win" : "white_win";
      const winner = color === "w" ? room.black_player : room.white_player;

      const { error } = await admin.rpc("royal_finalize_chess_match", {
        p_room_id: room.id,
        p_expected_version: room.version,
        p_winner_user_id: winner,
        p_result: result,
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
