# G1155 Game Map

## Files

- `index.html` provides the single 800x600 Canvas page and loads `game.js`.
- `style.css` centers and scales the Canvas without external assets.
- `game.js` owns configuration, state, simulation, input, rendering, and level transitions.
- `README.md` explains play, controls, level tuning, and the technical terms.
- `/reference/g1155-preview.html` was not present when this redesign began.

## Current implementation map

- **Game loop:** `gameLoop()` computes frame delta and calls `update()` and `draw()`.
- **Configuration and levels:** `GAMEPLAY_CONFIG` near the top of `game.js` holds shared physics/UI tuning and the three level objects.
- **Ripples:** `spawnRipple()` creates configured ripples; `updateRipples()` applies intensity and storm speed/sway, tests the splitter crossing, and records cancellation or a +10 Pressure leak; `drawRipples()` renders their sizes.
- **Splitter and Energy:** `handlePointerMove()`, `handleKeyDown()`, and `handleKeyUp()` set movement targets/directions. `updateMover()` applies speed limits, distance-based Energy cost, and refill. `drawMover()` and `drawEnergyGauge()` render them.
- **Storms:** `updateStorms()` cycles idle, warning, and active states for every level. `drawStormBanner()` shows the time to the next storm or current phase.
- **Pressure:** `update()` vents Pressure at the active level's rate and fails only above the configured 40% redline. `drawPressureGauge()` renders the 0-50 scale and its green, amber, and red zones.
- **HUD and feedback:** `draw()` composes the current level, timer, intensity, gauges, channel, hint, storm/event banners, overlays, and persistent controls strip.
- **Screens and restart:** `drawPhaseOverlay()` draws briefing and outcome cards. `restartLevel()` resets the current level; `showLevelIntro()` and `continueAfterClear()` handle progression and the final-clear state.

## Implemented behavior and tuning decisions

- The first-storm delay and recurring storm gap both use each level's table value.
- Intensity starts at 1, rises every five seconds, and caps at 8.
- The splitter moves at 220 px/s, costs 0.12 Energy per pixel, refills at 20 Energy/s, and moves at 30% speed while empty. These values were unspecified; 0.08 Energy/px was initially tried but did not make movement a resource tradeoff against the refill rate.
- A level fails only when Pressure is strictly greater than 40%, matching the requested “above 40” condition.
- Each uncancelled ripple adds exactly 10 Pressure before level-specific venting is applied.

The previous multi-channel phasor setup, wave controls, variable level durations, and blocking storms have been removed from the active game. The updated README describes the current implementation.
