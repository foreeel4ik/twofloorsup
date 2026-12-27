import { audioSystem } from './AudioSystem';
import { mobileControls } from '../../ui/MobileControls';

type ItemKind = 'tea' | 'hug' | 'scarf' | 'draft';

interface FallingToken {
  lane: number; // 0, 1, 2
  x: number;
  y: number;
  vy: number;
  kind: ItemKind;
}

interface PopLabel {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const LANE_X = [82, 180, 278];

/**
 * CHAPTER 04 MINI-GAME — «УЮТ В ЗИМНЕМ ПОДЪЕЗДЕ»
 * It's freezing outside during skipped morning classes. Move between the 3 stairwell lanes
 * (←/→, A/D, or touch buttons/tap) to catch warm tea, hugs & scarves while dodging icy cold drafts!
 * Fill the Warmth meter to 100% so you two can finally get cozy and nap together.
 */
export class StairwellWarmthMinigame {
  private rafId = 0;
  private running = false;
  private cleanupListeners: (() => void) | null = null;

  public closeAll(): void {
    this.stopLoop();
    if (this.cleanupListeners) {
      this.cleanupListeners();
      this.cleanupListeners = null;
    }
    const overlay = document.getElementById('arcade-overlay');
    if (overlay) overlay.classList.add('hidden');
    mobileControls.setModalHidden(false);
  }

