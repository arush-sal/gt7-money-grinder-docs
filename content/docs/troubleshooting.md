---
title: Troubleshooting
description: "Fixes for gt7mg verify failures and known problems on Ubuntu and Windows."
weight: 7
---

## "PS5 refused Remote Play"

`PS5 refused Remote Play: another session is still connected`: a controller's Remote Play, another chiaki-ng, or the
PS App holds the PS5's single Remote Play session (chiaki-ng's log says "Remote is already in use", error
`0x80108b10`). gt7mg retries once after 10 s. If it keeps failing, disconnect the other client. Close any other
chiaki-ng stream on the machine too.

## The gamepad is unusable (Linux: stale tmux group)

`verify` fails on `/dev/uinput not writable`. The installer adds you to the `input` group, which applies from a new
login. A tmux server started earlier keeps the old groups: run
`tmux kill-server` and start it again.

## Wayland focus (Linux)

Under GNOME/Wayland, in the default (desktop) mode, gt7mg may ask you to click the chiaki-ng window once and waits
up to 2 min. With `--background` no click is needed.

## verify FAIL lines

Each line reads `ok`, `warn` or `FAIL`, with the fix after `--`. A `warn` does not fail `verify`. On every platform:

| FAIL | Fix |
|---|---|
| `PS5_HOST not set` | set it in `.env.local` in the folder you run gt7mg from (or rerun the installer) |
| `CHIAKI_NICK not set` | set it in `.env.local` to the console nickname registered in chiaki-ng |
| `chiaki-ng config unreadable` | register the PS5 in chiaki-ng once (Linux: `QT_QPA_PLATFORM=xcb chiaki-ng`; Windows: open chiaki-ng) |
| `CHIAKI_NICK "..." not registered in chiaki-ng` | use one of the listed nicknames, or register the PS5 |
| `chiaki-ng not found` | Linux: rerun the installer; Windows: `winget install StreetPea.chiaki-ng`; or set `CHIAKI_BIN` |
| `telemetry collector not found` | rerun the installer, or set `GT7_COLLECTOR_BIN` |

Linux only:

| FAIL | Fix |
|---|---|
| `PS5 ... does not answer discovery` | turn it on, or rest mode with "Enable turning on PS5 from network"; check `PS5_HOST` and the network |
| `<tool> not on PATH` | `sudo apt install <package>`: xdotool `xdotool`, xprop `x11-utils`, xwd `x11-apps`, ffmpeg `ffmpeg`, tesseract `tesseract-ocr tesseract-ocr-eng`; Xvfb (with `--background`) `xvfb` |
| `/dev/uinput not writable` | the installer adds the udev rule and the `input` group; log in again, and `tmux kill-server` if a tmux server predates the change |

Windows only: see [Windows](#windows) below. On Windows, `verify` always prints
`warn PS5 discovery not available on Windows`: there is no discovery check there.

## run start-up failures

`run` repeats `verify`, then can also fail on (logs in `runs/`):

| FAIL | Fix |
|---|---|
| `another gt7mg is running` | `gt7mg stop`, or wait for the other one to end |
| `collector: ...` | see `runs/collector.log` |
| `stream: PS5 refused Remote Play` | see [above](#ps5-refused-remote-play) |
| `stream: another chiaki-ng stream is running` (Linux) | close it (Ctrl+Q, then No to keep the PS5 awake) |
| `stream: a chiaki-ng window ... is not one gt7mg started` (Linux), `a chiaki-ng window is open that gt7mg did not start` (Windows) | close that chiaki-ng window first (Ctrl+Q, then No) |
| `stream: no stream after 60 s` | is the PS5 on and reachable? see `runs/chiaki.log` |
| `no telemetry frame within 10 s: collector exited` | see `runs/collector.log`: another program already receives the PS5's telemetry on this computer (UDP port 33740), or `PS5_HOST` is not an IP address |
| `no telemetry frame within 10 s` | is GT7 running on the PS5? see `runs/collector.log` |
| `chiaki window not found` | see `runs/chiaki.log` |
| `cannot focus the chiaki window`, `pad: ...` | see [Wayland focus](#wayland-focus-linux) and the `/dev/uinput` (Linux) or `virtual pad` (Windows) line of `verify` |
| `cannot confirm the transmission` (exit 2) | in the race lobby open Settings > Assistance Settings, set Transmission to Automatic, put the pointer back on Start, then run gt7mg again |
| `not touching this screen` (exit 2) | put GT7 in the [start position](../race-setup/#start-position) |

## Windows

| Problem | Fix |
|---|---|
| `--background needs Linux` | run without `--background` |
| `virtual pad unavailable` | install the ViGEmBus driver (`winget install ViGEm.ViGEmBus`, as administrator), then reboot |
| `tesseract not on PATH` | `winget install tesseract-ocr.tesseract` (gt7mg also finds it in `C:\Program Files\Tesseract-OCR`), or add its folder to `PATH`; then open a new terminal |
| `chiaki-ng disconnect action is sleep` | chiaki-ng Settings > Disconnect action: Ask or Nothing (Sleep would put the PS5 to rest when gt7mg stops) |
| `gt7mg` not found after install | open a new terminal (the install added its folder to your user `PATH`) |
| `PS5_HOST not set` although `.env.local` exists, or `runs\` in the wrong place | run gt7mg from `%USERPROFILE%\gt7mg`: it uses the current folder |
| Nothing happens in the game, keys go elsewhere, `chiaki-ng window is not in front` or `chiaki-ng window is minimized` | leave the PC unattended while gt7mg runs (no clicks or typing in other windows); turn off the screen saver and sleep; keep a Remote Desktop session connected and not minimized. The log line names the window that took the focus |
| `chiaki-ng exited without a stream`, `runs\chiaki.log` says Vulkan and OpenGL failed | the PC has no working graphics driver (for example a virtual machine without a GPU): install the GPU driver |
| `no telemetry frame within 10 s` on Windows | Windows Firewall blocks the telemetry collector: allow `gt7-collector.exe` when asked, or in Windows Security > Firewall > Allow an app |
| SmartScreen warns about `gt7mg.exe` | the executable is unsigned, which can trigger SmartScreen. Check it against the SHA256 pinned in `install.ps1` ([Verify the installer first](../getting-started/#verify-the-installer-first)); only if it matches, More info > Run anyway |
