# Azimuth Needle

Azimuth Needle is a single-screen browser game about keeping a ship safe on a sea chart. Destructive waves travel through narrow channels and raise Pressure. Tune your own wave to cancel them, then keep Pressure below the red danger line until the route timer ends.

## Run the game

Open `index.html` in a modern browser. No install, build step, framework, or external asset is needed.

## Start playing

At the start, choose **Enter** to see the illustrated three-screen lesson or **S** to skip straight to Calm Chart. In the lesson, press **Enter** to advance or **S** to skip. The controls are also shown along the bottom of the screen.

## Controls

| Input | Action |
| --- | --- |
| `1`-`5` or click a channel | Select that rig |
| `A` / `D` or mouse wheel | Turn the Strength dial |
| `W` / `S` or `Up` / `Down` | Move the Timing slider |
| `R` | Restart the current level immediately |
| `Enter` | Continue to the next level after a win, or retry after a loss |

Level 1 automatically matches wave strength, so only the Timing slider is active there. Strength control unlocks in Level 2.

## Goal and feedback

Keep Pressure below the red marker until the timer reaches zero. If Pressure reaches the danger line, the route is lost. A storm can also block a channel; select a free rig to keep working. If storms block the whole route while Pressure is high, the route closes.

For the selected channel, the chart displays the red bad wave, the blue player wave, and their white sum wave. Flatten the white line to reduce the channel's residual and Pressure. Channel borders turn red when the residual is high, yellow when it is close, and green when the waves are nearly cancelled.

## Charts

1. **Calm Chart** - one channel, slow drift, automatic strength matching, an always-visible timing hint, 45 seconds, and a Pressure limit of 100.
2. **Storm Lanes** - three channels, both controls, hints after three seconds of struggling, and storms about every 15 seconds. Survive 75 seconds with Pressure below 90.
3. **Cartographer's Gauntlet** - five channels, fast drift, no hints, overlapping storms about every 8 seconds, and neighboring channels leaking waves into one another. Survive 100 seconds with Pressure below 80.

## Technical notes

The on-screen **Strength dial** is the azimuth needle angle `theta`. The emitted wave strength is `a = maxStrength * abs(cos(theta))`.

The **Timing slider** is the wave-splitter position `p` from 0 to 1. It sets player phase to `psi = 2 * PI * p + PI`.

The **Bad wave** is the destructive ripple, represented in code as a drifting phasor `{A, phi}`. The residual is the magnitude of the bad-wave phasor plus the player-wave phasor; zero means perfect cancellation. Each frame, Pressure changes by `sum(residuals) * k * dt - relief * dt`, clamped to 0 through 100.

The **Storm** is the declination storm. It blocks its channel's rig output while active. In the Gauntlet, each bad-wave phasor also receives a small contribution from its neighboring channels.

Shared physics constants (`k`, relief, maximum strength, and drift speed) are in `CONFIG`; chart-specific settings are in the `LEVELS` array in `game.js`.
