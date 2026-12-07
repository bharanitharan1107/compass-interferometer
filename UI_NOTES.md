# Current UI Map

## Project files

- `index.html` is the complete page shell. It contains the handheld bezel/title plate, corner badge canvases, the 800x600 `gameCanvas`, a welcome screen with sound-choice buttons, the live status bar, the five-step how-to-play guide, the font and stylesheet links, and the deferred `game.js` script.
- `style.css` supplies design tokens, light/dark variants, the bezel, title plate, CRT screen and scanlines, welcome layout, loader styling, responsive canvas sizing, and the numbered how-to-play panel.
- `game.js` contains the game state, level configuration, simulation, pointer and keyboard input, all Canvas drawing, and the animation loop.
- `README.md` documents the current game rules, controls, levels, and tuning.
- `NOTES.md` records the prior G1155 implementation map and tuning decisions.
- `.gitignore` ignores operating-system metadata.
- `/reference/g1155-pixel-preview.html` was not present during inspection.

## UI and interaction locations

- **HTML shell:** `index.html` has a main handheld frame, title plate, two pixel compass badges, a screen wrapper with the game canvas and scanline layer, and an accessible welcome screen with sound-choice buttons.
- **CSS and visual theme:** `style.css` defines retro-handheld color tokens, light/dark variants, the pixel font fallback, bezel, title plate, scanlines, welcome controls, and responsive screen frame.
- **Canvas rendering:** `draw()` in `game.js` composes the heading, level/time labels, pressure and energy gauges, hint, channel, ripples, splitter, storm/event banners, state overlay, and controls strip. Rendering helpers such as `drawChannels()`, `drawRipples()`, `drawPressureGauge()`, `drawEnergyGauge()`, and `drawPhaseOverlay()` are in the same file.
- **HUD:** The game draws level and remaining-time labels, a ten-segment timer, intensity, a block semicircle pressure gauge with stepped needle, and a ten-block energy meter. Three concise control-instruction rows remain painted into the bottom of the canvas.
- **Menus and cards:** The welcome HTML screen is shown first. `startFromWelcome()` stores the selected sound preference and starts play; the level briefing remains rendered by `drawPhaseOverlay()` for subsequent visits. That helper also draws cleared, failed, and final-clear cards. `drawInstructions()` supplies the Level 1 hint.
- **Input:** `handlePointerMove()` maps pointer coordinates through the canvas bounds and moves the splitter target. `handleKeyDown()` and `handleKeyUp()` process movement, retry, and progression. `handleCanvasClick()` starts, retries, or advances depending on the current phase.
- **Sound:** The welcome screen and persistent status-bar toggle update `soundEnabled`. `syncSoundOutput()` lazily creates/resumes WebAudio only after sound is enabled by a user click; `playSound()` drives the cancel, leak, storm-warning, win, and fail beeps. A shared gain node silences any active tone immediately when sound is switched off.

## Current UI behavior

- A welcome screen offers SOUND ON/OFF and starts the first level. The existing level-intro card remains in the game flow for later levels.
- The play view uses a CRT-style screen and a single vertical channel. Ripples are nested rotated square outlines, the splitter has a cyan notch, and cancel/leak events use expanding square bursts.
- Pressure is shown on a color-zoned semicircle gauge with a pixel-stepped needle and redline label. Timer progress and Energy use segmented blocks.
- Storm and ripple events appear as short centered banners. A separate live status bar announces the welcome selection, current level objective, storms, and outcomes.
- A centered title plate and two original pixel compass badges frame the screen. The welcome panel contains its own compass icon, short instructions, segmented loader, and sound-selection buttons.
- A numbered five-step guide beneath the game explains the falling ripples, splitter controls, cancellation, pressure redline, and restart in plain language.
- A static scanline overlay sits above the game canvas and does not intercept pointer input. The loader animation is disabled under reduced-motion preferences. Active storms tint the channel purple; leaks briefly show a red screen border.
- The current canvas is 800x600 internally and fluidly scaled by CSS. Its game pointer handling accounts for the canvas's displayed size.
- Visible page and Canvas labels are uppercase. Buttons keep at least 44px height and show a theme-aware keyboard focus outline; reduced-motion preferences suppress animation and transitions.
- At narrow widths, the welcome panel compacts its compass, copy, and loader so both sound choices remain visible without horizontal or vertical clipping.

## Restyling boundaries and recorded choices

- Keep all game rules, level values, timing, pressure thresholds, movement, collision, and transitions unchanged. UI changes may add presentation state, accessible controls, and sound feedback, but should not alter simulation outcomes.
- Use only original compass art created in code; no external image assets or third-party character/logo references.
- Keep the canvas as the game renderer and place new HTML UI around it. Add no framework or build step.
- Since no reference preview exists, use the requested design tokens and component descriptions as the visual source of truth.
