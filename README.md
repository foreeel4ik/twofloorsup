# TWO FLOORS UP — Phase 01: The First Meeting

An original 8-bit pixel-art 2D story-driven adventure game built with **Phaser 4**, **TypeScript**, **Vite**, and **Howler.js**.

Live URL (GitHub Pages): **https://foreeel4ik.github.io/twofloorsup/**

---

## Phase 01 Overview

Phase 01 establishes the technical foundation, original pixel-art character & environment assets, and the complete scripted cinematic recreation of **The First Meeting**, seamlessly transitioning into the first playable room.

### Implemented Scenes & Flow

1. **`BootScene`** — Preloads the cohesive 16×16 tileset, Aseprite-compatible character sprite sheets, 48×48 character dialogue portraits, and initializes audio/save systems.
2. **`MainMenuScene`** — Live evening street backdrop with flickering streetlamps, keyboard/mouse/touch navigation, audio toggle, and Continue / Replay Intro options once completed.
3. **`FirstMeetingScene`** *(Non-Interactive Scripted Cinematic)*:
   - **Scene 01 — The Street:** Atmospheric evening establishing shot, walking along the street and turning **LEFT** at the corner.
   - **Scene 02 — Meeting UNAY:** Reveals the male protagonist walking with **UNAY** (cosplay outfit + curved horns) with a subtle floating `UNAY` pixel-art label as they approach the building entrance.
   - **Scene 03 — The Stairs:** Physical two-floor ascent (`FLOOR 1` → `FLOOR 2`) with stair footsteps and vertical camera tracking, turning **RIGHT** at the 2nd floor into the anti-cafe door.
   - **Scene 04 — The Anti-Cafe:** Detailed social hangout interior (reception desk, chalkboard, board games, tea tables, guests) following the exact route:
     `ENTER ANTI-CAFE → RIGHT → LEFT → LEFT → DOOR → GROUP ROOM`
   - **Scene 05 — The Group Room:** Lively group-chat gathering with 6 animated background members chatting in clusters.
   - **Scene 06 — The First Sight:** Gradual focus on the female protagonist (all-black outfit, black lipstick, dark brown layered wolf-cut bob), brief ambient hush, subtle camera push-in, gentle music shift, protagonist reaction, and editable placeholder thoughts (`"Wait..."` / `"...who is THAT?"`).
   - **Scene 07 — End of Introduction:** Atmosphere returns, fades into `TWO FLOORS UP / THE BEGINNING`, then transitions directly into gameplay.
4. **`FirstPlayableScene`** — Playable Group Room with collisions, proximity prompts, portrait dialogue with Her, UNAY, group members, and room objects, plus an in-game pause menu (`ESC` / `II`) with `REPLAY OPENING`.

---

## Tech Stack

- **Phaser 4** (`phaser@^4.3.0`) — 2D game engine, pixel-perfect rendering (`384 × 216`, 16×16 tiles, 24×32 sprites)
- **TypeScript** — Strict typed codebase
- **Vite** — Fast dev server & static bundle build (GitHub Pages & Vercel compatible)
- **Howler.js** — Retro 8-bit BGM crossfades and SFX management
- **Tiled-compatible map schema** — Multi-layer map definitions (`src/game/data/maps/`)
- **Aseprite-compatible sprite metadata** — Sprite sheets + frameTag JSON files (`public/assets/characters/`)
- **LocalStorage** — Local save persistence (`SaveSystem.ts`)

---

## Project Structure

```text
twofloorsup/
├── public/assets/
│   ├── characters/        # protagonist/, girlfriend/, unay/, npc/ (PNG + Aseprite JSON + 48x48 portraits)
│   ├── tilesets/          # twofloorsup_tileset.png (16x16 cohesive 8-bit tileset)
│   └── audio/             # Retro 8-bit BGM tracks & SFX (.wav)
├── src/
│   ├── game/
│   │   ├── config/        # Resolution, palette, font & scene key constants
│   │   ├── data/          # Editable narrative text (EN + RU template) & Tiled-compatible maps
│   │   ├── entities/      # Reusable CharacterEntity (4-dir animations, pathing, labels, reactions)
│   │   ├── cinematics/    # Reusable CinematicDirector (camera pans, zooms, fades, title cards)
│   │   ├── scenes/        # BootScene, MainMenuScene, FirstMeetingScene, FirstPlayableScene
│   │   └── systems/       # DialogueSystem, CharacterAppearanceSystem, SaveSystem, AudioSystem
│   ├── services/          # TiledMapBuilder
│   ├── ui/                # Mobile virtual joystick, orientation helper & pixel CSS
│   └── main.ts
├── tools/
│   └── generate-assets.mjs # Deterministic pixel-art sprite, tileset, portrait & chiptune generator
└── .github/workflows/deploy.yml
```

---

## Local Development

```bash
npm install
npm run generate-assets
npm run dev
```

### Typecheck & Production Build

```bash
npm run typecheck
npm run build
npm run preview
```

---

## Editing Dialogue & Translations

All UI strings and story dialogue live in **`src/game/data/narrative.ts`**.
English (`en`) is active by default, and a Russian (`ru`) template is already prepared so real conversations can be dropped in cleanly without touching scene logic.

## Adding New Chapter Outfits

Register new sprite sheets and chapter mappings in **`src/game/systems/CharacterAppearanceSystem.ts`** (`CHARACTER_REGISTRY` and `CHAPTER_APPEARANCES`). Existing scenes and `CharacterEntity` automatically load and animate the active chapter's outfits while preserving each character's visual identity.

---

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Move | `WASD` / Arrow Keys | Virtual Directional Joystick |
| Interact / Advance Dialogue | `E` / `Space` / `Enter` | `E` Button / Tap |
| Pause | `ESC` | `II` Button |
| Skip Intro *(after first completion)* | `ESC` | Tap Skip Hint |
