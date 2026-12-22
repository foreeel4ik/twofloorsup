import type { DialogueLine } from './narrative';

export interface Chapter02Narrative {
  titleMain: string;
  titleSub: string;
  atriumBanner: string;
  escalatorThoughts: DialogueLine[];
  atriumGreeting: DialogueLine[];
  swipeToFoodCourtMain: string;
  swipeToFoodCourtSub: string;
  foodCourtBanner: string;
  foodCourtTableChat: DialogueLine[];
  buzzerAlertLines: DialogueLine[];
  aylaFollowsMe: DialogueLine[];
  counterBanter: DialogueLine[];
  swipeToMinisoMain: string;
  swipeToMinisoSub: string;
  minisoHudZone: string;
  minisoIntroLines: DialogueLine[];
  minisoLabels: {
    pandaShelf: string;
    ayla: string;
    boni: string;
    validol: string;
    pillows: string;
    register: string;
    exitStore: string;
  };
  minisoInteractions: {
    boniBefore: DialogueLine[];
    boniAfter: DialogueLine[];
    validolBefore: DialogueLine[];
    validolAfter: DialogueLine[];
    aylaBefore: DialogueLine[];
    aylaAfter: DialogueLine[];
    pillows: DialogueLine[];
    register: DialogueLine[];
    exitNotReady: DialogueLine[];
  };
  pandaGameIntro: DialogueLine[];
  pandaGameUi: {
    title: string;
    subtitle: string;
    controlsHint: string;
    goalLabel: string;
    startBtn: string;
    retryBtn: string;
    winTitle: string;
    winDesc: string;
    loseTitle: string;
    loseDesc: string;
    continueBtn: string;
  };
  pandaPhotoPolaroid: {
    caption: string;
    subcaption: string;
    closeBtn: string;
  };
  afterPhotoLines: DialogueLine[];
  swipeToWalkMain: string;
  swipeToWalkSub: string;
  walkHudZone: string;
  walkFriendsGoodbye: DialogueLine[];
  walkMidpointChat: DialogueLine[];
  walkNearMetroPrompt: string;
  metroPyramidBanner: string;
  metroGoodbyeLines: DialogueLine[];
  firstHugThought: DialogueLine[];
  afterHugLines: DialogueLine[];
  metroExitThought: DialogueLine[];
  finaleKicker: string;
  finaleMain: string;
  finaleSub: string;
  btnReplayCh02: string;
  btnPlayCh01: string;
  btnMainMenu: string;
}

