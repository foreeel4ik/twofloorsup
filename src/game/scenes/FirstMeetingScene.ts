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
import { CinematicCancelledError, CinematicDirector } from '../cinematics/CinematicDirector';
import {
  buildAntiCafeMap,
  buildGroupRoomMap,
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
import { buildPhaserMap, type BuiltTilemap } from '../../services/TiledMapBuilder';
import { mobileControls } from '../../ui/MobileControls';

interface AmbientChatBubble {
  sprite: Phaser.GameObjects.Container;
  timer: Phaser.Time.TimerEvent;
}

/**
 * PHASE 01 CINEMATIC INTRODUCTION — THE FIRST MEETING
 *
 * Strictly non-interactive cinematic sequence recreating the exact real-world route:
 *  Scene 01 — Evening Street (establishing shot -> walk UP -> TURN LEFT)
 *  Scene 02 — Meeting UNAY (cosplay + horns + subtle floating UNAY label -> building entrance)
 *  Scene 03 — The Stairs (climb Floor 1 -> Floor 2 -> turn RIGHT -> enter anti-cafe door)
 *  Scene 04 — The Anti-Cafe (ENTER -> RIGHT -> LEFT -> LEFT -> DOOR -> GROUP ROOM)
 *  Scene 05 — The Group Room (lively group gathering -> camera reveals room)
 *  Scene 06 — The First Sight (focus on female protagonist in all-black & black lipstick -> pause -> "Wait... ...who is THAT?")
 *  Scene 07 — End of Introduction (room resumes -> title card TWO FLOORS UP / THE BEGINNING -> FirstPlayableScene)
 */
export class FirstMeetingScene extends Phaser.Scene {
  private director!: CinematicDirector;
  private dialogue!: DialogueSystem;
  private currentMap?: BuiltTilemap;
  private stageEntities: CharacterEntity[] = [];
  private stageExtras: Phaser.GameObjects.GameObject[] = [];
  private ambientBubbles: AmbientChatBubble[] = [];
  private backgroundChatterPaused = false;
  private skipAllowed = false;
  private skipping = false;
  private skipLabel?: Phaser.GameObjects.Text;
  private letterboxTop?: Phaser.GameObjects.Rectangle;
  private letterboxBottom?: Phaser.GameObjects.Rectangle;

  constructor() {
    super(SCENE_KEYS.FIRST_MEETING);
  }

  public create(): void {
    // Strictly disable player movement & mobile controls during the entire cinematic!
    mobileControls.setEnabled(false);

    this.cameras.main.setBackgroundColor(PALETTE.darkBackdrop);
    this.director = new CinematicDirector(this);
    this.dialogue = new DialogueSystem(this);
    this.stageEntities = [];
    this.stageExtras = [];
    this.ambientBubbles = [];
    this.backgroundChatterPaused = false;
    this.skipAllowed = false;
    this.skipping = false;

    // Subtle cinema letterbox framing
    this.letterboxTop = this.add
      .rectangle(GAME_WIDTH / 2, 7, GAME_WIDTH, 14, 0x06070d, 0.94)
      .setScrollFactor(0)
      .setDepth(8200);
    this.letterboxBottom = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 7, GAME_WIDTH, 14, 0x06070d, 0.94)
      .setScrollFactor(0)
      .setDepth(8200);

    // Optional skip button ONLY appears after completing the intro at least once, and never immediately
    if (saveSystem.hasCompletedIntro()) {
      this.time.delayedCall(3800, () => {
        if (!this.sys.isActive() || this.skipping) return;
        this.enableReplaySkip();
      });
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupStage();
      this.director.cancel();
      this.dialogue.close();
    });

    // Launch the full 7-part cinematic sequence once Phaser enters RUNNING state
    this.time.delayedCall(20, () => {
      void this.runFullCinematic();
    });
  }

  private enableReplaySkip(): void {
    this.skipAllowed = true;
    const nar = getNarrative();
    this.skipLabel = this.add
      .text(GAME_WIDTH - 8, 7, nar.ui.skipHint, {
        fontFamily: PIXEL_FONT_SMALL,
        fontSize: '7px',
        color: '#9ba3bc',
      })
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(8600)
      .setAlpha(0)
      .setInteractive({ useHandCursor: true });

    this.tweens.add({ targets: this.skipLabel, alpha: 0.82, duration: 500 });

    const doSkip = () => {
      if (!this.skipAllowed || this.skipping) return;
      this.skipping = true;
      audioSystem.playSfx('sfx_select', 1.0, 0.5);
      this.director.cancel();
      this.dialogue.close();
      this.cameras.main.fadeOut(400, 9, 11, 18);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start(SCENE_KEYS.FIRST_PLAYABLE);
      });
    };

    this.skipLabel.on('pointerdown', doSkip);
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
      await this.playScene01And02Street();
      await this.playScene03Staircase();
      await this.playScene04AntiCafe();
      await this.playScene05To07GroupRoom();

      // Mark intro completed so Continue & optional Replay Skip become available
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
  // SCENE 01 — THE STREET & SCENE 02 — MEETING UNAY
  // ==========================================================================
  private async playScene01And02Street(): Promise<void> {
    const nar = getNarrative();
    const map = this.loadStageMap(buildStreetMap());
    this.addAmbientEveningMotes(map.worldWidth, map.worldHeight, 22);

    audioSystem.playBgm('bgm_street', 1200);

    // Spawn protagonist & UNAY at the southern end of the evening boulevard
    const hero = this.spawnCharacter('protagonist', 20.5, 20.8, 'up');
    const unay = this.spawnCharacter('unay', 21.8, 21.2, 'up');

    // Establishing shot: atmospheric evening street corner before tracking the walkers
    const cam = this.cameras.main;
    cam.centerOn(21 * TILE_SIZE, 11.5 * TILE_SIZE);
    await this.director.fadeIn(900);
    this.director.showBanner(nar.cinematic.streetCaption, 2200, 26);

    // Hold establishing shot briefly, then pan smoothly down to catch them walking UP the evening sidewalk
    await this.director.wait(1100);

    const approachPromise = Promise.all([
      hero.walkTo(20.5 * TILE_SIZE, 14.5 * TILE_SIZE, 44, 'sfx_step', 'up'),
      unay.walkTo(21.8 * TILE_SIZE, 14.9 * TILE_SIZE, 44, undefined, 'up'),
    ]);

    await this.director.panTo(20.8 * TILE_SIZE, 15.2 * TILE_SIZE, 1300, 'Sine.easeInOut');
    cam.startFollow(hero.sprite, true, 0.08, 0.08);
    await approachPromise;
    this.director.assertActive();

    // Continue walking UP along the sidewalk toward the street corner
    await Promise.all([
      hero.walkTo(20.5 * TILE_SIZE, 8.2 * TILE_SIZE, 46, 'sfx_step', 'up'),
      unay.walkTo(21.7 * TILE_SIZE, 8.7 * TILE_SIZE, 46, undefined, 'up'),
    ]);
    this.director.assertActive();

    // Clear visual pause right at the turn before turning LEFT
    hero.playIdle('left');
    unay.playIdle('left');
    await this.director.wait(280);

    // --- SCENE 02 — TURN LEFT & REVEAL UNAY ---
    // Walk LEFT together along the lit evening street toward the building entrance
    const walkSegment1 = Promise.all([
      hero.walkTo(14.0 * TILE_SIZE, 8.2 * TILE_SIZE, 46, 'sfx_step', 'left'),
      unay.walkTo(15.5 * TILE_SIZE, 8.7 * TILE_SIZE, 46, undefined, 'left'),
    ]);

    // Slightly frame them closer to clearly showcase UNAY's cosplay horns & outfit
    this.time.delayedCall(600, () => {
      if (this.sys.isActive()) {
        unay.showFloatingLabel(nar.cinematic.unayLabel, 2600);
      }
    });

    await walkSegment1;
    this.director.assertActive();

    // Continue LEFT to the building entrance doorway (with glowing "2F" sign above)
    await Promise.all([
      hero.walkTo(5.6 * TILE_SIZE, 8.2 * TILE_SIZE, 46, 'sfx_step', 'left'),
      unay.walkTo(6.9 * TILE_SIZE, 8.6 * TILE_SIZE, 46, undefined, 'left'),
    ]);
    this.director.assertActive();

    // Turn UP toward the arched building door and enter
    hero.playIdle('up');
    unay.playIdle('up');
    await this.director.wait(260);
    audioSystem.playSfx('sfx_door');

    await Promise.all([
      hero.walkTo(5.8 * TILE_SIZE, 7.1 * TILE_SIZE, 42, 'sfx_step', 'up'),
      unay.walkTo(6.4 * TILE_SIZE, 7.3 * TILE_SIZE, 42, undefined, 'up'),
    ]);
    this.director.assertActive();

    await this.director.fadeOut(550);
  }

  // ==========================================================================
  // SCENE 03 — THE STAIRS (CLIMBING TWO FLOORS UP)
  // ==========================================================================
  private async playScene03Staircase(): Promise<void> {
    const nar = getNarrative();
    this.loadStageMap(buildStaircaseMap());

    // Enter Ground Lobby at bottom
    const hero = this.spawnCharacter('protagonist', 11.2, 27.0, 'up');
    const unay = this.spawnCharacter('unay', 12.6, 27.3, 'up');

    const cam = this.cameras.main;
    cam.centerOn(12 * TILE_SIZE, 24.5 * TILE_SIZE);
    cam.startFollow(hero.sprite, true, 0.1, 0.1);

    await this.director.fadeIn(550);

    // Walk across ground lobby to base of Flight 1
    await Promise.all([
      hero.walkPath(
        [
          { x: 11.2 * TILE_SIZE, y: 25.0 * TILE_SIZE },
          { x: 8.6 * TILE_SIZE, y: 25.0 * TILE_SIZE },
        ],
        48,
        'sfx_step'
      ),
      unay.walkPath(
        [
          { x: 12.4 * TILE_SIZE, y: 25.5 * TILE_SIZE },
          { x: 9.8 * TILE_SIZE, y: 25.5 * TILE_SIZE },
        ],
        48
      ),
    ]);
    this.director.assertActive();

    // CLIMB FLIGHT 1 (Ground -> Floor 1)
    await Promise.all([
      hero.walkTo(8.6 * TILE_SIZE, 16.0 * TILE_SIZE, 42, 'sfx_stair', 'up'),
      unay.walkTo(9.8 * TILE_SIZE, 16.6 * TILE_SIZE, 42, undefined, 'up'),
    ]);
    this.director.assertActive();

    // Arrived at FLOOR 1 landing! Subtle floor indicator badge
    this.director.showBanner(nar.cinematic.floor1Badge, 1500, 26);

    // Cross Floor 1 landing to base of Flight 2
    await Promise.all([
      hero.walkTo(14.5 * TILE_SIZE, 16.0 * TILE_SIZE, 48, 'sfx_step', 'right'),
      unay.walkTo(15.7 * TILE_SIZE, 16.6 * TILE_SIZE, 48, undefined, 'right'),
    ]);
    this.director.assertActive();

    // CLIMB FLIGHT 2 (Floor 1 -> Floor 2)
    await Promise.all([
      hero.walkTo(14.5 * TILE_SIZE, 6.4 * TILE_SIZE, 42, 'sfx_stair', 'up'),
      unay.walkTo(15.7 * TILE_SIZE, 6.9 * TILE_SIZE, 42, undefined, 'up'),
    ]);
    this.director.assertActive();

    // Arrived at FLOOR 2 landing!
    this.director.showBanner(nar.cinematic.floor2Badge, 1500, 26);
    await this.director.wait(280);

    // Turn RIGHT on Floor 2 and walk straight into the anti-cafe door!
    hero.playIdle('right');
    unay.playIdle('right');
    await this.director.wait(200);
    audioSystem.playSfx('sfx_door');

    await Promise.all([
      hero.walkTo(17.9 * TILE_SIZE, 6.5 * TILE_SIZE, 46, 'sfx_step', 'right'),
      unay.walkTo(17.2 * TILE_SIZE, 6.9 * TILE_SIZE, 46, undefined, 'right'),
    ]);
    this.director.assertActive();

    await this.director.fadeOut(550);
  }

  // ==========================================================================
  // SCENE 04 — THE ANTI-CAFE
  // Exact Route: ENTER ANTI-CAFE -> RIGHT -> LEFT (up) -> LEFT (left) -> DOOR -> GROUP ROOM
  // ==========================================================================
  private async playScene04AntiCafe(): Promise<void> {
    this.loadStageMap(buildAntiCafeMap());
    audioSystem.playBgm('bgm_anticafe', 900);

    // Populate anti-cafe with cozy background guests & receptionist
    const receptionist = this.spawnCharacter('npc_4', 5.8, 10.4, 'down');
    const guest1 = this.spawnCharacter('npc_1', 12.4, 11.4, 'right');
    const guest2 = this.spawnCharacter('npc_2', 14.6, 11.4, 'left');
    const guest3 = this.spawnCharacter('npc_5', 17.4, 16.4, 'right');
    const guest4 = this.spawnCharacter('npc_6', 19.6, 16.4, 'left');
    this.addNpcChatLoop(receptionist, ['down', 'right', 'down'], 2400);
    this.addNpcChatLoop(guest1, ['right', 'down'], 2100);
    this.addNpcChatLoop(guest2, ['left', 'down'], 2500);
    this.addNpcChatLoop(guest3, ['right', 'up'], 2200);
    this.addNpcChatLoop(guest4, ['left', 'up'], 2600);

    // Protagonist & UNAY enter from the left doorway (from Floor 2 stairs)
    const hero = this.spawnCharacter('protagonist', 2.1, 14.3, 'right');
    const unay = this.spawnCharacter('unay', 1.3, 14.7, 'right');

    const cam = this.cameras.main;
    cam.centerOn(6 * TILE_SIZE, 13.5 * TILE_SIZE);
    cam.startFollow(hero.sprite, true, 0.09, 0.09);

    await this.director.fadeIn(600);

    // 1. WALK RIGHT through the main anti-cafe lounge (past reception, tables, lamps, guests)
    await Promise.all([
      hero.walkTo(25.2 * TILE_SIZE, 14.3 * TILE_SIZE, 56, 'sfx_step', 'right'),
      unay.walkTo(24.0 * TILE_SIZE, 14.7 * TILE_SIZE, 56, undefined, 'right'),
    ]);
    this.director.assertActive();

    // 2. TURN LEFT (facing UP) along the corridor
    hero.playIdle('up');
    await this.director.wait(140);
    await Promise.all([
      hero.walkTo(25.2 * TILE_SIZE, 5.6 * TILE_SIZE, 54, 'sfx_step', 'up'),
      unay.walkPath(
        [
          { x: 25.2 * TILE_SIZE, y: 14.7 * TILE_SIZE, forcedDir: 'right' },
          { x: 25.2 * TILE_SIZE, y: 6.7 * TILE_SIZE, forcedDir: 'up' },
        ],
        54
      ),
    ]);
    this.director.assertActive();

    // 3. IMMEDIATELY TURN LEFT AGAIN (facing LEFT) along the upper corridor toward the Group Room door
    hero.playIdle('left');
    await this.director.wait(140);
    await Promise.all([
      hero.walkTo(13.2 * TILE_SIZE, 5.6 * TILE_SIZE, 52, 'sfx_step', 'left'),
      unay.walkPath(
        [
          { x: 25.2 * TILE_SIZE, y: 5.6 * TILE_SIZE, forcedDir: 'up' },
          { x: 14.5 * TILE_SIZE, y: 5.6 * TILE_SIZE, forcedDir: 'left' },
        ],
        52
      ),
    ]);
    this.director.assertActive();

    // 4. APPROACH GROUP ROOM DOOR & ENTER
    hero.playIdle('left');
    unay.playIdle('left');
    await this.director.wait(320);
    audioSystem.playSfx('sfx_door');
    await Promise.all([
      hero.walkTo(12.2 * TILE_SIZE, 5.6 * TILE_SIZE, 42, 'sfx_step', 'left'),
      unay.walkTo(13.1 * TILE_SIZE, 5.6 * TILE_SIZE, 42, undefined, 'left'),
    ]);
    this.director.assertActive();

    await this.director.fadeOut(550);
  }

  // ==========================================================================
  // SCENE 05 — THE GROUP ROOM
  // SCENE 06 — THE FIRST SIGHT (Emotional Centerpiece)
  // SCENE 07 — END OF INTRODUCTION
  // ==========================================================================
  private async playScene05To07GroupRoom(): Promise<void> {
    const nar = getNarrative();
    this.loadStageMap(buildGroupRoomMap());

    // Spawn lively group-chat background members in natural small social clusters
    const npc1 = this.spawnCharacter('npc_1', 6.4, 6.7, 'right');
    const npc2 = this.spawnCharacter('npc_2', 8.0, 6.7, 'left');
    const npc3 = this.spawnCharacter('npc_3', 9.4, 9.6, 'up');
    const npc4 = this.spawnCharacter('npc_4', 12.6, 9.6, 'left');
    const npc5 = this.spawnCharacter('npc_5', 14.8, 6.2, 'right');
    const npc6 = this.spawnCharacter('npc_6', 16.0, 10.6, 'up');

    this.addNpcChatLoop(npc1, ['right', 'down'], 1700);
    this.addNpcChatLoop(npc2, ['left', 'down'], 2000);
    this.addNpcChatLoop(npc3, ['up', 'right'], 1850);
    this.addNpcChatLoop(npc4, ['left', 'up'], 2150);
    this.addNpcChatLoop(npc5, ['right', 'down'], 1900);
    this.addNpcChatLoop(npc6, ['up', 'left'], 2300);

    // Spawn THE FEMALE PROTAGONIST (all-black outfit, dark brown wolf-cut bob, black lipstick)
    // Standing naturally near the upper-right sofa & warm floor lamp among the group
    const girlfriend = this.spawnCharacter('girlfriend', 17.8, 6.0, 'down');

    // Protagonist & UNAY step inside through the left doorway
    const hero = this.spawnCharacter('protagonist', 1.8, 11.4, 'right');
    const unay = this.spawnCharacter('unay', 1.2, 11.8, 'right');

    const cam = this.cameras.main;
    cam.centerOn(9 * TILE_SIZE, 10 * TILE_SIZE);

    await this.director.fadeIn(650);

    // Both step into the group room; UNAY walks over toward the left cluster to greet people
    await Promise.all([
      hero.walkTo(5.6 * TILE_SIZE, 11.2 * TILE_SIZE, 46, 'sfx_step', 'right'),
      unay.walkPath(
        [
          { x: 4.0 * TILE_SIZE, y: 11.6 * TILE_SIZE, forcedDir: 'right' },
          { x: 4.5 * TILE_SIZE, y: 8.6 * TILE_SIZE, forcedDir: 'up' },
        ],
        48
      ),
    ]);
    this.director.assertActive();
    unay.playIdle('right');

    // Protagonist looks around the lively room briefly
    hero.playIdle('up');
    await this.director.wait(420);
    hero.playIdle('left');
    await this.director.wait(360);
    hero.playIdle('right');
    await this.director.wait(350);

    // Camera slowly sweeps across the gathering showing the lively room first...
    await this.director.panTo(11.5 * TILE_SIZE, 8.2 * TILE_SIZE, 1400, 'Sine.easeInOut');
    await this.director.wait(450);

    // --- SCENE 06 — THE FIRST SIGHT ---
    // Gradually establish her presence among the group on the right side of the room
    await this.director.panTo(17.4 * TILE_SIZE, 6.0 * TILE_SIZE, 1500, 'Sine.easeInOut');
    await this.director.wait(500);

    // Subtle hush in background chatter + gentle music shift + soft warm camera push-in
    this.backgroundChatterPaused = true;
    audioSystem.playBgm('bgm_first_sight', 1200, 0.45);
    audioSystem.playSfx('sfx_notice', 1.0, 0.55);

    // Subtle warm spotlight vignette around her (not cheesy — just gentle evening lighting focus!)
    const softHalo = this.add
      .circle(girlfriend.sprite.x, girlfriend.sprite.y - 10, 42, 0xffe4b0, 0)
      .setDepth(4250)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.stageExtras.push(softHalo);
    this.tweens.add({ targets: softHalo, alpha: 0.14, duration: 1200 });

    await this.director.zoomTo(1.55, 1600, 'Sine.easeInOut');
    // She subtly turns slightly (natural, composed, unaware of his stunned reaction)
    girlfriend.playIdle('left');
    await this.director.wait(650);
    girlfriend.playIdle('down');
    await this.director.wait(550);

    // Shift camera smoothly back to the protagonist standing frozen in genuine awe
    await Promise.all([
      this.director.panTo(hero.sprite.x + 18, hero.sprite.y - 10, 1100, 'Sine.easeInOut'),
      this.director.zoomTo(1.32, 1100, 'Sine.easeInOut'),
    ]);
    this.director.assertActive();

    // Small expressive reaction bubble above him
    hero.playIdle('right');
    hero.showReactionBubble('!', 1100);
    await this.director.wait(550);

    // Temporary internal placeholder dialogue ("Wait..." / "...who is THAT?") — auto-advancing!
    await this.dialogue.playLines(nar.cinematic.firstSightLines, {
      allowManualAdvance: false,
      autoAdvanceMs: 1350,
      charDelayMs: 42,
    });
    this.director.assertActive();

    // --- SCENE 07 — END OF INTRODUCTION ---
    // Zoom back out to frame BOTH of them in the room as the warm social atmosphere resumes
    this.tweens.add({ targets: softHalo, alpha: 0, duration: 900 });
    await Promise.all([
      this.director.panTo(12 * TILE_SIZE, 8.2 * TILE_SIZE, 1400, 'Sine.easeInOut'),
      this.director.zoomTo(1.0, 1400, 'Sine.easeInOut'),
    ]);
    this.director.assertActive();

    this.backgroundChatterPaused = false;
    await this.director.wait(1100);

    // Subtle cinema letterbox stays clean while fading into the Title Card
    this.letterboxTop?.setAlpha(0);
    this.letterboxBottom?.setAlpha(0);
    this.skipLabel?.setVisible(false);

    await this.director.showTitleCard(nar.cinematic.titleCardMain, nar.cinematic.titleCardSub, 2500);
    this.director.assertActive();
  }
}
