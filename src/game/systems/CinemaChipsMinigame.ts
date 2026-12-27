import { audioSystem } from './AudioSystem';
import { mobileControls } from '../../ui/MobileControls';

type RafaState = 'watching' | 'warning' | 'looking';

interface PopText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

/**
 * CHAPTER 03 MINI-GAME — «ТИХИЙ ХРУСТ В ЗАЛЕ FNAF»
 * Feed each other chips during the FNAF movie while Rafa (in Freddy ears) is watching the screen!
 * Stop crunching whenever Rafa gets suspicious (?) and turns around (!).
 * Goal: 8 crispy chip passes (2 points for hitting the warm sweet spot!).
 */
export class CinemaChipsMinigame {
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
      const TARGET = 8;

      mobileControls.setModalHidden(true);
      if (titleEl) titleEl.textContent = 'МИНИ-ИГРА: ТИХИЙ ХРУСТ (FNAF)';
      leftBtn?.classList.add('hidden');
      rightBtn?.classList.add('hidden');
      footerHint?.classList.add('hidden');
      if (actionBtn) {
        actionBtn.classList.remove('hidden');
        actionBtn.textContent = '🍟 ДАТЬ ЧИПСИНУ! (ПРОБЕЛ / ТАП)';
      }

      let score = 0;
      let lives = 3;
      let rafaState: RafaState = 'watching';
      let rafaTimer = 2.4;
      let cursorPos = 0.5; // 0..1 timing bar
      let cursorDir = 1;
      let feedAnim = 0; // > 0 when passing a chip
      let caughtFlash = 0;
      let screenFlicker = 0;
      let finished = false;
      let awaitingStart = true;
      let pops: PopText[] = [];
      let lastTs = 0;

