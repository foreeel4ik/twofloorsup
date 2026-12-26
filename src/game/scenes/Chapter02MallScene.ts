import Phaser from 'phaser';
import {
  FONT_FAMILY,
  GAME_HEIGHT,
  GAME_WIDTH,
  PALETTE,
  SCENE_KEYS,
  TILE_SIZE,
} from '../config/gameConfig';
import { CinematicCancelledError, CinematicDirector } from '../cinematics/CinematicDirector';
import { CHAPTER_02_NARRATIVE } from '../data/chapter02Narrative';
import {
  buildFoodCourtMap,
  buildIcherisheherWalkMap,
  buildMallAtriumMap,
  buildMinisoMap,
} from '../data/maps/chapter02Maps';
import { getNarrative } from '../data/narrative';
import { CharacterEntity } from '../entities/CharacterEntity';
import { audioSystem } from '../systems/AudioSystem';
import {
  characterAppearanceSystem,
  type CharacterId,
  type Direction,
} from '../systems/CharacterAppearanceSystem';
import { DialogueSystem } from '../systems/DialogueSystem';
import { PandaMinigame } from '../systems/PandaMinigame';
import { saveSystem } from '../systems/SaveSystem';
import { buildPhaserMap, type BuiltTilemap } from '../../services/TiledMapBuilder';
import { gameUI } from '../../ui/GameUI';
import { mobileControls } from '../../ui/MobileControls';

interface Ch02Interactable {
  id: string;
  x: number;
  y: number;
  radius: number;
  label: string;
  onInteract: () => Promise<void>;
}

type SceneMode = 'cinematic' | 'playable_miniso' | 'playable_walk';

/**
 * CHAPTER 02 — MALL ATRIUM, SQUARE FOOD COURT, MINISO PANDA MINI-GAME & PHOTO,
 * EVENING BAKU WALK & FIRST HUG AT ICHERISHEHER METRO PYRAMID.
 */
export class Chapter02MallScene extends Phaser.Scene {
  private director!: CinematicDirector;
  private dialogue!: DialogueSystem;
  private pandaGame!: PandaMinigame;

  private activeMap?: BuiltTilemap;
  private entities: CharacterEntity[] = [];
  private stageObjects: Phaser.GameObjects.GameObject[] = [];
  private stageTimers: Phaser.Time.TimerEvent[] = [];

  private mode: SceneMode = 'cinematic';
  private paused = false;
  private interactionLocked = false;
  private pandaPhotoDone = false;
  private walkMidChatDone = false;
  private metroFinaleTriggered = false;

  private player?: CharacterEntity;
  private ayla?: CharacterEntity;
  private boni?: CharacterEntity;
  private validol?: CharacterEntity;
  private nima?: CharacterEntity;
  private interactables: Ch02Interactable[] = [];
  private activeInteractable?: Ch02Interactable;
  private promptContainer?: Phaser.GameObjects.Container;
  private promptBg?: Phaser.GameObjects.Rectangle;
  private promptText?: Phaser.GameObjects.Text;
  private stepCooldown = 0;

