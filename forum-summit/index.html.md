# Distributed Systems & Compilers, Amsterdam (May 19–21)

AMSTERDAM · MAY 19–21, 2027 · BEURS VAN BERLAGE

# Consensus at Scale. Compilers Without Compromise.

Three days of peer-reviewed engineering talks and bare-metal workshops for teams building consensus engines, optimizing compilers, NVMe storage, and runtimes.

[Register Summit Pass](</examples/forum-summit/register>) [Explore 14 Talks](</examples/forum-summit/schedule>) [Workshop Matrix](</examples/forum-summit/workshops>)

14

PEER TALKS

04

HANDS-ON LABS

420

ATTENDEE CAP

03

AMSTERDAM DAYS

KEYNOTE SPEC // QUORUM + SSA LOWERING

EPOCH 27 · AMSTERDAM

```
pass @quorum(%ep: i64, %log: !ring) {
  %s = egraph.sat %log { smt=alive2 }
  return %s : commit_fence(seq_cst)
}
```

TECHNICAL ARCHITECTURE // VERIFIED COMPILER & QUORUM PIPELINE

## From Frontend AST to Replicated Machine Code

Every Summit track connects formal verification, intermediate representations, and fault-tolerant systems engineering across one end-to-end compilation and replication pipeline.

LIVE DESK TELEMETRY // WEBMCP READ TOOL

## Live Workshop Seats

Pull real-time Amsterdam lab seat counts directly from the registration desk. Agents can invoke check_workshop_seats to read the live availability text.

Live content: workshopseats

FOUR ENGINEERING TRACKS

## Production Internals Only

TRACK 01 // CONSENSUS & FORMAL SPECS

### Replication, Quorums & TLA+

Deterministic fault-injection harnesses, leaderless witness reads, and executable state machines extracted directly from verified specs.

TRACK 02 // OPTIMIZING COMPILERS

### E-Graphs, MLIR & SSA Backends

Equality saturation under register pressure, linear-time SSA allocation, polyhedral tiling, and SMT translation validation.

TRACK 03 // STORAGE ENGINES

### ZNS NVMe, io_uring & Disaggregated LSM

Bypassing kernel page-cache jitter with polled rings, stateless object-store compaction, and serializable MVCC snapshots.

TRACK 04 // KERNELS & RUNTIMES

### Wasm Components, NUMA & eBPF

Zero-copy WebAssembly canonical ABI boundaries, cache-aware work stealing, and abstract interpretation in the Linux eBPF verifier.
