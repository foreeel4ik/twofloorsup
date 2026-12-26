import type { DialogueLine } from './narrative';
import type { MontageStage } from '../systems/Chapter03Overlays';

export interface Chapter03Narrative {
  titleMain: string;
  titleSub: string;
  montageQuote: string;
  montageStages: MontageStage[];
  zones: {
    sahilRoute: string;
    parkBulvarPlaza: string;
    supermarket: string;
    cinemaLobby: string;
    cinemaHall: string;
  };
  routeBanners: {
    sahil: string;
    garden: string;
    boulevard: string;
    parkBulvar: string;
  };
  sahilStartLines: DialogueLine[];
  walkChatterMid: DialogueLine[];
  handsCompareIntro: DialogueLine[];
  handsCompareModal: {
    kicker: string;
    caption: string;
    subcaption: string;
    buttonLabel: string;
  };
  rafaExplosionLines: DialogueLine[];
  supermarketIntro: DialogueLine[];
  supermarketPrompts: {
    chips: string;
    drinks: string;
    checkout: string;
    ayla: string;
    rafa: string;
    boni: string;
  };
  supermarketDialogues: {
    pickChips: DialogueLine[];
    pickDrinks: DialogueLine[];
    chipsAlready: DialogueLine[];
    drinksAlready: DialogueLine[];
    needBothAtCheckout: DialogueLine[];
    checkoutReady: DialogueLine[];
    talkAyla: DialogueLine[];
    talkRafa: DialogueLine[];
    talkBoni: DialogueLine[];
  };
  elevatorCaption: string;
  cinemaLobbyIntro: DialogueLine[];
  cinemaPrompts: {
    poster: string;
    popcorn: string;
    enterHall: string;
  };
  cinemaPosterModal: {
    kicker: string;
    caption: string;
    subcaption: string;
    buttonLabel: string;
  };
  cinemaPopcornLine: DialogueLine[];
  cinemaSeatingLines: DialogueLine[];
  cinemaMovieStartBanner: string;
  cinemaChipsFeedingLines: DialogueLine[];
  cinemaHoldHandsLines: DialogueLine[];
  cinemaCreditsBanner: string;
  cinemaFirstKissBefore: DialogueLine[];
  cinemaFirstKissModal: {
    kicker: string;
    caption: string;
    subcaption: string;
    buttonLabel: string;
  };
  cinemaConfessionLines: DialogueLine[];
  finale: {
    kicker: string;
    title: string;
    subtitle: string;
    replayBtn: string;
    menuBtn: string;
  };
}