  private stopLoop(): void {
    this.running = false;
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  public play(): Promise<void> {
    return new Promise<void>((resolve) => {
      const overlay = document.getElementById('arcade-overlay');
      const canvas = document.getElementById('arcade-canvas') as HTMLCanvasElement | null;
      const titleEl = document.getElementById('arcade-title');
      const statA = document.getElementById('arcade-stat-a');
      const statB = document.getElementById('arcade-stat-b');
      const modal = document.getElementById('arcade-modal');
      const modalTitle = document.getElementById('arcade-modal-title');
      const modalDesc = document.getElementById('arcade-modal-desc');
      const modalHint = document.getElementById('arcade-modal-hint');
      const modalBtn = document.getElementById('arcade-modal-btn');
      const leftBtn = document.getElementById('arcade-left-btn');
      const rightBtn = document.getElementById('arcade-right-btn');
      const actionBtn = document.getElementById('arcade-action-btn');
      const footerHint = document.getElementById('arcade-footer-hint');

      if (!overlay || !canvas || !modal || !modalBtn) {
        resolve();
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve();
        return;
      }

      const W = canvas.width; // 360
      const H = canvas.height; // 220

      mobileControls.setModalHidden(true);
      if (titleEl) titleEl.textContent = 'МИНИ-ИГРА: УЮТ В ПОДЪЕЗДЕ';
      leftBtn?.classList.remove('hidden');
      rightBtn?.classList.remove('hidden');
      footerHint?.classList.remove('hidden');
      if (footerHint) footerHint.textContent = '← / → или тап по полосе';
      actionBtn?.classList.add('hidden');

      let warmth = 24; // starts chilly at 24%, goal = 100%
      let lane = 1;
      let playerX = LANE_X[1];
      let spawnTimer = 0.55;
      let frostFlash = 0;
      let snowPhase = 0;
      let neighborTimer = 7.5;
      let neighborActive = 0;
      let neighborBonusGiven = false;
      let tokens: FallingToken[] = [];
      let pops: PopLabel[] = [];
      let awaitingStart = true;
      let finished = false;
      let lastTs = 0;

      const updateHud = () => {
        const pct = Math.max(0, Math.min(100, Math.round(warmth)));
        if (statA) statA.textContent = `ТЕПЛО: ${pct}%`;
        if (statB) {
          statB.textContent = pct >= 75 ? '☀ ТЕПЛО!' : pct >= 45 ? '♥ УЮТНО' : '❄ ПРОХЛАДНО';
        }
      };

      const showModal = (title: string, desc: string, hint: string, btnText: string) => {
        if (modalTitle) modalTitle.textContent = title;
        if (modalDesc) modalDesc.textContent = desc;
        if (modalHint) modalHint.textContent = hint;
        modalBtn.textContent = btnText;
        modal.classList.remove('hidden');
      };

      const resetRound = () => {
        warmth = 24;
        lane = 1;
        playerX = LANE_X[1];
        spawnTimer = 0.45;
        frostFlash = 0;
        neighborTimer = 7.5;
        neighborActive = 0;
        neighborBonusGiven = false;
        tokens = [];
        pops = [];
        updateHud();
      };

      const finishGame = () => {
        if (finished) return;
        finished = true;
        this.closeAll();
        resolve();
      };

      const moveLane = (delta: number) => {
        if (!this.running || awaitingStart) return;
        const next = Math.max(0, Math.min(2, lane + delta));
        if (next !== lane) {
          lane = next;
          audioSystem.playSfx('sfx_step', 1.05, 0.32);
        }
      };

      const spawnToken = () => {
        const chosenLane = Math.floor(Math.random() * 3);
        const r = Math.random();
        let kind: ItemKind = 'hug';
        if (r < 0.34) kind = 'draft';
        else if (r < 0.58) kind = 'tea';
        else if (r < 0.82) kind = 'hug';
        else kind = 'scarf';

        const speedBoost = 1 + (warmth / 100) * 0.25;
        tokens.push({
          lane: chosenLane,
          x: LANE_X[chosenLane],
          y: 28,
          vy: (kind === 'draft' ? 88 : 78) * speedBoost,
          kind,
        });
      };

      const drawScene = () => {
        // Two-tone apartment stairwell background
        ctx.fillStyle = '#bfb7a6';
        ctx.fillRect(0, 0, W, 92);
        ctx.fillStyle = '#3f6964';
        ctx.fillRect(0, 92, W, 100);
        ctx.fillStyle = '#294744';
        ctx.fillRect(0, 90, W, 4);
        ctx.fillStyle = '#6f737a';
        ctx.fillRect(0, 192, W, 28);

        // Frosted winter morning window on top-left
        ctx.fillStyle = '#9dc6e8';
        ctx.fillRect(14, 14, 48, 52);
        ctx.strokeStyle = '#5c5346';
        ctx.lineWidth = 2;
        ctx.strokeRect(14, 14, 48, 52);
        ctx.beginPath();
        ctx.moveTo(38, 14);
        ctx.lineTo(38, 66);
        ctx.moveTo(14, 40);
        ctx.lineTo(62, 40);
        ctx.stroke();

        // Falling snow inside window
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 6; i++) {
          const sx = 18 + ((i * 11 + Math.floor(snowPhase * 6)) % 40);
          const sy = 18 + ((i * 13 + Math.floor(snowPhase * 18)) % 44);
          ctx.fillRect(sx, sy, 2, 2);
        }

        // Warm cast-iron radiator on top-right
        ctx.fillStyle = '#d6d1c6';
        ctx.fillRect(300, 102, 46, 36);
        ctx.strokeStyle = '#635e54';
        ctx.strokeRect(300, 102, 46, 36);
        ctx.fillStyle = '#9e988c';
        for (let rx = 306; rx <= 340; rx += 6) {
          ctx.fillRect(rx, 106, 2, 28);
        }

        // 3 subtle stairwell lane guides
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        for (const lx of LANE_X) {
          ctx.fillRect(lx - 32, 34, 64, 158);
        }

        // Warmth progress bar at very top!
        const barX = 76;
        const barY = 10;
        const barW = 208;
        const barH = 12;
        ctx.fillStyle = '#151a29';
        ctx.fillRect(barX, barY, barW, barH);
        const fillW = Math.round(((Math.max(0, Math.min(100, warmth)) / 100) * (barW - 4)));
        ctx.fillStyle = warmth >= 70 ? '#ffd166' : warmth >= 40 ? '#f29f66' : '#7ec4ff';
        ctx.fillRect(barX + 2, barY + 2, fillW, barH - 4);
        ctx.strokeStyle = '#e2c799';
        ctx.lineWidth = 2;
        ctx.strokeRect(barX, barY, barW, barH);

        // Neighbor walking across top landing alert!
        if (neighborActive > 0) {
          ctx.fillStyle = 'rgba(24, 29, 46, 0.9)';
          ctx.fillRect(92, 26, 176, 18);
          ctx.strokeStyle = '#ffd166';
          ctx.strokeRect(92, 26, 176, 18);
          ctx.fillStyle = '#ffe89e';
          ctx.font = 'bold 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('СОСЕД ИДЁТ! НЕ ЛОВИ ХОЛОД!', W / 2, 38);
        }

        // Falling tokens (warm tea, hugs, scarves vs cold blue drafts!)
        for (const t of tokens) {
          if (t.kind === 'draft') {
            ctx.fillStyle = '#5eb6f5';
            ctx.fillRect(t.x - 13, t.y - 11, 26, 22);
            ctx.strokeStyle = '#e0f4ff';
            ctx.lineWidth = 2;
            ctx.strokeRect(t.x - 13, t.y - 11, 26, 22);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 13px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('❄', t.x, t.y + 5);
          } else {
            const bg =
              t.kind === 'tea' ? '#c97b38' : t.kind === 'hug' ? '#cf5c78' : '#d9a441';
            const icon = t.kind === 'tea' ? '☕' : t.kind === 'hug' ? '♥' : '★';
            ctx.fillStyle = bg;
            ctx.fillRect(t.x - 13, t.y - 11, 26, 22);
            ctx.strokeStyle = '#fff2c2';
            ctx.lineWidth = 2;
            ctx.strokeRect(t.x - 13, t.y - 11, 26, 22);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 13px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(icon, t.x, t.y + 5);
          }
        }

        // --- THE COUPLE HUDDLED TOGETHER AT BOTTOM (smoothly glides between lanes!) ---
        const cx = Math.round(playerX);
        const cy = 176;
        // Warm golden aura proportional to warmth level
        ctx.fillStyle = `rgba(255, 210, 122, ${0.12 + (warmth / 100) * 0.25})`;
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 28, 0, Math.PI * 2);
        ctx.fill();

        // Him (left: dark winter jacket + cream scarf + glasses)
        ctx.fillStyle = '#222838';
        ctx.fillRect(cx - 22, cy - 2, 20, 22);
        ctx.fillStyle = '#dfd7ca';
        ctx.fillRect(cx - 19, cy - 5, 14, 5);
        ctx.fillStyle = '#d9a480';
        ctx.fillRect(cx - 18, cy - 17, 13, 12);
        ctx.fillStyle = '#1a1c26';
        ctx.fillRect(cx - 20, cy - 20, 17, 6);
        ctx.fillStyle = '#0f1118';
        ctx.fillRect(cx - 16, cy - 12, 4, 3);
        ctx.fillRect(cx - 10, cy - 12, 4, 3);

        // Her (right: dark winter coat + dusty-rose scarf + wolf-cut hair!)
        ctx.fillStyle = '#241e2e';
        ctx.fillRect(cx + 1, cy, 19, 20);
        ctx.fillStyle = '#cf748c';
        ctx.fillRect(cx + 3, cy - 3, 14, 5);
        ctx.fillStyle = '#2e1f1a';
        ctx.fillRect(cx + 2, cy - 16, 17, 14);
        ctx.fillStyle = '#f0ccb6';
        ctx.fillRect(cx + 4, cy - 13, 12, 10);
        ctx.fillStyle = '#17121b';
        ctx.fillRect(cx + 6, cy - 9, 3, 2);
        ctx.fillRect(cx + 11, cy - 9, 3, 2);

        // Cold frost hit flash
        if (frostFlash > 0) {
          ctx.fillStyle = `rgba(110, 196, 255, ${Math.min(0.4, frostFlash)})`;
          ctx.fillRect(0, 0, W, H);
        }

        // Pop texts
        ctx.font = 'bold 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        for (const p of pops) {
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
          ctx.fillStyle = p.color;
          ctx.fillText(p.text, p.x, p.y);
        }
        ctx.globalAlpha = 1;
      };

      const step = (ts: number) => {
        if (!this.running) return;
        const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
        lastTs = ts;

        snowPhase += dt;
        if (frostFlash > 0) frostFlash = Math.max(0, frostFlash - dt);

        // Smooth glide toward selected lane
        const targetX = LANE_X[lane];
        playerX += (targetX - playerX) * Math.min(1, dt * 16);

        // Occasional neighbor passing by
        if (neighborActive > 0) {
          neighborActive -= dt;
          if (neighborActive <= 0 && !neighborBonusGiven) {
            neighborBonusGiven = true;
            warmth = Math.min(100, warmth + 10);
            audioSystem.playSfx('sfx_catch', 1.15, 0.72);
            pops.push({ x: W / 2, y: 120, text: 'СОСЕД ПРОШЁЛ! +10%', color: '#ffd966', life: 1.0 });
            updateHud();
          }
        } else {
          neighborTimer -= dt;
          if (neighborTimer <= 0) {
            neighborActive = 2.6;
            neighborBonusGiven = false;
            neighborTimer = 9.0;
            audioSystem.playSfx('sfx_stair', 0.9, 0.55);
          }
        }

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnToken();
          spawnTimer = 0.62 + Math.random() * 0.25;
        }

        // Move & check collisions
        const surviving: FallingToken[] = [];
        for (const t of tokens) {
          t.y += t.vy * dt;
          const hitY = t.y >= 154 && t.y <= 194;
          const hitX = Math.abs(t.x - playerX) <= 32;
          if (hitY && hitX) {
            if (t.kind === 'draft') {
              warmth = Math.max(5, warmth - 9);
              frostFlash = 0.45;
              if (neighborActive > 0) neighborBonusGiven = true; // cancel bonus if hit by draft
              audioSystem.playSfx('sfx_miss', 1.0, 0.65);
              pops.push({ x: t.x, y: 150, text: 'СКВОЗНЯК! -9%', color: '#8cd4ff', life: 0.9 });
            } else {
              const gain = t.kind === 'scarf' ? 15 : t.kind === 'tea' ? 14 : 12;
              warmth = Math.min(100, warmth + gain);
              audioSystem.playSfx('sfx_catch', t.kind === 'scarf' ? 1.15 : 1.0, 0.7);
              pops.push({
                x: t.x,
                y: 150,
                text: `+${gain}% ТЕПЛА!`,
                color: '#ffe078',
                life: 0.9,
              });
            }
            updateHud();
            continue;
          }
          if (t.y < H + 20) {
            surviving.push(t);
          }
        }
        tokens = surviving;

        for (const p of pops) {
          p.y -= dt * 24;
          p.life -= dt;
        }
        pops = pops.filter((p) => p.life > 0);

        drawScene();

        if (warmth >= 100) {
          this.stopLoop();
          awaitingStart = true;
          audioSystem.playSfx('sfx_notice', 1.05, 0.85);
          showModal(
            '100% ТЕПЛА И УЮТА!',
            'Сквозняк больше не страшен — в обнимку в подъезде стало теплее, чем в любом классе.',
            'Можно закрыть глаза и подремать…',
            'ПРОДОЛЖИТЬ'
          );
          return;
        }

        this.rafId = window.requestAnimationFrame(step);
      };

