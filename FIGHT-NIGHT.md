# Otto Brawl • Fight Night acceptance build

Continues phase-3 from 5e36a045f15571e3f09e36a8a340b48514aba3b5. No deployment or production database change. Historical links in README point to older builds.

## Play or edit

Extract the archive. Double-click OTTO_BRAWL_ARENA.html for offline matches. For server play, install Node 24, open a terminal in this folder and run the commands below. The ws runtime is included. No npm install is needed.

    node build.cjs
    node server.cjs

Open http://localhost:8080 in two separate browser profiles. Use Custom to create and join a room. Local Node defaults to arena.sqlite in the project. Use separate test profiles and databases. For non-local connections use an HTTPS reverse proxy with WebSocket support. Stop with Ctrl+C.

Edit 4.js for tuning, 5.js for actions, 6.js for collision and rounds, ai.js for bots, menus.js and polish.css for UI, stage.js for arenas, fight.js and encore.js for art integration. The client/arena-* pieces are the original read-only shell. Rebuild after edits. The single-file HTML and web directory are generated. To edit the new artwork, decode encore.webp.b64 using Node, edit the 2048 × 640 transparent WebP in 256 × 160 cells, then encode it again.

    node -e "const f=require('fs');f.writeFileSync('poses.webp',Buffer.from(f.readFileSync('encore.webp.b64','utf8'),'base64'))"
    node -e "const f=require('fs');f.writeFileSync('encore.webp.b64',f.readFileSync('poses.webp').toString('base64'))"

## Changes to try

- Tab navigates. Training arena selection uses F2, controller grab or the arena button. In the lab, F2 freezes. Esc shows grouped shortcuts and hides the lab panel/status until resume. Hover labels tiles without overwriting either card. Enter on a focused button activates that button. Arrow navigation and action keys select the active side. Lock controls identify the side and fighter.
- New four-fighter loading panel with real progress, arena and rules intro, lantern trim on Piazza Nuova, warning stripes, grilles and passenger details on Last Train. Platform geometry is unchanged.
- Each fighter gains eight generated pixel-art poses. New art covers selected attacks, windups, recoil, recovery and celebration. The rest keeps the existing animation library, including Joey's transformation. Landon's guitar, Logan's gauntlets, Nick's stance and Joey's bare fists distinguish the poses. Hit windows and damage values stay unchanged.
- Frost at 100 XP and Ember at 400 XP automatically replace the previous kit. Level 3 titles and fighter challenges remain. Palettes are cosmetic, cached and local to the viewer. High contrast uses base art and mirror separation. Online account XP comes from the server. Offline/guest XP stays in this browser. No manual wardrobe or remote skin replication yet.
- Reduced motion skips the new victory transition and idling card loop. Reduced flashes suppress hit whites. Lighting, motion and quality switches gate optional scenery details. Reconnect a controller with sticks and buttons neutral, then press again.
- Stale match leave protection, periodic input refresh, backlog resync, bounded reconnect expiry and authoritative end-state fallback. A dropped player gets neutral inputs during the existing 10-second grace. Snapshots can omit local effects, match-report counters and replay history. These are not rollback or guaranteed latency improvements.

## Verification on Node 24

Run node verify.cjs from a writable folder outside temporary storage with ports 8082 and 18182 available. This rebuilds the game and runs the non-browser checks with disposable databases. Run node balance.cjs 10000 separately. See verification.txt and cpu-results.txt for exact output. The per-pair arrays give P1 wins, P2 wins, draws, and clock expiries, which overlap outcomes.

