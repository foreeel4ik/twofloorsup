import Phaser from 'phaser';
import { CHAPTER_02_NARRATIVE } from '../data/chapter02Narrative';
import { mobileControls } from '../../ui/MobileControls';
import { audioSystem } from './AudioSystem';
import { saveSystem } from './SaveSystem';

interface FallingItem {
  x: number;
  y: number;
  vy: number;
  vx: number;
  kind: 'panda' | 'gold' | 'pillow';
  rot: number;
  vrot: number;
}

interface FloatingPop {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const STAGE_W = 360;
const STAGE_H = 220;
const TARGET_SCORE = 10;
const MAX_LIVES = 3;

/**
 * Original 8-bit Miniso single-player arcade mini-game ("ОХОТА НА ПАНДУ")
 * + Retro Polaroid photo viewer for the iconic Miniso Panda Photo.
 * Supports keyboard (Arrows / A-D / Russian Ф-В), pointer/touch drag, and on-screen buttons.
 */
export class PandaMinigame {
  private scene: Phaser.Scene;
  private rafId?: number;
  private active = false;
  private cleanupFns: Array<() => void> = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.closeAll();
    });
  }

  public closeAll(): void {
    this.active = false;
    if (this.rafId !== undefined) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = undefined;
    }
    for (const fn of this.cleanupFns) {
      fn();
    }
    this.cleanupFns = [];
    document.getElementById('panda-game-overlay')?.classList.add('hidden');
    document.getElementById('polaroid-overlay')?.classList.add('hidden');
    mobileControls.setDialogueMode(false);
    mobileControls.setModalHidden(false);
  }

  private loadTextureImage(textureKey: string): Promise<HTMLImageElement | null> {
    if (!this.scene.textures.exists(textureKey)) return Promise.resolve(null);
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = this.scene.textures.getBase64(textureKey);
    });
  }

  public async play(): Promise<number> {
    this.closeAll();
    this.active = true;
    mobileControls.setModalHidden(true);

    const ui = CHAPTER_02_NARRATIVE.pandaGameUi;
    const overlay = document.getElementById('panda-game-overlay');
    const titleEl = document.getElementById('panda-title');
    const scoreEl = document.getElementById('panda-score');
    const comboEl = document.getElementById('panda-combo');
    const livesEl = document.getElementById('panda-lives');
    const canvas = document.getElementById('panda-canvas') as HTMLCanvasElement | null;
    const modal = document.getElementById('panda-modal');
    const modalTitle = document.getElementById('panda-modal-title');
    const modalDesc = document.getElementById('panda-modal-desc');
    const modalHint = document.getElementById('panda-modal-hint');
    const modalBtn = document.getElementById('panda-modal-btn') as HTMLButtonElement | null;
    const leftBtn = document.getElementById('panda-left-btn');
    const rightBtn = document.getElementById('panda-right-btn');
    const footerHint = document.getElementById('panda-footer-hint');

    if (!overlay || !canvas || !modal || !modalBtn) {
      this.closeAll();
      return TARGET_SCORE;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      this.closeAll();
      return TARGET_SCORE;
    }
    ctx.imageSmoothingEnabled = false;

    const [imgPanda, imgGold, imgPillow] = await Promise.all([
      this.loadTextureImage('panda_plush'),
      this.loadTextureImage('panda_gold'),
      this.loadTextureImage('neck_pillow'),
    ]);

    if (titleEl) titleEl.textContent = ui.title;
    if (footerHint) footerHint.textContent = ui.goalLabel;
    overlay.classList.remove('hidden');

    return new Promise<number>((resolve) => {
      let state: 'intro' | 'playing' | 'won' | 'lost' = 'intro';
      let score = 0;
      let lives = MAX_LIVES;
      let streak = 0;
      let playerX = STAGE_W / 2;
      const basketW = 54;
      const basketY = STAGE_H - 28;
      let items: FallingItem[] = [];
      let pops: FloatingPop[] = [];
      let spawnTimer = 0;
      let elapsed = 0;
      let shakeTimer = 0;
      let lastTs = performance.now();

      const keys = { left: false, right: false };
      let pointerTargetX: number | null = null;

      const updateHud = () => {
        if (scoreEl) scoreEl.textContent = `ПАНДЫ: ${score} / ${TARGET_SCORE}`;
        if (livesEl) livesEl.textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, MAX_LIVES - lives));
        if (comboEl) {
          comboEl.classList.toggle('hidden', streak < 3);
        }
      };

      const showModal = (t: string, d: string, h: string, btnLabel: string) => {
        if (modalTitle) modalTitle.textContent = t;
        if (modalDesc) modalDesc.textContent = d;
        if (modalHint) modalHint.textContent = h;
        modalBtn.textContent = btnLabel;
        modal.classList.remove('hidden');
      };

      const startRound = () => {
        audioSystem.playSfx('sfx_select');
        score = 0;
        lives = MAX_LIVES;
        streak = 0;
        playerX = STAGE_W / 2;
        items = [];
        pops = [];
        spawnTimer = 0.25;
        elapsed = 0;
        shakeTimer = 0;
        state = 'playing';
        modal.classList.add('hidden');
        updateHud();
      };

      const finishWin = () => {
        this.closeAll();
        resolve(score);
      };

      const onModalClick = () => {
        if (state === 'intro' || state === 'lost') {
          startRound();
        } else if (state === 'won') {
          audioSystem.playSfx('sfx_select');
          finishWin();
        }
      };

      const onKeyDown = (e: KeyboardEvent) => {
        if (!this.active) return;
        const k = e.key.toLowerCase();
        if (k === 'arrowleft' || k === 'a' || k === 'ф') {
          keys.left = true;
          pointerTargetX = null;
        } else if (k === 'arrowright' || k === 'd' || k === 'в') {
          keys.right = true;
          pointerTargetX = null;
        } else if ((k === 'enter' || k === ' ') && state !== 'playing') {
          e.preventDefault();
          onModalClick();
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        if (k === 'arrowleft' || k === 'a' || k === 'ф') keys.left = false;
        if (k === 'arrowright' || k === 'd' || k === 'в') keys.right = false;
      };

      const setPointerFromEvent = (clientX: number) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width) return;
        const rel = ((clientX - rect.left) / rect.width) * STAGE_W;
        pointerTargetX = Math.max(basketW / 2 + 6, Math.min(STAGE_W - basketW / 2 - 6, rel));
      };

      const onPointerDown = (e: PointerEvent) => {
        if (state !== 'playing') return;
        setPointerFromEvent(e.clientX);
      };
      const onPointerMove = (e: PointerEvent) => {
        if (state !== 'playing') return;
        if (e.buttons > 0 || e.pointerType === 'touch') {
          setPointerFromEvent(e.clientX);
        }
      };
      const onPointerUp = () => {
        pointerTargetX = null;
      };

      const bindDirBtn = (btn: HTMLElement | null, dir: 'left' | 'right') => {
        if (!btn) return;
        const down = (e: Event) => {
          e.preventDefault();
          keys[dir] = true;
          pointerTargetX = null;
          btn.classList.add('pressed');
        };
        const up = () => {
          keys[dir] = false;
          btn.classList.remove('pressed');
        };
        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointerleave', up);
        btn.addEventListener('pointercancel', up);
        this.cleanupFns.push(() => {
          btn.removeEventListener('pointerdown', down);
          btn.removeEventListener('pointerup', up);
          btn.removeEventListener('pointerleave', up);
          btn.removeEventListener('pointercancel', up);
        });
      };

      modalBtn.addEventListener('click', onModalClick);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      bindDirBtn(leftBtn, 'left');
      bindDirBtn(rightBtn, 'right');

      this.cleanupFns.push(() => {
        modalBtn.removeEventListener('click', onModalClick);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
      });

      updateHud();
      showModal(ui.title, ui.subtitle, ui.controlsHint, ui.startBtn);

      const spawnItem = () => {
        const roll = Math.random();
        // ~54% regular panda, ~14% golden panda (+2), ~32% neck pillow obstacle
        const kind: FallingItem['kind'] =
          roll < 0.54 ? 'panda' : roll < 0.68 ? 'gold' : 'pillow';
        const speedBoost = Math.min(55, elapsed * 1.8);
        const vy =
          kind === 'gold'
            ? 112 + speedBoost
            : kind === 'pillow'
              ? 88 + speedBoost * 0.9 + Math.random() * 24
              : 78 + speedBoost * 0.8 + Math.random() * 22;
        items.push({
          x: 24 + Math.random() * (STAGE_W - 48),
          y: -18,
          vy,
          vx: (Math.random() - 0.5) * (kind === 'gold' ? 28 : 14),
          kind,
          rot: 0,
          vrot: kind === 'pillow' ? (Math.random() < 0.5 ? -2.2 : 2.2) : (Math.random() - 0.5) * 0.8,
        });
      };

      const drawBackdrop = () => {
        // Warm pastel Miniso store shelves backdrop
        ctx.fillStyle = '#f5ebe6';
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
        // Miniso red top stripe
        ctx.fillStyle = '#e63946';
        ctx.fillRect(0, 0, STAGE_W, 8);
        // Soft shelf lines
        ctx.fillStyle = '#e3d3cc';
        for (const sy of [52, 108, 164]) {
          ctx.fillRect(10, sy, STAGE_W - 20, 4);
        }
        // Subtle background silhouette blocks of store items
        ctx.fillStyle = '#ebd9d2';
        for (let sx = 24; sx < STAGE_W - 24; sx += 46) {
          ctx.fillRect(sx, 28, 22, 24);
          ctx.fillRect(sx + 10, 84, 22, 24);
          ctx.fillRect(sx, 140, 22, 24);
        }
        // Floor band
        ctx.fillStyle = '#d9c2ae';
        ctx.fillRect(0, STAGE_H - 18, STAGE_W, 18);
        ctx.fillStyle = '#bfa690';
        ctx.fillRect(0, STAGE_H - 18, STAGE_W, 2);
      };

      const drawBasket = () => {
        const bx = Math.round(playerX - basketW / 2);
        const by = basketY;
        const isCombo = streak >= 3;

        // Ground shadow
        ctx.fillStyle = 'rgba(20, 18, 28, 0.22)';
        ctx.fillRect(bx + 4, by + 18, basketW - 8, 4);

        // Miniso crisp white-and-red shopping basket!
        ctx.fillStyle = isCombo ? '#ffd166' : '#e63946';
        ctx.fillRect(bx - 2, by - 2, basketW + 4, 20);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx, by, basketW, 16);
        ctx.fillStyle = '#e63946';
        ctx.fillRect(bx, by, basketW, 4);
        // Basket grid slits
        ctx.fillStyle = '#dfd3cf';
        for (let sx = bx + 6; sx < bx + basketW - 6; sx += 9) {
          ctx.fillRect(sx, by + 7, 4, 6);
        }
        // Cute mini "MINISO" tag in center
        ctx.fillStyle = '#e63946';
        ctx.fillRect(Math.round(playerX - 10), by + 6, 20, 7);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(playerX - 7), by + 9, 14, 2);
      };

      const loop = (now: number) => {
        if (!this.active) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;

        if (state === 'playing') {
          elapsed += dt;
          if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

          const moveSpeed = 245;
          if (keys.left) playerX -= moveSpeed * dt;
          if (keys.right) playerX += moveSpeed * dt;
          if (pointerTargetX !== null) {
            const diff = pointerTargetX - playerX;
            playerX += Math.sign(diff) * Math.min(Math.abs(diff), 420 * dt);
          }
          playerX = Math.max(basketW / 2 + 6, Math.min(STAGE_W - basketW / 2 - 6, playerX));

          spawnTimer -= dt;
          if (spawnTimer <= 0) {
            spawnItem();
            const interval = Math.max(0.46, 0.92 - elapsed * 0.012);
            spawnTimer = interval;
          }

          for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i];
            it.y += it.vy * dt;
            it.x += it.vx * dt;
            it.rot += it.vrot * dt;
            if (it.x < 16 || it.x > STAGE_W - 16) {
              it.vx *= -1;
              it.x = Math.max(16, Math.min(STAGE_W - 16, it.x));
            }

            // Catch collision with basket
            const hitY = it.y >= basketY - 12 && it.y <= basketY + 14;
            const hitX = Math.abs(it.x - playerX) <= basketW / 2 + 8;
            if (hitY && hitX) {
              items.splice(i, 1);
              if (it.kind === 'pillow') {
                lives -= 1;
                streak = 0;
                shakeTimer = 0.25;
                audioSystem.playSfx('sfx_miss', 1.0, 0.9);
                pops.push({ x: it.x, y: basketY - 10, text: 'ПОДУШКА! -♥', color: '#e63946', life: 0.75 });
                updateHud();
                if (lives <= 0) {
                  state = 'lost';
                  showModal(ui.loseTitle, ui.loseDesc, ui.controlsHint, ui.retryBtn);
                }
              } else {
                streak += 1;
                const basePts = it.kind === 'gold' ? 2 : 1;
                const pts = streak >= 4 && it.kind === 'gold' ? 3 : basePts;
                score = Math.min(TARGET_SCORE, score + pts);
                audioSystem.playSfx('sfx_catch', it.kind === 'gold' ? 1.2 : 1.0, 0.85);
                pops.push({
                  x: it.x,
                  y: basketY - 10,
                  text: it.kind === 'gold' ? `+${pts} ЗОЛОТАЯ!` : `+${pts}`,
                  color: it.kind === 'gold' ? '#c98512' : '#2a8f54',
                  life: 0.65,
                });
                updateHud();
                if (score >= TARGET_SCORE) {
                  state = 'won';
                  const best = saveSystem.recordPandaScore(score + lives * 2);
                  audioSystem.playSfx('sfx_notice', 1.15, 0.9);
                  showModal(
                    ui.winTitle,
                    `${ui.winDesc} (Рекорд: ${best})`,
                    'Нажми, чтобы Айла сделала фото!',
                    ui.continueBtn
                  );
                }
              }
              continue;
            }

            if (it.y > STAGE_H + 20) {
              if (it.kind !== 'pillow') {
                streak = 0;
                updateHud();
              }
              items.splice(i, 1);
            }
          }

          for (let i = pops.length - 1; i >= 0; i--) {
            pops[i].y -= 28 * dt;
            pops[i].life -= dt;
            if (pops[i].life <= 0) pops.splice(i, 1);
          }
        }

        // Render frame
        ctx.save();
        if (shakeTimer > 0) {
          ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 5);
        }
        drawBackdrop();

        for (const it of items) {
          const spr = it.kind === 'gold' ? imgGold : it.kind === 'pillow' ? imgPillow : imgPanda;
          ctx.save();
          ctx.translate(Math.round(it.x), Math.round(it.y));
          ctx.rotate(it.rot * 0.25);
          if (spr) {
            ctx.drawImage(spr, -14, -14, 28, 28);
          } else {
            ctx.fillStyle = it.kind === 'pillow' ? '#e64c5c' : '#ffffff';
            ctx.fillRect(-10, -10, 20, 20);
          }
          ctx.restore();
        }

        drawBasket();

        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        for (const pop of pops) {
          ctx.globalAlpha = Math.max(0, Math.min(1, pop.life * 1.6));
          ctx.fillStyle = '#141620';
          ctx.fillText(pop.text, Math.round(pop.x) + 1, Math.round(pop.y) + 1);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, Math.round(pop.x), Math.round(pop.y));
        }
        ctx.globalAlpha = 1;
        ctx.restore();

        this.rafId = window.requestAnimationFrame(loop);
      };

      this.rafId = window.requestAnimationFrame(loop);
    });
  }

  /**
   * Displays the crisp retro Polaroid photograph snapped by Ayla in Miniso!
   */
  public showPolaroidPhoto(textureKey: string, caption: string, subcaption: string, closeLabel: string): Promise<void> {
    mobileControls.setDialogueMode(true);
    const overlay = document.getElementById('polaroid-overlay');
    const imgEl = document.getElementById('polaroid-img') as HTMLImageElement | null;
    const capEl = document.getElementById('polaroid-caption');
    const subEl = document.getElementById('polaroid-subcaption');
    const closeBtn = document.getElementById('polaroid-close') as HTMLButtonElement | null;

    if (!overlay || !imgEl || !closeBtn) {
      mobileControls.setDialogueMode(false);
      return Promise.resolve();
    }

    if (this.scene.textures.exists(textureKey)) {
      imgEl.src = this.scene.textures.getBase64(textureKey);
    }
    if (capEl) capEl.textContent = caption;
    if (subEl) subEl.textContent = subcaption;
    closeBtn.textContent = closeLabel;
    overlay.classList.remove('hidden');

    return new Promise<void>((resolve) => {
      const done = () => {
        audioSystem.playSfx('sfx_select');
        closeBtn.removeEventListener('click', done);
        window.removeEventListener('keydown', onKey);
        overlay.classList.add('hidden');
        mobileControls.setDialogueMode(false);
        resolve();
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape' || e.key.toLowerCase() === 'e') {
          e.preventDefault();
          done();
        }
      };
      closeBtn.addEventListener('click', done);
      window.addEventListener('keydown', onKey);
    });
  }
}
