import Phaser from 'phaser';
import { CinematicCancelledError, CinematicDirector } from '../cinematics/CinematicDirector';
import {
  crispTextStyle,
  PALETTE,
  SCENE_KEYS,
  TILE_SIZE,
} from '../config/gameConfig';
import { CHAPTER_03_NARRATIVE } from '../data/chapter03Narrative';
import {
  buildParkCinemaMap,
  buildSahilToParkBulvarMap,
  buildSupermarketMap,
} from '../data/maps/chapter03Maps';
import { getNarrative } from '../data/narrative';
import { CharacterEntity } from '../entities/CharacterEntity';
import { audioSystem } from '../systems/AudioSystem';
import { Chapter03Overlays } from '../systems/Chapter03Overlays';
import { CinemaChipsMinigame } from '../systems/CinemaChipsMinigame';
import {
  characterAppearanceSystem,
  type CharacterId,
  type Direction,
} from '../systems/CharacterAppearanceSystem';
import { DialogueSystem } from '../systems/DialogueSystem';
import { saveSystem } from '../systems/SaveSystem';
import { buildPhaserMap, type BuiltTilemap } from '../../services/TiledMapBuilder';
import { gameUI } from '../../ui/GameUI';
import { mobileControls } from '../../ui/MobileControls';

type Ch03Mode = 'cinematic' | 'playable_walk' | 'playable_supermarket' | 'playable_cinema_lobby';

interface Ch03Interactable {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  onInteract: () => Promise<void>;
}

/**
 * CHAPTER 03 — 7 ДЕКАБРЯ (PARK BULVAR & ФИЛЬМ FNAF)
 * 1. Month-long endless texting montage (abstract bars, NO personal message content).
 * 2. Group walk in FNAF cosplays from Sahil Metro -> Sahil Garden -> Neftchilar Ave -> Baku Boulevard -> Park Bulvar Mall.
 * 3. Outside Park Bulvar: Ayla asks "Дай сверим руки!" -> pixel close-up -> Rafa explodes -> entire crowd turns & stares!
 * 4. Park Bulvar -1F Supermarket (playable): buy chips & drinks, talk to friends, check out.
 * 5. Ride up to 4F Park Cinema: FNAF movie -> feeding each other chips (+ mini-game!) -> holding hands while she feeds both ->
 *    first kiss right before credits -> asking her to be his girlfriend!
 */
export class Chapter03FnafScene extends Phaser.Scene {
  private director!: CinematicDirector;
  private dialogue!: DialogueSystem;
  private overlays!: Chapter03Overlays;
  private chipsGame!: CinemaChipsMinigame;

  private activeMap?: BuiltTilemap;
  private entities: CharacterEntity[] = [];
  private stageObjects: Phaser.GameObjects.GameObject[] = [];
  private stageColliders: Phaser.Physics.Arcade.Collider[] = [];

  private mode: Ch03Mode = 'cinematic';
  private paused = false;
  private interactionLocked = false;
  private stepCooldown = 0;

  private player?: CharacterEntity;
  private ayla?: CharacterEntity;
  private rafa?: CharacterEntity;
  private boni?: CharacterEntity;
  private chica?: CharacterEntity;
  private foxy?: CharacterEntity;
  private guard?: CharacterEntity;
  private nima?: CharacterEntity;

  // Route triggers (Sahil -> Park Bulvar)
  private gardenBannerShown = false;
  private walkMidChatDone = false;
  private boulevardBannerShown = false;
  private parkBulvarTriggered = false;
  private resolveParkBulvarArrival?: () => void;

  // Supermarket state (-1F)
  private hasChips = false;
  private hasDrinks = false;
  private resolveSupermarketDone?: () => void;

  // Cinema lobby trigger (4F)
  private hallEntered = false;
  private resolveEnterHall?: () => void;

