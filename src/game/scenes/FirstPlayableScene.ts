import Phaser from 'phaser';
import {
  FONT_FAMILY,
  GAME_HEIGHT,
  GAME_WIDTH,
  PALETTE,
  PIXEL_FONT_SMALL,
  SCENE_KEYS,
  TILE_SIZE,
} from '../config/gameConfig';
import { buildGroupRoomMap } from '../data/maps/phase01Maps';
import { getNarrative, type DialogueLine } from '../data/narrative';
import { CharacterEntity } from '../entities/CharacterEntity';
import { audioSystem } from '../systems/AudioSystem';
import type { CharacterId, Direction } from '../systems/CharacterAppearanceSystem';
import { DialogueSystem } from '../systems/DialogueSystem';
import { saveSystem } from '../systems/SaveSystem';
import { buildPhaserMap, type BuiltTilemap } from '../../services/TiledMapBuilder';
import { mobileControls } from '../../ui/MobileControls';

interface InteractableTarget {
  id: string;
  label: () => string;
  x: number;
  y: number;
  radius: number;
  entity?: CharacterEntity;
  onInteract?: () => void;
  lines?: () => DialogueLine[];
}

export class FirstPlayableScene extends Phaser.Scene {
  private mapBuilt?: BuiltTilemap;
  private player!: CharacterEntity;
  private dialogue!: DialogueSystem;
  private npcs: CharacterEntity[] = [];
  private interactables: InteractableTarget[] = [];
  private nearestTarget: InteractableTarget | null = null;

  private promptContainer!: Phaser.GameObjects.Container;
  private promptText!: Phaser.GameObjects.Text;
  private promptBg!: Phaser.GameObjects.Rectangle;

  private pauseOverlay?: Phaser.GameObjects.Container;
  private paused = false;
  private pauseMenuIdx = 0;
  private pauseItems: Array<{ label: string; text: Phaser.GameObjects.Text; action: () => void }> =
    [];

  private goHomeOverlay?: Phaser.GameObjects.Container;
  private goHomeOpen = false;
  private goHomeLockMs = 0;
  private goHomeIdx = 0;
  private goHomeButtons: Array<{ label: string; text: Phaser.GameObjects.Text; action: () => void }> =
    [];

  private talkedToAyla = false;
  private transitioning = false;

  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyW?: Phaser.Input.Keyboard.Key;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyS?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;
  private keyE?: Phaser.Input.Keyboard.Key;
  private keySpace?: Phaser.Input.Keyboard.Key;
  private keyEsc?: Phaser.Input.Keyboard.Key;
  private keyEnter?: Phaser.Input.Keyboard.Key;

  private stepCooldown = 0;
  private interactCooldownMs = 0;

  constructor() {
    super(SCENE_KEYS.FIRST_PLAYABLE);
  }

