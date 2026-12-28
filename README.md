> **Fight Night acceptance build** • See FIGHT-NIGHT.md for setup, current test evidence and limitations. Hosted links and earlier test notes below describe previous versions.

# OTTO BRAWL • Midnight District

[Play the preview](https://otto-brawl-midnight.onrender.com/) · [Production reference](https://otto-brawl.onrender.com/)

This is a separate test build. Use guest play or a unique test password. Test accounts, ratings and room codes can disappear on restart. The first visit after inactivity can take longer while Render starts the process.

## Play a set

Choose **Custom**, select a fighter, choose the stage and number of wins, then **Create room**. Copy the invitation for a friend on another device or browser profile. They can review the rules and select a fighter before **Join room**. Rematches require both players within 60 seconds and start a new set. An intentional quit forfeits a live match. A dropped connection gives the same session 10 seconds to return while the server applies neutral inputs. If both disappear and remain absent, the match is abandoned. Restarting the server ends all rooms.

**Practice last 5s** on the scorecard puts your controls into a local copy of the exchange. The rival repeats recorded inputs. In local versus the losing side gets the retry. Press 1 to retry again. Practice never submits a rating. In Training, Shift + 2 opens the browser's last compatible completed round from the losing side.

## Controls
 
Choose P1 or P2 Keyboard, click a primary key and press or click its replacement. An occupied key swaps assignments. Review both layouts and select Save changes. For a number assigned to P1, hold Alt with that digit to use the training command.

Use Controls → Controller → Customize to swap two actions, adjust dead zone and flick thresholds, or change symbols. Controller changes save immediately per slot in this browser. Menu confirm and back stay on the bottom and right buttons. Keyboard edits use Save changes. Online play uses slot one.

| Action | Keyboard P1 | Standard controller |
| --- | --- | --- |
| Move, drop | A, D, S | Left stick, down |
| Jump, short hop | Hold or tap W | Hold or tap X or Y |
| Light, heavy, sweep | F, G, S + F | A, right stick sideways, down + A |
| Hop attack | W + F together | Jump + A together |
| Guard, parry, dash | Hold or tap H, Shift | Hold or tap a trigger, L3 or shield + flick |
| Grab | V | Either bumper |
| Special, drive, skill | Q, E, R | B, side + B, down + B |
| Lift, rising recovery | T, W + T | Up + A, up + B |
| Ultimate | Y | R3 or A + B within 45 ms |
| Pause local | Esc | Start |

### Training

Tab moves keyboard focus. Use F2, the arena button or controller grab to change the training stage. Last Train is also available in Custom. Both public queues use Piazza Nuova. Choose the rival as the dummy and press Shift + 1 to toggle their attack drill. Use 1 to reset. Try Nick against Joey, step back as Cyber Grapple starts, then move in and jab during recovery.

- 2 toggles guard, 3 fills meter, 4 adds 25% damage and 5 sets up wall recovery. 6 sets Joey to the rage threshold. Shift + 2 loads the last compatible replay. Use Alt with remapped numbers. Escape opens the shortcut guide.
- F1 shows collision boxes. F2 freezes, F3 advances a tick, F4 records up to 600 ticks and F6 loops them on the dummy.
- F7 guards after damage. F8 opens move data. Click a row for a looping example. F9 starts or skips the lesson.
- F10 enables experimental launch steering and a directional get-up in Training only. Hold a direction during launch or as knockdown ends.

## Build and checks

Use Node 24. The repository includes ws. Run these from the project root.

~~~sh
node build.cjs
node check.cjs
node keyboard.test.cjs
node controller.test.cjs
node routes.test.cjs
node prediction.test.cjs
node parity.test.cjs
node integration.cjs
node server.cjs
~~~

Open http://localhost:8080 or double-click OTTO_BRAWL_ARENA.html for local play without a server. For a separate full match smoke test, run `PORT=8082 DB_PATH=:memory: node server.cjs` in a POSIX shell and `node test.cjs` in a second terminal. Never point smoke tests at production.

The build verifies the archived shell and extracts its engine and resources. Edit input.js, bindings.js and controller.js for input, 4.js through 6.js for shared simulation, timeline.js for replays, fight.js and stage.js for presentation, audio.js for sound, menus.js and editor.js for UI, and server.cjs, accounts.cjs and storage.cjs for authoritative play and storage. The hosted build defers the roster and audio, with immutable hashed asset paths. The archive still depends on legacy script order and loads the full roster on first play.

## Verification and remaining gates

| Check | Observed on Node 24.24.0 unless stated |
| --- | --- |
| Replay parity | 20,480 ticks across 16 ordered matchups and both stages, 26 replay endings, no divergence between Node and the bundled scripts in a separate VM. Actual cross-browser equivalence remains open. |
| Input | Five short keyboard taps delivered once at each simulated 30, 60, 120 and 144 Hz. Synthetic pad tests cover disconnects, swaps, late chords, dead zones, recovery and movement. |
| Combat | Double ring-out, timeout draw and interleaved first-to-one and first-to-three passed. Nick hit back against Joey, Nick, Landon and Logan at ticks 30, 39, 46 and 108 respectively on both stages. Human balance and exhaustive trades remain open. |
| WebSockets | Invite preview, stale sequence, reconnect, rematch, forfeit, sessions and restore passed. Two local clients agreed on casual and ranked winners. Ratings changed once by +16 and −16 in the ranked smoke test. |
| Payload | Original single-file response body 23,354,038 bytes. New gzipped HTML plus three initial images total 3,954,073 bytes before interaction, excluding headers, audio and fighters. These are local file sizes. CDN compression and caching affect real transfers. |
| Browser | Remote Chrome at 1363 × 936 reached the lobby, saved PlayStation prompts, and ran Last Train, move data and Joey's drill. Final changes to the sign, help text, shortcuts and selection tips need a visual recheck. Final browser metrics were blocked during service wake-up. |

Open [local timing overlay](https://otto-brawl-midnight.onrender.com/?metrics=1) to see browser transfer estimates, scene start to fight, frame intervals and last keydown to simulation tick. These exclude time spent on Render's separate wake-up page. Keydown timing excludes hardware and display latency. No desktop p95, warm rematch, audio decode, physical pad, two-browser latency, 720p, 1080p, ultrawide, complete capture set or flash compliance pass has been established.

Prediction is off by default. Only custom online rooms honor `?predict=1&netstats=1`. The client rebuilds a speculative view from confirmed state, replaying up to six pending steps. Only confirmed events drive audio, effects and results. A history overflow requests a server snapshot and disables prediction. Omit predict to stay on the confirmed path. In the 480-tick synthetic ordered-delivery model at 0/50/100/150 ms nominal RTT with jitter and a forced stall, corrections were 16/16/16/17, maximum depths 1/3/4/6, and snapshot fallbacks 1/1/1/11. This model delays the inbound stream only and re-enables prediction after a fallback for continued stress testing. Keep prediction out of ranked.

## Hosting, data and rollback

Use one HTTPS instance with WebSocket upgrades at /arena and health checks at /health. The Docker default requires a marked writable /data volume with REQUIRE_DISK=1 and DB_PATH=/data/arena.sqlite. [Render free services](https://render.com/docs/free) have temporary storage. Persistent hosting requires an approved paid instance plus disk billed by capacity. Verify the recurring total against [current pricing](https://render.com/pricing) before ordering. No paid resources were created.

1. Obtain an authorized export of the existing database before any restart or migration. No production export has been obtained. If extraction is unavailable, stop and request a decision about data loss.
2. On the host, run `node storage.cjs /path/arena.sqlite /private/backup.sqlite`. Keep verified copies encrypted off-host and outside Git. Use a new destination each time. The tool refuses overwrites.
3. With writers stopped, run `node storage.cjs /private/backup.sqlite /data/restored.sqlite` on the mounted disk. Set DB_PATH=/data/restored.sqlite and REQUIRE_DISK=1. Create the .otto-volume marker in the verified mount root. This guard checks configuration only. Verify sign-in, history and ratings after a real host restart before claiming durability.
4. Keep the prior image and original database. On failure, drain matches, stop writes, preserve the failed database, restore the prior image with a separate verified pre-change copy and reconcile later writes before reopening. A code rollback alone cannot restore lost records. The preview can be reverted to 0a225ce. Production remains separate.

Sessions are revocable but still use browser storage. Secure cookie migration, self-service recovery and deletion, host restart verification and production approval remain release gates.