      const startRound = () => {
        resetRound();
        awaitingStart = false;
        modal.classList.add('hidden');
        this.running = true;
        lastTs = 0;
        audioSystem.playSfx('sfx_select', 1.0, 0.7);
        this.rafId = window.requestAnimationFrame(step);
      };

      const onModalClick = () => {
        if (warmth >= 100) {
          finishGame();
        } else {
          startRound();
        }
      };

      const onKeyDown = (ev: KeyboardEvent) => {
        if (awaitingStart && (ev.code === 'Space' || ev.code === 'Enter' || ev.code === 'KeyE')) {
          ev.preventDefault();
          onModalClick();
          return;
        }
        if (ev.code === 'ArrowLeft' || ev.code === 'KeyA') {
          ev.preventDefault();
          moveLane(-1);
        } else if (ev.code === 'ArrowRight' || ev.code === 'KeyD') {
          ev.preventDefault();
          moveLane(1);
        }
      };

      const onLeft = (ev: Event) => {
        ev.preventDefault();
        moveLane(-1);
      };
      const onRight = (ev: Event) => {
        ev.preventDefault();
        moveLane(1);
      };

      const onCanvasPointer = (ev: PointerEvent) => {
        if (awaitingStart) return;
        const rect = canvas.getBoundingClientRect();
        const relX = (ev.clientX - rect.left) / Math.max(1, rect.width);
        lane = relX < 0.34 ? 0 : relX < 0.67 ? 1 : 2;
      };

      modalBtn.addEventListener('click', onModalClick);
      window.addEventListener('keydown', onKeyDown);
      leftBtn?.addEventListener('pointerdown', onLeft);
      rightBtn?.addEventListener('pointerdown', onRight);
      canvas.addEventListener('pointerdown', onCanvasPointer);

      this.cleanupListeners = () => {
        modalBtn.removeEventListener('click', onModalClick);
        window.removeEventListener('keydown', onKeyDown);
        leftBtn?.removeEventListener('pointerdown', onLeft);
        rightBtn?.removeEventListener('pointerdown', onRight);
        canvas.removeEventListener('pointerdown', onCanvasPointer);
      };

      resetRound();
      drawScene();
      overlay.classList.remove('hidden');
      showModal(
        'УЮТ В ЗИМНЕМ ПОДЪЕЗДЕ',
        'На улице мороз! Лови горячий чай (☕), объятия (♥) и тёплые огоньки (★), уворачиваясь от холодных сквозняков (❄). Набери 100% тепла!',
        'Управление: ← / → (A / D) или тап по полосе',
        'НАЧАТЬ!'
      );
    });
  }
}
