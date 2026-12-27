import Phaser from 'phaser';
import { CinematicCancelledError, CinematicDirector } from '../cinematics/CinematicDirector';
import {
  crispTextStyle,
  GAME_HEIGHT,
  GAME_WIDTH,
  PALETTE,
  SCENE_KEYS,
  TILE_SIZE,
} from '../config/gameConfig';
import { CHAPTER_04_NARRATIVE } from '../data/chapter04Narrative';
import { buildWinterEntranceMap, buildWinterWalkMap } from '../data/maps/chapter04Maps';
import { buildAntiCafeFullMap } from '../data/maps/phase01Maps';
import { getNarrative } from '../data/narrative';
import { CharacterEntity } from '../entities/CharacterEntity';
import { audioSystem } from '../systems/AudioSystem';
import { Chapter03Overlays } from '../systems/Chapter03Overlays';
import {
  characterAppearanceSystem,
  type CharacterId,
  type Direction,
} from '../systems/CharacterAppearanceSystem';
import { DialogueSystem } from '../systems/DialogueSystem';
import { saveSystem } from '../systems/SaveSystem';
import { StairwellWarmthMinigame } from '../systems/StairwellWarmthMinigame';
import { buildPhaserMap, type BuiltTilemap } from '../../services/TiledMapBuilder';
import { gameUI } from '../../ui/GameUI';
import { mobileControls } from '../../ui/MobileControls';

type Ch04Mode = 'cinematic' | 'playable_walk' | 'playable_anticafe' | 'playable_stairwell';

interface Ch04Interactable {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  onInteract: () => Promise<void>;
}

interface SnowFlake {
  rect: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
}

/**
 * CHAPTER 04 — НАША ЗИМА (ПРОГУЛКИ, СНОВА АНТИКАФЕ И УТРЕННИЙ ПОДЪЕЗД)
 * 1. Many winter evening walks together (playable snowy evening street walk to the familiar 2F door).
 * 2. Returning to a meetup at THE SAME anti-cafe -> slipping out into the empty corridor after reception ->
 *    "Да никого нету тут, видишь" -> corridor kiss!
 * 3. Skipping cold winter morning school every day in the apartment stairwell ->
 *    Stairwell Warmth Mini-Game -> hugging, kissing & falling asleep together!
 */
export class Chapter04WinterScene extends Phaser.Scene {
  private director!: CinematicDirector;
  private dialogue!: DialogueSystem;
  private overlays!: Chapter03Overlays;
  private warmthGame!: StairwellWarmthMinigame;

  private activeMap?: BuiltTilemap;
  private entities: CharacterEntity[] = [];
  private stageObjects: Phaser.GameObjects.GameObject[] = [];
  private stageColliders: Phaser.Physics.Arcade.Collider[] = [];
  private snowFlakes: SnowFlake[] = [];

  private mode: Ch04Mode = 'cinematic';
  private paused = false;
  private interactionLocked = false;
  private stepCooldown = 0;

  private player?: CharacterEntity;
  private ayla?: CharacterEntity;
  private boni?: CharacterEntity;
  private rafa?: CharacterEntity;

  // Beat 1 walk milestones
  private walkMidDone = false;
  private walkArrived = false;
  private resolveWalkArrive?: () => void;

  // Beat 2 anti-cafe corridor trigger
  private corridorTriggered = false;
  private resolveCorridorKiss?: () => void;

  // Beat 3 stairwell sit-down trigger
  private stairwellDone = false;
  private resolveStairwellWarmth?: () => void;

  // Interactables & world prompt
  private interactables: Ch04Interactable[] = [];
  private activeInteractable?: Ch04Interactable;
  private promptContainer?: Phaser.GameObjects.Container;
  private promptBg?: Phaser.GameObjects.Rectangle;
  private promptText?: Phaser.GameObjects.Text;

