# Daylight Mirror — a Pixel Clock

Hello World · Week 6 · Xinyu (Aria) Hang

A round mirror made of text that is also a clock.
It combines the two options from this week: **custom pixel display** + **clock**.

## What it does

- **You, written in characters.** The webcam is turned into a grid of characters. Bright parts get dense characters (`# % @`), dark parts get light ones (`. : -`).
- **A round mirror.** Inside the ring the characters are sharp and bright. Outside the ring they fade away, like the edge of a real mirror.
- **Blurry photo behind.** The webcam is also drawn very soft and blurry in the background, with film grain on top.
- **The ring is the clock.** The metal arc grows around the ring once every minute (seconds). Two thin hands show hours and minutes. The design is inspired by ring-shaped desk lamp clocks (a thin ring, a rod, small metal balls).
- **Colors follow the light of the day.** Cool blue at night, rose at dawn, paper white at noon, copper at sunset. The ring is brass in the day and silver at night.
- **Quiet typography.** A serif title, small mono text, the time under the ring, and how long until the next sunrise or sunset.

## How to run

1. Open this folder in VS Code.
2. Select `index.html` and click **Go Live** (Live Server).
3. Allow camera access in the browser.

The webcam only works on `http://localhost` or `https://`, not when you double-click the file (`file://`).
If there is no camera, the page still runs and uses moving noise instead.

## Keys

| Key | Action |
| --- | --- |
| `D` | Demo mode: a whole day passes in about 12 seconds |
| `S` | Change style: ascii → halftone (dots) → blocks |
| `T` | Hide / show the text around the edges |
| `↑` / `↓` | Bigger / smaller characters |

## Assignment checklist

- Nested loops create the grid and read the webcam pixels
- Six classes organize the code
- Comments explain the key ideas
- Bonus: three pixel styles, auto contrast, color that changes with the time of day, and a pixel clock that combines both options

## How the code works

Six classes, all in `sketch.js`:

- **`Grade`** keeps colors for key hours of the day (tint, ink, metal) and blends between them.
- **`Grain`** makes one small square of noise and lays it over the image every frame, so it looks like film.
- **`Mirror`** draws the camera into a tiny canvas where one pixel = one cell, then reads the brightness with the pixel array formula `(y * width + x) * 4`. It uses auto contrast, so it works in dark and bright rooms. It also draws the blurry background.
- **`Glyphs`** turns brightness into characters, dots or blocks. Cells are sorted into 8 "alpha buckets" so it stays fast. The layer is drawn twice: once blurred (glow), once sharp.
- **`Ring`** draws the clock: the seconds arc, ticks, rod, metal balls and the two hands. `insideAmount()` tells each cell if it is inside the mirror.
- **`Caption`** draws the small text around the edges.

## Versions

- `backup-v1/` — first version (hearts)
- `backup-v2-sun/` — second version (hearts + sun, moon, rainbow)
- main folder — v3 (text mirror + ring clock)

---

## Semester notes (added Nov 30, 2026)

### What I learned

Together with this week's class content, I learned to use the **webcam as input** in my code, so people can interact with the work through a camera.

### Credits

- **Made by:** Aria (Xinyu Hang).
- **AI:** I used AI help when writing the code. (Details not recorded.)
- **Library:** p5.js (in `libraries/`).
- **Original repository (with history):** https://github.com/AriaHang/hello-world-week6
