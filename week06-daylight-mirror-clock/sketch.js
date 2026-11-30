// Daylight Mirror (v3) — a round mirror made of text
// Hello World, Week 6 — Xinyu (Aria) Hang
//
// Idea: pixel mirror + clock.
// 1. The webcam becomes a soft, blurry "photo" in the background.
// 2. On top of it, your reflection is written with characters (ASCII).
//    Bright parts get dense characters (# @), dark parts get light ones (. :).
// 3. A thin ring in the middle is the clock face. Inside the ring the text is
//    sharp and bright, like a real round mirror. Outside it fades away.
// 4. The ring itself is the seconds: an open arc that closes once every minute.
//    Two thin hands show hours and minutes.
// 5. The color of everything follows the light of the day
//    (cool blue night, rose dawn, paper-white noon, copper sunset).
//
// Keys:
//   D = demo mode (a whole day passes in about 12 seconds)
//   S = change style: ascii -> halftone -> blocks
//   T = hide / show the text around the edges
//   UP / DOWN = bigger / smaller characters

// ---------------------------------------------------------------
// Settings
// ---------------------------------------------------------------
let cellW = 10; // width of one character cell (px)
let cellH = 16; // height of one character cell (px)

let capture;
let grade, grain, mirror, glyphs, ring, caption;

let demoMode = false;
let showText = true;

let styleNames = ["ascii", "halftone", "blocks"];
let styleName = "ascii";

let monoFont = '"JetBrains Mono", Menlo, monospace';
let serifFont = '"Instrument Serif", Georgia, serif';

// the sun's day, used for "sunset in ..."
let SUNRISE = 6.5;
let SUNSET = 18.5;

// screen sharpness: 2 on most Mac (retina) screens
let density = 1;

// ---------------------------------------------------------------
// Class 1: Grade
// The "color grade" of the day. For each key hour we keep:
//   tint  = color laid over the blurry background
//   ink   = color of the characters and hands
//   metal = color of the ring (brass in the day, silver at night)
// Between key hours the colors blend smoothly.
// ---------------------------------------------------------------
class Grade {
  constructor() {
    this.keys = [
      { h: 0, name: "midnight", tint: "#1c2645", ink: "#d3dcff", metal: "#a9b4c8" },
      { h: 5, name: "blue hour", tint: "#2c3360", ink: "#e1e2ff", metal: "#b8b9d6" },
      { h: 6.5, name: "dawn", tint: "#b77f78", ink: "#ffe8dd", metal: "#e2b08c" },
      { h: 9, name: "morning", tint: "#aab8b6", ink: "#fbf8f0", metal: "#d4b77e" },
      { h: 12, name: "noon", tint: "#d6cbb2", ink: "#fffbf2", metal: "#cfa65a" },
      { h: 15.5, name: "afternoon", tint: "#c8a273", ink: "#fff2dc", metal: "#c99447" },
      { h: 18.5, name: "sunset", tint: "#a9513a", ink: "#ffe0c2", metal: "#e39e5b" },
      { h: 20, name: "dusk", tint: "#4b3559", ink: "#f0dcff", metal: "#bba3cb" },
      { h: 24, name: "midnight", tint: "#1c2645", ink: "#d3dcff", metal: "#a9b4c8" },
    ];
    this.tint = [0, 0, 0];
    this.ink = [255, 255, 255];
    this.metal = [200, 170, 100];
    this.name = "";
  }

  update(hourFloat) {
    let a = this.keys[0];
    let b = this.keys[1];
    for (let i = 0; i < this.keys.length - 1; i++) {
      if (hourFloat >= this.keys[i].h && hourFloat < this.keys[i + 1].h) {
        a = this.keys[i];
        b = this.keys[i + 1];
      }
    }
    let amount = (hourFloat - a.h) / (b.h - a.h);
    this.tint = mixRgb(hexToRgb(a.tint), hexToRgb(b.tint), amount);
    this.ink = mixRgb(hexToRgb(a.ink), hexToRgb(b.ink), amount);
    this.metal = mixRgb(hexToRgb(a.metal), hexToRgb(b.metal), amount);
    this.name = amount < 0.5 ? a.name : b.name;
  }
}