  // Input
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    ESC: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super(SCENE_KEYS.CHAPTER_04_WINTER);
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.darkBackdrop);
    characterAppearanceSystem.setChapter('chapter_04');
    saveSystem.save({
      activeChapter: 'chapter_04',
      lastScene: SCENE_KEYS.CHAPTER_04_WINTER,
    });

    this.director = new CinematicDirector(this);
    this.dialogue = new DialogueSystem(this);
    this.overlays = new Chapter03Overlays(this);
    this.warmthGame = new StairwellWarmthMinigame();

    this.mode = 'cinematic';
    this.paused = false;
    this.interactionLocked = false;
    this.walkMidDone = false;
    this.walkArrived = false;
    this.corridorTriggered = false;
    this.stairwellDone = false;
    this.interactables = [];
    this.activeInteractable = undefined;

    gameUI.hideMenu();
    gameUI.hideHud();
    gameUI.hideBanner();
    gameUI.hideTitleCard();
    mobileControls.setEnabled(false);

    this.cursors = this.input.keyboard?.createCursorKeys();
    if (this.input.keyboard) {
      this.keys = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        E: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        SPACE: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        ESC: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      };
      this.keys.E.on('down', () => this.handleActionPress());
      this.keys.SPACE.on('down', () => this.handleActionPress());
      this.keys.ESC.on('down', () => this.handlePausePress());
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.director.cancel();
      this.dialogue.close();
      this.overlays.closeAll();
      this.warmthGame.closeAll();
      this.clearStage();
      gameUI.hideMenu();
      gameUI.hideHud();
      gameUI.hideBanner();
      gameUI.hideTitleCard();
      mobileControls.setEnabled(false);
    });

    this.time.delayedCall(20, () => {
      if (this.sys.isActive()) {
        void this.runChapter04();
      }
    });
  }

  private spawnChar(
    characterId: CharacterId,
    tileX: number,
    tileY: number,
    opts: { outfitId?: string; facing?: Direction; enablePhysics?: boolean } = {}
  ): CharacterEntity {
    const entity = new CharacterEntity({
      scene: this,
      characterId,
      x: tileX * TILE_SIZE,
      y: tileY * TILE_SIZE,
      outfitId: opts.outfitId,
      facing: opts.facing ?? 'down',
      enablePhysics: opts.enablePhysics,
    });
    this.entities.push(entity);
    return entity;
  }

  private spawnSnow(count = 28): void {
    this.clearSnow();
    for (let i = 0; i < count; i++) {
      const size = i % 3 === 0 ? 2 : 1;
      const rect = this.add
        .rectangle(
          Math.random() * GAME_WIDTH,
          Math.random() * GAME_HEIGHT,
          size,
          size,
          0xeef6ff,
          0.55 + Math.random() * 0.35
        )
        .setScrollFactor(0)
        .setDepth(4500);
      this.snowFlakes.push({
        rect,
        vx: -8 - Math.random() * 14,
        vy: 16 + Math.random() * 22,
      });
    }
  }

  private clearSnow(): void {
    for (const sf of this.snowFlakes) {
      try {
        if (sf.rect.active) sf.rect.destroy();
      } catch {
        // Ignore
      }
    }
    this.snowFlakes = [];
  }

  private clearStage(): void {
    this.hidePrompt();
    this.clearSnow();

    for (const c of this.stageColliders) {
      try {
        c.destroy();
      } catch {
        // Ignore
      }
    }
    this.stageColliders = [];

    for (const e of this.entities) {
      try {
        e.destroy();
      } catch {
        // Ignore
      }
    }
    this.entities = [];

    for (const obj of this.stageObjects) {
      try {
        if (obj && obj.active) obj.destroy();
      } catch {
        // Ignore
      }
    }
    this.stageObjects = [];

    try {
      this.promptContainer?.destroy();
    } catch {
      // Ignore
    }
    this.promptContainer = undefined;
    this.promptBg = undefined;
    this.promptText = undefined;

    try {
      this.activeMap?.destroy();
    } catch {
      // Ignore
    }
    this.activeMap = undefined;

    this.player = undefined;
    this.ayla = undefined;
    this.boni = undefined;
    this.rafa = undefined;
    this.interactables = [];
    this.activeInteractable = undefined;
  }

  private createWorldPrompt(): void {
    this.promptBg = this.add
      .rectangle(0, 0, 88, 15, 0x0f1422, 0.94)
      .setStrokeStyle(1, 0xf2b866, 1)
      .setOrigin(0.5);
    this.promptText = this.add
      .text(
        0,
        0,
        '[E]',
        crispTextStyle({
          fontSize: '7px',
          color: '#f4eee1',
        })
      )
      .setOrigin(0.5);
    this.promptContainer = this.add
      .container(0, 0, [this.promptBg, this.promptText])
      .setDepth(5200)
      .setVisible(false);
  }

  private hidePrompt(): void {
    this.promptContainer?.setVisible(false);
  }

  private handleActionPress(): void {
    if (this.paused || gameUI.isMenuOpen()) return;
    if (this.dialogue.isActive()) {
      this.dialogue.handleAdvanceInput();
      return;
    }
    if (this.interactionLocked) return;

    if (
      (this.mode === 'playable_anticafe' || this.mode === 'playable_stairwell') &&
      this.activeInteractable
    ) {
      this.interactionLocked = true;
      const body = this.player?.sprite.body as Phaser.Physics.Arcade.Body | undefined;
      body?.setVelocity(0, 0);
      this.player?.playIdle(this.player.facing);
      this.hidePrompt();

      void this.activeInteractable.onInteract().finally(() => {
        this.interactionLocked = false;
      });
    }
  }

  private handlePausePress(): void {
    if (this.mode === 'cinematic') return;
    if (this.dialogue.isActive() || this.interactionLocked) return;

    const nar = getNarrative();
    if (this.paused) {
      this.paused = false;
      gameUI.hideMenu();
      mobileControls.setModalHidden(false);
      return;
    }

    this.paused = true;
    mobileControls.setModalHidden(true);
    const body = this.player?.sprite.body as Phaser.Physics.Arcade.Body | undefined;
    body?.setVelocity(0, 0);

    gameUI.showMenu({
      title: nar.ui.pausedTitle,
      boxed: true,
      solidBackdrop: false,
      options: [
        {
          id: 'resume',
          label: nar.ui.resume,
          action: () => {
            audioSystem.playSfx('sfx_select');
            this.paused = false;
            gameUI.hideMenu();
            mobileControls.setModalHidden(false);
          },
        },
        {
          id: 'restart_ch04',
          label: CHAPTER_04_NARRATIVE.finale.replayBtn,
          action: () => {
            audioSystem.playSfx('sfx_select');
            gameUI.hideMenu();
            mobileControls.setModalHidden(false);
            this.scene.restart();
          },
        },
        {
          id: 'back_menu',
          label: nar.ui.backToMenu,
          action: () => {
            audioSystem.playSfx('sfx_select');
            gameUI.hideMenu();
            mobileControls.setModalHidden(false);
            this.scene.start(SCENE_KEYS.MAIN_MENU);
          },
        },
      ],
    });
  }

  private async runChapter04(): Promise<void> {
    try {
      await this.playWinterWalksBeat();
      await this.playAntiCafeCorridorBeat();
      await this.playMorningStairwellBeat();
      await this.showChapter04Finale();
    } catch (err) {
      if (!(err instanceof CinematicCancelledError)) {
        console.error('[Chapter04WinterScene]', err);
      }
    }
  }

  // ============================================================================
  // BEAT 1: MANY WINTER WALKS TOGETHER (SNOWY EVENING WALK TO THE 2F ANTI-CAFE!)
  // ============================================================================
  private async playWinterWalksBeat(): Promise<void> {
    const ch = CHAPTER_04_NARRATIVE;
    this.mode = 'cinematic';
    audioSystem.playBgm('bgm_street', 1000, 0.36);

    await this.director.showTitleCard(ch.titleMain, ch.titleSub, 2300);
    this.director.assertActive();

    this.clearStage();
    this.activeMap = buildPhaserMap(this, buildWinterWalkMap(), { withPhysicsColliders: true });
    this.createWorldPrompt();
    this.spawnSnow(34);

    // Subtle 2F door highlight on the right end of the street
    const doorGlow = this.add
      .rectangle(29.5 * TILE_SIZE, 5.4 * TILE_SIZE, 36, 12, 0xf2b866, 0.25)
      .setDepth(40);
    const doorBadge = this.add
      .text(
        29.5 * TILE_SIZE,
        2.3 * TILE_SIZE,
        'АНТИКАФЕ 2F',
        crispTextStyle({
          fontSize: '7px',
          color: '#ffe89e',
          backgroundColor: '#141926',
          padding: { x: 4, y: 2 },
        })
      )
      .setOrigin(0.5)
      .setDepth(120);
    this.tweens.add({
      targets: doorGlow,
      alpha: 0.58,
      duration: 750,
      yoyo: true,
      repeat: -1,
    });
    this.stageObjects.push(doorGlow, doorBadge);

    this.player = this.spawnChar('protagonist', 3.5, 8.4, {
      outfitId: 'winter_coat',
      facing: 'right',
      enablePhysics: true,
    });
    this.ayla = this.spawnChar('girlfriend', 4.6, 8.8, {
      outfitId: 'winter_coat',
      facing: 'left',
    });

    if (this.activeMap.colliders) {
      this.stageColliders.push(this.physics.add.collider(this.player.sprite, this.activeMap.colliders));
    }

    this.cameras.main.setBounds(0, 0, this.activeMap.worldWidth, this.activeMap.worldHeight);
    this.cameras.main.setZoom(1.12);
    this.cameras.main.startFollow(this.player.sprite, true, 0.12, 0.12);

    await this.director.fadeIn(650);
    this.director.assertActive();

    await this.director.showBanner(ch.walkBanners.start, 2400);
    this.director.assertActive();

    await this.dialogue.playLines(ch.walkStartLines, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    // Playable winter walk together toward the 2F anti-cafe!
    const nar = getNarrative();
    this.mode = 'playable_walk';
    mobileControls.setEnabled(true);
    gameUI.showHud(
      ch.zones.winterWalk,
      mobileControls.isTouchDevice() ? nar.ui.controlsHintMobile : nar.ui.controlsHintDesktop
    );

    await new Promise<void>((resolve) => {
      this.resolveWalkArrive = resolve;
    });
    this.director.assertActive();

    this.mode = 'cinematic';
    mobileControls.setEnabled(false);
    const body = this.player.sprite.body as Phaser.Physics.Arcade.Body | undefined;
    body?.setVelocity(0, 0);
    this.player.playIdle('up');
    this.ayla.playIdle('up');

    await this.director.showBanner(ch.walkBanners.end, 1800);
    await this.dialogue.playLines(ch.walkArriveAnticafeLines, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    audioSystem.playSfx('sfx_door', 1.0, 0.65);
    gameUI.hideHud();
    await this.director.fadeOut(550);
  }

  // ============================================================================
  // BEAT 2: RETURNING TO THE SAME ANTI-CAFE -> EMPTY CORRIDOR AFTER RECEPTION KISS!
  // ============================================================================
  private async playAntiCafeCorridorBeat(): Promise<void> {
    const ch = CHAPTER_04_NARRATIVE;
    this.clearStage();
    audioSystem.playBgm('bgm_anticafe', 900, 0.36);

    // Exact same 6-zone Anti-Cafe map from Chapter 01 (Hall 1 Reception, Corridor 2 with windows, Room 3!)
    this.activeMap = buildPhaserMap(this, buildAntiCafeFullMap({ bathroomUnlocked: false }), {
      withPhysicsColliders: true,
    });
    this.createWorldPrompt();

    // Warm golden marker pulsing in Corridor 2 right after Reception!
    const corrGlow = this.add
      .rectangle(13.5 * TILE_SIZE, 16.0 * TILE_SIZE, 44, 18, 0xf2b866, 0.28)
      .setDepth(45);
    const corrBadge = this.add
      .text(
        13.5 * TILE_SIZE,
        14.8 * TILE_SIZE,
        'КОРИДОР ПОСЛЕ РЕСЕПШЕНА ↓',
        crispTextStyle({
          fontSize: '6.5px',
          color: '#ffe89e',
          backgroundColor: '#161b2e',
          padding: { x: 4, y: 2 },
        })
      )
      .setOrigin(0.5)
      .setDepth(125);
    this.tweens.add({
      targets: corrGlow,
      alpha: 0.62,
      duration: 750,
      yoyo: true,
      repeat: -1,
    });
    this.stageObjects.push(corrGlow, corrBadge);

    // Spawn you & Ayla in Room 3 surrounded by the lively meetup friends!
    this.player = this.spawnChar('protagonist', 16.2, 10.6, {
      outfitId: 'winter_coat',
      facing: 'right',
      enablePhysics: true,
    });
    this.ayla = this.spawnChar('girlfriend', 17.4, 10.6, {
      outfitId: 'winter_coat',
      facing: 'left',
    });

    // Meetup friends hanging out in Room 3 (and receptionist behind counter in Hall 1, far from corridor!)
    this.boni = this.spawnChar('boni', 19.6, 8.2, { outfitId: 'mall', facing: 'left' });
    this.rafa = this.spawnChar('rafa', 21.8, 9.6, { outfitId: 'fnaf_freddy', facing: 'left' });
    this.spawnChar('validol', 18.2, 6.8, { outfitId: 'mall', facing: 'down' });
    this.spawnChar('nima', 22.8, 6.8, { outfitId: 'mall', facing: 'down' });
    this.spawnChar('npc_1', 14.8, 7.6, { facing: 'right' });
    this.spawnChar('npc_2', 16.4, 7.6, { facing: 'left' });

    if (this.activeMap.colliders) {
      this.stageColliders.push(this.physics.add.collider(this.player.sprite, this.activeMap.colliders));
    }

    this.cameras.main.setBounds(0, 0, this.activeMap.worldWidth, this.activeMap.worldHeight);
    this.cameras.main.setZoom(1.1);
    this.cameras.main.startFollow(this.player.sprite, true, 0.14, 0.14);

    // Optional friend chatter + corridor interaction spot
    this.interactables = [
      {
        id: 'ac_boni',
        label: '[E] БОНИ',
        x: this.boni.sprite.x,
        y: this.boni.sprite.y,
        radius: 34,
        onInteract: async () => {
          this.faceEachOther(this.player!, this.boni!);
          await this.dialogue.playLines(ch.anticafeFriendsLines.boni, {
            allowManualAdvance: true,
            charDelayMs: 22,
          });
        },
      },
      {
        id: 'ac_rafa',
        label: '[E] РАФА',
        x: this.rafa.sprite.x,
        y: this.rafa.sprite.y,
        radius: 34,
        onInteract: async () => {
          this.faceEachOther(this.player!, this.rafa!);
          await this.dialogue.playLines(ch.anticafeFriendsLines.rafa, {
            allowManualAdvance: true,
            charDelayMs: 22,
          });
        },
      },
      {
        id: 'ac_corridor_spot',
        label: ch.anticafeCorridorPrompt,
        x: 13.5 * TILE_SIZE,
        y: 16.0 * TILE_SIZE,
        radius: 44,
        onInteract: async () => {
          if (!this.corridorTriggered) {
            this.corridorTriggered = true;
            this.resolveCorridorKiss?.();
          }
        },
      },
    ];

    await this.director.fadeIn(600);
    this.director.assertActive();

    await this.dialogue.playLines(ch.anticafeIntroLines, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    const nar = getNarrative();
    this.mode = 'playable_anticafe';
    mobileControls.setEnabled(true);
    gameUI.showHud(
      ch.zones.anticafeRevisit,
      mobileControls.isTouchDevice() ? nar.ui.controlsHintMobile : nar.ui.controlsHintDesktop
    );

    await new Promise<void>((resolve) => {
      this.resolveCorridorKiss = resolve;
    });
    this.director.assertActive();

    // --- INTIMATE EMPTY CORRIDOR KISS RIGHT AFTER RECEPTION! ---
    this.mode = 'cinematic';
    mobileControls.setEnabled(false);
    this.hidePrompt();
    corrGlow.setVisible(false);
    corrBadge.setVisible(false);

    const pBody = this.player.sprite.body as Phaser.Physics.Arcade.Body | undefined;
    pBody?.setVelocity(0, 0);
    if (pBody) pBody.enable = false;

    await Promise.all([
      this.player.walkTo(12.8 * TILE_SIZE, 16.1 * TILE_SIZE, 56, 'sfx_step', 'right'),
      this.ayla.walkTo(14.0 * TILE_SIZE, 16.1 * TILE_SIZE, 56, undefined, 'left'),
    ]);
    this.director.assertActive();

    // Glance left toward reception, glance right toward room — completely empty!
    this.player.playIdle('left');
    await this.director.wait(420);
    this.player.playIdle('right');
    this.ayla.playIdle('left');
    this.director.zoomTo(1.34, 750);

    audioSystem.playBgm('bgm_first_sight', 1200, 0.34);

    await this.dialogue.playLines(ch.anticafeCorridorBeforeKiss, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    // Step close together!
    await Promise.all([
      this.player.walkTo(13.15 * TILE_SIZE, 16.1 * TILE_SIZE, 38, undefined, 'right'),
      this.ayla.walkTo(13.7 * TILE_SIZE, 16.1 * TILE_SIZE, 38, undefined, 'left'),
    ]);
    this.director.assertActive();

    audioSystem.playSfx('sfx_notice', 0.96, 0.78);
    await this.overlays.showArtMoment({
      textureKey: 'anticafe_corridor_kiss',
      kicker: ch.anticafeCorridorKissModal.kicker,
      caption: ch.anticafeCorridorKissModal.caption,
      subcaption: ch.anticafeCorridorKissModal.subcaption,
      buttonLabel: ch.anticafeCorridorKissModal.buttonLabel,
    });
    this.director.assertActive();

    this.ayla.showReactionBubble('♥', 1600);
    await this.dialogue.playLines(ch.anticafeAfterKissLines, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    gameUI.hideHud();
    await this.director.fadeOut(650);
  }

  // ============================================================================
  // BEAT 3: SKIPPING COLD MORNING SCHOOL IN THE STAIRWELL + WARMTH MINI-GAME + SLEEP!
  // ============================================================================
  private async playMorningStairwellBeat(): Promise<void> {
    const ch = CHAPTER_04_NARRATIVE;
    this.clearStage();
    audioSystem.playBgm('bgm_menu', 1100, 0.34);

    for (const card of ch.morningMontageCards) {
      await this.director.showTitleCard(card.title, card.sub, 1850);
      this.director.assertActive();
    }

    this.activeMap = buildPhaserMap(this, buildWinterEntranceMap(), {
      withPhysicsColliders: true,
    });
    this.createWorldPrompt();

    // Cozy warm pulse on the stairwell sitting step beside the radiator!
    const sitGlow = this.add
      .rectangle(12.0 * TILE_SIZE, 5.5 * TILE_SIZE, 56, 16, 0xffd27a, 0.25)
      .setDepth(45);
    const sitBadge = this.add
      .text(
        12.0 * TILE_SIZE,
        3.9 * TILE_SIZE,
        'ТЁПЛОЕ МЕСТО У БАТАРЕИ',
        crispTextStyle({
          fontSize: '6.5px',
          color: '#ffe89e',
          backgroundColor: '#192226',
          padding: { x: 4, y: 2 },
        })
      )
      .setOrigin(0.5)
      .setDepth(125);
    this.tweens.add({
      targets: sitGlow,
      alpha: 0.58,
      duration: 850,
      yoyo: true,
      repeat: -1,
    });
    this.stageObjects.push(sitGlow, sitBadge);

    // Spawn hero entering from the metal stairwell door, Ayla waiting right by the warm radiator!
    this.player = this.spawnChar('protagonist', 5.5, 11.8, {
      outfitId: 'winter_coat',
      facing: 'up',
      enablePhysics: true,
    });
    this.ayla = this.spawnChar('girlfriend', 12.6, 5.6, {
      outfitId: 'winter_coat',
      facing: 'down',
    });

    if (this.activeMap.colliders) {
      this.stageColliders.push(this.physics.add.collider(this.player.sprite, this.activeMap.colliders));
    }

    this.cameras.main.setBounds(0, 0, this.activeMap.worldWidth, this.activeMap.worldHeight);
    this.cameras.main.setZoom(1.1);
    this.cameras.main.startFollow(this.player.sprite, true, 0.14, 0.14);

    // Stairwell interactables: Backpacks, Cold Window, Radiator, and Sitting with Ayla!
    this.interactables = [
      {
        id: 'st_backpacks',
        label: ch.stairwellPrompts.backpacks,
        x: 9.5 * TILE_SIZE,
        y: 5.8 * TILE_SIZE,
        radius: 32,
        onInteract: async () => {
          await this.dialogue.playLines(ch.stairwellInspect.backpacks, {
            allowManualAdvance: true,
            charDelayMs: 22,
          });
        },
      },
      {
        id: 'st_window',
        label: ch.stairwellPrompts.window,
        x: 5.0 * TILE_SIZE,
        y: 3.6 * TILE_SIZE,
        radius: 34,
        onInteract: async () => {
          await this.dialogue.playLines(ch.stairwellInspect.window, {
            allowManualAdvance: true,
            charDelayMs: 22,
          });
        },
      },
      {
        id: 'st_radiator',
        label: ch.stairwellPrompts.radiator,
        x: 15.2 * TILE_SIZE,
        y: 4.0 * TILE_SIZE,
        radius: 34,
        onInteract: async () => {
          await this.dialogue.playLines(ch.stairwellInspect.radiator, {
            allowManualAdvance: true,
            charDelayMs: 22,
          });
        },
      },
      {
        id: 'st_sit_ayla',
        label: ch.stairwellPrompts.sitTogether,
        x: this.ayla.sprite.x,
        y: this.ayla.sprite.y + 4,
        radius: 42,
        onInteract: async () => {
          if (!this.stairwellDone) {
            this.stairwellDone = true;
            this.resolveStairwellWarmth?.();
          }
        },
      },
    ];

    await this.director.fadeIn(650);
    this.director.assertActive();

    await this.dialogue.playLines(ch.stairwellIntroLines, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    const nar = getNarrative();
    this.mode = 'playable_stairwell';
    mobileControls.setEnabled(true);
    gameUI.showHud(
      ch.zones.winterStairwell,
      mobileControls.isTouchDevice() ? nar.ui.controlsHintMobile : nar.ui.controlsHintDesktop
    );

    await new Promise<void>((resolve) => {
      this.resolveStairwellWarmth = resolve;
    });
    this.director.assertActive();

    // --- SITTING TOGETHER BY THE RADIATOR + CHAPTER 04 WARMTH MINI-GAME! ---
    this.mode = 'cinematic';
    mobileControls.setEnabled(false);
    this.hidePrompt();
    sitGlow.setVisible(false);
    sitBadge.setVisible(false);

    const pBody = this.player.sprite.body as Phaser.Physics.Arcade.Body | undefined;
    pBody?.setVelocity(0, 0);
    if (pBody) pBody.enable = false;

    await this.player.walkTo(11.6 * TILE_SIZE, 5.6 * TILE_SIZE, 56, 'sfx_step', 'right');
    this.director.assertActive();
    this.ayla.playIdle('left');

    await this.dialogue.playLines(ch.stairwellBeforeMinigame, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    // Launch Chapter 04 Mini-Game: «УЮТ В ЗИМНЕМ ПОДЪЕЗДЕ»!
    await this.warmthGame.play();
    this.director.assertActive();

    // --- HUGGING, KISSING & FALLING ASLEEP IN THE WARM STAIRWELL! ---
    audioSystem.playBgm('bgm_first_sight', 1400, 0.36);
    this.director.zoomTo(1.42, 850);

    await Promise.all([
      this.player.walkTo(11.9 * TILE_SIZE, 5.6 * TILE_SIZE, 34, undefined, 'down'),
      this.ayla.walkTo(12.4 * TILE_SIZE, 5.6 * TILE_SIZE, 34, undefined, 'down'),
    ]);
    this.director.assertActive();

    const cozyHalo = this.add
      .ellipse(12.15 * TILE_SIZE, 5.6 * TILE_SIZE, 38, 24, 0xffd98a, 0.28)
      .setDepth(260);
    this.stageObjects.push(cozyHalo);

    this.ayla.showReactionBubble('♥', 2200);
    await this.dialogue.playLines(ch.stairwellCozyLines, {
      allowManualAdvance: true,
      charDelayMs: 24,
    });
    this.director.assertActive();

    audioSystem.playSfx('sfx_notice', 0.92, 0.72);
    await this.overlays.showArtMoment({
      textureKey: 'stairwell_cozy_sleep',
      kicker: ch.stairwellSleepModal.kicker,
      caption: ch.stairwellSleepModal.caption,
      subcaption: ch.stairwellSleepModal.subcaption,
      buttonLabel: ch.stairwellSleepModal.buttonLabel,
    });
    this.director.assertActive();

    await this.dialogue.playLines(ch.stairwellEndingLines, {
      allowManualAdvance: true,
      charDelayMs: 24,
    });
    this.director.assertActive();

    saveSystem.markChapter04Completed();
    gameUI.hideHud();
    await this.director.wait(650);
    await this.director.fadeOut(900);
  }

  private async showChapter04Finale(): Promise<void> {
    const ch = CHAPTER_04_NARRATIVE;
    this.clearStage();
    gameUI.hideHud();
    mobileControls.setEnabled(false);

    gameUI.showMenu({
      kicker: ch.finale.kicker,
      title: ch.finale.title,
      subtitle: ch.finale.subtitle,
      showRule: true,
      boxed: false,
      solidBackdrop: true,
      options: [
        {
          id: 'replay_ch04',
          label: ch.finale.replayBtn,
          action: () => {
            audioSystem.playSfx('sfx_select');
            gameUI.hideMenu();
            this.scene.restart();
          },
        },
        {
          id: 'main_menu',
          label: ch.finale.menuBtn,
          action: () => {
            audioSystem.playSfx('sfx_select');
            gameUI.hideMenu();
            this.scene.start(SCENE_KEYS.MAIN_MENU);
          },
        },
      ],
    });
  }

  private faceEachOther(a: CharacterEntity, b: CharacterEntity): void {
    const dx = b.sprite.x - a.sprite.x;
    const dy = b.sprite.y - a.sprite.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      a.playIdle(dx >= 0 ? 'right' : 'left');
      b.playIdle(dx >= 0 ? 'left' : 'right');
    } else {
      a.playIdle(dy >= 0 ? 'down' : 'up');
      b.playIdle(dy >= 0 ? 'up' : 'down');
    }
  }

  private updateCompanionFollow(
    follower: CharacterEntity | undefined,
    offsetX: number,
    offsetY: number,
    delta: number,
    maxSpeed = 66
  ): void {
    if (!follower || !this.player) return;
    const targetX = this.player.sprite.x + offsetX;
    const targetY = this.player.sprite.y + offsetY;
    const dx = targetX - follower.sprite.x;
    const dy = targetY - follower.sprite.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 7) {
      const step = Math.min(dist, (maxSpeed * delta) / 1000);
      follower.sprite.x += (dx / dist) * step;
      follower.sprite.y += (dy / dist) * step;
      const fDir: Direction =
        Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : dy >= 0 ? 'down' : 'up';
      follower.playWalk(fDir);
      follower.syncDepth();
    } else {
      follower.playIdle(this.player.facing);
    }
  }

  public update(_time: number, delta: number): void {
    // Animate gentle winter snowflakes whenever active
    if (this.snowFlakes.length > 0) {
      const dt = delta / 1000;
      for (const sf of this.snowFlakes) {
        sf.rect.x += sf.vx * dt;
        sf.rect.y += sf.vy * dt;
        if (sf.rect.y > GAME_HEIGHT + 4) {
          sf.rect.y = -4;
          sf.rect.x = Math.random() * GAME_WIDTH;
        }
        if (sf.rect.x < -4) {
          sf.rect.x = GAME_WIDTH + 4;
        }
      }
    }

    const touch = mobileControls.consumeState();
    if (touch.pausePressed) {
      this.handlePausePress();
    }
    if (touch.interactPressed) {
      this.handleActionPress();
    }

    if (this.mode === 'cinematic' || !this.player) return;

    const body = this.player.sprite.body as Phaser.Physics.Arcade.Body | undefined;
    if (!body) return;

    if (this.paused || this.dialogue.isActive() || this.interactionLocked || gameUI.isMenuOpen()) {
      body.setVelocity(0, 0);
      this.player.playIdle(this.player.facing);
      if (this.mode === 'playable_walk' || this.mode === 'playable_anticafe') {
        this.ayla?.playIdle(this.ayla.facing);
      }
      return;
    }

    let vx = 0;
    let vy = 0;
    if (this.cursors?.left.isDown || this.keys?.A.isDown) vx -= 1;
    if (this.cursors?.right.isDown || this.keys?.D.isDown) vx += 1;
    if (this.cursors?.up.isDown || this.keys?.W.isDown) vy -= 1;
    if (this.cursors?.down.isDown || this.keys?.S.isDown) vy += 1;

    if (Math.hypot(touch.moveX, touch.moveY) > 0.15) {
      vx = touch.moveX;
      vy = touch.moveY;
    }

    const speed = 70;
    const mag = Math.hypot(vx, vy);
    if (mag > 0.01) {
      const nx = vx / mag;
      const ny = vy / mag;
      body.setVelocity(nx * speed, ny * speed);
      const dir: Direction =
        Math.abs(nx) >= Math.abs(ny) ? (nx >= 0 ? 'right' : 'left') : ny >= 0 ? 'down' : 'up';
      this.player.playWalk(dir);

      this.stepCooldown -= delta;
      if (this.stepCooldown <= 0) {
        this.stepCooldown = 260;
        audioSystem.playSfx('sfx_step', 0.94 + Math.random() * 0.12, 0.34);
      }
    } else {
      body.setVelocity(0, 0);
      this.player.playIdle(this.player.facing);
    }

    this.player.syncDepth();

    // Beat 1: Winter Evening Walk triggers
    if (this.mode === 'playable_walk') {
      this.updateCompanionFollow(this.ayla, 16, 4, delta, 68);

      if (!this.walkMidDone && this.player.sprite.x >= 16.0 * TILE_SIZE) {
        this.walkMidDone = true;
        this.interactionLocked = true;
        body.setVelocity(0, 0);
        this.player.playIdle('right');
        this.ayla?.playIdle('left');
        void this.director.showBanner(CHAPTER_04_NARRATIVE.walkBanners.mid, 2000);
        void this.dialogue
          .playLines(CHAPTER_04_NARRATIVE.walkMidLines, {
            allowManualAdvance: true,
            charDelayMs: 22,
          })
          .finally(() => {
            this.interactionLocked = false;
          });
      }

      if (!this.walkArrived && this.player.sprite.x >= 27.6 * TILE_SIZE) {
        this.walkArrived = true;
        this.resolveWalkArrive?.();
      }
    }

    // Beat 2: Anti-cafe Revisit — Ayla walks with you & auto-triggers corridor kiss when entering Corridor 2!
    if (this.mode === 'playable_anticafe') {
      this.updateCompanionFollow(this.ayla, 16, -2, delta, 66);

      const tx = this.player.sprite.x / TILE_SIZE;
      const ty = this.player.sprite.y / TILE_SIZE;
      if (!this.corridorTriggered && ty >= 15.2 && tx >= 9.0 && tx <= 18.5) {
        this.corridorTriggered = true;
        this.resolveCorridorKiss?.();
        return;
      }
    }

    // Nearby interactable prompt (Anti-Cafe & Morning Stairwell)
    if (this.mode === 'playable_anticafe' || this.mode === 'playable_stairwell') {
      let nearest: Ch04Interactable | undefined;
      let bestDist = Infinity;
      for (const item of this.interactables) {
        const d = Phaser.Math.Distance.Between(
          this.player.sprite.x,
          this.player.sprite.y,
          item.x,
          item.y
        );
        if (d <= item.radius && d < bestDist) {
          bestDist = d;
          nearest = item;
        }
      }
      this.activeInteractable = nearest;
      if (nearest && this.promptContainer && this.promptBg && this.promptText) {
        this.promptText.setText(nearest.label);
        const boxW = Math.max(60, Math.ceil(this.promptText.width) + 14);
        this.promptBg.setSize(boxW, 15);
        this.promptBg.setDisplaySize(boxW, 15);
        this.promptContainer.setPosition(
          Math.round(this.player.sprite.x),
          Math.round(this.player.sprite.y - 38)
        );
        this.promptContainer.setVisible(true);
      } else {
        this.hidePrompt();
      }
    }
  }
}