export const CHAPTER_02_NARRATIVE: Chapter02Narrative = {
  titleMain: 'ГЛАВА 02',
  titleSub: 'МОЛЛ, ПАНДА И ПИРАМИДА',

  // --- BEAT 1: MALL ATRIUM, ESCALATOR & WHITE STONE BENCH ---
  atriumBanner: 'МОЛЛ — ГЛАВНЫЙ АТРИУМ',
  escalatorThoughts: [
    {
      id: 'ch02_esc_1',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Фух… кажется, я снова пришёл самым последним. Ну, почти вовремя — по меркам нашего чата.',
      style: 'thought',
    },
    {
      id: 'ch02_esc_2',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'А вот и они — уже сидят на этой белой каменной лавке прямо напротив эскалатора.',
      style: 'thought',
    },
    {
      id: 'ch02_esc_3',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Бони в светлой кофте, Волидол со своими белыми наушниками на шее… и Айла сегодня вся в розовом. Ей идёт безумно.',
      style: 'thought',
    },
  ],
  atriumGreeting: [
    {
      id: 'ch02_greet_1',
      speaker: 'БОНИ',
      portraitKey: 'portrait_boni',
      text: 'О, явление героя! Мы уже ставки делали, застрянешь ты на первом этаже или всё-таки доедешь.',
      style: 'speech',
    },
    {
      id: 'ch02_greet_2',
      speaker: 'ТЫ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Йоу, всем привет! Сорри, чуть задержался — но зато эффектно выехал на эскалаторе.',
      style: 'speech',
    },
    {
      id: 'ch02_greet_3',
      speaker: 'ВОЛИДОЛ',
      portraitKey: 'portrait_validol',
      text: 'Да ладно, для выходного дня это вообще пунктуальность уровня бог. Здарова.',
      style: 'speech',
    },
    {
      id: 'ch02_greet_4',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Привет! Наконец-то все в сборе. Я уже успела проголодаться, пока мы тут камень грели.',
      style: 'speech',
    },
    {
      id: 'ch02_greet_5',
      speaker: 'БОНИ',
      portraitKey: 'portrait_boni',
      text: 'Поддерживаю! Погнали на фудкорт — сначала нормально поедим, а потом решим, куда дальше.',
      style: 'speech',
    },
  ],

  // --- BEAT 2: SQUARE FOOD COURT & BUZZER MOMENT ---
  swipeToFoodCourtMain: 'СПУСТЯ НЕМНОГО ВРЕМЕНИ…',
  swipeToFoodCourtSub: 'ФУДКОРТ',
  foodCourtBanner: 'МОЛЛ — ФУДКОРТ',
  foodCourtTableChat: [
    {
      id: 'ch02_fc_1',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'На фудкорте шумно и пахнет бургерами со всех сторон. Мы заняли столик в центре, я держу в руке красную пищалку от заказа.',
      style: 'thought',
    },
    {
      id: 'ch02_fc_2',
      speaker: 'ВОЛИДОЛ',
      portraitKey: 'portrait_validol',
      text: 'Ненавижу эти пищалки, если честно. Сидишь спокойно, болтаешь — и она как начнёт вибрировать, будто бомба в руках.',
      style: 'speech',
    },
    {
      id: 'ch02_fc_3',
      speaker: 'БОНИ',
      portraitKey: 'portrait_boni',
      text: 'Ага, и все за соседними столиками сразу смотрят, кто там выиграл бургер.',
      style: 'speech',
    },
    {
      id: 'ch02_fc_4',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'А мне нравится, зато сразу понятно, что еда уже рядом. Надеюсь, картошку не забудут.',
      style: 'speech',
    },
  ],
  buzzerAlertLines: [
    {
      id: 'ch02_buz_1',
      text: 'БЗЗЗ! ПИ-ПИ-ПИП! Красная пищалка в руке резко загорается и дребезжит по столу.',
      style: 'narration',
    },
    {
      id: 'ch02_buz_2',
      speaker: 'ТЫ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'О, готово! Пойду заберу заказ.',
      style: 'speech',
    },
  ],
  aylaFollowsMe: [
    {
      id: 'ch02_ayla_go_1',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Я с тобой!',
      style: 'speech',
    },
    {
      id: 'ch02_ayla_go_2',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Она вскакивает со стула и тут же подбегает ко мне. Странно, но от одной этой фразы сразу стало так легко на душе.',
      style: 'thought',
    },
  ],
  counterBanter: [
    {
      id: 'ch02_cnt_1',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Одному два подноса тащить неудобно — и вообще, кто-то должен проконтролировать соусы.',
      style: 'speech',
    },
    {
      id: 'ch02_cnt_2',
      speaker: 'ТЫ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Согласен, соусы — дело стратегическое. Спасибо за подстраховку.',
      style: 'speech',
    },
    {
      id: 'ch02_cnt_3',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Кстати, после еды давай зайдём в Miniso! Там столько прикольных плюшевых штук.',
      style: 'speech',
    },
    {
      id: 'ch02_cnt_4',
      speaker: 'ТЫ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Договорились. Только чур я там ничего не куплю… ну, почти.',
      style: 'speech',
    },
  ],

  // --- BEAT 3: MINISO + PANDA MINI-GAME + PHOTO ---
  swipeToMinisoMain: 'ПОСЛЕ ЕДЫ…',
  swipeToMinisoSub: 'МАГАЗИН MINISO',
  minisoHudZone: 'ГЛАВА 02 — МАГАЗИН MINISO',
  minisoIntroLines: [
    {
      id: 'ch02_min_1',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Мы на месте! Ой, смотри, сколько тут подушек и плюшевых мишек — иди глянь на полку с пандами в центре!',
      style: 'speech',
    },
    {
      id: 'ch02_min_2',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Можно немного прогуляться по Miniso, поболтать с ребятами и посмотреть ту самую полку с пандами.',
      style: 'thought',
    },
  ],
  minisoLabels: {
    pandaShelf: '[E] ПОЛКА С ПАНДАМИ',
    ayla: '[E] АЙЛА',
    boni: '[E] БОНИ',
    validol: '[E] ВОЛИДОЛ',
    pillows: '[E] ПОДУШКИ ДЛЯ ШЕИ',
    register: '[E] КАССА',
    exitStore: '[E] ВЫЙТИ ПОГУЛЯТЬ',
  },
  minisoInteractions: {
    boniBefore: [
      {
        id: 'ch02_boni_1',
        speaker: 'БОНИ',
        portraitKey: 'portrait_boni',
        text: 'Я тут уже пять минут выбираю между розовой и голубой подушкой для шеи, хотя мне вообще никуда не лететь.',
        style: 'speech',
      },
      {
        id: 'ch02_boni_2',
        speaker: 'БОНИ',
        portraitKey: 'portrait_boni',
        text: 'Зацени панд у центральной стены — они смешные до невозможности.',
        style: 'speech',
      },
    ],
    boniAfter: [
      {
        id: 'ch02_boni_3',
        speaker: 'БОНИ',
        portraitKey: 'portrait_boni',
        text: 'Фотка с пандой — абсолютный шедевр. Можно прямо на аватарку ставить!',
        style: 'speech',
      },
    ],
    validolBefore: [
      {
        id: 'ch02_val_1',
        speaker: 'ВОЛИДОЛ',
        portraitKey: 'portrait_validol',
        text: 'Официально заявляю: плюшевые панды здесь мягче моей подушки дома. Проверь сам у центральной полки.',
        style: 'speech',
      },
    ],
    validolAfter: [
      {
        id: 'ch02_val_2',
        speaker: 'ВОЛИДОЛ',
        portraitKey: 'portrait_validol',
        text: 'Ну всё, панда прошла проверку качества. Пошли на улицу, пока ещё не совсем темно?',
        style: 'speech',
      },
    ],
    aylaBefore: [
      {
        id: 'ch02_ayla_m1',
        speaker: 'АЙЛА',
        portraitKey: 'portrait_girlfriend_ch02',
        text: 'Подойди к полке с пандами под вывеской MINISO! Если найдёшь самую идеальную панду — я тебя с ней сфоткаю.',
        style: 'speech',
      },
    ],
    aylaAfter: [
      {
        id: 'ch02_ayla_m2',
        speaker: 'АЙЛА',
        portraitKey: 'portrait_girlfriend_ch02',
        text: 'Ахах, я до сих пор улыбаюсь с этой фотки. Когда будешь готов — выходим гулять по городу!',
        style: 'speech',
      },
    ],
    pillows: [
      {
        id: 'ch02_pil_1',
        text: 'Целая стена разноцветных подушек для шеи: розовые, красные, голубые и с ушками панды. Идеальный фон для фото.',
        style: 'narration',
      },
    ],
    register: [
      {
        id: 'ch02_reg_1',
        text: 'На кассе тихо играет поп-музыка, рядом корзинка с милыми брелоками и стикерами.',
        style: 'narration',
      },
    ],
    exitNotReady: [
      {
        id: 'ch02_exit_no',
        speaker: 'АЙЛА',
        portraitKey: 'portrait_girlfriend_ch02',
        text: 'Эй, подожди! Мы же ещё не сфоткались с пандой — подойди сначала к центральной полке!',
        style: 'speech',
      },
    ],
  },
  pandaGameIntro: [
    {
      id: 'ch02_pg_1',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Ой, посмотри, сколько их там на верхней полке! Попробуй поймать самую классную панду — только не урони на себя подушки для шеи!',
      style: 'speech',
    },
    {
      id: 'ch02_pg_2',
      speaker: 'ТЫ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Принял вызов. Сейчас выберу легендарную панду для кадра!',
      style: 'speech',
    },
  ],
  pandaGameUi: {
    title: 'МИНИ-ИГРА: ОХОТА НА ПАНДУ',
    subtitle: 'Поймай плюшевых панд (обычная +1, золотая +2) и уворачивайся от подушек для шеи!',
    controlsHint: '← / → или A / D  •  На телефоне — двигай пальцем по полю',
    goalLabel: 'ЦЕЛЬ: 10 ОЧКОВ',
    startBtn: 'НАЧАТЬ!',
    retryBtn: 'ЕЩЁ РАЗ',
    winTitle: 'ИДЕАЛЬНАЯ ПАНДА ПОЙМАНА!',
    winDesc: 'Айла уже навела камеру — готовься к легендарному кадру!',
    loseTitle: 'ПОДУШКИ ПОБЕДИЛИ!',
    loseDesc: 'Ничего страшного — в Miniso панд ещё полно, попробуем снова!',
    continueBtn: 'СДЕЛАТЬ ФОТО!',
  },
  pandaPhotoPolaroid: {
    caption: 'MINISO • Я И ПЛЮШЕВАЯ ПАНДА',
    subcaption: 'Сфоткала Айла',
    closeBtn: 'ПРОДОЛЖИТЬ',
  },
  afterPhotoLines: [
    {
      id: 'ch02_aph_1',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Ахаха, посмотри, как круто получилось! Ты с этой пандой прямо как одно целое.',
      style: 'speech',
    },
    {
      id: 'ch02_aph_2',
      speaker: 'ТЫ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Всё, теперь у меня есть официальный компромат в чёрном худи и с пандой. Скинешь потом обязательно!',
      style: 'speech',
    },
    {
      id: 'ch02_aph_3',
      speaker: 'БОНИ',
      portraitKey: 'portrait_boni',
      text: 'Одобряю, лучший кадр дня. Ну что, выдвигаемся прогуляться по городу?',
      style: 'speech',
    },
  ],

  // --- BEAT 4: EVENING CITY WALK & FIRST HUG AT ICHERISHEHER METRO PYRAMID ---
  swipeToWalkMain: 'БЛИЖЕ К ВЕЧЕРУ…',
  swipeToWalkSub: 'ПРОГУЛКА ПО ГОРОДУ',
  walkHudZone: 'ГЛАВА 02 — ВЕЧЕРНИЙ ГОРОД • К МЕТРО ИЧЕРИШЕХЕР',
  walkFriendsGoodbye: [
    {
      id: 'ch02_wbye_1',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'После молла мы ещё долго гуляли по городу, смеялись и болтали обо всём подряд — и сами не заметили, как опустился тёплый бакинский вечер.',
      style: 'thought',
    },
    {
      id: 'ch02_wbye_2',
      speaker: 'БОНИ',
      portraitKey: 'portrait_boni',
      text: 'Ладно, ребята, нам с Волидолом в другую сторону. Сегодня было реально кайфово!',
      style: 'speech',
    },
    {
      id: 'ch02_wbye_3',
      speaker: 'ВОЛИДОЛ',
      portraitKey: 'portrait_validol',
      text: 'Да, от души погуляли. Проводи Айлу до Ичеришехер, не потеряйтесь. Спишемся в чате!',
      style: 'speech',
    },
    {
      id: 'ch02_wbye_4',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Пока, ребята! Мне тоже уже потихоньку пора домой… пройдёмся до метро?',
      style: 'speech',
    },
    {
      id: 'ch02_wbye_5',
      speaker: 'ТЫ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Конечно, пойдём. Тут вдоль крепостных стен вечером особенно красиво.',
      style: 'speech',
    },
  ],
  walkMidpointChat: [
    {
      id: 'ch02_wmid_1',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Знаешь, я сегодня так хорошо отдохнула. Даже не заметила, как день пролетел.',
      style: 'speech',
    },
    {
      id: 'ch02_wmid_2',
      speaker: 'ТЫ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Согласен. От бургеров с той бешеной пищалкой до панды в Miniso — реально один из лучших дней.',
      style: 'speech',
    },
    {
      id: 'ch02_wmid_3',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Ага… Вон уже и стеклянная пирамида «Ичеришехер» светится впереди.',
      style: 'speech',
    },
  ],
  walkNearMetroPrompt: 'ИДИТЕ НАПРАВО К МЕТРО «ИЧЕРИШЕХЕР» →',
  metroPyramidBanner: 'МЕТРО «ИЧЕРИШЕХЕР»',
  metroGoodbyeLines: [
    {
      id: 'ch02_mbye_1',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Вот мы и дошли… Спасибо, что проводил меня до самой пирамиды.',
      style: 'speech',
    },
    {
      id: 'ch02_mbye_2',
      speaker: 'ТЫ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Всегда пожалуйста. Напиши, как доедешь до дома, ладно?',
      style: 'speech',
    },
    {
      id: 'ch02_mbye_3',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Обязательно напишу. И фотку с пандой сразу скину!',
      style: 'speech',
    },
    {
      id: 'ch02_mbye_4',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Ну… пока тогда?',
      style: 'speech',
    },
  ],
  firstHugThought: [
    {
      id: 'ch02_hug_1',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'В этот момент мы обнялись в первый раз.',
      style: 'thought',
    },
    {
      id: 'ch02_hug_2',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Вокруг шумел вечерний город, светилась стеклянная пирамида метро… но на пару секунд стало удивительно тихо и тепло.',
      style: 'thought',
    },
  ],
  afterHugLines: [
    {
      id: 'ch02_ahug_1',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'До встречи! Не скучай без панды.',
      style: 'speech',
    },
    {
      id: 'ch02_ahug_2',
      speaker: 'ТЫ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Пока, Айла. Хорошей дороги!',
      style: 'speech',
    },
  ],
  metroExitThought: [
    {
      id: 'ch02_mexit_1',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Она улыбнулась на прощание и зашла в светящуюся пирамиду «Ичеришехер».',
      style: 'thought',
    },
    {
      id: 'ch02_mexit_2',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'А я ещё пару секунд постоял на месте с глупой улыбкой… понимая, что жду следующей встречи уже прямо сейчас.',
      style: 'thought',
    },
  ],

  // --- FINALE ---
  finaleKicker: 'ПЕРВОЕ ОБЪЯТИЕ У ПИРАМИДЫ «ИЧЕРИШЕХЕР».',
  finaleMain: 'TWO FLOORS UP',
  finaleSub: 'КОНЕЦ ГЛАВЫ 02 — ПРОДОЛЖЕНИЕ СЛЕДУЕТ',
  btnReplayCh02: 'ПОВТОРИТЬ ГЛАВУ 02',
  btnPlayCh01: 'ГЛАВА 01 — ПЕРВАЯ ВСТРЕЧА',
  btnMainMenu: 'ГЛАВНОЕ МЕНЮ',
};
