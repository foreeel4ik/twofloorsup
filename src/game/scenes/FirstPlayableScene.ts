import Phaser from 'phaser';
import {
  FONT_FAMILY,
  PALETTE,
  SCENE_KEYS,
  TILE_SIZE,
} from '../config/gameConfig';
import { buildAntiCafeFullMap } from '../data/maps/phase01Maps';
import { getNarrative, type DialogueLine } from '../data/narrative';
import { CharacterEntity } from '../entities/CharacterEntity';
import { audioSystem } from '../systems/AudioSystem';
import type { CharacterId, Direction } from '../systems/CharacterAppearanceSystem';
import { DialogueSystem } from '../systems/DialogueSystem';
import { saveSystem } from '../systems/SaveSystem';
import { buildPhaserMap, type BuiltTilemap } from '../../services/TiledMapBuilder';
import { gameUI } from '../../ui/GameUI';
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

  private talkedToAyla = false;
  private transitioning = false;
  private currentZoneKey = '';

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
    this.transitioning = false;
    this.currentZoneKey = '';
    this.talkedToAyla = saveSystem.load().talkedTo.includes('ayla');

    gameUI.hideMenu();
    gameUI.hideBanner();
    gameUI.hideTitleCard();
    mobileControls.setEnabled(true);
    mobileControls.setModalHidden(false);

    // Unified 6-zone anti-cafe map (Toilet 6 furnished inside, door locked until future chapter)
    const fullMap = buildAntiCafeFullMap({ bathroomUnlocked: false });
    this.mapBuilt = buildPhaserMap(this, fullMap, { withPhysicsColliders: true });

    // Spawn player inside Main Room 3 right where Scene 07 finished
    this.player = new CharacterEntity({
      scene: this,
      characterId: 'protagonist',
      x: 14.2 * TILE_SIZE,
      y: 11.4 * TILE_SIZE,
      facing: 'right',
      enablePhysics: true,
    });

    if (this.mapBuilt.colliders) {
      this.physics.add.collider(this.player.sprite, this.mapBuilt.colliders);
    }

    // Spawn Hall 1 receptionist + Main Room 3 characters (Ayla, UNAY, 6 group members)
    const receptionist = this.spawnNpc('npc_4', 9.0, 7.6, 'left');
    const ayla = this.spawnNpc('girlfriend', 22.8, 6.0, 'down');
    const unay = this.spawnNpc('unay', 13.4, 8.6, 'right');
    const npc1 = this.spawnNpc('npc_1', 15.0, 6.8, 'right');
    const npc2 = this.spawnNpc('npc_2', 16.6, 6.8, 'left');
    const npc3 = this.spawnNpc('npc_3', 17.8, 9.8, 'up');
    const npc4 = this.spawnNpc('npc_4', 20.8, 9.8, 'left');
    const npc5 = this.spawnNpc('npc_5', 20.0, 6.4, 'right');
    const npc6 = this.spawnNpc('npc_6', 23.6, 9.8, 'up');

    const npcColliders = this.physics.add.staticGroup();
    for (const npc of this.npcs) {
      const box = this.add.rectangle(npc.sprite.x, npc.sprite.y - 3, 12, 8, 0x000000, 0);
      this.physics.add.existing(box, true);
      npcColliders.add(box);
    }
    this.physics.add.collider(this.player.sprite, npcColliders);

    this.interactables = [
      // Room 3 — Main Group Room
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
        x: 19.0 * TILE_SIZE,
        y: 8.5 * TILE_SIZE,
        radius: 28,
        lines: () => getNarrative().playable.interactions.boardGames,
      },
      {
        id: 'tea_table',
        label: () => getNarrative().playable.labels.tea,
        x: 16.5 * TILE_SIZE,
        y: 5.0 * TILE_SIZE,
        radius: 26,
        lines: () => getNarrative().playable.interactions.teaTable,
      },
      // Hall 1 — Reception & Main Entrance/Exit Door
      {
        id: 'reception',
        label: () => getNarrative().playable.labels.reception,
        x: 7.4 * TILE_SIZE,
        y: 7.6 * TILE_SIZE,
        radius: 32,
        entity: receptionist,
        lines: () => getNarrative().playable.interactions.reception,
      },
      {
        id: 'doorway',
        label: () =>
          this.talkedToAyla
            ? getNarrative().playable.labels.goHomeDoor
            : getNarrative().playable.labels.doorway,
        x: 2.0 * TILE_SIZE,
        y: 6.0 * TILE_SIZE,
        radius: 28,
        onInteract: () => {
          if (this.talkedToAyla) {
            this.goHomeToNov2();
          } else {
            this.playSimpleDialogue(getNarrative().playable.interactions.doorway);
          }
        },
      },
      // Corridor 2 — Bottom Evening Windows & Locked Toilet 6 Door
      {
        id: 'corridor_window',
        label: () => getNarrative().playable.labels.corridorWindow,
        x: 16.0 * TILE_SIZE,
        y: 19.3 * TILE_SIZE,
        radius: 28,
        lines: () => getNarrative().playable.interactions.corridorWindow,
      },
      {
        id: 'toilet_6',
        label: () => getNarrative().playable.labels.toiletLocked,
        x: 30.6 * TILE_SIZE,
        y: 18.2 * TILE_SIZE,
        radius: 28,
        lines: () => getNarrative().playable.interactions.toiletLocked,
      },
      // Kitchen 5 — Stove/Kettle & Fridge
      {
        id: 'kitchen_stove',
        label: () => getNarrative().playable.labels.kitchenStove,
        x: 37.0 * TILE_SIZE,
        y: 5.2 * TILE_SIZE,
        radius: 28,
        lines: () => getNarrative().playable.interactions.kitchenStove,
      },
      {
        id: 'kitchen_fridge',
        label: () => getNarrative().playable.labels.kitchenFridge,
        x: 40.0 * TILE_SIZE,
        y: 5.0 * TILE_SIZE,
        radius: 28,
        lines: () => getNarrative().playable.interactions.kitchenFridge,
      },
    ];

    [npc2, npc4, npc6].forEach((npc, idx) => {
      this.time.addEvent({
        delay: 2600 + idx * 500,
        loop: true,
        callback: () => {
          if (gameUI.isMenuOpen() || !npc.sprite.active) return;
          const dirs: Direction[] = ['down', 'left', 'right', 'up'];
          npc.playIdle(dirs[Phaser.Math.Between(0, 3)]);
        },
      });
    });

    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.mapBuilt.worldWidth, this.mapBuilt.worldHeight);
    cam.startFollow(this.player.sprite, true, 0.12, 0.12);

    // Compact world-space "[E]" interaction badge (uppercase Press Start 2P is crisp at 7px!)
    this.promptText = this.add
      .text(0, 0, '[E]', {
        fontFamily: FONT_FAMILY,
        fontSize: '7px',
        color: '#f2b866',
        resolution: 4,
      })
      .setOrigin(0.5);
    this.promptBg = this.add
      .rectangle(0, 0, this.promptText.width + 10, 13, 0x0f1422, 0.94)
      .setStrokeStyle(1, 0xe2c799, 0.92);
    this.promptContainer = this.add
      .container(0, 0, [this.promptBg, this.promptText])
      .setDepth(6000)
      .setVisible(false);

    // Crisp native-DPI HUD (zone badge + bottom controls hint)
    const controlsText = mobileControls.isTouchDevice()
      ? nar.ui.controlsHintMobile
      : nar.ui.controlsHintDesktop;
    gameUI.showHud(nar.playable.zones.room3, controlsText);
    this.currentZoneKey = 'room3';

    this.dialogue = new DialogueSystem(this);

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

    audioSystem.playBgm('bgm_anticafe', 1000, 0.38);
    cam.fadeIn(600, 9, 11, 18);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      mobileControls.setEnabled(false);
      gameUI.hideHud();
      gameUI.hideMenu();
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

    // Pause / Go Home DOM modal takes priority when open
    if (gameUI.isMenuOpen()) {
      this.stopPlayerVelocity();
      return;
    }

    const escJust = this.keyEsc ? Phaser.Input.Keyboard.JustDown(this.keyEsc) : false;
    if ((escJust || virtualInput.pausePressed) && !this.dialogue.isActive()) {
      this.openPauseMenu();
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
    const speed = 78;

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
        this.stepCooldown = 260;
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
    this.updateZoneHud();
    this.updateNearestInteractable();

    if (interactJust && this.interactCooldownMs <= 0 && this.nearestTarget) {
      this.triggerInteraction(this.nearestTarget);
    }
  }

  private updateZoneHud(): void {
    const tx = this.player.sprite.x / TILE_SIZE;
    const ty = this.player.sprite.y / TILE_SIZE;
    const zones = getNarrative().playable.zones;

    let key: keyof typeof zones = 'room3';
    if (ty >= 14.5) {
      key = tx >= 31.2 ? 'toilet6' : 'corridor2';
    } else if (tx <= 11.0) {
      key = 'hall1';
    } else if (tx <= 26.0) {
      key = 'room3';
    } else if (tx <= 31.2) {
      key = 'corridor4';
    } else {
      key = 'kitchen5';
    }

    if (key !== this.currentZoneKey) {
      this.currentZoneKey = key;
      gameUI.updateHudZone(zones[key]);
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
      this.promptBg.setSize(this.promptText.width + 10, 13);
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
        charDelayMs: 20,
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
        charDelayMs: 20,
      });
      this.talkedToAyla = true;
      saveSystem.recordInteraction('ayla');

      await this.dialogue.playLines(nar.playable.interactions.afterAylaThought, {
        allowManualAdvance: true,
        charDelayMs: 20,
      });

      this.interactCooldownMs = 280;
      this.openGoHomeModal();
    } else {
      await this.dialogue.playLines(nar.playable.interactions.girlfriendRepeat, {
        allowManualAdvance: true,
        charDelayMs: 20,
      });
      this.interactCooldownMs = 280;
      this.openGoHomeModal();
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
    gameUI.hideMenu();
    gameUI.hideHud();
    mobileControls.setEnabled(false);

    audioSystem.playSfx('sfx_door');
    this.cameras.main.fadeOut(600, 9, 11, 18);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENE_KEYS.HOME_AFTER_MEETUP);
    });
  }

  private openGoHomeModal(): void {
    const nar = getNarrative();
    this.stopPlayerVelocity();
    mobileControls.setModalHidden(true);

    const closeStay = () => {
      gameUI.hideMenu();
      mobileControls.setModalHidden(false);
      this.interactCooldownMs = 300;
    };

    gameUI.showMenu(
      {
        title: nar.ui.goHomePromptTitle,
        boxed: true,
        options: [
          {
            id: 'go_home',
            label: nar.ui.goHomeChoiceYes,
            action: () => {
              audioSystem.playSfx('sfx_select');
              this.goHomeToNov2();
            },
          },
          {
            id: 'stay',
            label: nar.ui.goHomeChoiceStay,
            action: () => {
              audioSystem.playSfx('sfx_select');
              closeStay();
            },
          },
        ],
        onCancel: closeStay,
      },
      340
    );
  }

  private openPauseMenu(): void {
    const nar = getNarrative();
    this.stopPlayerVelocity();
    mobileControls.setModalHidden(true);
    audioSystem.playSfx('sfx_blip', 0.9, 0.45);

    const resume = () => {
      gameUI.hideMenu();
      mobileControls.setModalHidden(false);
    };

    gameUI.showMenu(
      {
        title: nar.ui.pausedTitle,
        boxed: true,
        options: [
          {
            id: 'resume',
            label: nar.ui.resume,
            action: () => {
              audioSystem.playSfx('sfx_select');
              resume();
            },
          },
          {
            id: 'go_home',
            label: nar.ui.goHomeNow,
            action: () => {
              audioSystem.playSfx('sfx_select');
              this.goHomeToNov2();
            },
          },
          {
            id: 'replay',
            label: nar.ui.replayIntro,
            action: () => {
              audioSystem.playSfx('sfx_select');
              gameUI.hideMenu();
              gameUI.hideHud();
              mobileControls.setEnabled(false);
              this.scene.start(SCENE_KEYS.FIRST_MEETING);
            },
          },
          {
            id: 'audio',
            label: audioSystem.isMuted() ? nar.ui.menuSoundOff : nar.ui.menuSoundOn,
            action: () => {
              const muted = audioSystem.toggleMute();
              gameUI.updateMenuOptionLabel(
                'audio',
                muted ? nar.ui.menuSoundOff : nar.ui.menuSoundOn
              );
              if (!muted) audioSystem.playSfx('sfx_select');
            },
          },
          {
            id: 'menu',
            label: nar.ui.backToMenu,
            action: () => {
              audioSystem.playSfx('sfx_select');
              gameUI.hideMenu();
              gameUI.hideHud();
              mobileControls.setEnabled(false);
              this.scene.start(SCENE_KEYS.MAIN_MENU);
            },
          },
        ],
        onCancel: resume,
      },
      180
    );
  }
}
