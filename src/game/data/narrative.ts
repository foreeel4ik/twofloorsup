export type SupportedLocale = 'en' | 'ru';

export interface DialogueLine {
  id: string;
  speaker?: string;
  portraitKey?: string;
  text: string;
  style?: 'thought' | 'speech' | 'narration';
}

export interface NarrativeBundle {
  ui: {
    gameTitle: string;
    phaseSubtitle: string;
    pressStart: string;
    menuNewStory: string;
    menuContinue: string;
    menuReplayIntro: string;
    menuSoundOn: string;
    menuSoundOff: string;
    skipHint: string;
    pausedTitle: string;
    resume: string;
    replayIntro: string;
    backToMenu: string;
    interactPrompt: string;
    controlsHintDesktop: string;
    controlsHintMobile: string;
    chapterBanner: string;
  };
  cinematic: {
    streetCaption: string;
    unayLabel: string;
    floor1Badge: string;
    floor2Badge: string;
    anticafeCaption: string;
    firstSightLines: DialogueLine[];
    titleCardMain: string;
    titleCardSub: string;
  };
  playable: {
    objectiveBanner: string;
    protagonistName: string;
    girlfriendName: string;
    unayName: string;
    interactions: {
      girlfriend: DialogueLine[];
      unay: DialogueLine[];
      boardGames: DialogueLine[];
      teaTable: DialogueLine[];
      doorway: DialogueLine[];
      chatMemberA: DialogueLine[];
      chatMemberB: DialogueLine[];
      chatMemberC: DialogueLine[];
    };
  };
}

/**
 * Editable narrative text store.
 * All placeholder English lines can later be replaced with real conversations
 * in Russian (or another language) by editing this file or switching locale.
 */
