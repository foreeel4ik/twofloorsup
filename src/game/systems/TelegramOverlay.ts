import Phaser from 'phaser';
import type { TelegramMessage } from '../data/narrative';
import { audioSystem } from './AudioSystem';

export interface TelegramSequenceOptions {
  dateBadge: string;
  contactName: string;
  contactStatus: string;
  avatarKey?: string;
  messages: TelegramMessage[];
  holdAfterLastMs?: number;
  isCancelled?: () => boolean;
}

/**
 * Razor-sharp retro 8-bit styled Telegram phone overlay rendered in native DOM DPI
 * right over the live Phaser bedroom scene.
 */
export class TelegramOverlay {
  private scene: Phaser.Scene;
  private activeTimers: Phaser.Time.TimerEvent[] = [];
  private closed = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public close(): void {
    this.closed = true;
    for (const t of this.activeTimers) {
      t.remove(false);
    }
    this.activeTimers = [];

    const overlay = document.getElementById('telegram-overlay');
    const feed = document.getElementById('tg-feed');
    if (overlay) {
      overlay.classList.remove('visible');
      overlay.classList.add('hidden');
    }
    if (feed) {
      feed.innerHTML = '';
    }
  }

  private wait(ms: number, isCancelled?: () => boolean): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      if (this.closed || isCancelled?.()) {
        resolve(false);
        return;
      }
      const t = this.scene.time.delayedCall(ms, () => {
        resolve(!this.closed && !isCancelled?.());
      });
      this.activeTimers.push(t);
    });
  }

  public async playSequence(opts: TelegramSequenceOptions): Promise<void> {
    this.close();
    this.closed = false;

    const overlay = document.getElementById('telegram-overlay');
    const avatarEl = document.getElementById('tg-avatar') as HTMLImageElement | null;
    const nameEl = document.getElementById('tg-name');
    const statusEl = document.getElementById('tg-status');
    const dateEl = document.getElementById('tg-date-pill');
    const feedEl = document.getElementById('tg-feed');

    if (!overlay || !feedEl) return;

    if (nameEl) nameEl.textContent = opts.contactName;
    if (statusEl) statusEl.textContent = opts.contactStatus;
    if (dateEl) dateEl.textContent = opts.dateBadge;
    if (avatarEl) {
      const avKey = opts.avatarKey ?? 'portrait_girlfriend_ch01';
      avatarEl.src = this.scene.textures.exists(avKey)
        ? this.scene.textures.getBase64(avKey)
        : 'assets/characters/girlfriend/portrait_first_meeting.png';
      avatarEl.alt = opts.contactName;
    }

    feedEl.innerHTML = '';
    overlay.classList.remove('hidden');
    // Force reflow so fade transition animates smoothly
    void overlay.offsetWidth;
    overlay.classList.add('visible');

    if (!(await this.wait(420, opts.isCancelled))) return;

    for (const msg of opts.messages) {
      if (!(await this.wait(msg.delayBeforeMs ?? 750, opts.isCancelled))) return;

      const isMe = msg.sender === 'me';
      const row = document.createElement('div');
      row.className = `tg-msg-row ${isMe ? 'me' : 'ayla'}`;

      if (msg.stickerKey) {
        const wrap = document.createElement('div');
        wrap.className = 'tg-sticker-wrap';

        const img = document.createElement('img');
        img.className = 'tg-sticker-img';
        img.src = this.scene.textures.exists(msg.stickerKey)
          ? this.scene.textures.getBase64(msg.stickerKey)
          : 'assets/ui/yapi_sticker.png';
        img.alt = 'япи.';

        const timeTag = document.createElement('span');
        timeTag.className = 'tg-sticker-time';
        timeTag.textContent = msg.time;

        wrap.appendChild(img);
        wrap.appendChild(timeTag);
        row.appendChild(wrap);
      } else {
        const bubble = document.createElement('div');
        bubble.className = 'tg-bubble';

        if (msg.replyTo) {
          const reply = document.createElement('div');
          reply.className = 'tg-reply';
          reply.textContent = msg.replyTo;
          bubble.appendChild(reply);
        }

        if (msg.voiceDuration) {
          const voice = document.createElement('div');
          voice.className = 'tg-voice';
          voice.textContent = `▶  ılıllıılıllı  ${msg.voiceDuration}`;
          bubble.appendChild(voice);
        } else if (msg.text) {
          const textDiv = document.createElement('div');
          textDiv.textContent = msg.text;
          bubble.appendChild(textDiv);
        }

        const meta = document.createElement('div');
        meta.className = 'tg-meta';
        meta.textContent = isMe ? `${msg.time} ✓✓` : msg.time;
        bubble.appendChild(meta);

        row.appendChild(bubble);

        if (msg.reaction) {
          const react = document.createElement('div');
          react.className = 'tg-reaction';
          react.textContent = msg.reaction;
          row.appendChild(react);
        }
      }

      feedEl.appendChild(row);
      audioSystem.playSfx(isMe ? 'sfx_msg_send' : 'sfx_msg_recv', 1.0, 0.55);

      requestAnimationFrame(() => {
        row.classList.add('show');
        feedEl.scrollTo({ top: feedEl.scrollHeight, behavior: 'smooth' });
      });
    }

    if (!(await this.wait(opts.holdAfterLastMs ?? 2500, opts.isCancelled))) return;

    overlay.classList.remove('visible');
    await this.wait(380, opts.isCancelled);
    this.close();
  }
}
