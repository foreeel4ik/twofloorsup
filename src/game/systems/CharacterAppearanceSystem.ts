import Phaser from 'phaser';

export type CharacterId =
  | 'protagonist'
  | 'girlfriend'
  | 'unay'
  | 'npc_1'
  | 'npc_2'
  | 'npc_3'
  | 'npc_4'
  | 'npc_5'
  | 'npc_6';

export type Direction = 'down' | 'up' | 'left' | 'right';

export interface OutfitDefinition {
  outfitId: string;
  label: string;
  textureKey: string;
  spriteSheetPath: string;
  asepriteMetaPath: string;
  portraitKey?: string;
  portraitPath?: string;
  hairVariant: string;
  accessories: string[];
  notes: string;
}

export interface CharacterIdentity {
  id: CharacterId;
  displayName: string;
  baseTraits: {
    heightProfile: 'tall' | 'medium' | 'petite';
    hairColor: string;
    hairStyle: string;
    signatureDetails: string[];
  };
  defaultOutfitId: string;
  outfits: Record<string, OutfitDefinition>;
}

export interface ChapterAppearanceConfig {
  chapterId: string;
  chapterTitle: string;
  outfits: Partial<Record<CharacterId, string>>;
}

/**
 * Reusable character & outfit registry.
 * Preserves recognizable physical identity while allowing chapter-specific outfits,
 * hair/accessory variations, and event costumes across future chapters.
 */
export const CHARACTER_REGISTRY: Record<CharacterId, CharacterIdentity> = {
  protagonist: {
    id: 'protagonist',
    displayName: 'Protagonist',
    baseTraits: {
      heightProfile: 'tall',
      hairColor: 'dark-charcoal',
      hairStyle: 'fluffy-wavy-bangs',
      signatureDetails: ['black-rectangular-glasses', 'blue-temple-accent'],
    },
    defaultOutfitId: 'first_meeting',
    outfits: {
      first_meeting: {
        outfitId: 'first_meeting',
        label: 'First Meeting (Casual Evening)',
        textureKey: 'char_protagonist_first_meeting',
        spriteSheetPath: 'assets/characters/protagonist/first_meeting.png',
        asepriteMetaPath: 'assets/characters/protagonist/first_meeting.json',
        portraitKey: 'portrait_protagonist_ch01',
        portraitPath: 'assets/characters/protagonist/portrait_first_meeting.png',
        hairVariant: 'fluffy_wavy',
        accessories: ['rectangular_glasses'],
        notes: 'Natural understated dark navy overshirt over light tee for casual gathering.',
      },
      casual_summer: {
        outfitId: 'casual_summer',
        label: 'Summer Day Out (Reference Outfit)',
        textureKey: 'char_protagonist_casual_summer',
        spriteSheetPath: 'assets/characters/protagonist/casual_summer.png',
        asepriteMetaPath: 'assets/characters/protagonist/casual_summer.json',
        portraitKey: 'portrait_protagonist_ch01',
        portraitPath: 'assets/characters/protagonist/portrait_first_meeting.png',
        hairVariant: 'fluffy_wavy',
        accessories: ['rectangular_glasses', 'crossbody_bag'],
        notes: 'Crisp white collared shirt and dark trousers — ready for future chapters.',
      },
    },
  },
  girlfriend: {
    id: 'girlfriend',
    displayName: 'Her',
    baseTraits: {
      heightProfile: 'petite',
      hairColor: 'dark-espresso-brown',
      hairStyle: 'layered-wolf-cut-bob',
      signatureDetails: ['curtain-bangs', 'dark-eyeliner'],
    },
    defaultOutfitId: 'first_meeting',
    outfits: {
      first_meeting: {
        outfitId: 'first_meeting',
        label: 'First Meeting (All-Black Aesthetic)',
        textureKey: 'char_girlfriend_first_meeting',
        spriteSheetPath: 'assets/characters/girlfriend/first_meeting.png',
        asepriteMetaPath: 'assets/characters/girlfriend/first_meeting.json',
        portraitKey: 'portrait_girlfriend_ch01',
        portraitPath: 'assets/characters/girlfriend/portrait_first_meeting.png',
        hairVariant: 'wolfcut_bob',
        accessories: ['black_lipstick', 'spiked_choker'],
        notes: 'Historical first meeting appearance: entirely black outfit and black lipstick.',
      },
    },
  },
  unay: {
    id: 'unay',
    displayName: 'UNAY',
    baseTraits: {
      heightProfile: 'medium',
      hairColor: 'deep-plum',
      hairStyle: 'long-cosplay',
      signatureDetails: ['curved-horns'],
    },
    defaultOutfitId: 'first_meeting',
    outfits: {
      first_meeting: {
        outfitId: 'first_meeting',
        label: 'Cosplay with Horns',
        textureKey: 'char_unay_first_meeting',
        spriteSheetPath: 'assets/characters/unay/first_meeting.png',
        asepriteMetaPath: 'assets/characters/unay/first_meeting.json',
        portraitKey: 'portrait_unay_ch01',
        portraitPath: 'assets/characters/unay/portrait_first_meeting.png',
        hairVariant: 'cosplay_long',
        accessories: ['curved_horns', 'cosplay_capelet'],
        notes: 'Cosplay-inspired outfit with prominent horns sticking out from her head.',
      },
    },
  },
  npc_1: makeNpcIdentity('npc_1', 'member_1'),
  npc_2: makeNpcIdentity('npc_2', 'member_2'),
  npc_3: makeNpcIdentity('npc_3', 'member_3'),
  npc_4: makeNpcIdentity('npc_4', 'member_4'),
  npc_5: makeNpcIdentity('npc_5', 'member_5'),
  npc_6: makeNpcIdentity('npc_6', 'member_6'),
};

