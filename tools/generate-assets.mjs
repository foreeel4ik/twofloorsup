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
      if (spec.collarColor) {
        canvas.hline(ox + 9, torsoY + 1, 6, spec.collarColor);
        canvas.px(ox + 11, torsoY + 2, spec.collarColor);
        canvas.px(ox + 12, torsoY + 2, spec.collarColor);
      }
      if (spec.chestEmblem) {
        canvas.px(ox + 10, torsoY + 3, spec.chestEmblem);
        canvas.px(ox + 11, torsoY + 4, spec.chestEmblem);
        canvas.px(ox + 12, torsoY + 3, spec.chestEmblem);
        canvas.px(ox + 13, torsoY + 4, spec.chestEmblem);
        canvas.px(ox + 11, torsoY + 5, spec.chestEmblem);
        canvas.px(ox + 12, torsoY + 5, spec.chestEmblem);
      }
      if (spec.shoulderPatch) {
        canvas.rect(ox + 8, torsoY + 1, 2, 2, spec.shoulderPatch);
        canvas.rect(ox + 14, torsoY + 1, 2, 2, spec.shoulderPatch);
      }
      if (spec.choker) {
        canvas.hline(ox + 9, torsoY, 6, '#0b0b10');
        canvas.px(ox + 10, torsoY, '#d8dde8');
        canvas.px(ox + 12, torsoY, '#d8dde8');
        canvas.px(ox + 14, torsoY, '#d8dde8');
      }
      if (spec.pearlNecklace) {
        // White pearl choker necklace (Nima's signature detail!)
        canvas.px(ox + 9, torsoY + 1, '#f4f0eb');
        canvas.px(ox + 11, torsoY + 1, '#ffffff');
        canvas.px(ox + 12, torsoY + 1, '#ffffff');
        canvas.px(ox + 14, torsoY + 1, '#f4f0eb');
      }
      if (spec.neckHeadphones) {
        // White over-ear headphones resting around neck!
        canvas.rect(ox + 8, torsoY, 2, 3, '#eff2f8');
        canvas.rect(ox + 14, torsoY, 2, 3, '#eff2f8');
        canvas.px(ox + 8, torsoY + 2, '#bcc4d4');
        canvas.px(ox + 15, torsoY + 2, '#bcc4d4');
        canvas.hline(ox + 10, torsoY + 1, 4, '#d8dee8');
      }
      if (spec.cosplayTrim) {
        canvas.hline(ox + 8, torsoY + 1, 8, spec.cosplayTrim);
        canvas.px(ox + 11, torsoY + 2, '#f0c869');
        canvas.px(ox + 12, torsoY + 2, '#f0c869');
        canvas.hline(ox + 8, torsoY + torsoH - 2, 8, spec.cosplayTrim);
      }
      if (spec.puppetOutfit) {
        // FNAF Puppet signature 3 white buttons down the center + crisp white collar trim!
        canvas.px(ox + 11, torsoY + 2, '#f4f4f8');
        canvas.px(ox + 12, torsoY + 2, '#f4f4f8');
        canvas.px(ox + 11, torsoY + 4, '#f4f4f8');
        canvas.px(ox + 12, torsoY + 4, '#f4f4f8');
        canvas.px(ox + 11, torsoY + 6, '#f4f4f8');
        canvas.px(ox + 12, torsoY + 6, '#f4f4f8');
      }
      if (spec.chicaBib) {
        canvas.rect(ox + 9, torsoY + 1, 6, 4, '#f7f5f0');
        canvas.hline(ox + 10, torsoY + 2, 4, '#e6b830');
        canvas.hline(ox + 10, torsoY + 3, 4, '#d94862');
      }
      if (spec.guardBadge) {
        canvas.rect(ox + 13, torsoY + 2, 2, 2, '#f5d142');
      }
      if (spec.crossbodyStrap) {
        for (let i = 0; i < 6; i++) {
          canvas.px(ox + 9 + i, torsoY + 1 + i, spec.crossbodyStrap);
        }
      }
    } else if (dir === 'up') {
      if (spec.shoulderPatch) {
        canvas.rect(ox + 8, torsoY + 1, 2, 2, spec.shoulderPatch);
        canvas.rect(ox + 14, torsoY + 1, 2, 2, spec.shoulderPatch);
      }
      if (spec.neckHeadphones) {
        canvas.hline(ox + 9, torsoY, 6, '#eff2f8');
      }
      if (spec.capelet) {
        canvas.rect(ox + 8, torsoY + 1, 8, 5, spec.capelet);
        canvas.hline(ox + 8, torsoY + 5, 8, spec.cosplayTrim || spec.topShade);
      }
    }

    // Arms with swing
    const lArmY = torsoY + 1 + (stride === 1 ? -1 : stride === -1 ? 1 : 0);
    const rArmY = torsoY + 1 + (stride === -1 ? -1 : stride === 1 ? 1 : 0);
    canvas.rect(ox + 5, lArmY, 2, 6, spec.sleeve || spec.topShade);
    canvas.rect(ox + 5, lArmY + 5, 2, 2, spec.skin);
    canvas.rect(ox + 17, rArmY, 2, 6, spec.sleeve || spec.topShade);
    canvas.rect(ox + 17, rArmY + 5, 2, 2, spec.skin);
    if (spec.puppetOutfit) {
      // Iconic Puppet white horizontal stripes on sleeves & legs!
      canvas.hline(ox + 5, lArmY + 1, 2, '#f4f4f8');
      canvas.hline(ox + 5, lArmY + 3, 2, '#f4f4f8');
      canvas.hline(ox + 17, rArmY + 1, 2, '#f4f4f8');
      canvas.hline(ox + 17, rArmY + 3, 2, '#f4f4f8');
      canvas.hline(ox + 8, legTop + 1, 3, '#f4f4f8');
      canvas.hline(ox + 13, legTop + 1, 3, '#f4f4f8');
      canvas.hline(ox + 8, legTop + 3, 3, '#f4f4f8');
      canvas.hline(ox + 13, legTop + 3, 3, '#f4f4f8');
    }

    // Cute plush panda held in front of chest (Miniso moment!)
    if (spec.holdingPanda && dir === 'down') {
      // Panda head + ears + body
      canvas.rect(ox + 9, torsoY + 1, 6, 7, '#f7f7f5');
      canvas.outlineRect(ox + 9, torsoY + 1, 6, 7, '#181920');
      canvas.px(ox + 9, torsoY, '#181920'); // left ear
      canvas.px(ox + 14, torsoY, '#181920'); // right ear
      canvas.px(ox + 10, torsoY + 2, '#181920'); // left eye patch
      canvas.px(ox + 13, torsoY + 2, '#181920'); // right eye patch
      canvas.hline(ox + 10, torsoY + 5, 4, '#181920'); // panda chest band
      // Hugging hands
      canvas.rect(ox + 7, torsoY + 4, 2, 2, spec.skin);
      canvas.rect(ox + 15, torsoY + 4, 2, 2, spec.skin);
    }
  } else {
    // Side torso
    canvas.rect(ox + 8, torsoY, 8, torsoH, ink);
    canvas.rect(ox + 9, torsoY + 1, 6, torsoH - 2, spec.top);
    if (spec.shoulderPatch) {
      canvas.rect(ox + 9, torsoY + 1, 6, 2, spec.shoulderPatch);
    }
    if (spec.neckHeadphones) {
      canvas.rect(ox + 10, torsoY, 4, 2, '#eff2f8');
    }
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

    if (spec.holdingPanda) {
      const px = dir === 'right' ? ox + 14 : ox + 5;
      canvas.rect(px, torsoY + 1, 5, 6, '#f7f7f5');
      canvas.outlineRect(px, torsoY + 1, 5, 6, '#181920');
      canvas.px(px + 1, torsoY, '#181920');
      canvas.px(px + (dir === 'right' ? 3 : 1), torsoY + 2, '#181920');
      canvas.hline(px + 1, torsoY + 4, 3, '#181920');
    }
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
      const frameColor = spec.glassesStyle === 'wire' ? '#7b8294' : '#141620';
      const templeColor =
        spec.glassesStyle === 'wire'
          ? '#9ba3b5'
          : spec.glassesStyle === 'black_thin'
            ? '#242630'
            : '#3a72c8';
      // Crisp rectangular glasses showing warm skin & dark eyes clearly!
      canvas.hline(ox + 8, headY + 5, 8, frameColor);
      canvas.hline(ox + 8, headY + 8, 3, frameColor);
      canvas.hline(ox + 13, headY + 8, 3, frameColor);
      canvas.vline(ox + 8, headY + 5, 4, frameColor);
      canvas.vline(ox + 15, headY + 5, 4, frameColor);
      canvas.px(ox + 11, headY + 6, frameColor);
      canvas.px(ox + 12, headY + 6, frameColor);
      // Temple accents on outside
      canvas.px(ox + 7, headY + 6, templeColor);
      canvas.px(ox + 16, headY + 6, templeColor);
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
    } else if (spec.rosyLips) {
      canvas.hline(ox + 11, headY + 9, 2, '#cf7686');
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
      const frameColor = spec.glassesStyle === 'wire' ? '#7b8294' : '#141620';
      const templeColor =
        spec.glassesStyle === 'wire'
          ? '#9ba3b5'
          : spec.glassesStyle === 'black_thin'
            ? '#242630'
            : '#3a72c8';
      const gx = dir === 'right' ? ox + 12 : ox + 8;
      canvas.outlineRect(gx, headY + 5, 4, 4, frameColor);
      canvas.rect(gx + 1, headY + 6, 2, 2, spec.skin);
      canvas.px(dir === 'right' ? gx + 2 : gx + 1, headY + 6, '#14121c');
      canvas.px(dir === 'right' ? gx + 1 : gx + 2, headY + 6, '#d8ebff');
      const armStart = dir === 'right' ? ox + 9 : ox + 12;
      canvas.hline(armStart, headY + 6, 3, frameColor);
      canvas.px(dir === 'right' ? ox + 10 : ox + 13, headY + 6, templeColor);
    }
    if (spec.blackLipstick) {
      canvas.px(dir === 'right' ? ox + 14 : ox + 9, headY + 9, '#100c14');
    } else if (spec.rosyLips) {
      canvas.px(dir === 'right' ? ox + 14 : ox + 9, headY + 9, '#cf7686');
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
  } else if (spec.hairStyle === 'curly_fluffy') {
    // Boni's bouncy curly light-brown hair
    canvas.rect(ox + 6, headY - 1, 12, 5, spec.hair);
    canvas.rect(ox + 7, headY - 2, 10, 2, spec.hair);
    canvas.px(ox + 6, headY - 1, spec.hairHighlight);
    canvas.px(ox + 9, headY - 2, spec.hairHighlight);
    canvas.px(ox + 13, headY - 2, spec.hairHighlight);
    canvas.px(ox + 17, headY - 1, spec.hairHighlight);
    canvas.px(ox + 8, headY + 1, spec.hairShade);
    canvas.px(ox + 12, headY + 1, spec.hairHighlight);
    canvas.px(ox + 15, headY + 1, spec.hairShade);
    if (dir === 'up') {
      canvas.rect(ox + 6, headY + 2, 12, 7, spec.hair);
      canvas.rect(ox + 7, headY + 4, 10, 4, spec.hairShade);
    } else if (dir === 'down') {
      canvas.hline(ox + 7, headY + 4, 10, spec.hair);
      canvas.px(ox + 9, headY + 4, spec.hairHighlight);
      canvas.px(ox + 14, headY + 4, spec.hairShade);
      canvas.vline(ox + 6, headY + 2, 5, spec.hairShade);
      canvas.vline(ox + 17, headY + 2, 5, spec.hairShade);
    } else {
      const backX = dir === 'right' ? ox + 6 : ox + 13;
      canvas.rect(backX, headY + 1, 5, 7, spec.hairShade);
      canvas.hline(ox + 7, headY + 4, 10, spec.hair);
    }
  } else if (spec.hairStyle === 'straight_fringe') {
    // Validol's straight light-brown / ash-blond hair with clean side-parted fringe
    canvas.rect(ox + 6, headY, 12, 5, spec.hair);
    canvas.rect(ox + 7, headY - 1, 10, 2, spec.hair);
    canvas.hline(ox + 9, headY, 6, spec.hairHighlight);
    if (dir === 'up') {
      canvas.rect(ox + 6, headY + 2, 12, 8, spec.hair);
      canvas.rect(ox + 7, headY + 5, 10, 4, spec.hairShade);
    } else if (dir === 'down') {
      canvas.hline(ox + 7, headY + 4, 10, spec.hair);
      canvas.px(ox + 8, headY + 5, spec.hair);
      canvas.px(ox + 15, headY + 5, spec.hair);
      canvas.vline(ox + 6, headY + 2, 6, spec.hairShade);
      canvas.vline(ox + 17, headY + 2, 6, spec.hairShade);
    } else {
      const backX = dir === 'right' ? ox + 6 : ox + 13;
      canvas.rect(backX, headY + 2, 5, 7, spec.hairShade);
      canvas.hline(ox + 7, headY + 4, 10, spec.hair);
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
      if (spec.hairClips) {
        canvas.hline(ox + 7, headY + 3, 2, spec.hairClips);
        canvas.hline(ox + 15, headY + 3, 2, spec.hairClips);
      }
    } else {
      const backX = dir === 'right' ? ox + 5 : ox + 12;
      canvas.rect(backX, headY + 2, 7, 9, spec.hair);
      const bangX = dir === 'right' ? ox + 14 : ox + 8;
      canvas.rect(bangX, headY + 3, 2, 4, spec.hair);
      canvas.px(ox + 10, headY + 1, spec.hairHighlight);
      if (spec.hairClips) {
        canvas.hline(dir === 'right' ? ox + 13 : ox + 9, headY + 3, 2, spec.hairClips);
      }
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

  // --- FNAF COSPLAY HEADGEAR (Chapter 03 — 7 December Park Bulvar!) ---
  if (spec.bonnieEars) {
    // Tall purple Bonnie bunny ears (clamped cleanly inside 24x32 frame!)
    const earTop = Math.max(oy, headY - 4);
    const earH = Math.max(3, headY + 1 - earTop);
    const eInk = '#1a1026';
    const eMain = '#7a46ba';
    const eInner = '#b584eb';
    if (dir === 'down' || dir === 'up') {
      // Left bunny ear
      canvas.rect(ox + 6, earTop, 4, earH, eInk);
      canvas.rect(ox + 7, earTop + 1, 2, Math.max(1, earH - 1), eMain);
      canvas.px(ox + 8, earTop + 1, eInner);
      // Right bunny ear (slightly tilted cute tip!)
      canvas.rect(ox + 14, earTop, 4, earH, eInk);
      canvas.rect(ox + 15, earTop + 1, 2, Math.max(1, earH - 1), eMain);
      canvas.px(ox + 15, earTop + 1, eInner);
    } else {
      const ex = dir === 'right' ? ox + 10 : ox + 9;
      canvas.rect(ex, earTop, 5, earH, eInk);
      canvas.rect(ex + 1, earTop + 1, 3, Math.max(1, earH - 1), eMain);
      canvas.px(ex + 2, earTop + 1, eInner);
    }
  }

  if (spec.freddyEars) {
    // Round brown Freddy bear ears + tiny black Freddy top hat in center!
    const earTop = Math.max(oy, headY - 3);
    const fInk = '#1a110b';
    const fMain = '#8c5a32';
    const fInner = '#c48f60';
    if (dir === 'down' || dir === 'up') {
      canvas.rect(ox + 5, earTop + 1, 4, 3, fInk);
      canvas.rect(ox + 6, earTop + 1, 2, 2, fMain);
      canvas.px(ox + 7, earTop + 2, fInner);
      canvas.rect(ox + 15, earTop + 1, 4, 3, fInk);
      canvas.rect(ox + 16, earTop + 1, 2, 2, fMain);
      canvas.px(ox + 16, earTop + 2, fInner);
      // Tiny black Freddy top hat between ears
      canvas.hline(ox + 9, earTop + 2, 6, '#101016');
      canvas.rect(ox + 10, earTop, 4, 2, '#181822');
    } else {
      canvas.rect(ox + 10, earTop + 1, 4, 3, fInk);
      canvas.rect(ox + 11, earTop + 1, 2, 2, fMain);
      canvas.hline(ox + 9, earTop + 2, 6, '#101016');
      canvas.rect(ox + 10, earTop, 4, 2, '#181822');
    }
  }

  if (spec.foxyEars) {
    const earTop = Math.max(oy, headY - 3);
    const rInk = '#210c10';
    const rMain = '#b8353c';
    const rInner = '#f2b8a0';
    if (dir === 'down' || dir === 'up') {
      canvas.rect(ox + 5, earTop, 4, 4, rInk);
      canvas.rect(ox + 6, earTop + 1, 2, 2, rMain);
      canvas.px(ox + 7, earTop + 2, rInner);
      canvas.rect(ox + 15, earTop, 4, 4, rInk);
      canvas.rect(ox + 16, earTop + 1, 2, 2, rMain);
      canvas.px(ox + 16, earTop + 2, rInner);
    } else {
      canvas.rect(ox + 10, earTop, 4, 4, rInk);
      canvas.rect(ox + 11, earTop + 1, 2, 2, rMain);
    }
  }

  if (spec.guardCap) {
    const capTop = Math.max(oy, headY - 2);
    canvas.rect(ox + 6, capTop, 12, 3, '#2b3366');
    canvas.hline(ox + 7, capTop + 2, 10, '#1a2042');
    canvas.px(ox + 11, capTop + 1, '#f5d142'); // gold security cap emblem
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
  } else if (type === 'protagonist_mall') {
    // Chapter 02 Protagonist: black oversized hoodie w/ red chest emblem, fluffy dark wavy hair, black glasses w/ blue temple
    c.rect(7, 35, 34, 11, '#14161e');
    c.rect(9, 36, 30, 10, '#1c1f29');
    // Hood collar & dark-red gothic emblem
    c.hline(14, 36, 20, '#0e1017');
    c.rect(20, 40, 8, 4, '#8f2430');
    c.px(22, 41, '#1c1f29');
    c.px(25, 42, '#1c1f29');
    // Neck & head
    c.rect(20, 31, 8, 6, '#c28d6b');
    c.ellipse(24, 22, 10, 11, '#d9a480');
    c.rect(14, 15, 20, 13, '#d9a480');
    c.hline(19, 32, 10, '#bd8765');
    c.rect(13, 21, 2, 4, '#c7906e');
    c.rect(33, 21, 2, 4, '#c7906e');
    // Fluffy wavy dark hair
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
    // Eyes & signature rectangular glasses w/ blue temple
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
  } else if (type === 'girlfriend_mall') {
    // Chapter 02 Ayla: dusty-pink collared jacket over light-pink star top, wolf-cut dark brown bob w/ cute pink clips, natural rosy smile
    c.ellipse(24, 25, 16, 13, '#1f1512');
    c.rect(8, 22, 32, 16, '#2b1d18');
    c.rect(6, 31, 4, 5, '#2b1d18');
    c.rect(38, 31, 4, 5, '#2b1d18');
    // Dusty-pink jacket + light-pink inner shirt
    c.rect(9, 36, 30, 10, '#cf7e96');
    c.rect(11, 37, 26, 9, '#b86880');
    c.rect(19, 36, 10, 10, '#f5cbd9');
    c.px(22, 40, '#e28aa6');
    c.px(25, 42, '#e28aa6');
    // Jacket collar flaps
    c.rect(15, 35, 5, 4, '#d98ca3');
    c.rect(28, 35, 5, 4, '#d98ca3');
    // Neck & face
    c.rect(20, 31, 8, 6, '#e2bca4');
    c.ellipse(24, 22, 9, 10, '#f0ccb6');
    c.hline(19, 31, 10, '#d8b099');
    // Top hair & curtain bangs
    c.ellipse(24, 14, 13, 7, '#2f201b');
    c.rect(12, 13, 6, 12, '#2f201b');
    c.rect(30, 13, 6, 12, '#2f201b');
    c.rect(16, 10, 5, 2, '#4f372e');
    c.rect(27, 10, 5, 2, '#4f372e');
    c.vline(19, 15, 5, '#2f201b');
    c.vline(28, 15, 5, '#2f201b');
    // Cute pink hair clips!
    c.rect(12, 15, 4, 2, '#ff9ec2');
    c.rect(32, 15, 4, 2, '#ff9ec2');
    c.px(13, 15, '#ffd4e6');
    c.px(33, 15, '#ffd4e6');
    // Expressive dark eyes & soft liner
    c.hline(16, 20, 6, '#1c1520');
    c.hline(26, 20, 6, '#1c1520');
    c.rect(17, 21, 4, 3, '#17121b');
    c.rect(27, 21, 4, 3, '#17121b');
    c.px(18, 21, '#f4f0ff');
    c.px(28, 21, '#f4f0ff');
    // Subtle cheek blush + warm natural rosy smile
    c.rect(15, 25, 2, 1, '#e8a8a8');
    c.rect(31, 25, 2, 1, '#e8a8a8');
    c.px(24, 25, '#cf9f88');
    c.hline(21, 28, 6, '#c96f7f');
    c.px(20, 27, '#c96f7f');
    c.px(27, 27, '#c96f7f');
  } else if (type === 'boni') {
    // Boni: curly fluffy light-brown hair, thin wire glasses, cream half-zip w/ navy collar
    c.rect(8, 35, 32, 11, '#dfd7c8');
    c.rect(10, 36, 28, 10, '#e8e1d3');
    // Dark navy collar + half-zip line
    c.rect(16, 34, 16, 4, '#24304a');
    c.vline(24, 37, 6, '#5c667a');
    c.hline(17, 42, 14, '#364566');
    // Neck & face
    c.rect(20, 31, 8, 5, '#d6a584');
    c.ellipse(24, 22, 10, 10, '#e8ba9b');
    c.rect(14, 15, 20, 12, '#e8ba9b');
    // Curly bouncy light-brown hair
    c.ellipse(24, 12, 13, 8, '#6e5038');
    c.ellipse(15, 13, 5, 5, '#593e2a');
    c.ellipse(33, 13, 5, 5, '#593e2a');
    c.rect(16, 7, 5, 3, '#8c694d');
    c.rect(25, 6, 6, 3, '#8c694d');
    c.rect(14, 15, 4, 4, '#593e2a');
    c.rect(30, 15, 4, 4, '#593e2a');
    // Eyes & thin wire glasses
    c.rect(17, 22, 3, 2, '#1f1816');
    c.rect(28, 22, 3, 2, '#1f1816');
    c.px(18, 22, '#ffffff');
    c.px(29, 22, '#ffffff');
    c.outlineRect(15, 20, 8, 6, '#7a8296');
    c.outlineRect(25, 20, 8, 6, '#7a8296');
    c.hline(23, 22, 2, '#7a8296');
    // Friendly grin
    c.px(24, 25, '#c48d6c');
    c.hline(21, 29, 6, '#9c604e');
    c.px(20, 28, '#9c604e');
    c.px(27, 28, '#9c604e');
  } else if (type === 'validol') {
    // Validol: straight light-brown hair, thin wire glasses, white headphones around neck, dark olive/charcoal jacket w/ tan shoulders
    c.rect(8, 35, 32, 11, '#262b28');
    c.rect(10, 36, 28, 10, '#313632');
    c.rect(9, 36, 6, 4, '#7d6b52');
    c.rect(33, 36, 6, 4, '#7d6b52');
    c.rect(19, 36, 10, 10, '#7c828c');
    // Signature white over-ear headphones resting around neck!
    c.rect(14, 33, 5, 7, '#eff2f8');
    c.rect(29, 33, 5, 7, '#eff2f8');
    c.rect(15, 34, 3, 5, '#cfd6e3');
    c.rect(30, 34, 3, 5, '#cfd6e3');
    c.hline(18, 35, 12, '#e2e6f0');
    // Neck & slim face
    c.rect(20, 31, 8, 5, '#deb496');
    c.ellipse(24, 22, 9, 10, '#f0cbb0');
    // Straight light-brown / ash-blond hair
    c.ellipse(24, 13, 12, 7, '#7d6348');
    c.rect(13, 12, 22, 6, '#7d6348');
    c.rect(13, 15, 3, 8, '#664f38');
    c.rect(32, 15, 3, 8, '#664f38');
    c.hline(17, 9, 14, '#9c7e5e');
    c.rect(16, 16, 6, 2, '#7d6348');
    c.rect(25, 16, 7, 2, '#7d6348');
    // Eyes & thin wire glasses
    c.rect(17, 22, 3, 2, '#241e1a');
    c.rect(28, 22, 3, 2, '#241e1a');
    c.px(18, 22, '#ffffff');
    c.px(29, 22, '#ffffff');
    c.outlineRect(15, 20, 8, 6, '#848c9e');
    c.outlineRect(25, 20, 8, 6, '#848c9e');
    c.hline(23, 22, 2, '#848c9e');
    // Calm chill smirk
    c.px(24, 25, '#c99b7d');
    c.hline(21, 29, 6, '#a36b58');
  } else if (type === 'nima') {
    // Nima: dark espresso hair w/ side-swept face-framing strands, sleek black glasses, black turtleneck + white pearl necklace, warm berry smile!
    // Back dark hair
    c.ellipse(24, 24, 15, 13, '#1a1210');
    c.rect(9, 20, 30, 18, '#241916');
    // Dark charcoal turtleneck + cozy grey plush scarf accent on left shoulder
    c.rect(8, 36, 32, 10, '#14161c');
    c.rect(10, 37, 28, 9, '#1c1f26');
    c.rect(8, 38, 9, 8, '#3f424a'); // cozy dark-grey fuzzy scarf/sleeve accent
    c.px(10, 40, '#595d69');
    c.px(13, 42, '#595d69');
    // Neck & white pearl choker necklace!
    c.rect(20, 31, 8, 6, '#e0b79e');
    c.hline(18, 35, 12, '#14161c');
    for (let px = 19; px <= 28; px += 2) {
      c.px(px, 36, '#ffffff');
      c.px(px + 1, 36, '#d9dce6');
    }
    // Face
    c.ellipse(24, 22, 9, 10, '#f2ccb5');
    c.hline(19, 31, 10, '#d9ae96');
    // Dark brown/black hair with signature side-swept fringe!
    c.ellipse(24, 13, 13, 7, '#241814');
    c.rect(11, 13, 6, 15, '#241814');
    c.rect(31, 13, 6, 15, '#241814');
    c.rect(16, 10, 5, 2, '#3d2a24');
    c.rect(27, 10, 5, 2, '#3d2a24');
    // Diagonal side-swept strand framing right brow
    c.rect(25, 14, 6, 5, '#241814');
    c.rect(28, 17, 4, 4, '#1c120f');
    // Expressive dark eyes + sleek black cat-eye glasses!
    c.rect(17, 22, 3, 2, '#17121b');
    c.rect(28, 22, 3, 2, '#17121b');
    c.px(18, 22, '#ffffff');
    c.px(29, 22, '#ffffff');
    c.outlineRect(15, 20, 8, 6, '#12131a');
    c.outlineRect(25, 20, 8, 6, '#12131a');
    c.hline(14, 20, 2, '#12131a'); // subtle cat-eye wing
    c.hline(32, 20, 2, '#12131a');
    c.hline(23, 21, 2, '#12131a');
    // Warm rosy-berry smile & subtle cheek tint
    c.px(15, 26, '#e69ea6');
    c.px(32, 26, '#e69ea6');
    c.px(24, 25, '#cf9d85');
    c.hline(21, 28, 6, '#bd485c');
    c.px(20, 27, '#bd485c');
    c.px(27, 27, '#bd485c');
  } else if (type === 'protagonist_bonnie') {
    // Chapter 03 Protagonist: Purple Bonnie hoodie + tall purple Bonnie bunny ears + fluffy dark hair + glasses w/ blue temples!
    // Bonnie bunny ears sticking up cleanly at top of portrait!
    c.rect(14, 2, 6, 10, '#1a1026');
    c.rect(15, 3, 4, 8, '#7a46ba');
    c.rect(16, 4, 2, 6, '#b584eb');
    c.rect(28, 2, 6, 10, '#1a1026');
    c.rect(29, 3, 4, 8, '#7a46ba');
    c.rect(30, 4, 2, 6, '#b584eb');
    // Purple hoodie shoulders & collar
    c.rect(7, 36, 34, 10, '#4e287d');
    c.rect(9, 37, 30, 9, '#6e3da8');
    c.hline(14, 37, 20, '#3a1c5e');
    // Little red Bonnie bowtie accent at hoodie collar!
    c.rect(21, 38, 6, 3, '#d9384a');
    c.px(24, 39, '#8f1d2a');
    // Neck & head
    c.rect(20, 32, 8, 5, '#c28d6b');
    c.ellipse(24, 23, 10, 10, '#d9a480');
    c.rect(14, 17, 20, 12, '#d9a480');
    c.rect(13, 22, 2, 4, '#c7906e');
    c.rect(33, 22, 2, 4, '#c7906e');
    // Fluffy wavy dark hair
    c.ellipse(24, 15, 13, 7, '#1a1c26');
    c.rect(12, 12, 24, 7, '#1a1c26');
    c.rect(16, 10, 4, 2, '#34394d');
    c.rect(25, 10, 5, 2, '#34394d');
    c.rect(15, 17, 4, 3, '#1a1c26');
    c.rect(20, 17, 5, 3, '#252938');
    c.rect(26, 17, 6, 3, '#1a1c26');
    // Eyes & black glasses w/ blue temple
    c.rect(17, 23, 4, 2, '#14121c');
    c.rect(27, 23, 4, 2, '#14121c');
    c.px(18, 23, '#ffffff');
    c.px(28, 23, '#ffffff');
    c.outlineRect(15, 21, 8, 6, '#0f1118');
    c.outlineRect(25, 21, 8, 6, '#0f1118');
    c.hline(23, 22, 2, '#0f1118');
    c.hline(13, 22, 2, '#3a72c8');
    c.hline(33, 22, 2, '#3a72c8');
    c.vline(24, 25, 3, '#b88261');
    c.hline(21, 30, 6, '#9c634e');
  } else if (type === 'girlfriend_puppet') {
    // Chapter 03 Ayla: FNAF Puppet cosplay (black w/ white sleeve stripes + 3 white buttons, subtle purple Puppet tear-makeup accents, wolf-cut dark hair!)
    c.ellipse(24, 25, 16, 13, '#1f1512');
    c.rect(8, 22, 32, 16, '#2b1d18');
    // Black Puppet suit + crisp white horizontal sleeve stripes + white buttons
    c.rect(8, 36, 32, 10, '#121218');
    c.rect(10, 37, 28, 9, '#191922');
    c.hline(9, 39, 6, '#f4f4f8');
    c.hline(9, 43, 6, '#f4f4f8');
    c.hline(33, 39, 6, '#f4f4f8');
    c.hline(33, 43, 6, '#f4f4f8');
    c.rect(23, 38, 2, 2, '#ffffff');
    c.rect(23, 42, 2, 2, '#ffffff');
    // Neck & face
    c.rect(20, 31, 8, 6, '#e2bca4');
    c.ellipse(24, 22, 9, 10, '#f2d0bc');
    // Dark espresso wolf-cut hair + curtain bangs
    c.ellipse(24, 14, 13, 7, '#2f201b');
    c.rect(12, 13, 6, 12, '#2f201b');
    c.rect(30, 13, 6, 12, '#2f201b');
    c.rect(16, 10, 5, 2, '#4f372e');
    c.rect(27, 10, 5, 2, '#4f372e');
    c.vline(19, 15, 5, '#2f201b');
    c.vline(28, 15, 5, '#2f201b');
    // Expressive dark eyes + cute Puppet cosplay makeup (red cheek circles + purple tear lines!)
    c.hline(16, 20, 6, '#141018');
    c.hline(26, 20, 6, '#141018');
    c.rect(17, 21, 4, 3, '#17121b');
    c.rect(27, 21, 4, 3, '#17121b');
    c.px(18, 21, '#f4f0ff');
    c.px(28, 21, '#f4f0ff');
    // Subtle purple Puppet tear streaks beneath eyes + red cosplay cheek dots!
    c.vline(19, 24, 3, '#884ec2');
    c.vline(28, 24, 3, '#884ec2');
    c.rect(15, 25, 2, 2, '#e04856');
    c.rect(31, 25, 2, 2, '#e04856');
    c.px(24, 25, '#cf9f88');
    c.hline(21, 28, 6, '#c73a4c');
    c.px(20, 27, '#c73a4c');
    c.px(27, 27, '#c73a4c');
  } else if (type === 'rafa_freddy') {
    // Chapter 03 Rafa: Brown Freddy hoodie + round Freddy bear ears + tiny black Freddy top hat + energetic grin!
    // Bear ears & mini top hat
    c.ellipse(13, 10, 4, 4, '#59361c');
    c.ellipse(13, 10, 2, 2, '#b88254');
    c.ellipse(35, 10, 4, 4, '#59361c');
    c.ellipse(35, 10, 2, 2, '#b88254');
    c.rect(19, 3, 10, 6, '#121218');
    c.hline(17, 8, 14, '#1c1c26');
    // Brown Freddy hoodie + black bowtie accent
    c.rect(7, 36, 34, 10, '#59361c');
    c.rect(9, 37, 30, 9, '#7a4f2e');
    c.rect(21, 38, 6, 3, '#121218');
    // Neck & head
    c.rect(20, 31, 8, 6, '#cf9d7a');
    c.ellipse(24, 22, 10, 10, '#e3b28e');
    c.rect(14, 16, 20, 12, '#e3b28e');
    // Energetic tousled dark-brown hair
    c.ellipse(24, 13, 12, 6, '#261b17');
    c.rect(13, 12, 22, 6, '#261b17');
    c.rect(16, 10, 4, 2, '#47332b');
    c.rect(27, 10, 4, 2, '#47332b');
    // Expressive bright eyes & wide hyped grin!
    c.rect(17, 21, 4, 3, '#171216');
    c.rect(27, 21, 4, 3, '#171216');
    c.px(18, 21, '#ffffff');
    c.px(28, 21, '#ffffff');
    c.px(24, 25, '#bd8968');
    c.rect(20, 28, 8, 2, '#8c443e');
    c.hline(21, 28, 6, '#ffffff'); // huge hyped grin!
  } else if (type === 'boni_freddy') {
    // Chapter 03 Boni in Freddy cosplay: curly light-brown hair + wire glasses + Freddy bear ears + mini top hat + brown Freddy hoodie!
    c.ellipse(13, 10, 4, 4, '#59361c');
    c.ellipse(13, 10, 2, 2, '#b88254');
    c.ellipse(35, 10, 4, 4, '#59361c');
    c.ellipse(35, 10, 2, 2, '#b88254');
    c.rect(19, 3, 10, 5, '#121218');
    c.hline(17, 7, 14, '#1c1c26');
    // Brown Freddy sweatshirt
    c.rect(8, 36, 32, 10, '#59361c');
    c.rect(10, 37, 28, 9, '#7a4f2e');
    c.rect(21, 38, 6, 3, '#14141c');
    // Neck & face
    c.rect(20, 31, 8, 5, '#d6a584');
    c.ellipse(24, 22, 10, 10, '#e8ba9b');
    c.rect(14, 15, 20, 12, '#e8ba9b');
    // Boni's signature curly light-brown hair
    c.ellipse(24, 13, 13, 7, '#6e5038');
    c.ellipse(15, 14, 5, 4, '#593e2a');
    c.ellipse(33, 14, 5, 4, '#593e2a');
    c.rect(17, 9, 4, 2, '#8c694d');
    c.rect(26, 9, 5, 2, '#8c694d');
    // Eyes & wire glasses
    c.rect(17, 22, 3, 2, '#1f1816');
    c.rect(28, 22, 3, 2, '#1f1816');
    c.px(18, 22, '#ffffff');
    c.px(29, 22, '#ffffff');
    c.outlineRect(15, 20, 8, 6, '#7a8296');
    c.outlineRect(25, 20, 8, 6, '#7a8296');
    c.hline(23, 22, 2, '#7a8296');
    c.px(24, 25, '#c48d6c');
    c.hline(21, 29, 6, '#9c604e');
    c.px(20, 28, '#9c604e');
    c.px(27, 28, '#9c604e');
  } else if (type === 'protagonist_winter') {
    // Chapter 04 Protagonist: dark charcoal winter jacket + cozy warm cream-grey scarf + fluffy dark hair + glasses w/ blue temple
    c.rect(7, 35, 34, 11, '#1b1f2b');
    c.rect(9, 36, 30, 10, '#252b3b');
    // Cozy ribbed scarf wrapped warmly around neck!
    c.rect(14, 32, 20, 7, '#cfc6b8');
    c.rect(16, 33, 16, 5, '#e3dbd0');
    c.hline(15, 35, 18, '#a69d90');
    c.rect(25, 38, 6, 8, '#d9d0c3'); // scarf tail
    // Neck & face
    c.rect(20, 30, 8, 4, '#c28d6b');
    c.ellipse(24, 22, 10, 10, '#d9a480');
    c.rect(14, 15, 20, 12, '#d9a480');
    c.rect(13, 21, 2, 4, '#c7906e');
    c.rect(33, 21, 2, 4, '#c7906e');
    // Fluffy wavy dark hair
    c.ellipse(24, 13, 13, 8, '#1a1c26');
    c.rect(12, 10, 24, 8, '#1a1c26');
    c.rect(15, 7, 4, 2, '#34394d');
    c.rect(22, 6, 5, 2, '#34394d');
    c.rect(29, 8, 4, 2, '#34394d');
    c.rect(15, 16, 4, 3, '#1a1c26');
    c.rect(20, 16, 5, 3, '#252938');
    c.rect(26, 16, 6, 3, '#1a1c26');
    // Eyes & signature rectangular glasses w/ blue temple
    c.rect(17, 22, 4, 2, '#14121c');
    c.rect(27, 22, 4, 2, '#14121c');
    c.px(18, 22, '#ffffff');
    c.px(28, 22, '#ffffff');
    c.outlineRect(15, 20, 8, 6, '#0f1118');
    c.outlineRect(25, 20, 8, 6, '#0f1118');
    c.hline(23, 21, 2, '#0f1118');
    c.hline(13, 21, 2, '#3a72c8');
    c.hline(33, 21, 2, '#3a72c8');
    // Slight winter cheek chill + warm gentle smile
    c.px(15, 26, '#e09e96');
    c.px(32, 26, '#e09e96');
    c.vline(24, 24, 3, '#b88261');
    c.hline(21, 29, 6, '#9c634e');
    c.px(20, 28, '#9c634e');
    c.px(27, 28, '#9c634e');
  } else if (type === 'girlfriend_winter') {
    // Chapter 04 Ayla: cozy dark winter coat + soft dusty-rose scarf + wolf-cut dark brown bob + winter rosy cheeks!
    c.ellipse(24, 25, 16, 13, '#1f1512');
    c.rect(8, 22, 32, 16, '#2b1d18');
    // Dark winter coat shoulders
    c.rect(8, 36, 32, 10, '#1c1824');
    c.rect(10, 37, 28, 9, '#2b2436');
    // Cozy warm dusty-rose/plum winter scarf wrapped around neck
    c.rect(14, 32, 20, 7, '#a85168');
    c.rect(16, 33, 16, 5, '#cf748c');
    c.hline(15, 35, 18, '#873d52');
    c.rect(17, 38, 6, 8, '#bf657d');
    // Face
    c.ellipse(24, 22, 9, 10, '#f0ccb6');
    // Wolf-cut dark brown hair & curtain bangs
    c.ellipse(24, 14, 13, 7, '#2f201b');
    c.rect(12, 13, 6, 12, '#2f201b');
    c.rect(30, 13, 6, 12, '#2f201b');
    c.rect(16, 10, 5, 2, '#4f372e');
    c.rect(27, 10, 5, 2, '#4f372e');
    c.vline(19, 15, 5, '#2f201b');
    c.vline(28, 15, 5, '#2f201b');
    // Expressive dark eyes + cozy rosy winter cheeks & smile
    c.hline(16, 20, 6, '#1c1520');
    c.hline(26, 20, 6, '#1c1520');
    c.rect(17, 21, 4, 3, '#17121b');
    c.rect(27, 21, 4, 3, '#17121b');
    c.px(18, 21, '#f4f0ff');
    c.px(28, 21, '#f4f0ff');
    c.rect(15, 25, 2, 2, '#eb9ca8');
    c.rect(31, 25, 2, 2, '#eb9ca8');
    c.px(24, 25, '#cf9f88');
    c.hline(21, 28, 6, '#c96b7c');
    c.px(20, 27, '#c96b7c');
    c.px(27, 27, '#c96b7c');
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

  // Row 7 (113..128): Chapter 02 — Mall Atrium, Escalator & White Stone Bench
  MALL_FLOOR: 113,
  MALL_FLOOR_ACCENT: 114,
  MALL_WALL_TOP: 115,
  MALL_WALL_MID: 116,
  MALL_WALL_BOT: 117,
  ESCALATOR_STEP: 118,
  ESCALATOR_RAIL_L: 119,
  ESCALATOR_RAIL_R: 120,
  STONE_BENCH_TL: 121,
  STONE_BENCH_TM: 122,
  STONE_BENCH_TR: 123,
  STONE_BENCH_BL: 124,
  STONE_BENCH_BM: 125,
  STONE_BENCH_BR: 126,
  MALL_PLANTER: 127,
  MALL_RAILING: 128,

  // Row 8 (129..144): Chapter 02 — Square Food Court & Miniso Store
  FC_FLOOR: 129,
  FC_TABLE: 130,
  FC_TABLE_FOOD: 131,
  FC_CHAIR: 132,
  FC_COUNTER_RED: 133,
  FC_COUNTER_TEAL: 134,
  FC_COUNTER_GOLD: 135,
  FC_COUNTER_BROWN: 136,
  FC_SIGN_BURGER: 137,
  FC_SIGN_NOODLE: 138,
  FC_SIGN_PIZZA: 139,
  FC_SIGN_COFFEE: 140,
  MINISO_FLOOR: 141,
  MINISO_WALL: 142,
  MINISO_SHELF_PLUSH: 143,
  MINISO_SHELF_PILLOW: 144,

  // Row 9 (145..160): Chapter 02 — Miniso Details & Baku Evening / Icherisheher
  MINISO_SIGN_L: 145,
  MINISO_SIGN_R: 146,
  MINISO_REGISTER: 147,
  MINISO_BASKET: 148,
  BAKU_PAVER: 149,
  BAKU_PAVER_ALT: 150,
  OLD_CITY_WALL_TOP: 151,
  OLD_CITY_WALL_MID: 152,
  OLD_CITY_WALL_BOT: 153,
  OLD_CITY_ARCH: 154,
  BOULEVARD_BENCH_L: 155,
  BOULEVARD_BENCH_R: 156,
  METRO_PLAZA_TILE: 157,
  METRO_SIGN_POST: 158,
  EVENING_BUSH: 159,
  FC_TRASH_BIN: 160,

  // Row 10 (161..176): Chapter 03 — Sahil to Park Bulvar, Supermarket (-1F) & Park Cinema (4F)
  SUPERMARKET_FLOOR: 161,
  SUPERMARKET_WALL: 162,
  SHELF_CHIPS: 163,
  FRIDGE_DRINKS: 164,
  SUPERMARKET_CHECKOUT: 165,
  CINEMA_CARPET: 166,
  CINEMA_WALL: 167,
  CINEMA_SEAT: 168,
  CINEMA_SCREEN: 169,
  POPCORN_COUNTER: 170,
  SAHIL_FOUNTAIN: 171,
  CASPIAN_WATER: 172,
  BOULEVARD_PALM: 173,
  UNDERPASS_STAIRS: 174,
  GLASS_ELEVATOR: 175,
  CINEMA_POSTER_TILE: 176,

  // Row 11 (177..186): Chapter 04 — Winter Morning Stairwell ("Подъезд") & Winter Walks
  ENTRANCE_FLOOR: 177,
  ENTRANCE_WALL_TOP: 178,
  ENTRANCE_WALL_BOT: 179,
  RADIATOR_WALL: 180,
  MAILBOX_WALL: 181,
  ENTRANCE_DOOR_METAL: 182,
  WINTER_WINDOW: 183,
  SNOWY_PAVER: 184,
  SCHOOL_BACKPACK_TILE: 185,
  ENTRANCE_BENCH_STEP: 186,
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

  // --- ROW 7: Chapter 02 — Mall Atrium, Escalator & White Stone Bench ---
  drawTile(c, TILES.MALL_FLOOR, (x, y) => {
    c.rect(x, y, 16, 16, '#dad6ce');
    c.hline(x, y, 16, '#e8e4dc');
    c.vline(x, y, 16, '#e8e4dc');
    c.hline(x, y + 15, 16, '#c7c2b8');
    c.vline(x + 15, y, 16, '#c7c2b8');
    c.px(x + 4, y + 4, '#edeae3');
    c.px(x + 11, y + 11, '#cfc9bf');
  });

  drawTile(c, TILES.MALL_FLOOR_ACCENT, (x, y) => {
    c.rect(x, y, 16, 16, '#cfc8bc');
    c.outlineRect(x + 1, y + 1, 14, 14, '#b8b0a2');
    c.rect(x + 6, y + 6, 4, 4, '#e6e0d5');
  });

  drawTile(c, TILES.MALL_WALL_TOP, (x, y) => {
    c.rect(x, y, 16, 16, '#394154');
    c.hline(x, y + 13, 16, '#505b73');
    c.hline(x, y + 14, 16, '#f5e2ba'); // warm mall cornice LED strip
    c.hline(x, y + 15, 16, '#b8a88a');
  });

  drawTile(c, TILES.MALL_WALL_MID, (x, y) => {
    c.rect(x, y, 16, 16, '#c4bfb5');
    c.rect(x + 2, y + 2, 12, 12, '#8fa6bd'); // reflective mall glass storefront
    c.hline(x + 3, y + 3, 10, '#bcd3e8');
    c.vline(x + 4, y + 4, 8, '#a4bdd6');
    c.outlineRect(x + 2, y + 2, 12, 12, '#5a6375');
  });

  drawTile(c, TILES.MALL_WALL_BOT, (x, y) => {
    c.rect(x, y, 16, 16, '#b3ada2');
    c.hline(x, y, 16, '#d1ccc2');
    c.rect(x, y + 12, 16, 4, '#7d7870');
    c.hline(x, y + 15, 16, '#4f4c48');
  });

  drawTile(c, TILES.ESCALATOR_STEP, (x, y) => {
    c.rect(x, y, 16, 16, '#626875');
    for (let sy = 0; sy < 16; sy += 4) {
      c.hline(x, y + sy, 16, '#878f9e');
      c.hline(x, y + sy + 1, 16, '#4c525e');
      c.hline(x + 1, y + sy + 3, 14, '#e8c24a'); // yellow escalator step safety edge!
    }
    c.vline(x, y, 16, '#333842');
    c.vline(x + 15, y, 16, '#333842');
  });

  drawTile(c, TILES.ESCALATOR_RAIL_L, (x, y) => {
    c.rect(x, y, 16, 16, '#dad6ce');
    c.rect(x + 10, y, 6, 16, '#7b99b5'); // glass side panel
    c.rect(x + 11, y, 3, 16, '#b3cee6');
    c.rect(x + 12, y, 3, 16, '#1f232b'); // black moving handrail
    c.vline(x + 13, y, 16, '#474e5e');
  });

  drawTile(c, TILES.ESCALATOR_RAIL_R, (x, y) => {
    c.rect(x, y, 16, 16, '#dad6ce');
    c.rect(x, y, 6, 16, '#7b99b5');
    c.rect(x + 2, y, 3, 16, '#b3cee6');
    c.rect(x + 1, y, 3, 16, '#1f232b');
    c.vline(x + 2, y, 16, '#474e5e');
  });

  // Sculptural WHITE STONE BENCH ("белая скамейкообразная каменная лавка" in mall atrium!)
  drawTile(c, TILES.STONE_BENCH_TL, (x, y) => {
    c.rect(x, y, 16, 16, '#dad6ce');
    c.rect(x + 3, y + 3, 13, 13, '#f5f3ee');
    c.rect(x + 5, y + 1, 11, 2, '#f5f3ee');
    c.hline(x + 5, y + 1, 11, '#ffffff');
    c.vline(x + 3, y + 3, 13, '#ffffff');
    c.px(x + 4, y + 2, '#ffffff');
    c.hline(x + 5, y + 12, 11, '#dfd9ce'); // seat bevel
  });

  drawTile(c, TILES.STONE_BENCH_TM, (x, y) => {
    c.rect(x, y, 16, 16, '#dad6ce');
    c.rect(x, y + 1, 16, 15, '#f5f3ee');
    c.hline(x, y + 1, 16, '#ffffff');
    c.hline(x, y + 12, 16, '#dfd9ce');
    c.px(x + 6, y + 6, '#ebe7df');
    c.px(x + 12, y + 8, '#ebe7df');
  });

  drawTile(c, TILES.STONE_BENCH_TR, (x, y) => {
    c.rect(x, y, 16, 16, '#dad6ce');
    c.rect(x, y + 3, 13, 13, '#f5f3ee');
    c.rect(x, y + 1, 11, 2, '#f5f3ee');
    c.hline(x, y + 1, 11, '#ffffff');
    c.vline(x + 12, y + 3, 13, '#cbc5ba');
    c.hline(x, y + 12, 12, '#dfd9ce');
  });

  drawTile(c, TILES.STONE_BENCH_BL, (x, y) => {
    c.rect(x, y, 16, 16, '#dad6ce');
    c.rect(x + 3, y, 13, 11, '#eae6de');
    c.rect(x + 4, y + 11, 12, 3, '#c7c1b6'); // stone plinth shadow
    c.hline(x + 5, y + 14, 11, '#9e988e');
    c.vline(x + 3, y, 11, '#ffffff');
  });

  drawTile(c, TILES.STONE_BENCH_BM, (x, y) => {
    c.rect(x, y, 16, 16, '#dad6ce');
    c.rect(x, y, 16, 11, '#eae6de');
    c.rect(x, y + 11, 16, 3, '#c7c1b6');
    c.hline(x, y + 14, 16, '#9e988e');
  });

  drawTile(c, TILES.STONE_BENCH_BR, (x, y) => {
    c.rect(x, y, 16, 16, '#dad6ce');
    c.rect(x, y, 13, 11, '#eae6de');
    c.rect(x, y + 11, 12, 3, '#c7c1b6');
    c.hline(x, y + 14, 11, '#9e988e');
    c.vline(x + 12, y, 11, '#bdb7ac');
  });

  drawTile(c, TILES.MALL_PLANTER, (x, y) => {
    c.rect(x, y, 16, 16, '#dad6ce');
    c.rect(x + 2, y + 7, 12, 8, '#f0ede6');
    c.outlineRect(x + 2, y + 7, 12, 8, '#aba59a');
    c.ellipse(x + 8, y + 5, 5, 4, '#2f6e49');
    c.ellipse(x + 7, y + 4, 3, 2, '#4ea36d');
    c.px(x + 10, y + 4, '#65bf84');
  });

  drawTile(c, TILES.MALL_RAILING, (x, y) => {
    c.rect(x, y, 16, 16, '#dad6ce');
    c.rect(x, y + 5, 16, 7, '#8db2cf');
    c.hline(x, y + 4, 16, '#cfd5de');
    c.hline(x, y + 5, 16, '#ffffff');
    c.hline(x, y + 12, 16, '#626a78');
  });

  // --- ROW 8: Square Food Court & Miniso Store ---
  drawTile(c, TILES.FC_FLOOR, (x, y) => {
    c.rect(x, y, 16, 16, '#dfd8cc');
    c.rect(x, y, 8, 8, '#d4ccbe');
    c.rect(x + 8, y + 8, 8, 8, '#d4ccbe');
    c.hline(x, y + 15, 16, '#c4bba9');
  });

  drawTile(c, TILES.FC_TABLE, (x, y) => {
    c.rect(x, y, 16, 16, '#dfd8cc');
    c.rect(x + 2, y + 2, 12, 11, '#ede8de');
    c.outlineRect(x + 2, y + 2, 12, 11, '#8c7d6b');
    c.hline(x + 3, y + 13, 10, '#a3998b');
  });

  drawTile(c, TILES.FC_TABLE_FOOD, (x, y) => {
    c.rect(x, y, 16, 16, '#dfd8cc');
    c.rect(x + 2, y + 2, 12, 11, '#ede8de');
    c.outlineRect(x + 2, y + 2, 12, 11, '#8c7d6b');
    // Hot pizza box with golden pepperoni pizza & drinks!
    c.rect(x + 3, y + 4, 7, 7, '#d9b57e'); // pizza box
    c.outlineRect(x + 3, y + 4, 7, 7, '#8c693e');
    c.rect(x + 4, y + 5, 5, 5, '#f2c14e'); // cheesy pizza inside
    c.px(x + 5, y + 6, '#c73640'); // pepperoni
    c.px(x + 7, y + 8, '#c73640');
    c.px(x + 7, y + 6, '#c73640');
    // Drink cups
    c.rect(x + 11, y + 5, 2, 3, '#c7424a');
    c.px(x + 11, y + 5, '#ffffff');
    c.rect(x + 11, y + 9, 2, 3, '#3c7a89');
    c.px(x + 11, y + 9, '#ffffff');
  });

  drawTile(c, TILES.FC_CHAIR, (x, y) => {
    c.rect(x, y, 16, 16, '#dfd8cc');
    c.rect(x + 4, y + 4, 8, 8, '#c97b5d');
    c.outlineRect(x + 4, y + 4, 8, 8, '#7a4532');
    c.hline(x + 5, y + 5, 6, '#e09a7e');
  });

  const drawFcCounter = (x, y, main, dark, accent) => {
    c.rect(x, y, 16, 16, main);
    c.rect(x, y, 16, 5, '#ede7dc'); // bright marble service top
    c.hline(x, y + 4, 16, '#b8b0a3');
    c.hline(x, y + 5, 16, accent);
    c.hline(x, y + 14, 16, dark);
    c.hline(x, y + 15, 16, '#1a1a22');
  };

  drawTile(c, TILES.FC_COUNTER_RED, (x, y) => drawFcCounter(x, y, '#b83942', '#7d2027', '#f2c14e'));
  drawTile(c, TILES.FC_COUNTER_TEAL, (x, y) => drawFcCounter(x, y, '#2f7378', '#1d4c50', '#8ee3d5'));
  drawTile(c, TILES.FC_COUNTER_GOLD, (x, y) => drawFcCounter(x, y, '#c48635', '#87571d', '#ffe18c'));
  drawTile(c, TILES.FC_COUNTER_BROWN, (x, y) => drawFcCounter(x, y, '#634334', '#40281d', '#e6b88a'));

  const drawFcSign = (x, y, bg, border, iconColor) => {
    c.rect(x, y, 16, 16, '#2b3040');
    c.rect(x + 1, y + 2, 14, 11, bg);
    c.outlineRect(x + 1, y + 2, 14, 11, border);
    c.rect(x + 4, y + 5, 8, 5, iconColor);
    c.hline(x + 5, y + 7, 6, bg);
  };

  drawTile(c, TILES.FC_SIGN_BURGER, (x, y) => {
    drawFcSign(x, y, '#c73640', '#ffd266', '#ffd266');
    c.rect(x + 5, y + 4, 6, 2, '#f2b857'); // bun top
    c.hline(x + 5, y + 6, 6, '#4fa85a'); // lettuce
    c.hline(x + 5, y + 7, 6, '#6e3a24'); // patty
    c.rect(x + 5, y + 8, 6, 2, '#f2b857'); // bun bot
  });

  drawTile(c, TILES.FC_SIGN_NOODLE, (x, y) => {
    drawFcSign(x, y, '#26696e', '#99f0e2', '#fff4d4');
    c.rect(x + 5, y + 7, 6, 3, '#f7f3e8'); // bowl
    c.hline(x + 4, y + 5, 8, '#f2c14e'); // chopsticks
  });

  drawTile(c, TILES.FC_SIGN_PIZZA, (x, y) => {
    drawFcSign(x, y, '#c97f28', '#ffe89c', '#ffe89c');
    c.rect(x + 5, y + 5, 6, 5, '#f2c249');
    c.px(x + 7, y + 7, '#c73640');
    c.px(x + 9, y + 8, '#c73640');
  });

  drawTile(c, TILES.FC_SIGN_COFFEE, (x, y) => {
    drawFcSign(x, y, '#543528', '#e8be92', '#f7f1e6');
    c.rect(x + 5, y + 6, 5, 4, '#f7f1e6');
    c.px(x + 10, y + 7, '#f7f1e6');
    c.px(x + 7, y + 4, '#e8be92');
  });

  drawTile(c, TILES.MINISO_FLOOR, (x, y) => {
    c.rect(x, y, 16, 16, '#eddcc7');
    c.hline(x, y + 5, 16, '#dec8ae');
    c.hline(x, y + 11, 16, '#dec8ae');
    c.vline(x + 7, y, 5, '#e3ceb6');
    c.vline(x + 13, y + 6, 5, '#e3ceb6');
  });

  drawTile(c, TILES.MINISO_WALL, (x, y) => {
    c.rect(x, y, 16, 16, '#f7eff0');
    c.hline(x, y, 16, '#e63946'); // Miniso crisp red accent trim
    c.hline(x, y + 1, 16, '#e63946');
    c.hline(x, y + 14, 16, '#e3d3d6');
  });

  drawTile(c, TILES.MINISO_SHELF_PLUSH, (x, y) => {
    c.rect(x, y, 16, 16, '#f2e8e6');
    c.outlineRect(x, y, 16, 16, '#c7b5b0');
    c.hline(x + 1, y + 7, 14, '#d9c5be');
    c.hline(x + 1, y + 14, 14, '#d9c5be');
    // Top row: two tiny plush PANDAS!
    for (const px of [2, 9]) {
      c.rect(x + px, y + 2, 5, 5, '#ffffff');
      c.px(x + px, y + 1, '#1a1b24');
      c.px(x + px + 4, y + 1, '#1a1b24');
      c.px(x + px + 1, y + 3, '#1a1b24');
      c.px(x + px + 3, y + 3, '#1a1b24');
      c.hline(x + px + 1, y + 6, 3, '#1a1b24');
    }
    // Bottom row: brown bear + pink bunny plush
    c.rect(x + 2, y + 9, 5, 5, '#a87650');
    c.px(x + 3, y + 10, '#1a1b24');
    c.px(x + 5, y + 10, '#1a1b24');
    c.rect(x + 9, y + 9, 5, 5, '#f2a2ba');
    c.px(x + 10, y + 10, '#1a1b24');
    c.px(x + 12, y + 10, '#1a1b24');
  });

  drawTile(c, TILES.MINISO_SHELF_PILLOW, (x, y) => {
    // Iconic Miniso wall of colorful neck pillows from the photo! (pink, red, panda, blue)
    c.rect(x, y, 16, 16, '#f5ecee');
    c.outlineRect(x, y, 16, 16, '#cbb8bc');
    const drawPillow = (px, py, col, hole) => {
      c.rect(px, py, 6, 5, col);
      c.rect(px + 2, py + 2, 2, 3, hole);
    };
    drawPillow(x + 1, y + 2, '#f29cb8', '#f5ecee'); // pink pillow
    drawPillow(x + 9, y + 2, '#e04856', '#f5ecee'); // red pillow
    drawPillow(x + 1, y + 9, '#7db4e8', '#f5ecee'); // blue pillow
    drawPillow(x + 9, y + 9, '#ffffff', '#1a1b24'); // panda pillow
  });

  // --- ROW 9: Miniso Sign + Baku Evening Boulevard & Old City Fortress Walls ---
  drawTile(c, TILES.MINISO_SIGN_L, (x, y) => {
    c.rect(x, y, 16, 16, '#f7eff0');
    c.rect(x + 1, y + 2, 15, 12, '#e63946'); // iconic Miniso red box
    // Pixel "MIN"
    c.rect(x + 3, y + 5, 1, 6, '#ffffff');
    c.px(x + 4, y + 6, '#ffffff');
    c.rect(x + 5, y + 5, 1, 6, '#ffffff');
    c.rect(x + 8, y + 5, 1, 6, '#ffffff');
    c.rect(x + 11, y + 5, 1, 6, '#ffffff');
    c.px(x + 12, y + 6, '#ffffff');
    c.px(x + 13, y + 8, '#ffffff');
    c.rect(x + 14, y + 5, 1, 6, '#ffffff');
  });

  drawTile(c, TILES.MINISO_SIGN_R, (x, y) => {
    c.rect(x, y, 16, 16, '#f7eff0');
    c.rect(x, y + 2, 15, 12, '#e63946');
    // Pixel "ISO"
    c.rect(x + 1, y + 5, 1, 6, '#ffffff');
    c.hline(x + 4, y + 5, 3, '#ffffff');
    c.px(x + 4, y + 6, '#ffffff');
    c.hline(x + 4, y + 7, 3, '#ffffff');
    c.px(x + 6, y + 8, '#ffffff');
    c.hline(x + 4, y + 10, 3, '#ffffff');
    c.outlineRect(x + 9, y + 5, 4, 6, '#ffffff');
  });

  drawTile(c, TILES.MINISO_REGISTER, (x, y) => {
    c.rect(x, y, 16, 16, '#ffffff');
    c.outlineRect(x, y, 16, 16, '#d1c2c4');
    c.rect(x + 3, y + 3, 7, 5, '#2b3040'); // POS monitor
    c.rect(x + 4, y + 4, 5, 3, '#9bd6ff');
    c.hline(x, y + 13, 16, '#e63946');
  });

  drawTile(c, TILES.MINISO_BASKET, (x, y) => {
    c.rect(x, y, 16, 16, '#eddcc7');
    c.rect(x + 2, y + 3, 12, 11, '#f7f4f0');
    c.outlineRect(x + 2, y + 3, 12, 11, '#e63946');
    // Plush panda peeking out of display bin!
    c.rect(x + 5, y + 4, 6, 6, '#ffffff');
    c.px(x + 5, y + 3, '#1a1b24');
    c.px(x + 10, y + 3, '#1a1b24');
    c.px(x + 6, y + 6, '#1a1b24');
    c.px(x + 9, y + 6, '#1a1b24');
    c.hline(x + 6, y + 9, 4, '#1a1b24');
  });

  drawTile(c, TILES.BAKU_PAVER, (x, y) => {
    c.rect(x, y, 16, 16, '#3b3946');
    c.hline(x, y, 16, '#4b4857');
    c.hline(x, y + 8, 16, '#2f2d38');
    c.vline(x + 7, y, 8, '#2f2d38');
    c.vline(x + 15, y + 8, 8, '#2f2d38');
    c.px(x + 3, y + 3, '#575261');
    c.px(x + 11, y + 11, '#575261');
  });

  drawTile(c, TILES.BAKU_PAVER_ALT, (x, y) => {
    c.rect(x, y, 16, 16, '#474352');
    c.outlineRect(x + 1, y + 1, 14, 14, '#5e5663');
    c.rect(x + 6, y + 6, 4, 4, '#6b6069');
  });

  // Icherisheher Old City Limestone Fortress Walls (golden-lit at evening!)
  drawTile(c, TILES.OLD_CITY_WALL_TOP, (x, y) => {
    c.rect(x, y, 16, 16, '#111629'); // evening sky behind merlons
    // Crenellated fortress battlements
    c.rect(x, y + 5, 6, 11, '#8c7656');
    c.rect(x + 10, y + 5, 6, 11, '#8c7656');
    c.rect(x, y + 10, 16, 6, '#7a664a');
    c.hline(x, y + 5, 6, '#baa078');
    c.hline(x + 10, y + 5, 6, '#baa078');
    c.hline(x, y + 15, 16, '#574732');
  });

  drawTile(c, TILES.OLD_CITY_WALL_MID, (x, y) => {
    c.rect(x, y, 16, 16, '#7a664a');
    c.hline(x, y + 5, 16, '#594933');
    c.hline(x, y + 11, 16, '#594933');
    c.vline(x + 6, y, 5, '#594933');
    c.vline(x + 12, y + 6, 5, '#594933');
    c.vline(x + 4, y + 12, 4, '#594933');
    c.rect(x + 1, y + 1, 4, 3, '#8f7959');
    c.rect(x + 7, y + 7, 4, 3, '#8f7959');
  });

  drawTile(c, TILES.OLD_CITY_WALL_BOT, (x, y) => {
    c.rect(x, y, 16, 16, '#6e5b41');
    c.hline(x, y + 6, 16, '#4f402d');
    // Warm golden architectural uplight wash at base of fortress wall!
    c.rect(x + 3, y + 10, 10, 5, '#a88959');
    c.rect(x + 5, y + 12, 6, 3, '#d9b573');
    c.hline(x, y + 15, 16, '#3d3123');
  });

  drawTile(c, TILES.OLD_CITY_ARCH, (x, y) => {
    c.rect(x, y, 16, 16, '#7a664a');
    c.rect(x + 3, y + 3, 10, 13, '#332820');
    c.rect(x + 5, y + 1, 6, 3, '#332820');
    c.outlineRect(x + 3, y + 3, 10, 13, '#b89b6e');
    c.rect(x + 6, y + 7, 4, 4, '#e6b865'); // warm fortress lantern inside arch!
  });

  drawTile(c, TILES.BOULEVARD_BENCH_L, (x, y) => {
    c.rect(x, y, 16, 16, '#3b3946');
    c.rect(x + 2, y + 4, 14, 7, '#6e4930');
    c.hline(x + 2, y + 4, 14, '#966949');
    c.hline(x + 2, y + 7, 14, '#4f3320');
    c.rect(x + 2, y + 3, 2, 10, '#1d202b'); // wrought iron armrest
  });

  drawTile(c, TILES.BOULEVARD_BENCH_R, (x, y) => {
    c.rect(x, y, 16, 16, '#3b3946');
    c.rect(x, y + 4, 14, 7, '#6e4930');
    c.hline(x, y + 4, 14, '#966949');
    c.hline(x, y + 7, 14, '#4f3320');
    c.rect(x + 12, y + 3, 2, 10, '#1d202b');
  });

  drawTile(c, TILES.METRO_PLAZA_TILE, (x, y) => {
    c.rect(x, y, 16, 16, '#2e3342');
    c.hline(x, y, 16, '#3b4254');
    c.vline(x, y, 16, '#3b4254');
    c.hline(x, y + 15, 16, '#232733');
    c.px(x + 8, y + 8, '#464e63');
  });

  drawTile(c, TILES.METRO_SIGN_POST, (x, y) => {
    c.rect(x, y, 16, 16, '#2e3342');
    c.rect(x + 7, y + 8, 2, 8, '#555e73');
    c.rect(x + 3, y + 1, 10, 8, '#1a2030');
    c.outlineRect(x + 3, y + 1, 10, 8, '#e2c799');
    // Glowing Baku Metro red "M"
    c.vline(x + 5, y + 3, 4, '#f04856');
    c.vline(x + 10, y + 3, 4, '#f04856');
    c.px(x + 6, y + 4, '#f04856');
    c.px(x + 9, y + 4, '#f04856');
    c.rect(x + 7, y + 5, 2, 2, '#f04856');
  });

  drawTile(c, TILES.EVENING_BUSH, (x, y) => {
    c.rect(x, y, 16, 16, '#3b3946');
    c.rect(x + 1, y + 2, 14, 12, '#1e4230');
    c.rect(x + 2, y + 3, 12, 9, '#2b5c42');
    c.px(x + 4, y + 5, '#ffd980'); // warm fairy light dots!
    c.px(x + 10, y + 4, '#ffd980');
    c.px(x + 8, y + 9, '#ffd980');
    c.px(x + 12, y + 8, '#488564');
  });

  drawTile(c, TILES.FC_TRASH_BIN, (x, y) => {
    c.rect(x, y, 16, 16, '#dfd8cc');
    c.rect(x + 3, y + 2, 10, 12, '#5e4c41');
    c.outlineRect(x + 3, y + 2, 10, 12, '#362a23');
    c.rect(x + 5, y + 4, 6, 3, '#1e1918'); // tray slot
  });

  // --- ROW 10 (161..176): Chapter 03 — Sahil, Park Bulvar, Supermarket (-1F) & Park Cinema (4F) ---
  drawTile(c, TILES.SUPERMARKET_FLOOR, (x, y) => {
    c.rect(x, y, 16, 16, '#e2e6ed');
    c.rect(x, y, 8, 8, '#ebeef4');
    c.rect(x + 8, y + 8, 8, 8, '#ebeef4');
    c.hline(x, y + 15, 16, '#cbd2de');
    c.vline(x + 15, y, 16, '#cbd2de');
  });

  drawTile(c, TILES.SUPERMARKET_WALL, (x, y) => {
    c.rect(x, y, 16, 16, '#d8e0eb');
    c.rect(x, y, 16, 5, '#2d7a78'); // fresh supermarket mint-teal frieze
    c.hline(x, y + 5, 16, '#48a8a3');
    c.hline(x, y + 14, 16, '#9ba6b8');
    c.hline(x, y + 15, 16, '#6f7b8f');
  });

  drawTile(c, TILES.SHELF_CHIPS, (x, y) => {
    c.rect(x, y, 16, 16, '#272c38');
    c.outlineRect(x, y, 16, 16, '#50596e');
    // Top shelf: yellow Lay's & crimson spicy chips bags!
    c.hline(x + 1, y + 7, 14, '#7d879e');
    c.rect(x + 2, y + 2, 4, 5, '#f2c738');
    c.px(x + 3, y + 3, '#d93838');
    c.rect(x + 7, y + 2, 4, 5, '#e04141');
    c.px(x + 8, y + 3, '#ffd966');
    c.rect(x + 12, y + 2, 3, 5, '#52b862');
    // Bottom shelf: orange cheese & blue salt chips bags!
    c.hline(x + 1, y + 14, 14, '#7d879e');
    c.rect(x + 2, y + 9, 4, 5, '#eb8334');
    c.rect(x + 7, y + 9, 4, 5, '#4688d9');
    c.rect(x + 12, y + 9, 3, 5, '#f2c738');
  });

  drawTile(c, TILES.FRIDGE_DRINKS, (x, y) => {
    c.rect(x, y, 16, 16, '#1f364d');
    c.outlineRect(x, y, 16, 16, '#79a8c9');
    c.rect(x + 1, y + 1, 14, 14, '#9ad4f5'); // glowing chilled glass interior
    // Two shelves of colorful sodas & energy drinks
    c.hline(x + 1, y + 7, 14, '#365878');
    c.rect(x + 2, y + 3, 3, 4, '#d93848'); // cola red
    c.rect(x + 6, y + 3, 3, 4, '#42b866'); // lime soda
    c.rect(x + 10, y + 3, 3, 4, '#f29538'); // orange soda
    c.hline(x + 1, y + 13, 14, '#365878');
    c.rect(x + 2, y + 9, 3, 4, '#3d7be0'); // iced tea/blue
    c.rect(x + 6, y + 9, 3, 4, '#8f44c7'); // berry drink
    c.rect(x + 10, y + 9, 3, 4, '#d93848');
    // Subtle vertical glass sheen
    c.vline(x + 13, y + 2, 11, '#ffffffaa');
  });

  drawTile(c, TILES.SUPERMARKET_CHECKOUT, (x, y) => {
    c.rect(x, y, 16, 16, '#e2e6ed');
    c.rect(x + 1, y + 2, 14, 12, '#3a4254');
    c.outlineRect(x + 1, y + 2, 14, 12, '#1d222e');
    // Black conveyor belt
    c.rect(x + 2, y + 4, 7, 8, '#171921');
    c.hline(x + 2, y + 6, 7, '#2a2e3b');
    c.hline(x + 2, y + 9, 7, '#2a2e3b');
    // Cash register & green LCD screen
    c.rect(x + 10, y + 4, 4, 6, '#bfc7d6');
    c.rect(x + 11, y + 5, 2, 2, '#5ce68a');
  });

  drawTile(c, TILES.CINEMA_CARPET, (x, y) => {
    c.rect(x, y, 16, 16, '#401424');
    c.rect(x + 1, y + 1, 14, 14, '#4a182b');
    c.px(x + 4, y + 4, '#8c3b52');
    c.px(x + 12, y + 12, '#8c3b52');
    c.px(x + 11, y + 5, '#c79748'); // subtle retro cinema gold fleck
  });

  drawTile(c, TILES.CINEMA_WALL, (x, y) => {
    c.rect(x, y, 16, 16, '#1a1524');
    c.vline(x + 3, y, 16, '#241d33');
    c.vline(x + 11, y, 16, '#241d33');
    c.hline(x, y + 14, 16, '#6b293d');
    // Subtle warm golden sconce dot
    c.rect(x + 7, y + 5, 2, 4, '#e6b865');
    c.px(x + 7, y + 4, '#fff2b8');
  });

  drawTile(c, TILES.CINEMA_SEAT, (x, y) => {
    c.rect(x, y, 16, 16, '#2e0e1a'); // dark cinema floor beneath seat
    // Plush red cinema chair backrest & cushion (facing screen at top)
    c.rect(x + 2, y + 3, 12, 10, '#8f1f34');
    c.rect(x + 3, y + 4, 10, 7, '#b52b44');
    c.hline(x + 3, y + 4, 10, '#d94862');
    // Dark armrests left & right
    c.rect(x + 1, y + 5, 2, 8, '#1b1421');
    c.rect(x + 13, y + 5, 2, 8, '#1b1421');
  });

  drawTile(c, TILES.CINEMA_SCREEN, (x, y) => {
    c.rect(x, y, 16, 16, '#14121f');
    c.rect(x, y + 2, 16, 12, '#d8e3f7');
    c.rect(x, y + 3, 16, 10, '#edf3ff');
    c.hline(x, y + 1, 16, '#4c4666');
    c.hline(x, y + 14, 16, '#4c4666');
    // Subtle purple/gold FNAF cinema glow tint
    c.hline(x, y + 6, 16, '#d6ccf5');
    c.hline(x, y + 10, 16, '#f5e2c4');
  });

  drawTile(c, TILES.POPCORN_COUNTER, (x, y) => {
    c.rect(x, y, 16, 16, '#2e1624');
    c.rect(x, y + 6, 16, 10, '#782236');
    c.hline(x, y + 6, 16, '#e2c799');
    // Warm glass popcorn warmer on counter!
    c.rect(x + 2, y + 1, 12, 6, '#f2d388');
    c.outlineRect(x + 2, y + 1, 12, 6, '#e04856');
    c.px(x + 4, y + 4, '#fff7d6');
    c.px(x + 7, y + 3, '#fff7d6');
    c.px(x + 10, y + 4, '#fff7d6');
    // Striped red/white tub emblem on front
    c.rect(x + 5, y + 9, 6, 5, '#f4f0e8');
    c.vline(x + 6, y + 9, 5, '#d93848');
    c.vline(x + 9, y + 9, 5, '#d93848');
  });

  drawTile(c, TILES.SAHIL_FOUNTAIN, (x, y) => {
    c.rect(x, y, 16, 16, '#294032'); // Sahil Garden lawn edge
    c.outlineRect(x + 1, y + 1, 14, 14, '#c7baa2'); // warm Baku limestone rim
    c.rect(x + 2, y + 2, 12, 12, '#2d6c8f'); // glowing evening fountain pool
    c.rect(x + 4, y + 4, 8, 8, '#4695bf');
    c.rect(x + 6, y + 6, 4, 4, '#9ee0ff'); // sparkling center jet!
    c.px(x + 7, y + 7, '#ffffff');
  });

  drawTile(c, TILES.CASPIAN_WATER, (x, y) => {
    c.rect(x, y, 16, 16, '#142a47');
    c.hline(x + 2, y + 4, 5, '#254a75');
    c.hline(x + 9, y + 9, 6, '#254a75');
    c.hline(x + 3, y + 13, 4, '#3a6b9e');
    c.px(x + 11, y + 3, '#8fb8de'); // evening boulevard light shimmer on Caspian Sea
  });

  drawTile(c, TILES.BOULEVARD_PALM, (x, y) => {
    c.rect(x, y, 16, 16, '#3b3946');
    // Palm trunk
    c.rect(x + 7, y + 7, 2, 8, '#6e4e35');
    c.px(x + 7, y + 10, '#4f3622');
    // Lush evening palm fronds radiating outward!
    c.rect(x + 2, y + 3, 12, 3, '#2b613c');
    c.rect(x + 4, y + 1, 8, 5, '#3b8250');
    c.px(x + 1, y + 6, '#2b613c');
    c.px(x + 14, y + 6, '#2b613c');
    c.px(x + 7, y + 2, '#59a66d');
  });

  drawTile(c, TILES.UNDERPASS_STAIRS, (x, y) => {
    c.rect(x, y, 16, 16, '#565c6b');
    for (let sy = 1; sy < 15; sy += 3) {
      c.hline(x + 1, y + sy, 14, '#c7c2b8');
      c.hline(x + 1, y + sy + 1, 14, '#8d8b88');
    }
    c.vline(x, y, 16, '#2a303d');
    c.vline(x + 15, y, 16, '#2a303d');
  });

  drawTile(c, TILES.GLASS_ELEVATOR, (x, y) => {
    c.rect(x, y, 16, 16, '#1e283b');
    c.outlineRect(x + 1, y + 1, 14, 14, '#9db8d4');
    c.rect(x + 2, y + 2, 12, 12, '#6ba4cc');
    c.rect(x + 3, y + 3, 10, 10, '#96cef2');
    c.vline(x + 8, y + 2, 12, '#3c5e80');
    c.vline(x + 4, y + 3, 8, '#ffffffbb'); // sleek glass gleam!
    c.rect(x + 6, y + 1, 4, 2, '#ffd978'); // glowing floor indicator
  });

  drawTile(c, TILES.CINEMA_POSTER_TILE, (x, y) => {
    c.rect(x, y, 16, 16, '#1a1524');
    c.rect(x + 2, y + 1, 12, 14, '#e2c799'); // marquee frame
    c.rect(x + 3, y + 2, 10, 12, '#1e132b');
    // Mini FNAF bear/bunny glowing eyes on wall poster!
    c.rect(x + 5, y + 4, 6, 5, '#6b4226');
    c.px(x + 6, y + 6, '#ffe066');
    c.px(x + 9, y + 6, '#ffe066');
    c.hline(x + 4, y + 11, 8, '#d9384a'); // mini red title strip
  });

  // --- ROW 11 (177..186): Chapter 04 — Winter Morning Stairwell ("Подъезд") & Winter Walks ---
  drawTile(c, TILES.ENTRANCE_FLOOR, (x, y) => {
    c.rect(x, y, 16, 16, '#7a7d82');
    c.hline(x, y, 16, '#8c9096');
    c.hline(x, y + 15, 16, '#62656b');
    // Classic terrazzo concrete stairwell flecks
    c.px(x + 3, y + 4, '#a6a9ad');
    c.px(x + 11, y + 6, '#595c61');
    c.px(x + 6, y + 11, '#999da3');
    c.px(x + 13, y + 12, '#595c61');
  });

  drawTile(c, TILES.ENTRANCE_WALL_TOP, (x, y) => {
    c.rect(x, y, 16, 16, '#c9c2b2'); // classic warm cream upper stairwell plaster
    c.hline(x, y, 16, '#dbd5c7');
    c.hline(x, y + 14, 16, '#39615e'); // dark trim border to painted lower wall
    c.hline(x, y + 15, 16, '#4c7a75');
  });

  drawTile(c, TILES.ENTRANCE_WALL_BOT, (x, y) => {
    c.rect(x, y, 16, 16, '#48736e'); // iconic muted teal-green painted apartment stairwell wall!
    c.hline(x, y, 16, '#5b8a84');
    c.hline(x, y + 14, 16, '#2f4d4a');
    c.hline(x, y + 15, 16, '#223836');
    c.px(x + 5, y + 7, '#54807a');
  });

  drawTile(c, TILES.RADIATOR_WALL, (x, y) => {
    c.rect(x, y, 16, 16, '#48736e');
    c.hline(x, y + 14, 16, '#2f4d4a');
    // Cozy ribbed cast-iron radiator!
    c.rect(x + 2, y + 4, 12, 9, '#d6d2c7');
    c.outlineRect(x + 2, y + 4, 12, 9, '#6e6a61');
    for (let rx = 4; rx <= 12; rx += 2) {
      c.vline(x + rx, y + 5, 7, '#a39e93');
    }
    // Warm golden heat shimmer dots above radiator!
    c.px(x + 5, y + 2, '#ffd98a');
    c.px(x + 10, y + 1, '#ffd98a');
  });

  drawTile(c, TILES.MAILBOX_WALL, (x, y) => {
    c.rect(x, y, 16, 16, '#48736e');
    // Metal apartment mailboxes mounted on wall
    c.rect(x + 2, y + 2, 12, 11, '#586273');
    c.outlineRect(x + 2, y + 2, 12, 11, '#262b36');
    c.hline(x + 3, y + 5, 10, '#262b36');
    c.hline(x + 3, y + 8, 10, '#262b36');
    c.hline(x + 3, y + 11, 10, '#262b36');
    c.hline(x + 5, y + 3, 6, '#1a1e26'); // mail slot
    c.hline(x + 5, y + 6, 6, '#1a1e26');
    c.hline(x + 5, y + 9, 6, '#1a1e26');
  });

  drawTile(c, TILES.ENTRANCE_DOOR_METAL, (x, y) => {
    c.rect(x, y, 16, 16, '#2b3342');
    c.outlineRect(x + 1, y + 1, 14, 14, '#151921');
    c.rect(x + 3, y + 3, 10, 10, '#364052');
    // Intercom pad ("домофон") with tiny glowing green LED!
    c.rect(x + 11, y + 6, 3, 4, '#1a1e26');
    c.px(x + 12, y + 7, '#5ce68a');
    c.rect(x + 4, y + 7, 2, 3, '#c4b89d'); // heavy door handle
  });

  drawTile(c, TILES.WINTER_WINDOW, (x, y) => {
    c.rect(x, y, 16, 16, '#c9c2b2');
    c.rect(x + 2, y + 1, 12, 13, '#8fb8de'); // cold pale-blue winter morning sky outside!
    c.rect(x + 3, y + 2, 10, 11, '#b5d6f2');
    c.outlineRect(x + 2, y + 1, 12, 13, '#5c5346'); // wooden stairwell window frame
    c.vline(x + 8, y + 1, 13, '#5c5346');
    c.hline(x + 2, y + 7, 12, '#5c5346');
    // Snowflakes & frost along window sill!
    c.px(x + 5, y + 4, '#ffffff');
    c.px(x + 11, y + 9, '#ffffff');
    c.hline(x + 3, y + 12, 10, '#eef7ff');
    c.rect(x + 1, y + 14, 14, 2, '#9c9484'); // windowsill
  });

  drawTile(c, TILES.SNOWY_PAVER, (x, y) => {
    c.rect(x, y, 16, 16, '#383e4f');
    c.hline(x, y, 16, '#485066');
    c.vline(x + 8, y, 16, '#2c3140');
    // Crisp winter frost / light snow flecks
    c.rect(x + 2, y + 2, 3, 2, '#cddcf0');
    c.px(x + 11, y + 5, '#dce8f7');
    c.rect(x + 9, y + 11, 4, 2, '#bfd0e6');
    c.px(x + 4, y + 13, '#eef5ff');
  });

  drawTile(c, TILES.SCHOOL_BACKPACK_TILE, (x, y) => {
    c.rect(x, y, 16, 16, '#7a7d82');
    // Two cozy school backpacks leaning together on the stairwell landing!
    c.rect(x + 2, y + 5, 6, 8, '#263454'); // his dark navy backpack
    c.outlineRect(x + 2, y + 5, 6, 8, '#141b2e');
    c.hline(x + 3, y + 9, 4, '#475f91');
    c.rect(x + 8, y + 6, 6, 7, '#7d3448'); // her burgundy/dark backpack
    c.outlineRect(x + 8, y + 6, 6, 7, '#3d1621');
    c.hline(x + 9, y + 9, 4, '#bd5974');
  });

  drawTile(c, TILES.ENTRANCE_BENCH_STEP, (x, y) => {
    c.rect(x, y, 16, 16, '#878b91');
    c.hline(x, y, 16, '#b5b9bf');
    c.hline(x, y + 1, 16, '#9fa3aa');
    c.hline(x, y + 13, 16, '#5c6066');
    c.hline(x, y + 14, 16, '#46494f');
    c.hline(x, y + 15, 16, '#46494f');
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
// 3D. CHAPTER 02 SPECIAL PIXEL ART — MINISO PANDA PHOTO (96x76)
// ============================================================================
function generateMinisoPandaPhoto() {
  const c = new PixelCanvas(96, 76);

  // Warm bright Miniso interior wall & shelving backdrop
  c.rect(0, 0, 96, 76, '#f2e8e4');
  // Red Miniso accent top frieze
  c.rect(0, 0, 96, 6, '#e63946');
  c.hline(0, 6, 96, '#c72834');

  // Left shelf wall: colorful rows of Miniso plushies & neck pillows (pink, red, blue, panda!)
  const drawShelfRack = (sx, w) => {
    c.rect(sx, 7, w, 69, '#e6d8d2');
    for (let row = 0; row < 4; row++) {
      const ry = 10 + row * 16;
      c.hline(sx, ry + 13, w, '#baa8a0');
      c.hline(sx, ry + 14, w, '#9c8982');
      const colors = [
        ['#f29cb8', '#e64c5c'],
        ['#7eb4e8', '#ffffff'],
        ['#f2b366', '#f29cb8'],
        ['#ffffff', '#7eb4e8'],
      ][row];
      for (let i = 0; i < 2; i++) {
        const px = sx + 2 + i * 11;
        const col = colors[i];
        // Neck pillow / plush silhouette
        c.rect(px, ry + 2, 9, 10, col);
        c.outlineRect(px, ry + 2, 9, 10, '#3a3038');
        if (col === '#ffffff') {
          // Panda pillow ears & eyes!
          c.rect(px + 1, ry + 1, 2, 2, '#181920');
          c.rect(px + 6, ry + 1, 2, 2, '#181920');
          c.px(px + 3, ry + 5, '#181920');
          c.px(px + 5, ry + 5, '#181920');
        } else {
          c.rect(px + 3, ry + 5, 3, 4, '#e6d8d2');
        }
      }
    }
  };

  drawShelfRack(1, 24);
  drawShelfRack(71, 24);

  // Middle pastel store aisle wall behind hero
  c.rect(25, 7, 46, 69, '#f7f0ed');
  c.vline(25, 7, 69, '#cab8b2');
  c.vline(70, 7, 69, '#cab8b2');
  // Background warm store lighting glow
  c.rect(34, 8, 28, 3, '#fff9eb');

  // --- PROTAGONIST IN CENTER (Black oversized SD hoodie, fluffy hair, glasses, smiling!) ---
  // Oversized black hoodie shoulders & torso
  c.rect(28, 42, 40, 34, '#161820');
  c.rect(31, 43, 34, 33, '#1e212c');
  c.hline(35, 43, 26, '#101218');
  // Subtle dark-red chest emblem peeking above the panda
  c.rect(42, 46, 12, 5, '#8f2430');
  c.px(45, 47, '#1e212c');
  c.px(50, 48, '#1e212c');

  // Neck & head
  c.rect(44, 36, 8, 7, '#c28d6b');
  c.ellipse(48, 26, 10, 11, '#d9a480');
  c.rect(38, 19, 20, 13, '#d9a480');
  c.rect(37, 25, 2, 4, '#c7906e');
  c.rect(57, 25, 2, 4, '#c7906e');

  // Fluffy dark wavy hair
  c.ellipse(48, 16, 13, 8, '#191b24');
  c.rect(36, 13, 24, 8, '#191b24');
  c.rect(39, 10, 4, 2, '#34394d');
  c.rect(46, 9, 5, 2, '#34394d');
  c.rect(53, 11, 4, 2, '#34394d');
  c.rect(37, 17, 3, 5, '#12141c');
  c.rect(56, 17, 3, 5, '#12141c');
  c.rect(39, 19, 4, 3, '#191b24');
  c.rect(44, 19, 5, 3, '#252938');
  c.rect(50, 19, 6, 3, '#191b24');

  // Eyes & signature rectangular black glasses w/ blue temple
  c.rect(41, 26, 4, 2, '#14121c');
  c.rect(51, 26, 4, 2, '#14121c');
  c.px(42, 26, '#ffffff');
  c.px(52, 26, '#ffffff');
  c.outlineRect(39, 24, 8, 6, '#0f1118');
  c.outlineRect(49, 24, 8, 6, '#0f1118');
  c.hline(47, 25, 2, '#0f1118');
  c.hline(37, 25, 2, '#3a72c8');
  c.hline(57, 25, 2, '#3a72c8');
  c.vline(48, 28, 3, '#b88261');
  // Warm genuine smile
  c.hline(44, 33, 8, '#9c634e');
  c.px(43, 32, '#9c634e');
  c.px(52, 32, '#9c634e');

  // --- BIG CUTE PLUSH PANDA IN HIS ARMS! (We Bare Bears style) ---
  const ink = '#14161e';
  // Panda black ears
  c.ellipse(39, 46, 4, 4, ink);
  c.ellipse(57, 46, 4, 4, ink);
  // Plush round white head & body
  c.ellipse(48, 53, 12, 9, '#ffffff');
  c.ellipse(48, 66, 13, 10, '#ffffff');
  // Black chest/arm stripe
  c.rect(36, 61, 24, 6, '#1a1c26');
  // Cute oval black eye patches + sparkly eyes
  c.ellipse(43, 52, 3, 2, '#181920');
  c.ellipse(53, 52, 3, 2, '#181920');
  c.px(43, 51, '#ffffff');
  c.px(53, 51, '#ffffff');
  // Tiny nose + sweet panda smile + pink cheek blush
  c.rect(47, 54, 2, 2, '#181920');
  c.px(46, 56, '#181920');
  c.px(49, 56, '#181920');
  c.rect(39, 55, 2, 1, '#f2a2b6');
  c.rect(55, 55, 2, 1, '#f2a2b6');
  // Soft shading on plush belly
  c.hline(40, 72, 16, '#dde2eb');
  // Hero's hoodie sleeves & hands hugging the panda from left & right!
  c.rect(28, 55, 9, 10, '#14161e');
  c.rect(59, 55, 9, 10, '#14161e');
  c.rect(35, 57, 5, 6, '#d9a480');
  c.rect(56, 57, 5, 6, '#d9a480');
  c.outlineRect(35, 57, 5, 6, '#9c6c50');
  c.outlineRect(56, 57, 5, 6, '#9c6c50');

  // Subtle pixel camera corner frame hints
  c.hline(3, 3, 5, '#ffffff');
  c.vline(3, 3, 5, '#ffffff');
  c.hline(88, 3, 5, '#ffffff');
  c.vline(92, 3, 5, '#ffffff');

  c.save(path.join(ASSETS, 'ui', 'miniso_panda_photo.png'));
}

// ============================================================================
// 3E. CHAPTER 02 SPECIAL SPRITE — FIRST HUG AT ICHERISHEHER METRO (2 frames x 36x34 = 72x34)
// ============================================================================
function generateFirstHugSprite() {
  const c = new PixelCanvas(72, 34);
  const ink = '#101018';

  for (let frame = 0; frame < 2; frame++) {
    const ox = frame * 36;
    const sway = frame === 1 ? 1 : 0;

    // Shared warm ground shadow
    c.ellipse(ox + 18, 31, 10, 2, '#070912aa');

    // --- TALL MALE PROTAGONIST (left side, leaning gently right into the hug) ---
    const mx = ox + 8;
    const my = 3 + sway;
    // Dark trousers & shoes
    c.rect(mx + 2, 23, 3, 8, '#232630');
    c.rect(mx + 6, 23, 3, 8, '#1a1c24');
    c.rect(mx + 1, 29, 4, 2, '#14161e');
    c.rect(mx + 6, 29, 4, 2, '#14161e');
    // Black oversized hoodie torso
    c.rect(mx + 1, my + 11, 10, 10, ink);
    c.rect(mx + 2, my + 12, 8, 8, '#1c1f29');
    c.px(mx + 5, my + 14, '#8f2430');
    c.px(mx + 6, my + 15, '#8f2430');
    // Head tilted gently toward her
    c.rect(mx + 2, my + 1, 9, 10, ink);
    c.rect(mx + 3, my + 2, 7, 8, '#d9a480');
    // Fluffy dark wavy hair
    c.rect(mx + 1, my, 11, 5, '#1b1d26');
    c.rect(mx + 2, my - 1, 9, 2, '#1b1d26');
    c.px(mx + 4, my - 1, '#3b4054');
    c.px(mx + 8, my - 1, '#3b4054');
    c.rect(mx + 1, my + 2, 3, 6, '#12141c');
    // Side profile glasses & closed happy eye!
    c.outlineRect(mx + 7, my + 5, 4, 3, '#141620');
    c.px(mx + 6, my + 6, '#3a72c8');
    c.hline(mx + 8, my + 6, 2, '#14121c');
    c.px(mx + 9, my + 8, '#9c634e');

    // --- PETITE AYLA (right side, dusty-pink jacket, wolf-cut bob w/ pink clip, hugging him!) ---
    const ax = ox + 17;
    const ay = 6 + sway;
    // Wide dark jeans & white/pink sneakers
    c.rect(ax + 2, 24, 3, 7, '#22242d');
    c.rect(ax + 6, 24, 3, 7, '#191b24');
    c.rect(ax + 2, 29, 4, 2, '#f0e8ec');
    c.rect(ax + 6, 29, 4, 2, '#f0e8ec');
    c.hline(ax + 2, 30, 4, '#cf7e96');
    // Back dark espresso wolf-cut hair
    c.rect(ax + 2, ay + 4, 10, 9, '#1c120f');
    // Dusty-pink jacket torso pressed close
    c.rect(ax, ay + 11, 10, 9, ink);
    c.rect(ax + 1, ay + 12, 8, 7, '#cf7e96');
    c.vline(ax + 8, ay + 12, 7, '#a65d75');
    // Her head resting gently against his shoulder!
    c.rect(ax + 1, ay + 1, 9, 9, ink);
    c.rect(ax + 2, ay + 2, 7, 7, '#f0ccb6');
    // Layered dark brown hair + cute pink hair clip
    c.rect(ax + 1, ay, 10, 5, '#2e1f1a');
    c.rect(ax + 2, ay - 1, 8, 2, '#2e1f1a');
    c.rect(ax + 5, ay + 2, 6, 8, '#2e1f1a');
    c.px(ax + 7, ay + 1, '#543b32');
    c.hline(ax + 6, ay + 3, 2, '#ff9ec2'); // pink hair clip!
    // Soft happy closed eye & blush
    c.hline(ax + 2, ay + 6, 2, '#1c1520');
    c.px(ax + 4, ay + 7, '#e8a8a8');

    // --- WRAPPED ARMS IN THE HUG! ---
    // His dark hoodie arm wrapping warmly around her pink jacket back
    c.rect(mx + 8, my + 14, 13, 3, '#161820');
    c.hline(mx + 9, my + 14, 11, '#262a38');
    c.rect(ax + 4, my + 14, 3, 3, '#d9a480'); // his hand on her shoulder/back
    // Her pink sleeve arm hugging around his waist
    c.rect(mx + 6, ay + 14, 11, 3, '#cf7e96');
    c.hline(mx + 7, ay + 14, 9, '#e096ac');
    c.rect(mx + 5, ay + 14, 2, 2, '#f0ccb6');

    // Subtle floating tiny warm golden heart-sparkle on frame 1 (delicate, not cheesy!)
    if (frame === 1) {
      c.px(ox + 17, 1, '#ffd98a');
      c.px(ox + 19, 1, '#ffd98a');
      c.rect(ox + 17, 2, 3, 1, '#ffd98a');
      c.px(ox + 18, 3, '#ffd98a');
    }
  }

  c.save(path.join(ASSETS, 'characters', 'special', 'first_hug.png'));
}

// Boni & Ayla friendly first goodbye hug (36x34) — "Блоня обнялся первым, а я вторым!"
function generateBoniHugSprite() {
  const c = new PixelCanvas(36, 34);
  const ink = '#101018';
  c.ellipse(18, 31, 10, 2, '#070912aa');

  // Boni (left: curly light-brown hair, wire glasses, light cream half-zip w/ navy collar, grey pants)
  const bx = 8;
  const by = 3;
  c.rect(bx + 2, 23, 3, 8, '#545866');
  c.rect(bx + 6, 23, 3, 8, '#3d404d');
  c.rect(bx + 1, 29, 4, 2, '#c9ccd4');
  c.rect(bx + 6, 29, 4, 2, '#c9ccd4');
  c.rect(bx + 1, by + 11, 10, 10, ink);
  c.rect(bx + 2, by + 12, 8, 8, '#e3dcd0');
  c.hline(bx + 2, by + 12, 8, '#24304a'); // navy collar
  c.rect(bx + 2, by + 1, 9, 10, ink);
  c.rect(bx + 3, by + 2, 7, 8, '#e8ba9b');
  // Curly light-brown hair
  c.rect(bx + 1, by - 1, 11, 5, '#6e5038');
  c.rect(bx + 2, by - 2, 9, 2, '#6e5038');
  c.px(bx + 4, by - 2, '#916e50');
  c.px(bx + 8, by - 2, '#916e50');
  c.rect(bx + 1, by + 2, 3, 5, '#4a3322');
  // Wire glasses
  c.outlineRect(bx + 7, by + 5, 4, 3, '#7b8294');
  c.hline(bx + 8, by + 6, 2, '#1f1816');

  // Ayla (right: dusty-pink jacket, wolf-cut bob w/ pink clip)
  const ax = 17;
  const ay = 6;
  c.rect(ax + 2, 24, 3, 7, '#22242d');
  c.rect(ax + 6, 24, 3, 7, '#191b24');
  c.rect(ax + 2, 29, 4, 2, '#f0e8ec');
  c.rect(ax + 6, 29, 4, 2, '#f0e8ec');
  c.rect(ax + 2, ay + 4, 10, 9, '#1c120f');
  c.rect(ax, ay + 11, 10, 9, ink);
  c.rect(ax + 1, ay + 12, 8, 7, '#cf7e96');
  c.rect(ax + 1, ay + 1, 9, 9, ink);
  c.rect(ax + 2, ay + 2, 7, 7, '#f0ccb6');
  c.rect(ax + 1, ay, 10, 5, '#2e1f1a');
  c.rect(ax + 5, ay + 2, 6, 8, '#2e1f1a');
  c.hline(ax + 6, ay + 3, 2, '#ff9ec2');
  c.hline(ax + 2, ay + 6, 2, '#1c1520');

  // Friendly arms hugging
  c.rect(bx + 8, by + 14, 13, 3, '#d9d1c3');
  c.rect(ax + 4, by + 14, 3, 3, '#e8ba9b');
  c.rect(bx + 6, ay + 14, 11, 3, '#cf7e96');
  c.rect(bx + 5, ay + 14, 2, 2, '#f0ccb6');

  c.save(path.join(ASSETS, 'characters', 'special', 'boni_hug.png'));
}

// Nima & Ayla goodbye hug (36x34) — 1st in hug order!
function generateNimaHugSprite() {
  const c = new PixelCanvas(36, 34);
  const ink = '#101018';
  c.ellipse(18, 31, 10, 2, '#070912aa');

  // Nima (left: dark espresso hair, sleek black glasses, dark turtleneck + pearl necklace, grey sleeve)
  const nx = 8;
  const ny = 5;
  c.rect(nx + 2, 24, 3, 7, '#252936');
  c.rect(nx + 6, 24, 3, 7, '#181b24');
  c.rect(nx + 1, 29, 4, 2, '#1b1d24');
  c.rect(nx + 6, 29, 4, 2, '#1b1d24');
  c.rect(nx + 1, ny + 4, 9, 9, '#140d0b');
  c.rect(nx + 1, ny + 11, 10, 9, ink);
  c.rect(nx + 2, ny + 12, 8, 7, '#181a21');
  // White pearl choker dots
  c.px(nx + 5, ny + 12, '#ffffff');
  c.px(nx + 7, ny + 12, '#ffffff');
  c.rect(nx + 2, ny + 1, 9, 9, ink);
  c.rect(nx + 3, ny + 2, 7, 7, '#f2ccb5');
  c.rect(nx + 1, ny, 10, 5, '#241814');
  c.rect(nx + 1, ny + 2, 4, 7, '#241814');
  c.px(nx + 5, ny + 1, '#453028');
  // Black glasses
  c.outlineRect(nx + 7, ny + 5, 4, 3, '#12131a');
  c.hline(nx + 8, ny + 6, 2, '#17121b');

  // Ayla (right: dusty-pink jacket, wolf-cut bob w/ pink clip)
  const ax = 17;
  const ay = 6;
  c.rect(ax + 2, 24, 3, 7, '#22242d');
  c.rect(ax + 6, 24, 3, 7, '#191b24');
  c.rect(ax + 2, 29, 4, 2, '#f0e8ec');
  c.rect(ax + 6, 29, 4, 2, '#f0e8ec');
  c.rect(ax + 2, ay + 4, 10, 9, '#1c120f');
  c.rect(ax, ay + 11, 10, 9, ink);
  c.rect(ax + 1, ay + 12, 8, 7, '#cf7e96');
  c.rect(ax + 1, ay + 1, 9, 9, ink);
  c.rect(ax + 2, ay + 2, 7, 7, '#f0ccb6');
  c.rect(ax + 1, ay, 10, 5, '#2e1f1a');
  c.rect(ax + 5, ay + 2, 6, 8, '#2e1f1a');
  c.hline(ax + 6, ay + 3, 2, '#ff9ec2');
  c.hline(ax + 2, ay + 6, 2, '#1c1520');

  // Hugging arms
  c.rect(nx + 8, ny + 13, 13, 3, '#3a3d45');
  c.rect(ax + 4, ny + 13, 3, 3, '#f2ccb5');
  c.rect(nx + 6, ay + 14, 11, 3, '#cf7e96');
  c.rect(nx + 5, ay + 14, 2, 2, '#f0ccb6');

  c.save(path.join(ASSETS, 'characters', 'special', 'nima_hug.png'));
}

// Validol & Ayla goodbye hug (36x34) — 2nd in hug order!
function generateValidolHugSprite() {
  const c = new PixelCanvas(36, 34);
  const ink = '#101018';
  c.ellipse(18, 31, 10, 2, '#070912aa');

  // Validol (left: straight light-brown hair, wire glasses, white headphones around neck, dark olive jacket)
  const vx = 8;
  const vy = 3;
  c.rect(vx + 2, 23, 3, 8, '#232630');
  c.rect(vx + 6, 23, 3, 8, '#161820');
  c.rect(vx + 1, 29, 4, 2, '#1a1c24');
  c.rect(vx + 6, 29, 4, 2, '#1a1c24');
  c.rect(vx + 1, vy + 11, 10, 10, ink);
  c.rect(vx + 2, vy + 12, 8, 8, '#2a2f2c');
  c.rect(vx + 2, vy + 12, 3, 2, '#7d6b52'); // tan shoulder detail
  // White headphones resting on neck
  c.rect(vx + 4, vy + 11, 4, 2, '#eff2f8');
  c.rect(vx + 2, vy + 1, 9, 10, ink);
  c.rect(vx + 3, vy + 2, 7, 8, '#f0cbb0');
  // Straight light-brown hair
  c.rect(vx + 1, vy, 11, 5, '#7d6348');
  c.rect(vx + 2, vy - 1, 9, 2, '#7d6348');
  c.hline(vx + 4, vy, 5, '#a18262');
  c.rect(vx + 1, vy + 2, 3, 6, '#574330');
  // Wire glasses
  c.outlineRect(vx + 7, vy + 5, 4, 3, '#7b8294');
  c.hline(vx + 8, vy + 6, 2, '#241e1a');

  // Ayla (right: dusty-pink jacket, wolf-cut bob w/ pink clip)
  const ax = 17;
  const ay = 6;
  c.rect(ax + 2, 24, 3, 7, '#22242d');
  c.rect(ax + 6, 24, 3, 7, '#191b24');
  c.rect(ax + 2, 29, 4, 2, '#f0e8ec');
  c.rect(ax + 6, 29, 4, 2, '#f0e8ec');
  c.rect(ax + 2, ay + 4, 10, 9, '#1c120f');
  c.rect(ax, ay + 11, 10, 9, ink);
  c.rect(ax + 1, ay + 12, 8, 7, '#cf7e96');
  c.rect(ax + 1, ay + 1, 9, 9, ink);
  c.rect(ax + 2, ay + 2, 7, 7, '#f0ccb6');
  c.rect(ax + 1, ay, 10, 5, '#2e1f1a');
  c.rect(ax + 5, ay + 2, 6, 8, '#2e1f1a');
  c.hline(ax + 6, ay + 3, 2, '#ff9ec2');
  c.hline(ax + 2, ay + 6, 2, '#1c1520');

  // Hugging arms
  c.rect(vx + 8, vy + 14, 13, 3, '#232825');
  c.rect(ax + 4, vy + 14, 3, 3, '#f0cbb0');
  c.rect(vx + 6, ay + 14, 11, 3, '#cf7e96');
  c.rect(vx + 5, ay + 14, 2, 2, '#f0ccb6');

  c.save(path.join(ASSETS, 'characters', 'special', 'validol_hug.png'));
}

// ============================================================================
// 3F. ICONIC BAKU LANDMARK — ICHERISHEHER METRO GLASS PYRAMID (128x96)
// ============================================================================
function generateIcherisheherPyramid() {
  const c = new PixelCanvas(128, 96);

  // Subtle dark granite plaza apron along bottom
  c.rect(8, 84, 112, 10, '#262b38');
  c.hline(8, 84, 112, '#41495e');
  c.hline(12, 93, 104, '#181c26');

  // --- THE ICONIC 14-METER GLASS & STEEL PYRAMID OF ICHERISHEHER METRO ---
  // Apex at (64, 6), base from x=12..116 at y=86
  const apexX = 64;
  const apexY = 6;
  const baseY = 86;
  const halfBase = 52;

  for (let y = apexY; y <= baseY; y++) {
    const t = (y - apexY) / (baseY - apexY);
    const hw = Math.round(t * halfBase);
    const lx = apexX - hw;
    const rx = apexX + hw;

    for (let x = lx; x <= rx; x++) {
      // Three visible architectural facets (left shadow-blue glass, center bright glowing glass, right dusk-teal glass)
      const rel = hw > 0 ? (x - apexX) / hw : 0;
      let col;
      if (rel < -0.38) {
        // Left sloped glass face (deep evening blue-teal reflection)
        col = t > 0.65 ? '#2c4c6b' : '#213a54';
      } else if (rel > 0.38) {
        // Right sloped glass face (cooler dark slate glass)
        col = t > 0.65 ? '#24405c' : '#1b3047';
      } else {
        // Front glowing triangular glass facade (warm station interior light bleeding through!)
        if (t > 0.72) col = '#6fb2cc';
        else if (t > 0.45) col = '#4b86a8';
        else col = '#336385';
      }
      c.px(x, y, col);
    }

    // Steel pyramid outer edges
    c.rect(lx - 1, y, 3, 1, '#151a26');
    c.rect(rx - 1, y, 3, 1, '#151a26');
    c.px(lx, y, '#73829c');
    c.px(rx, y, '#58667d');

    // Inner front-face ridge beams separating left/center/right pyramid facets
    const ridgeL = apexX - Math.round(t * halfBase * 0.38);
    const ridgeR = apexX + Math.round(t * halfBase * 0.38);
    c.rect(ridgeL, y, 2, 1, '#1b2230');
    c.rect(ridgeR - 1, y, 2, 1, '#1b2230');
    c.px(ridgeL + 1, y, '#8ea4bf');
  }

  // Horizontal steel mullion glass grid bars across the pyramid!
  for (const gy of [22, 36, 50, 64, 76]) {
    const t = (gy - apexY) / (baseY - apexY);
    const hw = Math.round(t * halfBase);
    c.hline(apexX - hw, gy, hw * 2 + 1, '#1b2230');
    c.hline(apexX - hw + 1, gy + 1, Math.max(0, hw * 2 - 1), '#8cbcd6');
  }

  // Subtle diagonal glass highlight reflection streak
  for (let i = 0; i < 24; i++) {
    c.px(56 - Math.floor(i * 0.3), 24 + i, '#a3d9f0');
    c.px(57 - Math.floor(i * 0.3), 24 + i, '#a3d9f0');
  }

  // Warm interior glow spilling from lower lobby behind glass
  c.rect(46, 56, 36, 30, '#e8c48244');

  // --- ILLUMINATED ENTRANCE PORTAL & GLOWING RED "M" METRO EMBLEM ---
  // Metallic entrance canopy frame
  c.rect(44, 52, 40, 34, '#181e2b');
  c.outlineRect(44, 52, 40, 34, '#92a5bf');
  c.hline(45, 53, 38, '#d4e2f2');

  // Glowing "M" Metro badge header box above doors
  c.rect(52, 42, 24, 13, '#141926');
  c.outlineRect(52, 42, 24, 13, '#e2c799');
  // Crisp glowing Baku Metro "M"
  c.rect(58, 45, 2, 7, '#ff4d5a');
  c.rect(68, 45, 2, 7, '#ff4d5a');
  c.rect(60, 46, 2, 2, '#ff4d5a');
  c.rect(66, 46, 2, 2, '#ff4d5a');
  c.rect(62, 48, 4, 2, '#ff4d5a');
  c.px(58, 45, '#ff9aa2');
  c.px(69, 45, '#ff9aa2');

  // Glass sliding metro doors + warm golden-lit escalator vestibule inside!
  c.rect(48, 57, 32, 29, '#f2d08a');
  c.rect(50, 59, 28, 27, '#ffe7b3');
  // Subtle escalator stairs descending inside the station
  for (let sy = 67; sy < 86; sy += 3) {
    c.hline(53, sy, 22, '#c9a66b');
    c.hline(55, sy + 1, 18, '#a6824e');
  }
  // Glass door vertical steel frames
  c.vline(56, 57, 29, '#2c3547');
  c.vline(64, 57, 29, '#2c3547');
  c.vline(72, 57, 29, '#2c3547');
  c.hline(48, 57, 32, '#2c3547');
  // Glass sheen bars on doors
  c.vline(51, 60, 14, '#ffffffaa');
  c.vline(67, 60, 14, '#ffffffaa');

  // Pyramid illuminated steel apex cap
  c.rect(62, 4, 5, 4, '#d9e8f5');
  c.px(64, 3, '#fff3c4');

  c.save(path.join(ASSETS, 'environments', 'icherisheher_pyramid.png'));
}

// ============================================================================
// 3G. PANDA MINI-GAME SPRITES (24x24: panda_plush, panda_gold, neck_pillow)
// ============================================================================
function generatePandaGameSprites() {
  const drawPanda = (outName, gold) => {
    const c = new PixelCanvas(24, 24);
    const ink = '#14161e';
    const body = gold ? '#fff4cf' : '#ffffff';
    const shade = gold ? '#ebd394' : '#d8dee8';
    // Ears
    c.rect(3, 2, 5, 5, ink);
    c.rect(16, 2, 5, 5, ink);
    // Head + body
    c.ellipse(12, 10, 8, 7, body);
    c.ellipse(12, 18, 7, 5, body);
    c.outlineRect(5, 5, 14, 16, ink);
    c.ellipse(12, 10, 7, 6, body);
    c.ellipse(12, 18, 6, 4, body);
    // Black arms/belly band
    c.rect(5, 15, 14, 4, ink);
    c.rect(9, 17, 6, 4, shade);
    // Cute eye patches & bright eyes
    c.rect(7, 8, 4, 4, ink);
    c.rect(13, 8, 4, 4, ink);
    c.px(8, 9, '#ffffff');
    c.px(14, 9, '#ffffff');
    // Nose & tiny blush
    c.rect(11, 11, 2, 2, ink);
    c.px(6, 12, '#f59ab4');
    c.px(17, 12, '#f59ab4');
    // Golden crown sparkle for bonus Panda!
    if (gold) {
      c.rect(8, 1, 8, 3, '#f2b830');
      c.px(8, 0, '#ffe885');
      c.px(12, 0, '#ffe885');
      c.px(15, 0, '#ffe885');
    }
    c.save(path.join(ASSETS, 'ui', outName));
  };

  drawPanda('panda_plush.png', false);
  drawPanda('panda_gold.png', true);

  // Miniso U-shaped pink/red neck pillow (obstacle to dodge in the mini-game!)
  const p = new PixelCanvas(24, 24);
  p.ellipse(12, 12, 9, 8, '#e64c5c');
  p.ellipse(12, 11, 8, 7, '#f2798f');
  p.ellipse(12, 13, 4, 4, '#00000000'); // transparent center punched below
  // Re-draw clean U-shape neck pillow explicitly:
  const u = new PixelCanvas(24, 24);
  const rim = '#7d2232';
  const main = '#f0677e';
  const hi = '#ffa6b8';
  // Top arch
  u.rect(5, 4, 14, 6, rim);
  u.rect(6, 5, 12, 4, main);
  u.hline(7, 5, 10, hi);
  // Left arm
  u.rect(3, 8, 6, 12, rim);
  u.rect(4, 9, 4, 10, main);
  u.vline(4, 9, 8, hi);
  // Right arm
  u.rect(15, 8, 6, 12, rim);
  u.rect(16, 9, 4, 10, main);
  u.vline(16, 9, 8, hi);
  // Tiny price tag hanging on right
  u.rect(19, 16, 4, 5, '#fff6d6');
  u.outlineRect(19, 16, 4, 5, '#8c7246');
  u.px(21, 18, '#e63946');
  u.save(path.join(ASSETS, 'ui', 'neck_pillow.png'));
}

// ============================================================================
// 3H. CHAPTER 03 SPECIAL PIXEL ART — COMPARING HANDS OUTSIDE PARK BULVAR (96x72)
// ============================================================================
function generateHandsCompareArt() {
  const c = new PixelCanvas(96, 72);

  // Evening Park Bulvar dusk bokeh backdrop (deep indigo + soft glowing mall facade lights)
  c.rect(0, 0, 96, 72, '#131729');
  c.rect(0, 0, 96, 28, '#1a2038');
  c.rect(0, 28, 96, 22, '#151b30');
  // Soft distant Baku Boulevard / Park Bulvar warm & cyan bokeh lights
  const bokeh = [
    [10, 12, 4, '#ffd27a33'],
    [22, 8, 3, '#72c2eb33'],
    [80, 14, 5, '#ffd27a33'],
    [68, 9, 3, '#b584eb33'],
    [88, 30, 4, '#72c2eb33'],
    [12, 46, 4, '#ff9ec228'],
    [48, 12, 16, '#6e3da822'],
  ];
  for (const [bx, by, r, col] of bokeh) {
    c.ellipse(bx, by, r, r, col);
  }

  // Subtle decorative golden corner frame accents
  c.outlineRect(2, 2, 92, 68, '#2b334f');

  const ink = '#101018';

  // --- PROTAGONIST'S LARGER HAND (behind / left-center, emerging from PURPLE BONNIE HOODIE sleeve!) ---
  // Purple Bonnie hoodie cuff at bottom-left
  c.rect(24, 55, 28, 17, '#4e287d');
  c.rect(26, 56, 24, 16, '#6e3da8');
  c.hline(25, 55, 26, '#8b57c7');
  c.hline(24, 54, 28, ink);
  c.vline(24, 55, 17, ink);
  c.vline(51, 55, 17, ink);
  // Subtle wrist cuff ribbing
  c.hline(26, 59, 24, '#5a308c');
  c.hline(26, 63, 24, '#5a308c');

  // Larger warm-tan palm & wrist (centered around x=38..56, y=28..55)
  c.rect(29, 30, 24, 25, ink);
  c.rect(30, 31, 22, 23, '#d9a480');
  c.rect(31, 32, 20, 21, '#e3b08d');
  c.vline(30, 31, 23, '#bf8865'); // left palm shade

  // Larger spread thumb (left side)
  c.rect(21, 35, 10, 12, ink);
  c.rect(22, 36, 8, 10, '#d9a480');
  c.rect(23, 37, 6, 8, '#e3b08d');
  // 4 tall fingers reaching high! (clearly taller than Ayla's hand!)
  const bigFingers = [
    [30, 14, 5, 19], // index
    [36, 9, 5, 24],  // middle (tallest!)
    [42, 12, 5, 21], // ring
    [48, 18, 5, 16], // pinky
  ];
  for (const [fx, fy, fw, fh] of bigFingers) {
    c.rect(fx - 1, fy - 1, fw + 2, fh + 2, ink);
    c.rect(fx, fy, fw, fh, '#d9a480');
    c.rect(fx + 1, fy + 1, fw - 2, fh - 2, '#e3b08d');
    c.hline(fx + 1, fy + 1, fw - 2, '#f0c4a3'); // fingertip highlight
  }

  // --- AYLA'S SMALLER HAND (front / pressed palm-to-palm, emerging from BLACK & WHITE STRIPED PUPPET SLEEVE!) ---
  // Black-and-white horizontal striped Puppet sleeve at bottom-right!
  c.rect(45, 57, 25, 15, '#121218');
  c.outlineRect(45, 57, 25, 15, ink);
  c.hline(46, 58, 23, '#262633');
  // Signature crisp white Puppet horizontal stripes on sleeve!
  c.rect(46, 60, 23, 3, '#f4f4f8');
  c.rect(46, 66, 23, 3, '#f4f4f8');
  c.hline(46, 62, 23, '#d6d8e3');
  c.hline(46, 68, 23, '#d6d8e3');

  // Smaller pale warm-peach palm pressed gently against his larger palm!
  c.rect(40, 38, 19, 20, ink);
  c.rect(41, 39, 17, 18, '#f0ccb6');
  c.rect(42, 40, 15, 16, '#f7d9c6');
  c.vline(57, 39, 18, '#d9ae96'); // right palm shade

  // Her smaller delicate thumb (tucked on right/left side matching his palm)
  c.rect(57, 41, 8, 10, ink);
  c.rect(58, 42, 6, 8, '#f0ccb6');
  c.rect(58, 43, 5, 6, '#f7d9c6');

  // Her 4 noticeably smaller cute fingers aligned right over his palm & lower fingers!
  const smallFingers = [
    [41, 25, 4, 15], // pinky/index
    [45, 21, 4, 19], // middle (reaches ~midway up his fingers!)
    [49, 23, 4, 17], // ring
    [53, 28, 4, 13], // pinky
  ];
  for (const [fx, fy, fw, fh] of smallFingers) {
    c.rect(fx - 1, fy - 1, fw + 2, fh + 2, ink);
    c.rect(fx, fy, fw, fh, '#f0ccb6');
    c.rect(fx + 1, fy + 1, fw - 2, fh - 2, '#fae2d2');
    c.hline(fx + 1, fy + 1, fw - 2, '#fff0e6');
  }

  // Subtle warm golden glow & tiny pixel sparkles around the fingertips (showing the cute size difference!)
  const drawSparkle = (sx, sy, col) => {
    c.px(sx, sy, '#ffffff');
    c.px(sx - 1, sy, col);
    c.px(sx + 1, sy, col);
    c.px(sx, sy - 1, col);
    c.px(sx, sy + 1, col);
  };
  drawSparkle(32, 10, '#ffd98a');
  drawSparkle(59, 17, '#ff9ec2');
  drawSparkle(22, 26, '#b584eb');
  drawSparkle(70, 34, '#ffd98a');

  c.save(path.join(ASSETS, 'ui', 'hands_compare.png'));
}

// ============================================================================
// 3I. CHAPTER 03 LANDMARK — PARK BULVAR MALL CURVED GLASS FACADE (144x88)
// ============================================================================
function generateParkBulvarFacade() {
  const c = new PixelCanvas(144, 88);

  // Granite Baku Boulevard entrance apron at bottom
  c.rect(4, 76, 136, 12, '#282d3d');
  c.hline(4, 76, 136, '#48526e');

  // --- FUTURISTIC STREAMLINED CURVED ROOF & GLASS WAVE FACADE OF PARK BULVAR ---
  // Main building body (curved silvery-slate modern shell)
  c.rect(8, 22, 128, 56, '#1c263b');
  // Sweeping aerodynamic curved top roof wave!
  for (let x = 6; x <= 137; x++) {
    const u = (x - 72) / 66; // -1..1
    const archY = Math.round(11 + u * u * 13);
    c.vline(x, archY, 24 - archY + 6, '#394b6b');
    c.px(x, archY, '#c9d9eb');
    c.px(x, archY + 1, '#92adc9');
    c.px(x, archY + 2, '#5a7396');
  }

  // Two signature glowing curved GLASS COCOON ATRIUMS on left & right wings!
  const drawCocoon = (cx) => {
    c.ellipse(cx, 49, 24, 24, '#243c5c');
    c.ellipse(cx, 49, 22, 22, '#3d74a3');
    c.ellipse(cx, 49, 18, 18, '#6eb4de');
    c.ellipse(cx, 53, 14, 12, '#f2d38866'); // warm interior floors glowing through glass!
    // Horizontal curved mall floor decks inside cocoon (4 floors!)
    for (const fy of [36, 45, 54, 63]) {
      c.hline(cx - 19, fy, 38, '#1b2b42');
      c.hline(cx - 18, fy + 1, 36, '#b8e3ff');
    }
    // Diagonal steel lattice mullions
    c.vline(cx - 9, 28, 42, '#1e304a');
    c.vline(cx + 9, 28, 42, '#1e304a');
    c.vline(cx, 27, 44, '#1e304a');
  };
  drawCocoon(34);
  drawCocoon(110);

  // Center modern glass atrium tower linking both cocoons
  c.rect(52, 18, 40, 60, '#20324f');
  c.rect(54, 20, 36, 58, '#4a85b5');
  c.rect(57, 23, 30, 55, '#78bce3');
  // Warm interior floors visible behind center glass (4F Park Cinema top!)
  for (const fy of [30, 40, 50]) {
    c.hline(54, fy, 36, '#1a2840');
    c.hline(55, fy + 1, 34, '#ffe5a3');
  }
  c.vline(65, 20, 34, '#243754');
  c.vline(79, 20, 34, '#243754');

  // --- ILLUMINATED "PARK BULVAR" HEADER SIGN ---
  c.rect(42, 42, 60, 12, '#121826');
  c.outlineRect(42, 42, 60, 12, '#e2c799');
  // Crisp miniature pixel lettering strip representing "PARK BULVAR"
  const barCols = [46, 50, 54, 58, 66, 70, 74, 78, 82, 86, 90, 94];
  for (const bx of barCols) {
    c.rect(bx, 46, 3, 5, '#ffe89e');
    c.px(bx + 1, 47, '#ffffff');
  }

  // --- GRAND GOLDEN-LIT GLASS ENTRANCE DOORS ---
  c.rect(52, 55, 40, 23, '#171f30');
  c.outlineRect(52, 55, 40, 23, '#a8c2de');
  c.rect(55, 58, 34, 20, '#f7d894');
  c.rect(57, 60, 30, 18, '#ffedc2');
  c.vline(64, 58, 20, '#2a354d');
  c.vline(72, 58, 20, '#2a354d');
  c.vline(80, 58, 20, '#2a354d');
  c.vline(58, 61, 12, '#ffffffbb');
  c.vline(75, 61, 12, '#ffffffbb');

  // Subtle decorative evening facade neon cyan edge line
  c.hline(10, 74, 42, '#5ce6ff');
  c.hline(92, 74, 42, '#5ce6ff');

  c.save(path.join(ASSETS, 'environments', 'park_bulvar_facade.png'));
}

// ============================================================================
// 3J. CHAPTER 03 LANDMARK — BAKU SAHIL METRO ENTRANCE PAVILION (88x64)
// ============================================================================
function generateSahilMetro() {
  const c = new PixelCanvas(88, 64);

  // Stone apron
  c.rect(4, 56, 80, 8, '#303442');
  c.hline(4, 56, 80, '#50566b');

  // Classic Baku warm limestone facade of Sahil Metro station!
  c.rect(8, 12, 72, 46, '#b89f79');
  c.outlineRect(8, 12, 72, 46, '#594833');
  c.rect(10, 14, 68, 42, '#cbb38d');
  // Cornice & stone columns
  c.rect(6, 8, 76, 6, '#d6c19e');
  c.outlineRect(6, 8, 76, 6, '#594833');
  c.hline(8, 10, 72, '#ebe0c7');
  for (const cx of [14, 26, 60, 72]) {
    c.rect(cx, 16, 4, 40, '#a68c67');
    c.vline(cx, 16, 40, '#dfd0b4');
  }

  // Illuminated dark-navy metro header sign with glowing red "M"
  c.rect(24, 17, 40, 13, '#141926');
  c.outlineRect(24, 17, 40, 13, '#e2c799');
  // Glowing red Baku Metro "M"
  c.rect(38, 20, 2, 7, '#ff4d5a');
  c.rect(48, 20, 2, 7, '#ff4d5a');
  c.rect(40, 21, 2, 2, '#ff4d5a');
  c.rect(46, 21, 2, 2, '#ff4d5a');
  c.rect(42, 23, 4, 2, '#ff4d5a');
  c.px(38, 20, '#ffa3ab');
  c.px(49, 20, '#ffa3ab');

  // Warm illuminated metro exit doors
  c.rect(28, 32, 32, 26, '#232836');
  c.rect(30, 34, 28, 24, '#f5d48e');
  c.rect(32, 36, 24, 22, '#ffe8b5');
  c.vline(39, 34, 24, '#2a3040');
  c.vline(44, 34, 24, '#2a3040');
  c.vline(49, 34, 24, '#2a3040');

  c.save(path.join(ASSETS, 'environments', 'sahil_metro.png'));
}

// ============================================================================
// 3K. CHAPTER 03 CINEMA LOBBY — RETRO FNAF MOVIE POSTER (64x88)
// ============================================================================
function generateFnafPoster() {
  const c = new PixelCanvas(64, 88);

  // Dark marquee poster border
  c.rect(0, 0, 64, 88, '#0c0914');
  c.outlineRect(0, 0, 64, 88, '#e2c799');
  c.outlineRect(2, 2, 60, 84, '#59293e');

  // Dramatic purple-red spotlight haze behind animatronic silhouettes!
  c.rect(4, 4, 56, 80, '#140f24');
  c.ellipse(32, 34, 24, 26, '#361a4f');
  c.ellipse(32, 34, 16, 18, '#54266e');

  // Left silhouette: Bonnie (purple ears!)
  c.rect(11, 14, 4, 10, '#4f297d');
  c.rect(17, 14, 4, 10, '#4f297d');
  c.ellipse(16, 30, 7, 7, '#3f1f66');
  c.rect(13, 29, 2, 2, '#ff4d6d'); // glowing Bonnie eye
  c.rect(17, 29, 2, 2, '#ff4d6d');

  // Right silhouette: Puppet mask!
  c.ellipse(48, 30, 6, 8, '#f0f0f7');
  c.rect(45, 28, 2, 2, '#101018');
  c.rect(49, 28, 2, 2, '#101018');
  c.vline(46, 30, 4, '#884ec2'); // purple tear streaks!
  c.vline(50, 30, 4, '#884ec2');
  c.rect(44, 31, 2, 2, '#e04856'); // red cheeks
  c.rect(50, 31, 2, 2, '#e04856');

  // Center silhouette: Freddy Fazbear (top hat + bear ears + glowing gold eyes!)
  c.rect(26, 8, 12, 8, '#12121a'); // top hat
  c.hline(24, 15, 16, '#1e1e2b');
  c.ellipse(22, 18, 4, 4, '#6b4226');
  c.ellipse(42, 18, 4, 4, '#6b4226');
  c.ellipse(32, 28, 11, 10, '#7a4d2d');
  c.ellipse(32, 33, 8, 5, '#a6744c');
  c.rect(27, 26, 3, 2, '#ffe866'); // iconic glowing eyes!
  c.rect(34, 26, 3, 2, '#ffe866');
  c.px(28, 26, '#ffffff');
  c.px(35, 26, '#ffffff');
  c.rect(30, 31, 4, 2, '#141218'); // bear nose
  c.rect(28, 39, 8, 3, '#121218'); // bowtie

  // Pizzeria checkered floor horizon at bottom
  for (let gx = 4; gx < 60; gx += 4) {
    c.rect(gx, 54, 4, 4, ((gx / 4) % 2 === 0) ? '#e8e4dc' : '#181421');
    c.rect(gx, 58, 4, 4, ((gx / 4) % 2 === 1) ? '#e8e4dc' : '#181421');
  }

  // Bold retro red/gold pixel "FNAF" poster title banner
  c.rect(6, 65, 52, 16, '#140c1a');
  c.outlineRect(6, 65, 52, 16, '#d9384a');
  // F
  c.rect(12, 68, 2, 10, '#ffd978');
  c.hline(12, 68, 7, '#ffd978');
  c.hline(12, 72, 5, '#ffd978');
  // N
  c.rect(22, 68, 2, 10, '#ffd978');
  c.rect(29, 68, 2, 10, '#ffd978');
  c.rect(24, 70, 2, 2, '#ffd978');
  c.rect(26, 72, 2, 2, '#ffd978');
  c.rect(27, 74, 2, 2, '#ffd978');
  // A
  c.rect(34, 68, 2, 10, '#ffd978');
  c.rect(40, 68, 2, 10, '#ffd978');
  c.hline(34, 68, 8, '#ffd978');
  c.hline(34, 73, 8, '#ffd978');
  // F
  c.rect(45, 68, 2, 10, '#ffd978');
  c.hline(45, 68, 7, '#ffd978');
  c.hline(45, 72, 5, '#ffd978');

  c.save(path.join(ASSETS, 'ui', 'fnaf_movie_poster.png'));
}

// ============================================================================
// 3L. CHAPTER 03 CINEMA FINALE — FIRST KISS DURING FNAF CREDITS (96x72)
// ============================================================================
function generateCinemaFirstKissArt() {
  const c = new PixelCanvas(96, 72);

  // Dark intimate Park Cinema theater backdrop illuminated by glowing end-credits screen!
  c.rect(0, 0, 96, 72, '#0c0a17');
  c.rect(0, 0, 96, 26, '#141126');
  // Soft warm projector beam cone & credits glow from top-center!
  c.ellipse(48, 8, 36, 16, '#2d244a');
  c.ellipse(48, 4, 24, 10, '#4c3e75');
  // Subtle scrolling cinema credits glow bars near very top
  c.hline(36, 5, 24, '#ffd98a88');
  c.hline(40, 8, 16, '#d6dcff77');
  c.hline(38, 11, 20, '#ffd98a66');

  // Subtle floating dust motes in the projector beam
  c.px(18, 14, '#ffd98a');
  c.px(77, 16, '#b8d4ff');
  c.px(25, 24, '#e6b8ff');
  c.px(71, 26, '#ffd98a');
  c.px(12, 32, '#8fa8d9');
  c.px(84, 34, '#ff9ec2');

  // Red velvet cinema seat backrests behind them
  c.rect(4, 48, 34, 24, '#4d1322');
  c.rect(6, 50, 30, 22, '#6e1c30');
  c.hline(6, 50, 30, '#8f2942');

  c.rect(58, 48, 34, 24, '#4d1322');
  c.rect(60, 50, 30, 22, '#6e1c30');
  c.hline(60, 50, 30, '#8f2942');

  const ink = '#0d0c14';

  // --- PROTAGONIST (Left, leaning tenderly right: purple Bonnie hoodie + purple Bonnie bunny ears + glasses!) ---
  // Tall purple Bonnie bunny ears tilted slightly forward
  c.rect(24, 12, 6, 13, ink);
  c.rect(25, 13, 4, 11, '#6e3da8');
  c.rect(26, 14, 2, 8, '#a774e0');
  c.rect(31, 13, 6, 12, ink);
  c.rect(32, 14, 4, 10, '#5a308c');
  c.rect(33, 15, 2, 7, '#8f5ec7');

  // Purple Bonnie hoodie shoulders & chest
  c.rect(14, 46, 30, 26, ink);
  c.rect(15, 47, 28, 25, '#5b308f');
  c.rect(17, 48, 24, 24, '#6e3da8');
  c.vline(41, 48, 24, '#9262cc'); // screen-lit highlight along front of hoodie!
  // Little red bowtie peek
  c.rect(38, 49, 4, 3, '#c73445');

  // Neck & leaning head (side profile facing right)
  c.rect(27, 42, 9, 7, '#b57e5e');
  c.ellipse(34, 34, 10, 10, ink);
  c.ellipse(34, 34, 9, 9, '#d9a480');
  c.rect(35, 27, 9, 13, '#d9a480');
  c.vline(43, 29, 9, '#f0c4a3'); // gentle rim-light from cinema screen!
  // Fluffy dark wavy hair
  c.ellipse(32, 26, 11, 6, '#1a1c26');
  c.rect(22, 24, 14, 11, '#1a1c26');
  c.rect(21, 29, 7, 10, '#12141c');
  c.rect(27, 22, 6, 2, '#3b4059');
  // Closed peaceful eye + rectangular glasses side profile
  c.outlineRect(36, 31, 7, 5, '#0f1118');
  c.hline(33, 32, 3, '#3a72c8'); // signature blue temple accent!
  c.hline(38, 33, 3, '#17141f'); // gently closed eye

  // --- AYLA (Right, leaning tenderly left: wolf-cut dark hair + FNAF Puppet black-and-white striped sleeve!) ---
  // Back wolf-cut dark espresso hair
  c.ellipse(63, 36, 12, 13, '#1b1210');
  c.rect(56, 30, 18, 20, '#261a16');

  // FNAF Puppet black outfit + crisp white horizontal sleeve stripes!
  c.rect(50, 48, 28, 24, ink);
  c.rect(51, 49, 26, 23, '#14141d');
  c.vline(51, 49, 23, '#39394f'); // soft screen rim-light
  // White Puppet sleeve stripes on her right arm reaching toward him
  c.rect(53, 55, 11, 3, '#f0f0f7');
  c.rect(53, 61, 11, 3, '#f0f0f7');
  c.rect(51, 52, 2, 2, '#ffffff'); // white Puppet chest button

  // Neck & head (side profile facing left, meeting his lips!)
  c.rect(57, 43, 7, 6, '#d9ae96');
  c.ellipse(55, 36, 9, 9, ink);
  c.ellipse(55, 36, 8, 8, '#f0ccb6');
  c.rect(47, 30, 9, 11, '#f0ccb6');
  c.vline(47, 31, 8, '#ffe6d6'); // soft cinema rim-light!
  // Wolf-cut bangs & layered dark brown hair
  c.ellipse(58, 28, 10, 6, '#2e1f1a');
  c.rect(56, 28, 13, 14, '#2e1f1a');
  c.rect(52, 26, 6, 4, '#2e1f1a');
  c.rect(59, 25, 5, 2, '#543b32');
  // Closed happy eye + subtle Puppet cheek blush dot
  c.hline(49, 34, 3, '#1a141f');
  c.rect(52, 36, 2, 2, '#e05868');

  // Soft kiss contact glow right where they meet (x=44..47, y=37..39)
  c.rect(44, 37, 3, 2, '#d98a82');
  c.ellipse(45, 36, 6, 5, '#ffd98a28');

  // Their clasped hands resting together between them at the bottom!
  c.rect(39, 59, 16, 9, ink);
  c.rect(40, 60, 8, 7, '#d9a480');
  c.rect(47, 61, 7, 6, '#f0ccb6');
  c.hline(41, 62, 12, '#b88261');

  // Corner peek of the yellow chips bag held on his lap!
  c.rect(19, 63, 12, 9, '#d9ab2b');
  c.outlineRect(19, 63, 12, 9, '#6e4e10');
  c.rect(21, 65, 8, 3, '#d93848');

  // Subtle decorative border
  c.outlineRect(2, 2, 92, 68, '#383052');

  c.save(path.join(ASSETS, 'ui', 'cinema_first_kiss.png'));
}

// ============================================================================
// 3M. CHAPTER 04 PIXEL ART — EMPTY ANTI-CAFE CORRIDOR KISS (96x72)
// ============================================================================
function generateAnticafeCorridorKissArt() {
  const c = new PixelCanvas(96, 72);

  // Warm intimate anti-cafe corridor wall & evening city window behind them!
  c.rect(0, 0, 96, 72, '#1f1926');
  c.rect(0, 44, 96, 28, '#2b2029');
  // Corridor window showing winter evening Baku lights outside
  c.rect(14, 10, 68, 34, '#131b30');
  c.outlineRect(13, 9, 70, 36, '#5c4638');
  c.vline(48, 10, 34, '#5c4638');
  // Soft distant evening city bokeh through window
  c.ellipse(24, 24, 3, 3, '#ffd27a55');
  c.ellipse(36, 18, 2, 2, '#9ee0ff44');
  c.ellipse(70, 26, 4, 4, '#ffd27a55');
  c.ellipse(60, 17, 2, 2, '#ff9ec244');

  // Warm fairy string lights draped across the top of the anti-cafe corridor!
  c.hline(4, 6, 88, '#4a3a30');
  for (const bx of [10, 22, 34, 48, 62, 74, 86]) {
    c.ellipse(bx, 8, 4, 4, '#ffd98a33');
    c.rect(bx - 1, 7, 2, 2, '#ffe89e');
    c.px(bx, 7, '#ffffff');
  }

  const ink = '#101018';

  // --- PROTAGONIST (Left, dark winter jacket + cozy cream scarf + glasses, leaning in!) ---
  c.rect(14, 46, 30, 26, ink);
  c.rect(15, 47, 28, 25, '#202636');
  c.rect(17, 48, 24, 24, '#2a3247');
  // Cozy cream scarf around neck
  c.rect(22, 43, 18, 7, '#cfc6b8');
  c.rect(24, 44, 14, 5, '#e6ded3');
  // Head & fluffy dark hair (side profile right)
  c.ellipse(34, 33, 10, 10, ink);
  c.ellipse(34, 33, 9, 9, '#d9a480');
  c.rect(35, 26, 9, 13, '#d9a480');
  c.ellipse(32, 25, 11, 6, '#1a1c26');
  c.rect(22, 23, 14, 11, '#1a1c26');
  c.rect(21, 28, 7, 10, '#12141c');
  c.rect(27, 21, 6, 2, '#3b4059');
  // Glasses + gently closed eye
  c.outlineRect(36, 30, 7, 5, '#0f1118');
  c.hline(33, 31, 3, '#3a72c8');
  c.hline(38, 32, 3, '#17141f');

  // --- AYLA (Right, dark winter coat + dusty-rose scarf + wolf-cut dark hair, leaning in!) ---
  c.ellipse(63, 35, 12, 13, '#1b1210');
  c.rect(56, 29, 18, 20, '#261a16');
  c.rect(50, 48, 28, 24, ink);
  c.rect(51, 49, 26, 23, '#221d2b');
  // Dusty-rose scarf
  c.rect(52, 44, 18, 7, '#a85168');
  c.rect(54, 45, 14, 5, '#cf748c');
  // Head & wolf-cut hair (side profile left)
  c.ellipse(55, 35, 9, 9, ink);
  c.ellipse(55, 35, 8, 8, '#f0ccb6');
  c.rect(47, 29, 9, 11, '#f0ccb6');
  c.ellipse(58, 27, 10, 6, '#2e1f1a');
  c.rect(56, 27, 13, 14, '#2e1f1a');
  c.rect(52, 25, 6, 4, '#2e1f1a');
  c.rect(59, 24, 5, 2, '#543b32');
  c.hline(49, 33, 3, '#1a141f');
  c.px(52, 35, '#e8a2ad');

  // Warm soft kiss glow in empty corridor
  c.rect(44, 36, 3, 2, '#d98a82');
  c.ellipse(45, 35, 8, 6, '#ffd98a33');

  // His hand gently holding her waist/coat sleeve
  c.rect(41, 56, 12, 7, '#252c40');
  c.rect(50, 56, 5, 6, '#d9a480');

  c.outlineRect(2, 2, 92, 68, '#59463c');
  c.save(path.join(ASSETS, 'ui', 'anticafe_corridor_kiss.png'));
}

// ============================================================================
// 3N. CHAPTER 04 PIXEL ART — COZY WINTER MORNING STAIRWELL SLEEP (96x72)
// ============================================================================
function generateStairwellCozySleepArt() {
  const c = new PixelCanvas(96, 72);

  // Classic two-tone apartment stairwell wall (warm cream upper + muted teal lower)
  c.rect(0, 0, 96, 32, '#bfb7a6');
  c.rect(0, 32, 96, 26, '#406964');
  c.hline(0, 32, 96, '#2c4a47');
  // Concrete stairwell landing step floor at bottom
  c.rect(0, 58, 96, 14, '#70747a');
  c.hline(0, 58, 96, '#9ba0a8');

  // Left: Frosted stairwell window showing COLD BLUE WINTER MORNING + falling snow!
  c.rect(5, 5, 26, 28, '#9dc4e6');
  c.rect(7, 7, 22, 24, '#c2e0f7');
  c.outlineRect(5, 5, 26, 28, '#594f43');
  c.vline(18, 5, 28, '#594f43');
  c.hline(5, 19, 26, '#594f43');
  // Snowflakes outside window
  for (const [sx, sy] of [[10, 10], [14, 15], [23, 11], [21, 24], [11, 25], [26, 16]]) {
    c.px(sx, sy, '#ffffff');
  }
  // Cool blue morning daylight shaft slanting across the left wall
  c.ellipse(22, 38, 18, 12, '#a3d1f722');

  // Right: Warm ribbed cast-iron stairwell radiator glowing softly!
  c.rect(70, 36, 22, 18, '#d4cfc4');
  c.outlineRect(70, 36, 22, 18, '#635e54');
  for (let rx = 73; rx <= 89; rx += 3) {
    c.vline(rx, 38, 14, '#9c968b');
  }
  c.ellipse(80, 44, 16, 12, '#ffd27a26');

  // Two school backpacks resting by the left step!
  c.rect(7, 46, 11, 14, '#243354');
  c.outlineRect(7, 46, 11, 14, '#121a2e');
  c.rect(16, 48, 10, 12, '#7d3448');
  c.outlineRect(16, 48, 10, 12, '#3d1621');

  const ink = '#101018';

  // --- PROTAGONIST SITTING ON STEP (leaning back slightly against wall, eyes closed, hugging Ayla!) ---
  // Sitting legs & dark winter jacket torso
  c.rect(28, 42, 22, 22, ink);
  c.rect(29, 43, 20, 20, '#222838');
  c.rect(31, 44, 16, 18, '#2b3347');
  // Cozy cream scarf
  c.rect(32, 39, 15, 6, '#d9d0c3');
  c.hline(33, 41, 13, '#b0a79a');
  // Head tilted gently toward her (asleep!)
  c.ellipse(39, 30, 8, 8, ink);
  c.ellipse(39, 30, 7, 7, '#d9a480');
  c.ellipse(38, 24, 9, 5, '#1a1c26');
  c.rect(30, 24, 15, 6, '#1a1c26');
  c.rect(34, 21, 5, 2, '#363b52');
  // Glasses & peacefully closed eyes!
  c.outlineRect(34, 29, 5, 4, '#0f1118');
  c.outlineRect(40, 29, 5, 4, '#0f1118');
  c.hline(35, 31, 3, '#17141f');
  c.hline(41, 31, 3, '#17141f');
  c.hline(38, 35, 3, '#9c634e'); // soft sleeping smile

  // --- AYLA CURLED UP SLEEPING ON HIS SHOULDER! ---
  // Her dark winter coat & dusty-rose scarf huddled right beside him
  c.rect(47, 45, 21, 19, ink);
  c.rect(48, 46, 19, 17, '#241e2e');
  c.rect(48, 43, 14, 5, '#c76b84'); // warm dusty-rose scarf!
  // Her wolf-cut dark brown hair resting peacefully against his shoulder!
  c.ellipse(54, 37, 9, 9, '#1f1512');
  c.ellipse(53, 37, 7, 7, '#f0ccb6');
  c.ellipse(55, 32, 9, 5, '#2e1f1a');
  c.rect(52, 33, 10, 10, '#2e1f1a');
  c.rect(56, 30, 4, 2, '#543b32');
  // Peacefully closed sleeping eyes & rosy winter cheek!
  c.hline(48, 37, 3, '#1a141f');
  c.hline(52, 38, 3, '#1a141f');
  c.px(48, 39, '#eb9ca8');

  // His warm winter jacket arm wrapped snugly around her shoulders!
  c.rect(39, 49, 23, 6, '#1f2536');
  c.hline(40, 49, 21, '#343e57');
  c.rect(58, 50, 5, 4, '#d9a480');

  // Tiny cozy sleeping "z z" pixels floating gently near top right
  c.hline(58, 18, 3, '#ffe8b8');
  c.px(59, 19, '#ffe8b8');
  c.hline(58, 20, 3, '#ffe8b8');

  c.hline(63, 13, 4, '#ffd98a');
  c.px(65, 14, '#ffd98a');
  c.px(64, 15, '#ffd98a');
  c.hline(63, 16, 4, '#ffd98a');

  c.outlineRect(2, 2, 92, 68, '#3b4a4a');
  c.save(path.join(ASSETS, 'ui', 'stairwell_cozy_sleep.png'));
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

  // 5. Chapter 02 Mall & Miniso Theme — upbeat warm indie daytime hangout groove
  {
    const mallLead = [
      { step: 0, midi: 74, len: 2 },
      { step: 2, midi: 76, len: 2 },
      { step: 4, midi: 79, len: 3 },
      { step: 8, midi: 76, len: 2 },
      { step: 10, midi: 74, len: 2 },
      { step: 12, midi: 71, len: 4 },
      { step: 16, midi: 72, len: 2 },
      { step: 18, midi: 74, len: 2 },
      { step: 20, midi: 76, len: 3 },
      { step: 24, midi: 79, len: 2 },
      { step: 26, midi: 76, len: 2 },
      { step: 28, midi: 74, len: 4 },
    ];
    const mallChords = [
      { step: 0, midi: 62, len: 6 },
      { step: 8, midi: 59, len: 6 },
      { step: 16, midi: 60, len: 6 },
      { step: 24, midi: 62, len: 6 },
    ];
    const mallBass = [
      { step: 0, midi: 43, len: 2 },
      { step: 4, midi: 47, len: 2 },
      { step: 8, midi: 47, len: 2 },
      { step: 12, midi: 50, len: 2 },
      { step: 16, midi: 48, len: 2 },
      { step: 20, midi: 52, len: 2 },
      { step: 24, midi: 50, len: 2 },
      { step: 28, midi: 45, len: 2 },
    ];
    writeWav(
      path.join(ASSETS, 'audio', 'bgm_mall.wav'),
      synthTrack(
        114,
        2,
        32,
        [
          { wave: 'pulse25', gain: 0.095, pluck: true, notes: mallLead },
          { wave: 'sine', gain: 0.1, notes: mallChords },
          { wave: 'triangle', gain: 0.19, notes: mallBass },
        ],
        sr
      ),
      sr
    );
  }

  // SFX: Food-court order buzzer ("пищалка" beep-beep-beep!)
  {
    const len = Math.floor(sr * 0.62);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const inBeep =
        (t >= 0.0 && t < 0.11) || (t >= 0.18 && t < 0.29) || (t >= 0.36 && t < 0.56);
      if (!inBeep) continue;
      const f = 1480;
      const vib = Math.sin(2 * Math.PI * 36 * t) * 0.15 + 0.85;
      s[i] = oscSample('pulse25', t * f) * 0.2 * vib;
    }
    writeWav(path.join(ASSETS, 'audio', 'sfx_buzzer.wav'), s, sr);
  }

  // SFX: Retro camera shutter click + flash pop!
  {
    const len = Math.floor(sr * 0.18);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const click1 = t < 0.025 ? (Math.random() * 2 - 1) * Math.exp(-t * 95) * 0.45 : 0;
      const click2 =
        t > 0.055 && t < 0.095
          ? (Math.random() * 2 - 1) * Math.exp(-(t - 0.055) * 75) * 0.35
          : 0;
      const chime = t > 0.04 ? Math.sin(2 * Math.PI * 1046.5 * t) * Math.exp(-(t - 0.04) * 24) * 0.14 : 0;
      s[i] = click1 + click2 + chime;
    }
    writeWav(path.join(ASSETS, 'audio', 'sfx_camera.wav'), s, sr);
  }

  // SFX: Panda mini-game catch chime
  {
    const len = Math.floor(sr * 0.15);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const f = i < len * 0.45 ? 659.25 : 987.77;
      const env = Math.exp(-t * 14);
      s[i] = oscSample('pulse25', t * f) * env * 0.2;
    }
    writeWav(path.join(ASSETS, 'audio', 'sfx_catch.wav'), s, sr);
  }

  // SFX: Panda mini-game miss / pillow bump
  {
    const len = Math.floor(sr * 0.16);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const f = 220 - t * 420;
      const env = Math.exp(-t * 12);
      s[i] = oscSample('triangle', t * Math.max(90, f)) * env * 0.28;
    }
    writeWav(path.join(ASSETS, 'audio', 'sfx_miss.wav'), s, sr);
  }

  // SFX: Chapter 03 — Rafa explodes & whole crowd turns to stare! (punchy dramatic 8-bit reveal sting)
  {
    const len = Math.floor(sr * 0.42);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.exp(-t * 5.2);
      const n1 = oscSample('pulse25', t * 523.25) * 0.16;
      const n2 = oscSample('pulse25', t * 659.25) * 0.14;
      const n3 = t > 0.08 ? oscSample('pulse25', t * 1046.5) * 0.15 * Math.exp(-(t - 0.08) * 6.5) : 0;
      const punch = t < 0.04 ? (Math.random() * 2 - 1) * Math.exp(-t * 60) * 0.28 : 0;
      s[i] = (n1 + n2) * env + n3 + punch;
    }
    writeWav(path.join(ASSETS, 'audio', 'sfx_crowd_gasp.wav'), s, sr);
  }

  // SFX: Chapter 03 — Park Cinema theater lights dim & FNAF movie starts!
  {
    const len = Math.floor(sr * 0.72);
    const s = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.min(1, t / 0.08) * Math.exp(-t * 3.1);
      const f1 = 220 - t * 65;
      const f2 = 330 - t * 80;
      s[i] = (Math.sin(2 * Math.PI * f1 * t) * 0.18 + Math.sin(2 * Math.PI * f2 * t) * 0.11) * env;
    }
    writeWav(path.join(ASSETS, 'audio', 'sfx_cinema_dim.wav'), s, sr);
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

  // 1c. Male Protagonist — Chapter 02 Mall & Miniso (oversized black hoodie w/ red gothic emblem)
  const protagonistMallSpec = {
    heightOffset: 0,
    skin: '#d9a480',
    skinShade: '#ba8463',
    hair: '#1b1d26',
    hairShade: '#11121a',
    hairHighlight: '#3b4054',
    hairStyle: 'fluffy_wavy',
    glasses: true,
    top: '#1b1e28',
    topShade: '#11131a',
    sleeve: '#161820',
    chestEmblem: '#962834',
    pants: '#232630',
    pantsShade: '#171921',
    shoes: '#181a22',
    shoeSole: '#c7c2b8',
  };
  generateCharacterSheet('characters/protagonist/mall_hoodie.png', protagonistMallSpec);
  generateCharacterSheet('characters/protagonist/mall_hoodie_panda.png', {
    ...protagonistMallSpec,
    holdingPanda: true,
  });

  // 1d. Male Protagonist — Chapter 03 FNAF Movie (Purple Bonnie hoodie + Bonnie bunny ears!)
  generateCharacterSheet('characters/protagonist/fnaf_bonnie.png', {
    heightOffset: 0,
    skin: '#d9a480',
    skinShade: '#ba8463',
    hair: '#1b1d26',
    hairShade: '#11121a',
    hairHighlight: '#3b4054',
    hairStyle: 'fluffy_wavy',
    glasses: true,
    bonnieEars: true,
    top: '#6e3da8', // purple Bonnie hoodie!
    topShade: '#4e287d',
    sleeve: '#5e3291',
    collarColor: '#d9384a', // subtle red Bonnie bowtie collar hint
    pants: '#232630',
    pantsShade: '#171921',
    shoes: '#1e2029',
    shoeSole: '#d4cee0',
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

  // 2b. Female Protagonist — Chapter 02 Mall & Metro (DUSTY-PINK jacket over light-pink top + pink hair clips + dark wide jeans!)
  generateCharacterSheet('characters/girlfriend/mall_pink.png', {
    heightOffset: 3,
    skin: '#f0ccb6',
    skinShade: '#d4ab94',
    hair: '#2e1f1a',
    hairShade: '#1c120f',
    hairHighlight: '#543b32',
    hairStyle: 'wolfcut',
    hairClips: '#ff9ec2',
    eyeliner: true,
    rosyLips: true,
    top: '#cf7e96', // dusty-pink collared jacket
    topShade: '#a65d75',
    sleeve: '#c27189',
    innerShirt: '#f5cbd9', // light-pink star top underneath
    collarColor: '#e096ac',
    pants: '#22242d', // dark charcoal wide jeans
    pantsShade: '#15171f',
    shoes: '#f0e8ec',
    shoeSole: '#cf7e96',
  });

  // 2c. Female Protagonist — Chapter 03 FNAF Movie (FNAF PUPPET / Марионетка costume: black suit + white stripes & buttons!)
  generateCharacterSheet('characters/girlfriend/fnaf_puppet.png', {
    heightOffset: 3,
    skin: '#f0ccb6',
    skinShade: '#d4ab94',
    hair: '#2e1f1a',
    hairShade: '#1c120f',
    hairHighlight: '#543b32',
    hairStyle: 'wolfcut',
    eyeliner: true,
    rosyLips: true,
    puppetOutfit: true,
    top: '#14141c', // black Puppet outfit w/ white buttons & striped sleeves
    topShade: '#0b0b12',
    sleeve: '#14141c',
    pants: '#14141c',
    pantsShade: '#0a0a10',
    shoes: '#111118',
    shoeSole: '#f0f0f5',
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

  // 3b. BONI — Chapter 02 Friend ("в светлом с очками бони": curly brown hair, wire glasses, cream half-zip w/ navy collar)
  generateCharacterSheet('characters/boni/mall.png', {
    heightOffset: 0,
    skin: '#e8ba9b',
    skinShade: '#c99878',
    hair: '#6e5038',
    hairShade: '#4a3322',
    hairHighlight: '#916e50',
    hairStyle: 'curly_fluffy',
    glasses: true,
    glassesStyle: 'wire',
    top: '#e3dcd0', // light cream sweatshirt
    topShade: '#c4bcb0',
    sleeve: '#d9d1c3',
    collarColor: '#24304a', // dark navy half-zip collar
    pants: '#545866',
    pantsShade: '#3d404d',
    shoes: '#c9ccd4',
    shoeSole: '#f0f2f7',
  });

  // 3b2. BONI — Chapter 03 FNAF Movie (Freddy cosplay: brown hoodie + Freddy bear ears + mini top hat, keeping curly hair & wire glasses!)
  generateCharacterSheet('characters/boni/fnaf_freddy.png', {
    heightOffset: 0,
    skin: '#e8ba9b',
    skinShade: '#c99878',
    hair: '#6e5038',
    hairShade: '#4a3322',
    hairHighlight: '#916e50',
    hairStyle: 'curly_fluffy',
    glasses: true,
    glassesStyle: 'wire',
    freddyEars: true,
    top: '#7a4f2e', // warm brown Freddy hoodie
    topShade: '#59361c',
    sleeve: '#6b4225',
    collarColor: '#14141c', // Freddy black bowtie accent
    pants: '#3a3430',
    pantsShade: '#26211e',
    shoes: '#302620',
    shoeSole: '#d4c9bc',
  });

  // 3c. VALIDOL — Chapter 02 Friend ("в темном с очками волидол": straight light-brown hair, wire glasses, white neck headphones, dark jacket)
  generateCharacterSheet('characters/validol/mall.png', {
    heightOffset: 0,
    skin: '#f0cbb0',
    skinShade: '#cfa68a',
    hair: '#7d6348',
    hairShade: '#574330',
    hairHighlight: '#a18262',
    hairStyle: 'straight_fringe',
    glasses: true,
    glassesStyle: 'wire',
    neckHeadphones: true,
    top: '#2a2f2c', // dark olive/charcoal jacket
    topShade: '#1b1f1d',
    sleeve: '#232825',
    shoulderPatch: '#7d6b52',
    innerShirt: '#7c828c',
    pants: '#232630',
    pantsShade: '#161820',
    shoes: '#1a1c24',
    shoeSole: '#9fa5b3',
  });

  // 3d. NIMA — Chapter 02 Friend ("девушка в очках Нима": dark espresso hair, sleek black glasses, dark turtleneck + white pearl necklace)
  generateCharacterSheet('characters/nima/mall.png', {
    heightOffset: 2,
    skin: '#f2ccb5',
    skinShade: '#d9ae96',
    hair: '#241814',
    hairShade: '#140d0b',
    hairHighlight: '#453028',
    hairStyle: 'wolfcut',
    glasses: true,
    glassesStyle: 'black_thin',
    rosyLips: true,
    pearlNecklace: true,
    top: '#181a21', // dark black/charcoal turtleneck
    topShade: '#101218',
    sleeve: '#3a3d45', // cozy dark-grey cardigan/scarf sleeve detail
    pants: '#252936',
    pantsShade: '#181b24',
    shoes: '#1b1d24',
    shoeSole: '#d4d0c8',
  });

  // 3e. RAFA — Chapter 03 Friend (Brown Freddy outfit + Freddy bear ears + mini top hat!)
  generateCharacterSheet('characters/rafa/fnaf_freddy.png', {
    heightOffset: 1,
    skin: '#e3b28e',
    skinShade: '#c2906d',
    hair: '#261b17',
    hairShade: '#17100e',
    hairHighlight: '#4a352c',
    hairStyle: 'short',
    freddyEars: true,
    top: '#7a4f2e', // brown Freddy cosplay!
    topShade: '#59361c',
    sleeve: '#694022',
    collarColor: '#121218', // Freddy bowtie accent
    pants: '#2c2726',
    pantsShade: '#1c1818',
    shoes: '#241c18',
    shoeSole: '#d1c7bc',
  });

  // 3f. Chapter 03 FNAF Cosplay Crowd Friends (Chica, Foxy, Security Guard!)
  generateCharacterSheet('characters/npc/fnaf_chica.png', {
    heightOffset: 2,
    skin: '#f2ccb6',
    skinShade: '#d4aa94',
    hair: '#d9a441',
    hairShade: '#a37524',
    hairStyle: 'ponytail',
    chicaBib: true,
    top: '#e3b536', // bright Chica yellow!
    topShade: '#b58a1f',
    sleeve: '#d4a62a',
    pants: '#2b2936',
    pantsShade: '#1c1a24',
    shoes: '#cf6729',
  });

  generateCharacterSheet('characters/npc/fnaf_foxy.png', {
    heightOffset: 1,
    skin: '#e3b596',
    skinShade: '#c49474',
    hair: '#692222',
    hairShade: '#421313',
    hairStyle: 'short',
    foxyEars: true,
    top: '#a82c32', // crimson Foxy hoodie!
    topShade: '#7a1c21',
    sleeve: '#8f242a',
    pants: '#3b2b22',
    pantsShade: '#261b15',
    shoes: '#241b18',
  });

  generateCharacterSheet('characters/npc/fnaf_guard.png', {
    heightOffset: 0,
    skin: '#deb08e',
    skinShade: '#bd8f6f',
    hair: '#26232e',
    hairShade: '#16141c',
    hairStyle: 'short',
    guardCap: true,
    guardBadge: true,
    top: '#3b3c78', // iconic FNAF Security Guard purple-navy shirt!
    topShade: '#272854',
    sleeve: '#323369',
    pants: '#1f2036',
    pantsShade: '#141526',
    shoes: '#171721',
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

  // 1e. Male Protagonist — Chapter 04 Winter Walks, Anti-Cafe & Morning Stairwell (Dark winter jacket + warm cream scarf)
  generateCharacterSheet('characters/protagonist/winter_coat.png', {
    heightOffset: 0,
    skin: '#d9a480',
    skinShade: '#ba8463',
    hair: '#1b1d26',
    hairShade: '#11121a',
    hairHighlight: '#3b4054',
    hairStyle: 'fluffy_wavy',
    glasses: true,
    top: '#242a3b', // warm charcoal winter puffer jacket
    topShade: '#171b26',
    sleeve: '#1f2433',
    collarColor: '#dfd7ca', // cozy cream winter scarf!
    pants: '#1f222b',
    pantsShade: '#14161e',
    shoes: '#1a1c24',
    shoeSole: '#c9c4ba',
  });

  // 2d. Female Protagonist — Chapter 04 Winter Walks, Anti-Cafe & Morning Stairwell (Dark winter coat + dusty-rose scarf)
  generateCharacterSheet('characters/girlfriend/winter_coat.png', {
    heightOffset: 3,
    skin: '#f0ccb6',
    skinShade: '#d4ab94',
    hair: '#2e1f1a',
    hairShade: '#1c120f',
    hairHighlight: '#543b32',
    hairStyle: 'wolfcut',
    eyeliner: true,
    rosyLips: true,
    top: '#262030', // cozy dark winter coat
    topShade: '#181421',
    sleeve: '#201b29',
    collarColor: '#cf748c', // warm dusty-rose winter scarf!
    pants: '#1d1f29',
    pantsShade: '#12141c',
    shoes: '#1c1921',
    shoeSole: '#d9d2d8',
  });

  // 5. Portraits
  generatePortrait('characters/protagonist/portrait_first_meeting.png', 'protagonist');
  generatePortrait('characters/girlfriend/portrait_first_meeting.png', 'girlfriend');
  generatePortrait('characters/unay/portrait_first_meeting.png', 'unay');
  generatePortrait('characters/protagonist/portrait_mall_hoodie.png', 'protagonist_mall');
  generatePortrait('characters/girlfriend/portrait_mall_pink.png', 'girlfriend_mall');
  generatePortrait('characters/boni/portrait_boni.png', 'boni');
  generatePortrait('characters/validol/portrait_validol.png', 'validol');
  generatePortrait('characters/nima/portrait_nima.png', 'nima');
  // Chapter 03 FNAF Portraits
  generatePortrait('characters/protagonist/portrait_fnaf_bonnie.png', 'protagonist_bonnie');
  generatePortrait('characters/girlfriend/portrait_fnaf_puppet.png', 'girlfriend_puppet');
  generatePortrait('characters/rafa/portrait_rafa.png', 'rafa_freddy');
  generatePortrait('characters/boni/portrait_boni_freddy.png', 'boni_freddy');
  // Chapter 04 Winter Portraits
  generatePortrait('characters/protagonist/portrait_winter.png', 'protagonist_winter');
  generatePortrait('characters/girlfriend/portrait_winter.png', 'girlfriend_winter');

  // 6. Tileset & Special Story Assets
  generateTileset();
  generateProtagonistInBed();
  generateYapiSticker();
  generateMinisoPandaPhoto();
  generateFirstHugSprite();
  generateBoniHugSprite();
  generateNimaHugSprite();
  generateValidolHugSprite();
  generateIcherisheherPyramid();
  generatePandaGameSprites();
  // Chapter 03 Special Pixel Art
  generateHandsCompareArt();
  generateParkBulvarFacade();
  generateSahilMetro();
  generateFnafPoster();
  generateCinemaFirstKissArt();
  // Chapter 04 Special Pixel Art
  generateAnticafeCorridorKissArt();
  generateStairwellCozySleepArt();

  // 7. Audio
  generateAudio();

  console.log('Generated all TWO FLOORS UP Chapters 01-04 pixel-art sprites, tilesets, portraits, and 8-bit audio assets.');
}

main();
