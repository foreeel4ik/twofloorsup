/**
 * Deterministic 8-bit Pixel-Art & Chiptune Audio Generator for TWO FLOORS UP (Phase 01)
 *
 * Generates:
 *  - Aseprite-compatible 24x32 character spritesheets (4 dirs x 4 frames) + JSON metadata
 *  - 48x48 retro character dialogue portraits
 *  - 16x16 cohesive 8-bit tileset (street, building, two-floor stairwell, anti-cafe, group room)
 *  - UI icons & retro audio (.wav) tracks and SFX for Howler.js
 */
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
const ASSETS = path.join(ROOT, 'public', 'assets');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function hexToRgba(hex) {
  if (!hex || hex === 'transparent') return [0, 0, 0, 0];
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const a = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) : 255;
  return [r, g, b, a];
}

class PixelCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.png = new PNG({ width, height });
    this.png.data.fill(0);
  }

  px(x, y, hex) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return;
    const [r, g, b, a] = hexToRgba(hex);
    if (a === 0) return;
    const idx = (this.width * iy + ix) << 2;
    if (a === 255 || this.png.data[idx + 3] === 0) {
      this.png.data[idx] = r;
      this.png.data[idx + 1] = g;
      this.png.data[idx + 2] = b;
      this.png.data[idx + 3] = a;
    } else {
      const alpha = a / 255;
      const inv = 1 - alpha;
      this.png.data[idx] = Math.round(r * alpha + this.png.data[idx] * inv);
      this.png.data[idx + 1] = Math.round(g * alpha + this.png.data[idx + 1] * inv);
      this.png.data[idx + 2] = Math.round(b * alpha + this.png.data[idx + 2] * inv);
      this.png.data[idx + 3] = Math.min(255, Math.round(a + this.png.data[idx + 3] * inv));
    }
  }

  rect(x, y, w, h, hex) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.px(x + dx, y + dy, hex);
      }
    }
  }

  hline(x, y, len, hex) {
    this.rect(x, y, len, 1, hex);
  }

  vline(x, y, len, hex) {
    this.rect(x, y, 1, len, hex);
  }

  outlineRect(x, y, w, h, hex) {
    this.hline(x, y, w, hex);
    this.hline(x, y + h - 1, w, hex);
    this.vline(x, y, h, hex);
    this.vline(x + w - 1, y, h, hex);
  }

  ellipse(cx, cy, rx, ry, hex) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1.0) {
          this.px(x, y, hex);
        }
      }
    }
  }

  save(outPath) {
    ensureDir(path.dirname(outPath));
    fs.writeFileSync(outPath, PNG.sync.write(this.png));
  }
}

// ============================================================================
// 1. CHARACTER SPRITESHEET BUILDER (24x32 per frame, 4 rows x 4 cols = 96x128)
// ============================================================================
function buildAsepriteMeta(imageName) {
  const dirs = ['down', 'up', 'left', 'right'];
  const frames = {};
  const frameTags = [];

  for (let row = 0; row < 4; row++) {
    const dir = dirs[row];
    for (let col = 0; col < 4; col++) {
      const idx = row * 4 + col;
      frames[`${dir}_${col}`] = {
        frame: { x: col * 24, y: row * 32, w: 24, h: 32 },
        rotated: false,
        trimmed: false,
        spriteSourceSize: { x: 0, y: 0, w: 24, h: 32 },
        sourceSize: { w: 24, h: 32 },
        duration: col === 0 || col === 2 ? 260 : 150,
      };
    }
    const base = row * 4;
    frameTags.push({ name: `idle_${dir}`, from: base, to: base + 2, direction: 'forward' });
    frameTags.push({ name: `walk_${dir}`, from: base, to: base + 3, direction: 'forward' });
  }

  return {
    frames,
    meta: {
      app: 'two-floors-up-pixel-compiler',
      version: '1.0',
      image: imageName,
      format: 'RGBA8888',
      size: { w: 96, h: 128 },
      scale: '1',
      frameTags,
    },
  };
}

