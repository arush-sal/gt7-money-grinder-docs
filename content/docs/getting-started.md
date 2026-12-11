---
title: Getting started
description: "Install GT7 Money Grinder on Ubuntu or Windows 11, run the first check, then start and stop a grind."
weight: 2
---

Requirements: **Ubuntu (x86_64) or Windows 11 (x64)**, a PS5 you can register in chiaki-ng, and the Garage telemetry
server (the installer downloads it). Set up the GT7 side as well: see [Race setup](../race-setup/).

## Install

Do the [PS5 setup](#ps5-setup) once, then install on [Linux (Ubuntu)](#linux-ubuntu) or [Windows](#windows).

### PS5 setup

{{< callout type="warning" >}}
Once per PS5, Linux and Windows alike.
{{< /callout >}}

<mark class="hl"><strong>Never automated: do these once.</strong></mark>

- **Pair chiaki-ng with the PS5:** on the PS5, Settings > System > Remote Play > Link Device shows a PIN. Open
  chiaki-ng (Linux: `QT_QPA_PLATFORM=xcb chiaki-ng`), add the console and register it with that PIN.
- **Rest mode:** Settings > System > Power Saving > Features Available in Rest Mode: turn on "Stay connected to the
  internet" and "Enable turning on PS5 from network".
- **Never rest mid-grind:** Settings > System > Power Saving > Set Time Until PS5 Enters Rest Mode: set **While
  Playing Games** to **Don't Put in Rest Mode**.
- **GT7:** the car, the race and the controller settings in [Race setup](../race-setup/).

### Linux (Ubuntu)

```sh
curl -fsSL https://dl.aru.sh/gt7mg/install.sh | bash
```

It checks the platform (Ubuntu, x86_64), installs the packages, sets up chiaki-ng and the virtual gamepad, installs
gt7mg into `~/.local/bin` (no Go needed), downloads Garage, asks for `PS5_HOST` and `CHIAKI_NICK` (it lists the
nicknames registered in chiaki-ng) and writes them to `~/.gt7mg/.env.local`, prints the PS5 checklist, then runs
`gt7mg verify`. gt7mg's working folder is `~/.gt7mg`: run it from there. Already installed parts are skipped.

Flags (preview with `--dry-run`, and more): [Configuration](../configuration/#installer-flags).

### Windows

Windows 11 (x64). In PowerShell:

```powershell
irm https://dl.aru.sh/gt7mg/install.ps1 | iex
```

It installs chiaki-ng, Tesseract OCR, the ViGEmBus virtual gamepad driver (<mark class="hl"><u><strong>its installer asks for administrator rights: accept the UAC prompt; a reboot may be needed</strong></u></mark>), gt7mg and Garage. Already installed parts are skipped. The piped install keeps
`.env.local` in `%USERPROFILE%\gt7mg`.

Flags (preview with `-DryRun`, and more): [Configuration](../configuration/#installer-flags).

Then, once: do the [PS5 setup](#ps5-setup), and in chiaki-ng Settings set the disconnect action to Ask or Nothing
(never Sleep). When Windows Firewall asks about chiaki-ng, and on the first `gt7mg run` about rtps
(Garage), choose **Allow** (private networks): gt7mg gets no telemetry without it. Run gt7mg from that folder (`%USERPROFILE%\gt7mg` for the piped install), where `.env.local` and `runs\` live:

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

### Verify the installer first

The one-liners run a script from the web. To check it before it runs, download the pinned release copy, compare it
with the published checksums, read it, then run it. Linux:

```sh
base=https://dl.aru.sh/gt7mg/v1.1.1
curl -fsSLO "$base/install.sh" -O "$base/install.SHA256SUMS"
sha256sum --ignore-missing -c install.SHA256SUMS
less install.sh
bash install.sh
```

Windows (PowerShell):

```powershell
$base = 'https://dl.aru.sh/gt7mg/v1.1.1'
iwr "$base/install.ps1" -OutFile install.ps1
iwr "$base/install.SHA256SUMS" -OutFile install.SHA256SUMS
(Get-FileHash install.ps1 -Algorithm SHA256).Hash.ToLower()
Get-Content install.SHA256SUMS
notepad install.ps1
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

The hash printed by `Get-FileHash` must match the `install.ps1` line in `install.SHA256SUMS`. The script then
downloads the gt7mg and Garage executables and checks each against a SHA256 pinned inside it.

## Garage

Garage is the telemetry server gt7mg reads from. The installer downloads it (checksum verified) unless it is already
there, on your `PATH` or named by `RTPS_BIN`: `install.sh` to `~/.local/bin/rtps`, `install.ps1` to
`%LOCALAPPDATA%\Programs\gt7mg\rtps.exe`. Check it with `gt7mg verify`.

## First run

Check everything that can be checked before a stream. One line per check; exit 1 on any FAIL.

```sh
gt7mg verify [--background]
```

Then start it from the folder that holds `.env.local` (`runs/` is written there): `~/.gt7mg` on Linux,
`%USERPROFILE%\gt7mg` on Windows.

```sh
cd ~/.gt7mg
gt7mg run                                     # chiaki-ng on the desktop
gt7mg run --background                        # Linux only: chiaki-ng on a hidden private display
gt7mg run --log-level verbose
```

`run` repeats verify first and stops on a FAIL, then starts the stream and the race loop. On the Linux desktop under
GNOME/Wayland it asks for one click on the chiaki window; on Windows, leave the PC alone while it runs. See
[Troubleshooting](../troubleshooting/).

## Stop

```sh
gt7mg stop      # from another terminal; Ctrl-C works too
```

Everything gt7mg started is cleaned up on exit.