  public create(): void {
    const nar = getNarrative();
    this.cameras.main.setBackgroundColor(PALETTE.darkBackdrop);
    this.npcs = [];
    this.interactables = [];
    this.nearestTarget = null;
    this.paused = false;
    this.goHomeOpen = false;
    this.transitioning = false;
    this.talkedToAyla = saveSystem.load().talkedTo.includes('ayla');

    mobileControls.setEnabled(true);

    const roomMap = buildGroupRoomMap();
    this.mapBuilt = buildPhaserMap(this, roomMap, { withPhysicsColliders: true });

    this.player = new CharacterEntity({
      scene: this,
      characterId: 'protagonist',
      x: 5.8 * TILE_SIZE,
      y: 11.2 * TILE_SIZE,
      facing: 'right',
      enablePhysics: true,
    });

    if (this.mapBuilt.colliders) {
      this.physics.add.collider(this.player.sprite, this.mapBuilt.colliders);
    }

    const ayla = this.spawnNpc('girlfriend', 17.8, 6.0, 'down');
    const unay = this.spawnNpc('unay', 4.5, 8.6, 'right');
    const npc1 = this.spawnNpc('npc_1', 6.4, 6.7, 'right');
    const npc2 = this.spawnNpc('npc_2', 8.0, 6.7, 'left');
    const npc3 = this.spawnNpc('npc_3', 9.4, 9.6, 'up');
    const npc4 = this.spawnNpc('npc_4', 12.6, 9.6, 'left');
    const npc5 = this.spawnNpc('npc_5', 14.8, 6.2, 'right');
    const npc6 = this.spawnNpc('npc_6', 16.0, 10.6, 'up');

    const npcColliders = this.physics.add.staticGroup();
    for (const npc of this.npcs) {
      const box = this.add.rectangle(npc.sprite.x, npc.sprite.y - 3, 12, 8, 0x000000, 0);
      this.physics.add.existing(box, true);
      npcColliders.add(box);
    }
    this.physics.add.collider(this.player.sprite, npcColliders);

    this.interactables = [
      {
        id: 'ayla',
        label: () => getNarrative().playable.labels.ayla,
        x: ayla.sprite.x,
        y: ayla.sprite.y,
        radius: 30,
        entity: ayla,
        onInteract: () => {
          void this.handleAylaConversation(ayla);
        },
      },
      {
        id: 'unay',
        label: () => getNarrative().playable.labels.unay,
        x: unay.sprite.x,
        y: unay.sprite.y,
        radius: 28,
        entity: unay,
        lines: () => getNarrative().playable.interactions.unay,
      },
      {
        id: 'chat_member_a',
        label: () => getNarrative().playable.labels.talk,
        x: npc1.sprite.x,
        y: npc1.sprite.y,
        radius: 26,
        entity: npc1,
        lines: () => getNarrative().playable.interactions.chatMemberA,
      },
      {
        id: 'chat_member_b',
        label: () => getNarrative().playable.labels.talk,
        x: npc3.sprite.x,
        y: npc3.sprite.y,
        radius: 26,
        entity: npc3,
        lines: () => getNarrative().playable.interactions.chatMemberB,
      },
      {
        id: 'chat_member_c',
        label: () => getNarrative().playable.labels.talk,
        x: npc5.sprite.x,
        y: npc5.sprite.y,
        radius: 26,
        entity: npc5,
        lines: () => getNarrative().playable.interactions.chatMemberC,
      },
      {
        id: 'board_games',
        label: () => getNarrative().playable.labels.games,
        x: 11 * TILE_SIZE,
        y: 8.5 * TILE_SIZE,
        radius: 28,
        lines: () => getNarrative().playable.interactions.boardGames,
      },
      {
        id: 'tea_table',
        label: () => getNarrative().playable.labels.tea,
        x: 6.5 * TILE_SIZE,
        y: 5.0 * TILE_SIZE,
        radius: 26,
        lines: () => getNarrative().playable.interactions.teaTable,
      },
      {
        id: 'doorway',
        label: () =>
          this.talkedToAyla
            ? getNarrative().playable.labels.goHomeDoor
            : getNarrative().playable.labels.doorway,
        x: 1.8 * TILE_SIZE,
        y: 11.4 * TILE_SIZE,
        radius: 26,
        onInteract: () => {
          if (this.talkedToAyla) {
            this.goHomeToNov2();
          } else {
            this.playSimpleDialogue(getNarrative().playable.interactions.doorway);
          }
        },
      },
    ];

    [npc2, npc4, npc6].forEach((npc, idx) => {
      this.time.addEvent({
        delay: 2600 + idx * 500,
        loop: true,
        callback: () => {
          if (this.paused || !npc.sprite.active) return;
          const dirs: Direction[] = ['down', 'left', 'right', 'up'];
          npc.playIdle(dirs[Phaser.Math.Between(0, 3)]);
        },
      });
    });

    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.mapBuilt.worldWidth, this.mapBuilt.worldHeight);
    cam.startFollow(this.player.sprite, true, 0.12, 0.12);

    this.promptText = this.add
      .text(0, 0, nar.ui.interactPrompt, {
        fontFamily: PIXEL_FONT_SMALL,
        fontSize: '7px',
        fontStyle: 'bold',
        color: '#f2b866',
        resolution: 4,
        padding: { top: 2, bottom: 2 },
      })
      .setOrigin(0.5);
    this.promptBg = this.add
      .rectangle(0, 0, this.promptText.width + 12, 14, 0x0f1422, 0.94)
      .setStrokeStyle(1, 0xe2c799, 0.92);
    this.promptContainer = this.add
      .container(0, 0, [this.promptBg, this.promptText])
      .setDepth(6000)
      .setVisible(false);