function drawCharacterFrame(canvas, ox, oy, dir, frame, spec) {
  const stepCycle = [0, -1, 0, -1][frame];
  const breath = frame === 2 ? 1 : 0;
  const stride = frame === 1 ? -1 : frame === 3 ? 1 : 0;
  const isWalking = frame === 1 || frame === 3;
  const baseDrop = spec.heightOffset ?? 0; // higher value = shorter character

  const y0 = oy + baseDrop + (isWalking ? stepCycle : breath);

  // Subtle ground shadow (fixed to ground plane)
  canvas.rect(ox + 7, oy + 29, 10, 2, '#07091288');
  canvas.rect(ox + 8, oy + 30, 8, 1, '#070912aa');

  const ink = '#101018';

  // --- LEGS & SHOES ---
  const torsoY = y0 + 13;
  const torsoH = 9;
  const legTop = torsoY + torsoH - 1;
  const legH = Math.max(4, oy + 29 - legTop);
  const leftLegY = legTop + (stride === -1 ? -1 : 0);
  const rightLegY = legTop + (stride === 1 ? -1 : 0);

  if (dir === 'down' || dir === 'up') {
    // Left leg
    canvas.rect(ox + 8, leftLegY, 3, legH + (stride === -1 ? 1 : 0), spec.pants);
    canvas.vline(ox + 8, leftLegY, legH, spec.pantsShade);
    // Right leg
    canvas.rect(ox + 13, rightLegY, 3, legH + (stride === 1 ? 1 : 0), spec.pants);
    canvas.vline(ox + 15, rightLegY, legH, spec.pantsShade);

    // Shoes
    canvas.rect(ox + 7, leftLegY + legH - 2, 4, 2, spec.shoes);
    canvas.rect(ox + 13, rightLegY + legH - 2, 4, 2, spec.shoes);
    if (spec.shoeSole) {
      canvas.hline(ox + 7, leftLegY + legH - 1, 4, spec.shoeSole);
      canvas.hline(ox + 13, rightLegY + legH - 1, 4, spec.shoeSole);
    }

    // Skirt overlay if character wears one
    if (spec.skirt) {
      canvas.rect(ox + 7, legTop - 1, 10, 4, spec.skirt);
      canvas.hline(ox + 7, legTop + 2, 10, spec.skirtShade);
      if (spec.skirtTrim) {
        canvas.hline(ox + 7, legTop + 1, 10, spec.skirtTrim);
      }
    }
  } else {
    // Side view legs
    const frontShift = stride;
    const backShift = -stride;
    // Back leg
    canvas.rect(ox + 10 + backShift, legTop, 3, legH, spec.pantsShade);
    canvas.rect(ox + 10 + backShift, legTop + legH - 2, 4, 2, spec.shoes);
    // Front leg
    canvas.rect(ox + 11 + frontShift, legTop, 3, legH, spec.pants);
    canvas.rect(ox + 10 + frontShift + (dir === 'right' ? 1 : 0), legTop + legH - 2, 4, 2, spec.shoes);
    if (spec.skirt) {
      canvas.rect(ox + 8, legTop - 1, 8, 4, spec.skirt);
      canvas.hline(ox + 8, legTop + 2, 8, spec.skirtShade);
    }
  }

  // --- TORSO & ARMS ---
  if (dir === 'down' || dir === 'up') {
    // Torso outline + fill
    canvas.rect(ox + 7, torsoY, 10, torsoH, ink);
    canvas.rect(ox + 8, torsoY + 1, 8, torsoH - 2, spec.top);
    canvas.vline(ox + 8, torsoY + 1, torsoH - 2, spec.topShade);
    canvas.vline(ox + 15, torsoY + 1, torsoH - 2, spec.topShade);

    // Center shirt/jacket/accent detail on front
    if (dir === 'down') {
      if (spec.innerShirt) {
        canvas.rect(ox + 11, torsoY + 1, 2, torsoH - 2, spec.innerShirt);
      }
      if (spec.choker) {
        canvas.hline(ox + 9, torsoY, 6, '#0b0b10');
        canvas.px(ox + 10, torsoY, '#d8dde8');
        canvas.px(ox + 12, torsoY, '#d8dde8');
        canvas.px(ox + 14, torsoY, '#d8dde8');
      }
      if (spec.cosplayTrim) {
        canvas.hline(ox + 8, torsoY + 1, 8, spec.cosplayTrim);
        canvas.px(ox + 11, torsoY + 2, '#f0c869');
        canvas.px(ox + 12, torsoY + 2, '#f0c869');
        canvas.hline(ox + 8, torsoY + torsoH - 2, 8, spec.cosplayTrim);
      }
      if (spec.crossbodyStrap) {
        for (let i = 0; i < 6; i++) {
          canvas.px(ox + 9 + i, torsoY + 1 + i, spec.crossbodyStrap);
        }
      }
    } else if (dir === 'up' && spec.capelet) {
      canvas.rect(ox + 8, torsoY + 1, 8, 5, spec.capelet);
      canvas.hline(ox + 8, torsoY + 5, 8, spec.cosplayTrim || spec.topShade);
    }

    // Arms with swing
    const lArmY = torsoY + 1 + (stride === 1 ? -1 : stride === -1 ? 1 : 0);
    const rArmY = torsoY + 1 + (stride === -1 ? -1 : stride === 1 ? 1 : 0);
    canvas.rect(ox + 5, lArmY, 2, 6, spec.sleeve || spec.topShade);
    canvas.rect(ox + 5, lArmY + 5, 2, 2, spec.skin);
    canvas.rect(ox + 17, rArmY, 2, 6, spec.sleeve || spec.topShade);
    canvas.rect(ox + 17, rArmY + 5, 2, 2, spec.skin);
  } else {
    // Side torso
    canvas.rect(ox + 8, torsoY, 8, torsoH, ink);
    canvas.rect(ox + 9, torsoY + 1, 6, torsoH - 2, spec.top);
    if (spec.cosplayTrim) {
      canvas.hline(ox + 9, torsoY + 1, 6, spec.cosplayTrim);
      canvas.hline(ox + 9, torsoY + torsoH - 2, 6, spec.cosplayTrim);
    }
    if (spec.choker) {
      canvas.hline(ox + 10, torsoY, 4, '#0b0b10');
      canvas.px(ox + 12, torsoY, '#d8dde8');
    }
    // Swinging visible arm
    const armX = ox + 11 - stride;
    canvas.rect(armX, torsoY + 2, 3, 5, spec.sleeve || spec.topShade);
    canvas.rect(armX, torsoY + 6, 2, 2, spec.skin);
  }

  // --- HEAD ---
  const headY = y0 + 3;

  // Back hair layer (behind head/neck for long hair or wolf-cut)
  if (spec.hairStyle === 'wolfcut') {
    if (dir === 'down' || dir === 'up') {
      canvas.rect(ox + 5, headY + 4, 14, 9, spec.hairShade);
      canvas.rect(ox + 4, headY + 8, 16, 4, spec.hairShade); // signature flared wolf-cut tips!
      canvas.px(ox + 4, headY + 11, spec.hair);
      canvas.px(ox + 19, headY + 11, spec.hair);
    } else {
      const backX = dir === 'right' ? ox + 5 : ox + 11;
      canvas.rect(backX, headY + 4, 8, 9, spec.hairShade);
      canvas.px(dir === 'right' ? ox + 4 : ox + 19, headY + 11, spec.hair);
    }
  } else if (spec.hairStyle === 'cosplay_long') {
    if (dir === 'down' || dir === 'up') {
      canvas.rect(ox + 5, headY + 4, 14, 12, spec.hairShade);
    } else {
      const backX = dir === 'right' ? ox + 5 : ox + 12;
      canvas.rect(backX, headY + 4, 7, 12, spec.hairShade);
    }
  }

  // Head silhouette
  canvas.rect(ox + 7, headY + 1, 10, 10, ink);
  canvas.rect(ox + 8, headY + 2, 8, 8, spec.skin);
  // Subtle chin & neck shading
  canvas.hline(ox + 9, headY + 10, 6, spec.skinShade);

  // --- FACE DETAILS ---
  if (dir === 'down') {
    if (spec.glasses) {
      // Crisp rectangular glasses showing warm skin & dark eyes clearly!
      canvas.hline(ox + 8, headY + 5, 8, '#141620');
      canvas.hline(ox + 8, headY + 8, 3, '#141620');
      canvas.hline(ox + 13, headY + 8, 3, '#141620');
      canvas.vline(ox + 8, headY + 5, 4, '#141620');
      canvas.vline(ox + 15, headY + 5, 4, '#141620');
      canvas.px(ox + 11, headY + 6, '#141620');
      canvas.px(ox + 12, headY + 6, '#141620');
      // Blue temple accents on outside
      canvas.px(ox + 7, headY + 6, '#3a72c8');
      canvas.px(ox + 16, headY + 6, '#3a72c8');
      // Lens interior: warm skin + dark pupil + tiny highlight
      canvas.rect(ox + 9, headY + 6, 2, 2, spec.skin);
      canvas.rect(ox + 13, headY + 6, 2, 2, spec.skin);
      canvas.px(ox + 10, headY + 6, '#161420');
      canvas.px(ox + 14, headY + 6, '#161420');
      canvas.px(ox + 9, headY + 6, '#d8ebff');
      canvas.px(ox + 13, headY + 6, '#d8ebff');
    } else {
      // Eyes
      canvas.rect(ox + 9, headY + 6, 2, 2, spec.eyeColor || '#14121b');
      canvas.rect(ox + 13, headY + 6, 2, 2, spec.eyeColor || '#14121b');
      canvas.px(ox + 9, headY + 6, '#f4f0ff');
      canvas.px(ox + 13, headY + 6, '#f4f0ff');
      if (spec.eyeliner) {
        canvas.px(ox + 8, headY + 6, '#0d0b12');
        canvas.px(ox + 15, headY + 6, '#0d0b12');
      }
    }

    // Mouth / Black lipstick (Female protagonist first-meeting signature!)
    if (spec.blackLipstick) {
      canvas.hline(ox + 11, headY + 9, 2, '#100c14');
    } else {
      canvas.hline(ox + 11, headY + 9, 2, spec.skinShade);
    }
  } else if (dir === 'left' || dir === 'right') {
    const faceX = dir === 'right' ? ox + 13 : ox + 9;
    canvas.rect(faceX, headY + 6, 2, 2, spec.eyeColor || '#14121b');
    canvas.px(faceX, headY + 6, '#f4f0ff');
    if (spec.eyeliner) {
      canvas.px(dir === 'right' ? faceX - 1 : faceX + 2, headY + 6, '#0d0b12');
    }
    if (spec.glasses) {
      const gx = dir === 'right' ? ox + 12 : ox + 8;
      canvas.outlineRect(gx, headY + 5, 4, 4, '#141620');
      canvas.rect(gx + 1, headY + 6, 2, 2, spec.skin);
      canvas.px(dir === 'right' ? gx + 2 : gx + 1, headY + 6, '#14121c');
      canvas.px(dir === 'right' ? gx + 1 : gx + 2, headY + 6, '#d8ebff');
      const armStart = dir === 'right' ? ox + 9 : ox + 12;
      canvas.hline(armStart, headY + 6, 3, '#141620');
      canvas.px(dir === 'right' ? ox + 10 : ox + 13, headY + 6, '#3a72c8');
    }
    if (spec.blackLipstick) {
      canvas.px(dir === 'right' ? ox + 14 : ox + 9, headY + 9, '#100c14');
    }
  }

  // --- HAIR (FRONT / CROWN / BANGS) ---
  if (spec.hairStyle === 'fluffy_wavy') {
    // Male protagonist's thick fluffy messy dark wavy hair + tousled bangs
    canvas.rect(ox + 6, headY, 12, 5, spec.hair);
    canvas.rect(ox + 7, headY - 1, 10, 2, spec.hair);
    // Fluffy tousled crown pixels
    canvas.px(ox + 8, headY - 2, spec.hairHighlight);
    canvas.px(ox + 11, headY - 2, spec.hair);
    canvas.px(ox + 14, headY - 2, spec.hairHighlight);
    canvas.px(ox + 6, headY + 1, spec.hairShade);
    canvas.px(ox + 17, headY + 1, spec.hairShade);
    // Wavy texture highlights
    canvas.px(ox + 9, headY + 1, spec.hairHighlight);
    canvas.px(ox + 12, headY, spec.hairHighlight);
    canvas.px(ox + 14, headY + 1, spec.hairHighlight);

    if (dir === 'up') {
      canvas.rect(ox + 6, headY + 2, 12, 8, spec.hair);
      canvas.rect(ox + 7, headY + 4, 10, 5, spec.hairShade);
      canvas.px(ox + 9, headY + 3, spec.hairHighlight);
      canvas.px(ox + 13, headY + 4, spec.hairHighlight);
    } else if (dir === 'down') {
      // Tousled bangs right above glasses
      canvas.hline(ox + 7, headY + 4, 10, spec.hair);
      canvas.px(ox + 8, headY + 5, spec.hairShade);
      canvas.px(ox + 11, headY + 5, spec.hair);
      canvas.px(ox + 14, headY + 5, spec.hairShade);
      canvas.vline(ox + 6, headY + 3, 4, spec.hairShade);
      canvas.vline(ox + 17, headY + 3, 4, spec.hairShade);
    } else {
      const backX = dir === 'right' ? ox + 6 : ox + 13;
      canvas.rect(backX, headY + 2, 5, 7, spec.hairShade);
      canvas.hline(ox + 7, headY + 4, 10, spec.hair);
      canvas.px(dir === 'right' ? ox + 15 : ox + 8, headY + 5, spec.hair);
    }
  } else if (spec.hairStyle === 'wolfcut') {
    // Female protagonist's layered dark espresso wolf-cut bob + curtain bangs
    canvas.rect(ox + 6, headY, 12, 5, spec.hair);
    canvas.rect(ox + 7, headY - 1, 10, 2, spec.hair);
    canvas.px(ox + 9, headY, spec.hairHighlight);
    canvas.px(ox + 14, headY, spec.hairHighlight);

    if (dir === 'up') {
      canvas.rect(ox + 5, headY + 2, 14, 10, spec.hair);
      canvas.rect(ox + 6, headY + 5, 12, 6, spec.hairShade);
      canvas.px(ox + 8, headY + 3, spec.hairHighlight);
      canvas.px(ox + 14, headY + 3, spec.hairHighlight);
    } else if (dir === 'down') {
      // Curtain bangs parting slightly near center
      canvas.rect(ox + 6, headY + 3, 4, 5, spec.hair);
      canvas.rect(ox + 14, headY + 3, 4, 5, spec.hair);
      canvas.px(ox + 10, headY + 4, spec.hair);
      canvas.px(ox + 13, headY + 4, spec.hair);
      // Soft side strands framing cheeks
      canvas.vline(ox + 6, headY + 5, 6, spec.hair);
      canvas.vline(ox + 17, headY + 5, 6, spec.hair);
      canvas.px(ox + 7, headY + 2, spec.hairHighlight);
      canvas.px(ox + 15, headY + 2, spec.hairHighlight);
    } else {
      const backX = dir === 'right' ? ox + 5 : ox + 12;
      canvas.rect(backX, headY + 2, 7, 9, spec.hair);
      const bangX = dir === 'right' ? ox + 14 : ox + 8;
      canvas.rect(bangX, headY + 3, 2, 4, spec.hair);
      canvas.px(ox + 10, headY + 1, spec.hairHighlight);
    }
  } else if (spec.hairStyle === 'cosplay_long') {
    // UNAY's stylized cosplay hair + prominent curved horns!
    canvas.rect(ox + 6, headY, 12, 5, spec.hair);
    canvas.rect(ox + 7, headY - 1, 10, 2, spec.hair);
    if (dir === 'up') {
      canvas.rect(ox + 6, headY + 2, 12, 12, spec.hair);
      canvas.px(ox + 9, headY + 4, spec.hairHighlight);
      canvas.px(ox + 14, headY + 4, spec.hairHighlight);
    } else if (dir === 'down') {
      canvas.rect(ox + 6, headY + 3, 3, 8, spec.hair);
      canvas.rect(ox + 15, headY + 3, 3, 8, spec.hair);
      canvas.hline(ox + 8, headY + 3, 8, spec.hair);
      canvas.px(ox + 11, headY + 4, spec.hairHighlight);
    } else {
      const backX = dir === 'right' ? ox + 6 : ox + 12;
      canvas.rect(backX, headY + 2, 6, 12, spec.hair);
      canvas.hline(ox + 8, headY + 3, 8, spec.hair);
    }
  } else {
    // Generic NPC short / beanie / ponytail hairstyles
    canvas.rect(ox + 7, headY, 10, 4, spec.hair);
    canvas.rect(ox + 8, headY - 1, 8, 2, spec.hair);
    if (dir === 'up') {
      canvas.rect(ox + 7, headY + 2, 10, 7, spec.hair);
    } else if (dir === 'down') {
      canvas.hline(ox + 8, headY + 4, 8, spec.hairShade);
    } else {
      const backX = dir === 'right' ? ox + 7 : ox + 13;
      canvas.rect(backX, headY + 2, 4, 6, spec.hairShade);
    }
    if (spec.hairStyle === 'ponytail' && dir !== 'down') {
      const px = dir === 'right' ? ox + 5 : dir === 'left' ? ox + 17 : ox + 11;
      canvas.rect(px, headY + 4, 2, 5, spec.hairShade);
    }
  }

  // --- UNAY'S SIGNATURE HORNS (bold outlined silhouette in all 4 directions!) ---
  if (spec.horns) {
    const hornInk = '#16111f';
    const hornMain = '#e8dfd0';
    const hornShade = '#a69888';
    const hornTip = '#fffaf0';
    if (dir === 'down' || dir === 'up') {
      // Left horn with dark outline
      canvas.rect(ox + 3, headY - 3, 4, 4, hornInk);
      canvas.px(ox + 6, headY + 1, hornShade);
      canvas.px(ox + 5, headY, hornMain);
      canvas.px(ox + 4, headY - 1, hornMain);
      canvas.px(ox + 4, headY - 2, hornTip);
      canvas.px(ox + 5, headY - 2, hornTip);
      // Right horn with dark outline
      canvas.rect(ox + 17, headY - 3, 4, 4, hornInk);
      canvas.px(ox + 17, headY + 1, hornShade);
      canvas.px(ox + 18, headY, hornMain);
      canvas.px(ox + 19, headY - 1, hornMain);
      canvas.px(ox + 19, headY - 2, hornTip);
      canvas.px(ox + 18, headY - 2, hornTip);
    } else {
      const dirSign = dir === 'right' ? 1 : -1;
      const hx = ox + 12 + dirSign;
      canvas.rect(hx - 1, headY - 4, 4, 4, hornInk);
      canvas.px(hx, headY, hornShade);
      canvas.px(hx + dirSign, headY - 1, hornMain);
      canvas.px(hx + dirSign, headY - 2, hornTip);
      canvas.px(hx + dirSign * 2, headY - 3, hornTip);
      const bx = ox + 10 - dirSign;
      canvas.rect(bx - 1, headY - 4, 3, 4, hornInk);
      canvas.px(bx, headY - 1, hornShade);
      canvas.px(bx, headY - 2, hornMain);
      canvas.px(bx + dirSign, headY - 3, hornTip);
    }
  }
}

function generateCharacterSheet(outRelPath, spec) {
  const canvas = new PixelCanvas(96, 128);
  const dirs = ['down', 'up', 'left', 'right'];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      drawCharacterFrame(canvas, c * 24, r * 32, dirs[r], c, spec);
    }
  }
  const pngPath = path.join(ASSETS, outRelPath);
  canvas.save(pngPath);

  const jsonPath = pngPath.replace(/\.png$/, '.json');
  fs.writeFileSync(jsonPath, JSON.stringify(buildAsepriteMeta(path.basename(pngPath)), null, 2));
}