function makeNpcIdentity(id: CharacterId, fileBase: string): CharacterIdentity {
  return {
    id,
    displayName: 'Group Member',
    baseTraits: {
      heightProfile: 'medium',
      hairColor: 'varied',
      hairStyle: 'casual',
      signatureDetails: [],
    },
    defaultOutfitId: 'casual',
    outfits: {
      casual: {
        outfitId: 'casual',
        label: 'Casual Gathering',
        textureKey: `char_${id}_casual`,
        spriteSheetPath: `assets/characters/npc/${fileBase}.png`,
        asepriteMetaPath: `assets/characters/npc/${fileBase}.json`,
        hairVariant: 'casual',
        accessories: [],
        notes: 'Background group chat attendee.',
      },
    },
  };
}

/**
 * Chapter-level outfit configuration map.
 * Future chapters simply register a new entry here without changing character entity code.
 */
export const CHAPTER_APPEARANCES: Record<string, ChapterAppearanceConfig> = {
  chapter_01: {
    chapterId: 'chapter_01',
    chapterTitle: 'The First Meeting',
    outfits: {
      protagonist: 'first_meeting',
      girlfriend: 'first_meeting',
      unay: 'first_meeting',
    },
  },
};

class CharacterAppearanceSystemManager {
  private activeChapter = 'chapter_01';
  private overrides: Partial<Record<CharacterId, string>> = {};

  public setChapter(chapterId: string): void {
    if (CHAPTER_APPEARANCES[chapterId]) {
      this.activeChapter = chapterId;
    }
  }

  public setOutfitOverride(characterId: CharacterId, outfitId: string): void {
    const identity = CHARACTER_REGISTRY[characterId];
    if (identity?.outfits[outfitId]) {
      this.overrides[characterId] = outfitId;
    }
  }

  public resolveOutfit(characterId: CharacterId, explicitOutfitId?: string): OutfitDefinition {
    const identity = CHARACTER_REGISTRY[characterId];
    const chapterCfg = CHAPTER_APPEARANCES[this.activeChapter];
    const chosenId =
      explicitOutfitId ??
      this.overrides[characterId] ??
      chapterCfg?.outfits[characterId] ??
      identity.defaultOutfitId;

    return identity.outfits[chosenId] ?? identity.outfits[identity.defaultOutfitId];
  }

  public preloadAllAssets(loader: Phaser.Loader.LoaderPlugin): void {
    const loadedPortraits = new Set<string>();

    (Object.values(CHARACTER_REGISTRY) as CharacterIdentity[]).forEach((char) => {
      Object.values(char.outfits).forEach((outfit) => {
        loader.spritesheet(outfit.textureKey, outfit.spriteSheetPath, {
          frameWidth: 24,
          frameHeight: 32,
        });
        if (outfit.portraitKey && outfit.portraitPath && !loadedPortraits.has(outfit.portraitKey)) {
          loadedPortraits.add(outfit.portraitKey);
          loader.image(outfit.portraitKey, outfit.portraitPath);
        }
      });
    });
  }

  public ensureAnimations(anims: Phaser.Animations.AnimationManager, textureKey: string): void {
    const dirs: Direction[] = ['down', 'up', 'left', 'right'];

    dirs.forEach((dir, row) => {
      const base = row * 4;
      const idleKey = `${textureKey}_idle_${dir}`;
      if (!anims.exists(idleKey)) {
        anims.create({
          key: idleKey,
          frames: [
            { key: textureKey, frame: base },
            { key: textureKey, frame: base + 2 },
          ],
          frameRate: 2.2,
          repeat: -1,
        });
      }

      const walkKey = `${textureKey}_walk_${dir}`;
      if (!anims.exists(walkKey)) {
        anims.create({
          key: walkKey,
          frames: [
            { key: textureKey, frame: base + 1 },
            { key: textureKey, frame: base },
            { key: textureKey, frame: base + 3 },
            { key: textureKey, frame: base + 2 },
          ],
          frameRate: 7.5,
          repeat: -1,
        });
      }
    });
  }
}

export const characterAppearanceSystem = new CharacterAppearanceSystemManager();
