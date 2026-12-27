export type SupportedLocale = 'ru' | 'en';

export interface DialogueLine {
  id: string;
  speaker?: string;
  portraitKey?: string;
  text: string;
  style?: 'thought' | 'speech' | 'narration';
}

export interface TelegramMessage {
  sender: 'me' | 'ayla';
  time: string;
  text?: string;
  voiceDuration?: string;
  replyTo?: string;
  stickerKey?: string;
  reaction?: string;
  delayBeforeMs?: number;
}

export interface NarrativeBundle {
  ui: {
    gameTitle: string;
    phaseSubtitle: string;
    loadingText: string;
    menuNewStory: string;
    menuContinue: string;
    menuReplayIntro: string;
    menuPlayNov2: string;
    menuChapter02: string;
    menuChapter03: string;
    menuChapter04: string;
    menuSoundOn: string;
    menuSoundOff: string;
    menuFooterHint: string;
    skipHint: string;
    pausedTitle: string;
    resume: string;
    replayIntro: string;
    goHomeNow: string;
    backToMenu: string;
    interactPrompt: string;
    controlsHintDesktop: string;
    controlsHintMobile: string;
    chapterBanner: string;
    goHomePromptTitle: string;
    goHomeChoiceYes: string;
    goHomeChoiceStay: string;
  };
  prologueAug7: {
    dateBadge: string;
    roomCaption: string;
    thoughtsBeforePhone: DialogueLine[];
    chatHeaderName: string;
    chatHeaderStatus: string;
    messages: TelegramMessage[];
    thoughtsAfterPhone: DialogueLine[];
    timeSkipMain: string;
    timeSkipSub: string;
  };
  cinematic: {
    streetCaption: string;
    unayLabel: string;
    floor1Badge: string;
    floor2Badge: string;
    firstSightLines: DialogueLine[];
    titleCardMain: string;
    titleCardSub: string;
  };
  playable: {
    protagonistName: string;
    girlfriendName: string;
    unayName: string;
    zones: {
      hall1: string;
      corridor2: string;
      room3: string;
      corridor4: string;
      kitchen5: string;
      toilet6: string;
    };
    labels: {
      ayla: string;
      unay: string;
      talk: string;
      reception: string;
      games: string;
      tea: string;
      kitchenStove: string;
      kitchenFridge: string;
      corridorWindow: string;
      toiletLocked: string;
      doorway: string;
      goHomeDoor: string;
    };
    interactions: {
      girlfriend: DialogueLine[];
      girlfriendRepeat: DialogueLine[];
      afterAylaThought: DialogueLine[];
      unay: DialogueLine[];
      reception: DialogueLine[];
      boardGames: DialogueLine[];
      teaTable: DialogueLine[];
      kitchenStove: DialogueLine[];
      kitchenFridge: DialogueLine[];
      corridorWindow: DialogueLine[];
      toiletLocked: DialogueLine[];
      doorway: DialogueLine[];
      chatMemberA: DialogueLine[];
      chatMemberB: DialogueLine[];
      chatMemberC: DialogueLine[];
    };
  };
  epilogueNov2: {
    dateBadge: string;
    roomCaption: string;
    thoughtsInBed: DialogueLine[];
    chatHeaderName: string;
    chatHeaderStatus: string;
    messages: TelegramMessage[];
    closingThought: DialogueLine[];
    dailyTalkCaption: string;
    endCardMain: string;
    endCardSub: string;
    btnNextChapter02: string;
    btnBackToRoom: string;
    btnReplayAll: string;
    btnMainMenu: string;
  };
}

/**
 * Editable narrative text store — Russian primary (`ru`), English fallback (`en`).
 */