  // Interactables & world prompt
  private interactables: Ch03Interactable[] = [];
  private activeInteractable?: Ch03Interactable;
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
    super(SCENE_KEYS.CHAPTER_03_FNAF);
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.darkBackdrop);
    characterAppearanceSystem.setChapter('chapter_03');
    saveSystem.save({
      activeChapter: 'chapter_03',
      lastScene: SCENE_KEYS.CHAPTER_03_FNAF,
    });

    this.director = new CinematicDirector(this);
    this.dialogue = new DialogueSystem(this);
    this.overlays = new Chapter03Overlays(this);
    this.chipsGame = new CinemaChipsMinigame();

    this.mode = 'cinematic';
    this.paused = false;
    this.interactionLocked = false;
    this.gardenBannerShown = false;
    this.walkMidChatDone = false;
    this.boulevardBannerShown = false;
    this.parkBulvarTriggered = false;
    this.hasChips = false;
    this.hasDrinks = false;
    this.hallEntered = false;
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
      this.chipsGame.closeAll();
      this.clearStage();
      gameUI.hideMenu();
      gameUI.hideHud();
      gameUI.hideBanner();
      gameUI.hideTitleCard();
      mobileControls.setEnabled(false);
    });

    // Phaser 4 safety: start async storyboard after scene becomes active
    this.time.delayedCall(20, () => {
      if (this.sys.isActive()) {
        void this.runChapter03();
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

  private clearStage(): void {
    this.hidePrompt();
    for (const c of this.stageColliders) {
      try {
        c.destroy();
      } catch {
        // Ignore already destroyed colliders
      }
    }
    this.stageColliders = [];

    for (const e of this.entities) {
      try {
        e.destroy();
      } catch {
        // Ignore already destroyed entities
      }
    }
    this.entities = [];

    for (const obj of this.stageObjects) {
      try {
        if (obj && obj.active) obj.destroy();
      } catch {
        // Ignore already destroyed objects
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
    this.rafa = undefined;
    this.boni = undefined;
    this.chica = undefined;
    this.foxy = undefined;
    this.guard = undefined;
    this.nima = undefined;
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
      (this.mode === 'playable_supermarket' || this.mode === 'playable_cinema_lobby') &&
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
          id: 'restart_ch03',
          label: CHAPTER_03_NARRATIVE.finale.replayBtn,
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

  private async runChapter03(): Promise<void> {
    try {
      await this.playMonthTextingMontageBeat();
      await this.playSahilToParkBulvarBeat();
      await this.playHandsCompareAndRafaExplosionBeat();
      await this.playSupermarketBeat();
      await this.playParkCinemaFnafBeat();
      await this.showChapter03Finale();
    } catch (err) {
      if (!(err instanceof CinematicCancelledError)) {
        console.error('[Chapter03FnafScene]', err);
      }
    }
  }

  // ============================================================================
  // BEAT 1: ONE MONTH OF ENDLESS TEXTING (ABSTRACT MONTAGE — NO MESSAGE CONTENT!)
  // ============================================================================
  private async playMonthTextingMontageBeat(): Promise<void> {
    const ch = CHAPTER_03_NARRATIVE;
    this.mode = 'cinematic';
    audioSystem.playBgm('bgm_menu', 900, 0.34);

    // Subtle transition quote before the endless texting montage
    await this.director.showTitleCard('СПУСТЯ МЕСЯЦ…', ch.montageQuote, 2100);
    this.director.assertActive();

    // Endless texting montage across November -> Dec 7 (pure abstract chat bars, NO message text!)
    await this.overlays.playMonthTextingMontage(
      ch.montageStages,
      'portrait_girlfriend_ch02',
      () => !this.sys.isActive()
    );
    this.director.assertActive();

    // Chapter 03 Title Card
    await this.director.showTitleCard(ch.titleMain, ch.titleSub, 2300);
    this.director.assertActive();
  }

  // ============================================================================
  // BEAT 2: REAL BAKU WALK FROM SAHIL METRO TO PARK BULVAR IN FNAF COSPLAYS!
  // ============================================================================
  private async playSahilToParkBulvarBeat(): Promise<void> {
    const ch = CHAPTER_03_NARRATIVE;
    this.clearStage();
    audioSystem.playBgm('bgm_street', 1000, 0.38);

    this.activeMap = buildPhaserMap(this, buildSahilToParkBulvarMap(), {
      withPhysicsColliders: true,
    });
    this.createWorldPrompt();

    // Landmark 1 (West): Baku Sahil Metro Entrance Pavilion + glowing SAHİL badge
    const sahilImg = this.add
      .image(5.0 * TILE_SIZE, 3.8 * TILE_SIZE, 'sahil_metro')
      .setOrigin(0.5, 0.5)
      .setDepth(105);
    const sahilBadge = this.add
      .text(
        5.0 * TILE_SIZE,
        1.4 * TILE_SIZE,
        'SAHİL',
        crispTextStyle({
          fontSize: '7.5px',
          color: '#ffe8b8',
          backgroundColor: '#121828',
          padding: { x: 4, y: 2 },
        })
      )
      .setOrigin(0.5)
      .setDepth(115);
    this.stageObjects.push(sahilImg, sahilBadge);

    // Subtle Sahil Garden fountain & Neftchilar Ave signage
    const gardenBadge = this.add
      .text(
        13.5 * TILE_SIZE,
        4.9 * TILE_SIZE,
        'SAHİL BAĞI',
        crispTextStyle({
          fontSize: '6.5px',
          color: '#c8f0d8',
          backgroundColor: '#121c1a',
          padding: { x: 3, y: 2 },
        })
      )
      .setOrigin(0.5)
      .setDepth(115);
    const aveBadge = this.add
      .text(
        20.5 * TILE_SIZE,
        5.2 * TILE_SIZE,
        'NEFTÇİLƏR PR.',
        crispTextStyle({
          fontSize: '6px',
          color: '#dce4f7',
          backgroundColor: '#141926',
          padding: { x: 3, y: 1 },
        })
      )
      .setOrigin(0.5)
      .setDepth(115);
    this.stageObjects.push(gardenBadge, aveBadge);

    // Landmark 2 (East): Iconic curved glass PARK BULVAR MALL facade!
    const pbImg = this.add
      .image(35.8 * TILE_SIZE, 4.5 * TILE_SIZE, 'park_bulvar_facade')
      .setOrigin(0.5, 0.5)
      .setDepth(105);
    const pbBadge = this.add
      .text(
        35.8 * TILE_SIZE,
        1.3 * TILE_SIZE,
        'PARK BULVAR',
        crispTextStyle({
          fontSize: '8px',
          color: '#ffe89e',
          backgroundColor: '#101728',
          padding: { x: 5, y: 2 },
        })
      )
      .setOrigin(0.5)
      .setDepth(115);
    this.stageObjects.push(pbImg, pbBadge);

    // Spawn the FNAF Cosplay Crew emerging from Sahil Metro!
    this.player = this.spawnChar('protagonist', 5.2, 9.6, {
      outfitId: 'fnaf_bonnie',
      facing: 'right',
      enablePhysics: true,
    });
    this.ayla = this.spawnChar('girlfriend', 6.5, 9.8, { outfitId: 'fnaf_puppet', facing: 'left' });
    this.rafa = this.spawnChar('rafa', 4.0, 8.6, { outfitId: 'fnaf_freddy', facing: 'right' });
    this.boni = this.spawnChar('boni', 3.7, 10.7, { outfitId: 'fnaf_freddy', facing: 'right' });
    this.chica = this.spawnChar('fnaf_chica', 2.8, 9.2, { facing: 'right' });
    this.foxy = this.spawnChar('fnaf_foxy', 2.6, 10.6, { facing: 'right' });
    this.guard = this.spawnChar('fnaf_guard', 1.9, 9.8, { facing: 'right' });
    this.nima = this.spawnChar('nima', 4.6, 11.4, { outfitId: 'mall', facing: 'right' });

    if (this.activeMap.colliders) {
      const collider = this.physics.add.collider(this.player.sprite, this.activeMap.colliders);
      this.stageColliders.push(collider);
    }

    this.cameras.main.setBounds(0, 0, this.activeMap.worldWidth, this.activeMap.worldHeight);
    this.cameras.main.setZoom(1.1);
    this.cameras.main.startFollow(this.player.sprite, true, 0.12, 0.12);

    await this.director.fadeIn(650);
    this.director.assertActive();

    // Floating character name tags for a short natural intro (Rafa & Boni in Freddy ears!)
    this.rafa.showFloatingLabel('РАФА', 3200);
    this.boni.showFloatingLabel('БОНИ', 3200);
    this.ayla.showFloatingLabel('АЙЛА', 3200);

    await this.director.showBanner(ch.routeBanners.sahil, 2400);
    this.director.assertActive();

    await this.dialogue.playLines(ch.sahilStartLines, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    // Subtle golden guiding chevron to the right (Park Bulvar direction)
    const arrowHint = this.add
      .text(
        10.5 * TILE_SIZE,
        10.0 * TILE_SIZE,
        '→ →',
        crispTextStyle({
          fontSize: '9px',
          color: '#ffd98a',
        })
      )
      .setOrigin(0.5)
      .setDepth(60)
      .setAlpha(0.8);
    this.stageObjects.push(arrowHint);
    this.tweens.add({
      targets: arrowHint,
      x: 11.4 * TILE_SIZE,
      alpha: 0.25,
      duration: 900,
      yoyo: true,
      repeat: -1,
    });

    // Enable playable group walk from Sahil Metro -> Park Bulvar!
    const nar = getNarrative();
    this.mode = 'playable_walk';
    mobileControls.setEnabled(true);
    gameUI.showHud(
      ch.zones.sahilRoute,
      mobileControls.isTouchDevice() ? nar.ui.controlsHintMobile : nar.ui.controlsHintDesktop
    );

    await new Promise<void>((resolve) => {
      this.resolveParkBulvarArrival = resolve;
    });
    this.director.assertActive();
  }

  // ============================================================================
  // BEAT 3: OUTSIDE PARK BULVAR — HANDS COMPARE + RAFA EXPLODES + CROWD STARES!
  // ============================================================================
  private async playHandsCompareAndRafaExplosionBeat(): Promise<void> {
    const ch = CHAPTER_03_NARRATIVE;
    this.mode = 'cinematic';
    mobileControls.setEnabled(false);
    gameUI.updateHudZone(ch.zones.parkBulvarPlaza);

    const body = this.player?.sprite.body as Phaser.Physics.Arcade.Body | undefined;
    body?.setVelocity(0, 0);

    await this.director.showBanner(ch.routeBanners.parkBulvar, 2000);
    this.director.assertActive();

    // Gather the whole FNAF crew right on the illuminated Park Bulvar entrance plaza!
    await Promise.all([
      this.player!.walkTo(35.0 * TILE_SIZE, 9.7 * TILE_SIZE, 64, 'sfx_step', 'right'),
      this.ayla!.walkTo(36.3 * TILE_SIZE, 9.7 * TILE_SIZE, 64, undefined, 'left'),
      this.rafa!.walkTo(33.2 * TILE_SIZE, 8.9 * TILE_SIZE, 64, undefined, 'right'),
      this.boni!.walkTo(33.0 * TILE_SIZE, 10.9 * TILE_SIZE, 64, undefined, 'right'),
      this.chica!.walkTo(37.9 * TILE_SIZE, 9.1 * TILE_SIZE, 62, undefined, 'left'),
      this.foxy!.walkTo(38.2 * TILE_SIZE, 10.7 * TILE_SIZE, 62, undefined, 'left'),
      this.guard!.walkTo(34.3 * TILE_SIZE, 11.6 * TILE_SIZE, 62, undefined, 'up'),
      this.nima!.walkTo(36.8 * TILE_SIZE, 11.5 * TILE_SIZE, 62, undefined, 'up'),
    ]);
    this.director.assertActive();

    // Meanwhile the crowd casually chats among themselves before noticing!
    this.rafa!.playIdle('down');
    this.boni!.playIdle('up');
    this.chica!.playIdle('down');
    this.foxy!.playIdle('up');
    this.guard!.playIdle('right');
    this.nima!.playIdle('left');

    // Protagonist & Ayla stand facing each other right in front of Park Bulvar doors
    this.player!.playIdle('right');
    this.ayla!.playIdle('left');
    this.director.zoomTo(1.26, 700);

    await this.dialogue.playLines(ch.handsCompareIntro, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    // Step slightly closer palm-to-palm!
    await Promise.all([
      this.player!.walkTo(35.3 * TILE_SIZE, 9.7 * TILE_SIZE, 44, undefined, 'right'),
      this.ayla!.walkTo(36.0 * TILE_SIZE, 9.7 * TILE_SIZE, 44, undefined, 'left'),
    ]);
    this.director.assertActive();
    audioSystem.playSfx('sfx_notice', 1.0, 0.72);

    // Crisp Pixel-Art Close-Up Modal: Comparing Hands (Purple Bonnie sleeve vs Black/White Puppet sleeve!)
    await this.overlays.showArtMoment({
      textureKey: 'hands_compare',
      kicker: ch.handsCompareModal.kicker,
      caption: ch.handsCompareModal.caption,
      subcaption: ch.handsCompareModal.subcaption,
      buttonLabel: ch.handsCompareModal.buttonLabel,
    });
    this.director.assertActive();

    // --- RAFA SEES IT AND EXPLODES + ENTIRE CROWD TURNS AND STARES!! ---
    this.director.zoomTo(1.12, 350);
    audioSystem.playSfx('sfx_crowd_gasp', 1.0, 0.9);
    this.cameras.main.shake(260, 0.0075);

    // Rafa whips toward you, jumps excitedly, and explodes with "!!!"
    this.rafa!.playIdle('right');
    this.rafa!.showReactionBubble('!!!', 2800);
    const rafaBaseY = this.rafa!.sprite.y;
    this.tweens.add({
      targets: this.rafa!.sprite,
      y: rafaBaseY - 9,
      duration: 140,
      yoyo: true,
      repeat: 3,
      ease: 'Quad.easeOut',
    });

    await this.director.wait(280);
    this.director.assertActive();

    // EVERY SINGLE PERSON IN THE CROWD turns and stares directly at the two of you!
    const crowd = [this.boni!, this.chica!, this.foxy!, this.guard!, this.nima!];
    for (const member of crowd) {
      this.faceTarget(member, 35.65 * TILE_SIZE, 9.7 * TILE_SIZE);
      member.showReactionBubble('!', 2600);
    }

    // Protagonist & Ayla freeze in hilarious surprise ("?!")
    this.player!.showReactionBubble('?!', 1800);
    this.ayla!.showReactionBubble('!', 1800);

    await this.director.wait(500);
    this.director.assertActive();

    await this.dialogue.playLines(ch.rafaExplosionLines, {
      allowManualAdvance: true,
      charDelayMs: 20,
    });
    this.director.assertActive();

    // Everyone laughs and walks through Park Bulvar's glowing entrance doors!
    audioSystem.playSfx('sfx_door', 1.0, 0.65);
    await Promise.all([
      this.player!.walkTo(35.8 * TILE_SIZE, 7.6 * TILE_SIZE, 64, 'sfx_step', 'up'),
      this.ayla!.walkTo(36.4 * TILE_SIZE, 7.8 * TILE_SIZE, 64, undefined, 'up'),
      this.rafa!.walkTo(34.8 * TILE_SIZE, 7.8 * TILE_SIZE, 64, undefined, 'up'),
      this.boni!.walkTo(35.2 * TILE_SIZE, 8.2 * TILE_SIZE, 60, undefined, 'up'),
    ]);
    this.director.assertActive();

    gameUI.hideHud();
    await this.director.fadeOut(520);
  }

  // ============================================================================
  // BEAT 4: PARK BULVAR (-1 FLOOR) SUPERMARKET — CHIPS & DRINKS RUN!
  // ============================================================================
  private async playSupermarketBeat(): Promise<void> {
    const ch = CHAPTER_03_NARRATIVE;
    this.clearStage();
    audioSystem.playBgm('bgm_mall', 900, 0.36);

    this.activeMap = buildPhaserMap(this, buildSupermarketMap(), {
      withPhysicsColliders: true,
    });
    this.createWorldPrompt();

    // Crisp aisle labels inside the -1F Supermarket
    const chipsTag = this.add
      .text(
        6.5 * TILE_SIZE,
        4.3 * TILE_SIZE,
        'ЧИПСЫ',
        crispTextStyle({
          fontSize: '7px',
          color: '#ffe680',
          backgroundColor: '#1b2236',
          padding: { x: 3, y: 1 },
        })
      )
      .setOrigin(0.5)
      .setDepth(120);
    const drinksTag = this.add
      .text(
        16.5 * TILE_SIZE,
        5.2 * TILE_SIZE,
        'НАПИТКИ',
        crispTextStyle({
          fontSize: '7px',
          color: '#9ee0ff',
          backgroundColor: '#17273b',
          padding: { x: 3, y: 1 },
        })
      )
      .setOrigin(0.5)
      .setDepth(120);
    const payTag = this.add
      .text(
        8.0 * TILE_SIZE,
        10.3 * TILE_SIZE,
        'КАССА',
        crispTextStyle({
          fontSize: '7px',
          color: '#9ef5b8',
          backgroundColor: '#162922',
          padding: { x: 3, y: 1 },
        })
      )
      .setOrigin(0.5)
      .setDepth(120);

    // Golden quest sparkles over Chips Shelf & Drinks Fridge!
    const chipsSparkle = this.add
      .star(6.5 * TILE_SIZE, 5.5 * TILE_SIZE, 4, 2, 5, 0xffd966, 0.95)
      .setDepth(130);
    const drinksSparkle = this.add
      .star(16.5 * TILE_SIZE, 6.2 * TILE_SIZE, 4, 2, 5, 0x7ce0ff, 0.95)
      .setDepth(130);
    const checkoutSparkle = this.add
      .star(8.0 * TILE_SIZE, 11.2 * TILE_SIZE, 4, 2, 5, 0x7cf5a4, 0.95)
      .setDepth(130)
      .setVisible(false);

    this.tweens.add({
      targets: [chipsSparkle, drinksSparkle, checkoutSparkle],
      scale: 1.35,
      alpha: 0.45,
      duration: 720,
      yoyo: true,
      repeat: -1,
    });

    this.stageObjects.push(chipsTag, drinksTag, payTag, chipsSparkle, drinksSparkle, checkoutSparkle);

    // Spawn player + friends browsing the supermarket!
    this.player = this.spawnChar('protagonist', 3.0, 4.5, {
      outfitId: 'fnaf_bonnie',
      facing: 'down',
      enablePhysics: true,
    });
    this.ayla = this.spawnChar('girlfriend', 11.2, 8.8, { outfitId: 'fnaf_puppet', facing: 'left' });
    this.rafa = this.spawnChar('rafa', 10.6, 4.2, { outfitId: 'fnaf_freddy', facing: 'down' });
    this.boni = this.spawnChar('boni', 14.5, 9.6, { outfitId: 'fnaf_freddy', facing: 'left' });
    this.chica = this.spawnChar('fnaf_chica', 17.5, 4.2, { facing: 'up' });
    this.foxy = this.spawnChar('fnaf_foxy', 4.2, 9.4, { facing: 'right' });

    if (this.activeMap.colliders) {
      const collider = this.physics.add.collider(this.player.sprite, this.activeMap.colliders);
      this.stageColliders.push(collider);
    }

    this.cameras.main.setBounds(0, 0, this.activeMap.worldWidth, this.activeMap.worldHeight);
    this.cameras.main.setZoom(1.1);
    this.cameras.main.startFollow(this.player.sprite, true, 0.14, 0.14);

    const updateMarketHud = () => {
      const chipsStatus = this.hasChips ? '✓ ЧИПСЫ' : '○ ЧИПСЫ';
      const drinksStatus = this.hasDrinks ? '✓ НАПИТКИ' : '○ НАПИТКИ';
      const suffix =
        this.hasChips && this.hasDrinks
          ? '→ НА КАССУ!'
          : `${chipsStatus}  •  ${drinksStatus}`;
      gameUI.updateHudZone(`-1 ЭТАЖ СУПЕРМАРКЕТ • ${suffix}`);
      checkoutSparkle.setVisible(this.hasChips && this.hasDrinks);
    };

    // Register Supermarket interactables
    this.interactables = [
      {
        id: 'sm_chips',
        label: ch.supermarketPrompts.chips,
        x: 6.5 * TILE_SIZE,
        y: 6.4 * TILE_SIZE,
        radius: 42,
        onInteract: async () => {
          if (!this.hasChips) {
            this.hasChips = true;
            chipsSparkle.setVisible(false);
            audioSystem.playSfx('sfx_catch', 1.0, 0.78);
            this.player?.showReactionBubble('★', 900);
            updateMarketHud();
            await this.dialogue.playLines(ch.supermarketDialogues.pickChips, {
              allowManualAdvance: true,
              charDelayMs: 22,
            });
          } else {
            await this.dialogue.playLines(ch.supermarketDialogues.chipsAlready, {
              allowManualAdvance: true,
              charDelayMs: 22,
            });
          }
        },
      },
      {
        id: 'sm_drinks',
        label: ch.supermarketPrompts.drinks,
        x: 16.5 * TILE_SIZE,
        y: 6.8 * TILE_SIZE,
        radius: 44,
        onInteract: async () => {
          if (!this.hasDrinks) {
            this.hasDrinks = true;
            drinksSparkle.setVisible(false);
            audioSystem.playSfx('sfx_catch', 1.08, 0.78);
            this.player?.showReactionBubble('★', 900);
            updateMarketHud();
            await this.dialogue.playLines(ch.supermarketDialogues.pickDrinks, {
              allowManualAdvance: true,
              charDelayMs: 22,
            });
          } else {
            await this.dialogue.playLines(ch.supermarketDialogues.drinksAlready, {
              allowManualAdvance: true,
              charDelayMs: 22,
            });
          }
        },
      },
      {
        id: 'sm_checkout',
        label: ch.supermarketPrompts.checkout,
        x: 8.0 * TILE_SIZE,
        y: 11.4 * TILE_SIZE,
        radius: 44,
        onInteract: async () => {
          if (!this.hasChips || !this.hasDrinks) {
            audioSystem.playSfx('sfx_miss', 1.0, 0.65);
            await this.dialogue.playLines(ch.supermarketDialogues.needBothAtCheckout, {
              allowManualAdvance: true,
              charDelayMs: 22,
            });
            return;
          }
          audioSystem.playSfx('sfx_select', 1.1, 0.85);
          await this.dialogue.playLines(ch.supermarketDialogues.checkoutReady, {
            allowManualAdvance: true,
            charDelayMs: 22,
          });
          this.resolveSupermarketDone?.();
        },
      },
      {
        id: 'sm_ayla',
        label: ch.supermarketPrompts.ayla,
        x: this.ayla.sprite.x,
        y: this.ayla.sprite.y,
        radius: 34,
        onInteract: async () => {
          this.faceEachOther(this.player!, this.ayla!);
          await this.dialogue.playLines(ch.supermarketDialogues.talkAyla, {
            allowManualAdvance: true,
            charDelayMs: 22,
          });
        },
      },
      {
        id: 'sm_rafa',
        label: ch.supermarketPrompts.rafa,
        x: this.rafa.sprite.x,
        y: this.rafa.sprite.y,
        radius: 34,
        onInteract: async () => {
          this.faceEachOther(this.player!, this.rafa!);
          await this.dialogue.playLines(ch.supermarketDialogues.talkRafa, {
            allowManualAdvance: true,
            charDelayMs: 22,
          });
        },
      },
      {
        id: 'sm_boni',
        label: ch.supermarketPrompts.boni,
        x: this.boni.sprite.x,
        y: this.boni.sprite.y,
        radius: 34,
        onInteract: async () => {
          this.faceEachOther(this.player!, this.boni!);
          await this.dialogue.playLines(ch.supermarketDialogues.talkBoni, {
            allowManualAdvance: true,
            charDelayMs: 22,
          });
        },
      },
    ];

    await this.director.fadeIn(550);
    this.director.assertActive();

    await this.dialogue.playLines(ch.supermarketIntro, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    const nar = getNarrative();
    this.mode = 'playable_supermarket';
    mobileControls.setEnabled(true);
    gameUI.showHud(
      ch.zones.supermarket,
      mobileControls.isTouchDevice() ? nar.ui.controlsHintMobile : nar.ui.controlsHintDesktop
    );
    updateMarketHud();

    await new Promise<void>((resolve) => {
      this.resolveSupermarketDone = resolve;
    });
    this.director.assertActive();

    this.mode = 'cinematic';
    mobileControls.setEnabled(false);
    this.hidePrompt();
    gameUI.hideHud();
    await this.director.fadeOut(520);
  }

  // ============================================================================
  // BEAT 5: TOP FLOOR (4F PARK CINEMA) — FNAF MOVIE, CHIPS, HOLDING HANDS,
  //         FIRST KISS RIGHT BEFORE CREDITS & ASKING HER OUT!
  // ============================================================================
  private async playParkCinemaFnafBeat(): Promise<void> {
    const ch = CHAPTER_03_NARRATIVE;
    // Elevator ascent transition from -1F to the very top 4th floor!
    await this.director.showTitleCard('4-Й ЭТАЖ • PARK CINEMA', ch.elevatorCaption, 1850);
    this.director.assertActive();

    this.clearStage();
    audioSystem.playBgm('bgm_anticafe', 900, 0.34);

    this.activeMap = buildPhaserMap(this, buildParkCinemaMap(), {
      withPhysicsColliders: true,
    });
    this.createWorldPrompt();

    // Crisp cinema lobby signs
    const hallBadge = this.add
      .text(
        12.0 * TILE_SIZE,
        10.6 * TILE_SIZE,
        'ЗАЛ FNAF ▲',
        crispTextStyle({
          fontSize: '7.5px',
          color: '#ffd978',
          backgroundColor: '#241224',
          padding: { x: 4, y: 2 },
        })
      )
      .setOrigin(0.5)
      .setDepth(125);
    const hallGlow = this.add
      .rectangle(12.0 * TILE_SIZE, 11.7 * TILE_SIZE, 54, 14, 0xf2b866, 0.25)
      .setDepth(45);
    this.tweens.add({
      targets: hallGlow,
      alpha: 0.58,
      duration: 750,
      yoyo: true,
      repeat: -1,
    });
    this.stageObjects.push(hallBadge, hallGlow);

    // Spawn crew in Park Cinema 4F Lobby!
    this.player = this.spawnChar('protagonist', 4.5, 14.5, {
      outfitId: 'fnaf_bonnie',
      facing: 'right',
      enablePhysics: true,
    });
    this.ayla = this.spawnChar('girlfriend', 10.2, 13.5, { outfitId: 'fnaf_puppet', facing: 'down' });
    this.rafa = this.spawnChar('rafa', 13.8, 13.4, { outfitId: 'fnaf_freddy', facing: 'left' });
    this.boni = this.spawnChar('boni', 15.2, 15.0, { outfitId: 'fnaf_freddy', facing: 'left' });
    this.chica = this.spawnChar('fnaf_chica', 8.8, 15.6, { facing: 'right' });
    this.foxy = this.spawnChar('fnaf_foxy', 12.2, 15.9, { facing: 'up' });
    this.guard = this.spawnChar('fnaf_guard', 16.4, 13.8, { facing: 'left' });
    this.nima = this.spawnChar('nima', 6.8, 13.8, { outfitId: 'mall', facing: 'right' });

    if (this.activeMap.colliders) {
      const collider = this.physics.add.collider(this.player.sprite, this.activeMap.colliders);
      this.stageColliders.push(collider);
    }

    this.cameras.main.setBounds(0, 0, this.activeMap.worldWidth, this.activeMap.worldHeight);
    this.cameras.main.setZoom(1.1);
    this.cameras.main.startFollow(this.player.sprite, true, 0.14, 0.14);

    // Lobby interactables: FNAF Movie Poster, Popcorn Bar, and Cinema Hall Entrance!
    this.interactables = [
      {
        id: 'cin_poster_l',
        label: ch.cinemaPrompts.poster,
        x: 7.5 * TILE_SIZE,
        y: 12.4 * TILE_SIZE,
        radius: 36,
        onInteract: async () => {
          await this.overlays.showArtMoment({
            textureKey: 'fnaf_movie_poster',
            kicker: ch.cinemaPosterModal.kicker,
            caption: ch.cinemaPosterModal.caption,
            subcaption: ch.cinemaPosterModal.subcaption,
            buttonLabel: ch.cinemaPosterModal.buttonLabel,
            posterAspect: true,
          });
        },
      },
      {
        id: 'cin_poster_r',
        label: ch.cinemaPrompts.poster,
        x: 16.5 * TILE_SIZE,
        y: 12.4 * TILE_SIZE,
        radius: 36,
        onInteract: async () => {
          await this.overlays.showArtMoment({
            textureKey: 'fnaf_movie_poster',
            kicker: ch.cinemaPosterModal.kicker,
            caption: ch.cinemaPosterModal.caption,
            subcaption: ch.cinemaPosterModal.subcaption,
            buttonLabel: ch.cinemaPosterModal.buttonLabel,
            posterAspect: true,
          });
        },
      },
      {
        id: 'cin_popcorn',
        label: ch.cinemaPrompts.popcorn,
        x: 19.5 * TILE_SIZE,
        y: 15.2 * TILE_SIZE,
        radius: 40,
        onInteract: async () => {
          await this.dialogue.playLines(ch.cinemaPopcornLine, {
            allowManualAdvance: true,
            charDelayMs: 22,
          });
        },
      },
      {
        id: 'cin_enter',
        label: ch.cinemaPrompts.enterHall,
        x: 12.0 * TILE_SIZE,
        y: 12.2 * TILE_SIZE,
        radius: 42,
        onInteract: async () => {
          if (!this.hallEntered) {
            this.hallEntered = true;
            this.resolveEnterHall?.();
          }
        },
      },
    ];

    await this.director.fadeIn(580);
    this.director.assertActive();

    await this.dialogue.playLines(ch.cinemaLobbyIntro, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    // Brief playable 4F Park Cinema Lobby before stepping into the FNAF Hall!
    const nar = getNarrative();
    this.mode = 'playable_cinema_lobby';
    mobileControls.setEnabled(true);
    gameUI.showHud(
      ch.zones.cinemaLobby,
      mobileControls.isTouchDevice() ? nar.ui.controlsHintMobile : nar.ui.controlsHintDesktop
    );

    await new Promise<void>((resolve) => {
      this.resolveEnterHall = resolve;
    });
    this.director.assertActive();

    // --- ENTERING THE DARK FNAF CINEMA HALL! ---
    this.mode = 'cinematic';
    mobileControls.setEnabled(false);
    this.hidePrompt();
    hallGlow.setVisible(false);
    gameUI.updateHudZone(ch.zones.cinemaHall);

    const pBody = this.player.sprite.body as Phaser.Physics.Arcade.Body | undefined;
    pBody?.setVelocity(0, 0);
    // Disable physics body temporarily so everyone walks cleanly into their cinema seats!
    if (pBody) pBody.enable = false;

    audioSystem.playSfx('sfx_door', 0.95, 0.65);

    // Pan camera smoothly to frame the entire cinema hall & glowing screen
    this.cameras.main.stopFollow();
    this.director.panTo(12.0 * TILE_SIZE, 6.2 * TILE_SIZE, 900);
    this.director.zoomTo(1.12, 900);

    // Whole FNAF crew walks into Row 2 (y = 7.2) with You (Bonnie) & Ayla (Puppet) side-by-side in the center!
    await Promise.all([
      this.player.walkPath(
        [
          { x: 11.4 * TILE_SIZE, y: 11.0 * TILE_SIZE },
          { x: 11.4 * TILE_SIZE, y: 7.45 * TILE_SIZE },
        ],
        68,
        'sfx_step'
      ),
      this.ayla.walkPath(
        [
          { x: 12.5 * TILE_SIZE, y: 11.0 * TILE_SIZE },
          { x: 12.5 * TILE_SIZE, y: 7.45 * TILE_SIZE },
        ],
        68
      ),
      this.rafa.walkPath(
        [
          { x: 10.2 * TILE_SIZE, y: 11.0 * TILE_SIZE },
          { x: 9.6 * TILE_SIZE, y: 7.45 * TILE_SIZE },
        ],
        66
      ),
      this.boni.walkPath(
        [
          { x: 10.4 * TILE_SIZE, y: 11.2 * TILE_SIZE },
          { x: 8.4 * TILE_SIZE, y: 7.45 * TILE_SIZE },
        ],
        64
      ),
      this.foxy.walkPath(
        [
          { x: 10.6 * TILE_SIZE, y: 11.4 * TILE_SIZE },
          { x: 7.2 * TILE_SIZE, y: 7.45 * TILE_SIZE },
        ],
        64
      ),
      this.chica.walkPath(
        [
          { x: 13.0 * TILE_SIZE, y: 11.0 * TILE_SIZE },
          { x: 14.1 * TILE_SIZE, y: 7.45 * TILE_SIZE },
        ],
        66
      ),
      this.guard.walkPath(
        [
          { x: 13.2 * TILE_SIZE, y: 11.2 * TILE_SIZE },
          { x: 15.3 * TILE_SIZE, y: 7.45 * TILE_SIZE },
        ],
        64
      ),
      this.nima.walkPath(
        [
          { x: 13.4 * TILE_SIZE, y: 11.4 * TILE_SIZE },
          { x: 16.5 * TILE_SIZE, y: 7.45 * TILE_SIZE },
        ],
        64
      ),
    ]);
    this.director.assertActive();

    // Everyone faces UP toward the big glowing FNAF Cinema Screen!
    for (const e of this.entities) {
      e.playIdle('up');
    }

    await this.dialogue.playLines(ch.cinemaSeatingLines, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    // --- LIGHTS DIM & FNAF MOVIE STARTS! ---
    audioSystem.playSfx('sfx_cinema_dim', 1.0, 0.85);
    audioSystem.stopBgm(1100);

    // Dark cinema hall dimming overlay + soft flickering purple/blue/amber movie projection glow!
    const darkMask = this.add
      .rectangle(12 * TILE_SIZE, 9.5 * TILE_SIZE, 28 * TILE_SIZE, 22 * TILE_SIZE, 0x05040d, 0)
      .setDepth(260);
    const screenGlow = this.add
      .ellipse(12 * TILE_SIZE, 4.6 * TILE_SIZE, 210, 96, 0x9b7aff, 0)
      .setDepth(265);
    const screenTitle = this.add
      .text(
        12 * TILE_SIZE,
        2.5 * TILE_SIZE,
        'FIVE NIGHTS AT FREDDY’S',
        crispTextStyle({
          fontSize: '7.5px',
          color: '#ffd978',
        })
      )
      .setOrigin(0.5)
      .setDepth(270)
      .setAlpha(0);

    this.stageObjects.push(darkMask, screenGlow, screenTitle);

    this.tweens.add({
      targets: darkMask,
      alpha: 0.56,
      duration: 1400,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: screenGlow,
      alpha: 0.24,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: screenTitle,
      alpha: 0.95,
      duration: 1000,
    });

    await this.director.showBanner(ch.cinemaMovieStartBanner, 2400);
    this.director.assertActive();

    // --- MOMENT 1: FEEDING EACH OTHER CHIPS AFTER THE MOVIE STARTS! ---
    this.director.panTo(11.95 * TILE_SIZE, 7.1 * TILE_SIZE, 900);
    this.director.zoomTo(1.38, 900);

    // Subtle crisp chips bag indicator resting between them!
    const chipsBag = this.add
      .rectangle(11.95 * TILE_SIZE, 7.75 * TILE_SIZE, 6, 7, 0xe8bc35, 1)
      .setStrokeStyle(1, 0x5c420b, 1)
      .setDepth(320);
    this.stageObjects.push(chipsBag);

    this.player.playIdle('right');
    this.ayla.playIdle('left');
    this.player.showReactionBubble('★', 1100);
    await this.director.wait(450);
    this.ayla.showReactionBubble('♥', 1100);

    await this.dialogue.playLines(ch.cinemaChipsFeedingLines, {
      allowManualAdvance: true,
      charDelayMs: 22,
    });
    this.director.assertActive();

    // --- CHAPTER 03 MINI-GAME: «ТИХИЙ ХРУСТ В ЗАЛЕ FNAF»! ---
    await this.chipsGame.play();
    this.director.assertActive();

    // --- MOMENT 2: HOLDING HANDS — YOU HOLD THE BAG, SHE FEEDS BOTH OF YOU! ---
    // Scoot gently closer together so shoulders & hands meet warmly!
    await Promise.all([
      this.player.walkTo(11.65 * TILE_SIZE, 7.45 * TILE_SIZE, 36, undefined, 'up'),
      this.ayla.walkTo(12.25 * TILE_SIZE, 7.45 * TILE_SIZE, 36, undefined, 'up'),
    ]);
    this.director.assertActive();
    chipsBag.setPosition(11.45 * TILE_SIZE, 7.8 * TILE_SIZE);

    const warmJoinGlow = this.add
      .ellipse(11.95 * TILE_SIZE, 7.45 * TILE_SIZE, 28, 18, 0xffd28a, 0.22)
      .setDepth(275);
    this.stageObjects.push(warmJoinGlow);
    this.tweens.add({
      targets: warmJoinGlow,
      alpha: 0.36,
      duration: 1200,
      yoyo: true,
      repeat: -1,
    });

    audioSystem.playBgm('bgm_first_sight', 1600, 0.36);

    await this.dialogue.playLines(ch.cinemaHoldHandsLines, {
      allowManualAdvance: true,
      charDelayMs: 23,
    });
    this.director.assertActive();

    // --- MOMENT 3: ALMOST AT THE END CREDITS — FIRST KISS! ---
    screenTitle.setText('THE END  •  ТИТРЫ');
    screenGlow.setFillStyle(0xffd98a, 0.22);

    await this.director.showBanner(ch.cinemaCreditsBanner, 2200);
    this.director.assertActive();

    this.player.playIdle('right');
    this.ayla.playIdle('left');
    this.director.zoomTo(1.52, 850);

    await this.dialogue.playLines(ch.cinemaFirstKissBefore, {
      allowManualAdvance: true,
      charDelayMs: 25,
    });
    this.director.assertActive();

    audioSystem.playSfx('sfx_notice', 0.92, 0.78);

    // Show the tender 8-bit Pixel-Art Close-Up of their FIRST KISS under the FNAF credits!
    await this.overlays.showArtMoment({
      textureKey: 'cinema_first_kiss',
      kicker: ch.cinemaFirstKissModal.kicker,
      caption: ch.cinemaFirstKissModal.caption,
      subcaption: ch.cinemaFirstKissModal.subcaption,
      buttonLabel: ch.cinemaFirstKissModal.buttonLabel,
    });
    this.director.assertActive();

    // --- MOMENT 4: ASKING HER TO BE HIS GIRLFRIEND! ---
    this.ayla.showReactionBubble('♥', 2400);
    await this.dialogue.playLines(ch.cinemaConfessionLines, {
      allowManualAdvance: true,
      charDelayMs: 24,
    });
    this.director.assertActive();

    saveSystem.markChapter03Completed();
    await this.director.wait(700);
    await this.director.fadeOut(900);
  }

  private async showChapter03Finale(): Promise<void> {
    const ch = CHAPTER_03_NARRATIVE;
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
          id: 'play_ch04',
          label: 'ГЛАВА 04 — ЗИМА, АНТИКАФЕ И ПОДЪЕЗД →',
          action: () => {
            audioSystem.playSfx('sfx_select');
            gameUI.hideMenu();
            characterAppearanceSystem.setChapter('chapter_04');
            this.scene.start(SCENE_KEYS.CHAPTER_04_WINTER);
          },
        },
        {
          id: 'replay_ch03',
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

  private faceTarget(entity: CharacterEntity, tx: number, ty: number): void {
    const dx = tx - entity.sprite.x;
    const dy = ty - entity.sprite.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      entity.playIdle(dx >= 0 ? 'right' : 'left');
    } else {
      entity.playIdle(dy >= 0 ? 'down' : 'up');
    }
  }

  private updateCompanionFollow(
    follower: CharacterEntity | undefined,
    offsetX: number,
    offsetY: number,
    delta: number,
    maxSpeed = 62
  ): void {
    if (!follower || !this.player) return;
    const targetX = this.player.sprite.x + offsetX;
    const targetY = Math.max(8.0 * TILE_SIZE, Math.min(12.2 * TILE_SIZE, this.player.sprite.y + offsetY));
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
  // UPDATE LOOP (PLAYABLE WALK, SUPERMARKET, AND CINEMA LOBBY)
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
        this.rafa?.playIdle(this.rafa.facing);
        this.boni?.playIdle(this.boni.facing);
        this.chica?.playIdle(this.chica.facing);
        this.foxy?.playIdle(this.foxy.facing);
        this.guard?.playIdle(this.guard.facing);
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

    const speed = this.mode === 'playable_walk' ? 68 : 72;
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

    // Nearby interactable prompt (Supermarket & Park Cinema 4F Lobby)
    if (this.mode === 'playable_supermarket' || this.mode === 'playable_cinema_lobby') {
      let nearest: Ch03Interactable | undefined;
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

      // Auto-enter the FNAF Cinema Hall if player walks directly into the hall archway!
      if (
        this.mode === 'playable_cinema_lobby' &&
        !this.hallEntered &&
        this.player.sprite.y <= 11.4 * TILE_SIZE &&
        this.player.sprite.x >= 9.8 * TILE_SIZE &&
        this.player.sprite.x <= 14.2 * TILE_SIZE
      ) {
        this.hallEntered = true;
        this.resolveEnterHall?.();
      }
    }

    // Group follow & Baku route milestones (Sahil Metro -> Sahil Garden -> Boulevard -> Park Bulvar)
    if (this.mode === 'playable_walk') {
      this.updateCompanionFollow(this.ayla, 18, 4, delta, 68);
      this.updateCompanionFollow(this.rafa, -18, -10, delta, 65);
      this.updateCompanionFollow(this.boni, -20, 12, delta, 64);
      this.updateCompanionFollow(this.chica, -36, -6, delta, 62);
      this.updateCompanionFollow(this.foxy, -38, 12, delta, 62);
      this.updateCompanionFollow(this.guard, -54, 0, delta, 60);
      this.updateCompanionFollow(this.nima, -10, 18, delta, 64);

      if (!this.gardenBannerShown && this.player.sprite.x >= 10.2 * TILE_SIZE) {
        this.gardenBannerShown = true;
        void this.director.showBanner(CHAPTER_03_NARRATIVE.routeBanners.garden, 2000);
      }

      if (!this.walkMidChatDone && this.player.sprite.x >= 19.5 * TILE_SIZE) {
        this.walkMidChatDone = true;
        this.interactionLocked = true;
        body.setVelocity(0, 0);
        this.player.playIdle('right');
        void this.dialogue
          .playLines(CHAPTER_03_NARRATIVE.walkChatterMid, {
            allowManualAdvance: true,
            charDelayMs: 20,
          })
          .finally(() => {
            this.interactionLocked = false;
          });
      }

      if (!this.boulevardBannerShown && this.player.sprite.x >= 24.5 * TILE_SIZE) {
        this.boulevardBannerShown = true;
        void this.director.showBanner(CHAPTER_03_NARRATIVE.routeBanners.boulevard, 2200);
      }

      // Arriving right in front of Park Bulvar Mall triggers Beat 3 (Hands Compare + Rafa Explosion)!
      if (!this.parkBulvarTriggered && this.player.sprite.x >= 32.2 * TILE_SIZE) {
        this.parkBulvarTriggered = true;
        this.resolveParkBulvarArrival?.();
      }
    }
  }
}