  private resolveMinisoExit?: () => void;
  private resolveMetroArrival?: () => void;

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
    super(SCENE_KEYS.CHAPTER_02_MALL);
  }

  public create(): void {
    characterAppearanceSystem.setChapter('chapter_02');
    saveSystem.save({ activeChapter: 'chapter_02', lastScene: SCENE_KEYS.CHAPTER_02_MALL });

    this.mode = 'cinematic';
    this.paused = false;
    this.interactionLocked = false;
    this.pandaPhotoDone = false;
    this.walkMidChatDone = false;
    this.metroFinaleTriggered = false;
    this.resolveMinisoExit = undefined;
    this.resolveMetroArrival = undefined;

    this.cameras.main.setBackgroundColor(PALETTE.darkBackdrop);
    mobileControls.setEnabled(false);
    gameUI.hideMenu();
    gameUI.hideHud();
    gameUI.hideBanner();
    gameUI.hideTitleCard();

    this.director = new CinematicDirector(this);
    this.dialogue = new DialogueSystem(this);
    this.pandaGame = new PandaMinigame(this);

    this.bindInput();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.director.cancel();
      this.dialogue.close();
      this.pandaGame.closeAll();
      this.clearStage();
      gameUI.hideHud();
      gameUI.hideMenu();
      gameUI.hideBanner();
      gameUI.hideTitleCard();
      mobileControls.setEnabled(false);
    });

    this.time.delayedCall(20, () => {
      void this.runChapter02();
    });
  }

  private bindInput(): void {
    const kb = this.input.keyboard;
    if (kb) {
      this.cursors = kb.createCursorKeys();
      this.keys = {
        W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        E: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        SPACE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        ESC: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      };

      this.keys.E.on('down', () => this.handleActionPress());
      this.keys.SPACE.on('down', () => this.handleActionPress());
      this.keys.ESC.on('down', () => this.handlePausePress());
    }
  }

  private handleActionPress(): void {
    if (this.paused || gameUI.isMenuOpen()) return;
    if (this.dialogue.isActive()) {
      this.dialogue.handleAdvanceInput();
      return;
    }
    if (this.mode === 'cinematic' || this.interactionLocked) return;
    if (this.activeInteractable) {
      void this.triggerInteractable(this.activeInteractable);
    }
  }

  private handlePausePress(): void {
    if (this.mode === 'cinematic' || this.dialogue.isActive() || this.interactionLocked) return;
    if (this.paused) {
      this.resumeFromPause();
    } else {
      this.openPauseMenu();
    }
  }

  private openPauseMenu(): void {
    if (this.paused) return;
    this.paused = true;
    const nar = getNarrative();
    audioSystem.playSfx('sfx_select', 0.9, 0.7);

    gameUI.showMenu({
      title: nar.ui.pausedTitle,
      boxed: true,
      solidBackdrop: false,
      onCancel: () => this.resumeFromPause(),
      options: [
        {
          id: 'resume',
          label: nar.ui.resume,
          action: () => this.resumeFromPause(),
        },
        {
          id: 'restart_ch02',
          label: CHAPTER_02_NARRATIVE.btnReplayCh02,
          action: () => {
            audioSystem.playSfx('sfx_select');
            gameUI.hideMenu();
            this.scene.restart();
          },
        },
        {
          id: 'menu',
          label: nar.ui.backToMenu,
          action: () => {
            audioSystem.playSfx('sfx_select');
            gameUI.hideMenu();
            this.scene.start(SCENE_KEYS.MAIN_MENU);
          },
        },
      ],
    });
  }

  private resumeFromPause(): void {
    if (!this.paused) return;
    this.paused = false;
    audioSystem.playSfx('sfx_select', 1.1, 0.55);
    gameUI.hideMenu();
  }

  private async triggerInteractable(item: Ch02Interactable): Promise<void> {
    if (this.interactionLocked) return;
    this.interactionLocked = true;
    this.hidePrompt();
    if (this.player) {
      const body = this.player.sprite.body as Phaser.Physics.Arcade.Body | undefined;
      body?.setVelocity(0, 0);
      this.player.playIdle(this.player.facing);
    }
    try {
      await item.onInteract();
    } finally {
      this.interactionLocked = false;
    }
  }

  private spawnCharacter(
    id: CharacterId,
    tileX: number,
    tileY: number,
    facing: Direction = 'down',
    enablePhysics = false,
    explicitOutfit?: string
  ): CharacterEntity {
    const ent = new CharacterEntity({
      scene: this,
      characterId: id,
      x: tileX * TILE_SIZE,
      y: tileY * TILE_SIZE,
      facing,
      enablePhysics,
      outfitId: explicitOutfit,
    });
    this.entities.push(ent);
    return ent;
  }

  private clearStage(): void {
    for (const t of this.stageTimers) {
      t.remove(false);
    }
    this.stageTimers = [];

    for (const ent of this.entities) {
      try {
        ent.destroy();
      } catch {
        // Already destroyed on shutdown
      }
    }
    this.entities = [];
    this.player = undefined;
    this.ayla = undefined;
    this.boni = undefined;
    this.validol = undefined;
    this.nima = undefined;
    this.interactables = [];
    this.activeInteractable = undefined;

    for (const obj of this.stageObjects) {
      try {
        if (obj.active) obj.destroy();
      } catch {
        // Ignore already-destroyed objects
      }
    }
    this.stageObjects = [];
    this.promptContainer = undefined;
    this.promptBg = undefined;
    this.promptText = undefined;

    try {
      this.activeMap?.destroy();
    } catch {
      // Ignore already-destroyed tilemap
    }
    this.activeMap = undefined;
  }

  private createWorldPrompt(): void {
    this.promptBg = this.add
      .rectangle(0, 0, 84, 15, 0x0f1424, 0.94)
      .setStrokeStyle(1, 0xf2b866, 0.95);
    this.promptText = this.add
      .text(0, 0, '[E]', {
        fontFamily: FONT_FAMILY,
        fontSize: '6px',
        color: '#f4eee1',
        resolution: 3,
      })
      .setOrigin(0.5);
    this.promptContainer = this.add
      .container(0, 0, [this.promptBg, this.promptText])
      .setDepth(5600)
      .setVisible(false);
    this.stageObjects.push(this.promptContainer);
  }

  private hidePrompt(): void {
    this.promptContainer?.setVisible(false);
  }

  private createLetterbox(): { top: Phaser.GameObjects.Rectangle; bot: Phaser.GameObjects.Rectangle } {
    const top = this.add
      .rectangle(GAME_WIDTH / 2, 7, GAME_WIDTH, 14, 0x06070d, 0.94)
      .setScrollFactor(0)
      .setDepth(8200);
    const bot = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 7, GAME_WIDTH, 14, 0x06070d, 0.94)
      .setScrollFactor(0)
      .setDepth(8200);
    this.stageObjects.push(top, bot);
    return { top, bot };
  }

  /**
   * Fast energetic screen-swipe transition (for Mall -> Food Court!)
   */
  private async playSwipeTransition(mainText: string, subText: string): Promise<void> {
    this.director.assertActive();
    const wipe = this.add
      .rectangle(-GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH + 24, GAME_HEIGHT, 0x090b12, 1)
      .setScrollFactor(0)
      .setDepth(9200);
    this.stageObjects.push(wipe);

    await new Promise<void>((resolve) => {
      this.tweens.add({
        targets: wipe,
        x: GAME_WIDTH / 2,
        duration: 320,
        ease: 'Cubic.easeInOut',
        onComplete: () => resolve(),
      });
    });
    this.director.assertActive();
    await this.director.showTitleCard(mainText, subText, 1450);
    this.director.assertActive();
  }

  // ============================================================================
  // MASTER CHAPTER 02 STORY SEQUENCE
  // ============================================================================
  private async runChapter02(): Promise<void> {
    try {
      const ch = CHAPTER_02_NARRATIVE;

      // Chapter 02 opening title card
      audioSystem.playBgm('bgm_mall', 1000, 0.36);
      await this.director.showTitleCard(ch.titleMain, ch.titleSub, 1750);
      this.director.assertActive();

      // BEAT 1 — Mall Atrium, Escalator & White Stone Bench
      await this.playMallAtriumBeat();
      this.director.assertActive();

      // BEAT 2 — Sharp Swipe -> Square Food Court + Buzzer + Ayla "Я с тобой!"
      await this.playFoodCourtBeat();
      this.director.assertActive();

      // BEAT 3 — Miniso Store Exploration + Panda Mini-Game + Iconic Photo
      await this.playMinisoInteractiveBeat();
      this.director.assertActive();

      // BEAT 4 — Evening Baku Walk & First Hug at Icherisheher Metro Pyramid
      await this.playEveningWalkAndMetroBeat();
      this.director.assertActive();

      // Chapter 02 Finale!
      saveSystem.markChapter02Completed();
      this.showChapter02Finale();
    } catch (err) {
      if (err instanceof CinematicCancelledError) return;
      throw err;
    }
  }

  // ============================================================================
  // BEAT 1: MALL ATRIUM, ESCALATOR & WHITE STONE BENCH
  // ============================================================================
  private async playMallAtriumBeat(): Promise<void> {
    const ch = CHAPTER_02_NARRATIVE;
    this.mode = 'cinematic';
    mobileControls.setEnabled(false);
    gameUI.hideHud();
    this.clearStage();

    this.activeMap = buildPhaserMap(this, buildMallAtriumMap(), { withPhysicsColliders: false });
    this.createLetterbox();

    // Subtle moving escalator step gleam lines so the escalator visibly rides upward!
    for (let i = 0; i < 6; i++) {
      const bar = this.add
        .rectangle(13 * TILE_SIZE, (17.5 - i) * TILE_SIZE, 28, 2, 0xffe48a, 0.55)
        .setDepth(50);
      this.stageObjects.push(bar);
      this.tweens.add({
        targets: bar,
        y: 12 * TILE_SIZE,
        duration: Math.round(((bar.y - 12 * TILE_SIZE) / (6 * TILE_SIZE)) * 1800),
        repeat: -1,
        onRepeat: () => {
          bar.y = 17.8 * TILE_SIZE;
        },
      });
    }

    // Everyone is ALREADY sitting on the sculptural white stone bench island waiting for him!
    this.boni = this.spawnCharacter('boni', 10.1, 7.1, 'down');
    this.validol = this.spawnCharacter('validol', 11.8, 7.1, 'down');
    this.nima = this.spawnCharacter('nima', 13.6, 7.1, 'down');
    this.ayla = this.spawnCharacter('girlfriend', 15.4, 7.1, 'down');

    // Subtle casual mall background shoppers strolling in the distance
    const shopper1 = this.spawnCharacter('npc_2', 5.2, 5.4, 'right');
    const shopper2 = this.spawnCharacter('npc_5', 20.4, 9.6, 'left');
    void shopper1.walkPath(
      [
        { x: 7.5 * TILE_SIZE, y: 5.4 * TILE_SIZE },
        { x: 4.5 * TILE_SIZE, y: 5.4 * TILE_SIZE },
      ],
      24
    );
    void shopper2.walkPath(
      [
        { x: 18.2 * TILE_SIZE, y: 9.6 * TILE_SIZE },
        { x: 21.0 * TILE_SIZE, y: 9.6 * TILE_SIZE },
      ],
      22
    );

    // Protagonist starts at the bottom of the escalator riding UP!
    this.player = this.spawnCharacter('protagonist', 13, 17.1, 'up');

    const cam = this.cameras.main;
    cam.setZoom(1);
    cam.setBounds(0, 0, this.activeMap.worldWidth, this.activeMap.worldHeight);
    cam.centerOn(13 * TILE_SIZE, 13.5 * TILE_SIZE);

    await this.director.fadeIn(650);
    this.director.showBanner(ch.atriumBanner, 2500);

    // Ride smoothly up the escalator (gliding upward while standing facing up!)
    cam.startFollow(this.player.sprite, true, 0.1, 0.1);
    this.player.playIdle('up');
    await new Promise<void>((resolve) => {
      this.tweens.add({
        targets: this.player!.sprite,
        y: 11.7 * TILE_SIZE,
        duration: 2100,
        ease: 'Linear',
        onUpdate: () => this.player?.syncDepth(),
        onComplete: () => resolve(),
      });
    });
    this.director.assertActive();

    // Steps off escalator onto the marble atrium and spots the crew on the white stone bench!
    await this.player.walkTo(13 * TILE_SIZE, 10.2 * TILE_SIZE, 52, 'sfx_step', 'up');
    this.director.assertActive();

    // Gentle camera pan up slightly to frame the white stone bench & all 4 friends
    await this.director.panTo(13 * TILE_SIZE, 8.2 * TILE_SIZE, 750, 'Sine.easeInOut');
    this.boni.showFloatingLabel('БОНИ', 2800);
    this.validol.showFloatingLabel('ВОЛИДОЛ', 2800);
    this.nima.showFloatingLabel('НИМА', 2800);
    this.ayla.showFloatingLabel('АЙЛА', 2800);

    await this.dialogue.playLines(ch.escalatorThoughts, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    // Walk up right in front of the white stone bench & greet everyone
    await this.player.walkTo(13 * TILE_SIZE, 8.8 * TILE_SIZE, 56, 'sfx_step', 'up');
    this.director.assertActive();

    // Friends stand/turn warmly toward him!
    this.boni.playIdle('down');
    this.validol.playIdle('down');
    this.nima.playIdle('down');
    this.ayla.playIdle('down');
    this.boni.showReactionBubble('!', 900);
    audioSystem.playSfx('sfx_notice', 1.05, 0.55);

    await this.dialogue.playLines(ch.atriumGreeting, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    await this.director.wait(300);
  }

  // ============================================================================
  // BEAT 2: SHARP SWIPE -> SQUARE FOOD COURT (PIZZA!) + BUZZER + AYLA "Я С ТОБОЙ!"
  // ============================================================================
  private async playFoodCourtBeat(): Promise<void> {
    const ch = CHAPTER_02_NARRATIVE;
    this.mode = 'cinematic';

    // Energetic swipe transition directly into the Food Court!
    await this.playSwipeTransition(ch.swipeToFoodCourtMain, ch.swipeToFoodCourtSub);
    this.director.assertActive();

    this.clearStage();
    this.activeMap = buildPhaserMap(this, buildFoodCourtMap(), { withPhysicsColliders: false });
    this.createLetterbox();

    // Populate surrounding food-court tables with bustling mall diners eating & chatting!
    const diners: Array<{ id: CharacterId; x: number; y: number; dir: Direction }> = [
      { id: 'npc_1', x: 4.2, y: 7.2, dir: 'right' },
      { id: 'npc_2', x: 6.8, y: 7.2, dir: 'left' },
      { id: 'npc_3', x: 10.2, y: 7.2, dir: 'right' },
      { id: 'npc_4', x: 12.8, y: 7.2, dir: 'left' },
      { id: 'npc_5', x: 16.2, y: 7.2, dir: 'right' },
      { id: 'npc_6', x: 18.8, y: 7.2, dir: 'left' },
      { id: 'npc_2', x: 4.2, y: 12.2, dir: 'right' },
      { id: 'npc_3', x: 18.8, y: 12.2, dir: 'left' },
      { id: 'npc_4', x: 5.2, y: 16.2, dir: 'right' },
      { id: 'npc_1', x: 17.8, y: 16.2, dir: 'left' },
    ];
    for (const d of diners) {
      this.spawnCharacter(d.id, d.x, d.y, d.dir);
    }

    // Subtle cashiers behind the square perimeter restaurants!
    this.spawnCharacter('npc_5', 4.5, 3.0, 'down');
    this.spawnCharacter('npc_6', 10.0, 3.0, 'down');
    this.spawnCharacter('npc_1', 15.0, 3.0, 'down');

    // Our group seated around the central mall table (x=11..12, y=12):
    // Top chairs: Boni (11.2, 11.1) & Validol (12.8, 11.1) facing down
    // Right end of table: Nima (13.9, 12.2) facing left
    // Bottom chairs: Protagonist (11.2, 13.5) & Ayla (12.8, 13.5) facing up
    this.boni = this.spawnCharacter('boni', 11.2, 11.1, 'down');
    this.validol = this.spawnCharacter('validol', 12.8, 11.1, 'down');
    this.nima = this.spawnCharacter('nima', 13.9, 12.2, 'left');
    this.player = this.spawnCharacter('protagonist', 11.2, 13.5, 'up');
    this.ayla = this.spawnCharacter('girlfriend', 12.8, 13.5, 'up');

    // Visible retro red food-court buzzer ("пищалка") right in front of Protagonist on the table!
    const buzzerBase = this.add
      .rectangle(11.2 * TILE_SIZE, 12.6 * TILE_SIZE, 7, 5, 0x262936, 1)
      .setStrokeStyle(1, 0x0b0d14, 1)
      .setDepth(4200);
    const buzzerLed = this.add
      .circle(11.2 * TILE_SIZE, 12.6 * TILE_SIZE, 2, 0xd93848, 0.75)
      .setDepth(4205);
    const buzzerGlow = this.add
      .circle(11.2 * TILE_SIZE, 12.6 * TILE_SIZE, 11, 0xff3b4e, 0)
      .setDepth(4204)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.stageObjects.push(buzzerBase, buzzerLed, buzzerGlow);

    const cam = this.cameras.main;
    cam.setZoom(1);
    cam.setBounds(0, 0, this.activeMap.worldWidth, this.activeMap.worldHeight);
    cam.centerOn(12 * TILE_SIZE, 11.5 * TILE_SIZE);

    await this.director.fadeIn(450);
    this.director.showBanner(ch.foodCourtBanner, 2400);

    // Brief establishing beat of the lively square food court before chatting
    await this.director.wait(500);
    await this.dialogue.playLines(ch.foodCourtTableChat, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    // --- THE BUZZER GOES OFF! ("пищалка пищит за пиццей!") ---
    audioSystem.playSfx('sfx_buzzer', 1.0, 0.9);
    const buzzTween = this.tweens.add({
      targets: [buzzerBase, buzzerLed],
      x: '+=2',
      duration: 45,
      yoyo: true,
      repeat: 12,
    });
    const glowTween = this.tweens.add({
      targets: buzzerGlow,
      alpha: { from: 0.75, to: 0.08 },
      scale: { from: 1.5, to: 0.8 },
      duration: 140,
      yoyo: true,
      repeat: 5,
    });
    this.player.showReactionBubble('!', 1100);
    await this.director.wait(720);
    audioSystem.playSfx('sfx_buzzer', 1.04, 0.75);
    await this.director.wait(450);
    buzzTween.stop();
    glowTween.stop();
    this.director.assertActive();

    await this.dialogue.playLines(ch.buzzerAlertLines, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    // Protagonist picks up the buzzer & stands up from the table to walk to the PIZZA counter!
    buzzerBase.setVisible(false);
    buzzerLed.setVisible(false);
    buzzerGlow.setVisible(false);

    cam.startFollow(this.player.sprite, true, 0.1, 0.1);
    await this.player.walkPath(
      [
        { x: 9.2 * TILE_SIZE, y: 13.5 * TILE_SIZE },
        { x: 9.2 * TILE_SIZE, y: 9.8 * TILE_SIZE },
      ],
      56,
      'sfx_step'
    );
    this.director.assertActive();

    // --- AYLA JUMPS UP AND RUNS OVER: "Я С ТОБОЙ!" ---
    this.ayla.showReactionBubble('!', 850);
    audioSystem.playSfx('sfx_notice', 1.15, 0.6);
    await this.ayla.walkPath(
      [
        { x: 12.8 * TILE_SIZE, y: 14.3 * TILE_SIZE },
        { x: 15.0 * TILE_SIZE, y: 14.3 * TILE_SIZE },
        { x: 15.0 * TILE_SIZE, y: 9.8 * TILE_SIZE },
        { x: 10.7 * TILE_SIZE, y: 9.8 * TILE_SIZE },
      ],
      86,
      'sfx_step'
    );
    this.director.assertActive();

    this.player.playIdle('right');
    this.ayla.playIdle('left');

    await this.dialogue.playLines(ch.aylaFollowsMe, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    // Walk side-by-side to the PIZZA restaurant counter (x = 13..16, y = 3)!
    await Promise.all([
      this.player.walkPath(
        [
          { x: 14.0 * TILE_SIZE, y: 9.8 * TILE_SIZE },
          { x: 14.0 * TILE_SIZE, y: 4.4 * TILE_SIZE, forcedDir: 'up' },
        ],
        54,
        'sfx_step'
      ),
      this.ayla.walkPath(
        [
          { x: 15.2 * TILE_SIZE, y: 9.8 * TILE_SIZE },
          { x: 15.2 * TILE_SIZE, y: 4.4 * TILE_SIZE, forcedDir: 'up' },
        ],
        54
      ),
    ]);
    this.director.assertActive();

    this.player.playIdle('right');
    this.ayla.playIdle('left');
    await this.dialogue.playLines(ch.counterBanter, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    await this.director.fadeOut(550);
  }

  // ============================================================================
  // BEAT 3: PLAYABLE MINISO STORE + PANDA MINI-GAME + ICONIC PHOTO!
  // ============================================================================
  private async playMinisoInteractiveBeat(): Promise<void> {
    const ch = CHAPTER_02_NARRATIVE;
    await this.director.showTitleCard(ch.swipeToMinisoMain, ch.swipeToMinisoSub, 1500);
    this.director.assertActive();

    this.clearStage();
    this.activeMap = buildPhaserMap(this, buildMinisoMap(), { withPhysicsColliders: true });
    this.createWorldPrompt();

    // Spawn player with physics near Miniso entrance, plus Ayla, Boni, Validol & Nima browsing the store!
    this.player = this.spawnCharacter('protagonist', 10.8, 12.0, 'up', true);
    this.ayla = this.spawnCharacter('girlfriend', 12.2, 6.2, 'up');
    this.boni = this.spawnCharacter('boni', 17.6, 5.2, 'right');
    this.validol = this.spawnCharacter('validol', 3.6, 5.8, 'left');
    this.nima = this.spawnCharacter('nima', 7.4, 9.6, 'up');

    // Subtle sparkling highlight above the central Panda Plush Shelf so the player spots it immediately!
    const pandaSparkle = this.add
      .star(10.8 * TILE_SIZE, 2.7 * TILE_SIZE, 4, 2, 5, 0xffd166, 0.95)
      .setDepth(4500);
    this.stageObjects.push(pandaSparkle);
    this.tweens.add({
      targets: pandaSparkle,
      y: pandaSparkle.y - 3,
      alpha: { from: 0.95, to: 0.35 },
      duration: 850,
      yoyo: true,
      repeat: -1,
    });

    if (this.activeMap.colliders) {
      this.physics.add.collider(this.player.sprite, this.activeMap.colliders);
    }

    const cam = this.cameras.main;
    cam.setZoom(1);
    cam.setBounds(0, 0, this.activeMap.worldWidth, this.activeMap.worldHeight);
    cam.startFollow(this.player.sprite, true, 0.14, 0.14);

    // Setup Miniso interactive points
    this.interactables = [
      {
        id: 'miniso_panda_shelf',
        x: 10.8 * TILE_SIZE,
        y: 3.6 * TILE_SIZE,
        radius: 34,
        label: ch.minisoLabels.pandaShelf,
        onInteract: async () => {
          await this.runPandaGameAndPhotoSequence(pandaSparkle);
        },
      },
      {
        id: 'miniso_ayla',
        x: this.ayla.sprite.x,
        y: this.ayla.sprite.y,
        radius: 30,
        label: ch.minisoLabels.ayla,
        onInteract: async () => {
          this.faceEachOther(this.player!, this.ayla!);
          await this.dialogue.playLines(
            this.pandaPhotoDone ? ch.minisoInteractions.aylaAfter : ch.minisoInteractions.aylaBefore,
            { allowManualAdvance: true, charDelayMs: 22 }
          );
        },
      },
      {
        id: 'miniso_boni',
        x: this.boni.sprite.x,
        y: this.boni.sprite.y,
        radius: 30,
        label: ch.minisoLabels.boni,
        onInteract: async () => {
          this.faceEachOther(this.player!, this.boni!);
          await this.dialogue.playLines(
            this.pandaPhotoDone ? ch.minisoInteractions.boniAfter : ch.minisoInteractions.boniBefore,
            { allowManualAdvance: true, charDelayMs: 22 }
          );
        },
      },
      {
        id: 'miniso_validol',
        x: this.validol.sprite.x,
        y: this.validol.sprite.y,
        radius: 30,
        label: ch.minisoLabels.validol,
        onInteract: async () => {
          this.faceEachOther(this.player!, this.validol!);
          await this.dialogue.playLines(
            this.pandaPhotoDone
              ? ch.minisoInteractions.validolAfter
              : ch.minisoInteractions.validolBefore,
            { allowManualAdvance: true, charDelayMs: 22 }
          );
        },
      },
      {
        id: 'miniso_nima',
        x: this.nima.sprite.x,
        y: this.nima.sprite.y,
        radius: 30,
        label: ch.minisoLabels.nima,
        onInteract: async () => {
          this.faceEachOther(this.player!, this.nima!);
          await this.dialogue.playLines(
            this.pandaPhotoDone ? ch.minisoInteractions.nimaAfter : ch.minisoInteractions.nimaBefore,
            { allowManualAdvance: true, charDelayMs: 22 }
          );
        },
      },
      {
        id: 'miniso_pillows',
        x: 15.5 * TILE_SIZE,
        y: 3.6 * TILE_SIZE,
        radius: 28,
        label: ch.minisoLabels.pillows,
        onInteract: async () => {
          await this.dialogue.playLines(ch.minisoInteractions.pillows, {
            allowManualAdvance: true,
            charDelayMs: 20,
          });
        },
      },
      {
        id: 'miniso_register',
        x: 16.5 * TILE_SIZE,
        y: 11.4 * TILE_SIZE,
        radius: 28,
        label: ch.minisoLabels.register,
        onInteract: async () => {
          await this.dialogue.playLines(ch.minisoInteractions.register, {
            allowManualAdvance: true,
            charDelayMs: 20,
          });
        },
      },
      {
        id: 'miniso_exit',
        x: 10.8 * TILE_SIZE,
        y: 13.8 * TILE_SIZE,
        radius: 30,
        label: ch.minisoLabels.exitStore,
        onInteract: async () => {
          if (!this.pandaPhotoDone) {
            await this.dialogue.playLines(ch.minisoInteractions.exitNotReady, {
              allowManualAdvance: true,
              charDelayMs: 22,
            });
            return;
          }
          this.resolveMinisoExit?.();
        },
      },
    ];

    await this.director.fadeIn(550);
    await this.dialogue.playLines(ch.minisoIntroLines, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    // Enable playable Miniso exploration!
    this.mode = 'playable_miniso';
    const nar = getNarrative();
    const hint = mobileControls.isTouchDevice() ? nar.ui.controlsHintMobile : nar.ui.controlsHintDesktop;
    gameUI.showHud(ch.minisoHudZone, hint);
    mobileControls.setEnabled(true);

    // Wait until player finishes Panda photo and exits Miniso!
    await new Promise<void>((resolve) => {
      this.resolveMinisoExit = resolve;
    });
    this.director.assertActive();

    this.mode = 'cinematic';
    mobileControls.setEnabled(false);
    gameUI.hideHud();
    this.hidePrompt();
    await this.director.fadeOut(550);
  }

  private async runPandaGameAndPhotoSequence(sparkle: Phaser.GameObjects.Star): Promise<void> {
    const ch = CHAPTER_02_NARRATIVE;
    this.mode = 'cinematic';
    mobileControls.setEnabled(false);
    this.hidePrompt();

    if (!this.pandaPhotoDone) {
      await this.dialogue.playLines(ch.pandaGameIntro, {
        allowManualAdvance: true,
        charDelayMs: 22,
      });
      this.director.assertActive();
    }

    // Launch the single-player Miniso Panda Catch Mini-Game!
    await this.pandaGame.play();
    this.director.assertActive();

    // --- ICONIC MINISO PANDA PHOTO MOMENT! ---
    sparkle.setVisible(false);
    this.pandaPhotoDone = true;

    // Protagonist picks up the plush panda (literally switches sprite to holdingPanda!)
    // and stands right in front of the colorful Miniso neck-pillow & plush wall!
    this.player!.setOutfit('mall_hoodie_panda');
    await Promise.all([
      this.player!.walkTo(10.8 * TILE_SIZE, 4.3 * TILE_SIZE, 64, 'sfx_step', 'down'),
      this.ayla!.walkTo(10.8 * TILE_SIZE, 7.2 * TILE_SIZE, 64),
    ]);
    this.director.assertActive();
    this.player!.playIdle('down');
    this.ayla!.playIdle('up');
    this.ayla!.showReactionBubble('★', 900);

    await this.director.wait(450);

    // Camera shutter sound + bright white flash!
    audioSystem.playSfx('sfx_camera', 1.0, 0.95);
    const flash = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0xffffff, 0.95)
      .setScrollFactor(0)
      .setDepth(9500);
    this.stageObjects.push(flash);
    await new Promise<void>((resolve) => {
      this.tweens.add({
        targets: flash,
        alpha: 0,
        duration: 420,
        ease: 'Quad.easeOut',
        onComplete: () => {
          flash.destroy();
          resolve();
        },
      });
    });
    this.director.assertActive();

    // Display the crisp retro Polaroid photograph snapped by Ayla!
    await this.pandaGame.showPolaroidPhoto(
      'miniso_panda_photo',
      ch.pandaPhotoPolaroid.caption,
      ch.pandaPhotoPolaroid.subcaption,
      ch.pandaPhotoPolaroid.closeBtn
    );
    this.director.assertActive();

    // Put the plush panda gently back on the shelf & chat warmly
    await this.dialogue.playLines(ch.afterPhotoLines, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    this.player!.setOutfit('mall_hoodie');
    // Update Ayla's interactable coordinates since she walked over to take the photo!
    const aylaInt = this.interactables.find((i) => i.id === 'miniso_ayla');
    if (aylaInt && this.ayla) {
      aylaInt.x = this.ayla.sprite.x;
      aylaInt.y = this.ayla.sprite.y;
    }

    // Highlight Miniso exit softly so the player knows they can walk out whenever ready!
    const exitGlow = this.add
      .rectangle(10.8 * TILE_SIZE, 14.3 * TILE_SIZE, 54, 12, 0xf2b866, 0.25)
      .setDepth(30);
    this.stageObjects.push(exitGlow);
    this.tweens.add({
      targets: exitGlow,
      alpha: 0.55,
      duration: 800,
      yoyo: true,
      repeat: -1,
    });

    // Return smoothly to Miniso exploration (or they can walk right out the door!)
    this.mode = 'playable_miniso';
    mobileControls.setEnabled(true);
    gameUI.updateHudZone('ГЛАВА 02 — MINISO • МОЖНО ВЫХОДИТЬ ГУЛЯТЬ ↓');
  }

  // ============================================================================
  // BEAT 4: EVENING BAKU WALK & FIRST HUG AT ICHERISHEHER METRO PYRAMID!
  // ============================================================================
  private async playEveningWalkAndMetroBeat(): Promise<void> {
    const ch = CHAPTER_02_NARRATIVE;
    audioSystem.playBgm('bgm_street', 1200, 0.36);
    await this.director.showTitleCard(ch.swipeToWalkMain, ch.swipeToWalkSub, 1650);
    this.director.assertActive();

    this.clearStage();
    this.activeMap = buildPhaserMap(this, buildIcherisheherWalkMap(), { withPhysicsColliders: true });
    this.createWorldPrompt();

    // --- PLACE THE ICONIC 128x96 ICHERISHEHER METRO GLASS PYRAMID LANDMARK! ---
    const pyramid = this.add
      .image(28.5 * TILE_SIZE, 4.9 * TILE_SIZE, 'icherisheher_pyramid')
      .setOrigin(0.5, 0.5)
      .setDepth(110);
    this.stageObjects.push(pyramid);

    // Crisp retro pixel sign above the glass pyramid entrance: "İÇƏRİŞƏHƏR"
    const metroSign = this.add
      .text(28.5 * TILE_SIZE, 1.3 * TILE_SIZE, 'İÇƏRİŞƏHƏR', {
        fontFamily: FONT_FAMILY,
        fontSize: '6px',
        color: '#ffe8b8',
        backgroundColor: '#121828',
        padding: { x: 4, y: 2 },
        resolution: 3,
      })
      .setOrigin(0.5)
      .setDepth(4400);
    this.stageObjects.push(metroSign);

    // Subtle warm golden evening haze tint over the Baku promenade
    const eveningTint = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x161b33, 0.14)
      .setScrollFactor(0)
      .setDepth(4100);
    this.stageObjects.push(eveningTint);

    // Spawn the ENTIRE crew together near west end of Baku promenade alongside Old City fortress walls!
    this.player = this.spawnCharacter('protagonist', 5.4, 8.8, 'right', true);
    this.ayla = this.spawnCharacter('girlfriend', 6.8, 9.6, 'left');
    this.boni = this.spawnCharacter('boni', 3.6, 8.2, 'right');
    this.validol = this.spawnCharacter('validol', 3.8, 10.2, 'right');
    this.nima = this.spawnCharacter('nima', 4.6, 10.6, 'up');

    if (this.activeMap.colliders) {
      this.physics.add.collider(this.player.sprite, this.activeMap.colliders);
    }

    const cam = this.cameras.main;
    cam.setZoom(1);
    cam.setBounds(0, 0, this.activeMap.worldWidth, this.activeMap.worldHeight);
    cam.startFollow(this.player.sprite, true, 0.12, 0.12);

    await this.director.fadeIn(700);
    this.director.showBanner('БАКУ — ВЕЧЕРНЯЯ ПРОГУЛКА', 2500);

    // Everyone decides to walk Ayla to Icherisheher Metro TOGETHER!
    await this.dialogue.playLines(ch.walkGroupStart, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    this.player.playIdle('right');
    this.ayla.playIdle('right');
    this.boni.playIdle('right');
    this.validol.playIdle('right');
    this.nima.playIdle('right');

    // Enable playable evening stroll ALL TOGETHER east toward Icherisheher Metro!
    this.mode = 'playable_walk';
    this.walkMidChatDone = false;
    this.metroFinaleTriggered = false;
    const nar = getNarrative();
    const hint = mobileControls.isTouchDevice() ? nar.ui.controlsHintMobile : nar.ui.controlsHintDesktop;
    gameUI.showHud(ch.walkNearMetroPrompt, hint);
    mobileControls.setEnabled(true);

    // Wait until the whole crew strolls east to the glowing Glass Pyramid!
    await new Promise<void>((resolve) => {
      this.resolveMetroArrival = resolve;
    });
    this.director.assertActive();

    // =========================================================================
    // FINALE: ICHERISHEHER METRO PYRAMID — GROUP GOODBYE, AWKWARD PAUSE,
    // BONI HUGS FIRST, PROTAGONIST HUGS SECOND!
    // =========================================================================
    this.mode = 'cinematic';
    mobileControls.setEnabled(false);
    gameUI.hideHud();
    this.hidePrompt();
    this.createLetterbox();

    const body = this.player.sprite.body as Phaser.Physics.Arcade.Body | undefined;
    body?.setVelocity(0, 0);

    this.director.showBanner(ch.metroPyramidBanner, 2800);

    // Everyone walks cleanly into a cozy semicircle right in front of the glowing Glass Pyramid!
    await Promise.all([
      this.ayla.walkTo(29.4 * TILE_SIZE, 9.4 * TILE_SIZE, 52),
      this.boni.walkTo(26.9 * TILE_SIZE, 8.7 * TILE_SIZE, 54),
      this.player.walkTo(27.1 * TILE_SIZE, 10.1 * TILE_SIZE, 52, 'sfx_step'),
      this.nima.walkTo(25.6 * TILE_SIZE, 9.2 * TILE_SIZE, 54),
      this.validol.walkTo(25.6 * TILE_SIZE, 10.6 * TILE_SIZE, 54),
    ]);
    this.director.assertActive();

    this.ayla.playIdle('left');
    this.boni.playIdle('right');
    this.player.playIdle('right');
    this.nima.playIdle('right');
    this.validol.playIdle('right');

    await this.director.panTo(28.0 * TILE_SIZE, 7.3 * TILE_SIZE, 950, 'Sine.easeInOut');
    this.director.assertActive();

    await this.dialogue.playLines(ch.metroGoodbyeLines, {
      allowManualAdvance: true,
      charDelayMs: 24,
    });
    this.director.assertActive();

    // --- FUNNY REAL-LIFE AWKWARD PAUSE: "ЗАТУПИЛИ, ОБНИМАТЬСЯ ИЛИ НЕТ?" ---
    this.player.showReactionBubble('…', 1300);
    this.nima.showReactionBubble('…', 1300);
    this.boni.showReactionBubble('…', 1300);
    this.ayla.showReactionBubble('…', 1300);
    await this.director.wait(950);

    await this.dialogue.playLines(ch.metroAwkwardPauseLines, {
      allowManualAdvance: true,
      charDelayMs: 24,
    });
    this.director.assertActive();

    const playFriendHug = async (
      friend: CharacterEntity,
      hugTextureKey: string,
      homeX: number,
      homeY: number,
      line: (typeof ch.groupHugLines)[keyof typeof ch.groupHugLines]
    ): Promise<void> => {
      friend.showReactionBubble('!', 700);
      await this.dialogue.playLines([line], {
        allowManualAdvance: true,
        charDelayMs: 22,
      });
      this.director.assertActive();

      await Promise.all([
        friend.walkTo(28.6 * TILE_SIZE, 9.4 * TILE_SIZE, 56, 'sfx_step'),
        this.ayla!.walkTo(29.1 * TILE_SIZE, 9.4 * TILE_SIZE, 40),
      ]);
      this.director.assertActive();

      friend.sprite.setVisible(false);
      this.ayla!.sprite.setVisible(false);
      const hugSpr = this.add
        .image(28.8 * TILE_SIZE, 9.4 * TILE_SIZE, hugTextureKey)
        .setOrigin(0.5, 0.88)
        .setDepth(300);
      this.stageObjects.push(hugSpr);
      audioSystem.playSfx('sfx_select', 1.1, 0.45);
      await this.director.wait(980);
      this.director.assertActive();

      hugSpr.destroy();
      friend.sprite.setPosition(28.4 * TILE_SIZE, 9.4 * TILE_SIZE).setVisible(true);
      this.ayla!.sprite.setPosition(29.4 * TILE_SIZE, 9.4 * TILE_SIZE).setVisible(true);
      await friend.walkTo(homeX * TILE_SIZE, homeY * TILE_SIZE, 56);
      friend.playIdle('right');
      this.ayla!.playIdle('left');
    };

    // --- EVERYONE HUGS BY TURN: 1) NIMA -> 2) VALIDOL -> 3) BONI -> 4) PROTAGONIST! ---
    await playFriendHug(this.nima, 'nima_hug', 25.4, 9.1, ch.groupHugLines.nima);
    await playFriendHug(this.validol, 'validol_hug', 25.4, 10.6, ch.groupHugLines.validol);
    await playFriendHug(this.boni, 'boni_hug', 26.6, 8.6, ch.groupHugLines.boni);

    await this.dialogue.playLines([ch.groupHugLines.beforePlayer], {
      allowManualAdvance: true,
      charDelayMs: 24,
    });
    this.director.assertActive();

    // --- 4) PROTAGONIST HUGS AYLA LAST! (THE FIRST HUG!) ---
    audioSystem.playBgm('bgm_first_sight', 1200, 0.44);
    audioSystem.playSfx('sfx_notice', 0.96, 0.65);

    await Promise.all([
      this.player.walkTo(28.5 * TILE_SIZE, 9.4 * TILE_SIZE, 44, 'sfx_step'),
      this.ayla.walkTo(29.1 * TILE_SIZE, 9.4 * TILE_SIZE, 36),
    ]);
    this.director.assertActive();

    if (!this.anims.exists('first_hug_anim')) {
      this.anims.create({
        key: 'first_hug_anim',
        frames: [
          { key: 'first_hug', frame: 0 },
          { key: 'first_hug', frame: 1 },
        ],
        frameRate: 1.6,
        repeat: -1,
      });
    }

    this.player.sprite.setVisible(false);
    this.ayla.sprite.setVisible(false);

    const hugX = 28.8 * TILE_SIZE;
    const hugY = 9.4 * TILE_SIZE;
    const hugSprite = this.add.sprite(hugX, hugY, 'first_hug', 0).setOrigin(0.5, 0.88).setDepth(300);
    hugSprite.anims.play('first_hug_anim');

    const warmAura = this.add
      .circle(hugX, hugY - 12, 26, 0xffd78a, 0)
      .setDepth(4250)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.stageObjects.push(hugSprite, warmAura);

    this.tweens.add({
      targets: warmAura,
      alpha: 0.24,
      scale: 1.18,
      duration: 1400,
      ease: 'Sine.easeInOut',
    });

    await Promise.all([
      this.director.panTo(hugX - 6, hugY - 20, 1400, 'Sine.easeInOut'),
      this.director.zoomTo(1.26, 1400, 'Sine.easeInOut'),
    ]);
    this.director.assertActive();

    await this.director.wait(900);
    await this.dialogue.playLines(ch.firstHugThought, {
      allowManualAdvance: true,
      charDelayMs: 26,
    });
    this.director.assertActive();

    // Gentle step back from the hug
    await this.director.zoomTo(1.06, 900, 'Sine.easeOut');
    hugSprite.destroy();
    warmAura.destroy();

    this.player.sprite.setPosition(27.9 * TILE_SIZE, 9.5 * TILE_SIZE).setVisible(true);
    this.ayla.sprite.setPosition(29.4 * TILE_SIZE, 9.4 * TILE_SIZE).setVisible(true);
    this.player.playIdle('right');
    this.ayla.playIdle('left');

    await this.dialogue.playLines(ch.afterHugLines, {
      allowManualAdvance: true,
      charDelayMs: 24,
    });
    this.director.assertActive();

    // Ayla walks toward the glowing Glass Pyramid doors and steps inside the metro!
    this.player.playIdle('up');
    this.boni.playIdle('up');
    this.validol.playIdle('up');
    this.nima.playIdle('up');
    await this.ayla.walkPath(
      [
        { x: 28.5 * TILE_SIZE, y: 9.0 * TILE_SIZE },
        { x: 28.5 * TILE_SIZE, y: 7.5 * TILE_SIZE, forcedDir: 'up' },
      ],
      40,
      'sfx_step'
    );
    this.director.assertActive();

    audioSystem.playSfx('sfx_door', 1.1, 0.45);
    await new Promise<void>((resolve) => {
      this.tweens.add({
        targets: this.ayla!.sprite,
        alpha: 0,
        y: this.ayla!.sprite.y - 6,
        duration: 620,
        ease: 'Quad.easeIn',
        onComplete: () => resolve(),
      });
    });
    this.director.assertActive();

    await this.director.wait(650);
    await this.dialogue.playLines(ch.metroExitThought, {
      allowManualAdvance: true,
      charDelayMs: 26,
    });
    this.director.assertActive();

    await this.director.fadeOut(850);
  }

  private showChapter02Finale(): void {
    const ch = CHAPTER_02_NARRATIVE;
    gameUI.showMenu({
      kicker: ch.finaleKicker,
      title: ch.finaleMain,
      subtitle: ch.finaleSub,
      showRule: true,
      boxed: false,
      solidBackdrop: true,
      options: [
        {
          id: 'play_ch03',
          label: 'ГЛАВА 03 — 7 ДЕКАБРЯ (FNAF) →',
          action: () => {
            audioSystem.playSfx('sfx_select');
            gameUI.hideMenu();
            characterAppearanceSystem.setChapter('chapter_03');
            this.scene.start(SCENE_KEYS.CHAPTER_03_FNAF);
          },
        },
        {
          id: 'replay_ch02',
          label: ch.btnReplayCh02,
          action: () => {
            audioSystem.playSfx('sfx_select');
            gameUI.hideMenu();
            this.scene.restart();
          },
        },
        {
          id: 'play_ch01',
          label: ch.btnPlayCh01,
          action: () => {
            audioSystem.playSfx('sfx_select');
            gameUI.hideMenu();
            characterAppearanceSystem.setChapter('chapter_01');
            this.scene.start(SCENE_KEYS.FIRST_MEETING);
          },
        },
        {
          id: 'menu',
          label: ch.btnMainMenu,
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
    maxSpeed = 60
  ): void {
    if (!follower || !this.player) return;
    const targetX = this.player.sprite.x + offsetX;
    const targetY = Math.max(7.2 * TILE_SIZE, Math.min(12.2 * TILE_SIZE, this.player.sprite.y + offsetY));
    const dx = targetX - follower.sprite.x;
    const dy = targetY - follower.sprite.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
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

  // ============================================================================
  // UPDATE LOOP (PLAYABLE MINISO & PLAYABLE EVENING WALK)
  // ============================================================================
  public update(_time: number, delta: number): void {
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
      if (this.mode === 'playable_walk') {
        this.ayla?.playIdle(this.ayla.facing);
        this.boni?.playIdle(this.boni.facing);
        this.validol?.playIdle(this.validol.facing);
        this.nima?.playIdle(this.nima.facing);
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

    const speed = this.mode === 'playable_walk' ? 62 : 70;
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
        this.stepCooldown = 270;
        audioSystem.playSfx('sfx_step', 0.94 + Math.random() * 0.12, 0.34);
      }
    } else {
      body.setVelocity(0, 0);
      this.player.playIdle(this.player.facing);
    }

    this.player.syncDepth();

    // Update nearby interactable prompt in Miniso
    if (this.mode === 'playable_miniso') {
      let nearest: Ch02Interactable | undefined;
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

    // Group companion follow & story triggers during the Evening Baku Walk (ALL TOGETHER!)
    if (this.mode === 'playable_walk') {
      this.updateCompanionFollow(this.ayla, 18, 8, delta, 62);
      this.updateCompanionFollow(this.boni, -20, -6, delta, 58);
      this.updateCompanionFollow(this.nima, -18, 16, delta, 58);
      this.updateCompanionFollow(this.validol, -38, 6, delta, 56);

      // Mid-walk warm evening conversation along the Old City fortress wall
      if (!this.walkMidChatDone && this.player.sprite.x >= 13.5 * TILE_SIZE) {
        this.walkMidChatDone = true;
        this.interactionLocked = true;
        body.setVelocity(0, 0);
        this.player.playIdle('right');
        this.ayla?.playIdle('right');
        this.boni?.playIdle('right');
        this.validol?.playIdle('right');
        this.nima?.playIdle('right');
        void this.dialogue
          .playLines(CHAPTER_02_NARRATIVE.walkMidpointChat, {
            allowManualAdvance: true,
            charDelayMs: 22,
          })
          .finally(() => {
            this.interactionLocked = false;
          });
      }

      // Arrival at the glowing Icherisheher Metro Glass Pyramid plaza!
      if (!this.metroFinaleTriggered && this.player.sprite.x >= 24.4 * TILE_SIZE) {
        this.metroFinaleTriggered = true;
        this.resolveMetroArrival?.();
      }
    }
  }
}