// ============================================================================
// 2. 48x48 PIXEL-ART PORTRAITS
// ============================================================================
function generatePortrait(outRelPath, type) {
  const c = new PixelCanvas(48, 48);

  // Dark framed backdrop
  c.rect(0, 0, 48, 48, '#121524');
  c.outlineRect(0, 0, 48, 48, '#e2c799');
  c.outlineRect(1, 1, 46, 46, '#2a314c');

  // Subtle evening atmospheric gradient bands
  c.rect(2, 2, 44, 14, '#1b2138');
  c.rect(2, 16, 44, 14, '#161b2f');

  if (type === 'protagonist') {
    // Tall male protagonist: fluffy wavy dark hair, black rectangular glasses w/ blue temple, warm tan skin, dark navy casual jacket over cream tee
    c.rect(8, 36, 32, 10, '#1e273d');
    c.rect(10, 35, 28, 11, '#2a3552');
    c.rect(19, 36, 10, 10, '#dfd8cc');
    c.rect(20, 31, 8, 6, '#c28d6b');
    c.ellipse(24, 22, 10, 11, '#d9a480');
    c.rect(14, 15, 20, 13, '#d9a480');
    c.hline(19, 32, 10, '#bd8765');
    c.rect(13, 21, 2, 4, '#c7906e');
    c.rect(33, 21, 2, 4, '#c7906e');
    c.ellipse(24, 13, 13, 8, '#1a1c26');
    c.rect(12, 10, 24, 8, '#1a1c26');
    c.rect(15, 7, 4, 2, '#34394d');
    c.rect(22, 6, 5, 2, '#34394d');
    c.rect(29, 8, 4, 2, '#34394d');
    c.rect(13, 13, 3, 5, '#13151e');
    c.rect(32, 13, 3, 5, '#13151e');
    c.rect(15, 16, 4, 3, '#1a1c26');
    c.rect(20, 16, 5, 3, '#252938');
    c.rect(26, 16, 6, 3, '#1a1c26');
    c.rect(17, 22, 4, 2, '#14121c');
    c.rect(27, 22, 4, 2, '#14121c');
    c.px(18, 22, '#ffffff');
    c.px(28, 22, '#ffffff');
    c.outlineRect(15, 20, 8, 6, '#0f1118');
    c.outlineRect(25, 20, 8, 6, '#0f1118');
    c.hline(23, 21, 2, '#0f1118');
    c.hline(13, 21, 2, '#3a72c8');
    c.hline(33, 21, 2, '#3a72c8');
    c.vline(24, 24, 3, '#b88261');
    c.hline(21, 29, 6, '#9c634e');
    c.hline(22, 30, 4, '#b87660');
  } else if (type === 'girlfriend') {
    c.ellipse(24, 25, 16, 13, '#1f1512');
    c.rect(8, 22, 32, 16, '#2b1d18');
    c.rect(6, 31, 4, 5, '#2b1d18');
    c.rect(38, 31, 4, 5, '#2b1d18');
    c.rect(11, 37, 26, 9, '#0f0f14');
    c.rect(13, 38, 22, 8, '#181822');
    c.rect(20, 31, 8, 7, '#e2bca4');
    c.rect(19, 34, 10, 2, '#0b0b10');
    c.px(20, 35, '#dce2f0');
    c.px(22, 35, '#dce2f0');
    c.px(25, 35, '#dce2f0');
    c.px(27, 35, '#dce2f0');
    c.ellipse(24, 22, 9, 10, '#f0ccb6');
    c.hline(19, 31, 10, '#d8b099');
    // Top hair & curtain bangs
    c.ellipse(24, 14, 13, 7, '#2f201b');
    c.rect(12, 13, 6, 12, '#2f201b');
    c.rect(30, 13, 6, 12, '#2f201b');
    // Soft dark brown highlights
    c.rect(16, 10, 5, 2, '#4f372e');
    c.rect(27, 10, 5, 2, '#4f372e');
    // Curtain bang wisps
    c.vline(19, 15, 5, '#2f201b');
    c.vline(28, 15, 5, '#2f201b');
    c.px(20, 16, '#3e2b24');
    c.px(27, 16, '#3e2b24');
    // Smoky dark eyeliner & expressive dark eyes
    c.hline(16, 20, 6, '#141018');
    c.hline(26, 20, 6, '#141018');
    c.rect(17, 21, 4, 3, '#17121b');
    c.rect(27, 21, 4, 3, '#17121b');
    c.px(18, 21, '#f4f0ff');
    c.px(28, 21, '#f4f0ff');
    // Nose
    c.px(24, 25, '#cf9f88');
    // SIGNATURE BLACK LIPSTICK!
    c.hline(21, 28, 6, '#140f1a');
    c.hline(22, 29, 4, '#0c0910');
    c.px(23, 28, '#382b47'); // subtle sheen
  } else if (type === 'unay') {
    // UNAY: cosplay outfit + curved bone horns + plum dark hair
    // Back hair
    c.rect(10, 16, 28, 24, '#241838');
    // Cosplay collar & tunic
    c.rect(10, 36, 28, 10, '#3e1d4a');
    c.hline(12, 36, 24, '#d9485b');
    c.rect(21, 36, 6, 4, '#f0c869');
    // Neck & face
    c.rect(20, 31, 8, 6, '#e8c4ac');
    c.ellipse(24, 23, 9, 9, '#f2d0ba');
    // Top hair
    c.ellipse(24, 15, 11, 6, '#382457');
    c.rect(14, 15, 20, 4, '#382457');
    c.rect(17, 12, 5, 2, '#5e3d8a');
    c.rect(26, 12, 5, 2, '#5e3d8a');
    // Prominent curved horns!
    // Left horn
    c.rect(11, 13, 3, 3, '#b5a694');
    c.rect(9, 10, 3, 4, '#e8dfd0');
    c.rect(8, 7, 3, 4, '#fff8eb');
    c.rect(10, 5, 3, 3, '#fff8eb');
    // Right horn
    c.rect(34, 13, 3, 3, '#b5a694');
    c.rect(36, 10, 3, 4, '#e8dfd0');
    c.rect(37, 7, 3, 4, '#fff8eb');
    c.rect(35, 5, 3, 3, '#fff8eb');
    // Eyes & upbeat smile
    c.rect(18, 22, 3, 3, '#1d1429');
    c.rect(27, 22, 3, 3, '#1d1429');
    c.px(19, 22, '#ffffff');
    c.px(28, 22, '#ffffff');
    c.hline(21, 28, 6, '#a85a5a');
    c.px(20, 27, '#a85a5a');
    c.px(27, 27, '#a85a5a');
  }

  c.save(path.join(ASSETS, outRelPath));
}

// ============================================================================
// 3. COHESIVE 16x16 TILESET (256x256 = 16x16 grid of 256 tile indices, 1-based in Tiled)
// ============================================================================
export const TILES = {
  EMPTY: 0,
  // Row 0 (1..16): Street & Exterior Ground
  ASPHALT: 1,
  ASPHALT_DASH_V: 2,
  ASPHALT_DASH_H: 3,
  SIDEWALK: 4,
  SIDEWALK_CURB_L: 5,
  SIDEWALK_CURB_R: 6,
  SIDEWALK_CURB_T: 7,
  SIDEWALK_CURB_B: 8,
  CROSSWALK: 9,
  COURTYARD_STONE: 10,
  GRASS_DARK: 11,
  TREE_TRUNK: 12,
  TREE_CANOPY_TL: 13,
  TREE_CANOPY_TR: 14,
  TREE_CANOPY_BL: 15,
  TREE_CANOPY_BR: 16,

  // Row 1 (17..32): Exterior City Buildings & Street Props
  WALL_STONE_TOP: 17,
  WALL_STONE_MID: 18,
  WALL_STONE_BOT: 19,
  WALL_ROOF: 20,
  WINDOW_LIT: 21,
  WINDOW_DARK: 22,
  AWNING_RED: 23,
  AWNING_TEAL: 24,
  BUILDING_DOOR_L: 25,
  BUILDING_DOOR_R: 26,
  DOOR_SIGN_2F: 27,
  LAMP_TOP: 28,
  LAMP_POST: 29,
  BENCH_L: 30,
  BENCH_R: 31,
  PLANTER_BOX: 32,

  // Row 2 (33..48): Stairwell & Building Interior (Two Floors)
  LOBBY_TILE: 33,
  STAIR_WALL_TOP: 34,
  STAIR_WALL_MID: 35,
  STAIR_WALL_BOT: 36,
  STAIR_STEP_UP: 37,
  STAIR_STEP_RIGHT: 38,
  STAIR_STEP_LEFT: 39,
  STAIR_LANDING: 40,
  RAIL_H: 41,
  RAIL_V: 42,
  SIGN_1F: 43,
  SIGN_2F: 44,
  STAIR_WINDOW: 45,
  INTERIOR_DOOR_V: 46,
  INTERIOR_DOOR_H: 47,
  WALL_VOID: 48,

  // Row 3 (49..64): Anti-Cafe & Group Room Floors/Walls/Furniture
  WOOD_FLOOR: 49,
  WOOD_FLOOR_ALT: 50,
  CARPET_HALL: 51,
  CARPET_GROUP: 52,
  CAFE_WALL_TOP: 53,
  CAFE_WALL_MID: 54,
  CAFE_WALL_BOT: 55,
  CAFE_WALL_LIGHTS: 56,
  COUNTER_TOP: 57,
  COUNTER_FRONT: 58,
  COUNTER_TEA: 59,
  CHALKBOARD: 60,
  TABLE_WOOD: 61,
  TABLE_GAMES: 62,
  TABLE_TEA: 63,
  CHAIR_WOOD: 64,

  // Row 4 (65..80): Cozy Lounge Props & Group Room Decor
  SOFA_L: 65,
  SOFA_M: 66,
  SOFA_R: 67,
  SOFA_V: 68,
  PLANT_POT: 69,
  BOOKSHELF_TOP: 70,
  BOOKSHELF_BOT: 71,
  POSTER_WALL: 72,
  POUF_BLUE: 73,
  POUF_PLUM: 74,
  RUG_CORNER: 75,
  LAMP_FLOOR: 76,
  WALL_TRIM_V: 77,
  GROUP_DOOR_OPEN: 78,
  WALL_POSTER_MUSIC: 79,
  NIGHT_SKY: 80,

  // Row 5 (81..96): Protagonist's Home Bedroom
  BED_WALL_TOP: 81,
  BED_WALL_MID: 82,
  BED_WALL_BOT: 83,
  BED_WINDOW_NIGHT: 84,
  BED_WINDOW_DAY: 85,
  BED_FLOOR: 86,
  BED_RUG: 87,
  DESK_LEFT: 88,
  DESK_MONITOR: 89,
  DESK_RIGHT: 90,
  BED_HEAD_L: 91,
  BED_HEAD_R: 92,
  BED_BODY_L: 93,
  BED_BODY_R: 94,
  NIGHTSTAND: 95,
  WARDROBE_TOP: 96,

  // Row 6 (97..112): Anti-Cafe Kitchen, Bathroom (Toilet 6) & Corridor Windows
  KITCHEN_FLOOR: 97,
  BATH_FLOOR: 98,
  KITCHEN_COUNTER: 99,
  KITCHEN_SINK: 100,
  KITCHEN_STOVE: 101,
  FRIDGE_TOP: 102,
  FRIDGE_BOT: 103,
  TOILET_SEAT: 104,
  BATH_SINK: 105,
  BATH_MIRROR: 106,
  CORRIDOR_WIN_BOT: 107,
  DOOR_LOCKED_V: 108,
  DOOR_OPEN_H: 109,
  SIGN_WC: 110,
  KITCHEN_TABLE: 111,
  WATER_COOLER: 112,
};

function drawTile(c, tileId, fn) {
  const idx = tileId - 1;
  const tx = (idx % 16) * 16;
  const ty = Math.floor(idx / 16) * 16;
  fn(tx, ty);
}

