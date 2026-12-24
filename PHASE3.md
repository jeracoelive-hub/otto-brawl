# Phase 3 checkpoint 1
Base f734df2 on backup/before-phase-3. Work stays on phase-3 until playtested.
- Local play interpolates running, airborne movement and dashes above 75 FPS. Verify landings and turns at 120/144 Hz. Hit timing and online inputs remain on the fixed simulation.
- Hits use confirmed knockback direction and a seven-tick camera kick with rebound. Check heavy attacks, reduced motion and zero shake.
- Batch prediction replay once per received frame group. Test using node phase3.test.cjs, node prediction.test.cjs and node phase2.test.cjs.
- Next implement fighter progression. Further work includes new attack frames, finishers, sound design, two-device network testing and account-backed unlocks.
