import "./style.css";
import Color from "colorjs.io";

type ExportFormat = "css" | "tailwind" | "dtcg";

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
const STEP_LIGHTNESS: Record<number, number> = {
  50: 0.975,
  100: 0.94,
  200: 0.875,
  300: 0.79,
  400: 0.695,
  500: 0.6,
  600: 0.51,
  700: 0.425,
  800: 0.345,
  900: 0.265,
  950: 0.19,
};

const SEED_PRESETS = [
  { name: "Ocean Cobalt", token: "ocean", l: 0.62, c: 0.19, h: 245 },
  { name: "Emerald Mint", token: "emerald", l: 0.66, c: 0.17, h: 162 },
  { name: "Ultraviolet", token: "violet", l: 0.58, c: 0.23, h: 292 },
  { name: "Sunset Coral", token: "coral", l: 0.65, c: 0.21, h: 28 },
  { name: "Amber Gold", token: "amber", l: 0.76, c: 0.17, h: 78 },
  { name: "Slate Neutral", token: "slate", l: 0.56, c: 0.025, h: 255 },
];

let seedL = 0.62;
let seedC = 0.19;
let seedH = 245;
let tokenName = "brand";
let fgHex = "#f8fafc";
let bgHex = "#0e3b7a";
let exportFormat: ExportFormat = "css";

const WHITE = new Color("srgb", [1, 1, 1]);
const BLACK = new Color("srgb", [0, 0, 0]);