// ---------------------------------------------------------------
// Class 2: Grain
// A small square of random noise, made once.
// Every frame we lay it over the picture at a random offset,
// so the whole image feels like old film.
// ---------------------------------------------------------------
class Grain {
  constructor() {
    this.tile = document.createElement("canvas");
    this.tile.width = this.tile.height = 200;
    let g = this.tile.getContext("2d");
    let img = g.createImageData(200, 200);
    for (let i = 0; i < img.data.length; i += 4) {
      let v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    this.pattern = drawingContext.createPattern(this.tile, "repeat");
  }

  draw() {
    let ctx = drawingContext;
    resetCanvasTransform();
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = 0.09;
    ctx.translate(random(-100, 0), random(-100, 0));
    ctx.fillStyle = this.pattern;
    ctx.fillRect(0, 0, width + 100, height + 100);
    ctx.restore();
  }
}

// ---------------------------------------------------------------
// Class 3: Mirror
// Reads the webcam into a grid of brightness values (0..1).
// It also draws the soft blurry background photo.
// ---------------------------------------------------------------
class Mirror {
  constructor() {
    this.small = document.createElement("canvas"); // tiny copy of the camera
    this.small.width = 96;
    this.small.height = 54;
    this.smallCtx = this.small.getContext("2d", { willReadFrequently: true });
    this.low = 40; // darkest value we have seen lately
    this.high = 200; // brightest value we have seen lately
    this.build();
  }

  // make the grid (call again when the size changes)
  build() {
    this.cols = floor(width / cellW);
    this.rows = floor(height / cellH);
    this.values = new Float32Array(this.cols * this.rows);
    this.sample = document.createElement("canvas"); // one pixel = one cell
    this.sample.width = this.cols;
    this.sample.height = this.rows;
    this.sampleCtx = this.sample.getContext("2d", { willReadFrequently: true });
  }

  hasCamera() {
    return capture && capture.elt.readyState >= 2;
  }

  // draw the camera (flipped like a mirror) into a small canvas, covering it
  drawCameraInto(ctx, w, h) {
    let v = capture.elt;
    let scale = max(w / v.videoWidth, h / v.videoHeight);
    let vw = v.videoWidth * scale;
    let vh = v.videoHeight * scale;
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1); // mirror
    ctx.drawImage(v, (w - vw) / 2, (h - vh) / 2, vw, vh);
    ctx.restore();
  }

  update() {
    let n = this.cols * this.rows;
    if (!this.hasCamera()) {
      // no camera: soft moving noise, so the page still works
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          let v = noise(c * 0.05, r * 0.08, frameCount * 0.006);
          this.values[r * this.cols + c] = constrain((v - 0.3) * 2.2, 0, 1);
        }
      }
      return;
    }

    this.drawCameraInto(this.sampleCtx, this.cols, this.rows);
    let px = this.sampleCtx.getImageData(0, 0, this.cols, this.rows).data;

    // auto contrast: find the dark and bright ends of this picture
    let lo = 255;
    let hi = 0;
    for (let i = 0; i < n; i++) {
      let b = (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 3; // brightness
      if (b < lo) lo = b;
      if (b > hi) hi = b;
    }
    this.low = lerp(this.low, lo, 0.05);
    this.high = lerp(this.high, max(hi, this.low + 40), 0.05);

    for (let i = 0; i < n; i++) {
      let b = (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 3;
      let t = constrain((b - this.low) / (this.high - this.low), 0, 1);
      this.values[i] = lerp(this.values[i], t, 0.5); // smooth
    }
  }

  value(col, row) {
    return this.values[row * this.cols + col];
  }

  // the blurry background photo, tinted with the color of the hour
  drawBackground() {
    let ctx = drawingContext;
    resetCanvasTransform();

    if (this.hasCamera()) {
      // drawing the camera very small and then very big = free blur
      this.smallCtx.filter = "blur(1px)";
      this.drawCameraInto(this.smallCtx, this.small.width, this.small.height);
      ctx.save();
      ctx.imageSmoothingQuality = "high";
      ctx.filter = "blur(6px) saturate(0.55)";
      ctx.drawImage(this.small, -20, -20, width + 40, height + 40);
      ctx.restore();
    } else {
      let g = ctx.createRadialGradient(width * 0.5, height * 0.45, 0, width * 0.5, height * 0.45, width * 0.6);
      g.addColorStop(0, "#8a8478");
      g.addColorStop(1, "#2a2824");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    }

    // color of the hour (multiply keeps the shapes of the photo)
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = rgbText(grade.tint);
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    // darken a little, so the text is easy to read
    ctx.fillStyle = "rgba(12,10,14,0.32)";
    ctx.fillRect(0, 0, width, height);

    // vignette: darker corners
    let v = ctx.createRadialGradient(width / 2, height / 2, height * 0.3, width / 2, height / 2, width * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, width, height);
  }
}