function generateTileset() {
  const c = new PixelCanvas(256, 256);

  // --- ROW 0: Street & Exterior ---
  drawTile(c, TILES.ASPHALT, (x, y) => {
    c.rect(x, y, 16, 16, '#1a1f2e');
    c.px(x + 3, y + 4, '#22283a');
    c.px(x + 11, y + 9, '#22283a');
    c.px(x + 6, y + 13, '#141824');
  });

  drawTile(c, TILES.ASPHALT_DASH_V, (x, y) => {
    c.rect(x, y, 16, 16, '#1a1f2e');
    c.rect(x + 7, y + 2, 2, 10, '#968b6c');
  });

  drawTile(c, TILES.ASPHALT_DASH_H, (x, y) => {
    c.rect(x, y, 16, 16, '#1a1f2e');
    c.rect(x + 2, y + 7, 10, 2, '#968b6c');
  });

  drawTile(c, TILES.SIDEWALK, (x, y) => {
    c.rect(x, y, 16, 16, '#393d4d');
    c.hline(x, y, 16, '#464b5e');
    c.hline(x, y + 8, 16, '#2d3140');
    c.vline(x + 8, y, 8, '#2d3140');
    c.vline(x + 4, y + 8, 8, '#2d3140');
    c.px(x + 2, y + 3, '#4c5166');
    c.px(x + 12, y + 11, '#4c5166');
  });

  drawTile(c, TILES.SIDEWALK_CURB_L, (x, y) => {
    c.rect(x, y, 16, 16, '#393d4d');
    c.rect(x, y, 3, 16, '#565c72');
    c.vline(x + 3, y, 16, '#232736');
  });

  drawTile(c, TILES.SIDEWALK_CURB_R, (x, y) => {
    c.rect(x, y, 16, 16, '#393d4d');
    c.rect(x + 13, y, 3, 16, '#565c72');
    c.vline(x + 12, y, 16, '#232736');
  });

  drawTile(c, TILES.SIDEWALK_CURB_T, (x, y) => {
    c.rect(x, y, 16, 16, '#393d4d');
    c.rect(x, y, 16, 3, '#565c72');
    c.hline(x, y + 3, 16, '#232736');
  });

  drawTile(c, TILES.SIDEWALK_CURB_B, (x, y) => {
    c.rect(x, y, 16, 16, '#393d4d');
    c.rect(x, y + 13, 16, 3, '#565c72');
    c.hline(x, y + 12, 16, '#232736');
  });

  drawTile(c, TILES.CROSSWALK, (x, y) => {
    c.rect(x, y, 16, 16, '#1a1f2e');
    c.rect(x + 2, y + 2, 12, 4, '#8d92a4');
    c.rect(x + 2, y + 10, 12, 4, '#8d92a4');
  });

  drawTile(c, TILES.COURTYARD_STONE, (x, y) => {
    c.rect(x, y, 16, 16, '#3f3d47');
    c.outlineRect(x + 1, y + 1, 7, 7, '#4e4b59');
    c.outlineRect(x + 8, y + 8, 7, 7, '#4e4b59');
    c.px(x + 4, y + 4, '#595566');
  });

  drawTile(c, TILES.GRASS_DARK, (x, y) => {
    c.rect(x, y, 16, 16, '#182b24');
    c.px(x + 3, y + 4, '#244236');
    c.px(x + 4, y + 3, '#244236');
    c.px(x + 11, y + 10, '#244236');
    c.px(x + 12, y + 11, '#2f5747');
  });

  drawTile(c, TILES.TREE_TRUNK, (x, y) => {
    c.rect(x, y, 16, 16, '#393d4d');
    c.rect(x + 3, y + 10, 10, 5, '#1d332a');
    c.rect(x + 6, y, 4, 13, '#4a3528');
    c.vline(x + 6, y, 13, '#33231a');
  });

  const drawCanopy = (id, ox, oy) =>
    drawTile(c, id, (x, y) => {
      c.rect(x + ox, y + oy, 14, 14, '#1b3b2c');
      c.rect(x + ox + 2, y + oy + 2, 10, 10, '#26523d');
      c.px(x + ox + 4, y + oy + 4, '#367052');
      c.px(x + ox + 9, y + oy + 6, '#367052');
    });
  drawCanopy(TILES.TREE_CANOPY_TL, 2, 2);
  drawCanopy(TILES.TREE_CANOPY_TR, 0, 2);
  drawCanopy(TILES.TREE_CANOPY_BL, 2, 0);
  drawCanopy(TILES.TREE_CANOPY_BR, 0, 0);

  // --- ROW 1: Evening City Buildings & Street Props ---
  drawTile(c, TILES.WALL_ROOF, (x, y) => {
    c.rect(x, y, 16, 16, '#1c1d2b');
    c.hline(x, y + 13, 16, '#3c3a4f');
    c.hline(x, y + 14, 16, '#575169');
    c.hline(x, y + 15, 16, '#262433');
  });

  drawTile(c, TILES.WALL_STONE_TOP, (x, y) => {
    c.rect(x, y, 16, 16, '#6e6058');
    c.hline(x, y, 16, '#8c7a6e');
    c.hline(x, y + 2, 16, '#524640');
    c.hline(x, y + 8, 16, '#5c4f48');
    c.vline(x + 8, y + 2, 6, '#5c4f48');
    c.vline(x + 4, y + 8, 8, '#5c4f48');
  });

  drawTile(c, TILES.WALL_STONE_MID, (x, y) => {
    c.rect(x, y, 16, 16, '#63564f');
    c.hline(x, y + 8, 16, '#4f443e');
    c.vline(x + 7, y, 8, '#4f443e');
    c.vline(x + 14, y + 8, 8, '#4f443e');
  });

  drawTile(c, TILES.WALL_STONE_BOT, (x, y) => {
    c.rect(x, y, 16, 16, '#4a4347');
    c.hline(x, y, 16, '#6b605c');
    c.hline(x, y + 14, 16, '#2a2730');
    c.vline(x + 8, y + 2, 12, '#3a343b');
  });

  drawTile(c, TILES.WINDOW_LIT, (x, y) => {
    c.rect(x, y, 16, 16, '#63564f');
    c.rect(x + 3, y + 2, 10, 12, '#2d262b');
    c.rect(x + 4, y + 3, 8, 10, '#f2b866');
    c.rect(x + 5, y + 4, 6, 4, '#ffe1a6');
    c.vline(x + 8, y + 3, 10, '#4f3e34');
    c.hline(x + 4, y + 8, 8, '#4f3e34');
    c.hline(x + 2, y + 14, 12, '#8c7a6e');
  });

  drawTile(c, TILES.WINDOW_DARK, (x, y) => {
    c.rect(x, y, 16, 16, '#63564f');
    c.rect(x + 3, y + 2, 10, 12, '#24222e');
    c.rect(x + 4, y + 3, 8, 10, '#1d283d');
    c.px(x + 5, y + 4, '#3a4e73');
    c.vline(x + 8, y + 3, 10, '#2c2938');
    c.hline(x + 4, y + 8, 8, '#2c2938');
    c.hline(x + 2, y + 14, 12, '#8c7a6e');
  });

  drawTile(c, TILES.AWNING_RED, (x, y) => {
    c.rect(x, y, 16, 16, '#4a4347');
    for (let i = 0; i < 16; i += 4) {
      c.rect(x + i, y + 4, 2, 9, '#91323b');
      c.rect(x + i + 2, y + 4, 2, 9, '#d6c5ae');
    }
    c.hline(x, y + 13, 16, '#3d1920');
  });

  drawTile(c, TILES.AWNING_TEAL, (x, y) => {
    c.rect(x, y, 16, 16, '#4a4347');
    for (let i = 0; i < 16; i += 4) {
      c.rect(x + i, y + 4, 2, 9, '#2b5f69');
      c.rect(x + i + 2, y + 4, 2, 9, '#d6c5ae');
    }
    c.hline(x, y + 13, 16, '#16343b');
  });

  drawTile(c, TILES.BUILDING_DOOR_L, (x, y) => {
    c.rect(x, y, 16, 16, '#4a4347');
    c.rect(x + 2, y + 1, 14, 15, '#2b201e');
    c.rect(x + 4, y + 3, 12, 13, '#4f3529');
    c.rect(x + 6, y + 5, 8, 5, '#e8ae5d'); // warm lobby glass
    c.px(x + 14, y + 11, '#f0d084'); // handle
  });

  drawTile(c, TILES.BUILDING_DOOR_R, (x, y) => {
    c.rect(x, y, 16, 16, '#4a4347');
    c.rect(x, y + 1, 14, 15, '#2b201e');
    c.rect(x, y + 3, 12, 13, '#4f3529');
    c.rect(x + 2, y + 5, 8, 5, '#e8ae5d');
    c.px(x + 1, y + 11, '#f0d084');
  });

  drawTile(c, TILES.DOOR_SIGN_2F, (x, y) => {
    c.rect(x, y, 16, 16, '#63564f');
    c.rect(x + 2, y + 4, 12, 8, '#171c2b');
    c.outlineRect(x + 2, y + 4, 12, 8, '#e2c799');
    // tiny warm glowing "2F" hint
    c.hline(x + 4, y + 6, 3, '#f2b866');
    c.px(x + 6, y + 7, '#f2b866');
    c.hline(x + 4, y + 8, 3, '#f2b866');
    c.px(x + 4, y + 9, '#f2b866');
    c.hline(x + 4, y + 10, 3, '#f2b866');
    c.vline(x + 9, y + 6, 5, '#f2b866');
    c.hline(x + 9, y + 6, 3, '#f2b866');
    c.hline(x + 9, y + 8, 2, '#f2b866');
  });

  drawTile(c, TILES.LAMP_TOP, (x, y) => {
    c.rect(x + 5, y + 3, 6, 7, '#222633');
    c.rect(x + 6, y + 4, 4, 5, '#ffe099');
    c.rect(x + 7, y + 5, 2, 3, '#fff7dc');
    c.rect(x + 7, y + 10, 2, 6, '#2a3040');
  });

  drawTile(c, TILES.LAMP_POST, (x, y) => {
    c.rect(x + 7, y, 2, 14, '#2a3040');
    c.rect(x + 5, y + 13, 6, 3, '#202533');
  });

  drawTile(c, TILES.BENCH_L, (x, y) => {
    c.rect(x, y, 16, 16, '#393d4d');
    c.rect(x + 2, y + 4, 14, 4, '#6b4730');
    c.rect(x + 2, y + 9, 14, 3, '#82573b');
    c.rect(x + 3, y + 12, 2, 3, '#222633');
  });

  drawTile(c, TILES.BENCH_R, (x, y) => {
    c.rect(x, y, 16, 16, '#393d4d');
    c.rect(x, y + 4, 14, 4, '#6b4730');
    c.rect(x, y + 9, 14, 3, '#82573b');
    c.rect(x + 11, y + 12, 2, 3, '#222633');
  });

  drawTile(c, TILES.PLANTER_BOX, (x, y) => {
    c.rect(x, y, 16, 16, '#393d4d');
    c.rect(x + 2, y + 7, 12, 7, '#5c4b42');
    c.rect(x + 3, y + 3, 10, 6, '#25523b');
    c.px(x + 5, y + 4, '#3b7a58');
    c.px(x + 10, y + 5, '#3b7a58');
  });

  // --- ROW 2: Stairwell & Building Interior ---
  drawTile(c, TILES.LOBBY_TILE, (x, y) => {
    c.rect(x, y, 8, 8, '#3c4052');
    c.rect(x + 8, y + 8, 8, 8, '#3c4052');
    c.rect(x + 8, y, 8, 8, '#4e5369');
    c.rect(x, y + 8, 8, 8, '#4e5369');
  });

  drawTile(c, TILES.STAIR_WALL_TOP, (x, y) => {
    c.rect(x, y, 16, 16, '#282c3d');
    c.hline(x, y + 14, 16, '#484e66');
  });

  drawTile(c, TILES.STAIR_WALL_MID, (x, y) => {
    c.rect(x, y, 16, 16, '#464d61');
    c.hline(x, y + 12, 16, '#32384a');
    c.rect(x, y + 13, 16, 3, '#3b322e');
  });

  drawTile(c, TILES.STAIR_WALL_BOT, (x, y) => {
    c.rect(x, y, 16, 16, '#3d332f');
    c.hline(x, y, 16, '#574942');
    c.hline(x, y + 15, 16, '#211c1a');
  });

  drawTile(c, TILES.STAIR_STEP_UP, (x, y) => {
    for (let s = 0; s < 4; s++) {
      c.rect(x, y + s * 4, 16, 3, '#735a49');
      c.hline(x, y + s * 4, 16, '#8f725c');
      c.hline(x, y + s * 4 + 3, 16, '#3d2f27');
    }
  });

  drawTile(c, TILES.STAIR_STEP_RIGHT, (x, y) => {
    for (let s = 0; s < 4; s++) {
      c.rect(x + s * 4, y, 3, 16, '#735a49');
      c.vline(x + s * 4, y, 16, '#8f725c');
      c.vline(x + s * 4 + 3, y, 16, '#3d2f27');
    }
  });

  drawTile(c, TILES.STAIR_STEP_LEFT, (x, y) => {
    for (let s = 0; s < 4; s++) {
      c.rect(x + s * 4, y, 3, 16, '#735a49');
      c.vline(x + s * 4 + 2, y, 16, '#8f725c');
      c.vline(x + s * 4 + 3, y, 16, '#3d2f27');
    }
  });

  drawTile(c, TILES.STAIR_LANDING, (x, y) => {
    c.rect(x, y, 16, 16, '#5c5559');
    c.outlineRect(x, y, 16, 16, '#484247');
    c.px(x + 4, y + 5, '#6b6369');
    c.px(x + 11, y + 10, '#6b6369');
  });

  drawTile(c, TILES.RAIL_H, (x, y) => {
    c.rect(x, y, 16, 16, '#232736');
    c.rect(x, y + 5, 16, 3, '#8c6548');
    c.hline(x, y + 5, 16, '#b08463');
    c.rect(x + 3, y + 8, 2, 8, '#543c2b');
    c.rect(x + 11, y + 8, 2, 8, '#543c2b');
  });

  drawTile(c, TILES.RAIL_V, (x, y) => {
    c.rect(x, y, 16, 16, '#232736');
    c.rect(x + 6, y, 4, 16, '#8c6548');
    c.vline(x + 6, y, 16, '#b08463');
  });

  const drawFloorPlaque = (id, digit) =>
    drawTile(c, id, (x, y) => {
      c.rect(x, y, 16, 16, '#464d61');
      c.rect(x + 2, y + 3, 12, 10, '#161b29');
      c.outlineRect(x + 2, y + 3, 12, 10, '#f2b866');
      if (digit === 1) {
        c.vline(x + 5, y + 5, 6, '#ffe5a8');
        c.px(x + 4, y + 6, '#ffe5a8');
      } else {
        c.hline(x + 4, y + 5, 3, '#ffe5a8');
        c.px(x + 6, y + 6, '#ffe5a8');
        c.hline(x + 4, y + 7, 3, '#ffe5a8');
        c.px(x + 4, y + 8, '#ffe5a8');
        c.hline(x + 4, y + 9, 3, '#ffe5a8');
      }
      // F
      c.vline(x + 9, y + 5, 5, '#ffe5a8');
      c.hline(x + 9, y + 5, 3, '#ffe5a8');
      c.hline(x + 9, y + 7, 2, '#ffe5a8');
    });
  drawFloorPlaque(TILES.SIGN_1F, 1);
  drawFloorPlaque(TILES.SIGN_2F, 2);

  drawTile(c, TILES.STAIR_WINDOW, (x, y) => {
    c.rect(x, y, 16, 16, '#464d61');
    c.rect(x + 3, y + 2, 10, 12, '#1d2233');
    c.rect(x + 4, y + 3, 8, 10, '#131d36');
    c.px(x + 6, y + 5, '#ffe7a8'); // tiny evening star/streetlamp
    c.px(x + 10, y + 7, '#a8c2ff');
    c.hline(x + 4, y + 8, 8, '#2f354a');
    c.vline(x + 8, y + 3, 10, '#2f354a');
  });

  drawTile(c, TILES.INTERIOR_DOOR_V, (x, y) => {
    c.rect(x, y, 16, 16, '#5c5559');
    c.rect(x + 10, y, 6, 16, '#5c3c28');
    c.vline(x + 10, y, 16, '#2b1b12');
    c.rect(x + 12, y + 7, 2, 2, '#f2c86b'); // warm doorknob
    c.vline(x + 15, y, 16, '#f2b866'); // warm light peeking from anti-cafe!
  });

  drawTile(c, TILES.INTERIOR_DOOR_H, (x, y) => {
    c.rect(x, y, 16, 16, '#3b2b22');
    c.rect(x + 2, y + 1, 12, 15, '#66432d');
    c.outlineRect(x + 3, y + 2, 10, 6, '#4d301e');
    c.outlineRect(x + 3, y + 9, 10, 5, '#4d301e');
    c.px(x + 11, y + 9, '#f2c86b');
  });

  drawTile(c, TILES.WALL_VOID, (x, y) => {
    c.rect(x, y, 16, 16, '#0d101a');
  });

  // --- ROW 3: Anti-Cafe & Group Room ---
  drawTile(c, TILES.WOOD_FLOOR, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.hline(x, y + 3, 16, '#4d3527');
    c.hline(x, y + 7, 16, '#4d3527');
    c.hline(x, y + 11, 16, '#4d3527');
    c.hline(x, y + 15, 16, '#4d3527');
    c.vline(x + 5, y, 4, '#4d3527');
    c.vline(x + 12, y + 4, 4, '#4d3527');
    c.vline(x + 3, y + 8, 4, '#4d3527');
    c.vline(x + 10, y + 12, 4, '#4d3527');
  });

  drawTile(c, TILES.WOOD_FLOOR_ALT, (x, y) => {
    c.rect(x, y, 16, 16, '#573d2d');
    c.hline(x, y + 3, 16, '#453023');
    c.hline(x, y + 7, 16, '#453023');
    c.hline(x, y + 11, 16, '#453023');
    c.hline(x, y + 15, 16, '#453023');
    c.vline(x + 9, y, 4, '#453023');
    c.vline(x + 2, y + 8, 4, '#453023');
  });

  drawTile(c, TILES.CARPET_HALL, (x, y) => {
    c.rect(x, y, 16, 16, '#5e313c');
    c.outlineRect(x + 2, y + 2, 12, 12, '#78404d');
    c.px(x + 7, y + 7, '#a86b58');
    c.px(x + 8, y + 8, '#a86b58');
  });

  drawTile(c, TILES.CARPET_GROUP, (x, y) => {
    c.rect(x, y, 16, 16, '#2b3d4a');
    c.outlineRect(x + 1, y + 1, 14, 14, '#385061');
    c.px(x + 4, y + 4, '#4c6b80');
    c.px(x + 11, y + 11, '#4c6b80');
  });

  drawTile(c, TILES.CAFE_WALL_TOP, (x, y) => {
    c.rect(x, y, 16, 16, '#1b202e');
    c.hline(x, y + 14, 16, '#344054');
    c.hline(x, y + 15, 16, '#151924');
  });

  drawTile(c, TILES.CAFE_WALL_MID, (x, y) => {
    c.rect(x, y, 16, 16, '#2a3b47');
    c.rect(x, y + 11, 16, 5, '#473226');
    c.hline(x, y + 11, 16, '#664a38');
  });

  drawTile(c, TILES.CAFE_WALL_BOT, (x, y) => {
    c.rect(x, y, 16, 16, '#422e23');
    c.vline(x + 4, y, 16, '#332219');
    c.vline(x + 12, y, 16, '#332219');
    c.hline(x, y + 15, 16, '#241811');
  });

  drawTile(c, TILES.CAFE_WALL_LIGHTS, (x, y) => {
    c.rect(x, y, 16, 16, '#2a3b47');
    c.rect(x, y + 11, 16, 5, '#473226');
    c.hline(x, y + 11, 16, '#664a38');
    // Warm string fairy lights!
    c.hline(x, y + 4, 16, '#182229');
    c.rect(x + 2, y + 5, 2, 2, '#ffd782');
    c.rect(x + 7, y + 6, 2, 2, '#ffae70');
    c.rect(x + 12, y + 5, 2, 2, '#ffd782');
  });

  drawTile(c, TILES.COUNTER_TOP, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.rect(x, y + 2, 16, 12, '#855a3d');
    c.hline(x, y + 2, 16, '#a87654');
    c.hline(x, y + 13, 16, '#472d1d');
  });

  drawTile(c, TILES.COUNTER_FRONT, (x, y) => {
    c.rect(x, y, 16, 16, '#543827');
    c.outlineRect(x + 2, y + 2, 12, 11, '#3b2519');
    c.hline(x, y, 16, '#9e6d4b');
  });

  drawTile(c, TILES.COUNTER_TEA, (x, y) => {
    c.rect(x, y, 16, 16, '#855a3d');
    c.hline(x, y, 16, '#a87654');
    // Kettle + cups
    c.rect(x + 3, y + 5, 5, 6, '#9ea8bd');
    c.rect(x + 4, y + 4, 3, 1, '#d2d8e6');
    c.rect(x + 10, y + 7, 3, 4, '#f0eadc');
  });

  drawTile(c, TILES.CHALKBOARD, (x, y) => {
    c.rect(x, y, 16, 16, '#2a3b47');
    c.rect(x + 1, y + 2, 14, 11, '#5e402b');
    c.rect(x + 2, y + 3, 12, 9, '#1c2624');
    c.hline(x + 4, y + 5, 7, '#e6e2d3');
    c.hline(x + 4, y + 7, 5, '#f2b866');
    c.hline(x + 4, y + 9, 8, '#c7d1cc');
  });

  drawTile(c, TILES.TABLE_WOOD, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.rect(x + 1, y + 2, 14, 11, '#8c5d3c');
    c.outlineRect(x + 1, y + 2, 14, 11, '#4f311d');
    c.hline(x + 2, y + 3, 12, '#a87551');
    c.rect(x + 2, y + 13, 2, 2, '#3b2416');
    c.rect(x + 12, y + 13, 2, 2, '#3b2416');
  });

  drawTile(c, TILES.TABLE_GAMES, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.rect(x + 1, y + 2, 14, 11, '#8c5d3c');
    c.outlineRect(x + 1, y + 2, 14, 11, '#4f311d');
    // Board game boxes & cards
    c.rect(x + 3, y + 4, 5, 4, '#c7424c');
    c.rect(x + 4, y + 5, 3, 2, '#f2d06b');
    c.rect(x + 9, y + 6, 4, 5, '#3b6ea5');
    c.px(x + 10, y + 7, '#f4eee1');
  });

  drawTile(c, TILES.TABLE_TEA, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.rect(x + 1, y + 2, 14, 11, '#8c5d3c');
    c.outlineRect(x + 1, y + 2, 14, 11, '#4f311d');
    // Paper tea cups + plate of cookies
    c.rect(x + 3, y + 4, 3, 4, '#f2ece1');
    c.px(x + 4, y + 4, '#c97b3e');
    c.rect(x + 8, y + 6, 5, 4, '#d9d4c7');
    c.px(x + 9, y + 7, '#5c3824');
    c.px(x + 11, y + 8, '#5c3824');
  });

  drawTile(c, TILES.CHAIR_WOOD, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.rect(x + 4, y + 3, 8, 4, '#734a30');
    c.rect(x + 4, y + 7, 8, 5, '#8f6041');
    c.outlineRect(x + 4, y + 3, 8, 9, '#3d2517');
    c.rect(x + 4, y + 12, 2, 2, '#3d2517');
    c.rect(x + 10, y + 12, 2, 2, '#3d2517');
  });

  // --- ROW 4: Cozy Lounge & Group Room Decor ---
  drawTile(c, TILES.SOFA_L, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.rect(x + 2, y + 3, 14, 11, '#4d3659');
    c.rect(x + 2, y + 3, 4, 11, '#392742');
    c.rect(x + 6, y + 7, 10, 6, '#664a75');
    c.hline(x + 6, y + 3, 10, '#7c5d8c');
  });

  drawTile(c, TILES.SOFA_M, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.rect(x, y + 3, 16, 11, '#4d3659');
    c.rect(x, y + 7, 16, 6, '#664a75');
    c.hline(x, y + 3, 16, '#7c5d8c');
    c.vline(x + 8, y + 7, 6, '#4d3659');
  });

  drawTile(c, TILES.SOFA_R, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.rect(x, y + 3, 14, 11, '#4d3659');
    c.rect(x + 10, y + 3, 4, 11, '#392742');
    c.rect(x, y + 7, 10, 6, '#664a75');
    c.hline(x, y + 3, 10, '#7c5d8c');
  });

  drawTile(c, TILES.SOFA_V, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.rect(x + 2, y + 1, 11, 14, '#4d3659');
    c.rect(x + 6, y + 2, 6, 12, '#664a75');
    c.vline(x + 2, y + 1, 14, '#7c5d8c');
  });

  drawTile(c, TILES.PLANT_POT, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.rect(x + 5, y + 9, 6, 5, '#8c4b32');
    c.ellipse(x + 8, y + 6, 4, 4, '#2d6346');
    c.px(x + 6, y + 5, '#479468');
    c.px(x + 9, y + 4, '#479468');
  });

  drawTile(c, TILES.BOOKSHELF_TOP, (x, y) => {
    c.rect(x, y, 16, 16, '#4a3122');
    c.rect(x + 2, y + 2, 12, 5, '#2b1b13');
    c.rect(x + 3, y + 3, 2, 4, '#c44b55');
    c.rect(x + 6, y + 3, 2, 4, '#4d82b0');
    c.rect(x + 9, y + 3, 3, 4, '#d9a74a');
    c.rect(x + 2, y + 9, 12, 5, '#2b1b13');
    c.rect(x + 3, y + 10, 3, 4, '#4e9168');
    c.rect(x + 7, y + 10, 2, 4, '#9c5994');
    c.rect(x + 10, y + 10, 3, 4, '#d96c4a');
  });

  drawTile(c, TILES.BOOKSHELF_BOT, (x, y) => {
    c.rect(x, y, 16, 16, '#4a3122');
    c.rect(x + 2, y + 2, 12, 6, '#2b1b13');
    c.rect(x + 3, y + 3, 5, 4, '#d95757'); // board game box
    c.rect(x + 9, y + 3, 4, 4, '#4a7eb5');
    c.rect(x + 2, y + 10, 12, 4, '#3b261a');
  });

  drawTile(c, TILES.POSTER_WALL, (x, y) => {
    c.rect(x, y, 16, 16, '#2a3b47');
    c.rect(x, y + 11, 16, 5, '#473226');
    c.rect(x + 4, y + 2, 8, 8, '#f0e4cc');
    c.rect(x + 5, y + 3, 6, 4, '#3c4a73');
    c.px(x + 7, y + 4, '#f2b866');
  });

  drawTile(c, TILES.POUF_BLUE, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.ellipse(x + 8, y + 9, 5, 4, '#3b5c7d');
    c.ellipse(x + 8, y + 8, 4, 3, '#517da8');
  });

  drawTile(c, TILES.POUF_PLUM, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.ellipse(x + 8, y + 9, 5, 4, '#6e3b5c');
    c.ellipse(x + 8, y + 8, 4, 3, '#94527c');
  });

  drawTile(c, TILES.LAMP_FLOOR, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.rect(x + 7, y + 7, 2, 7, '#2d282b');
    c.rect(x + 5, y + 13, 6, 2, '#2d282b');
    c.rect(x + 4, y + 2, 8, 5, '#f2c777');
    c.hline(x + 5, y + 3, 6, '#fff1c9');
  });

  drawTile(c, TILES.GROUP_DOOR_OPEN, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.rect(x, y + 1, 5, 14, '#5e3c28');
    c.vline(x + 4, y + 1, 14, '#f2b866');
  });

  drawTile(c, TILES.WALL_POSTER_MUSIC, (x, y) => {
    c.rect(x, y, 16, 16, '#2a3b47');
    c.rect(x, y + 11, 16, 5, '#473226');
    c.rect(x + 3, y + 2, 10, 8, '#191926');
    c.outlineRect(x + 3, y + 2, 10, 8, '#c94c5c');
    c.rect(x + 6, y + 4, 4, 4, '#f2b866');
  });

  drawTile(c, TILES.NIGHT_SKY, (x, y) => {
    c.rect(x, y, 16, 16, '#0d1224');
    c.px(x + 4, y + 5, '#d6e4ff');
    c.px(x + 11, y + 9, '#ffdca6');
  });

  // --- ROW 5: Protagonist's Home Bedroom ---
  drawTile(c, TILES.BED_WALL_TOP, (x, y) => {
    c.rect(x, y, 16, 16, '#171b29');
    c.hline(x, y + 14, 16, '#2f3750');
    c.hline(x, y + 15, 16, '#121521');
  });

  drawTile(c, TILES.BED_WALL_MID, (x, y) => {
    c.rect(x, y, 16, 16, '#283147');
    c.vline(x + 4, y, 16, '#232b3e');
    c.vline(x + 12, y, 16, '#232b3e');
    c.hline(x, y + 14, 16, '#3c4661');
  });

  drawTile(c, TILES.BED_WALL_BOT, (x, y) => {
    c.rect(x, y, 16, 16, '#363d52');
    c.hline(x, y, 16, '#4c5570');
    c.hline(x, y + 13, 16, '#242938');
    c.rect(x, y + 14, 16, 2, '#1d212e');
  });

  drawTile(c, TILES.BED_WINDOW_NIGHT, (x, y) => {
    c.rect(x, y, 16, 16, '#283147');
    c.rect(x + 2, y + 2, 12, 12, '#14192b');
    c.rect(x + 3, y + 3, 10, 10, '#101d3b');
    c.px(x + 5, y + 5, '#ffe7a8');
    c.px(x + 10, y + 6, '#c2d8ff');
    c.rect(x + 9, y + 4, 2, 2, '#f5ebd6'); // tiny crescent moon hint
    c.vline(x + 8, y + 3, 10, '#2a334d');
    c.hline(x + 3, y + 8, 10, '#2a334d');
    c.rect(x + 1, y + 13, 14, 2, '#4c5570');
  });

  drawTile(c, TILES.BED_WINDOW_DAY, (x, y) => {
    c.rect(x, y, 16, 16, '#283147');
    c.rect(x + 2, y + 2, 12, 12, '#2a334d');
    c.rect(x + 3, y + 3, 10, 10, '#6a8cb8');
    c.rect(x + 3, y + 3, 10, 4, '#8db1db');
    c.rect(x + 5, y + 5, 4, 2, '#e6eef7'); // cloud
    c.vline(x + 8, y + 3, 10, '#3e4a6b');
    c.hline(x + 3, y + 8, 10, '#3e4a6b');
    c.rect(x + 1, y + 13, 14, 2, '#5c6682');
  });

  drawTile(c, TILES.BED_FLOOR, (x, y) => {
    c.rect(x, y, 16, 16, '#47362b');
    c.hline(x, y + 4, 16, '#3a2b22');
    c.hline(x, y + 9, 16, '#3a2b22');
    c.hline(x, y + 14, 16, '#3a2b22');
    c.vline(x + 6, y, 4, '#3a2b22');
    c.vline(x + 13, y + 5, 4, '#3a2b22');
    c.vline(x + 3, y + 10, 4, '#3a2b22');
  });

  drawTile(c, TILES.BED_RUG, (x, y) => {
    c.rect(x, y, 16, 16, '#27354a');
    c.outlineRect(x + 1, y + 1, 14, 14, '#384b69');
    c.px(x + 4, y + 4, '#50688c');
    c.px(x + 11, y + 11, '#50688c');
  });

  drawTile(c, TILES.DESK_LEFT, (x, y) => {
    c.rect(x, y, 16, 16, '#47362b');
    c.rect(x + 2, y + 2, 14, 11, '#735038');
    c.hline(x + 2, y + 2, 14, '#8f664a');
    c.rect(x + 3, y + 13, 2, 3, '#452e1f');
    // Lamp or notebook
    c.rect(x + 5, y + 4, 6, 5, '#d9d2c5');
    c.hline(x + 6, y + 6, 4, '#4c5570');
  });

  drawTile(c, TILES.DESK_MONITOR, (x, y) => {
    c.rect(x, y, 16, 16, '#47362b');
    c.rect(x, y + 2, 16, 11, '#735038');
    c.hline(x, y + 2, 16, '#8f664a');
    // Glowing monitor & keyboard
    c.rect(x + 3, y + 1, 10, 6, '#151926');
    c.rect(x + 4, y + 2, 8, 4, '#588cd4');
    c.hline(x + 5, y + 3, 5, '#a8d1ff');
    c.rect(x + 4, y + 9, 8, 2, '#222838');
  });

  drawTile(c, TILES.DESK_RIGHT, (x, y) => {
    c.rect(x, y, 16, 16, '#47362b');
    c.rect(x, y + 2, 14, 11, '#735038');
    c.hline(x, y + 2, 14, '#8f664a');
    c.rect(x + 11, y + 13, 2, 3, '#452e1f');
    // Mug
    c.rect(x + 4, y + 5, 4, 4, '#e8dfd0');
    c.px(x + 8, y + 6, '#e8dfd0');
  });

  drawTile(c, TILES.BED_HEAD_L, (x, y) => {
    c.rect(x, y, 16, 16, '#47362b');
    c.rect(x + 2, y + 1, 14, 4, '#5e3d28');
    c.rect(x + 2, y + 5, 14, 11, '#d9d5cc');
    c.rect(x + 4, y + 6, 10, 6, '#f0ece1'); // pillow left
  });

  drawTile(c, TILES.BED_HEAD_R, (x, y) => {
    c.rect(x, y, 16, 16, '#47362b');
    c.rect(x, y + 1, 14, 4, '#5e3d28');
    c.rect(x, y + 5, 14, 11, '#d9d5cc');
    c.rect(x + 2, y + 6, 10, 6, '#f0ece1'); // pillow right
  });

  drawTile(c, TILES.BED_BODY_L, (x, y) => {
    c.rect(x, y, 16, 16, '#47362b');
    c.rect(x + 2, y, 14, 14, '#2f3d5e'); // dark navy blanket
    c.hline(x + 2, y, 14, '#475b87');
    c.hline(x + 2, y + 13, 14, '#1e273d');
    c.rect(x + 2, y + 14, 14, 2, '#4a301f');
  });

  drawTile(c, TILES.BED_BODY_R, (x, y) => {
    c.rect(x, y, 16, 16, '#47362b');
    c.rect(x, y, 14, 14, '#2f3d5e');
    c.hline(x, y, 14, '#475b87');
    c.hline(x, y + 13, 14, '#1e273d');
    c.rect(x, y + 14, 14, 2, '#4a301f');
  });

  drawTile(c, TILES.NIGHTSTAND, (x, y) => {
    c.rect(x, y, 16, 16, '#47362b');
    c.rect(x + 3, y + 4, 10, 10, '#63432e');
    c.outlineRect(x + 3, y + 4, 10, 10, '#3b2619');
    c.hline(x + 5, y + 9, 6, '#3b2619');
    c.px(x + 8, y + 7, '#e2c799');
    // Warm bedside lamp
    c.rect(x + 5, y + 1, 6, 3, '#f2c777');
    c.rect(x + 7, y + 4, 2, 2, '#222633');
  });

  drawTile(c, TILES.WARDROBE_TOP, (x, y) => {
    c.rect(x, y, 16, 16, '#4d3527');
    c.outlineRect(x + 1, y + 1, 14, 14, '#2e1e15');
    c.vline(x + 8, y + 2, 12, '#2e1e15');
    c.px(x + 6, y + 8, '#e2c799');
    c.px(x + 10, y + 8, '#e2c799');
  });

  // --- ROW 6: Anti-Cafe Kitchen (5), Bathroom/Toilet (6), & Corridor 2 Bottom Windows ---
  drawTile(c, TILES.KITCHEN_FLOOR, (x, y) => {
    c.rect(x, y, 8, 8, '#464d59');
    c.rect(x + 8, y + 8, 8, 8, '#464d59');
    c.rect(x + 8, y, 8, 8, '#58606e');
    c.rect(x, y + 8, 8, 8, '#58606e');
  });

  drawTile(c, TILES.BATH_FLOOR, (x, y) => {
    c.rect(x, y, 16, 16, '#394c5c');
    c.outlineRect(x, y, 8, 8, '#2d3d4a');
    c.outlineRect(x + 8, y, 8, 8, '#2d3d4a');
    c.outlineRect(x, y + 8, 8, 8, '#2d3d4a');
    c.outlineRect(x + 8, y + 8, 8, 8, '#2d3d4a');
    c.px(x + 3, y + 3, '#4e677d');
    c.px(x + 11, y + 11, '#4e677d');
  });

  drawTile(c, TILES.KITCHEN_COUNTER, (x, y) => {
    c.rect(x, y, 16, 16, '#464d59');
    c.rect(x, y + 1, 16, 13, '#6e523e');
    c.rect(x, y + 1, 16, 4, '#d9d4c7'); // light countertop
    c.hline(x, y + 5, 16, '#a8a296');
    c.outlineRect(x + 2, y + 7, 12, 6, '#4d3728');
    c.px(x + 8, y + 9, '#e2c799');
  });

  drawTile(c, TILES.KITCHEN_SINK, (x, y) => {
    c.rect(x, y, 16, 16, '#464d59');
    c.rect(x, y + 1, 16, 13, '#6e523e');
    c.rect(x, y + 1, 16, 6, '#d9d4c7');
    c.rect(x + 3, y + 2, 10, 4, '#7c8a99'); // metal basin
    c.rect(x + 4, y + 3, 8, 2, '#515e6b');
    c.rect(x + 7, y, 2, 3, '#c7d2de'); // faucet
    c.outlineRect(x + 2, y + 8, 12, 5, '#4d3728');
  });

  drawTile(c, TILES.KITCHEN_STOVE, (x, y) => {
    c.rect(x, y, 16, 16, '#464d59');
    c.rect(x, y + 1, 16, 13, '#3c424f');
    c.rect(x + 1, y + 1, 14, 6, '#232833');
    // Burners + kettle
    c.rect(x + 2, y + 2, 4, 4, '#14171f');
    c.rect(x + 9, y + 2, 5, 4, '#d98a4a'); // kettle on stove
    c.rect(x + 10, y + 1, 3, 1, '#f2c777');
    c.rect(x + 2, y + 9, 12, 4, '#1c202b'); // oven window
  });

  drawTile(c, TILES.FRIDGE_TOP, (x, y) => {
    c.rect(x, y, 16, 16, '#2a3b47');
    c.rect(x + 2, y + 1, 12, 15, '#cfd8e3');
    c.outlineRect(x + 2, y + 1, 12, 15, '#7c8a9c');
    c.vline(x + 4, y + 5, 6, '#8d9cb0'); // handle
    c.rect(x + 9, y + 4, 3, 2, '#d9535f'); // fridge magnet!
    c.rect(x + 8, y + 9, 2, 2, '#4a85c9');
  });

  drawTile(c, TILES.FRIDGE_BOT, (x, y) => {
    c.rect(x, y, 16, 16, '#464d59');
    c.rect(x + 2, y, 12, 14, '#c2ccd9');
    c.outlineRect(x + 2, y, 12, 14, '#7c8a9c');
    c.hline(x + 2, y + 1, 12, '#8d9cb0');
    c.vline(x + 4, y + 3, 5, '#8d9cb0');
  });

  drawTile(c, TILES.TOILET_SEAT, (x, y) => {
    c.rect(x, y, 16, 16, '#394c5c');
    c.rect(x + 4, y + 1, 8, 4, '#e6ecf2'); // cistern tank
    c.outlineRect(x + 4, y + 1, 8, 4, '#94a3b5');
    c.ellipse(x + 8, y + 9, 4, 5, '#f2f6fa'); // bowl
    c.ellipse(x + 8, y + 9, 2, 3, '#a7c0d6');
    c.px(x + 7, y + 2, '#8fa2b8'); // flush button
  });

  drawTile(c, TILES.BATH_SINK, (x, y) => {
    c.rect(x, y, 16, 16, '#394c5c');
    c.rect(x + 3, y + 3, 10, 7, '#e6ecf2');
    c.outlineRect(x + 3, y + 3, 10, 7, '#94a3b5');
    c.rect(x + 5, y + 5, 6, 3, '#8fb8d6');
    c.rect(x + 7, y + 2, 2, 2, '#9aa8b8');
    c.rect(x + 6, y + 10, 4, 4, '#cfd8e3'); // pedestal
  });

  drawTile(c, TILES.BATH_MIRROR, (x, y) => {
    c.rect(x, y, 16, 16, '#2a3b47');
    c.rect(x + 3, y + 2, 10, 11, '#8295ab');
    c.rect(x + 4, y + 3, 8, 9, '#b8d7eb');
    c.px(x + 5, y + 4, '#ffffff');
    c.px(x + 6, y + 5, '#ffffff');
  });

  drawTile(c, TILES.CORRIDOR_WIN_BOT, (x, y) => {
    // Wide evening panoramic corridor window along bottom wall of Corridor 2!
    c.rect(x, y, 16, 16, '#1b202e');
    c.rect(x, y + 2, 16, 10, '#2e384d');
    c.rect(x + 1, y + 3, 14, 8, '#13203d'); // evening night sky glass
    c.hline(x + 1, y + 3, 14, '#243c6b');
    c.px(x + 4, y + 5, '#ffe19c'); // warm evening street lights outside
    c.px(x + 11, y + 6, '#ffc870');
    c.px(x + 8, y + 8, '#a6c4ff');
    c.vline(x + 8, y + 2, 10, '#44516b'); // window mullion
    c.hline(x, y + 1, 16, '#5c6b87'); // sill
  });

  drawTile(c, TILES.DOOR_LOCKED_V, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.rect(x, y, 6, 16, '#523424');
    c.vline(x + 5, y, 16, '#261710');
    c.rect(x + 2, y + 7, 2, 2, '#d95757'); // tiny red locked indicator!
  });

  drawTile(c, TILES.DOOR_OPEN_H, (x, y) => {
    c.rect(x, y, 16, 16, '#5e4332');
    c.rect(x + 1, y + 11, 14, 5, '#66432d');
    c.hline(x + 1, y + 11, 14, '#f2b866');
  });

  drawTile(c, TILES.SIGN_WC, (x, y) => {
    c.rect(x, y, 16, 16, '#2a3b47');
    c.rect(x + 2, y + 3, 12, 9, '#161b29');
    c.outlineRect(x + 2, y + 3, 12, 9, '#8cc9ff');
    // W
    c.vline(x + 4, y + 5, 5, '#e8f4ff');
    c.px(x + 5, y + 8, '#e8f4ff');
    c.vline(x + 6, y + 5, 5, '#e8f4ff');
    // C
    c.hline(x + 9, y + 5, 3, '#e8f4ff');
    c.vline(x + 9, y + 5, 5, '#e8f4ff');
    c.hline(x + 9, y + 9, 3, '#e8f4ff');
  });

  drawTile(c, TILES.KITCHEN_TABLE, (x, y) => {
    c.rect(x, y, 16, 16, '#464d59');
    c.rect(x + 1, y + 2, 14, 11, '#b89674');
    c.outlineRect(x + 1, y + 2, 14, 11, '#6e523a');
    c.rect(x + 3, y + 4, 4, 4, '#f2ece1'); // tea mug
    c.rect(x + 9, y + 5, 4, 4, '#8f5232'); // biscuit box
  });

  drawTile(c, TILES.WATER_COOLER, (x, y) => {
    c.rect(x, y, 16, 16, '#464d59');
    c.rect(x + 4, y + 1, 8, 6, '#7cb8e8'); // blue water jug
    c.rect(x + 5, y + 2, 3, 3, '#b8e0ff');
    c.rect(x + 4, y + 7, 8, 8, '#dce2eb'); // white dispenser body
    c.px(x + 6, y + 9, '#4a85c9');
    c.px(x + 9, y + 9, '#d9535f');
  });

  c.save(path.join(ASSETS, 'tilesets', 'twofloorsup_tileset.png'));
}

