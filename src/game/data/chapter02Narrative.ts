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
    nima: string;
    pillows: string;
    register: string;
    exitStore: string;
  };
  minisoInteractions: {
    boniBefore: DialogueLine[];
    boniAfter: DialogueLine[];
    validolBefore: DialogueLine[];
    validolAfter: DialogueLine[];
    nimaBefore: DialogueLine[];
    nimaAfter: DialogueLine[];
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
  walkGroupStart: DialogueLine[];
  walkMidpointChat: DialogueLine[];
  walkNearMetroPrompt: string;
  metroPyramidBanner: string;
  metroGoodbyeLines: DialogueLine[];
  metroAwkwardPauseLines: DialogueLine[];
  groupHugLines: {
    nima: DialogueLine;
    validol: DialogueLine;
    boni: DialogueLine;
    beforePlayer: DialogueLine;
  };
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
      text: 'А вот и все — уже сидят на этой белой каменной лавке прямо напротив эскалатора.',
      style: 'thought',
    },
    {
      id: 'ch02_esc_3',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Бони в светлой кофте, Волидол в наушниках на шее, Нима в очках… и Айла сегодня вся в розовом. Ей идёт безумно.',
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
      speaker: 'НИМА',
      portraitKey: 'portrait_nima',
      text: 'Привет! Главное, что добрался. Мы тут уже почти к этому белому камню приросли.',
      style: 'speech',
    },
    {
      id: 'ch02_greet_5',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Привет! Наконец-то все в сборе. Пойдёмте на фудкорт — я бы сейчас горячей пиццы поела!',
      style: 'speech',
    },
    {
      id: 'ch02_greet_6',
      speaker: 'БОНИ',
      portraitKey: 'portrait_boni',
      text: 'Вот это идеальный план. Погнали за пиццей!',
      style: 'speech',
    },
  ],

  // --- BEAT 2: SQUARE FOOD COURT (PIZZA!) & BUZZER MOMENT ---
  swipeToFoodCourtMain: 'СПУСТЯ НЕМНОГО ВРЕМЕНИ…',
  swipeToFoodCourtSub: 'ФУДКОРТ',
  foodCourtBanner: 'МОЛЛ — ФУДКОРТ',
  foodCourtTableChat: [
    {
      id: 'ch02_fc_1',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'На фудкорте шумно и вкусно пахнет свежей пиццей. Мы заняли столик в центре, а я держу в руке красную пищалку от заказа.',
      style: 'thought',
    },
    {
      id: 'ch02_fc_2',
      speaker: 'ВОЛИДОЛ',
      portraitKey: 'portrait_validol',
      text: 'Ненавижу эти пищалки, если честно. Сидишь спокойно, болтаешь — и она как начнёт орать и вибрировать, будто бомба в руках.',
      style: 'speech',
    },
    {
      id: 'ch02_fc_3',
      speaker: 'БОНИ',
      portraitKey: 'portrait_boni',
      text: 'Ага, и все за соседними столиками сразу оборачиваются, кто там выиграл пиццу.',
      style: 'speech',
    },
    {
      id: 'ch02_fc_4',
      speaker: 'НИМА',
      portraitKey: 'portrait_nima',
      text: 'Зато без очереди у стойки стоять не надо. Хотя мне кажется, она сейчас как раз запищит.',
      style: 'speech',
    },
    {
      id: 'ch02_fc_5',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Только бы горячая была и с нормальным количеством сыра…',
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
      text: 'О, пицца готова! Пойду заберу заказ.',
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
      text: 'Одному горячую коробку с пиццей и напитки тащить неудобно — и вообще, кто-то должен проконтролировать соусы.',
      style: 'speech',
    },
    {
      id: 'ch02_cnt_2',
      speaker: 'ТЫ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Согласен, сырный соус к пицце — дело стратегическое. Спасибо за подстраховку.',
      style: 'speech',
    },
    {
      id: 'ch02_cnt_3',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Кстати, после еды давай зайдём все в Miniso! Там столько прикольных плюшевых штук.',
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
    nima: '[E] НИМА',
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
        text: 'Ну всё, панда прошла проверку качества. Пошли на улицу, прогуляемся по городу?',
        style: 'speech',
      },
    ],
    nimaBefore: [
      {
        id: 'ch02_nima_1',
        speaker: 'НИМА',
        portraitKey: 'portrait_nima',
        text: 'Обожаю Miniso — заходишь просто посмотреть, а потом полчаса тискаешь плюшевых медведей.',
        style: 'speech',
      },
      {
        id: 'ch02_nima_2',
        speaker: 'НИМА',
        portraitKey: 'portrait_nima',
        text: 'Иди к полке с пандами, Айла уже камеру приготовила!',
        style: 'speech',
      },
    ],
    nimaAfter: [
      {
        id: 'ch02_nima_3',
        speaker: 'НИМА',
        portraitKey: 'portrait_nima',
        text: 'Кадр вообще топ вышел! Вы с пандой реально подходите друг другу по вайбу.',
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
        text: 'Ахах, я до сих пор улыбаюсь с этой фотки. Когда будешь готов — выходим все вместе гулять по городу!',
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
      speaker: 'НИМА',
      portraitKey: 'portrait_nima',
      text: 'Официально лучший кадр дня. Ну что, выходим все вместе погулять по городу?',
      style: 'speech',
    },
  ],

  // --- BEAT 4: GROUP EVENING CITY WALK & FIRST HUG AT ICHERISHEHER METRO PYRAMID ---
  swipeToWalkMain: 'БЛИЖЕ К ВЕЧЕРУ…',
  swipeToWalkSub: 'ПРОГУЛКА ПО ГОРОДУ',
  walkHudZone: 'ГЛАВА 02 — ВЕЧЕРНИЙ ГОРОД • ПРОВОЖАЕМ АЙЛУ К МЕТРО',
  walkGroupStart: [
    {
      id: 'ch02_wstart_1',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'После молла мы ещё долго гуляли по городу всей компанией, смеялись и болтали — и сами не заметили, как опустился тёплый бакинский вечер.',
      style: 'thought',
    },
    {
      id: 'ch02_wstart_2',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Ой, уже темнеет… мне потихоньку пора ехать домой. Пойду на «Ичеришехер».',
      style: 'speech',
    },
    {
      id: 'ch02_wstart_3',
      speaker: 'БОНИ',
      portraitKey: 'portrait_boni',
      text: 'Так мы тебя все вместе проводим! Тут идти пару минут вдоль крепостных стен.',
      style: 'speech',
    },
    {
      id: 'ch02_wstart_4',
      speaker: 'НИМА',
      portraitKey: 'portrait_nima',
      text: 'Да, пойдёмте всей толпой — вечером здесь вообще атмосферно.',
      style: 'speech',
    },
  ],
  walkMidpointChat: [
    {
      id: 'ch02_wmid_1',
      speaker: 'ВОЛИДОЛ',
      portraitKey: 'portrait_validol',
      text: 'Реально кайфовый день вышел. Пицца, Miniso, панда, ещё и прогулялись отлично.',
      style: 'speech',
    },
    {
      id: 'ch02_wmid_2',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Ага, я даже не заметила, как время пролетело! Очень рада, что все сегодня собрались.',
      style: 'speech',
    },
    {
      id: 'ch02_wmid_3',
      speaker: 'ТЫ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Согласен на все сто. Вон уже и стеклянная пирамида «Ичеришехер» светится впереди.',
      style: 'speech',
    },
  ],
  walkNearMetroPrompt: 'ИДИТЕ ВСЕ ВМЕСТЕ НАПРАВО К МЕТРО «ИЧЕРИШЕХЕР» →',
  metroPyramidBanner: 'МЕТРО «ИЧЕРИШЕХЕР»',
  metroGoodbyeLines: [
    {
      id: 'ch02_mbye_1',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Вот мы и дошли… Спасибо всем, что проводили меня прямо до пирамиды!',
      style: 'speech',
    },
    {
      id: 'ch02_mbye_2',
      speaker: 'НИМА',
      portraitKey: 'portrait_nima',
      text: 'Напиши в чат, как доедешь! Хорошей дороги!',
      style: 'speech',
    },
    {
      id: 'ch02_mbye_3',
      speaker: 'ВОЛИДОЛ',
      portraitKey: 'portrait_validol',
      text: 'Давай, на связи. И фотку с пандой не забудь скинуть.',
      style: 'speech',
    },
    {
      id: 'ch02_mbye_4',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Обязательно скину! Ну… пока тогда?',
      style: 'speech',
    },
  ],
  metroAwkwardPauseLines: [
    {
      id: 'ch02_awk_1',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: '…Так, стоп. Все на секунду подвисли. Мы сейчас обнимаемся на прощание или просто машем рукой?',
      style: 'thought',
    },
    {
      id: 'ch02_awk_2',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Классика — стоим у входа в метро и синхронно затупили…',
      style: 'thought',
    },
  ],
  groupHugLines: {
    nima: {
      id: 'ch02_hug_nima',
      speaker: 'НИМА',
      portraitKey: 'portrait_nima',
      text: 'Да ладно, чего мы все тупим — иди сюда, обнимемся! Пока, Айла!',
      style: 'speech',
    },
    validol: {
      id: 'ch02_hug_validol',
      speaker: 'ВОЛИДОЛ',
      portraitKey: 'portrait_validol',
      text: 'Ну раз пошла такая волна — давай и со мной на прощание!',
      style: 'speech',
    },
    boni: {
      id: 'ch02_hug_boni',
      speaker: 'БОНИ',
      portraitKey: 'portrait_boni',
      text: 'Очередь обнимашек дошла до меня! До следующей сходки, Айла!',
      style: 'speech',
    },
    beforePlayer: {
      id: 'ch02_hug_before_me',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Сначала Нима, потом Волидол, потом Бони… Ну всё, теперь моя очередь.',
      style: 'thought',
    },
  },
  firstHugThought: [
    {
      id: 'ch02_hug_1',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'И вот в этот момент — последним из всех — мы обнялись с ней в первый раз.',
      style: 'thought',
    },
    {
      id: 'ch02_hug_2',
      speaker: 'МЫСЛИ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Вся неловкость тут же исчезла. Вокруг шумел вечерний город, светилась пирамида метро… но на пару секунд стало удивительно тепло.',
      style: 'thought',
    },
  ],
  afterHugLines: [
    {
      id: 'ch02_ahug_1',
      speaker: 'АЙЛА',
      portraitKey: 'portrait_girlfriend_ch02',
      text: 'Пока, ребята! Пока… до встречи! Не скучай без панды.',
      style: 'speech',
    },
    {
      id: 'ch02_ahug_2',
      speaker: 'ТЫ',
      portraitKey: 'portrait_protagonist_ch02',
      text: 'Пока, Айла! Напиши, как доберёшься!',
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
      text: 'А я ещё пару секунд постоял рядом с ребятами с глупой улыбкой… понимая, что уже жду следующей встречи.',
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
