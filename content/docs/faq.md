---
title: FAQ
description: "Answers about steering controls, background mode, other tracks and terms used by GT7 Money Grinder."
weight: 8
---

## Why Steering Controls = Left stick?

gt7mg plays as a gamepad without motion sensors, so motion-sensor steering
would ignore it.

## What does `--background` do?

Linux only: it runs chiaki-ng on a hidden private display, so nothing can steal its focus and
GNOME needs no click. The PS5 still shows the game on its own screen.

## Is this allowed by GT7 / PlayStation terms?

Check them yourself. Automated, unattended play may break them, and your PSN account is what is at risk. gt7mg
comes with no warranty: use it at your own risk.

## Does the PS5 go to rest when gt7mg stops?

No. gt7mg closes chiaki-ng without putting the PS5 to rest, and the [PS5 setup](../getting-started/#ps5-setup) keeps
it out of rest mode while a game runs, so it stays on. Put it to rest yourself.

## Other tracks?

Not yet. Only Daytona Tri-Oval is supported.

## Windows?

Yes: Windows 11 (x64), see [Getting started](../getting-started/#windows). Foreground only: the chiaki-ng window must stay visible and in front (no `--background`), so leave the PC unattended while it grinds. Linux is Ubuntu (x86_64).
