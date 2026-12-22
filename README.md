# OTTO BRAWL • Arena beta
Play casual 1v1, ranked or private sets. Both players must open the same server. Choose Custom and share the six-character room code.

**Free test server** — accounts and rankings can reset whenever the service sleeps, restarts or redeploys. Use a unique test password. Usernames are visible on the leaderboard. There is no password recovery.

## Local play
Use Node.js 24. Run `node build.cjs` to assemble the numbered client parts and verify their checksum, then `node server.cjs`. Open http://localhost:8080. The ws dependency and its license are included.

## Checks
Run `node check.cjs` and `node integration.cjs`. For full match tests run a separate server on port 8082 with a fresh database and run `node test.cjs`.

## Hosting
Run the Dockerfile as one web service with HTTPS, WebSocket upgrades on /arena and a health check on /health. The default container uses temporary storage. Set DB_PATH to a writable mounted persistent file for durable accounts. Matches use server-side simulation at 60 Hz. A live disconnect forfeits the match.

## Keyboard editor
Open Controls in the lobby or pause a local match. Select Player 1 (also used online) or Player 2, choose a key, and press its replacement. Delete clears an alternate while listening. Each key belongs to one action across both layouts. Choose Save changes to store both players on this browser. Reset both stages defaults for review. Esc cancels capture or backs out. Gamepad bindings remain fixed.

Run `node keyboard.test.cjs` after building to test the keyboard input module.

## Controller
Press a button to connect a standard browser gamepad. The first pad is used online. Controls → Controller shows both the position guide and the optional stick-jump switch. Stick jump is off by default and saves per browser.

- Tilt the left stick to walk, flick it to accelerate and hold down to fast fall.
- Bottom face button attacks, right uses a special, left or top jumps. Tap for a short hop or press jump and attack together for a short-hop aerial.
- Aim attacks up or down. Flick sideways with attack for a heavy hit. The right stick attacks once per flick and must return near center to rearm.
- Side special drives forward, down special activates the fighter skill and up special rises once per landing.
- Triggers shield, parry or air dodge. Flick sideways while shielding to dodge. Bumpers grab. L3 dashes, R3 uses a full ultimate.
- Run `node controller.test.cjs` after building to exercise both pad slots and replay inputs through the online key filter.
