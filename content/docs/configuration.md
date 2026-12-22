---
title: Configuration
description: "Environment variables, installer and gt7mg flags, log files and exit codes for GT7 Money Grinder."
weight: 6
---

## Environment and .env.local

`.env.local` (the installer writes it): `KEY=VALUE` lines, quotes
optional, `#` comments. Its values override the environment. gt7mg reads it from the current folder: run it from
`~/.gt7mg` on Linux, from `%USERPROFILE%\gt7mg` after the Windows install. A missing file is not an error: unless
`PS5_HOST` is set in the environment, `verify` then reports `PS5_HOST not set`.

The two required lines, if you write it yourself (the nickname is the console's name in chiaki-ng):

```sh
PS5_HOST=192.168.1.50
CHIAKI_NICK=PS5-123
```

| Variable | Default | Meaning |
|---|---|---|
| `PS5_HOST`, `CHIAKI_NICK` | required | PS5 IP address; console nickname registered in chiaki-ng (`server_nickname`: in `~/.config/Chiaki/Chiaki.conf` on Linux, under the registry key `HKCU\Software\Chiaki\Chiaki\registered_hosts` on Windows) |
| `CHIAKI_BIN` | Linux: `chiaki-ng` on `PATH`, else `~/.local/bin/chiaki-ng`. Windows: `chiaki.exe` on `PATH`, else in `%ProgramFiles%\chiaki-ng` or `%LOCALAPPDATA%\Programs\chiaki-ng` | chiaki-ng launcher |
| `GT7_COLLECTOR_BIN` | Linux: `gt7-collector` on `PATH`, else `~/.local/bin/gt7-collector`. Windows: `gt7-collector.exe` on `PATH`, else `%LOCALAPPDATA%\Programs\gt7mg\gt7-collector.exe` | telemetry collector binary |
| `VK` | NVIDIA's driver when usable, else lavapipe (`/usr/share/vulkan/icd.d/lvp_icd.json`) | Linux only: Vulkan driver file for chiaki-ng with `--background` |

## Installer flags

The same on both installers; Linux spells them `--dry-run`, Windows `-DryRun`.

| Linux | Windows | Meaning |
|---|---|---|
| `--dry-run` | `-DryRun` | print what it would do, change nothing |
| `--yes` | `-Yes` | Linux: `apt-get install -y` (it still asks `PS5_HOST` / `CHIAKI_NICK`). Windows: skips those two questions (write [`.env.local`](#environment-and-envlocal) yourself) |
| `--skip-chiaki` | `-SkipChiaki` | do not install chiaki-ng |
| `--skip-collector` | `-SkipCollector` | do not install the telemetry collector |
| `-h`, `--help` | | usage |

Pass them to a piped install like this:

```sh
curl -fsSL https://dl.aru.sh/gt7mg/install.sh | bash -s -- --dry-run
```

```powershell
& ([scriptblock]::Create((irm https://dl.aru.sh/gt7mg/install.ps1))) -DryRun
```

## gt7mg

Commands: `run`, `verify`, `stop`, `version` (`gt7mg version` prints it). A bare `gt7mg`, or flags only, means `gt7mg run`.
`gt7mg run` goes on until stopped, so it can be scheduled from outside. `verify` takes the same flags.

| Flag | Default | Meaning |
|---|---|---|
| `--background` | off | Linux only: chiaki-ng on a hidden private display; default is the desktop |
| `--log-level info\|verbose` | `info` | terminal detail: `info` is about a line per lap plus race start and result; `verbose` adds the debug lines |
| `--resume-after DURATION` | `1s` | resumes a paused race (presses Continue) once it has been paused this long; `0` disables |
| `--until HH:MM` | off | doesn't start a race that would end after this local time (today, else tomorrow); the end is an estimate (27 min for the first race, then the last race's length plus 90 s); the last race is paid first, then it exits with code 5 and leaves GT7 in the lobby |

## Logs and files

The terminal shows plain lines, e.g. `15:04:05 Lap 20 took 42.4 s, with 7 wall touches and no car contacts.` Under
`runs/` (in the folder gt7mg runs from; `runs\` on Windows):

| File | Content |
|---|---|
| `race-MMDD-HHMMSS-n.log` | each race's full debug log (`n` counts the races of one run) |
| `race-MMDD-HHMMSS-n.csv` | each race's driving data; `race-MMDD-HHMMSS-n-r1.csv` and on after a resumed pause |
| `chiaki.log` | chiaki-ng's log (new per start; on Windows chiaki-ng also keeps its own in `%APPDATA%\Chiaki\Chiaki\log`) |
| `collector.log` | the telemetry collector's log |
| `xvfb.log` | Linux, `--background`: the hidden display's log |
| `screen.png` | the last screen capture |
| `gt7mg.pid`, `gt7mg.lock`, `chiaki.pid` | the running gt7mg and chiaki-ng (`gt7mg stop` uses them) |

The folder is never rotated: every race adds a log and a CSV. Delete old ones yourself.

## Exit codes

| Code | Meaning |
|---|---|
| 0 | stopped (Ctrl+C or `gt7mg stop`) |
| 1 | a failed check, a start-up failure (another gt7mg running, stream, telemetry collector, telemetry, window, pad), or the stream ended |
| 2 | a usage error or unknown command; or gt7mg could not get past a game screen (not the [start position](../race-setup/#start-position), a pause it could not resume, no focus) |
| 3 | wrong way: GT7 did not reset the car within 30 s, so gt7mg paused the game |
| 4 | the race loop kept ending within seconds (the driver returned within 20 s three times) |
| 5 | `--until` reached: the next race was not started |
| 130 | forced: a second Ctrl+C or `gt7mg stop` |