function toHex6(c: Color): string {
  const srgb = c.to("srgb").toGamut({ space: "srgb" });
  const r = Math.round(Math.max(0, Math.min(1, srgb.coords[0])) * 255);
  const g = Math.round(Math.max(0, Math.min(1, srgb.coords[1])) * 255);
  const b = Math.round(Math.max(0, Math.min(1, srgb.coords[2])) * 255);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

function fmtOklch(l: number, c: number, h: number): string {
  return `oklch(${(l * 100).toFixed(1)}% ${c.toFixed(4)} ${h.toFixed(1)})`;
}

function computeScale() {
  return STEPS.map((step) => {
    const l = STEP_LIGHTNESS[step];
    // Bell-shaped chroma curve peaking at midtones and tapering at extremes
    const bell = Math.sin(Math.PI * Math.max(0.05, Math.min(0.95, l)));
    const targetC = Math.max(0, seedC * Math.pow(bell, 0.72));
    const raw = new Color("oklch", [l, targetC, seedH]);
    const p3Safe = raw.toGamut({ space: "p3" }).to("oklch");
    const cVal = Number(p3Safe.coords[1] || 0);
    const lVal = Number(p3Safe.coords[0] || l);
    const hVal = Number.isNaN(p3Safe.coords[2]) ? seedH : Number(p3Safe.coords[2]);
    const color = new Color("oklch", [lVal, cVal, hVal]);
    const hex = toHex6(color);
    const srgbColor = new Color(hex);
    const wcagWhite = srgbColor.contrast(WHITE, "WCAG21");
    const wcagBlack = srgbColor.contrast(BLACK, "WCAG21");
    const apcaWhite = Math.abs(srgbColor.contrast(WHITE, "APCA"));
    const apcaBlack = Math.abs(srgbColor.contrast(BLACK, "APCA"));
    const textOnSwatch = wcagWhite >= wcagBlack ? "#ffffff" : "#090d16";
    return {
      step,
      l: lVal,
      c: cVal,
      h: hVal,
      oklch: fmtOklch(lVal, cVal, hVal),
      hex,
      inSrgb: color.inGamut("srgb"),
      inP3: color.inGamut("p3"),
      wcagWhite,
      wcagBlack,
      apcaWhite,
      apcaBlack,
      textOnSwatch,
    };
  });
}

const app = document.getElementById("app")!;
app.innerHTML = `
  <div class="shell">
    <header class="topbar">
      <div class="brand">
        <img src="/favicon.svg" alt="OKLCH Studio" />
        <span>OKLCH Studio</span>
        <span class="brand-sub">Perceptual P3 Palette &amp; WCAG / APCA Contrast</span>
      </div>
      <div class="presets">
        ${SEED_PRESETS.map(
          (p, i) => `<button type="button" data-preset="${i}">${p.name}</button>`,
        ).join("")}
      </div>
    </header>

    <main class="container">
      <section class="top-grid">
        <div class="card">
          <div class="card-header">
            <h2 class="section-title">OKLCH Color Picker</h2>
            <div id="gamut-badges" class="gamut-badges"></div>
          </div>

          <div id="swatch-hero" class="swatch-hero">
            <span id="hero-oklch"></span>
            <span id="hero-hex"></span>
          </div>

          <div class="slider-group">
            <div class="slider-row">
              <div class="slider-head"><span>Lightness (L)</span><strong id="val-l">62.0%</strong></div>
              <input id="rng-l" type="range" min="0" max="1" step="0.005" value="${seedL}" />
            </div>
            <div class="slider-row">
              <div class="slider-head"><span>Chroma (C)</span><strong id="val-c">0.190</strong></div>
              <input id="rng-c" type="range" min="0" max="0.37" step="0.002" value="${seedC}" />
            </div>
            <div class="slider-row">
              <div class="slider-head"><span>Hue (H)</span><strong id="val-h">245°</strong></div>
              <input id="rng-h" type="range" min="0" max="360" step="1" value="${seedH}" />
            </div>
          </div>

          <div>
            <div class="gamut-canvas-wrap">
              <canvas id="gamut-canvas" width="340" height="170"></canvas>
            </div>
            <div class="gamut-legend">
              <span>Click/drag L–C Gamut Map</span>
              <span>Inner: sRGB · Outer: Display P3</span>
            </div>
          </div>

          <div style="display:flex;gap:8px;align-items:center">
            <input id="inp-parse" type="text" placeholder="Parse any CSS color (#38bdf8, oklch(...))" style="flex:1;font-family:var(--font-mono)" />
            <button id="btn-parse" type="button">Apply</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="section-title">Color Spaces &amp; Harmonies</h2>
            <div style="display:flex;gap:8px;align-items:center">
              <label style="font-size:12px;color:var(--muted)">Token Prefix:</label>
              <input id="inp-token" type="text" value="${tokenName}" style="width:110px;font-family:var(--font-mono)" />
            </div>
          </div>

          <div id="format-grid" class="format-grid"></div>

          <h3 class="section-title" style="margin-top:6px">Perceptual Color Harmonies</h3>
          <div id="harmony-row" class="harmony-row"></div>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h2 class="section-title">11-Step Perceptual Scale (50 – 950)</h2>
          <span style="font-size:12px;color:var(--muted)">Click swatch to copy oklch() · Use FG/BG buttons to test contrast</span>
        </div>
        <div id="scale-grid" class="scale-grid"></div>
      </section>

      <section class="bottom-grid">
        <div class="card">
          <div class="card-header">
            <h2 class="section-title">WCAG 2.1 &amp; APCA Contrast Studio</h2>
            <div style="display:flex;gap:6px">
              <button id="btn-swap" type="button">Swap FG/BG</button>
              <button id="btn-autofix" type="button" class="primary">Auto-Fix AA</button>
            </div>
          </div>

          <div class="contrast-inputs">
            <div class="color-input-chip">
              <span style="font-size:11px;color:var(--muted)">FG</span>
              <input id="fg-picker" type="color" value="${fgHex}" />
              <input id="fg-text" type="text" value="${fgHex}" />
            </div>
            <div class="color-input-chip">
              <span style="font-size:11px;color:var(--muted)">BG</span>
              <input id="bg-picker" type="color" value="${bgHex}" />
              <input id="bg-text" type="text" value="${bgHex}" />
            </div>
          </div>

          <div class="contrast-scores">
            <div class="score-box">
              <div class="score-title">WCAG 2.1 Ratio</div>
              <div id="wcag-score" class="score-big">-</div>
              <div id="wcag-badges" class="badge-row"></div>
            </div>
            <div class="score-box">
              <div class="score-title">APCA Perceptual (Lc)</div>
              <div id="apca-score" class="score-big">-</div>
              <div id="apca-badges" class="badge-row"></div>
            </div>
          </div>

          <div id="contrast-preview" class="contrast-preview">
            <h4>Accessible Typography Specimen</h4>
            <p>OKLCH maintains uniform perceived lightness across hues, making accessible UI palettes predictable across both sRGB and wide-gamut Display P3 screens.</p>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="section-title">Design Token Export</h2>
            <div class="export-tabs">
              <button type="button" class="export-tab active" data-fmt="css">CSS Variables</button>
              <button type="button" class="export-tab" data-fmt="tailwind">Tailwind v4</button>
              <button type="button" class="export-tab" data-fmt="dtcg">W3C JSON</button>
            </div>
          </div>
          <pre id="export-code" class="code-pre"></pre>
          <div style="display:flex;gap:8px">
            <button id="btn-copy-export" type="button" class="primary" style="flex:1">Copy Tokens</button>
            <button id="btn-dl-svg" type="button">Download SVG Swatches</button>
          </div>
        </div>
      </section>
    </main>
  </div>
  <div id="toast" class="toast" role="status" aria-live="polite"></div>
`;

const rngL = document.getElementById("rng-l") as HTMLInputElement;
const rngC = document.getElementById("rng-c") as HTMLInputElement;
const rngH = document.getElementById("rng-h") as HTMLInputElement;
const gamutCanvas = document.getElementById("gamut-canvas") as HTMLCanvasElement;
const inpParse = document.getElementById("inp-parse") as HTMLInputElement;
const inpToken = document.getElementById("inp-token") as HTMLInputElement;
const fgPicker = document.getElementById("fg-picker") as HTMLInputElement;
const fgText = document.getElementById("fg-text") as HTMLInputElement;
const bgPicker = document.getElementById("bg-picker") as HTMLInputElement;
const bgText = document.getElementById("bg-text") as HTMLInputElement;
const toastEl = document.getElementById("toast")!;

let toastTimer: number | undefined;
function showToast(msg: string) {
  toastEl.textContent = msg;
  toastEl.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove("visible"), 1800);
}

