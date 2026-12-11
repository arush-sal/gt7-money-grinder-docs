---
title: Troubleshooting
description: "Fixes for gt7mg verify failures and known problems on Ubuntu and Windows."
weight: 7
---

## "Remote is already in use"

A controller's Remote Play, or another client, holds the PS5's single Remote Play session (error `0x80108b10`).
gt7mg retries once after 10 s. If it keeps failing, disconnect the other client. Close any other chiaki-ng stream
on the machine too.

## The gamepad is unusable (Linux: stale tmux group)

`verify` fails on `/dev/uinput not writable`. The installer adds you to the `input` group, which applies from a new
login. A tmux server started earlier keeps the old groups: run
`tmux kill-server` and start it again.

## Wayland focus (Linux)

Under GNOME/Wayland, in the default (desktop) mode, gt7mg may ask you to click the chiaki window once and waits up
to 2 min. With `--background` no click is needed.

## verify FAIL lines

On every platform:

| FAIL | Fix |
|---|---|
| `PS5_HOST not set` | set it in `.env.local` in the folder you run gt7mg from (or rerun the installer) |
| `CHIAKI_NICK not set` | set it in `.env.local` to the console nickname registered in chiaki-ng |
| `chiaki-ng config unreadable` | register the PS5 in chiaki-ng once (Linux: `QT_QPA_PLATFORM=xcb chiaki-ng`; Windows: open chiaki-ng) |
| `CHIAKI_NICK "..." not registered in chiaki-ng` | use one of the listed nicknames, or register the PS5 |
| `PS5 ... does not answer discovery` | turn it on, or rest mode with "Enable turning on PS5 from network"; check `PS5_HOST` and the network |
| `chiaki-ng not found` | Linux: rerun the installer; Windows: `winget install StreetPea.chiaki-ng`; or set `CHIAKI_BIN` |
| `Garage not found` | rerun the installer, or set `RTPS_BIN` |

Linux only:

| FAIL | Fix |
|---|---|
| `<tool> not on PATH` | `sudo apt install <package>` (tools: xdotool, xprop, xwd, ffmpeg, tesseract; Xvfb with `--background`) |
| `/dev/uinput not writable` | the installer adds the udev rule and the `input` group; log in again, and `tmux kill-server` if a tmux server predates the change |

Windows only: see [Windows](#windows) below.

After the stream is up, `run` can also fail on: `Garage not answering` or `no telemetry frame within 10 s` (is GT7
running on the PS5? see the Garage log `rtps.log` in `runs`), `chiaki window not found` (see `chiaki.log` in
`runs`), `cannot focus the chiaki window`, `pad: ...`.

## Windows

| Problem | Fix |
|---|---|
| `virtual pad unavailable` | install the ViGEmBus driver (`winget install ViGEm.ViGEmBus`, as administrator), then reboot |
| `tesseract not on PATH` | `winget install tesseract-ocr.tesseract` (gt7mg also finds it in `C:\Program Files\Tesseract-OCR`), or add its folder to `PATH`; then open a new terminal |
| `chiaki-ng disconnect action is sleep` | chiaki-ng Settings > Disconnect action: Ask or Nothing (Sleep would put the PS5 to rest when gt7mg stops) |
| `gt7mg` not found after install | open a new terminal (the install added its folder to your user `PATH`) |
| `.env.local` not found, or `runs\` in the wrong place | run gt7mg from `%USERPROFILE%\gt7mg`: it uses the current folder |
| Nothing happens in the game, keys go elsewhere, or `chiaki window not in front` | leave the PC unattended while gt7mg runs (no clicks or typing in other windows); turn off the screen saver and sleep; keep a Remote Desktop session connected and not minimized. The log line names the window that took the focus |
| `chiaki-ng exited without a stream`, `runs\chiaki.log` says Vulkan and OpenGL failed | the PC has no working graphics driver (for example a virtual machine without a GPU): install the GPU driver |
| `no telemetry frame within 10 s` on Windows | Windows Firewall blocks rtps (Garage): allow `rtps.exe` when asked, or in Windows Security > Firewall > Allow an app |
| SmartScreen warns about `gt7mg.exe` | the executable is not code-signed, so Windows has no reputation for it. Check the file against the SHA256 pinned in `install.ps1` ([Verify the installer first](../getting-started/#verify-the-installer-first)); only if it matches, More info > Run anyway |
