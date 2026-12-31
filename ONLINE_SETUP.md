# ROYAL GAME KURDISTAN — Online backend setup

The repository now includes `supabase/schema.sql`, which creates the shared room, player, event, row-security, and Realtime tables for Chess, KonKan, Dominos, and Dama.

## Required setup
1. Create a **dedicated Supabase project for ROYAL GAME KURDISTAN** (do not reuse the separate KRDCinama project).
2. Open SQL Editor and run the complete contents of `supabase/schema.sql`.
3. In Project Settings → API, copy the Project URL and the public publishable/anon key.
4. Provide those two public values so the website can be connected.

Never share a `service_role` key or database password. The public key is designed for browser use when Row Level Security is enabled.

## Current status
This is the online multiplayer database foundation only. The front end still needs Supabase authentication, room matchmaking/invites, Realtime state synchronization, and the game rules for each title. Do not advertise all four games as playable online until those pieces are implemented and tested.