- All 16 ordered pairings on both arenas in two simulation realms, 20,480 identical frames, 27 verified replays. All 56 attack timelines, 224 forced startup interruptions against a kick, 32 new pose indices, walk-offs, transformations, drills, keyboard and simulated controller release/reconnect covered.
- Menu harness exercised Tab, F2, clicking the stage, hovering Landon then locking Joey and Nick by Enter, arrow and click selection, distinct names, both pause titles and guide text. Pause visibility checked in code/CSS. This harness cannot prove visual layout, real focus order or screen reader output.
- Real local Node WebSocket clients completed casual, ranked and custom matches, disconnect and ticket resume, rejected ticket reuse, stale input, forfeit, rematch, account XP, rating, history and backup restore. Local duplicate awards and 50 repeated settlement IDs tested. Injected a SQLite failure on the second XP write, verified rollback of the first award and receipt, then removed the fault and confirmed a single 35/20 award. Retries are in memory for four delays of 125, 250, 500 and 1000 ms. Persistent failure reports an error. A process crash before commit can lose that match.
- Ordered-delivery simulation at nominal 0/50/100/150 ms produced one prediction overflow reset each. The old test default was six ticks and gave 11 at 150 ms. It now matches the existing eight-tick game setting. This is a test alignment, not evidence of faster live play. Additional synthetic downstream runs at 0/50/100/150/240 ms and 0/2/8% dropped frames converged using instantaneous snapshot repair. This does not model TCP retransmission, actual RTT or packet loss on a network.
- Seeded normal bots, 625 rounds per ordered pair across both arenas, shared RNG per match as before. Non-mirror wins out of 3,750 each were Joey 2,142 (57.12%), Nick 1,925 (51.33%), Landon 1,655 (44.13%), Logan 1,775 (47.33%). Joey vs Logan was 707–542 with one draw. Logan uses situational barrier and counterattacks, checks footing before drive and avoids hot mines. Recovery targets the nearest solid deck on both stages. Across all matchups, including mirrors, Logan recorded 5,893 lift starts, 4,655 overheat transitions, zero hot mine requests and 2,359 ground returns in 2,507 below-deck episodes. Swing counts use move state after the tick and can classify interrupted moves separately. This is bot evidence only. Horizontal exits, stage bias and the independent-stream diagnostic need separate follow-up.

## Durable storage and release gates

Docker now defaults to DB_PATH=/data/arena.sqlite and REQUIRE_DISK=1. Do not replace a running server without exporting and verifying its database. On a fresh test host with Docker, create a dedicated volume and mark it only after verifying the mount. Example for disposable testing with a new volume name and port.

    docker build -t otto-accept .
    docker volume create otto-accept-data
    docker run --rm --user root -v otto-accept-data:/data otto-accept sh -c "touch /data/.otto-volume && chown node:node /data /data/.otto-volume"
    docker run --name otto-a -p 127.0.0.1:8080:8080 -v otto-accept-data:/data otto-accept

Create test accounts and finish a ranked set. In a second terminal run the following with a fresh backup filename.

    docker exec otto-a node storage.cjs /data/arena.sqlite /data/checkpoint.sqlite
    docker cp otto-a:/data/checkpoint.sqlite ./checkpoint.sqlite
    docker stop otto-a
    docker run --rm -v otto-accept-data:/data otto-accept node storage.cjs /data/checkpoint.sqlite /data/restored.sqlite
    docker run --name otto-b -p 127.0.0.1:8080:8080 -e DB_PATH=/data/restored.sqlite -v otto-accept-data:/data otto-accept

Check logins, XP, ratings and history again. Keep a protected off-host copy. The marker is a configuration guard and cannot establish physical persistence. Missing marker, relative path and /tmp rejection, marked directory, process replacement and backup/restore passed locally. Docker and real mounted-volume replacement were unavailable. Render service metadata showed no attached disk for the existing preview. Leave hosting unchanged pending acceptance and a storage migration decision.

## Remaining acceptance

The Chromium launcher lacked its executable and the separate browser could not reach the workspace server. On a test machine with Playwright and Chromium installed, run node browser.test.cjs after building. Set CHROME to a browser executable if necessary. Check full and reduced effects, palette readability, first-use palette cost, native focus, screen reader names, low-resolution layout, audio, controllers, real two-device Wi-Fi and WAN play, sustained frame times and memory. No browser, physical controller, physical multiplayer, FPS or live latency sign-off is implied.
