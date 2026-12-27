import Phaser from 'phaser';
import { ASSET_VERSION } from '../config/gameConfig';

export type CharacterId =
  | 'protagonist'
  | 'girlfriend'
  | 'unay'
  | 'boni'
  | 'validol'
  | 'nima'
  | 'rafa'
  | 'fnaf_chica'
  | 'fnaf_foxy'
  | 'fnaf_guard'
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
      mall_hoodie: {
        outfitId: 'mall_hoodie',
        label: 'Chapter 02 — Mall & Miniso (Black Hoodie)',
        textureKey: 'char_protagonist_mall_hoodie',
        spriteSheetPath: 'assets/characters/protagonist/mall_hoodie.png',
        asepriteMetaPath: 'assets/characters/protagonist/mall_hoodie.json',
        portraitKey: 'portrait_protagonist_ch02',
        portraitPath: 'assets/characters/protagonist/portrait_mall_hoodie.png',
        hairVariant: 'fluffy_wavy',
        accessories: ['rectangular_glasses', 'black_sd_hoodie'],
        notes: 'Oversized black hoodie with dark-red chest emblem from the mall & Miniso day.',
      },
      mall_hoodie_panda: {
        outfitId: 'mall_hoodie_panda',
        label: 'Chapter 02 — Holding Plush Panda',
        textureKey: 'char_protagonist_mall_hoodie_panda',
        spriteSheetPath: 'assets/characters/protagonist/mall_hoodie_panda.png',
        asepriteMetaPath: 'assets/characters/protagonist/mall_hoodie_panda.json',
        portraitKey: 'portrait_protagonist_ch02',
        portraitPath: 'assets/characters/protagonist/portrait_mall_hoodie.png',
        hairVariant: 'fluffy_wavy',
        accessories: ['rectangular_glasses', 'black_sd_hoodie', 'plush_panda'],
        notes: 'Holding the We Bare Bears plush panda inside Miniso for the photo!',
      },
      fnaf_bonnie: {
        outfitId: 'fnaf_bonnie',
        label: 'Chapter 03 — FNAF Movie (Purple Hoodie & Bonnie Ears)',
        textureKey: 'char_protagonist_fnaf_bonnie',
        spriteSheetPath: 'assets/characters/protagonist/fnaf_bonnie.png',
        asepriteMetaPath: 'assets/characters/protagonist/fnaf_bonnie.json',
        portraitKey: 'portrait_protagonist_ch03',
        portraitPath: 'assets/characters/protagonist/portrait_fnaf_bonnie.png',
        hairVariant: 'fluffy_wavy_bonnie_ears',
        accessories: ['rectangular_glasses', 'bonnie_ears', 'purple_hoodie'],
        notes: 'Purple hoodie and Bonnie bunny ears for the December 7 FNAF movie night at Park Bulvar.',
      },
      winter_coat: {
        outfitId: 'winter_coat',
        label: 'Chapter 04 — Winter Jacket & Scarf',
        textureKey: 'char_protagonist_winter_coat',
        spriteSheetPath: 'assets/characters/protagonist/winter_coat.png',
        asepriteMetaPath: 'assets/characters/protagonist/winter_coat.json',
        portraitKey: 'portrait_protagonist_ch04',
        portraitPath: 'assets/characters/protagonist/portrait_winter.png',
        hairVariant: 'fluffy_wavy',
        accessories: ['rectangular_glasses', 'winter_scarf'],
        notes: 'Dark warm winter jacket with cozy cream scarf for winter walks, anti-cafe & morning stairwell.',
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
      mall_pink: {
        outfitId: 'mall_pink',
        label: 'Chapter 02 — Mall & Metro (Dusty Pink)',
        textureKey: 'char_girlfriend_mall_pink',
        spriteSheetPath: 'assets/characters/girlfriend/mall_pink.png',
        asepriteMetaPath: 'assets/characters/girlfriend/mall_pink.json',
        portraitKey: 'portrait_girlfriend_ch02',
        portraitPath: 'assets/characters/girlfriend/portrait_mall_pink.png',
        hairVariant: 'wolfcut_bob_pink_clips',
        accessories: ['pink_hair_clips', 'dusty_pink_jacket'],
        notes: 'Dusty-pink collared jacket over light-pink star top, cute pink clips, dark wide jeans.',
      },
      fnaf_puppet: {
        outfitId: 'fnaf_puppet',
        label: 'Chapter 03 — FNAF Movie (Puppet Cosplay)',
        textureKey: 'char_girlfriend_fnaf_puppet',
        spriteSheetPath: 'assets/characters/girlfriend/fnaf_puppet.png',
        asepriteMetaPath: 'assets/characters/girlfriend/fnaf_puppet.json',
        portraitKey: 'portrait_girlfriend_ch03',
        portraitPath: 'assets/characters/girlfriend/portrait_fnaf_puppet.png',
        hairVariant: 'wolfcut_bob',
        accessories: ['puppet_costume', 'white_sleeve_stripes', 'puppet_makeup'],
        notes: 'FNAF Puppet (Марионетка) black costume with white horizontal stripes and chest buttons.',
      },
      winter_coat: {
        outfitId: 'winter_coat',
        label: 'Chapter 04 — Winter Coat & Dusty-Rose Scarf',
        textureKey: 'char_girlfriend_winter_coat',
        spriteSheetPath: 'assets/characters/girlfriend/winter_coat.png',
        asepriteMetaPath: 'assets/characters/girlfriend/winter_coat.json',
        portraitKey: 'portrait_girlfriend_ch04',
        portraitPath: 'assets/characters/girlfriend/portrait_winter.png',
        hairVariant: 'wolfcut_bob',
        accessories: ['winter_coat', 'dusty_rose_scarf'],
        notes: 'Cozy dark winter coat with dusty-rose scarf for winter walks, anti-cafe & morning stairwell.',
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
  boni: {
    id: 'boni',
    displayName: 'Бони',
    baseTraits: {
      heightProfile: 'tall',
      hairColor: 'light-brown',
      hairStyle: 'curly-fluffy',
      signatureDetails: ['wire-glasses', 'cream-halfzip'],
    },
    defaultOutfitId: 'mall',
    outfits: {
      mall: {
        outfitId: 'mall',
        label: 'Mall Day (Light Sweatshirt & Glasses)',
        textureKey: 'char_boni_mall',
        spriteSheetPath: 'assets/characters/boni/mall.png',
        asepriteMetaPath: 'assets/characters/boni/mall.json',
        portraitKey: 'portrait_boni',
        portraitPath: 'assets/characters/boni/portrait_boni.png',
        hairVariant: 'curly_fluffy',
        accessories: ['wire_glasses'],
        notes: 'Light cream half-zip sweatshirt with dark navy collar and wire-frame glasses.',
      },
      fnaf_freddy: {
        outfitId: 'fnaf_freddy',
        label: 'Chapter 03 — FNAF Movie (Freddy Ears)',
        textureKey: 'char_boni_fnaf_freddy',
        spriteSheetPath: 'assets/characters/boni/fnaf_freddy.png',
        asepriteMetaPath: 'assets/characters/boni/fnaf_freddy.json',
        portraitKey: 'portrait_boni_ch03',
        portraitPath: 'assets/characters/boni/portrait_boni_freddy.png',
        hairVariant: 'curly_fluffy_freddy_ears',
        accessories: ['wire_glasses', 'freddy_ears', 'freddy_top_hat'],
        notes: 'Boni dressed as Freddy Fazbear with brown hoodie, Freddy bear ears, and mini top hat.',
      },
    },
  },
  validol: {
    id: 'validol',
    displayName: 'Волидол',
    baseTraits: {
      heightProfile: 'tall',
      hairColor: 'ash-light-brown',
      hairStyle: 'straight-fringe',
      signatureDetails: ['wire-glasses', 'white-neck-headphones'],
    },
    defaultOutfitId: 'mall',
    outfits: {
      mall: {
        outfitId: 'mall',
        label: 'Mall Day (Dark Jacket & Headphones)',
        textureKey: 'char_validol_mall',
        spriteSheetPath: 'assets/characters/validol/mall.png',
        asepriteMetaPath: 'assets/characters/validol/mall.json',
        portraitKey: 'portrait_validol',
        portraitPath: 'assets/characters/validol/portrait_validol.png',
        hairVariant: 'straight_fringe',
        accessories: ['wire_glasses', 'white_neck_headphones'],
        notes: 'Dark olive/charcoal jacket with tan shoulder panels, wire glasses, white headphones around neck.',
      },
    },
  },
  nima: {
    id: 'nima',
    displayName: 'Нима',
    baseTraits: {
      heightProfile: 'petite',
      hairColor: 'dark-espresso',
      hairStyle: 'side-swept-dark',
      signatureDetails: ['black-glasses', 'pearl-necklace'],
    },
    defaultOutfitId: 'mall',
    outfits: {
      mall: {
        outfitId: 'mall',
        label: 'Mall Day (Glasses & Pearl Necklace)',
        textureKey: 'char_nima_mall',
        spriteSheetPath: 'assets/characters/nima/mall.png',
        asepriteMetaPath: 'assets/characters/nima/mall.json',
        portraitKey: 'portrait_nima',
        portraitPath: 'assets/characters/nima/portrait_nima.png',
        hairVariant: 'side_swept_dark',
        accessories: ['black_glasses', 'pearl_necklace'],
        notes: 'Dark turtleneck with white pearl choker necklace, sleek black glasses, dark hair.',
      },
    },
  },
  rafa: {
    id: 'rafa',
    displayName: 'Рафа',
    baseTraits: {
      heightProfile: 'medium',
      hairColor: 'dark-brown',
      hairStyle: 'tousled-short',
      signatureDetails: ['freddy-ears', 'brown-hoodie'],
    },
    defaultOutfitId: 'fnaf_freddy',
    outfits: {
      fnaf_freddy: {
        outfitId: 'fnaf_freddy',
        label: 'Chapter 03 — FNAF Movie (Brown Freddy Cosplay)',
        textureKey: 'char_rafa_fnaf_freddy',
        spriteSheetPath: 'assets/characters/rafa/fnaf_freddy.png',
        asepriteMetaPath: 'assets/characters/rafa/fnaf_freddy.json',
        portraitKey: 'portrait_rafa',
        portraitPath: 'assets/characters/rafa/portrait_rafa.png',
        hairVariant: 'short_freddy_ears',
        accessories: ['freddy_ears', 'freddy_top_hat', 'brown_hoodie'],
        notes: 'Rafa dressed in brown with Freddy bear ears for the December 7 FNAF movie gathering.',
      },
    },
  },
  fnaf_chica: makeNpcIdentity('fnaf_chica', 'fnaf_chica'),
  fnaf_foxy: makeNpcIdentity('fnaf_foxy', 'fnaf_foxy'),
  fnaf_guard: makeNpcIdentity('fnaf_guard', 'fnaf_guard'),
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
  chapter_02: {
    chapterId: 'chapter_02',
    chapterTitle: 'Mall, Miniso & Icherisheher',
    outfits: {
      protagonist: 'mall_hoodie',
      girlfriend: 'mall_pink',
      boni: 'mall',
      validol: 'mall',
      nima: 'mall',
    },
  },
  chapter_03: {
    chapterId: 'chapter_03',
    chapterTitle: '7 Dec — Park Bulvar & FNAF Movie',
    outfits: {
      protagonist: 'fnaf_bonnie',
      girlfriend: 'fnaf_puppet',
      rafa: 'fnaf_freddy',
      boni: 'fnaf_freddy',
      validol: 'mall',
      nima: 'mall',
    },
  },
  chapter_04: {
    chapterId: 'chapter_04',
    chapterTitle: 'Winter Walks, Anti-Cafe & Morning Stairwell',
    outfits: {
      protagonist: 'winter_coat',
      girlfriend: 'winter_coat',
      boni: 'mall',
      validol: 'mall',
      nima: 'mall',
      rafa: 'fnaf_freddy',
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
        loader.spritesheet(outfit.textureKey, `${outfit.spriteSheetPath}?v=${ASSET_VERSION}`, {
          frameWidth: 24,
          frameHeight: 32,
        });
        if (outfit.portraitKey && outfit.portraitPath && !loadedPortraits.has(outfit.portraitKey)) {
          loadedPortraits.add(outfit.portraitKey);
          loader.image(outfit.portraitKey, `${outfit.portraitPath}?v=${ASSET_VERSION}`);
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
