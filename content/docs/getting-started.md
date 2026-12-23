---
title: Getting started
description: "Install GT7 Money Grinder on Ubuntu or Windows 11, run the first check, then start and stop a grind."
weight: 2
---

## Requirements

- **Ubuntu (x86_64) or Windows 11 (x64).** A linux-arm64 build of gt7mg is published but untested; the installer
  accepts x86_64 only.
- A PS5 with GT7, on the same network as the computer, that you can register in chiaki-ng.
- **GT7 in English:** set the PS5 system language to English. gt7mg reads the game's English labels from the screen;
  any other language breaks it.
- Enough credits for the Honda Beat and the Dodge SRT Tomahawk X Vision Gran Turismo, and the GT7 side set up: see
  [Race setup](../race-setup/).
- Windows: winget (App Installer from the Microsoft Store); the installer stops without it.
- Linux: the desktop on display `:0`, or `--background`, which renders chiaki-ng on the CPU (lavapipe) unless an
  NVIDIA driver is usable: expect a heavy CPU load.
- [gt7-telemetry-collector](https://gt7-telemetry-collector.aru.sh/), which receives the PS5's telemetry (the installer downloads it).

## Install

Install on [Linux (Ubuntu)](#linux-ubuntu) or [Windows](#windows), then do the [PS5 setup](#ps5-setup) once.

### Linux (Ubuntu)

```sh
curl -fsSL https://dl.aru.sh/gt7mg/install.sh | bash
```

It checks the platform (Ubuntu, x86_64), installs the packages, sets up chiaki-ng and the virtual gamepad, installs
gt7mg into `~/.local/bin` (no Go needed), downloads the telemetry collector, asks for `PS5_HOST` and `CHIAKI_NICK` and writes them to
`~/.gt7mg/.env.local`, prints the PS5 checklist, then runs `gt7mg verify`. When chiaki-ng is already paired it lists
the registered nicknames; if not, leave both answers empty and
[write `.env.local`](../configuration/#environment-and-envlocal) after the PS5 setup. gt7mg's working folder is
`~/.gt7mg`: run it from there. Already installed parts are skipped. If the installer warns that `~/.local/bin` is not
on `PATH`, log in again.

Flags (preview with `--dry-run`, and more): [Configuration](../configuration/#installer-flags).

### Windows

Windows 11 (x64). In PowerShell:

```powershell
irm https://dl.aru.sh/gt7mg/install.ps1 | iex
```

It checks for winget, installs chiaki-ng, Tesseract OCR, the ViGEmBus virtual gamepad driver (**its installer asks
for administrator rights: accept the UAC prompt; a reboot may be needed**), gt7mg and the telemetry collector, asks for `PS5_HOST`
and `CHIAKI_NICK` and writes them to `%USERPROFILE%\gt7mg\.env.local`, prints the manual steps, then runs
`gt7mg verify`. If chiaki-ng is not paired yet, leave both answers empty and
[write `.env.local`](../configuration/#environment-and-envlocal) after the PS5 setup. Already installed parts are
skipped.

Flags (preview with `-DryRun`, and more): [Configuration](../configuration/#installer-flags).

Then do the [PS5 setup](#ps5-setup), and in chiaki-ng Settings set the disconnect action to Ask or Nothing (never
Sleep). When Windows Firewall asks about chiaki-ng, and on the first `gt7mg run` about gt7-collector (the telemetry collector), choose
**Allow** (private networks): gt7mg gets no telemetry without it. Run gt7mg from `%USERPROFILE%\gt7mg`, where
`.env.local` and `runs\` live:

```powershell
cd $env:USERPROFILE\gt7mg
gt7mg verify
gt7mg run
gt7mg stop      # from another terminal; Ctrl+C works too
```

`--background` is Linux-only. **Leave the PC unattended while gt7mg grinds**: gt7mg keeps the chiaki-ng window on
top and in focus, and keys go to the focused window, so clicking or typing in another window can stop it between
races. Turn off the screen saver and sleep, and keep a Remote Desktop session (if you use one) connected and not
minimized. See [Troubleshooting](../troubleshooting/).

### PS5 setup

{{< callout type="info" >}}
Once per PS5, Linux and Windows alike. gt7mg never does these steps.
{{< /callout >}}

- **Pair chiaki-ng with the PS5:** on the PS5, Settings > System > Remote Play > Link Device shows a PIN. Open
  chiaki-ng (Linux: `QT_QPA_PLATFORM=xcb chiaki-ng`), add the console and register it with that PIN.
- **Rest mode:** Settings > System > Power Saving > Features Available in Rest Mode: turn on "Stay connected to the
  internet" and "Enable turning on PS5 from network".
- **Never rest mid-grind:** Settings > System > Power Saving > Set Time Until PS5 Enters Rest Mode: set **While
  Playing Games** to **Don't Put in Rest Mode**.
- **Language:** Settings > System > Language: English.
- **GT7:** the car, the race and the controller settings in [Race setup](../race-setup/).

### Verify the installer first

The one-liners run a script from the web. To check it first, download the pinned release copy and its published
checksums, read the script, and run it only if the checksum matches. Linux:

```sh
base=https://dl.aru.sh/gt7mg/v2.0.1
curl -fsSLO "$base/install.sh" -O "$base/install.SHA256SUMS"
less install.sh
sha256sum --ignore-missing -c install.SHA256SUMS && bash install.sh
```

Windows (PowerShell):

```powershell
$base = 'https://dl.aru.sh/gt7mg/v2.0.1'
iwr "$base/install.ps1" -OutFile install.ps1
iwr "$base/install.SHA256SUMS" -OutFile install.SHA256SUMS
notepad install.ps1    # read it
$want = ((Select-String -Path install.SHA256SUMS -Pattern 'install\.ps1').Line -split '\s+')[0]
$got = (Get-FileHash install.ps1 -Algorithm SHA256).Hash.ToLower()
if ($got -ne $want) { throw "install.ps1 does not match install.SHA256SUMS" }
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

The script then downloads gt7mg and the telemetry collector and checks each against a SHA256 pinned inside it.

## Telemetry collector

[gt7-telemetry-collector](https://gt7-telemetry-collector.aru.sh/) receives the PS5's telemetry for gt7mg; gt7mg starts and stops it. The installer downloads the
pinned release from GitHub (checksum verified) unless that version is already there, or one is on your `PATH` or named
by `GT7_COLLECTOR_BIN`: `install.sh` to `~/.local/bin/gt7-collector`, `install.ps1` to
`%LOCALAPPDATA%\Programs\gt7mg\gt7-collector.exe`. Check it with `gt7mg verify`.

## Upgrading from v1

Rerun the installer: it replaces gt7mg and adds the telemetry collector. gt7mg no longer uses Garage, so `RTPS_BIN` and
`GT7_TELEMETRY_SSE` in `.env.local` are ignored, and you can delete `rtps`. `PS5_HOST` must be an IP address. Garage and
gt7mg cannot receive telemetry on the same computer at the same time.

## First run

Check everything that can be checked before a stream:

```sh
gt7mg verify [--background]
```

It prints one line per check: `ok`, `warn` or `FAIL`, with a fix after `--`. A `warn` does not fail it; any `FAIL`
exits 1.

Then put GT7 in the start position: load the race, enter the lobby on the Slow sheet, switch to Fast and leave the
pointer on **Start** (see [Start position](../race-setup/#start-position)). Start gt7mg from the folder that holds
`.env.local` (`runs/` is written there): `~/.gt7mg` on Linux, `%USERPROFILE%\gt7mg` on Windows.

```sh
cd ~/.gt7mg
gt7mg run                                     # chiaki-ng on the desktop
gt7mg run --background                        # Linux only: chiaki-ng on a hidden private display
gt7mg run --log-level verbose
```

`run` repeats verify first and stops on a FAIL, then starts the stream and the race loop. On the Linux desktop under
GNOME/Wayland it asks for one click on the chiaki-ng window; on Windows, leave the PC alone while it runs. See
[Troubleshooting](../troubleshooting/).

## Stop

```sh
gt7mg stop      # from another terminal; Ctrl+C works too
```

Everything gt7mg started is cleaned up on exit. A second Ctrl+C or `gt7mg stop` forces the exit (code 130).

The PS5 stays on after a stop: chiaki-ng closes without putting it to rest, and the PS5 setup above keeps it out of
rest mode while a game runs. Put it to rest yourself.