// ============================================================================
// 3B. PROTAGONIST LYING IN BED WITH PHONE (2 frames x 32x32 = 64x32)
// ============================================================================
function generateProtagonistInBed() {
  const c = new PixelCanvas(64, 32);

  for (let frame = 0; frame < 2; frame++) {
    const ox = frame * 32;
    // Bed frame + pillow + dark navy blanket
    c.rect(ox + 2, 1, 28, 4, '#5e3d28');
    c.rect(ox + 3, 5, 26, 24, '#38496e');
    c.rect(ox + 4, 5, 24, 9, '#ebe6da'); // pillow
    c.hline(ox + 4, 13, 24, '#c9c2b4');

    // Protagonist head resting on pillow (fluffy dark hair + glasses!)
    c.ellipse(ox + 16, 10, 6, 5, '#d9a480');
    c.rect(ox + 10, 4, 12, 5, '#1b1d26');
    c.px(ox + 12, 4, '#3b4054');
    c.px(ox + 18, 4, '#3b4054');
    // Glasses
    c.outlineRect(ox + 11, 8, 4, 3, '#141620');
    c.outlineRect(ox + 17, 8, 4, 3, '#141620');
    c.hline(ox + 15, 9, 2, '#141620');
    c.px(ox + 10, 9, '#3a72c8');
    c.px(ox + 21, 9, '#3a72c8');
    c.px(ox + 12, 9, '#b8dcff');
    c.px(ox + 18, 9, '#b8dcff');
    // Small warm smile
    c.hline(ox + 15, 13, 2, '#a36b54');

    // Blanket folded across chest
    c.rect(ox + 3, 14, 26, 15, '#2b3959');
    c.hline(ox + 3, 14, 26, '#4c6291');
    c.hline(ox + 3, 15, 26, '#3c4f78');
    c.hline(ox + 3, 28, 26, '#1a2338');
    c.rect(ox + 2, 29, 28, 2, '#4a301f');

    // Hands holding glowing smartphone above blanket
    const handY = frame === 0 ? 17 : 16;
    c.rect(ox + 11, handY + 2, 3, 3, '#d9a480');
    c.rect(ox + 18, handY + 2, 3, 3, '#d9a480');
    // Phone body + bright Telegram blue/white glow
    c.rect(ox + 13, handY, 6, 8, '#12151f');
    c.rect(ox + 14, handY + 1, 4, 6, frame === 0 ? '#7ec4ff' : '#a8dcff');
    c.hline(ox + 14, handY + 2, 3, '#ffffff');
  }

  c.save(path.join(ASSETS, 'characters', 'protagonist', 'in_bed.png'));
}