export const NARRATIVE: Record<SupportedLocale, NarrativeBundle> = {
  ru: {
    ui: {
      gameTitle: 'TWO FLOORS UP',
      phaseSubtitle: 'ГЛАВЫ 01–04',
      loadingText: 'ЗАГРУЗКА...',
      menuNewStory: 'ГЛАВА 01 — ПЕРВАЯ ВСТРЕЧА',
      menuContinue: 'ПРОДОЛЖИТЬ ГЛАВУ 01',
      menuReplayIntro: 'ГЛАВА 01 — СНАЧАЛА (7 АВГ)',
      menuPlayNov2: '2 НОЯБРЯ — ДОМА',
      menuChapter02: 'ГЛАВА 02 — МОЛЛ И МЕТРО',
      menuChapter03: 'ГЛАВА 03 — 7 ДЕКАБРЯ (FNAF)',
      menuChapter04: 'ГЛАВА 04 — ЗИМА И ПОДЪЕЗД',
      menuSoundOn: 'ЗВУК: ВКЛ',
      menuSoundOff: 'ЗВУК: ВЫКЛ',
      menuFooterHint: '↑/↓ ВЫБОР  •  ENTER / ТАП — СТАРТ',
      skipHint: '[ESC / ТАП] ПРОПУСТИТЬ',
      pausedTitle: 'ПАУЗА',
      resume: 'ПРОДОЛЖИТЬ',
      replayIntro: 'ПОВТОРИТЬ С НАЧАЛА',
      goHomeNow: 'ДОМОЙ (2 НОЯБРЯ)',
      backToMenu: 'ГЛАВНОЕ МЕНЮ',
      interactPrompt: '[E] ПОГОВОРИТЬ',
      controlsHintDesktop: 'WASD / СТРЕЛКИ: ХОДЬБА  •  E / ПРОБЕЛ: ДЕЙСТВИЕ  •  ESC: ПАУЗА',
      controlsHintMobile: 'ДЖОЙСТИК: ХОДЬБА  •  E: ДЕЙСТВИЕ  •  II: ПАУЗА',
      chapterBanner: 'ГЛАВА 01 — ОСНОВНАЯ КОМНАТА',
      goHomePromptTitle: 'ВЕЧЕР ПРОШЁЛ ОТЛИЧНО. ПОЕХАТЬ ДОМОЙ?',
      goHomeChoiceYes: 'ДОМОЙ — 2 НОЯБРЯ',
      goHomeChoiceStay: 'ЕЩЁ ОСМОТРЕТЬСЯ',
    },
    prologueAug7: {
      dateBadge: '7 АВГУСТА 2025',
      roomCaption: '7 АВГУСТА 2025 — ДОМА',
      thoughtsBeforePhone: [
        {
          id: 'aug7_t1',
          speaker: 'МЫСЛИ',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'Обычный августовский вечер. Сижу дома, листаю телеграм от скуки…',
          style: 'thought',
        },
        {
          id: 'aug7_t2',
          speaker: 'МЫСЛИ',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'Натыкаюсь на один арт-чат. Вроде прикольная движуха, живые ребята.',
          style: 'thought',
        },
        {
          id: 'aug7_t3',
          speaker: 'МЫСЛИ',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'Хм… написать админу? Да ладно, чего терять — просто спрошу, можно ли в арт.',
          style: 'thought',
        },
      ],
      chatHeaderName: 'Айла',
      chatHeaderStatus: 'была недавно',
      messages: [
        { sender: 'me', time: '21:54', text: 'Привеет', delayBeforeMs: 550 },
        { sender: 'me', time: '21:54', text: 'можно в арт?', delayBeforeMs: 900 },
        { sender: 'ayla', time: '23:07', text: 'Йо', delayBeforeMs: 1450 },
        { sender: 'ayla', time: '23:07', text: 'Привет', delayBeforeMs: 700 },
        { sender: 'ayla', time: '23:07', text: 'Любишь рисовать?', delayBeforeMs: 850 },
        { sender: 'ayla', time: '23:07', text: 'Можешь рассказать о себе?', delayBeforeMs: 900 },
        { sender: 'ayla', time: '23:07', stickerKey: 'yapi_sticker', delayBeforeMs: 850 },
      ],
      thoughtsAfterPhone: [
        {
          id: 'aug7_t4',
          speaker: 'МЫСЛИ',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'Ого, даже с котиком «япи.» ответила… Неожиданно тепло.',
          style: 'thought',
        },
        {
          id: 'aug7_t5',
          speaker: 'МЫСЛИ',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'Так я и попал к ней в чат. Тогда я ещё понятия не имел, во что выльется это одно сообщение.',
          style: 'thought',
        },
      ],
      timeSkipMain: 'ПРОШЛО НЕСКОЛЬКО МЕСЯЦЕВ…',
      timeSkipSub: 'СХОДКА ЧАТА',
    },
    cinematic: {
      streetCaption: 'ОБЫЧНЫЙ ВЕЧЕР — ПО ДОРОГЕ НА СХОДКУ',
      unayLabel: 'UNAY',
      floor1Badge: '1 ЭТАЖ',
      floor2Badge: '2 ЭТАЖ',
      firstSightLines: [
        {
          id: 'first_sight_1',
          speaker: 'МЫСЛИ',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'Подожди…',
          style: 'thought',
        },
        {
          id: 'first_sight_2',
          speaker: 'МЫСЛИ',
          portraitKey: 'portrait_protagonist_ch01',
          text: '…а это КТО?',
          style: 'thought',
        },
      ],
      titleCardMain: 'TWO FLOORS UP',
      titleCardSub: 'НАЧАЛО',
    },
    playable: {
      protagonistName: 'ТЫ',
      girlfriendName: 'АЙЛА',
      unayName: 'UNAY',
      zones: {
        hall1: 'ГЛАВА 01 — ГЛАВНЫЙ ХОЛЛ',
        corridor2: 'ГЛАВА 01 — КОРИДОР',
        room3: 'ГЛАВА 01 — ОСНОВНАЯ КОМНАТА',
        corridor4: 'ГЛАВА 01 — КОРИДОР К КУХНЕ',
        kitchen5: 'ГЛАВА 01 — КУХНЯ',
        toilet6: 'ГЛАВА 01 — ТУАЛЕТ',
      },
      labels: {
        ayla: '[E] АЙЛА',
        unay: '[E] UNAY',
        talk: '[E] ПОГОВОРИТЬ',
        reception: '[E] РЕСЕПШН',
        games: '[E] НАСТОЛКИ',
        tea: '[E] ЧАЙ И ПЕЧЕНЬЕ',
        kitchenStove: '[E] ЧАЙНИК',
        kitchenFridge: '[E] ХОЛОДИЛЬНИК',
        corridorWindow: '[E] ОКНО',
        toiletLocked: '[E] ТУАЛЕТ',
        doorway: '[E] ВЫХОД',
        goHomeDoor: '[E] ДОМОЙ (2 НОЯБРЯ)',
      },
      interactions: {
        girlfriend: [
          {
            id: 'ayla_1',
            speaker: 'АЙЛА',
            portraitKey: 'portrait_girlfriend_ch01',
            text: 'Привет! Ты же из нашего чата, да?',
            style: 'speech',
          },
          {
            id: 'ayla_2',
            speaker: 'ТЫ',
            portraitKey: 'portrait_protagonist_ch01',
            text: 'Привет! Да, я с Unay пришёл. Еле нашли нужный поворот на втором этаже.',
            style: 'speech',
          },
          {
            id: 'ayla_3',
            speaker: 'АЙЛА',
            portraitKey: 'portrait_girlfriend_ch01',
            text: 'Ахах, тут все в первый раз путаются. Как вообще дела, как добрались?',
            style: 'speech',
          },
          {
            id: 'ayla_4',
            speaker: 'ТЫ',
            portraitKey: 'portrait_protagonist_ch01',
            text: 'Всё супер! Тут очень уютно, и ребята вообще классные.',
            style: 'speech',
          },
          {
            id: 'ayla_5',
            speaker: 'АЙЛА',
            portraitKey: 'portrait_girlfriend_ch01',
            text: 'Рада, что пришли! Проходи, чувствуй себя как дома.',
            style: 'speech',
          },
        ],
        girlfriendRepeat: [
          {
            id: 'ayla_rep_1',
            speaker: 'АЙЛА',
            portraitKey: 'portrait_girlfriend_ch01',
            text: 'Классно посидели сегодня. На кухне ещё есть чай и печенье, если хочешь!',
            style: 'speech',
          },
        ],
        afterAylaThought: [
          {
            id: 'after_ayla_1',
            speaker: 'МЫСЛИ',
            portraitKey: 'portrait_protagonist_ch01',
            text: 'Поздоровались, пообщались со всеми, посмеялись… Вечер пролетел на одном дыхании.',
            style: 'thought',
          },
        ],
        unay: [
          {
            id: 'unay_1',
            speaker: 'UNAY',
            portraitKey: 'portrait_unay_ch01',
            text: 'Говорила же, что стоило подняться на два этажа!',
            style: 'speech',
          },
          {
            id: 'unay_2',
            speaker: 'UNAY',
            portraitKey: 'portrait_unay_ch01',
            text: 'Иди поздоровайся с Айлой и ребятами, а потом можешь и кухню глянуть.',
            style: 'speech',
          },
        ],
        reception: [
          {
            id: 'rec_1',
            speaker: 'АДМИНИСТРАТОР',
            text: 'Добро пожаловать в антикафе! Чай, кофе и печенье на кухне в конце коридора — угощайтесь.',
            style: 'speech',
          },
        ],
        boardGames: [
          {
            id: 'games_1',
            text: 'Стопка настольных игр: Уно, карты для Мафии и коробка без крышки.',
            style: 'narration',
          },
        ],
        teaTable: [
          {
            id: 'tea_1',
            text: 'Бумажные стаканчики, горячий чай с лимоном и тарелка печенья из антикафе.',
            style: 'narration',
          },
        ],
        kitchenStove: [
          {
            id: 'kit_stove_1',
            text: 'На плите греется чайник, рядом кружки и разные пакетики чая. Пахнет уютом.',
            style: 'narration',
          },
        ],
        kitchenFridge: [
          {
            id: 'kit_fridge_1',
            text: 'Холодильник обклеен цветными магнитами. Внутри молоко к кофе и пара холодных напитков.',
            style: 'narration',
          },
        ],
        corridorWindow: [
          {
            id: 'corr_win_1',
            text: 'Из длинных окон коридора видны огни вечерней улицы внизу — мы ровно на два этажа выше.',
            style: 'narration',
          },
        ],
        toiletLocked: [
          {
            id: 'toilet_1',
            text: 'Дверь в туалет пока закрыта. Загляну сюда позже.',
            style: 'narration',
          },
        ],
        doorway: [
          {
            id: 'door_1',
            text: 'Выход на лестницу второго этажа. Сначала поздороваюсь с Айлой в основной комнате!',
            style: 'narration',
          },
        ],
        chatMemberA: [
          {
            id: 'npc_a_1',
            speaker: 'УЧАСТНИК ЧАТА',
            text: 'О, вы реально дошли! Половина чата уже час пишет «буду через 5 минут».',
            style: 'speech',
          },
        ],
        chatMemberB: [
          {
            id: 'npc_b_1',
            speaker: 'УЧАСТНИК ЧАТА',
            text: 'Спорим, во что играть — в Мафию или в Алиас. Присаживайся к нам!',
            style: 'speech',
          },
        ],
        chatMemberC: [
          {
            id: 'npc_c_1',
            speaker: 'УЧАСТНИК ЧАТА',
            text: 'Рожки у твоей подруги просто огонь. Лучший заход вечера!',
            style: 'speech',
          },
        ],
      },
    },
    epilogueNov2: {
      dateBadge: '2 НОЯБРЯ 2025',
      roomCaption: '2 НОЯБРЯ 2025 — ДОМА',
      thoughtsInBed: [
        {
          id: 'nov2_t1',
          speaker: 'МЫСЛИ',
          portraitKey: 'portrait_protagonist_ch01',
          text: '2 ноября. Лежу у себя в кровати и всё ещё ловлю тёплое послевкусие от сходки.',
          style: 'thought',
        },
        {
          id: 'nov2_t2',
          speaker: 'МЫСЛИ',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'Все ребята оказались реально крутыми… и Айла, конечно, вообще невероятная.',
          style: 'thought',
        },
        {
          id: 'nov2_t3',
          speaker: 'МЫСЛИ',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'Напишу-ка ей в телеграм — скажу, что всё прошло шикарно и мне очень понравилось.',
          style: 'thought',
        },
      ],
      chatHeaderName: 'Айла',
      chatHeaderStatus: 'в сети',
      messages: [
        {
          sender: 'me',
          time: '13:12',
          text: 'приятно было познакомиться со всеми вами . Надеюсь ещё буду видеться с вами на след сходках',
          reaction: '🎉',
          delayBeforeMs: 650,
        },
        {
          sender: 'me',
          time: '13:12',
          text: 'все было шикарно , спасибо за такой флуд',
          delayBeforeMs: 1100,
        },
        {
          sender: 'ayla',
          time: '13:16',
          voiceDuration: '0:04',
          reaction: '💘',
          delayBeforeMs: 1550,
        },
        {
          sender: 'me',
          time: '13:17',
          replyTo: 'Энд ./  Голосовое сообщение',
          text: 'хыыххы благодарю',
          delayBeforeMs: 1200,
        },
        {
          sender: 'me',
          time: '13:17',
          text: 'вы все очень красивые йоу , лучшая сходка в моей жизни',
          reaction: '🎉',
          delayBeforeMs: 1150,
        },
      ],
      closingThought: [
        {
          id: 'nov2_t4',
          speaker: 'МЫСЛИ',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'Я улыбаюсь, глядя в экран. С этого дня мы начали общаться каждый день.',
          style: 'thought',
        },
      ],
      dailyTalkCaption: 'С ЭТОГО ДНЯ МЫ НАЧАЛИ ОБЩАТЬСЯ КАЖДЫЙ ДЕНЬ.',
      endCardMain: 'TWO FLOORS UP',
      endCardSub: 'КОНЕЦ ГЛАВЫ 01',
      btnNextChapter02: 'ГЛАВА 02 — МОЛЛ И МЕТРО',
      btnBackToRoom: 'В КОМНАТУ ЧАТА',
      btnReplayAll: 'ПРОЙТИ СНАЧАЛА',
      btnMainMenu: 'ГЛАВНОЕ МЕНЮ',
    },
  },
  en: {
    // Fallback copy pointing to Russian primary content unless localized later
    ui: {
      gameTitle: 'TWO FLOORS UP',
      phaseSubtitle: 'CHAPTERS 01–04',
      loadingText: 'LOADING...',
      menuNewStory: 'CHAPTER 01 — FIRST MEETING',
      menuContinue: 'CONTINUE CHAPTER 01',
      menuReplayIntro: 'REPLAY FROM AUG 7',
      menuPlayNov2: 'NOV 2 — AT HOME',
      menuChapter02: 'CHAPTER 02 — MALL & METRO',
      menuChapter03: 'CHAPTER 03 — DEC 7 (FNAF)',
      menuChapter04: 'CHAPTER 04 — WINTER & STAIRWELL',
      menuSoundOn: 'AUDIO: ON',
      menuSoundOff: 'AUDIO: OFF',
      menuFooterHint: '↑/↓ SELECT   ENTER / TAP START',
      skipHint: '[ESC / TAP] SKIP',
      pausedTitle: 'PAUSED',
      resume: 'RESUME',
      replayIntro: 'REPLAY OPENING',
      goHomeNow: 'GO HOME (NOV 2)',
      backToMenu: 'MAIN MENU',
      interactPrompt: '[E] TALK',
      controlsHintDesktop: 'WASD / ARROWS: MOVE   E / SPACE: INTERACT   ESC: PAUSE',
      controlsHintMobile: 'JOYSTICK: MOVE   E: INTERACT   II: PAUSE',
      chapterBanner: 'CHAPTER 01 — THE GROUP ROOM',
      goHomePromptTitle: 'GREAT EVENING. HEAD HOME NOW?',
      goHomeChoiceYes: 'GO HOME — NOV 2',
      goHomeChoiceStay: 'KEEP EXPLORING',
    },
    prologueAug7: {
      dateBadge: 'AUGUST 7, 2025',
      roomCaption: 'AUGUST 7, 2025 — AT HOME',
      thoughtsBeforePhone: [
        {
          id: 'aug7_t1',
          speaker: 'THOUGHTS',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'An ordinary August evening at home. Scrolling Telegram...',
          style: 'thought',
        },
      ],
      chatHeaderName: 'Ayla',
      chatHeaderStatus: 'last seen recently',
      messages: [
        { sender: 'me', time: '21:54', text: 'Привеет', delayBeforeMs: 550 },
        { sender: 'me', time: '21:54', text: 'можно в арт?', delayBeforeMs: 900 },
        { sender: 'ayla', time: '23:07', text: 'Йо', delayBeforeMs: 1300 },
        { sender: 'ayla', time: '23:07', text: 'Привет', delayBeforeMs: 700 },
        { sender: 'ayla', time: '23:07', text: 'Любишь рисовать?', delayBeforeMs: 850 },
        { sender: 'ayla', time: '23:07', text: 'Можешь рассказать о себе?', delayBeforeMs: 900 },
        { sender: 'ayla', time: '23:07', stickerKey: 'yapi_sticker', delayBeforeMs: 850 },
      ],
      thoughtsAfterPhone: [
        {
          id: 'aug7_t4',
          speaker: 'THOUGHTS',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'That is how I joined her chat.',
          style: 'thought',
        },
      ],
      timeSkipMain: 'A FEW MONTHS LATER...',
      timeSkipSub: 'THE GROUP MEETUP',
    },
    cinematic: {
      streetCaption: 'AN ORDINARY EVENING',
      unayLabel: 'UNAY',
      floor1Badge: 'FLOOR 1',
      floor2Badge: 'FLOOR 2',
      firstSightLines: [
        {
          id: 'first_sight_1',
          speaker: 'THOUGHTS',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'Wait...',
          style: 'thought',
        },
        {
          id: 'first_sight_2',
          speaker: 'THOUGHTS',
          portraitKey: 'portrait_protagonist_ch01',
          text: '...who is THAT?',
          style: 'thought',
        },
      ],
      titleCardMain: 'TWO FLOORS UP',
      titleCardSub: 'THE BEGINNING',
    },
    playable: {
      protagonistName: 'YOU',
      girlfriendName: 'AYLA',
      unayName: 'UNAY',
      zones: {
        hall1: 'CHAPTER 01 — MAIN HALL',
        corridor2: 'CHAPTER 01 — CORRIDOR',
        room3: 'CHAPTER 01 — MAIN ROOM',
        corridor4: 'CHAPTER 01 — KITCHEN HALL',
        kitchen5: 'CHAPTER 01 — KITCHEN',
        toilet6: 'CHAPTER 01 — RESTROOM',
      },
      labels: {
        ayla: '[E] AYLA',
        unay: '[E] UNAY',
        talk: '[E] TALK',
        reception: '[E] RECEPTION',
        games: '[E] GAMES',
        tea: '[E] TEA',
        kitchenStove: '[E] KETTLE',
        kitchenFridge: '[E] FRIDGE',
        corridorWindow: '[E] WINDOW',
        toiletLocked: '[E] RESTROOM',
        doorway: '[E] EXIT',
        goHomeDoor: '[E] GO HOME (NOV 2)',
      },
      interactions: {
        girlfriend: [
          {
            id: 'ayla_1',
            speaker: 'AYLA',
            portraitKey: 'portrait_girlfriend_ch01',
            text: 'Hey! You are from the group chat, right?',
            style: 'speech',
          },
        ],
        girlfriendRepeat: [
          {
            id: 'ayla_rep_1',
            speaker: 'AYLA',
            portraitKey: 'portrait_girlfriend_ch01',
            text: 'Glad you came today!',
            style: 'speech',
          },
        ],
        afterAylaThought: [
          {
            id: 'after_ayla_1',
            speaker: 'THOUGHTS',
            portraitKey: 'portrait_protagonist_ch01',
            text: 'The evening flew by so fast.',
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
        ],
        reception: [{ id: 'rec_1', speaker: 'RECEPTION', text: 'Welcome! Tea and snacks are in the kitchen.', style: 'speech' }],
        boardGames: [{ id: 'games_1', text: 'A stack of board games.', style: 'narration' }],
        teaTable: [{ id: 'tea_1', text: 'Warm tea and cookies.', style: 'narration' }],
        kitchenStove: [{ id: 'kit_stove_1', text: 'A warm kettle on the stove.', style: 'narration' }],
        kitchenFridge: [{ id: 'kit_fridge_1', text: 'A fridge covered with magnets.', style: 'narration' }],
        corridorWindow: [{ id: 'corr_win_1', text: 'Evening street lights two floors below.', style: 'narration' }],
        toiletLocked: [{ id: 'toilet_1', text: 'The restroom door is locked for now.', style: 'narration' }],
        doorway: [{ id: 'door_1', text: 'Say hi to Ayla first.', style: 'narration' }],
        chatMemberA: [{ id: 'npc_a_1', speaker: 'MEMBER', text: 'Glad you made it!', style: 'speech' }],
        chatMemberB: [{ id: 'npc_b_1', speaker: 'MEMBER', text: 'Mafia or Alias?', style: 'speech' }],
        chatMemberC: [{ id: 'npc_c_1', speaker: 'MEMBER', text: 'Cool horns on your friend!', style: 'speech' }],
      },
    },
    epilogueNov2: {
      dateBadge: 'NOVEMBER 2, 2025',
      roomCaption: 'NOVEMBER 2, 2025 — AT HOME',
      thoughtsInBed: [
        {
          id: 'nov2_t1',
          speaker: 'THOUGHTS',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'Lying in bed thinking about the meetup. I should text Ayla.',
          style: 'thought',
        },
      ],
      chatHeaderName: 'Ayla',
      chatHeaderStatus: 'online',
      messages: [
        {
          sender: 'me',
          time: '13:12',
          text: 'приятно было познакомиться со всеми вами . Надеюсь ещё буду видеться с вами на след сходках',
          reaction: '🎉',
          delayBeforeMs: 650,
        },
        {
          sender: 'me',
          time: '13:12',
          text: 'все было шикарно , спасибо за такой флуд',
          delayBeforeMs: 1100,
        },
        {
          sender: 'ayla',
          time: '13:16',
          voiceDuration: '0:04',
          reaction: '💘',
          delayBeforeMs: 1550,
        },
        {
          sender: 'me',
          time: '13:17',
          replyTo: 'Энд ./  Voice Message',
          text: 'хыыххы благодарю',
          delayBeforeMs: 1200,
        },
        {
          sender: 'me',
          time: '13:17',
          text: 'вы все очень красивые йоу , лучшая сходка в моей жизни',
          reaction: '🎉',
          delayBeforeMs: 1150,
        },
      ],
      closingThought: [
        {
          id: 'nov2_t4',
          speaker: 'THOUGHTS',
          portraitKey: 'portrait_protagonist_ch01',
          text: 'From that day on, we started talking every day.',
          style: 'thought',
        },
      ],
      dailyTalkCaption: 'FROM THAT DAY ON, WE TALKED EVERY DAY.',
      endCardMain: 'TWO FLOORS UP',
      endCardSub: 'END OF CHAPTER 01',
      btnNextChapter02: 'CHAPTER 02 — MALL & METRO',
      btnBackToRoom: 'BACK TO GROUP ROOM',
      btnReplayAll: 'REPLAY ALL',
      btnMainMenu: 'MAIN MENU',
    },
  },
};

let activeLocale: SupportedLocale = 'ru';

export function getLocale(): SupportedLocale {
  return activeLocale;
}

export function setLocale(locale: SupportedLocale): void {
  activeLocale = locale;
}

export function getNarrative(): NarrativeBundle {
  return NARRATIVE[activeLocale];
}
