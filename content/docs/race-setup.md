---
title: Race setup
description: "The GT7 car, tuned opponents, race settings and controls that GT7 Money Grinder expects."
weight: 3
---

This is the GT7 side: the car, the opponents and the race. The method is Rory Alexander's, from his video
[The Greatest Hacks to Grind Credits on Gran Turismo (FAST)](https://www.youtube.com/watch?v=m5QkfvMv3f8&t=1167) (the "elite grind",
from 19:27). Credit and thanks to him: watch the video for the original walkthrough. This project replaces the
video's motion-sensor steering with a virtual pad and changes a few tuning values, marked below.

## Prerequisite

Have all golds in the **Daytona Circuit Experience**. The method works without them, but the golds raise the payout:
see [Payout](#payout).

## The car

1. Buy a **Honda Beat '91** at the used car dealership.
2. GT Auto > car maintenance: fit the **K20C Civic engine swap**.
3. GT Auto > custom parts: **Type B front aero**, **Type B side aero** and a **high custom rear wing** (any).
4. Tuning shop parts, for the settings below:

   | Part | Used on |
   |---|---|
   | Racing: Soft tires | Fast |
   | Comfort: Hard tires | Slow |
   | Height-Adjustable Sports Suspension | Fast |
   | Fully Customisable Differential | both |
   | Fully Customisable ECU | Fast |
   | Power Restrictor | both (70% on Slow) |
   | Ballast | Slow |
   | Fully Customisable Transmission: Racing | Fast |
   | Close-Ratio Transmission: Low | Slow |
   | Nitrous | both |

5. Create two settings sheets, named **Slow** and **Fast**, with the values below.

### Why two sheets

The credit reward depends on the car's PP when you enter the race lobby: a low-PP car gets the big reward. So:

- Enter the race lobby on **Slow** (low PP, big reward).
- In the lobby, before Start, switch to **Fast**.
- **Never race on Slow.**

The reward stays fixed until you leave the lobby, so Retry keeps it.

### Known values

{{< callout type="info" >}}
Values read from the author's game on 2026-12-07, power with fresh oil. Treat them as a reference to check against, not
a guarantee for your game version. Power drops as the oil wears (535 and 285 BHP with the oil at Bad); PP does not
change. See [Car upkeep](#car-upkeep).
{{< /callout >}}

{{< setup >}}

## Car upkeep

A long grind wears the Beat. GT Auto fixes it:

| Every | Do |
|---|---|
| ~20 races (~740 laps) | Oil Change |
| ~100 races (~3,700 laps) | Engine Overhaul and Restore Body Rigidity |

Worn oil costs power, and a slower Fast sheet can lose the race. gt7mg does not do this for you: stop it, do the
upkeep on the Beat, then start again from the lobby.

## The opponents

Every rival in the race is the same tuned car.

1. Buy a **Dodge SRT Tomahawk X Vision Gran Turismo** at Brand Central.
2. No tuning shop parts beyond what the car comes with. Its settings sheet:

   | Setting | Front | Rear |
   |---|---|---|
   | Tires | Racing: Soft | Racing: Soft |
   | Suspension | Fully Customisable | |
   | Body height (mm) | 80 | 80 |
   | Anti-roll bar | 5 | 5 |
   | Damping, compression (%) | 30 | 30 |
   | Damping, expansion (%) | 45 | 45 |
   | Natural frequency (Hz) | 6.10 | 6.10 |
   | Camber | 2.8 | 1.8 |
   | Toe | 0.10 | 0.20 |
   | Differential | Fully Customisable | |
   | Initial torque | 3 | 15 |
   | Acceleration sensitivity | 20 | 30 |
   | Braking sensitivity | 10 | 80 |
   | Torque-Vectoring Centre Differential | Normal | |
   | Downforce | 493 | 657 |
   | ECU | Fully Customisable, output 100% | |
   | Ballast | 0 kg | |
   | Power restrictor | 100% | |
   | Nitrous | None | |

   Result: PP 1397.70, 2,586 BHP, 749 kg.

3. **Transmission:** Fully Customisable: Racing, top speed adjustment **500 km/h**, with the last gear's maximum
   speed **310 km/h** (this project's change from the video).
4. **Gear ratios** (Manual Adjustment):

   | Gear | Ratio | Max speed |
   |---|---|---|
   | 1st | 4.799 | 82 km/h |
   | 2nd | 4.798 | 82 km/h |
   | 3rd | 4.796 | 82 km/h |
   | 4th | 4.795 | 82 km/h |
   | 5th | 4.794 | 82 km/h |
   | 6th | 4.793 | 82 km/h |
   | 7th | 1.325 | 310 km/h |
   | Final | 5.130 | |

## The race

Daytona International Speedway, **Tri-Oval** layout, **Custom Race**.

| Setting | Value |
|---|---|
| Laps | 37 |
| Cars | 20 |
| Start | Rolling Start, Rolling Start Interval 20 m |
| Starting grid | 20 (back of the grid) |
| Difficulty | Professional |
| Opponents | Cars from your garage: replace every rival with the tuned Tomahawk |
| Boost | Off |
| Mechanical damage | None |
| Fuel consumption | Off |
| Tire wear | Off |
| Slipstream | Weak |
| BoP | Off |

Save it as a race setting so you can load it every time (the author's is called "Money Grind").

## Payout

1st place, entering the lobby on the Slow sheet:

| Payout | When |
|---|---|
| Cr. 315,800 | by default |
| Cr. 505,300 | once the Daytona Circuit Experience is done in all gold |
| Cr. 757,950 | 505,300 plus the clean race bonus (+50%), which any car contact loses |

## Start position

gt7mg starts from the lobby. Before `gt7mg run`:

1. Load the saved race setting and enter the race lobby with the **Slow** sheet.
2. Switch to **Fast**.
3. Leave the pointer on **Start**.

Check that the Tomahawk is on the sheet above, too: rivals race with the sheet that car has selected.

It also takes over a race in progress, a paused race or a post-race screen (results, rewards, replay, race result).
On any other screen it logs `not touching this screen` and exits with code 2.

## Controls

Ours replace the video's motion-sensor method. A virtual pad has no gyro, so:

- Options > Controller Settings > Buttons Configuration > **Steering Controls = Left stick**.
- **R1 = Nitrous/Overtake** (instead of Change View).
- **Transmission = Automatic.** gt7mg does not shift. Before the first race of each run it opens Settings > Assistance
  Settings in the race lobby and switches Manual to Automatic for you (about 25 seconds).
- Vibration settings do not matter.

Then follow [Getting started](../getting-started/#first-run).
