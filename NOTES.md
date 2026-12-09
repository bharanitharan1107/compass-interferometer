# Azimuth Needle Game Map

## Files

- `index.html` provides the Azimuth Needle handheld page, sound controls, help text, and 640x400 game Canvas.
- `style.css` defines the handheld styling, theme tokens, focus states, and responsive layout.
- `game.js` is an ES module that owns the `LEVELS` configuration, state, simulation, input, rendering, audio, and level transitions.
- `README.md` explains play, controls, level tuning, and the technical terms.
- `UI_NOTES.md` records visual and responsive design decisions.
- `screenshots/` holds the documented responsive captures.

## Current implementation map

- **Game loop:** `gameLoop()` computes frame delta and calls `update()` and `draw()`.
- **Configuration and levels:** the single `LEVELS` object near the top of `game.js` holds game rules, the three levels, audio, Canvas/HUD layout, and related tuning.
- **Ripples:** `spawnRipple()` creates configured ripples; `updateRipples()` applies intensity and storm speed/sway, tests the splitter crossing, and records cancellation or a +10 Pressure leak; `drawRipples()` renders their sizes.
- **Splitter and Energy:** `handlePointerMove()`, `handleKeyDown()`, and `handleKeyUp()` set movement targets/directions. `updateMover()` applies speed limits, distance-based Energy cost, and refill. `drawMover()` and `drawEnergyGauge()` render them.
- **Storms:** `updateStorms()` cycles idle, warning, and active states for every level. `drawStormBanner()` shows the time to the next storm or current phase.
- **Pressure:** `update()` vents Pressure at the active level's rate and fails only above the configured 40% redline. `drawPressureGauge()` renders the 0-50 scale and its green, amber, and red zones.
- **HUD and feedback:** `draw()` composes the current level, timer, intensity, gauges, channel, hint, storm/event banners, and overlays; the live status bar and controls guide sit below the Canvas.
- **Screens and restart:** `drawPhaseOverlay()` draws briefing and outcome cards. `restartLevel()` resets the current level; `showLevelIntro()` and `continueAfterClear()` handle progression and the final-clear state.
- **Sea chart:** `drawChannels()` draws the channel grid, coordinate labels, pixel compass rose, and storm tint behind the ripples.

## Implemented behavior and tuning decisions

- The Canvas is 640x400 internally; pointer positions are mapped through its displayed bounds so CSS scaling does not change aim.
- The first-storm delay and recurring storm gap both use each level's table value.
- Intensity starts at 1, rises every five seconds, and caps at 8.
- The splitter moves at 220 px/s, costs 0.12 Energy per pixel, refills at 20 Energy/s, and moves at 30% speed while empty. These values were unspecified; 0.08 Energy/px was initially tried but did not make movement a resource tradeoff against the refill rate.
- A level fails only when Pressure is strictly greater than 40%, matching the requested “above 40” condition.
- Each uncancelled ripple adds exactly 10 Pressure before level-specific venting is applied.
- Space, Enter, and click advance the relevant briefing/clear/final screens; Space, click, and R retry the same failed level.

## Spec alignment

The page title, 640x400 Canvas, ES-module loading, chart decorations, and unified `LEVELS` settings now match the requested project structure. The game already had the requested single-channel gameplay, three 60-second levels, ripple cancellation/leak feedback, pressure redline, Energy, intensity ramp, storms, responsive handheld presentation, sound options, and outcome screens; those mechanics remain intact.