// ============================================================================
// 3C. CUTE 8-BIT PIXEL STICKER: "япи." white cat from August 7 Telegram screenshot (48x44)
// ============================================================================
function generateYapiSticker() {
  const c = new PixelCanvas(48, 44);
  c.rect(0, 0, 48, 44, '#f7f7f5');
  c.outlineRect(0, 0, 48, 44, '#c7ccd9');

  const ink = '#1a1b24';
  const shade = '#b8bec9';

  // Tiny "япи." handwritten pixel text at top right
  // я
  c.rect(25, 4, 3, 4, ink);
  c.px(26, 5, '#f7f7f5');
  c.px(25, 7, ink);
  c.px(24, 8, ink);
  c.px(27, 8, ink);
  // п
  c.vline(30, 4, 5, ink);
  c.vline(33, 4, 5, ink);
  c.hline(30, 4, 4, ink);
  // и
  c.vline(36, 4, 5, ink);
  c.vline(39, 4, 5, ink);
  c.px(37, 7, ink);
  c.px(38, 6, ink);
  // .
  c.px(41, 8, ink);

  // Cute round cat body & raised tail
  c.ellipse(22, 31, 12, 8, '#ffffff');
  c.rect(10, 29, 24, 10, '#ffffff');
  // Tail curling up on the right
  c.rect(32, 21, 5, 11, '#ffffff');
  c.rect(35, 19, 5, 5, '#ffffff');
  c.vline(37, 22, 9, ink);
  c.hline(35, 19, 5, ink);
  c.vline(39, 19, 5, ink);
  c.px(34, 21, ink);
  c.px(33, 22, ink);

  // Cat head outline + ears
  c.ellipse(20, 20, 11, 9, '#ffffff');
  // Left ear
  c.rect(10, 10, 5, 5, '#ffffff');
  c.hline(10, 10, 4, ink);
  c.vline(10, 10, 5, ink);
  c.px(14, 11, ink);
  c.rect(11, 12, 2, 2, shade);
  // Right ear
  c.rect(26, 11, 5, 5, '#ffffff');
  c.hline(27, 11, 4, ink);
  c.vline(30, 11, 5, ink);
  c.px(26, 12, ink);
  c.rect(28, 13, 2, 2, shade);

  // Head contour lines
  c.hline(14, 12, 13, ink);
  c.vline(9, 15, 10, ink);
  c.vline(31, 16, 8, ink);
  c.hline(11, 27, 17, shade);
  c.hline(12, 28, 14, shade);

  // Big sparkling cute dark eyes!
  c.rect(12, 18, 5, 5, ink);
  c.rect(13, 19, 2, 2, '#ffffff');
  c.px(15, 21, '#d8e4ff');

  c.rect(22, 19, 5, 5, ink);
  c.rect(23, 20, 2, 2, '#ffffff');
  c.px(25, 22, '#d8e4ff');

  // Tiny :3 cat smile
  c.px(17, 23, ink);
  c.px(18, 24, ink);
  c.px(19, 23, ink);
  c.px(20, 24, ink);
  c.px(21, 23, ink);

  // Little paws at bottom
  c.vline(10, 29, 10, ink);
  c.hline(10, 39, 7, ink);
  c.vline(16, 35, 4, ink);
  c.hline(18, 39, 6, ink);
  c.vline(24, 34, 5, ink);
  c.hline(25, 38, 10, ink);
  c.vline(34, 30, 9, ink);

  c.save(path.join(ASSETS, 'ui', 'yapi_sticker.png'));
}

