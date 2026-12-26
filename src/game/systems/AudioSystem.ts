import { Howl, Howler } from 'howler';
import { saveSystem } from './SaveSystem';

export type BgmKey = 'bgm_menu' | 'bgm_street' | 'bgm_anticafe' | 'bgm_first_sight' | 'bgm_mall';
export type SfxKey =
  | 'sfx_step'
  | 'sfx_stair'
  | 'sfx_door'
  | 'sfx_blip'
  | 'sfx_select'
  | 'sfx_notice'
  | 'sfx_msg_send'
  | 'sfx_msg_recv'
  | 'sfx_buzzer'
  | 'sfx_camera'
  | 'sfx_catch'
  | 'sfx_miss'
  | 'sfx_crowd_gasp'
  | 'sfx_cinema_dim';

const BGM_FILES: Record<BgmKey, string> = {
  bgm_menu: 'assets/audio/bgm_menu.wav',
  bgm_street: 'assets/audio/bgm_street.wav',
  bgm_anticafe: 'assets/audio/bgm_anticafe.wav',
  bgm_first_sight: 'assets/audio/bgm_first_sight.wav',
  bgm_mall: 'assets/audio/bgm_mall.wav',
};

const SFX_FILES: Record<SfxKey, string> = {
  sfx_step: 'assets/audio/sfx_step.wav',
  sfx_stair: 'assets/audio/sfx_stair.wav',
  sfx_door: 'assets/audio/sfx_door.wav',
  sfx_blip: 'assets/audio/sfx_blip.wav',
  sfx_select: 'assets/audio/sfx_select.wav',
  sfx_notice: 'assets/audio/sfx_notice.wav',
  sfx_msg_send: 'assets/audio/sfx_msg_send.wav',
  sfx_msg_recv: 'assets/audio/sfx_msg_recv.wav',
  sfx_buzzer: 'assets/audio/sfx_buzzer.wav',
  sfx_camera: 'assets/audio/sfx_camera.wav',
  sfx_catch: 'assets/audio/sfx_catch.wav',
  sfx_miss: 'assets/audio/sfx_miss.wav',
  sfx_crowd_gasp: 'assets/audio/sfx_crowd_gasp.wav',
  sfx_cinema_dim: 'assets/audio/sfx_cinema_dim.wav',
};

class AudioSystemManager {
  private bgms = new Map<BgmKey, Howl>();
  private sfxs = new Map<SfxKey, Howl>();
  private currentBgmKey: BgmKey | null = null;
  private initialized = false;
  private muted = false;
  private bgmVolume = 0.42;
  private sfxVolume = 0.52;

  public init(): void {
    if (this.initialized) return;
    this.initialized = true;
    this.muted = saveSystem.load().muted;
    Howler.mute(this.muted);

    (Object.keys(BGM_FILES) as BgmKey[]).forEach((key) => {
      this.bgms.set(
        key,
        new Howl({
          src: [BGM_FILES[key]],
          loop: true,
          volume: 0,
          preload: true,
        })
      );
    });

    (Object.keys(SFX_FILES) as SfxKey[]).forEach((key) => {
      this.sfxs.set(
        key,
        new Howl({
          src: [SFX_FILES[key]],
          loop: false,
          volume: this.sfxVolume,
          preload: true,
        })
      );
    });
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    Howler.mute(this.muted);
    saveSystem.save({ muted: this.muted });
    return this.muted;
  }

  public playBgm(key: BgmKey, fadeMs = 900, targetVolume = this.bgmVolume): void {
    this.init();
    if (this.currentBgmKey === key) {
      const existing = this.bgms.get(key);
      if (existing && !existing.playing()) {
        existing.volume(targetVolume);
        existing.play();
      }
      return;
    }

    if (this.currentBgmKey) {
      const prevKey = this.currentBgmKey;
      const prev = this.bgms.get(prevKey);
      if (prev && prev.playing()) {
        prev.fade(prev.volume(), 0, fadeMs);
        window.setTimeout(() => {
          if (this.currentBgmKey !== prevKey) {
            prev.stop();
          }
        }, fadeMs + 60);
      }
    }

    const next = this.bgms.get(key);
    this.currentBgmKey = key;
    if (!next) return;

    next.stop();
    next.volume(0);
    next.play();
    next.fade(0, targetVolume, fadeMs);
  }

  public stopBgm(fadeMs = 500): void {
    if (!this.currentBgmKey) return;
    const prevKey = this.currentBgmKey;
    const prev = this.bgms.get(prevKey);
    this.currentBgmKey = null;
    if (prev && prev.playing()) {
      prev.fade(prev.volume(), 0, fadeMs);
      window.setTimeout(() => {
        if (this.currentBgmKey !== prevKey) {
          prev.stop();
        }
      }, fadeMs + 60);
    }
  }

  public playSfx(key: SfxKey, rate = 1.0, volumeScale = 1.0): void {
    this.init();
    if (this.muted) return;
    const sound = this.sfxs.get(key);
    if (!sound) return;
    const id = sound.play();
    sound.rate(rate, id);
    sound.volume(this.sfxVolume * volumeScale, id);
  }
}

export const audioSystem = new AudioSystemManager();
