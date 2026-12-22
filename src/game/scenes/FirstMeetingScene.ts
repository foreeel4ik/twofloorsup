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
import {
  buildAntiCafeFullMap,
  buildBedroomMap,
  buildStaircaseMap,
  buildStreetMap,
  type TiledCompatibleMap,
} from '../data/maps/phase01Maps';
import { getNarrative } from '../data/narrative';
import { CharacterEntity } from '../entities/CharacterEntity';
import { audioSystem } from '../systems/AudioSystem';
import type { CharacterId, Direction } from '../systems/CharacterAppearanceSystem';
import { DialogueSystem } from '../systems/DialogueSystem';
import { saveSystem } from '../systems/SaveSystem';
import { TelegramOverlay } from '../systems/TelegramOverlay';
import { buildPhaserMap, type BuiltTilemap } from '../../services/TiledMapBuilder';
import { gameUI } from '../../ui/GameUI';
import { mobileControls } from '../../ui/MobileControls';

interface AmbientChatBubble {
  sprite: Phaser.GameObjects.Container;
  timer: Phaser.Time.TimerEvent;
}

/**
 * PHASE 01 CINEMATIC INTRODUCTION — THE FIRST MEETING
 *
 * Non-interactive scripted sequence:
 *  Scene 00 — Prologue (Aug 7, 2025 at home): thoughts + first Telegram message to Ayla ("можно в арт?" + "япи.")
 *  Scene 01 — Evening Street (establishing shot -> walk UP -> TURN LEFT)
 *  Scene 02 — Meeting UNAY (cosplay + horns + floating UNAY label -> building entrance)
 *  Scene 03 — The Stairs (FLOOR 1 -> FLOOR 2 -> turn RIGHT -> enter anti-cafe)
 *  Scene 04–07 — Seamless 6-Zone Anti-Cafe (Hall 1 w/ L-Reception -> Window Corridor 2 -> Main Room 3 -> Ayla First Sight -> Title Card -> FirstPlayableScene)
 */
export class FirstMeetingScene extends Phaser.Scene {
  private director!: CinematicDirector;
  private dialogue!: DialogueSystem;
  private telegram!: TelegramOverlay;
  private currentMap?: BuiltTilemap;
  private stageEntities: CharacterEntity[] = [];
  private stageExtras: Phaser.GameObjects.GameObject[] = [];
  private ambientBubbles: AmbientChatBubble[] = [];
  private backgroundChatterPaused = false;
  private skipAllowed = false;
  private skipping = false;
  private letterboxTop?: Phaser.GameObjects.Rectangle;
  private letterboxBottom?: Phaser.GameObjects.Rectangle;

  constructor() {
    super(SCENE_KEYS.FIRST_MEETING);
  }

  public create(): void {
    mobileControls.setEnabled(false);
    gameUI.hideMenu();
    gameUI.hideHud();
    gameUI.hideBanner();
    gameUI.hideTitleCard();

    this.cameras.main.setBackgroundColor(PALETTE.darkBackdrop);
    this.director = new CinematicDirector(this);
    this.dialogue = new DialogueSystem(this);
    this.telegram = new TelegramOverlay(this);
    this.stageEntities = [];
    this.stageExtras = [];
    this.ambientBubbles = [];
    this.backgroundChatterPaused = false;
    this.skipAllowed = false;
    this.skipping = false;

    this.letterboxTop = this.add
      .rectangle(GAME_WIDTH / 2, 7, GAME_WIDTH, 14, 0x06070d, 0.94)
      .setScrollFactor(0)
      .setDepth(8200);
    this.letterboxBottom = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 7, GAME_WIDTH, 14, 0x06070d, 0.94)
      .setScrollFactor(0)
      .setDepth(8200);