// ============================================================================
// 4. RETRO 8-BIT AUDIO GENERATOR (.wav PCM files for Howler.js)
// ============================================================================
function writeWav(filePath, samples, sampleRate = 22050) {
  ensureDir(path.dirname(filePath));
  const dataSize = samples.length * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // Mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-0.95, Math.min(0.95, samples[i]));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function oscSample(type, phase) {
  const p = phase - Math.floor(phase);
  switch (type) {
    case 'pulse25':
      return p < 0.25 ? 1 : -1;
    case 'square':
      return p < 0.5 ? 1 : -1;
    case 'triangle':
      return 1 - 4 * Math.abs(p - 0.5);
    case 'sine':
      return Math.sin(2 * Math.PI * p);
    default:
      return 0;
  }
}

function synthTrack(bpm, stepsPerBeat, totalSteps, voices, sampleRate = 22050) {
  const stepDur = 60 / bpm / stepsPerBeat;
  const totalSamples = Math.floor(totalSteps * stepDur * sampleRate);
  const out = new Float32Array(totalSamples);

  for (const voice of voices) {
    for (const ev of voice.notes) {
      if (!ev.midi) continue;
      const freq = midiToFreq(ev.midi);
      const startSample = Math.floor(ev.step * stepDur * sampleRate);
      const durSamples = Math.floor((ev.len ?? 1) * stepDur * sampleRate);
      let phase = 0;
      for (let i = 0; i < durSamples; i++) {
        const idx = startSample + i;
        if (idx >= totalSamples) break;
        const t = i / durSamples;
        const attack = Math.min(1, i / (sampleRate * 0.012));
        const release = t > 0.72 ? Math.max(0, (1 - t) / 0.28) : 1;
        const decay = voice.pluck ? Math.exp(-t * 3.8) : 1;
        phase += freq / sampleRate;
        out[idx] += oscSample(voice.wave, phase) * voice.gain * attack * release * decay;
      }
    }
  }

  return out;
}