export const NARRATIVE: Record<SupportedLocale, NarrativeBundle> = {
  en: {
    ui: {
      gameTitle: 'TWO FLOORS UP',
      phaseSubtitle: 'PHASE 01 — THE FIRST MEETING',
      pressStart: 'CLICK OR PRESS ENTER',
      menuNewStory: 'BEGIN STORY',
      menuContinue: 'CONTINUE',
      menuReplayIntro: 'REPLAY INTRO',
      menuSoundOn: 'AUDIO: ON',
      menuSoundOff: 'AUDIO: OFF',
      skipHint: '[ESC / TAP] SKIP INTRO',
      pausedTitle: 'PAUSED',
      resume: 'RESUME',
      replayIntro: 'REPLAY OPENING',
      backToMenu: 'MAIN MENU',
      interactPrompt: '[E] TALK / INSPECT',
      controlsHintDesktop: 'WASD / ARROWS: MOVE   E / SPACE: INTERACT   ESC: PAUSE',
      controlsHintMobile: 'JOYSTICK: MOVE   E: INTERACT   II: PAUSE',
      chapterBanner: 'CHAPTER 01 — THE GROUP ROOM',
    },
    cinematic: {
      streetCaption: 'AN ORDINARY EVENING',
      unayLabel: 'UNAY',
      floor1Badge: 'FLOOR 1',
      floor2Badge: 'FLOOR 2',
      anticafeCaption: 'TWO FLOORS UP',
      firstSightLines: [
        {
          id: 'first_sight_1',
          speaker: '???',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'Wait...',
          style: 'thought',
        },
        {
          id: 'first_sight_2',
          speaker: '???',
          portraitKey: 'portrait_protagonist_ch01',
          text: '...who is THAT?',
          style: 'thought',
        },
      ],
      titleCardMain: 'TWO FLOORS UP',
      titleCardSub: 'THE BEGINNING',
    },
    playable: {
      objectiveBanner: 'THE GROUP ROOM — EXPLORE & TALK',
      protagonistName: 'YOU',
      girlfriendName: 'HER',
      unayName: 'UNAY',
      interactions: {
        girlfriend: [
          {
            id: 'gf_1',
            speaker: 'HER',
            portraitKey: 'portrait_girlfriend_ch01',
            text: 'Hey. You are from the group chat, right?',
            style: 'speech',
          },
          {
            id: 'gf_2',
            speaker: 'YOU',
            portraitKey: 'portrait_protagonist_ch01',
            text: 'Yeah—I came with Unay. Almost missed the turn upstairs.',
            style: 'speech',
          },
          {
            id: 'gf_3',
            speaker: 'HER',
            portraitKey: 'portrait_girlfriend_ch01',
            text: 'Everyone gets lost in this hallway the first time.',
            style: 'speech',
          },
          {
            id: 'gf_4',
            speaker: 'YOU',
            portraitKey: 'portrait_protagonist_ch01',
            text: '(Placeholder dialogue — ready for your real first conversation.)',
            style: 'thought',
          },
        ],
        unay: [
          {
            id: 'unay_1',
            speaker: 'UNAY',
            portraitKey: 'portrait_unay_ch01',
            text: 'Told you it was worth climbing two floors up.',
            style: 'speech',
          },
          {
            id: 'unay_2',
            speaker: 'UNAY',
            portraitKey: 'portrait_unay_ch01',
            text: 'Go say hi to everyone—do not just stand by the doorway!',
            style: 'speech',
          },
        ],
        boardGames: [
          {
            id: 'games_1',
            text: 'A tall stack of worn board games: Uno, Mafia cards, and a box missing its lid.',
            style: 'narration',
          },
        ],
        teaTable: [
          {
            id: 'tea_1',
            text: 'Paper cups, lemon tea, and half a plate of chocolate cookies from the anti-cafe counter.',
            style: 'narration',
          },
        ],
        doorway: [
          {
            id: 'door_1',
            text: 'The hallway back out into the anti-cafe. Right, then left, then left again... maybe stay a little longer.',
            style: 'narration',
          },
        ],
        chatMemberA: [
          {
            id: 'npc_a_1',
            speaker: 'GROUP MEMBER',
            text: 'Wait, you actually made it? Half the chat said they were "five minutes away" an hour ago.',
            style: 'speech',
          },
        ],
        chatMemberB: [
          {
            id: 'npc_b_1',
            speaker: 'GROUP MEMBER',
            text: 'We are deciding between Mafia and Alias. Take a seat wherever there is space!',
            style: 'speech',
          },
        ],
        chatMemberC: [
          {
            id: 'npc_c_1',
            speaker: 'GROUP MEMBER',
            text: 'Love the horns on your friend. Best entrance all evening.',
            style: 'speech',
          },
        ],
      },
    },
  },
  ru: {
    // Editable Russian localization template (falls back to English unless selected)
    ui: {
      gameTitle: 'TWO FLOORS UP',
      phaseSubtitle: 'ФАЗА 01 — ПЕРВАЯ ВСТРЕЧА',
      pressStart: 'НАЖМИТЕ ENTER ИЛИ КЛИКНИТЕ',
      menuNewStory: 'НАЧАТЬ ИСТОРИЮ',
      menuContinue: 'ПРОДОЛЖИТЬ',
      menuReplayIntro: 'ПОВТОРИТЬ ИНТРО',
      menuSoundOn: 'ЗВУК: ВКЛ',
      menuSoundOff: 'ЗВУК: ВЫКЛ',
      skipHint: '[ESC / ТАП] ПРОПУСТИТЬ',
      pausedTitle: 'ПАУЗА',
      resume: 'ПРОДОЛЖИТЬ',
      replayIntro: 'ПОВТОРИТЬ ВСТУПЛЕНИЕ',
      backToMenu: 'ГЛАВНОЕ МЕНЮ',
      interactPrompt: '[E] ПОГОВОРИТЬ',
      controlsHintDesktop: 'WASD / СТРЕЛКИ: ХОДЬБА   E / ПРОБЕЛ: ДЕЙСТВИЕ   ESC: ПАУЗА',
      controlsHintMobile: 'ДЖОЙСТИК: ХОДЬБА   E: ДЕЙСТВИЕ   II: ПАУЗА',
      chapterBanner: 'ГЛАВА 01 — КОМНАТА ЧАТА',
    },
    cinematic: {
      streetCaption: 'ОБЫЧНЫЙ ВЕЧЕР',
      unayLabel: 'UNAY',
      floor1Badge: '1 ЭТАЖ',
      floor2Badge: '2 ЭТАЖ',
      anticafeCaption: 'ДВА ЭТАЖА ВВЕРХ',
      firstSightLines: [
        {
          id: 'first_sight_1',
          speaker: '???',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'Подожди...',
          style: 'thought',
        },
        {
          id: 'first_sight_2',
          speaker: '???',
          portraitKey: 'portrait_protagonist_ch01',
          text: '...а это КТО?',
          style: 'thought',
        },
      ],
      titleCardMain: 'TWO FLOORS UP',
      titleCardSub: 'НАЧАЛО',
    },
    playable: {
      objectiveBanner: 'КОМНАТА ЧАТА — ОСМОТРИСЬ И ПОГОВОРИ',
      protagonistName: 'ТЫ',
      girlfriendName: 'ОНА',
      unayName: 'UNAY',
      interactions: {
        girlfriend: [
          {
            id: 'gf_1',
            speaker: 'ОНА',
            portraitKey: 'portrait_girlfriend_ch01',
            text: 'Привет. Ты же из общего чата?',
            style: 'speech',
          },
          {
            id: 'gf_2',
            speaker: 'ТЫ',
            portraitKey: 'portrait_protagonist_ch01',
            text: 'Да, я пришёл с Unay. Еле нашли нужный поворот.',
            style: 'speech',
          },
        ],
        unay: [
          {
            id: 'unay_1',
            speaker: 'UNAY',
            portraitKey: 'portrait_unay_ch01',
            text: 'Говорила же, что стоило подняться на два этажа.',
            style: 'speech',
          },
        ],
        boardGames: [
          {
            id: 'games_1',
            text: 'Стопка настолок: Уно, карты для Мафии и коробка без крышки.',
            style: 'narration',
          },
        ],
        teaTable: [
          {
            id: 'tea_1',
            text: 'Бумажные стаканчики, чай с лимоном и печенье из антикафе.',
            style: 'narration',
          },
        ],
        doorway: [
          {
            id: 'door_1',
            text: 'Коридор обратно в антикафе. Может, пока остаться ещё немного.',
            style: 'narration',
          },
        ],
        chatMemberA: [
          {
            id: 'npc_a_1',
            speaker: 'УЧАСТНИК ЧАТА',
            text: 'О, вы реально дошли! Половина чата уже час «выходит из дома».',
            style: 'speech',
          },
        ],
        chatMemberB: [
          {
            id: 'npc_b_1',
            speaker: 'УЧАСТНИК ЧАТА',
            text: 'Мы выбираем между Мафией и Алиасом. Присаживайся!',
            style: 'speech',
          },
        ],
        chatMemberC: [
          {
            id: 'npc_c_1',
            speaker: 'УЧАСТНИК ЧАТА',
            text: 'Крутые рожки у твоей подруги!',
            style: 'speech',
          },
        ],
      },
    },
  },
};

let activeLocale: SupportedLocale = 'en';

export function getLocale(): SupportedLocale {
  return activeLocale;
}

export function setLocale(locale: SupportedLocale): void {
  activeLocale = locale;
}

export function getNarrative(): NarrativeBundle {
  return NARRATIVE[activeLocale];
}