    if (saveSystem.hasCompletedIntro()) {
      this.time.delayedCall(2800, () => {
        if (!this.sys.isActive() || this.skipping) return;
        this.enableReplaySkip();
      });
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupStage();
      this.director.cancel();
      this.dialogue.close();
      this.telegram.close();
      gameUI.hideHud();
      gameUI.hideBanner();
      gameUI.hideTitleCard();
    });

    this.time.delayedCall(20, () => {
      void this.runFullCinematic();
    });
  }

  private enableReplaySkip(): void {
    this.skipAllowed = true;
    const nar = getNarrative();

    const doSkip = () => {
      if (!this.skipAllowed || this.skipping) return;
      this.skipping = true;
      audioSystem.playSfx('sfx_select', 1.0, 0.5);
      gameUI.hideHud();
      this.director.cancel();
      this.dialogue.close();
      this.telegram.close();
      this.cameras.main.fadeOut(380, 9, 11, 18);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start(SCENE_KEYS.FIRST_PLAYABLE);
      });
    };

    gameUI.showSkipButton(nar.ui.skipHint, doSkip);
    this.input.keyboard?.once('keydown-ESC', doSkip);
  }

  private loadStageMap(mapDef: TiledCompatibleMap): BuiltTilemap {
    this.cleanupStage();
    const built = buildPhaserMap(this, mapDef, { withPhysicsColliders: false });
    this.currentMap = built;

    const cam = this.cameras.main;
    cam.stopFollow();
    cam.setZoom(1);
    cam.setBounds(0, 0, built.worldWidth, built.worldHeight);
    return built;
  }

  private cleanupStage(): void {
    this.ambientBubbles.forEach((b) => {
      b.timer.remove(false);
      if (b.sprite?.active) b.sprite.destroy();
    });
    this.ambientBubbles = [];

    this.stageEntities.forEach((e) => e.destroy());
    this.stageEntities = [];

    this.stageExtras.forEach((obj) => {
      if (obj?.active) obj.destroy();
    });
    this.stageExtras = [];

    const mapToDestroy = this.currentMap;
    this.currentMap = undefined;
    if (mapToDestroy) {
      try {
        mapToDestroy.destroy();
      } catch {
        // Already torn down by scene shutdown
      }
    }
  }

  private spawnCharacter(
    characterId: CharacterId,
    tileX: number,
    tileY: number,
    facing: Direction = 'down'
  ): CharacterEntity {
    const entity = new CharacterEntity({
      scene: this,
      characterId,
      x: tileX * TILE_SIZE,
      y: tileY * TILE_SIZE,
      facing,
    });
    this.stageEntities.push(entity);
    return entity;
  }

  private addAmbientEveningMotes(worldW: number, worldH: number, count = 16): void {
    for (let i = 0; i < count; i++) {
      const mote = this.add
        .rectangle(
          Phaser.Math.Between(16, worldW - 16),
          Phaser.Math.Between(16, worldH - 16),
          1,
          1,
          0xffe2a3,
          Phaser.Math.FloatBetween(0.2, 0.55)
        )
        .setDepth(4300);
      this.tweens.add({
        targets: mote,
        x: mote.x + Phaser.Math.Between(-12, 12),
        y: mote.y - Phaser.Math.Between(8, 18),
        alpha: 0.08,
        duration: Phaser.Math.Between(2400, 4200),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.stageExtras.push(mote);
    }
  }

  private addNpcChatLoop(npc: CharacterEntity, dirs: Direction[], bubbleDelayMs: number): void {
    let idx = 0;
    const bubbleBg = this.add
      .rectangle(0, 0, 15, 10, 0xf4eee1, 0.88)
      .setStrokeStyle(1, 0x1a1e2e, 1);
    const dots = this.add
      .text(0, -1, '...', {
        fontFamily: FONT_FAMILY,
        fontSize: '6px',
        color: '#1b2030',
        resolution: 3,
      })
      .setOrigin(0.5);
    const bubble = this.add
      .container(npc.sprite.x, npc.sprite.y - 31, [bubbleBg, dots])
      .setDepth(4500)
      .setAlpha(0);

    const timer = this.time.addEvent({
      delay: bubbleDelayMs,
      loop: true,
      callback: () => {
        if (this.backgroundChatterPaused || !npc.sprite.active) {
          bubble.setAlpha(0);
          return;
        }
        idx = (idx + 1) % dirs.length;
        npc.playIdle(dirs[idx]);

        bubble.setPosition(npc.sprite.x, npc.sprite.y - 31);
        this.tweens.add({
          targets: bubble,
          alpha: 0.92,
          duration: 240,
          yoyo: true,
          hold: 680,
        });
      },
    });

    this.ambientBubbles.push({ sprite: bubble, timer });
  }

  private async runFullCinematic(): Promise<void> {
    try {
      await this.playScene00PrologueAug7();
      await this.playScene01And02Street();
      await this.playScene03Staircase();
      await this.playScene04To07AntiCafeAndFirstSight();

      saveSystem.markIntroCompleted();
      this.scene.start(SCENE_KEYS.FIRST_PLAYABLE);
    } catch (err) {
      if (err instanceof CinematicCancelledError) {
        return;
      }
      throw err;
    }
  }

  // ==========================================================================
  // SCENE 00 — PROLOGUE: 7 АВГУСТА 2025 (ДОМА, ПЕРВОЕ СООБЩЕНИЕ В ЧАТ АЙЛЫ)
  // ==========================================================================
  private async playScene00PrologueAug7(): Promise<void> {
    const nar = getNarrative();
    const pro = nar.prologueAug7;
    this.loadStageMap(buildBedroomMap('night'));

    audioSystem.playBgm('bgm_menu', 900, 0.34);

    const hero = this.spawnCharacter('protagonist', 7.5, 6.2, 'up');

    const screenGlow = this.add
      .circle(hero.sprite.x, hero.sprite.y - 12, 26, 0x7ab8ff, 0.16)
      .setDepth(4250)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.stageExtras.push(screenGlow);
    this.tweens.add({
      targets: screenGlow,
      alpha: 0.28,
      duration: 1300,
      yoyo: true,
      repeat: -1,
    });

    const cam = this.cameras.main;
    cam.centerOn(11.5 * TILE_SIZE, 6.8 * TILE_SIZE);

    await this.director.fadeIn(750);
    this.director.showBanner(pro.roomCaption, 2600);
    await this.director.wait(700);

    await this.dialogue.playLines(pro.thoughtsBeforePhone, {
      allowManualAdvance: false,
      autoAdvanceMs: 1450,
      charDelayMs: 26,
    });
    this.director.assertActive();

    hero.playIdle('down');
    await this.director.wait(280);

    await this.telegram.playSequence({
      dateBadge: pro.dateBadge,
      contactName: pro.chatHeaderName,
      contactStatus: pro.chatHeaderStatus,
      avatarKey: 'portrait_girlfriend_ch01',
      messages: pro.messages,
      holdAfterLastMs: 2200,
      isCancelled: () => this.skipping || !this.sys.isActive(),
    });
    this.director.assertActive();

    await this.dialogue.playLines(pro.thoughtsAfterPhone, {
      allowManualAdvance: false,
      autoAdvanceMs: 1650,
      charDelayMs: 26,
    });
    this.director.assertActive();

    await this.director.showTitleCard(pro.timeSkipMain, pro.timeSkipSub, 1700);
    this.director.assertActive();
  }

  // ==========================================================================
  // SCENE 01 — THE STREET & SCENE 02 — MEETING UNAY
  // ==========================================================================
  private async playScene01And02Street(): Promise<void> {
    const nar = getNarrative();
    const map = this.loadStageMap(buildStreetMap());
    this.addAmbientEveningMotes(map.worldWidth, map.worldHeight, 22);

    audioSystem.playBgm('bgm_street', 1200);

    const hero = this.spawnCharacter('protagonist', 20.5, 20.8, 'up');
    const unay = this.spawnCharacter('unay', 21.8, 21.2, 'up');

    const cam = this.cameras.main;
    cam.centerOn(21 * TILE_SIZE, 11.5 * TILE_SIZE);
    await this.director.fadeIn(850);
    this.director.showBanner(nar.cinematic.streetCaption, 2200);

    await this.director.wait(900);

    const approachPromise = Promise.all([
      hero.walkTo(20.5 * TILE_SIZE, 14.5 * TILE_SIZE, 48, 'sfx_step', 'up'),
      unay.walkTo(21.8 * TILE_SIZE, 14.9 * TILE_SIZE, 48, undefined, 'up'),
    ]);

    await this.director.panTo(20.8 * TILE_SIZE, 15.2 * TILE_SIZE, 1200, 'Sine.easeInOut');
    cam.startFollow(hero.sprite, true, 0.08, 0.08);
    await approachPromise;
    this.director.assertActive();

    await Promise.all([
      hero.walkTo(20.5 * TILE_SIZE, 8.2 * TILE_SIZE, 50, 'sfx_step', 'up'),
      unay.walkTo(21.7 * TILE_SIZE, 8.7 * TILE_SIZE, 50, undefined, 'up'),
    ]);
    this.director.assertActive();

    hero.playIdle('left');
    unay.playIdle('left');
    await this.director.wait(240);

    // --- SCENE 02 — TURN LEFT & REVEAL UNAY ---
    const walkSegment1 = Promise.all([
      hero.walkTo(14.0 * TILE_SIZE, 8.2 * TILE_SIZE, 50, 'sfx_step', 'left'),
      unay.walkTo(15.5 * TILE_SIZE, 8.7 * TILE_SIZE, 50, undefined, 'left'),
    ]);

    this.time.delayedCall(550, () => {
      if (this.sys.isActive()) {
        unay.showFloatingLabel(nar.cinematic.unayLabel, 2600);
      }
    });

    await walkSegment1;
    this.director.assertActive();

    await Promise.all([
      hero.walkTo(5.6 * TILE_SIZE, 8.2 * TILE_SIZE, 50, 'sfx_step', 'left'),
      unay.walkTo(6.9 * TILE_SIZE, 8.6 * TILE_SIZE, 50, undefined, 'left'),
    ]);
    this.director.assertActive();

    hero.playIdle('up');
    unay.playIdle('up');
    await this.director.wait(240);
    audioSystem.playSfx('sfx_door');

    await Promise.all([
      hero.walkTo(5.8 * TILE_SIZE, 7.1 * TILE_SIZE, 44, 'sfx_step', 'up'),
      unay.walkTo(6.4 * TILE_SIZE, 7.3 * TILE_SIZE, 44, undefined, 'up'),
    ]);
    this.director.assertActive();

    await this.director.fadeOut(500);
  }

  // ==========================================================================
  // SCENE 03 — THE STAIRS (CLIMBING TWO FLOORS UP)
  // ==========================================================================
  private async playScene03Staircase(): Promise<void> {
    const nar = getNarrative();
    this.loadStageMap(buildStaircaseMap());

    const hero = this.spawnCharacter('protagonist', 11.2, 27.0, 'up');
    const unay = this.spawnCharacter('unay', 12.6, 27.3, 'up');

    const cam = this.cameras.main;
    cam.centerOn(12 * TILE_SIZE, 24.5 * TILE_SIZE);
    cam.startFollow(hero.sprite, true, 0.1, 0.1);

    await this.director.fadeIn(500);

    await Promise.all([
      hero.walkPath(
        [
          { x: 11.2 * TILE_SIZE, y: 25.0 * TILE_SIZE },
          { x: 8.6 * TILE_SIZE, y: 25.0 * TILE_SIZE },
        ],
        52,
        'sfx_step'
      ),
      unay.walkPath(
        [
          { x: 12.4 * TILE_SIZE, y: 25.5 * TILE_SIZE },
          { x: 9.8 * TILE_SIZE, y: 25.5 * TILE_SIZE },
        ],
        52
      ),
    ]);
    this.director.assertActive();

    // CLIMB FLIGHT 1 (Ground -> 1 ЭТАЖ)
    await Promise.all([
      hero.walkTo(8.6 * TILE_SIZE, 16.0 * TILE_SIZE, 46, 'sfx_stair', 'up'),
      unay.walkTo(9.8 * TILE_SIZE, 16.6 * TILE_SIZE, 46, undefined, 'up'),
    ]);
    this.director.assertActive();

    this.director.showBanner(nar.cinematic.floor1Badge, 1400);

    await Promise.all([
      hero.walkTo(14.5 * TILE_SIZE, 16.0 * TILE_SIZE, 52, 'sfx_step', 'right'),
      unay.walkTo(15.7 * TILE_SIZE, 16.6 * TILE_SIZE, 52, undefined, 'right'),
    ]);
    this.director.assertActive();

    // CLIMB FLIGHT 2 (1 ЭТАЖ -> 2 ЭТАЖ)
    await Promise.all([
      hero.walkTo(14.5 * TILE_SIZE, 6.4 * TILE_SIZE, 46, 'sfx_stair', 'up'),
      unay.walkTo(15.7 * TILE_SIZE, 6.9 * TILE_SIZE, 46, undefined, 'up'),
    ]);
    this.director.assertActive();

    this.director.showBanner(nar.cinematic.floor2Badge, 1400);
    await this.director.wait(240);

    hero.playIdle('right');
    unay.playIdle('right');
    await this.director.wait(180);
    audioSystem.playSfx('sfx_door');

    await Promise.all([
      hero.walkTo(17.9 * TILE_SIZE, 6.5 * TILE_SIZE, 50, 'sfx_step', 'right'),
      unay.walkTo(17.2 * TILE_SIZE, 6.9 * TILE_SIZE, 50, undefined, 'right'),
    ]);
    this.director.assertActive();

    await this.director.fadeOut(500);
  }

  // ==========================================================================
  // SCENE 04–07 — SEAMLESS 6-ZONE ANTI-CAFE
  // Hall 1 (L-Reception) -> Window Corridor 2 -> Main Group Room 3 -> Ayla First Sight -> Title Card
  // ==========================================================================
  private async playScene04To07AntiCafeAndFirstSight(): Promise<void> {
    const nar = getNarrative();
    this.loadStageMap(buildAntiCafeFullMap({ bathroomUnlocked: false }));
    audioSystem.playBgm('bgm_anticafe', 900);

    // Receptionist behind the L-shaped counter in Hall 1
    const receptionist = this.spawnCharacter('npc_4', 9.0, 7.6, 'left');
    this.addNpcChatLoop(receptionist, ['left', 'down'], 2500);

    // Lively group-chat background members inside Main Room 3 (x = 12..25, y = 4..13)
    const npc1 = this.spawnCharacter('npc_1', 15.0, 6.8, 'right');
    const npc2 = this.spawnCharacter('npc_2', 16.6, 6.8, 'left');
    const npc3 = this.spawnCharacter('npc_3', 17.8, 9.8, 'up');
    const npc4 = this.spawnCharacter('npc_4', 20.8, 9.8, 'left');
    const npc5 = this.spawnCharacter('npc_5', 20.0, 6.4, 'right');
    const npc6 = this.spawnCharacter('npc_6', 23.6, 9.8, 'up');

    this.addNpcChatLoop(npc1, ['right', 'down'], 1700);
    this.addNpcChatLoop(npc2, ['left', 'down'], 2000);
    this.addNpcChatLoop(npc3, ['up', 'right'], 1850);
    this.addNpcChatLoop(npc4, ['left', 'up'], 2150);
    this.addNpcChatLoop(npc5, ['right', 'down'], 1900);
    this.addNpcChatLoop(npc6, ['up', 'left'], 2300);

    // AYLA in all-black aesthetic + black lipstick + layered dark brown wolf-cut bob in Main Room 3!
    const ayla = this.spawnCharacter('girlfriend', 22.8, 6.0, 'down');

    // Protagonist & UNAY enter Main Hall 1 from the top-left entrance door (facing L-reception!)
    const hero = this.spawnCharacter('protagonist', 2.2, 6.0, 'right');
    const unay = this.spawnCharacter('unay', 1.4, 6.5, 'right');

    const cam = this.cameras.main;
    cam.centerOn(6.5 * TILE_SIZE, 8.5 * TILE_SIZE);
    cam.startFollow(hero.sprite, true, 0.09, 0.09);

    await this.director.fadeIn(550);

    // 1. Walk RIGHT into Hall 1 past the L-shaped reception counter
    await Promise.all([
      hero.walkTo(5.4 * TILE_SIZE, 6.0 * TILE_SIZE, 54, 'sfx_step', 'right'),
      unay.walkTo(4.2 * TILE_SIZE, 6.5 * TILE_SIZE, 54, undefined, 'right'),
    ]);
    this.director.assertActive();

    // 2. Head DOWN from Hall 1 into Corridor 2 (with evening panoramic windows along the bottom!)
    await Promise.all([
      hero.walkTo(5.4 * TILE_SIZE, 17.2 * TILE_SIZE, 56, 'sfx_step', 'down'),
      unay.walkPath(
        [
          { x: 5.4 * TILE_SIZE, y: 6.5 * TILE_SIZE, forcedDir: 'right' },
          { x: 5.4 * TILE_SIZE, y: 15.8 * TILE_SIZE, forcedDir: 'down' },
        ],
        56
      ),
    ]);
    this.director.assertActive();

    // 3. Walk RIGHT along Window Corridor 2 toward the lower-left door of Main Room 3
    await Promise.all([
      hero.walkTo(13.8 * TILE_SIZE, 17.2 * TILE_SIZE, 58, 'sfx_step', 'right'),
      unay.walkPath(
        [
          { x: 5.4 * TILE_SIZE, y: 17.2 * TILE_SIZE, forcedDir: 'down' },
          { x: 12.6 * TILE_SIZE, y: 17.2 * TILE_SIZE, forcedDir: 'right' },
        ],
        58
      ),
    ]);
    this.director.assertActive();

    // 4. Turn LEFT (UP) at the door of Main Room 3, open it, and step inside seamlessly!
    hero.playIdle('up');
    unay.playIdle('up');
    await this.director.wait(220);
    audioSystem.playSfx('sfx_door');

    await Promise.all([
      hero.walkTo(14.0 * TILE_SIZE, 11.4 * TILE_SIZE, 50, 'sfx_step', 'up'),
      unay.walkPath(
        [
          { x: 13.8 * TILE_SIZE, y: 17.2 * TILE_SIZE, forcedDir: 'right' },
          { x: 13.4 * TILE_SIZE, y: 11.8 * TILE_SIZE, forcedDir: 'up' },
          { x: 13.4 * TILE_SIZE, y: 8.6 * TILE_SIZE, forcedDir: 'up' },
        ],
        52
      ),
    ]);
    this.director.assertActive();
    unay.playIdle('right');

    // Protagonist pauses inside Main Room 3 and looks around
    hero.playIdle('up');
    await this.director.wait(360);
    hero.playIdle('left');
    await this.director.wait(300);
    hero.playIdle('right');
    await this.director.wait(300);

    // Camera sweeps across Main Room 3 showing the lively group gathering...
    await this.director.panTo(18.5 * TILE_SIZE, 8.2 * TILE_SIZE, 1250, 'Sine.easeInOut');
    await this.director.wait(380);

    // --- SCENE 06 — THE FIRST SIGHT (AYLA) ---
    await this.director.panTo(22.4 * TILE_SIZE, 6.2 * TILE_SIZE, 1350, 'Sine.easeInOut');
    await this.director.wait(420);

    this.backgroundChatterPaused = true;
    audioSystem.playBgm('bgm_first_sight', 1200, 0.45);
    audioSystem.playSfx('sfx_notice', 1.0, 0.55);

    const softHalo = this.add
      .circle(ayla.sprite.x, ayla.sprite.y - 10, 42, 0xffe4b0, 0)
      .setDepth(4250)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.stageExtras.push(softHalo);
    this.tweens.add({ targets: softHalo, alpha: 0.14, duration: 1100 });

    await this.director.zoomTo(1.55, 1450, 'Sine.easeInOut');
    ayla.playIdle('left');
    await this.director.wait(560);
    ayla.playIdle('down');
    await this.director.wait(460);

    await Promise.all([
      this.director.panTo(hero.sprite.x + 18, hero.sprite.y - 10, 1000, 'Sine.easeInOut'),
      this.director.zoomTo(1.32, 1000, 'Sine.easeInOut'),
    ]);
    this.director.assertActive();

    hero.playIdle('right');
    hero.showReactionBubble('!', 1100);
    await this.director.wait(460);

    await this.dialogue.playLines(nar.cinematic.firstSightLines, {
      allowManualAdvance: false,
      autoAdvanceMs: 1350,
      charDelayMs: 36,
    });
    this.director.assertActive();

    // --- SCENE 07 — END OF INTRODUCTION ---
    this.tweens.add({ targets: softHalo, alpha: 0, duration: 850 });
    await Promise.all([
      this.director.panTo(18.5 * TILE_SIZE, 8.2 * TILE_SIZE, 1250, 'Sine.easeInOut'),
      this.director.zoomTo(1.0, 1250, 'Sine.easeInOut'),
    ]);
    this.director.assertActive();

    this.backgroundChatterPaused = false;
    await this.director.wait(850);

    this.letterboxTop?.setAlpha(0);
    this.letterboxBottom?.setAlpha(0);
    gameUI.hideHud();

    await this.director.showTitleCard(nar.cinematic.titleCardMain, nar.cinematic.titleCardSub, 2100);
    this.director.assertActive();
  }
}
