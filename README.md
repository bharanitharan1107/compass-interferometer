# Azimuth Needle

Slide a wave-splitter along an interferometer unit to cancel destructive ripples in a narrow channel, and keep the central pressure gauge under its redline while declination storms push the ripples off course.

## Run the game

Serve this folder with any static web server, then open its `index.html` page (for example, run `python -m http.server 8000` and visit `http://localhost:8000`). The game uses plain HTML, CSS, and JavaScript ES modules, with no dependencies or build step. It loads Silkscreen from Google Fonts when available and falls back to Courier New; all artwork is drawn in code.

## How to play in 30 seconds

1. Choose **Sound On** or **Sound Off** to start. On later level briefings, press **Space**, **Enter**, or click.
2. Watch each ripple fall toward the white bar. Move the bar underneath a ripple as it crosses the bar's line to cancel it.
3. Any ripple that passes uncancelled adds **10% Pressure**. Pressure vents slowly, but going above **40%** fails the level.
4. Keep Pressure at or below the redline for the full **60 seconds**. Moving uses Energy; it refills while you play. Storms briefly make ripples faster and more erratic.

The first level shows a short hint for its first 12 seconds. The pressure gauge shows the safe, warning, and red zones; the event banners confirm cancellations, leaks, and storms.

## Controls

| Input | Action |
| --- | --- |
| Mouse over the channel | Move the splitter toward the pointer |
| `Left` / `Right` or `A` / `D` | Move the splitter |
| `R` | Instantly restart the current level |
| `Space`, `Enter`, or click | Begin a briefing, continue after a clear, retry after failure, or restart after the final card |

The live status and sound toggle remain visible below the Canvas; the how-to-play guide is directly beneath them.

## Pixel handheld screenshots

These captures show the running game and the how-to-play guide at two viewport widths:

### 360px viewport

![Azimuth Needle running at a 360px viewport](screenshots/azimuth-needle-360.png)

### 1200px viewport

![Azimuth Needle running at a 1200px viewport](screenshots/azimuth-needle-1200.png)

## Changing the design tokens

The shared handheld colors, font stack, and letter spacing are CSS custom properties near the top of `style.css`, inside `:root`. Change tokens such as `--page-background`, `--bezel-color`, `--ink-color`, `--screen-background`, `--text-color`, and `--accent-color` to restyle the page without touching gameplay. The light-theme overrides are grouped under `@media (prefers-color-scheme: light)`; adjust those values too when a token has a separate light palette. Keep text and focus colors high-contrast against their backgrounds.

Canvas colors are read from CSS custom properties through `getThemeColor()` in `game.js`. The Canvas resolution is 640x400 and scales fluidly with the page.

## Levels

All levels last 60 seconds. Ripples sway inside the channel; every five seconds, their speed and spawn rate increase, up to Intensity 8. Each storm has a 1.6-second warning followed by five seconds of wider sway and 25% faster movement.

| Level | Speed (px/s) | Spawn interval (s) | Sway / storm sway (px) | Large ripples | Small / large radius (px) | First storm / gap (s) | Pressure vent (%/s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Light Storms | 60 | 2.2-3.4 | 24 / 40 | 0% | 12 / 17 | 16 / 16 | 2.0 |
| Declination Storms | 75 | 1.8-3.0 | 34 / 55 | 20% | 9 / 14 | 13 / 13 | 1.8 |
| Core Surge | 90 | 1.5-2.6 | 44 / 70 | 30% | 6 / 11 | 10 / 10 | 1.8 |

## Tuning or adding a level

Tunable values are grouped in the `LEVELS` object near the top of `game.js`. Shared settings cover the Canvas, channel, splitter, pressure gauge, Energy, intensity, storms, hint, event messages, audio, and HUD. Each entry in `LEVELS.levels` controls one level's name, objectives, 60-second duration, ripple speed and spawn interval, sway, ripple sizes, storm schedule, and Pressure vent rate.

To add a level, add another object to `LEVELS.levels` with the same fields as the existing entries. The intro, timer, storm schedule, and level transitions read from this array. Keep `firstStormSeconds` and `stormGapSeconds` aligned if the first-storm/gap tuning should use one interval, as the current levels do.

The Energy tuning uses a 220 px/s mover, a cost of 0.12 Energy per pixel moved, 20 Energy restored per second, and 30% movement speed while empty. These values are shared settings in `LEVELS.energy` and `LEVELS.mover`.

## Technical notes

The original technical term for the falling destructive wave is a **Bad wave**. Its horizontal position follows `x = baseX + sin(age * 2.2 + phase) * swayAmplitude`, clamped to the channel. The splitter cancels it when `abs(ripple.x - splitter.x) < 18 + ripple radius` at the crossing. Every uncancelled crossing adds exactly 10 Pressure; Pressure then vents at the current level's configured rate. The gauge spans 0-50%, with green through 25%, amber through 40%, and red above the 40% redline.

The game loop and rendering remain in `game.js`; `index.html` and `style.css` provide the page and responsive canvas. No frameworks, build tools, or external artwork are used.