function copyText(text: string, label: string) {
  navigator.clipboard
    ?.writeText(text)
    .then(() => showToast(`Copied ${label}`))
    .catch(() => showToast("Clipboard unavailable"));
}

function drawGamutMap() {
  const ctx = gamutCanvas.getContext("2d")!;
  const w = gamutCanvas.width;
  const h = gamutCanvas.height;
  const img = ctx.createImageData(w, h);
  const maxC = 0.37;

  for (let y = 0; y < h; y++) {
    const c = (1 - y / (h - 1)) * maxC;
    for (let x = 0; x < w; x++) {
      const l = x / (w - 1);
      const col = new Color("oklch", [l, c, seedH]);
      const idx = (y * w + x) * 4;
      if (col.inGamut("srgb")) {
        const s = col.to("srgb");
        img.data[idx] = Math.round(Math.max(0, Math.min(1, s.coords[0])) * 255);
        img.data[idx + 1] = Math.round(Math.max(0, Math.min(1, s.coords[1])) * 255);
        img.data[idx + 2] = Math.round(Math.max(0, Math.min(1, s.coords[2])) * 255);
        img.data[idx + 3] = 255;
      } else if (col.inGamut("p3")) {
        const s = col.to("srgb").toGamut({ space: "srgb" });
        img.data[idx] = Math.round(Math.max(0, Math.min(1, s.coords[0])) * 215);
        img.data[idx + 1] = Math.round(Math.max(0, Math.min(1, s.coords[1])) * 215);
        img.data[idx + 2] = Math.round(Math.max(0, Math.min(1, s.coords[2])) * 215);
        img.data[idx + 3] = 200;
      } else {
        img.data[idx] = 12;
        img.data[idx + 1] = 18;
        img.data[idx + 2] = 32;
        img.data[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // Crosshair for current L, C
  const cx = seedL * (w - 1);
  const cy = (1 - Math.min(maxC, seedC) / maxC) * (h - 1);
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function renderContrast() {
  let fg: Color;
  let bg: Color;
  try {
    fg = new Color(fgHex).to("srgb");
    bg = new Color(bgHex).to("srgb");
  } catch {
    return;
  }

  const wcag = bg.contrast(fg, "WCAG21");
  const apca = bg.contrast(fg, "APCA");
  const apcaAbs = Math.abs(apca);

  document.getElementById("wcag-score")!.textContent = `${wcag.toFixed(2)} : 1`;
  document.getElementById("wcag-badges")!.innerHTML = [
    { label: "AA Normal (4.5)", ok: wcag >= 4.5 },
    { label: "AA Large (3.0)", ok: wcag >= 3.0 },
    { label: "AAA Normal (7.0)", ok: wcag >= 7.0 },
  ]
    .map((b) => `<span class="pill ${b.ok ? "ok" : "fail"}">${b.ok ? "PASS" : "FAIL"} ${b.label}</span>`)
    .join("");

  document.getElementById("apca-score")!.textContent = `Lc ${apca >= 0 ? "+" : ""}${apca.toFixed(1)}`;
  document.getElementById("apca-badges")!.innerHTML = [
    { label: "Body (≥60)", ok: apcaAbs >= 60 },
    { label: "Subhead (≥45)", ok: apcaAbs >= 45 },
    { label: "Large/UI (≥30)", ok: apcaAbs >= 30 },
  ]
    .map((b) => `<span class="pill ${b.ok ? "ok" : "fail"}">${b.ok ? "PASS" : "FAIL"} ${b.label}</span>`)
    .join("");

  const prev = document.getElementById("contrast-preview")!;
  prev.style.color = toHex6(fg);
  prev.style.background = toHex6(bg);
}

function buildExportCode(scale: ReturnType<typeof computeScale>): string {
  const safeName = tokenName.toLowerCase().replace(/[^a-z0-9_-]+/g, "-") || "brand";
  if (exportFormat === "tailwind") {
    const lines = ["@theme {"];
    for (const s of scale) {
      lines.push(`  --color-${safeName}-${s.step}: ${s.oklch}; /* ${s.hex} */`);
    }
    lines.push("}");
    return lines.join("\n");
  }
  if (exportFormat === "dtcg") {
    const obj: Record<string, { $value: string; $type: string; $description: string }> = {};
    for (const s of scale) {
      obj[String(s.step)] = {
        $value: s.oklch,
        $type: "color",
        $description: `sRGB fallback ${s.hex}`,
      };
    }
    return JSON.stringify({ [safeName]: obj }, null, 2);
  }
  const lines = [":root {"];
  for (const s of scale) {
    lines.push(`  --${safeName}-${s.step}: ${s.hex};`);
  }
  lines.push("}", "", "@supports (color: oklch(0% 0 0)) {", "  :root {");
  for (const s of scale) {
    lines.push(`    --${safeName}-${s.step}: ${s.oklch};`);
  }
  lines.push("  }", "}");
  return lines.join("\n");
}

function renderAll() {
  const color = new Color("oklch", [seedL, seedC, seedH]);
  const oklchStr = fmtOklch(seedL, seedC, seedH);
  const p3Str = color.to("p3").toString({ precision: 4 });
  const hexStr = toHex6(color);
  const rgbStr = color.to("srgb").toGamut({ space: "srgb" }).toString({ format: "rgb", precision: 3 });
  const hslStr = color.to("hsl").toGamut({ space: "srgb" }).toString({ precision: 3 });
  const inSrgb = color.inGamut("srgb");
  const inP3 = color.inGamut("p3");

  document.getElementById("val-l")!.textContent = `${(seedL * 100).toFixed(1)}%`;
  document.getElementById("val-c")!.textContent = seedC.toFixed(3);
  document.getElementById("val-h")!.textContent = `${Math.round(seedH)}°`;
  rngL.value = String(seedL);
  rngC.value = String(seedC);
  rngH.value = String(seedH);

  const hero = document.getElementById("swatch-hero")!;
  hero.style.background = hexStr;
  hero.style.background = oklchStr;
  const heroFg = new Color(hexStr).contrast(WHITE, "WCAG21") >= 4.5 ? "#ffffff" : "#090d16";
  hero.style.color = heroFg;
  document.getElementById("hero-oklch")!.textContent = oklchStr;
  document.getElementById("hero-hex")!.textContent = hexStr.toUpperCase();

  document.getElementById("gamut-badges")!.innerHTML = `
    <span class="pill ${inSrgb ? "ok" : "warn"}">${inSrgb ? "In sRGB" : "Wide Gamut"}</span>
    <span class="pill ${inP3 ? "ok" : "fail"}">${inP3 ? "In Display P3" : "Out of P3"}</span>
  `;

  drawGamutMap();

  const formats = [
    { label: "OKLCH", val: oklchStr },
    { label: "Display P3", val: p3Str },
    { label: "sRGB Hex", val: hexStr.toUpperCase() },
    { label: "RGB", val: rgbStr },
    { label: "HSL", val: hslStr },
    {
      label: "WCAG vs White / Black",
      val: `${new Color(hexStr).contrast(WHITE, "WCAG21").toFixed(2)}:1 / ${new Color(hexStr).contrast(BLACK, "WCAG21").toFixed(2)}:1`,
    },
  ];
  const formatGrid = document.getElementById("format-grid")!;
  formatGrid.innerHTML = "";
  for (const f of formats) {
    const row = document.createElement("div");
    row.className = "format-row";
    row.innerHTML = `<div class="format-label">${f.label}</div><div class="format-val">${f.val}</div>`;
    row.addEventListener("click", () => copyText(f.val, f.label));
    formatGrid.appendChild(row);
  }

  // Harmonies
  const harmonies = [
    { label: "Complementary (+180°)", h: (seedH + 180) % 360 },
    { label: "Analogous (-30°)", h: (seedH + 330) % 360 },
    { label: "Analogous (+30°)", h: (seedH + 30) % 360 },
    { label: "Triadic (+120°)", h: (seedH + 120) % 360 },
    { label: "Triadic (+240°)", h: (seedH + 240) % 360 },
  ];
  const harmonyRow = document.getElementById("harmony-row")!;
  harmonyRow.innerHTML = "";
  for (const hm of harmonies) {
    const hc = new Color("oklch", [seedL, seedC, hm.h]);
    const hHex = toHex6(hc);
    const hOk = fmtOklch(seedL, seedC, hm.h);
    const chip = document.createElement("div");
    chip.className = "harmony-chip";
    chip.innerHTML = `
      <div class="harmony-fill" style="background:${hHex};background:${hOk}"></div>
      <div class="harmony-meta"><div>${hm.label}</div><code>${hHex.toUpperCase()}</code></div>
    `;
    chip.addEventListener("click", () => {
      seedH = hm.h;
      renderAll();
    });
    harmonyRow.appendChild(chip);
  }

  // 11-step scale
  const scale = computeScale();
  const scaleGrid = document.getElementById("scale-grid")!;
  scaleGrid.innerHTML = "";
  for (const s of scale) {
    const card = document.createElement("div");
    card.className = "swatch-card";
    card.dataset.swatchStep = String(s.step);
    card.innerHTML = `
      <div class="swatch-color" style="background:${s.hex};background:${s.oklch};color:${s.textOnSwatch}">
        <span>${s.step}</span>
        <span>${s.hex.toUpperCase()}</span>
      </div>
      <div class="swatch-meta">
        <span>L ${(s.l * 100).toFixed(0)}% · C ${s.c.toFixed(3)}</span>
        <span>W ${s.wcagWhite.toFixed(1)} · B ${s.wcagBlack.toFixed(1)}</span>
        <span>APCA ${Math.round(Math.max(s.apcaWhite, s.apcaBlack))}</span>
        <div class="swatch-actions">
          <button type="button" data-set="fg">FG</button>
          <button type="button" data-set="bg">BG</button>
        </div>
      </div>
    `;
    card.querySelector(".swatch-color")!.addEventListener("click", () => copyText(s.oklch, `step ${s.step}`));
    card.querySelector('[data-set="fg"]')!.addEventListener("click", () => {
      fgHex = s.hex;
      fgPicker.value = s.hex;
      fgText.value = s.hex;
      renderContrast();
    });
    card.querySelector('[data-set="bg"]')!.addEventListener("click", () => {
      bgHex = s.hex;
      bgPicker.value = s.hex;
      bgText.value = s.hex;
      renderContrast();
    });
    scaleGrid.appendChild(card);
  }

  renderContrast();
  document.getElementById("export-code")!.textContent = buildExportCode(scale);
}

// Event bindings
rngL.addEventListener("input", () => {
  seedL = Number(rngL.value);
  renderAll();
});
rngC.addEventListener("input", () => {
  seedC = Number(rngC.value);
  renderAll();
});
rngH.addEventListener("input", () => {
  seedH = Number(rngH.value);
  renderAll();
});

let draggingGamut = false;
function pickGamut(e: PointerEvent) {
  const rect = gamutCanvas.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
  seedL = Number(x.toFixed(3));
  seedC = Number(((1 - y) * 0.37).toFixed(3));
  renderAll();
}
gamutCanvas.addEventListener("pointerdown", (e) => {
  draggingGamut = true;
  pickGamut(e);
});
window.addEventListener("pointermove", (e) => {
  if (draggingGamut) pickGamut(e);
});
window.addEventListener("pointerup", () => {
  draggingGamut = false;
});

document.querySelectorAll<HTMLButtonElement>("[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const p = SEED_PRESETS[Number(btn.dataset.preset)];
    seedL = p.l;
    seedC = p.c;
    seedH = p.h;
    tokenName = p.token;
    inpToken.value = p.token;
    renderAll();
  });
});

document.getElementById("btn-parse")!.addEventListener("click", () => {
  try {
    const parsed = new Color(inpParse.value.trim()).to("oklch");
    seedL = Number(parsed.coords[0] || 0.5);
    seedC = Number(parsed.coords[1] || 0);
    seedH = Number.isNaN(parsed.coords[2]) ? 0 : Number(parsed.coords[2]);
    renderAll();
    showToast("Applied CSS color");
  } catch {
    showToast("Invalid CSS color value");
  }
});

inpToken.addEventListener("input", () => {
  tokenName = inpToken.value;
  document.getElementById("export-code")!.textContent = buildExportCode(computeScale());
});

fgPicker.addEventListener("input", () => {
  fgHex = fgPicker.value;
  fgText.value = fgHex;
  renderContrast();
});
fgText.addEventListener("change", () => {
  try {
    fgHex = toHex6(new Color(fgText.value.trim()));
    fgPicker.value = fgHex;
    fgText.value = fgHex;
    renderContrast();
  } catch {
    showToast("Invalid FG color");
  }
});
bgPicker.addEventListener("input", () => {
  bgHex = bgPicker.value;
  bgText.value = bgHex;
  renderContrast();
});
bgText.addEventListener("change", () => {
  try {
    bgHex = toHex6(new Color(bgText.value.trim()));
    bgPicker.value = bgHex;
    bgText.value = bgHex;
    renderContrast();
  } catch {
    showToast("Invalid BG color");
  }
});

document.getElementById("btn-swap")!.addEventListener("click", () => {
  [fgHex, bgHex] = [bgHex, fgHex];
  fgPicker.value = fgHex;
  fgText.value = fgHex;
  bgPicker.value = bgHex;
  bgText.value = bgHex;
  renderContrast();
});

document.getElementById("btn-autofix")!.addEventListener("click", () => {
  const bg = new Color(bgHex).to("oklch");
  const fg = new Color(fgHex).to("oklch");
  const bgL = bg.coords[0];
  const step = bgL > 0.5 ? -0.02 : 0.02;
  let candidateL = fg.coords[0];
  for (let i = 0; i < 50; i++) {
    candidateL = Math.max(0, Math.min(1, candidateL + step));
    const cand = new Color("oklch", [candidateL, fg.coords[1], Number.isNaN(fg.coords[2]) ? 0 : fg.coords[2]]);
    const hex = toHex6(cand);
    if (new Color(bgHex).contrast(new Color(hex), "WCAG21") >= 4.6) {
      fgHex = hex;
      fgPicker.value = fgHex;
      fgText.value = fgHex;
      renderContrast();
      showToast("Adjusted foreground to pass WCAG AA");
      return;
    }
  }
  fgHex = bgL > 0.5 ? "#090d16" : "#ffffff";
  fgPicker.value = fgHex;
  fgText.value = fgHex;
  renderContrast();
  showToast("Adjusted foreground to pass WCAG AA");
});

document.querySelectorAll<HTMLButtonElement>(".export-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    exportFormat = btn.dataset.fmt as ExportFormat;
    document.querySelectorAll(".export-tab").forEach((b) => b.classList.toggle("active", b === btn));
    document.getElementById("export-code")!.textContent = buildExportCode(computeScale());
  });
});

document.getElementById("btn-copy-export")!.addEventListener("click", () => {
  copyText(document.getElementById("export-code")!.textContent || "", `${exportFormat.toUpperCase()} tokens`);
});

document.getElementById("btn-dl-svg")!.addEventListener("click", () => {
  const scale = computeScale();
  const w = 110;
  const h = 140;
  const rects = scale
    .map(
      (s, i) => `  <g transform="translate(${i * w},0)">
    <rect width="${w}" height="${h}" fill="${s.hex}"/>
    <text x="10" y="24" fill="${s.textOnSwatch}" font-family="monospace" font-size="13" font-weight="700">${s.step}</text>
    <text x="10" y="124" fill="${s.textOnSwatch}" font-family="monospace" font-size="11">${s.hex.toUpperCase()}</text>
  </g>`,
    )
    .join("\n");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale.length}" height="${h}" viewBox="0 0 ${w * scale.length} ${h}">\n${rects}\n</svg>`;
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${tokenName || "palette"}-oklch.svg`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Downloaded SVG swatch strip");
});

renderAll();
