---
title: Configuration
description: "Environment variables, installer and gt7mg flags, log files and exit codes for GT7 Money Grinder."
weight: 6
---

## Environment and .env.local

`.env.local` (the installer writes it): `KEY=VALUE` lines, quotes
optional, `#` comments. Its values override the environment. gt7mg reads it from the current folder: run it from the
`~/.gt7mg` on Linux, from `%USERPROFILE%\gt7mg` after the Windows install.

| Variable | Default | Meaning |
|---|---|---|
| `PS5_HOST`, `CHIAKI_NICK` | required | PS5 address; console nickname registered in chiaki-ng (`server_nickname`: in `~/.config/Chiaki/Chiaki.conf` on Linux, under the registry key `HKCU\Software\Chiaki\Chiaki\registered_hosts` on Windows) |
| `CHIAKI_BIN` | Linux: `chiaki-ng` on `PATH`, else `~/.local/bin/chiaki-ng`. Windows: `chiaki.exe` on `PATH`, else in `%ProgramFiles%\chiaki-ng` or `%LOCALAPPDATA%\Programs\chiaki-ng` | chiaki-ng launcher |
| `GT7_TELEMETRY_SSE` | `http://localhost:8080/v1/live/stream` | telemetry stream address |
| `RTPS_BIN` | Linux: `rtps` on `PATH`, else `~/.local/bin/rtps`. Windows: `rtps.exe` on `PATH`, else `%LOCALAPPDATA%\Programs\gt7mg\rtps.exe` | Garage binary |
| `VK` | NVIDIA's driver when usable, else lavapipe (`/usr/share/vulkan/icd.d/lvp_icd.json`) | Linux only: Vulkan driver file for chiaki-ng with `--background` |

## Installer flags

The same on both installers; Linux spells them `--dry-run`, Windows `-DryRun`.

| Linux | Windows | Meaning |
|---|---|---|
| `--dry-run` | `-DryRun` | print what it would do, change nothing |
| `--yes` | `-Yes` | Linux: `apt-get install -y` (it still asks `PS5_HOST` / `CHIAKI_NICK`). Windows: skips those two questions (write `.env.local` yourself) |
| `--skip-chiaki` | `-SkipChiaki` | do not install chiaki-ng |
| `--skip-garage` | `-SkipGarage` | do not install Garage |
| `-h`, `--help` | | usage |

Pass them to a piped install like this:

```sh
curl -fsSL https://dl.aru.sh/gt7mg/install.sh | bash -s -- --dry-run
```

```powershell
& ([scriptblock]::Create((irm https://dl.aru.sh/gt7mg/install.ps1))) -DryRun
```

## gt7mg

Commands: `run`, `verify`, `stop`. `gt7mg run` goes on until stopped, so it can be scheduled from outside.

| Flag | Default | Meaning |
|---|---|---|
| `--background` | off | Linux only: chiaki-ng on a hidden private display; default is the desktop |
| `--log-level info\|verbose` | `info` | terminal detail: `info` is about a line per lap plus race start and result; `verbose` adds the debug lines |
| `--resume-after DURATION` | `1s` | resumes a paused race (presses Continue) once it has been paused this long; `0` disables |
| `--until HH:MM` | off | doesn't start a race that would end after this local time (today, else tomorrow); the last race is paid first, then exits with code 5 |

Advanced driver options: `gt7mg run -- -h`.

## Logs and files

The terminal shows plain lines, e.g. `15:04:05 Lap 20 took 42.4 s, with 7 wall touches and no car contacts.` Under
`runs/` (in the folder gt7mg runs from):

| File | Content |
|---|---|
| `race-<MMDD-HHMM>-<n>.log` | each race's full debug log |
| `chiaki.log` | chiaki-ng's log (new per start; on Windows chiaki-ng also keeps its own in `%APPDATA%\Chiaki\Chiaki\log`) |
| `rtps.log` | Garage log, when gt7mg started it |

## Exit codes

| Code | Meaning |
|---|---|
| 0 | stopped (Ctrl-C or `gt7mg stop`) |
| 1 | a failed check, or the stream is gone |
| 2 | gt7mg could not get past a game screen (race paused, settings screen, no focus) |
| 3 | the car stayed off the track (game paused) |
| 4 | the race loop kept ending within seconds |
| 5 | `--until` reached: the next race was not started |