export const CHAPTER_03_NARRATIVE: Chapter03Narrative = {
  titleMain: 'ГЛАВА 03 — 7 ДЕКАБРЯ',
  titleSub: 'МЕТРО «САХИЛ» • PARK BULVAR • ФИЛЬМ FNAF',
  montageQuote: 'После того вечера у Ичеришехер прошёл целый месяц…',
  montageStages: [
    {
      dateLabel: 'НОЯБРЬ',
      clockText: '23:14',
      statusText: 'печатает…',
      caption: 'С того дня переписка просто перестала заканчиваться.',
      burstCount: 4,
    },
    {
      dateLabel: '16 НОЯБРЯ',
      clockText: '01:48',
      statusText: 'в сети',
      caption: 'Утром, днём, глубокой ночью — сообщения, голосовые, смех…',
      burstCount: 5,
    },
    {
      dateLabel: '28 НОЯБРЯ',
      clockText: '02:25',
      statusText: 'записывает голосовое…',
      caption: 'Пролетел целый месяц, а тем для разговора становилось только больше.',
      burstCount: 5,
    },
    {
      dateLabel: '7 ДЕКАБРЯ',
      clockText: '16:10',
      statusText: 'в сети',
      caption: 'И вот наконец наступило 7 декабря — вся компания идёт на фильм FNAF.',
      burstCount: 4,
    },
  ],
  zones: {
    sahilRoute: '7 ДЕКАБРЯ • МЕТРО «САХИЛ» → PARK BULVAR',
    parkBulvarPlaza: '7 ДЕКАБРЯ • У ВХОДА В PARK BULVAR',
    supermarket: 'PARK BULVAR • -1 ЭТАЖ — СУПЕРМАРКЕТ',
    cinemaLobby: 'PARK BULVAR • 4 ЭТАЖ — PARK CINEMA',
    cinemaHall: 'PARK CINEMA • ЗАЛ FNAF',
  },
  routeBanners: {
    sahil: 'МЕТРО «САХИЛ» — 7 ДЕКАБРЯ',
    garden: 'САД САХИЛ (SAHİL BAĞI)',
    boulevard: 'ПРИМОРСКИЙ БУЛЬВАР • БАКУ',
    parkBulvar: 'PARK BULVAR MALL',
  },
  sahilStartLines: [
    {
      id: 'c3_sahil_1',
      style: 'thought',
      speaker: 'Мысли',
      portraitKey: 'portrait_protagonist_ch03',
      text: '7 декабря. Выходим из метро «Сахил» — и почти вся наша компания в косплеях на FNAF.',
    },
    {
      id: 'c3_sahil_2',
      style: 'thought',
      speaker: 'Мысли',
      portraitKey: 'portrait_protagonist_ch03',
      text: 'На мне фиолетовая толстовка и ушки Бонни. А рядом Айла… в костюме Марионетки. Выглядит нереально круто.',
    },
    {
      id: 'c3_sahil_3',
      speaker: 'Рафа',
      portraitKey: 'portrait_rafa',
      text: 'Йоу! Смотрите, нас тут целая пиццерия собралась! Два Фредди, Бонни, Марионетка, Чика, Фокси — погнали в Park Bulvar!',
    },
    {
      id: 'c3_sahil_4',
      speaker: 'Бони',
      portraitKey: 'portrait_boni_ch03',
      text: 'Хах, реально — прохожие на нас так смотрят, будто аниматроники вышли погулять по бульвару.',
    },
    {
      id: 'c3_sahil_5',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch03',
      text: 'Идём через Сад Сахил и на бульвар — до Park Bulvar тут пешком минут семь!',
    },
  ],
  walkChatterMid: [
    {
      id: 'c3_walk_1',
      style: 'narration',
      text: 'Декабрьский воздух у Каспия прохладный, но в компании шумно и тепло. Проходите Сад Сахил, проспект Нефтяников и выходите на огни Приморского бульвара…',
    },
  ],
  handsCompareIntro: [
    {
      id: 'c3_hands_1',
      style: 'narration',
      text: 'Вы останавливаетесь прямо перед стеклянным входом в Park Bulvar.',
    },
    {
      id: 'c3_hands_2',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch03',
      text: 'Слушай… стой секунду. Дай сверим руки!',
    },
    {
      id: 'c3_hands_3',
      speaker: 'Ты',
      portraitKey: 'portrait_protagonist_ch03',
      text: 'А? Ну давай, сравнивай.',
    },
  ],
  handsCompareModal: {
    kicker: '7 ДЕКАБРЯ • ПРЯМО ПЕРЕД PARK BULVAR',
    caption: '«ДАЙ СВЕРИМ РУКИ!»',
    subcaption: 'Чёрно-белый рукав Марионетки и фиолетовый рукав Бонни — её ладонь кажется совсем крошечной.',
    buttonLabel: 'УБРАТЬ РУКУ…',
  },
  rafaExplosionLines: [
    {
      id: 'c3_rafa_boom_1',
      speaker: 'Рафа',
      portraitKey: 'portrait_rafa',
      text: 'ААААААА!! СТОП!! ВЫ ВСЕ ЭТО ВИДЕЛИ?! ОНИ ПРЯМО СЕЙЧАС РУКИ СВЕРЯЛИ!!',
    },
    {
      id: 'c3_rafa_boom_2',
      style: 'narration',
      text: 'В ту же секунду буквально ВСЯ толпа замирает и оборачивается прямо на вас двоих!',
    },
    {
      id: 'c3_rafa_boom_3',
      speaker: 'Бони',
      portraitKey: 'portrait_boni_ch03',
      text: 'О-о-о! Ну всё, Рафу разорвало! Ребят, а мы вообще на FNAF пришли или на романтическую драму?',
    },
    {
      id: 'c3_rafa_boom_4',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch03',
      text: 'Ахаха, Рафа, хватит орать на весь бульвар! Мы просто сверили руки!',
    },
    {
      id: 'c3_rafa_boom_5',
      style: 'thought',
      speaker: 'Мысли',
      portraitKey: 'portrait_protagonist_ch03',
      text: 'Вся компания смотрит на нас и ржёт… а я даже не пытаюсь скрыть улыбку.',
    },
    {
      id: 'c3_rafa_boom_6',
      speaker: 'Рафа',
      portraitKey: 'portrait_rafa',
      text: 'Ладно-ладно, всё, молчу! Погнали сначала вниз в супермаркет за чипсами и напитками, а потом на самый верх — в кино!',
    },
  ],
  supermarketIntro: [
    {
      id: 'c3_sm_intro_1',
      style: 'narration',
      text: 'Вы спускаетесь на -1 этаж Park Bulvar — в супермаркет. Перед сеансом нужно запастись чипсами и напитками!',
    },
    {
      id: 'c3_sm_intro_2',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch03',
      text: 'Возьми большую пачку чипсов и что-нибудь попить — и встречаемся на кассе!',
    },
  ],
  supermarketPrompts: {
    chips: '[E] ПОЛКА С ЧИПСАМИ',
    drinks: '[E] ХОЛОДИЛЬНИК С НАПИТКАМИ',
    checkout: '[E] НА КАССУ',
    ayla: '[E] АЙЛА',
    rafa: '[E] РАФА',
    boni: '[E] БОНИ',
  },
  supermarketDialogues: {
    pickChips: [
      {
        id: 'c3_sm_chips_1',
        speaker: 'Ты',
        portraitKey: 'portrait_protagonist_ch03',
        text: 'Большая пачка хрустящих чипсов — идеально для фильма. Беру!',
      },
      {
        id: 'c3_sm_chips_2',
        style: 'narration',
        text: '✔ Чипсы добавлены в корзину!',
      },
    ],
    pickDrinks: [
      {
        id: 'c3_sm_drinks_1',
        speaker: 'Ты',
        portraitKey: 'portrait_protagonist_ch03',
        text: 'Холодные напитки из холодильника — самое то на два часа в зале.',
      },
      {
        id: 'c3_sm_drinks_2',
        style: 'narration',
        text: '✔ Напитки добавлены в корзину!',
      },
    ],
    chipsAlready: [
      {
        id: 'c3_sm_chips_done',
        style: 'thought',
        speaker: 'Мысли',
        portraitKey: 'portrait_protagonist_ch03',
        text: 'Чипсы уже в руках — главное не съесть их до начала фильма.',
      },
    ],
    drinksAlready: [
      {
        id: 'c3_sm_drinks_done',
        style: 'thought',
        speaker: 'Мысли',
        portraitKey: 'portrait_protagonist_ch03',
        text: 'Напитки уже взяли! Можно двигать на кассу.',
      },
    ],
    needBothAtCheckout: [
      {
        id: 'c3_sm_need_both',
        speaker: 'Айла',
        portraitKey: 'portrait_girlfriend_ch03',
        text: 'Подожди! Возьми ещё и чипсы, и напитки — иначе без провизии в зал не пустят!',
      },
    ],
    checkoutReady: [
      {
        id: 'c3_sm_pay_1',
        style: 'narration',
        text: 'Пик-пик! Чипсы и напитки оплачены и рассованы по пакетам и рюкзакам.',
      },
      {
        id: 'c3_sm_pay_2',
        speaker: 'Бони',
        portraitKey: 'portrait_boni_ch03',
        text: 'Всё, затарились! Теперь едем на самый последний этаж — в Park Cinema на FNAF!',
      },
    ],
    talkAyla: [
      {
        id: 'c3_sm_ayla',
        speaker: 'Айла',
        portraitKey: 'portrait_girlfriend_ch03',
        text: 'Охранник у входа так смешно посмотрел на твои ушки Бонни. Бери чипсы и идём наверх!',
      },
    ],
    talkRafa: [
      {
        id: 'c3_sm_rafa',
        speaker: 'Рафа',
        portraitKey: 'portrait_rafa',
        text: 'Я всё ещё не отошёл от того, как вы сверяли руки у входа, хаха! Закупаемся и летим на 4-й этаж!',
      },
    ],
    talkBoni: [
      {
        id: 'c3_sm_boni',
        speaker: 'Бони',
        portraitKey: 'portrait_boni_ch03',
        text: 'Главное в зале не шуметь пакетами на скримерах… хотя с Рафой рядом это невозможно.',
      },
    ],
  },
  elevatorCaption: 'PARK BULVAR • -1 → 1 → 2 → 3 → 4 ЭТАЖ (PARK CINEMA)',
  cinemaLobbyIntro: [
    {
      id: 'c3_cin_lob_1',
      style: 'narration',
      text: 'Стеклянный лифт поднимает вас на самый верхний, 4-й этаж Park Bulvar — в Park Cinema.',
    },
    {
      id: 'c3_cin_lob_2',
      speaker: 'Рафа',
      portraitKey: 'portrait_rafa',
      text: 'Наш зал прямо здесь! Посмотрите на постер FNAF и заходите — скоро начнётся!',
    },
  ],
  cinemaPrompts: {
    poster: '[E] ПОСТЕР FNAF',
    popcorn: '[E] БАР С ПОПКОРНОМ',
    enterHall: '[E] ЗАЙТИ В КИНОЗАЛ',
  },
  cinemaPosterModal: {
    kicker: 'PARK CINEMA • 4 ЭТАЖ',
    caption: 'FIVE NIGHTS AT FREDDY’S',
    subcaption: 'Вся ваша компания пришла в косплеях — будто вы сами сошли с этого постера.',
    buttonLabel: 'КРУТО!',
  },
  cinemaPopcornLine: [
    {
      id: 'c3_cin_pop',
      style: 'thought',
      speaker: 'Мысли',
      portraitKey: 'portrait_protagonist_ch03',
      text: 'Пахнет карамельным попкорном, но у нас уже есть своя заветная пачка чипсов из супермаркета.',
    },
  ],
  cinemaSeatingLines: [
    {
      id: 'c3_seat_1',
      style: 'narration',
      text: 'Вся компания в косплеях FNAF рассаживается в один длинный ряд. Вы с Айлой оказываетесь рядом — прямо в центре.',
    },
    {
      id: 'c3_seat_2',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch03',
      text: 'Ушки Бонни не будут закрывать экран тем, кто сзади? Хаха, ладно, садись ближе — сейчас начнётся!',
    },
  ],
  cinemaMovieStartBanner: 'СВЕТ ГАСНЕТ • НАЧИНАЕТСЯ ФИЛЬМ FNAF',
  cinemaChipsFeedingLines: [
    {
      id: 'c3_chips_1',
      style: 'narration',
      text: 'Экран вспыхивает тёплым и фиолетовым светом. В темноте зала ты открываешь пачку чипсов…',
    },
    {
      id: 'c3_chips_2',
      style: 'thought',
      speaker: 'Мысли',
      portraitKey: 'portrait_protagonist_ch03',
      text: 'Сначала я протянул чипсину ей, потом она мне… и как-то само собой мы начали кормить друг друга чипсами прямо во время фильма.',
    },
    {
      id: 'c3_chips_3',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch03',
      text: 'Тише, Рафа на нас сейчас опять обернётся… держи, открывай рот, хах.',
    },
  ],
  cinemaHoldHandsLines: [
    {
      id: 'c3_hold_1',
      style: 'narration',
      text: 'В какой-то момент ваши пальцы случайно касаются… и вы уже не отпускаете друг друга.',
    },
    {
      id: 'c3_hold_2',
      style: 'thought',
      speaker: 'Мысли',
      portraitKey: 'portrait_protagonist_ch03',
      text: 'Теперь мы сидим, держась за руки. Одной рукой я держу пачку чипсов, а она свободной рукой кормит и меня, и себя.',
    },
    {
      id: 'c3_hold_3',
      style: 'thought',
      speaker: 'Мысли',
      portraitKey: 'portrait_protagonist_ch03',
      text: 'На экране скримеры и аниматроники, а мне в этот момент спокойнее и теплее всего на свете.',
    },
  ],
  cinemaCreditsBanner: 'ФИЛЬМ ПОДХОДИТ К КОНЦУ • ПОЧТИ ТИТРЫ…',
  cinemaFirstKissBefore: [
    {
      id: 'c3_kiss_pre_1',
      style: 'narration',
      text: 'Фильм почти закончился. По экрану вот-вот пойдут финальные титры, музыка в зале становится тише и мягче…',
    },
    {
      id: 'c3_kiss_pre_2',
      style: 'thought',
      speaker: 'Мысли',
      portraitKey: 'portrait_protagonist_ch03',
      text: 'Мы поворачиваемся друг к другу в полумраке экрана…',
    },
  ],
  cinemaFirstKissModal: {
    kicker: '7 ДЕКАБРЯ • PARK CINEMA • ПОД ТИТРЫ',
    caption: 'ПЕРВЫЙ ПОЦЕЛУЙ',
    subcaption: 'В полумраке кинозала, в костюмах Бонни и Марионетки, с пачкой чипсов на коленях…',
    buttonLabel: 'ПРОДОЛЖИТЬ',
  },
  cinemaConfessionLines: [
    {
      id: 'c3_confess_1',
      style: 'narration',
      text: 'Титры медленно бегут вверх по экрану. Ты всё ещё держишь её за руку и тихо улыбаешься.',
    },
    {
      id: 'c3_confess_2',
      speaker: 'Ты',
      portraitKey: 'portrait_protagonist_ch03',
      text: 'Айла… ты будешь со мной встречаться?',
    },
    {
      id: 'c3_confess_3',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch03',
      text: '…Да. Конечно да.',
    },
    {
      id: 'c3_confess_4',
      style: 'thought',
      speaker: 'Мысли',
      portraitKey: 'portrait_protagonist_ch03',
      text: '7 декабря. Две лестницы вверх когда-то всё начали — а сегодня на четвёртом этаже Park Bulvar началась наша настоящая история.',
    },
  ],
  finale: {
    kicker: '7 ДЕКАБРЯ • PARK BULVAR • PARK CINEMA',
    title: 'TWO FLOORS UP',
    subtitle: 'КОНЕЦ ГЛАВЫ 03 — ТЕПЕРЬ МЫ ВМЕСТЕ',
    replayBtn: 'ПЕРЕИГРАТЬ ГЛАВУ 03',
    menuBtn: 'В ГЛАВНОЕ МЕНЮ',
  },
};
