# Phase 3 checkpoint 1
Base f734df2 on backup/before-phase-3. Work stays on phase-3 until playtested.
- Local play interpolates running, airborne movement and dashes above 75 FPS. Verify landings and turns at 120/144 Hz. Hit timing and online inputs remain on the fixed simulation.
- Hits use confirmed knockback direction and a seven-tick camera kick with rebound. Check heavy attacks, reduced motion and zero shake.
- Batch prediction replay once per received frame group. Test using node phase3.test.cjs, node prediction.test.cjs and node phase2.test.cjs.
- Further work includes new attack frames, finishers, sound design, two-device network testing and account-backed unlocks.

## Checkpoint 2
- Fighter XP on completed CPU, local and online matches. One award per distinct local fighter. The CPU and remote player never earn local XP. Training is excluded.
- 20 base XP, 15 for winning, 10 for completing the selected fighter challenge. 100 XP per level. Unique title at level 3. Stored in browser localStorage per fighter, shared on this browser. No effect on ranked ratings.
- Run node build.cjs before tests. Check match reports, the mode selection panel and keyboard/controller navigation visually before promoting. No production or preview deployment yet.

## Checkpoint 3
All 56 attack clips have a separate recovery timing slot, reusing the existing sprite library. Collision timing is unchanged. A short original knockout sample plays on heavy contact and match-winning ring-outs. A 40-pose ring buffer shows the last movement at half speed during the existing KO timer. This is a pose replay without projectiles or particles. Reduced motion disables it.

## Checkpoint 4
Online account XP is computed by the server from confirmed match events. Guest, CPU and local play retain separate browser XP. The server never imports client totals. Disconnects, forfeits and Training do not grant account XP. Run node integration.cjs for two-client private rooms, XP and database restore. Keep the SQLite database on persistent storage before advertising lasting progress. No hosting plan or deployment has changed.