function generateAudio() {
  const sr = 22050;

  // 1. Main Menu Theme — warm nostalgic evening 8-bit chords (Am7 - Fmaj7 - Cmaj7 - G6)
  const menuLead = [
    { step: 0, midi: 69, len: 3 },
    { step: 4, midi: 72, len: 2 },
    { step: 6, midi: 76, len: 2 },
    { step: 8, midi: 74, len: 4 },
    { step: 12, midi: 72, len: 2 },
    { step: 14, midi: 69, len: 2 },
    { step: 16, midi: 67, len: 4 },
    { step: 20, midi: 72, len: 2 },
    { step: 22, midi: 71, len: 2 },
    { step: 24, midi: 67, len: 4 },
    { step: 28, midi: 64, len: 4 },
  ];
  const menuBass = [
    { step: 0, midi: 45, len: 8 },
    { step: 8, midi: 41, len: 8 },
    { step: 16, midi: 48, len: 8 },
    { step: 24, midi: 43, len: 8 },
  ];
  const menuArpNotes = [57, 60, 64, 67, 53, 57, 60, 64, 60, 64, 67, 71, 55, 59, 62, 67];
  const menuArp = Array.from({ length: 32 }, (_, s) => ({
    step: s,
    midi: menuArpNotes[Math.floor(s / 2) % menuArpNotes.length],
    len: 0.9,
  }));
  writeWav(
    path.join(ASSETS, 'audio', 'bgm_menu.wav'),
    synthTrack(
      84,
      2,
      32,
      [
        { wave: 'pulse25', gain: 0.12, pluck: true, notes: menuLead },
        { wave: 'triangle', gain: 0.22, notes: menuBass },
        { wave: 'triangle', gain: 0.08, pluck: true, notes: menuArp },
      ],
      sr
    ),
    sr
  );

  // 2. Evening Street Walk Theme — gentle steady evening walk groove
  const streetBass = [];
  const bassPattern = [45, 45, 48, 45, 41, 41, 45, 41, 48, 48, 52, 48, 43, 43, 47, 43];
  for (let i = 0; i < 32; i++) {
    streetBass.push({ step: i * 2, midi: bassPattern[i % bassPattern.length], len: 1.6 });
  }
  const streetLead = [
    { step: 0, midi: 64, len: 3 },
    { step: 4, midi: 67, len: 2 },
    { step: 6, midi: 69, len: 2 },
    { step: 10, midi: 67, len: 2 },
    { step: 12, midi: 64, len: 4 },
    { step: 16, midi: 65, len: 3 },
    { step: 20, midi: 69, len: 2 },
    { step: 22, midi: 72, len: 2 },
    { step: 26, midi: 71, len: 2 },
    { step: 28, midi: 69, len: 4 },
    { step: 32, midi: 67, len: 4 },
    { step: 36, midi: 72, len: 2 },
    { step: 38, midi: 74, len: 2 },
    { step: 42, midi: 72, len: 2 },
    { step: 44, midi: 67, len: 4 },
    { step: 48, midi: 71, len: 4 },
    { step: 54, midi: 69, len: 2 },
    { step: 56, midi: 67, len: 4 },
    { step: 60, midi: 64, len: 4 },
  ];
  writeWav(
    path.join(ASSETS, 'audio', 'bgm_street.wav'),
    synthTrack(
      104,
      2,
      64,
      [
        { wave: 'pulse25', gain: 0.11, pluck: true, notes: streetLead },
        { wave: 'triangle', gain: 0.2, notes: streetBass },
      ],
      sr
    ),
    sr
  );

  // 3. Anti-Cafe & Group Room Theme — cozy lively indoor vibe
  const cafeLead = [
    { step: 0, midi: 72, len: 2 },
    { step: 2, midi: 74, len: 2 },
    { step: 4, midi: 76, len: 3 },
    { step: 8, midi: 74, len: 2 },
    { step: 10, midi: 72, len: 2 },
    { step: 12, midi: 69, len: 4 },
    { step: 16, midi: 67, len: 2 },
    { step: 18, midi: 69, len: 2 },
    { step: 20, midi: 72, len: 3 },
    { step: 24, midi: 71, len: 2 },
    { step: 26, midi: 69, len: 2 },
    { step: 28, midi: 67, len: 4 },
  ];
  const cafeChords = [
    { step: 0, midi: 60, len: 6 },
    { step: 8, midi: 57, len: 6 },
    { step: 16, midi: 53, len: 6 },
    { step: 24, midi: 55, len: 6 },
  ];
  const cafeBass = [
    { step: 0, midi: 48, len: 2 },
    { step: 4, midi: 52, len: 2 },
    { step: 8, midi: 45, len: 2 },
    { step: 12, midi: 48, len: 2 },
    { step: 16, midi: 41, len: 2 },
    { step: 20, midi: 45, len: 2 },
    { step: 24, midi: 43, len: 2 },
    { step: 28, midi: 47, len: 2 },
  ];
  writeWav(
    path.join(ASSETS, 'audio', 'bgm_anticafe.wav'),
    synthTrack(
      112,
      2,
      32,
      [
        { wave: 'pulse25', gain: 0.1, pluck: true, notes: cafeLead },
        { wave: 'sine', gain: 0.1, notes: cafeChords },
        { wave: 'triangle', gain: 0.19, notes: cafeBass },
      ],
      sr
    ),
    sr
  );

  // 4. Scene 06 — THE FIRST SIGHT Theme (warm delicate crystalline music-box shift)
  const sightLead = [
    { step: 0, midi: 76, len: 4 },
    { step: 4, midi: 79, len: 4 },
    { step: 8, midi: 81, len: 6 },
    { step: 14, midi: 79, len: 2 },
    { step: 16, midi: 76, len: 4 },
    { step: 20, midi: 74, len: 4 },
    { step: 24, midi: 72, len: 8 },
  ];
  const sightPad = [
    { step: 0, midi: 60, len: 8 },
    { step: 8, midi: 65, len: 8 },
    { step: 16, midi: 64, len: 8 },
    { step: 24, midi: 60, len: 8 },
  ];
  const sightLow = [
    { step: 0, midi: 48, len: 8 },
    { step: 8, midi: 41, len: 8 },
    { step: 16, midi: 45, len: 8 },
    { step: 24, midi: 43, len: 8 },
  ];
  writeWav(
    path.join(ASSETS, 'audio', 'bgm_first_sight.wav'),
    synthTrack(
      74,
      2,
      32,
      [
        { wave: 'sine', gain: 0.22, pluck: true, notes: sightLead },
        { wave: 'triangle', gain: 0.11, notes: sightPad },
        { wave: 'triangle', gain: 0.16, notes: sightLow },
      ],
      sr
    ),
    sr
  );

  // SFX: Footstep
  {
    const len = Math.floor(sr * 0.055);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const env = Math.exp((-i / len) * 6);
      s[i] = (Math.sin((i / sr) * 2 * Math.PI * 150) * 0.5 + (Math.random() * 2 - 1) * 0.25) * env * 0.22;
    }
    writeWav(path.join(ASSETS, 'audio', 'sfx_step.wav'), s, sr);
  }

  // SFX: Wooden stair step
  {
    const len = Math.floor(sr * 0.075);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const env = Math.exp((-i / len) * 5.2);
      const f = 195 - (i / len) * 55;
      s[i] = (oscSample('triangle', (i / sr) * f) * 0.65 + (Math.random() * 2 - 1) * 0.2) * env * 0.28;
    }
    writeWav(path.join(ASSETS, 'audio', 'sfx_stair.wav'), s, sr);
  }

  // SFX: Door open
  {
    const len = Math.floor(sr * 0.18);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const click = t < 0.18 ? Math.sin(t * 900) * 0.35 : 0;
      const creak = Math.sin(2 * Math.PI * (220 + t * 90) * (i / sr)) * Math.exp(-t * 3.5) * 0.22;
      s[i] = click + creak;
    }
    writeWav(path.join(ASSETS, 'audio', 'sfx_door.wav'), s, sr);
  }

  // SFX: Dialogue text blip
  {
    const len = Math.floor(sr * 0.032);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const env = 1 - i / len;
      s[i] = oscSample('pulse25', (i / sr) * 520) * env * 0.14;
    }
    writeWav(path.join(ASSETS, 'audio', 'sfx_blip.wav'), s, sr);
  }

  // SFX: UI select
  {
    const len = Math.floor(sr * 0.12);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const f = i < len / 2 ? 587 : 880;
      const env = Math.exp((-i / len) * 3.2);
      s[i] = oscSample('pulse25', (i / sr) * f) * env * 0.18;
    }
    writeWav(path.join(ASSETS, 'audio', 'sfx_select.wav'), s, sr);
  }

  // SFX: First Sight subtle warm chime
  {
    const len = Math.floor(sr * 0.48);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.exp(-t * 4.5);
      const n1 = Math.sin(2 * Math.PI * 659.25 * t) * 0.18;
      const n2 = t > 0.12 ? Math.sin(2 * Math.PI * 987.77 * t) * 0.18 * Math.exp(-(t - 0.12) * 4) : 0;
      s[i] = n1 * env + n2;
    }
    writeWav(path.join(ASSETS, 'audio', 'sfx_notice.wav'), s, sr);
  }

  // SFX: Retro Telegram message send (crisp rising pop)
  {
    const len = Math.floor(sr * 0.085);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const f = 480 + t * 340;
      const env = Math.exp(-t * 4.5);
      s[i] = Math.sin(2 * Math.PI * f * (i / sr)) * env * 0.24;
    }
    writeWav(path.join(ASSETS, 'audio', 'sfx_msg_send.wav'), s, sr);
  }

  // SFX: Retro Telegram message receive (gentle 2-tone chime)
  {
    const len = Math.floor(sr * 0.16);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const f = i < len * 0.45 ? 740 : 988;
      const env = Math.exp(-t * 14);
      s[i] = Math.sin(2 * Math.PI * f * t) * env * 0.22;
    }
    writeWav(path.join(ASSETS, 'audio', 'sfx_msg_recv.wav'), s, sr);
  }
}

// ============================================================================
// RUN ALL GENERATORS
// ============================================================================
function main() {
  // 1. Male Protagonist — Chapter 01 First Meeting (natural, understated casual gathering outfit)
  generateCharacterSheet('characters/protagonist/first_meeting.png', {
    heightOffset: 0, // Tall!
    skin: '#d9a480',
    skinShade: '#ba8463',
    hair: '#1b1d26',
    hairShade: '#11121a',
    hairHighlight: '#3b4054',
    hairStyle: 'fluffy_wavy',
    glasses: true,
    top: '#2d3954', // understated muted dark navy overshirt
    topShade: '#1f283d',
    innerShirt: '#d9d3c7',
    pants: '#252833',
    pantsShade: '#181a24',
    shoes: '#1e2029',
    shoeSole: '#c9c4ba',
  });

  // 1b. Male Protagonist — Outfit Variation (from photo reference: white collared shirt + crossbody bag)
  generateCharacterSheet('characters/protagonist/casual_summer.png', {
    heightOffset: 0,
    skin: '#d9a480',
    skinShade: '#ba8463',
    hair: '#1b1d26',
    hairShade: '#11121a',
    hairHighlight: '#3b4054',
    hairStyle: 'fluffy_wavy',
    glasses: true,
    top: '#ebe6dc',
    topShade: '#cfc8bc',
    crossbodyStrap: '#3b3c45',
    pants: '#303138',
    pantsShade: '#202129',
    shoes: '#24252e',
    shoeSole: '#ded9cf',
  });

  // 2. Female Protagonist — Chapter 01 First Meeting (ALL BLACK outfit + BLACK LIPSTICK + layered dark brown wolf-cut bob)
  generateCharacterSheet('characters/girlfriend/first_meeting.png', {
    heightOffset: 3, // Shorter petite silhouette compared to male protagonist
    skin: '#f0ccb6',
    skinShade: '#d4ab94',
    hair: '#2e1f1a',
    hairShade: '#1c120f',
    hairHighlight: '#543b32',
    hairStyle: 'wolfcut',
    eyeliner: true,
    blackLipstick: true,
    choker: true,
    top: '#16161d', // all-black aesthetic
    topShade: '#0c0c12',
    sleeve: '#13131a',
    skirt: '#121218',
    skirtShade: '#08080d',
    pants: '#1a1a22',
    pantsShade: '#0f0f15',
    shoes: '#0d0d12',
  });

  // 3. UNAY — Chapter 01 First Meeting (Cosplay-inspired outfit + prominent curved horns!)
  generateCharacterSheet('characters/unay/first_meeting.png', {
    heightOffset: 2,
    skin: '#f0ccba',
    skinShade: '#d4ad9b',
    hair: '#382457',
    hairShade: '#24163b',
    hairHighlight: '#674699',
    hairStyle: 'cosplay_long',
    horns: true,
    top: '#472054',
    topShade: '#2e1338',
    sleeve: '#351840',
    cosplayTrim: '#d9485b',
    capelet: '#2c1538',
    skirt: '#2c1538',
    skirtShade: '#1a0b21',
    skirtTrim: '#f0c869',
    pants: '#1e1929',
    pantsShade: '#130f1c',
    shoes: '#241429',
  });

  // 4. Background Group Chat Members (6 distinct casual silhouettes)
  const npcSpecs = [
    {
      file: 'member_1.png',
      heightOffset: 1,
      skin: '#e0b494',
      skinShade: '#c29374',
      hair: '#3d2a20',
      hairShade: '#261912',
      hairStyle: 'short',
      top: '#526b5c',
      topShade: '#3b4f43',
      pants: '#2e3240',
      pantsShade: '#1f222e',
      shoes: '#242024',
    },
    {
      file: 'member_2.png',
      heightOffset: 2,
      skin: '#f0cfb9',
      skinShade: '#d1ae97',
      hair: '#6e4930',
      hairShade: '#4a2f1d',
      hairStyle: 'ponytail',
      top: '#8c4b52',
      topShade: '#69343a',
      pants: '#2a2d3d',
      pantsShade: '#1c1e2b',
      shoes: '#362d2b',
    },
    {
      file: 'member_3.png',
      heightOffset: 0,
      skin: '#cfa07e',
      skinShade: '#b08161',
      hair: '#1f1e26',
      hairShade: '#121117',
      hairStyle: 'short',
      top: '#4a5678',
      topShade: '#353e59',
      pants: '#36333d',
      pantsShade: '#24222b',
      shoes: '#20222b',
    },
    {
      file: 'member_4.png',
      heightOffset: 3,
      skin: '#f2d3be',
      skinShade: '#d4b39d',
      hair: '#241d26',
      hairShade: '#151017',
      hairStyle: 'ponytail',
      top: '#9c7d48',
      topShade: '#785e33',
      pants: '#2b2b36',
      pantsShade: '#1c1c26',
      shoes: '#262124',
    },
    {
      file: 'member_5.png',
      heightOffset: 1,
      skin: '#d9aa89',
      skinShade: '#ba8c6d',
      hair: '#4a3728',
      hairShade: '#2e2118',
      hairStyle: 'short',
      top: '#5e4c6e',
      topShade: '#43354f',
      pants: '#292e3b',
      pantsShade: '#1b1f29',
      shoes: '#222126',
    },
    {
      file: 'member_6.png',
      heightOffset: 2,
      skin: '#e8bfa4',
      skinShade: '#c99f85',
      hair: '#211c1a',
      hairShade: '#120f0e',
      hairStyle: 'short',
      top: '#3b646e',
      topShade: '#27474f',
      pants: '#2e2b36',
      pantsShade: '#1d1b24',
      shoes: '#1f1f26',
    },
  ];
  for (const spec of npcSpecs) {
    generateCharacterSheet(`characters/npc/${spec.file}`, spec);
  }

  // 5. Portraits
  generatePortrait('characters/protagonist/portrait_first_meeting.png', 'protagonist');
  generatePortrait('characters/girlfriend/portrait_first_meeting.png', 'girlfriend');
  generatePortrait('characters/unay/portrait_first_meeting.png', 'unay');

  // 6. Tileset & Special Story Assets
  generateTileset();
  generateProtagonistInBed();
  generateYapiSticker();

  // 7. Audio
  generateAudio();

  console.log('Generated all TWO FLOORS UP Phase 01 pixel-art sprites, tilesets, portraits, and 8-bit audio assets.');
}

main();