      const updateHud = () => {
        if (statA) statA.textContent = `ЧИПСЫ: ${score} / ${TARGET}`;
        if (statB) statB.textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives));
      };

      const showModal = (title: string, desc: string, hint: string, btnText: string) => {
        if (modalTitle) modalTitle.textContent = title;
        if (modalDesc) modalDesc.textContent = desc;
        if (modalHint) modalHint.textContent = hint;
        modalBtn.textContent = btnText;
        modal.classList.remove('hidden');
      };

      const resetRound = () => {
        score = 0;
        lives = 3;
        rafaState = 'watching';
        rafaTimer = 2.3;
        cursorPos = 0.2;
        cursorDir = 1;
        feedAnim = 0;
        caughtFlash = 0;
        pops = [];
        updateHud();
      };

      const finishGame = () => {
        if (finished) return;
        finished = true;
        this.closeAll();
        resolve();
      };

      const triggerPassChip = () => {
        if (!this.running || awaitingStart) return;

        if (rafaState === 'looking') {
          // Caught by Rafa!
          lives -= 1;
          caughtFlash = 0.55;
          audioSystem.playSfx('sfx_miss', 0.95, 0.78);
          pops.push({
            x: 110,
            y: 96,
            text: 'РАФА: ОПА!! ВЫ ЧЁ ТАМ?!',
            color: '#ff6b81',
            life: 1.25,
          });
          updateHud();

          if (lives <= 0) {
            this.stopLoop();
            awaitingStart = true;
            showModal(
              'РАФА СПАЛИЛ ВАС!',
              'Ничего страшного — попробуй ещё раз, когда Рафа снова отвернётся к экрану!',
              'Жми ПРОБЕЛ / E или кнопку, пока над Рафой нет «!»',
              'ЕЩЁ РАЗ'
            );
          }
          return;
        }

        // Safe pass! Check if inside golden center sweet spot (0.36..0.64)
        const perfect = cursorPos >= 0.36 && cursorPos <= 0.64;
        const pts = perfect ? 2 : 1;
        score = Math.min(TARGET, score + pts);
        feedAnim = 0.45;
        audioSystem.playSfx('sfx_catch', perfect ? 1.15 : 0.98, 0.72);
        pops.push({
          x: 222,
          y: 100,
          text: perfect ? 'ИДЕАЛЬНЫЙ ХРУСТ! +2' : 'ХРУМ! +1',
          color: perfect ? '#ffd966' : '#9ef5b8',
          life: 0.95,
        });
        updateHud();

        if (score >= TARGET) {
          this.stopLoop();
          awaitingStart = true;
          audioSystem.playSfx('sfx_notice', 1.05, 0.8);
          showModal(
            'ОТЛИЧНО!',
            'Вы накормили друг друга чипсами прямо в темноте зала — и Рафа так ничего и не понял!',
            'Фильм FNAF продолжается…',
            'ПРОДОЛЖИТЬ'
          );
        }
      };

      const drawScene = () => {
        // Dark cinema backdrop
        ctx.fillStyle = '#0b0916';
        ctx.fillRect(0, 0, W, H);

        // Flickering FNAF Cinema Screen at top!
        const pulse = 0.5 + 0.5 * Math.sin(screenFlicker * 4.5);
        ctx.fillStyle = '#19142b';
        ctx.fillRect(36, 8, 288, 56);
        ctx.fillStyle = pulse > 0.5 ? '#2d214a' : '#241b3d';
        ctx.fillRect(42, 12, 276, 48);

        // Mini Freddy silhouette on the glowing screen
        ctx.fillStyle = '#6e4526';
        ctx.fillRect(166, 22, 28, 24);
        ctx.fillRect(160, 18, 8, 8);
        ctx.fillRect(192, 18, 8, 8);
        ctx.fillStyle = '#12121a';
        ctx.fillRect(172, 13, 16, 8);
        ctx.fillStyle = '#ffe866';
        ctx.fillRect(172, 30, 5, 4);
        ctx.fillRect(183, 30, 5, 4);

        ctx.fillStyle = '#e2c799';
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('FIVE NIGHTS AT FREDDY’S', W / 2, 56);

        // Red cinema row seats
        for (const sx of [72, 184, 244]) {
          ctx.fillStyle = '#6e192d';
          ctx.fillRect(sx - 24, 122, 48, 42);
          ctx.fillStyle = '#94243d';
          ctx.fillRect(sx - 20, 126, 40, 34);
        }

        // --- RAFA (Left seat, Freddy ears!) ---
        const rx = 72;
        const ry = 104;
        // Brown Freddy hoodie
        ctx.fillStyle = '#6e4526';
        ctx.fillRect(rx - 15, ry + 20, 30, 32);
        // Bear ears + mini top hat
        ctx.fillStyle = '#59361c';
        ctx.fillRect(rx - 14, ry - 4, 8, 8);
        ctx.fillRect(rx + 6, ry - 4, 8, 8);
        ctx.fillStyle = '#12121a';
        ctx.fillRect(rx - 7, ry - 10, 14, 9);
        // Head
        ctx.fillStyle = '#e3b28e';
        ctx.fillRect(rx - 11, ry, 22, 20);
        ctx.fillStyle = '#261b17';
        ctx.fillRect(rx - 11, ry - 1, 22, 8);

        if (rafaState === 'looking') {
          // Turned RIGHT staring straight at you!
          ctx.fillStyle = '#12121a';
          ctx.fillRect(rx + 1, ry + 9, 4, 4);
          ctx.fillRect(rx + 7, ry + 9, 4, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(rx + 2, ry + 9, 2, 2);
          ctx.fillRect(rx + 8, ry + 9, 2, 2);
          // Danger red exclamation badge!
          ctx.fillStyle = '#ff4757';
          ctx.fillRect(rx - 22, ry - 30, 82, 17);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText('! СМОТРИТ !', rx - 16, ry - 18);
        } else if (rafaState === 'warning') {
          // Suspicious "?" — about to turn!
          ctx.fillStyle = '#12121a';
          ctx.fillRect(rx - 4, ry + 9, 3, 3);
          ctx.fillRect(rx + 3, ry + 9, 3, 3);
          ctx.fillStyle = '#ffd166';
          ctx.fillRect(rx - 18, ry - 30, 74, 17);
          ctx.fillStyle = '#12121a';
          ctx.font = 'bold 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText('? ХММ… ?', rx - 10, ry - 18);
        } else {
          // Looking UP at movie screen (back/side profile calm)
          ctx.fillStyle = '#261b17';
          ctx.fillRect(rx - 11, ry + 2, 22, 12);
          ctx.fillStyle = '#2b5944';
          ctx.fillRect(rx - 20, ry - 30, 76, 17);
          ctx.fillStyle = '#c8ffe0';
          ctx.font = 'bold 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText('СМОТРИТ КИНО', rx - 16, ry - 18);
        }

        // --- PROTAGONIST (Center seat, purple Bonnie hoodie + tall Bonnie ears!) ---
        const px = 184;
        const py = 104;
        ctx.fillStyle = '#6e3da8';
        ctx.fillRect(px - 15, py + 20, 30, 32);
        // Tall purple Bonnie ears!
        ctx.fillStyle = '#6e3da8';
        ctx.fillRect(px - 10, py - 16, 7, 16);
        ctx.fillRect(px + 3, py - 16, 7, 16);
        ctx.fillStyle = '#b584eb';
        ctx.fillRect(px - 8, py - 13, 3, 11);
        ctx.fillRect(px + 5, py - 13, 3, 11);
        // Head + hair + glasses
        ctx.fillStyle = '#d9a480';
        ctx.fillRect(px - 10, py, 20, 20);
        ctx.fillStyle = '#1a1c26';
        ctx.fillRect(px - 12, py - 2, 24, 9);
        ctx.strokeStyle = '#0f1118';
        ctx.lineWidth = 2;
        ctx.strokeRect(px - 8, py + 8, 7, 5);
        ctx.strokeRect(px + 1, py + 8, 7, 5);
        // Yellow chips bag in lap!
        ctx.fillStyle = '#e8bc35';
        ctx.fillRect(px - 6, py + 32, 16, 18);
        ctx.fillStyle = '#d93848';
        ctx.fillRect(px - 3, py + 36, 10, 5);

        // --- AYLA (Right seat, Puppet black-and-white stripes!) ---
        const ax = 244;
        const ay = 108;
        ctx.fillStyle = '#14141d';
        ctx.fillRect(ax - 14, ay + 18, 28, 30);
        // White Puppet stripes & buttons!
        ctx.fillStyle = '#f4f4f8';
        ctx.fillRect(ax - 13, ay + 24, 6, 3);
        ctx.fillRect(ax - 13, ay + 31, 6, 3);
        ctx.fillRect(ax + 7, ay + 24, 6, 3);
        ctx.fillRect(ax + 7, ay + 31, 6, 3);
        ctx.fillRect(ax - 1, ay + 24, 3, 3);
        ctx.fillRect(ax - 1, ay + 32, 3, 3);
        // Hair & face
        ctx.fillStyle = '#2b1d18';
        ctx.fillRect(ax - 12, ay - 2, 24, 22);
        ctx.fillStyle = '#f0ccb6';
        ctx.fillRect(ax - 9, ay + 2, 18, 16);
        ctx.fillStyle = '#2e1f1a';
        ctx.fillRect(ax - 11, ay - 3, 22, 8);
        ctx.fillStyle = '#17121b';
        ctx.fillRect(ax - 6, ay + 9, 3, 3);
        ctx.fillRect(ax + 3, ay + 9, 3, 3);
        ctx.fillStyle = '#e04856';
        ctx.fillRect(ax - 8, ay + 12, 2, 2);
        ctx.fillRect(ax + 6, ay + 12, 2, 2);

        // Animated crispy chip arc flying between you & Ayla when feeding!
        if (feedAnim > 0) {
          const t = 1 - feedAnim / 0.45;
          const cx = px + 14 + t * (ax - px - 22);
          const cy = py + 24 - Math.sin(t * Math.PI) * 24;
          ctx.fillStyle = '#ffd966';
          ctx.fillRect(cx - 4, cy - 3, 8, 6);
          ctx.strokeStyle = '#9c6e12';
          ctx.lineWidth = 1;
          ctx.strokeRect(cx - 4, cy - 3, 8, 6);
        }

        // --- TIMING METER BAR AT BOTTOM ---
        const barX = 48;
        const barY = 180;
        const barW = 264;
        const barH = 18;
        ctx.fillStyle = '#161b2e';
        ctx.fillRect(barX, barY, barW, barH);
        ctx.strokeStyle = '#e2c799';
        ctx.lineWidth = 2;
        ctx.strokeRect(barX, barY, barW, barH);

        // Golden sweet spot (+2 bonus!) in center
        ctx.fillStyle = rafaState === 'looking' ? 'rgba(255, 71, 87, 0.35)' : 'rgba(255, 217, 102, 0.38)';
        ctx.fillRect(barX + barW * 0.36, barY + 2, barW * 0.28, barH - 4);

        // Moving crisp indicator needle
        const needleX = barX + 4 + cursorPos * (barW - 8);
        ctx.fillStyle = rafaState === 'looking' ? '#ff4757' : '#ffffff';
        ctx.fillRect(needleX - 3, barY - 2, 6, barH + 4);

        ctx.fillStyle = '#b5c0db';
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          rafaState === 'looking' ? 'ЗАМРИ! РАФА СМОТРИТ!' : 'ПОПАДИ В ЗОЛОТУЮ ЗОНУ (+2)',
          W / 2,
          213
        );

        // Caught red flash overlay
        if (caughtFlash > 0) {
          ctx.fillStyle = `rgba(255, 71, 87, ${Math.min(0.42, caughtFlash)})`;
          ctx.fillRect(0, 0, W, H);
        }

        // Floating feedback texts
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

        screenFlicker += dt;
        if (feedAnim > 0) feedAnim = Math.max(0, feedAnim - dt);
        if (caughtFlash > 0) caughtFlash = Math.max(0, caughtFlash - dt);

        // Smooth timing bar movement
        cursorPos += cursorDir * dt * 1.15;
        if (cursorPos >= 1) {
          cursorPos = 1;
          cursorDir = -1;
        } else if (cursorPos <= 0) {
          cursorPos = 0;
          cursorDir = 1;
        }

        // Rafa state machine: watching -> warning (?) -> looking (!) -> watching
        rafaTimer -= dt;
        if (rafaTimer <= 0) {
          if (rafaState === 'watching') {
            rafaState = 'warning';
            rafaTimer = 0.72;
            audioSystem.playSfx('sfx_blip', 1.35, 0.45);
          } else if (rafaState === 'warning') {
            rafaState = 'looking';
            rafaTimer = 1.15 + Math.random() * 0.5;
            audioSystem.playSfx('sfx_notice', 0.75, 0.45);
          } else {
            rafaState = 'watching';
            rafaTimer = 2.0 + Math.random() * 1.2;
          }
        }

        for (const p of pops) {
          p.y -= dt * 24;
          p.life -= dt;
        }
        pops = pops.filter((p) => p.life > 0);

        drawScene();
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
        if (score >= TARGET) {
          finishGame();
        } else {
          startRound();
        }
      };

      const onKeyDown = (ev: KeyboardEvent) => {
        if (ev.code === 'Space' || ev.code === 'KeyE' || ev.code === 'Enter') {
          ev.preventDefault();
          if (awaitingStart) {
            onModalClick();
          } else {
            triggerPassChip();
          }
        }
      };

      const onCanvasPointer = (ev: PointerEvent) => {
        ev.preventDefault();
        if (!awaitingStart) triggerPassChip();
      };

      const onActionBtn = (ev: Event) => {
        ev.preventDefault();
        if (!awaitingStart) triggerPassChip();
      };

      modalBtn.addEventListener('click', onModalClick);
      window.addEventListener('keydown', onKeyDown);
      canvas.addEventListener('pointerdown', onCanvasPointer);
      actionBtn?.addEventListener('click', onActionBtn);

      this.cleanupListeners = () => {
        modalBtn.removeEventListener('click', onModalClick);
        window.removeEventListener('keydown', onKeyDown);
        canvas.removeEventListener('pointerdown', onCanvasPointer);
        actionBtn?.removeEventListener('click', onActionBtn);
      };

      resetRound();
      drawScene();
      overlay.classList.remove('hidden');
      showModal(
        'ТИХИЙ ХРУСТ В ЗАЛЕ FNAF',
        'Накормите друг друга чипсами (набери 8), пока Рафа смотрит на экран! Как только над ним загорится «!» — замри и не хрусти!',
        'Жми ПРОБЕЛ / E или кнопку «ДАТЬ ЧИПСИНУ!»',
        'НАЧАТЬ!'
      );
    });
  }
}
