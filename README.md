# Azimuth Protocol

Azimuth Protocol is a single-screen Canvas game about operating an interferometer on a sea chart. Guide a white splitter along one narrow channel to cancel falling ripples before they leak Pressure into the ship's route.

## Run the game

Open `index.html` in a modern browser. The game uses plain HTML, CSS, and JavaScript with no dependencies or build step. It loads Silkscreen from Google Fonts when available and falls back to Courier New; all artwork is drawn in code.

## How to play in 30 seconds

1. Press **Enter** on the level briefing.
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
| `Enter` | Begin a level briefing, continue after a clear, or start again after the final card |
| `Space` or click | Retry the same level after failure |

The controls remain visible along the bottom of the screen.

## Pixel handheld screenshots

These captures show the running game and the how-to-play guide at two viewport widths:

### 360px viewport

![Azimuth Protocol running at a 360px viewport](screenshots/azimuth-protocol-360.png)

### 1200px viewport

![Azimuth Protocol running at a 1200px viewport](screenshots/azimuth-protocol-1200.png)

## Changing the design tokens

The shared handheld colors, font stack, and letter spacing are CSS custom properties near the top of `style.css`, inside `:root`. Change tokens such as `--page-background`, `--bezel-color`, `--ink-color`, `--screen-background`, `--text-color`, and `--accent-color` to restyle the page without touching gameplay. The light-theme overrides are grouped under `@media (prefers-color-scheme: light)`; adjust those values too when a token has a separate light palette. Keep text and focus colors high-contrast against their backgrounds.

Some Canvas colors read these CSS tokens through `getThemeColor()` in `game.js`; the remaining fixed Canvas colors are defined alongside their drawing helpers. Gameplay tuning remains separate in `GAMEPLAY_CONFIG`.

## Levels

All levels last 60 seconds. Ripples sway inside the channel; every five seconds, their speed and spawn rate increase, up to Intensity 8. Each storm has a 1.6-second warning followed by five seconds of wider sway and 25% faster movement.

| Level | Speed (px/s) | Spawn interval (s) | Sway / storm sway (px) | Large ripples | Small / large radius (px) | First storm / gap (s) | Pressure vent (%/s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Light Storms | 60 | 2.2-3.4 | 24 / 40 | 0% | 12 / 17 | 16 / 16 | 2.0 |
| Declination Storms | 75 | 1.8-3.0 | 34 / 55 | 20% | 9 / 14 | 13 / 13 | 1.8 |
| Core Surge | 90 | 1.5-2.6 | 44 / 70 | 30% | 6 / 11 | 10 / 10 | 1.8 |

## Tuning or adding a level

Gameplay values live together in the `GAMEPLAY_CONFIG` object near the top of `game.js`. Change shared settings there for the channel, splitter, pressure gauge, Energy, intensity, storms, hint, and event messages. Each entry in `GAMEPLAY_CONFIG.levels` controls one level's name, objectives, 60-second duration, ripple speed and spawn interval, sway, ripple sizes, storm schedule, and Pressure vent rate.

To add a level, add another object to `GAMEPLAY_CONFIG.levels` with the same fields as the existing entries. The intro, timer, storm schedule, and level transitions read from this array. Keep `firstStormSeconds` and `stormGapSeconds` aligned if the first-storm/gap tuning should use one interval, as the current levels do.

The Energy tuning uses a 220 px/s mover, a cost of 0.12 Energy per pixel moved, 20 Energy restored per second, and 30% movement speed while empty. These values are shared settings and can be adjusted in `GAMEPLAY_CONFIG.energy` and `GAMEPLAY_CONFIG.mover`.

## Technical notes

The original technical term for the falling destructive wave is a **Bad wave**. Its horizontal position follows `x = baseX + sin(age * 2.2 + phase) * swayAmplitude`, clamped to the channel. The splitter cancels it when `abs(ripple.x - splitter.x) < 18 + ripple radius` at the crossing. Every uncancelled crossing adds exactly 10 Pressure; Pressure then vents at the current level's configured rate. The gauge spans 0-50%, with green through 25%, amber through 40%, and red above the 40% redline.

The game loop and rendering remain in `game.js`; `index.html` and `style.css` provide the page and responsive canvas. No frameworks, build tools, or external artwork are used.
