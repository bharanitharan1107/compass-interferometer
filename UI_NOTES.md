# Current UI Map

## Project files

- `index.html` is the complete page shell. It contains the 800x600 `gameCanvas`, its accessible fallback label, the stylesheet link, and the deferred `game.js` script.
- `style.css` supplies the centered page layout, dark background, system font, and responsive canvas sizing.
- `game.js` contains the game state, level configuration, simulation, pointer and keyboard input, all Canvas drawing, and the animation loop.
- `README.md` documents the current game rules, controls, levels, and tuning.
- `NOTES.md` records the prior G1155 implementation map and tuning decisions.
- `.gitignore` ignores operating-system metadata.
- `/reference/g1155-pixel-preview.html` was not present during inspection.

## UI and interaction locations

- **HTML shell:** `index.html` has one main element and one canvas. There are no HTML menus, buttons, or status-bar components.
- **CSS and visual theme:** `style.css` has a minimal dark page, centered 800px-wide main container, and a canvas that scales to its container while preserving its intrinsic aspect ratio.
- **Canvas rendering:** `draw()` in `game.js` composes the heading, level/time labels, pressure and energy gauges, hint, channel, ripples, splitter, storm/event banners, state overlay, and controls strip. Rendering helpers such as `drawChannels()`, `drawRipples()`, `drawPressureGauge()`, `drawEnergyGauge()`, and `drawPhaseOverlay()` are in the same file.
- **HUD:** The game draws level and elapsed-time text, remaining time, an intensity number, a horizontal pressure gauge with numeric labels and a redline marker, and an energy bar. The control instructions are painted into the bottom of the canvas.
- **Menus and cards:** The game starts with a level briefing rendered by `drawPhaseOverlay()`. The same helper draws cleared, failed, and final-clear cards. `drawInstructions()` supplies the Level 1 hint.
- **Input:** `handlePointerMove()` maps pointer coordinates through the canvas bounds and moves the splitter target. `handleKeyDown()` and `handleKeyUp()` process movement, retry, and progression. `handleCanvasClick()` starts, retries, or advances depending on the current phase.
- **Sound:** No audio or sound-effect code exists in the current project.

## Current UI behavior

- A level-intro card appears before play. Press Enter or click the canvas to begin.
- The play view uses a dark-blue background and a single outlined vertical channel. Ripples are smooth outlined circles; the splitter is a plain white rectangle.
- Pressure is shown on a horizontal bar with a redline indicator and percentage labels. Energy is shown as a horizontal fill bar.
- Storm and ripple events appear as short centered banners. There is no persistent live status line beyond the in-canvas HUD and control strip.
- The canvas contains the title and all labels; there is no separate title plate, badge, welcome/settings screen, segmented timer, tutorial panel, or HTML sound toggle.
- The page currently has no custom theme tokens, pixel font, scanline overlay, pixel compass art, explicit focusable controls, or reduced-motion styling.
- The current canvas is 800x600 internally and fluidly scaled by CSS. Its game pointer handling accounts for the canvas's displayed size.

## Restyling boundaries and recorded choices

- Keep all game rules, level values, timing, pressure thresholds, movement, collision, and transitions unchanged. UI changes may add presentation state, accessible controls, and sound feedback, but should not alter simulation outcomes.
- Use only original compass art created in code; no external image assets or third-party character/logo references.
- Keep the canvas as the game renderer and place new HTML UI around it. Add no framework or build step.
- Since no reference preview exists, use the requested design tokens and component descriptions as the visual source of truth.
