# awesome-os/cap-scheduler

**Awesome-OS Scheduler Native Capability** (`io.github.awesome-os.cap-scheduler`) providing `sched_ext` (scx) BPF scheduler profiles and `sysctl` tuning presets adapted for Awesome-OS workloads.

## Schedulers

| Scheduler | Target Workload | Default Sysctl Profile |
| --- | --- | --- |
| `scx_lavd` | Low-latency desktop, Studio 3D, gaming | `desktop-lowlatency` |
| `scx_bpfland` | Interactive workstation & Compositor Osmium 240Hz frame pacing | `desktop-lowlatency` |
| `scx_rusty` | High-throughput multi-core server & buildchain | `server-throughput` |
| `scx_flash` | Embedded & low-power ARM / RISC-V targets | `embedded-minimal` |

## Capability Interface

- `scheduler.list`: Returns all configured `sched_ext` scheduler profiles.
- `scheduler.select`: Selects the best `scx` scheduler profile for a workload hint or scheduler ID.
- `scheduler.sysctlProfile`: Retrieves a named `sysctl` tuning profile (`desktop-lowlatency`, `server-throughput`, `embedded-minimal`).
- `scheduler.renderConfig`: Renders a deterministic `sysctl.d` configuration file for a profile.

## Build & Test

Zero external npm dependencies, native Node.js `.mts` TypeScript (`erasableSyntaxOnly`):

```bash
npm run build:prebuilt
npm test
```

## License

Apache-2.0 — Copyright 2027 AwesomeOs contributors.
