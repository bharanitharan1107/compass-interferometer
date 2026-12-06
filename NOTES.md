# Existing Game Map

## File map

- `index.html` - document shell, canvas element, and `game.js` script entry point.
- `game.js` - game state, level data, drawing, simulation, controls, and tutorial flow.
- `style.css` - centered, responsive canvas and dark page background.
- `README.md` - current game overview, controls, chart descriptions, and original physics notes.
- `.gitignore` - ignores common OS metadata files.
- `/reference/g1155-preview.html` - not present in the repository; no external reference behavior or numbers were available to compare.

## Where things live

- **Game loop:** `gameLoop()` at the bottom of `game.js` computes frame delta, calls `update()`, then `draw()`.
- **Input:** `handleKeyDown()` handles tutorial navigation, level/rig keys, Strength, Timing, and restart. `handleCanvasClick()` selects a rig, and `handleWheel()` adjusts Strength.
- **Levels and shared physics:** `CONFIG` and `LEVELS` are near the top of `game.js`. `createChannels()` and `createRigs()` initialize level-specific state.
- **Ripples:** there are no falling ripple entities. Each channel currently stores an amplitude and phase phasor; `getBadWave()` combines adjacent phasors for the Gauntlet, and `update()` drifts them over time.
- **Splitters:** each rig stores `strengthAngle` and `timingPosition`. `drawRig()`, `getPlayerWave()`, and `calculateResidual()` draw and calculate the player's cancelling wave.
- **Pressure gauge:** `drawPressureGauge()` renders the gauge. `update()` adds the sum of channel residuals every frame, subtracts shared relief, and clamps pressure to 0-100.
- **HUD and visuals:** `draw()` lays out the title, level, selected rig, gauge, instructions, channels, storms, wave graphs, timer, overlays, and controls. Supporting renderers include `drawChannels()`, `drawStorms()`, and `drawWaveGraphs()`.
- **Restart and outcomes:** `restartLevel()` clears the active level state. `update()` sets win/loss phases; `handleKeyDown()` maps R to restart and Enter to retry or advance.

## Conflicts with the requested G1155 behavior

- The current game is a phasor-cancellation management game with three horizontal channels, not a single vertical channel with falling ripples and a central gauge.
- There are no ripple spawn intervals, ages, falling speeds, per-ripple sizes, crossing events, or exactly +10% leak events. Pressure currently changes continuously from residual magnitudes.
- Pressure uses a 0-100 scale and level redlines of 100, 90, and 80. The requested gauge is 0-50 with a fixed 40% redline. Existing venting is one shared `CONFIG.relief` value; it is not level-specific.
- The current levels are named Calm Chart, Storm Lanes, and Cartographer's Gauntlet with 45/75/100-second durations. They do not match the requested Light Storms, Declination Storms, and Core Surge, each lasting 60 seconds.
- Level 1 currently has no storms. Existing storms block rigs and periodically overlap in Level 3; they do not have a 1.6-second warning followed by channel-wide sway and a 25% speed boost.
- There is no 5-second intensity ramp, energy meter, movement-distance drain, low-energy movement penalty, or current-level-specific Space/click retry behavior.
- The current fail screen says "Route lost"; a completed final level has no separate "All 3 levels cleared" screen.
- Numeric layout, wave, and color values remain in drawing/simulation code as literals. The new G1155 tunable ripple and storm values need to be centralized in configuration.

The least disruptive path is to preserve the existing Canvas page, game loop, render/update split, and level lifecycle, then replace the phasor-based channel simulation with configured falling-ripple state and adapt the existing HUD/screens to the new pressure and resource rules.

## G1155 implementation decisions

- The table's single "First storm / gap" value is used for both the first-storm delay and the recurring storm gap.
- Intensity starts at step 1 and increases once every five seconds, up to step 8.
- The spec does not set mover speed or energy cost per distance; use 220 canvas pixels per second and 0.12 energy per pixel. The initial 0.08 tuning was too low to overcome 20 energy/second refill during continuous movement, so it was raised to make movement a real resource tradeoff.
- A level fails only when pressure is strictly greater than 40%, matching "above 40" rather than failing at exactly 40%.