    // Top-left chapter banner (crisp Russian)
    const bannerTxt = this.add
      .text(14, 12, nar.ui.chapterBanner, {
        fontFamily: PIXEL_FONT_SMALL,
        fontSize: '7px',
        fontStyle: 'bold',
        color: '#f2b866',
        resolution: 4,
        padding: { top: 2, bottom: 2 },
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(7001);
    this.add
      .rectangle(8, 12, bannerTxt.width + 14, 15, 0x0d1220, 0.86)
      .setOrigin(0, 0.5)
      .setStrokeStyle(1, 0xe2c799, 0.65)
      .setScrollFactor(0)
      .setDepth(7000);

    const controlsText = mobileControls.isTouchDevice()
      ? nar.ui.controlsHintMobile
      : nar.ui.controlsHintDesktop;
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 9, controlsText, {
        fontFamily: PIXEL_FONT_SMALL,
        fontSize: '6px',
        fontStyle: 'bold',
        color: '#c8d0e6',
        backgroundColor: '#0b0e18d4',
        padding: { x: 6, y: 3 },
        resolution: 4,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(7000);

    this.dialogue = new DialogueSystem(this);
    this.buildPauseOverlay();
    this.buildGoHomeOverlay();

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.keyEsc = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
      this.keyEnter = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    }

    this.input.on('pointerdown', () => {
      if (this.dialogue.isActive()) {
        this.dialogue.handleAdvanceInput();
      }
    });

    audioSystem.playBgm('bgm_anticafe', 1000, 0.38);
    cam.fadeIn(650, 9, 11, 18);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      mobileControls.setEnabled(false);
      this.dialogue.close();
      this.mapBuilt?.destroy();
    });
  }

  private spawnNpc(
    characterId: CharacterId,
    tileX: number,
    tileY: number,
    facing: Direction
  ): CharacterEntity {
    const npc = new CharacterEntity({
      scene: this,
      characterId,
      x: tileX * TILE_SIZE,
      y: tileY * TILE_SIZE,
      facing,
    });
    this.npcs.push(npc);
    return npc;
  }

  public update(_time: number, delta: number): void {
    if (this.transitioning) return;

    const virtualInput = mobileControls.consumeState();

    // Go-home prompt overlay navigation
    if (this.goHomeOpen) {
      this.stopPlayerVelocity();
      if (this.goHomeLockMs > 0) {
        this.goHomeLockMs = Math.max(0, this.goHomeLockMs - delta);
        return;
      }
      this.updateGoHomeInput();
      return;
    }

    const escJust = this.keyEsc ? Phaser.Input.Keyboard.JustDown(this.keyEsc) : false;
    if ((escJust || virtualInput.pausePressed) && !this.dialogue.isActive()) {
      this.setPaused(!this.paused);
      return;
    }

    if (this.paused) {
      this.updatePauseMenuInput();
      return;
    }

    const interactJust =
      (this.keyE ? Phaser.Input.Keyboard.JustDown(this.keyE) : false) ||
      (this.keySpace ? Phaser.Input.Keyboard.JustDown(this.keySpace) : false) ||
      (this.keyEnter ? Phaser.Input.Keyboard.JustDown(this.keyEnter) : false) ||
      virtualInput.interactPressed;

    if (this.dialogue.isActive()) {
      this.stopPlayerVelocity();
      if (interactJust) {
        this.dialogue.handleAdvanceInput();
      }
      return;
    }

    let vx = 0;
    let vy = 0;
    if (this.cursors?.left.isDown || this.keyA?.isDown) vx -= 1;
    if (this.cursors?.right.isDown || this.keyD?.isDown) vx += 1;
    if (this.cursors?.up.isDown || this.keyW?.isDown) vy -= 1;
    if (this.cursors?.down.isDown || this.keyS?.isDown) vy += 1;

    if (vx === 0 && vy === 0 && (virtualInput.moveX !== 0 || virtualInput.moveY !== 0)) {
      vx = virtualInput.moveX;
      vy = virtualInput.moveY;
    }

    const body = this.player.sprite.body as Phaser.Physics.Arcade.Body;
    const speed = 74;

    if (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05) {
      const mag = Math.hypot(vx, vy);
      const nx = vx / Math.max(1, mag);
      const ny = vy / Math.max(1, mag);
      body.setVelocity(nx * speed, ny * speed);

      const dir: Direction =
        Math.abs(nx) >= Math.abs(ny) ? (nx > 0 ? 'right' : 'left') : ny > 0 ? 'down' : 'up';
      this.player.playWalk(dir);

      this.stepCooldown -= delta;
      if (this.stepCooldown <= 0) {
        audioSystem.playSfx('sfx_step', 0.95 + Math.random() * 0.1, 0.32);
        this.stepCooldown = 270;
      }
    } else {
      body.setVelocity(0, 0);
      this.player.playIdle();
      this.stepCooldown = 0;
    }

    if (this.interactCooldownMs > 0) {
      this.interactCooldownMs = Math.max(0, this.interactCooldownMs - delta);
    }

    this.player.syncDepth();
    this.updateNearestInteractable();

    if (interactJust && this.interactCooldownMs <= 0 && this.nearestTarget) {
      this.triggerInteraction(this.nearestTarget);
    }
  }

  private stopPlayerVelocity(): void {
    const body = this.player.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    this.player.playIdle();
  }

  private updateNearestInteractable(): void {
    let best: InteractableTarget | null = null;
    let bestDist = Infinity;

    for (const target of this.interactables) {
      const d = Phaser.Math.Distance.Between(
        this.player.sprite.x,
        this.player.sprite.y,
        target.x,
        target.y
      );
      if (d <= target.radius && d < bestDist) {
        best = target;
        bestDist = d;
      }
    }

    this.nearestTarget = best;

    if (best) {
      this.promptText.setText(best.label());
      this.promptBg.setSize(this.promptText.width + 12, 14);
      this.promptContainer.setPosition(Math.round(best.x), Math.round(best.y - 34));
      this.promptContainer.setVisible(true);
    } else {
      this.promptContainer.setVisible(false);
    }
  }

  private faceEachOther(targetEntity: CharacterEntity): void {
    const dx = this.player.sprite.x - targetEntity.sprite.x;
    const dy = this.player.sprite.y - targetEntity.sprite.y;
    const npcDir: Direction =
      Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : dy >= 0 ? 'down' : 'up';
    const playerDir: Direction =
      npcDir === 'left'
        ? 'right'
        : npcDir === 'right'
          ? 'left'
          : npcDir === 'up'
            ? 'down'
            : 'up';
    targetEntity.playIdle(npcDir);
    this.player.playIdle(playerDir);
  }

  private playSimpleDialogue(lines: DialogueLine[]): void {
    void this.dialogue
      .playLines(lines, {
        allowManualAdvance: true,
        charDelayMs: 22,
      })
      .finally(() => {
        this.interactCooldownMs = 280;
      });
  }

  private async handleAylaConversation(ayla: CharacterEntity): Promise<void> {
    this.faceEachOther(ayla);
    const nar = getNarrative();

    if (!this.talkedToAyla) {
      await this.dialogue.playLines(nar.playable.interactions.girlfriend, {
        allowManualAdvance: true,
        charDelayMs: 22,
      });
      this.talkedToAyla = true;
      saveSystem.recordInteraction('ayla');

      await this.dialogue.playLines(nar.playable.interactions.afterAylaThought, {
        allowManualAdvance: true,
        charDelayMs: 22,
      });

      this.interactCooldownMs = 280;
      this.openGoHomeOverlay();
    } else {
      await this.dialogue.playLines(nar.playable.interactions.girlfriendRepeat, {
        allowManualAdvance: true,
        charDelayMs: 22,
      });
      this.interactCooldownMs = 280;
      this.openGoHomeOverlay();
    }
  }

  private triggerInteraction(target: InteractableTarget): void {
    this.stopPlayerVelocity();
    this.promptContainer.setVisible(false);
    audioSystem.playSfx('sfx_select', 1.1, 0.45);
    saveSystem.recordInteraction(target.id);

    if (target.onInteract) {
      target.onInteract();
      return;
    }

    if (target.entity) {
      this.faceEachOther(target.entity);
    }

    if (target.lines) {
      this.playSimpleDialogue(target.lines());
    }
  }

  private goHomeToNov2(): void {
    if (this.transitioning) return;
    this.transitioning = true;
    this.goHomeOpen = false;
    this.goHomeOverlay?.setVisible(false);
    this.paused = false;
    this.pauseOverlay?.setVisible(false);
    mobileControls.setEnabled(false);

    audioSystem.playSfx('sfx_door');
    this.cameras.main.fadeOut(650, 9, 11, 18);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENE_KEYS.HOME_AFTER_MEETUP);
    });
  }

  private buildGoHomeOverlay(): void {
    const nar = getNarrative();
    const dim = this.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      0x070912,
      0.66
    );
    const panel = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 246, 94, 0x101526, 0.96)
      .setStrokeStyle(2, 0xe2c799, 0.92);
    const title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 26, nar.ui.goHomePromptTitle, {
        fontFamily: PIXEL_FONT_SMALL,
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#f2b866',
        align: 'center',
        wordWrap: { width: 224 },
        resolution: 4,
        padding: { top: 2, bottom: 2 },
      })
      .setOrigin(0.5);

    const defs = [
      { label: nar.ui.goHomeChoiceYes, action: () => this.goHomeToNov2() },
      {
        label: nar.ui.goHomeChoiceStay,
        action: () => {
          this.goHomeOpen = false;
          this.goHomeOverlay?.setVisible(false);
          mobileControls.setModalHidden(false);
          this.interactCooldownMs = 300;
        },
      },
    ];

    const children: Phaser.GameObjects.GameObject[] = [dim, panel, title];
    this.goHomeButtons = [];

    defs.forEach((d, idx) => {
      const y = GAME_HEIGHT / 2 + 4 + idx * 22;
      const text = this.add
        .text(GAME_WIDTH / 2, y, d.label, {
          fontFamily: FONT_FAMILY,
          fontSize: '7px',
          color: '#d8def0',
          resolution: 3,
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      text.on('pointerover', () => {
        this.goHomeIdx = idx;
        this.refreshGoHomeSelection();
      });
      text.on('pointerdown', () => {
        audioSystem.playSfx('sfx_select');
        d.action();
      });

      this.goHomeButtons.push({ label: d.label, text, action: d.action });
      children.push(text);
    });

    this.goHomeOverlay = this.add
      .container(0, 0, children)
      .setScrollFactor(0)
      .setDepth(9250)
      .setVisible(false);
  }

  private openGoHomeOverlay(): void {
    this.goHomeOpen = true;
    this.goHomeLockMs = 340;
    this.goHomeIdx = 0;
    mobileControls.setModalHidden(true);
    this.refreshGoHomeSelection();
    this.goHomeOverlay?.setVisible(true);
  }

  private refreshGoHomeSelection(): void {
    this.goHomeButtons.forEach((b, idx) => {
      b.text.setColor(idx === this.goHomeIdx ? '#f2b866' : '#cfd6ea');
      b.text.setText(idx === this.goHomeIdx ? `▶ ${b.label}` : b.label);
    });
  }

  private updateGoHomeInput(): void {
    const up =
      (this.cursors?.up ? Phaser.Input.Keyboard.JustDown(this.cursors.up) : false) ||
      (this.keyW ? Phaser.Input.Keyboard.JustDown(this.keyW) : false);
    const down =
      (this.cursors?.down ? Phaser.Input.Keyboard.JustDown(this.cursors.down) : false) ||
      (this.keyS ? Phaser.Input.Keyboard.JustDown(this.keyS) : false);
    const confirm =
      (this.keyEnter ? Phaser.Input.Keyboard.JustDown(this.keyEnter) : false) ||
      (this.keySpace ? Phaser.Input.Keyboard.JustDown(this.keySpace) : false) ||
      (this.keyE ? Phaser.Input.Keyboard.JustDown(this.keyE) : false);
    const esc = this.keyEsc ? Phaser.Input.Keyboard.JustDown(this.keyEsc) : false;

    if (up || down) {
      this.goHomeIdx = (this.goHomeIdx + 1) % this.goHomeButtons.length;
      audioSystem.playSfx('sfx_blip', 1.1, 0.4);
      this.refreshGoHomeSelection();
    } else if (confirm) {
      audioSystem.playSfx('sfx_select');
      this.goHomeButtons[this.goHomeIdx]?.action();
    } else if (esc) {
      this.goHomeOpen = false;
      this.goHomeOverlay?.setVisible(false);
      mobileControls.setModalHidden(false);
    }
  }

  private buildPauseOverlay(): void {
    const nar = getNarrative();
    const dim = this.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      0x070912,
      0.72
    );
    const panel = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 224, 140, 0x101526, 0.96)
      .setStrokeStyle(2, 0xe2c799, 0.9);
    const heading = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 52, nar.ui.pausedTitle, {
        fontFamily: FONT_FAMILY,
        fontSize: '9px',
        color: '#f2b866',
        resolution: 3,
      })
      .setOrigin(0.5);

    const defs = [
      {
        label: nar.ui.resume,
        action: () => this.setPaused(false),
      },
      {
        label: nar.ui.goHomeNow,
        action: () => this.goHomeToNov2(),
      },
      {
        label: nar.ui.replayIntro,
        action: () => {
          this.setPaused(false);
          mobileControls.setEnabled(false);
          this.scene.start(SCENE_KEYS.FIRST_MEETING);
        },
      },
      {
        label: audioSystem.isMuted() ? nar.ui.menuSoundOff : nar.ui.menuSoundOn,
        action: () => {
          const muted = audioSystem.toggleMute();
          const audioRow = this.pauseItems[3];
          if (audioRow) {
            audioRow.label = muted ? nar.ui.menuSoundOff : nar.ui.menuSoundOn;
            audioRow.text.setText(audioRow.label);
          }
        },
      },
      {
        label: nar.ui.backToMenu,
        action: () => {
          this.setPaused(false);
          mobileControls.setEnabled(false);
          this.scene.start(SCENE_KEYS.MAIN_MENU);
        },
      },
    ];

    const children: Phaser.GameObjects.GameObject[] = [dim, panel, heading];
    this.pauseItems = [];

    defs.forEach((d, idx) => {
      const y = GAME_HEIGHT / 2 - 26 + idx * 19;
      const text = this.add
        .text(GAME_WIDTH / 2, y, d.label, {
          fontFamily: FONT_FAMILY,
          fontSize: '7px',
          color: '#d8def0',
          resolution: 3,
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      text.on('pointerover', () => {
        this.pauseMenuIdx = idx;
        this.refreshPauseSelection();
      });
      text.on('pointerdown', () => {
        audioSystem.playSfx('sfx_select');
        d.action();
      });

      this.pauseItems.push({ label: d.label, text, action: d.action });
      children.push(text);
    });

    this.pauseOverlay = this.add
      .container(0, 0, children)
      .setScrollFactor(0)
      .setDepth(9200)
      .setVisible(false);
  }

  private setPaused(paused: boolean): void {
    this.paused = paused;
    this.pauseMenuIdx = 0;
    mobileControls.setModalHidden(paused);
    if (paused) {
      this.stopPlayerVelocity();
      audioSystem.playSfx('sfx_blip', 0.9, 0.45);
      this.refreshPauseSelection();
    }
    this.pauseOverlay?.setVisible(paused);
  }

  private refreshPauseSelection(): void {
    this.pauseItems.forEach((item, idx) => {
      item.text.setColor(idx === this.pauseMenuIdx ? '#f2b866' : '#cfd6ea');
      item.text.setText(idx === this.pauseMenuIdx ? `▶ ${item.label}` : item.label);
    });
  }

  private updatePauseMenuInput(): void {
    const up =
      (this.cursors?.up ? Phaser.Input.Keyboard.JustDown(this.cursors.up) : false) ||
      (this.keyW ? Phaser.Input.Keyboard.JustDown(this.keyW) : false);
    const down =
      (this.cursors?.down ? Phaser.Input.Keyboard.JustDown(this.cursors.down) : false) ||
      (this.keyS ? Phaser.Input.Keyboard.JustDown(this.keyS) : false);
    const confirm =
      (this.keyEnter ? Phaser.Input.Keyboard.JustDown(this.keyEnter) : false) ||
      (this.keySpace ? Phaser.Input.Keyboard.JustDown(this.keySpace) : false) ||
      (this.keyE ? Phaser.Input.Keyboard.JustDown(this.keyE) : false);

    if (up) {
      this.pauseMenuIdx = (this.pauseMenuIdx - 1 + this.pauseItems.length) % this.pauseItems.length;
      audioSystem.playSfx('sfx_blip', 1.1, 0.4);
      this.refreshPauseSelection();
    } else if (down) {
      this.pauseMenuIdx = (this.pauseMenuIdx + 1) % this.pauseItems.length;
      audioSystem.playSfx('sfx_blip', 1.1, 0.4);
      this.refreshPauseSelection();
    } else if (confirm) {
      audioSystem.playSfx('sfx_select');
      this.pauseItems[this.pauseMenuIdx]?.action();
    }
  }
}
