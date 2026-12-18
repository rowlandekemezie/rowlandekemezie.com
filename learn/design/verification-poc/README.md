# Model-based test, at toy scale

Three simulated devices append events, deliver them to each other one at a time in any order, and
skew their clocks. After every command each device's derived state is compared with a reference
model that sorts the whole event set by key and folds it. `verification.md` §3 is the design this
demonstrates; §3.8 has the recorded output.

```sh
npm install
npm test                      # 4 tests pass; the property runs 2,000 command sequences
POC_BUG=arrival npm test      # the device folds late events in arrival order: the property fails
npm run typecheck
```

With `POC_BUG=arrival` the failure prints the shrunk command sequence and a replay token. The
test "the arrival-order bug is found, shrunk and replayed" runs the same search with a fixed seed
and checks that the replay token reproduces the shrunk case.

| File | Role |
| --- | --- |
| `src/domain.ts` | Event, HLC key, `tick`, canonical bytes, and a card whose state depends on answer order |
| `src/model.ts` | The reference model |
| `src/device.ts` | The implementation under test, with an incremental fold cache and the optional bug |
| `test/harness.ts` | Commands as a Schema union, their `Arbitrary`, and the runner |
| `test/convergence.test.ts` | The property, the seeded search and replay, and TLC's counterexample as a fixed case |