// ---------------------------------------------------------------
// Class 4: Glyphs
// Turns the brightness grid into characters (or dots, or blocks).
// To keep it fast, cells are sorted into a few "alpha buckets"
// and each bucket is drawn in one go.
// ---------------------------------------------------------------
class Glyphs {
  constructor() {
    this.ramps = {
      ascii: " .·:-=+*#%@",
      blocks: " ·░▒▓█",
    };
    this.layer = document.createElement("canvas"); // characters are drawn here first
    this.resize();
  }

  resize() {
    this.layer.width = width * density;
    this.layer.height = height * density;
    this.ctx = this.layer.getContext("2d");
  }

  draw() {
    let g = this.ctx;
    g.setTransform(density, 0, 0, density, 0, 0);
    g.clearRect(0, 0, width, height);
    g.fillStyle = rgbText(grade.ink);

    let BUCKETS = 8;
    let buckets = [];
    for (let i = 0; i < BUCKETS; i++) buckets.push([]);

    for (let row = 0; row < mirror.rows; row++) {
      for (let col = 0; col < mirror.cols; col++) {
        let t = mirror.value(col, row);
        if (t < 0.06) continue; // too dark: leave it empty

        let x = col * cellW + cellW / 2;
        let y = row * cellH + cellH / 2;

        // inside the ring = sharp mirror, outside = faded
        let inside = ring.insideAmount(x, y);
        let alpha = pow(t, 1.4) * lerp(0.1, 1, inside);
        if (alpha < 0.04) continue;

        let b = min(BUCKETS - 1, floor(alpha * BUCKETS));
        buckets[b].push(x, y, t);
      }
    }

    if (styleName === "halftone") {
      // round dots: bigger when brighter (like newspaper printing)
      let maxR = min(cellW, cellH) * 0.62;
      for (let b = 0; b < BUCKETS; b++) {
        let list = buckets[b];
        if (!list.length) continue;
        let path = new Path2D();
        for (let i = 0; i < list.length; i += 3) {
          let r = list[i + 2] * maxR;
          path.moveTo(list[i] + r, list[i + 1]);
          path.arc(list[i], list[i + 1], r, 0, TWO_PI);
        }
        g.globalAlpha = (b + 1) / BUCKETS;
        g.fill(path);
      }
    } else {
      let ramp = this.ramps[styleName];
      g.font = `500 ${cellH * 0.82}px ${monoFont}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (let b = 0; b < BUCKETS; b++) {
        let list = buckets[b];
        if (!list.length) continue;
        g.globalAlpha = (b + 1) / BUCKETS;
        for (let i = 0; i < list.length; i += 3) {
          let k = min(ramp.length - 1, 1 + floor(list[i + 2] * (ramp.length - 1)));
          g.fillText(ramp[k], list[i], list[i + 1]);
        }
      }
    }
    g.globalAlpha = 1;

    // put the layer on screen twice: once blurred (a soft glow), once sharp
    let ctx = drawingContext;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    ctx.filter = `blur(${5 * density}px)`;
    ctx.globalAlpha = 0.45;
    ctx.drawImage(this.layer, 0, 0);
    ctx.restore();

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.layer, 0, 0);
    ctx.restore();
  }
}

// ---------------------------------------------------------------
// Class 5: Ring
// The clock face. Inspired by ring-shaped desk lamp clocks:
// a thin open ring + a vertical rod + small metal balls.
// - the ring grows around once per minute (seconds)
// - two thin hands show the hours and minutes
// ---------------------------------------------------------------
class Ring {
  constructor() {
    this.resize();
  }

  resize() {
    this.x = width / 2;
    this.y = height * 0.47;
    this.r = min(width, height) * 0.34;
  }

  // 1 inside the ring, 0 outside, soft edge in between
  insideAmount(x, y) {
    let d = dist(x, y, this.x, this.y) / this.r;
    return constrain((1.04 - d) / 0.1, 0, 1);
  }

  draw(t) {
    let ctx = drawingContext;
    resetCanvasTransform();
    let metal = grade.metal;
    let ink = grade.ink;
    let { x, y, r } = this;

    ctx.save();
    ctx.lineCap = "round";

    // 1. very faint full circle (the "glass" of the mirror)
    ctx.strokeStyle = rgbText(ink, 0.14);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TWO_PI);
    ctx.stroke();

    // 2. hour ticks, outside the ring
    for (let i = 0; i < 60; i++) {
      let a = (i / 60) * TWO_PI - HALF_PI;
      let big = i % 15 === 0;
      let mid = i % 5 === 0;
      if (!mid) continue;
      let r1 = r + 12;
      let r2 = r + (big ? 26 : 18);
      ctx.strokeStyle = rgbText(ink, big ? 0.7 : 0.35);
      ctx.lineWidth = big ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(x + cos(a) * r1, y + sin(a) * r1);
      ctx.lineTo(x + cos(a) * r2, y + sin(a) * r2);
      ctx.stroke();
    }

    // 3. the seconds arc: starts at the bottom, goes around once a minute
    let start = HALF_PI; // bottom
    let end = start + (t.s / 60) * TWO_PI;
    ctx.strokeStyle = rgbText(metal);
    ctx.lineWidth = 3;
    ctx.shadowColor = rgbText(metal, 0.6);
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(x, y, r, start, end);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // small metal balls: one fixed at the bottom, one at the tip of the arc
    metalBall(x + cos(start) * r, y + sin(start) * r, 6, metal);
    metalBall(x + cos(end) * r, y + sin(end) * r, 5, metal);

    // 4. a thin vertical rod through the top, with a ball (like a lamp)
    ctx.strokeStyle = rgbText(metal, 0.85);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - r - 48);
    ctx.lineTo(x, y - r + 10);
    ctx.stroke();
    metalBall(x, y - r - 52, 6, metal);

    // 5. the hands
    let hourAngle = ((t.h % 12) + t.m / 60) / 12 * TWO_PI - HALF_PI;
    let minuteAngle = (t.m + t.s / 60) / 60 * TWO_PI - HALF_PI;
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 8;
    hand(x, y, hourAngle, r * 0.5, 3, ink);
    hand(x, y, minuteAngle, r * 0.84, 1.5, ink);
    ctx.shadowBlur = 0;

    // center pin
    metalBall(x, y, 6, metal);
    ctx.restore();
  }
}

// ---------------------------------------------------------------
// Class 6: Caption
// Small, quiet typography around the edges — like a poster.
// ---------------------------------------------------------------
class Caption {
  draw(t, hourFloat) {
    let ctx = drawingContext;
    resetCanvasTransform();
    let ink = grade.ink;
    let m = 32; // margin

    ctx.save();
    ctx.fillStyle = rgbText(ink);
    ctx.textBaseline = "alphabetic";

    // the digital time, under the ring, with wide letter spacing
    let clockText = nf(t.h, 2) + " : " + nf(t.m, 2) + " : " + nf(floor(t.s), 2);
    ctx.textAlign = "center";
    ctx.font = `400 15px ${monoFont}`;
    spacedText(ctx, clockText, ring.x, ring.y + ring.r + 58, 3);
    ctx.font = `italic 24px ${serifFont}`;
    ctx.globalAlpha = 0.85;
    ctx.fillText(grade.name, ring.x, ring.y + ring.r + 88);
    ctx.globalAlpha = 1;

    if (showText) {
      // top left: title
      ctx.textAlign = "left";
      ctx.font = `italic 34px ${serifFont}`;
      ctx.fillText("Daylight Mirror", m, m + 26);
      ctx.font = `400 11px ${monoFont}`;
      ctx.globalAlpha = 0.6;
      spacedText(ctx, "A CLOCK YOU CAN SEE YOURSELF IN", m, m + 48, 1.5, "left");

      // top right: course + name
      ctx.textAlign = "right";
      spacedText(ctx, "HELLO WORLD — WEEK 06", width - m, m + 14, 1.5, "right");
      spacedText(ctx, "XINYU (ARIA) HANG", width - m, m + 32, 1.5, "right");

      // bottom left: keys
      ctx.textAlign = "left";
      ctx.globalAlpha = 0.45;
      let hint = demoMode
        ? "DEMO DAY — PRESS D TO STOP"
        : "D DEMO   S STYLE (" + styleName.toUpperCase() + ")   T TEXT   ↑↓ SIZE";
      spacedText(ctx, hint, m, height - m, 1.5, "left");

      // bottom right: next sunrise / sunset
      ctx.textAlign = "right";
      ctx.globalAlpha = 0.7;
      spacedText(ctx, nextSunEvent(hourFloat), width - m, height - m, 1.5, "right");
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------
// p5 setup
// ---------------------------------------------------------------
function setup() {
  createCanvas(windowWidth, windowHeight);
  density = min(displayDensity(), 2);
  pixelDensity(density);

  capture = createCapture(VIDEO);
  capture.size(320, 180);
  capture.hide();

  grade = new Grade();
  grain = new Grain();
  mirror = new Mirror();
  glyphs = new Glyphs();
  ring = new Ring();
  caption = new Caption();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  mirror.build();
  glyphs.resize();
  ring.resize();
}

// ---------------------------------------------------------------
// p5 draw
// ---------------------------------------------------------------
function draw() {
  let t = getTime();
  let hourFloat = t.h + t.m / 60;

  grade.update(hourFloat);
  mirror.update();

  mirror.drawBackground(); // 1. blurry photo, colored by the hour
  glyphs.draw(); //           2. your reflection in characters
  ring.draw(t); //            3. the clock
  caption.draw(t, hourFloat); // 4. small text
  grain.draw(); //            5. film grain on top of everything
}

// real time, or a fast fake day in demo mode
function getTime() {
  if (demoMode) {
    let totalMinutes = (frameCount * 2) % 1440;
    return { h: floor(totalMinutes / 60), m: totalMinutes % 60, s: (millis() / 1000) % 60 };
  }
  return { h: hour(), m: minute(), s: second() + (millis() % 1000) / 1000 };
}

// "SUNSET IN 2H 10M"
function nextSunEvent(hourFloat) {
  let up = hourFloat >= SUNRISE && hourFloat < SUNSET;
  let left = ((up ? SUNSET : SUNRISE) - hourFloat + 24) % 24;
  let h = floor(left);
  let m = floor((left - h) * 60);
  return (up ? "SUNSET" : "SUNRISE") + " IN " + h + "H " + nf(m, 2) + "M";
}

// ---------------------------------------------------------------
// Keyboard
// ---------------------------------------------------------------
function keyPressed() {
  if (key === "d" || key === "D") demoMode = !demoMode;
  if (key === "t" || key === "T") showText = !showText;
  if (key === "s" || key === "S") styleName = nextItem(styleNames, styleName);

  if (keyCode === UP_ARROW && cellW < 20) {
    cellW += 2;
    cellH = round(cellW * 1.6);
    mirror.build();
  }
  if (keyCode === DOWN_ARROW && cellW > 6) {
    cellW -= 2;
    cellH = round(cellW * 1.6);
    mirror.build();
  }
}

// ---------------------------------------------------------------
// Small drawing helpers
// ---------------------------------------------------------------

// a small shiny ball (like the brass balls on a lamp)
function metalBall(x, y, r, rgb) {
  let ctx = drawingContext;
  let g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, rgbText(mixRgb(rgb, [255, 255, 255], 0.75)));
  g.addColorStop(0.5, rgbText(rgb));
  g.addColorStop(1, rgbText(mixRgb(rgb, [0, 0, 0], 0.45)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TWO_PI);
  ctx.fill();
}

// a clock hand with a short tail behind the center
function hand(x, y, angle, length, weight, rgb) {
  let ctx = drawingContext;
  ctx.strokeStyle = rgbText(rgb);
  ctx.lineWidth = weight;
  ctx.beginPath();
  ctx.moveTo(x - cos(angle) * length * 0.12, y - sin(angle) * length * 0.12);
  ctx.lineTo(x + cos(angle) * length, y + sin(angle) * length);
  ctx.stroke();
}

// text with extra space between letters
function spacedText(ctx, str, x, y, spacing, align = "center") {
  if ("letterSpacing" in ctx) {
    ctx.letterSpacing = spacing + "px";
    ctx.textAlign = align;
    // letterSpacing adds space after the last letter too; shift to keep it centered
    let shift = align === "center" ? spacing / 2 : align === "right" ? spacing : 0;
    ctx.fillText(str, x + shift, y);
    ctx.letterSpacing = "0px";
  } else {
    ctx.textAlign = align;
    ctx.fillText(str, x, y);
  }
}

function resetCanvasTransform() {
  drawingContext.setTransform(density, 0, 0, density, 0, 0);
}

function nextItem(list, current) {
  return list[(list.indexOf(current) + 1) % list.length];
}

function hexToRgb(hex) {
  let n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(a, b, amount) {
  amount = constrain(amount, 0, 1);
  return [a[0] + (b[0] - a[0]) * amount, a[1] + (b[1] - a[1]) * amount, a[2] + (b[2] - a[2]) * amount];
}

// [r, g, b] -> "rgba(r,g,b,a)" for the raw canvas
function rgbText(rgb, alpha = 1) {
  return `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},${alpha})`;
}
