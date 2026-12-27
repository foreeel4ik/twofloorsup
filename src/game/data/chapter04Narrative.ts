import type { DialogueLine } from './narrative';

export interface Chapter04Narrative {
  titleMain: string;
  titleSub: string;
  zones: {
    winterWalk: string;
    anticafeRevisit: string;
    winterStairwell: string;
  };
  walkBanners: {
    start: string;
    mid: string;
    end: string;
  };
  walkStartLines: DialogueLine[];
  walkMidLines: DialogueLine[];
  walkArriveAnticafeLines: DialogueLine[];
  anticafeIntroLines: DialogueLine[];
  anticafeCorridorPrompt: string;
  anticafeFriendsLines: {
    boni: DialogueLine[];
    rafa: DialogueLine[];
  };
  anticafeCorridorBeforeKiss: DialogueLine[];
  anticafeCorridorKissModal: {
    kicker: string;
    caption: string;
    subcaption: string;
    buttonLabel: string;
  };
  anticafeAfterKissLines: DialogueLine[];
  morningMontageCards: { title: string; sub: string }[];
  stairwellIntroLines: DialogueLine[];
  stairwellPrompts: {
    sitTogether: string;
    backpacks: string;
    window: string;
    radiator: string;
  };
  stairwellInspect: {
    backpacks: DialogueLine[];
    window: DialogueLine[];
    radiator: DialogueLine[];
  };
  stairwellBeforeMinigame: DialogueLine[];
  stairwellCozyLines: DialogueLine[];
  stairwellSleepModal: {
    kicker: string;
    caption: string;
    subcaption: string;
    buttonLabel: string;
  };
  stairwellEndingLines: DialogueLine[];
  finale: {
    kicker: string;
    title: string;
    subtitle: string;
    replayBtn: string;
    menuBtn: string;
  };
}

export const CHAPTER_04_NARRATIVE: Chapter04Narrative = {
  titleMain: 'ГЛАВА 04 — НАША ЗИМА',
  titleSub: 'ПРОГУЛКИ • ТО САМОЕ АНТИКАФЕ • УТРЕННИЙ ПОДЪЕЗД',
  zones: {
    winterWalk: 'ЗИМА • МНОГО-МНОГО ПРОГУЛОК ВМЕСТЕ',
    anticafeRevisit: 'ТО САМОЕ АНТИКАФЕ • ВЫЙДИ В КОРИДОР ПОСЛЕ РЕСЕПШЕНА ↓',
    winterStairwell: 'ЗИМНЕЕ УТРО • НАШ ПОДЪЕЗД (ПРОГУЛИВАЕМ ШКОЛУ)',
  },
  walkBanners: {
    start: 'ДЕКАБРЬ — ЯНВАРЬ • ГУЛЯЕМ ПОЧТИ КАЖДЫЙ ДЕНЬ',
    mid: 'ХОЛОДНЫЙ ВЕЧЕР, ТЁПЛЫЕ РУКИ',
    end: 'СНОВА НА СХОДКУ — ДВА ЭТАЖА ВВЕРХ',
  },
  walkStartLines: [
    {
      id: 'c4_walk_1',
      style: 'thought',
      speaker: 'Мысли',
      portraitKey: 'portrait_protagonist_ch04',
      text: 'После того вечера в Park Cinema всё изменилось. Мы стали выходить гулять просто бесконечно — снова и снова, почти каждый день.',
    },
    {
      id: 'c4_walk_2',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch04',
      text: 'Брр, ветер сегодня ледяной! Держи меня за руку, а то я сейчас улечу…',
    },
    {
      id: 'c4_walk_3',
      speaker: 'Ты',
      portraitKey: 'portrait_protagonist_ch04',
      text: 'Иди ближе. Прогуляемся ещё немного — а потом зайдём к ребятам на сходку, в то самое антикафе!',
    },
  ],
  walkMidLines: [
    {
      id: 'c4_walk_mid_1',
      style: 'narration',
      text: 'Десятки прогулок слились в один большой тёплый вечер: фонари, смех, замёрзшие носы и ощущение, что времени всегда мало.',
    },
    {
      id: 'c4_walk_mid_2',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch04',
      text: 'Помнишь, как ты впервые поднимался сюда на второй этаж? А теперь идём туда уже вдвоём.',
    },
  ],
  walkArriveAnticafeLines: [
    {
      id: 'c4_walk_arr_1',
      style: 'narration',
      text: 'Знакомая дверь с табличкой «2F». Два этажа вверх — и вы снова на сходке в том самом антикафе.',
    },
  ],
  anticafeIntroLines: [
    {
      id: 'c4_ac_1',
      style: 'narration',
      text: 'В основной комнате снова шумно и весело — вся компания собралась за столами.',
    },
    {
      id: 'c4_ac_2',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch04',
      text: 'Слушай, тут так шумно… пойдём на минутку выйдем в коридор после ресепшена?',
    },
    {
      id: 'c4_ac_3',
      speaker: 'Ты',
      portraitKey: 'portrait_protagonist_ch04',
      text: 'Пойдём. Выходим в коридор с окнами — там наверняка никого нет.',
    },
  ],
  anticafeCorridorPrompt: '[E] УЕДИНИТЬСЯ В КОРИДОРЕ',
  anticafeFriendsLines: {
    boni: [
      {
        id: 'c4_ac_boni',
        speaker: 'Бони',
        portraitKey: 'portrait_boni',
        text: 'О, наши голубки снова в антикафе! Вы там только в коридоре надолго не пропадайте, ахах!',
      },
    ],
    rafa: [
      {
        id: 'c4_ac_rafa',
        speaker: 'Рафа',
        portraitKey: 'portrait_rafa',
        text: 'Я всё вижу, брат! Ну ладно, идите уже, я прикрою!',
      },
    ],
  },
  anticafeCorridorBeforeKiss: [
    {
      id: 'c4_corr_1',
      style: 'narration',
      text: 'Вы выходите в знакомый коридор сразу после ресепшена. За окнами вечерний город, из комнаты доносится приглушённый смех ребят…',
    },
    {
      id: 'c4_corr_2',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch04',
      text: 'Подожди… а вдруг сейчас кто-то с ресепшена выйдет или из комнаты заглянет?',
    },
    {
      id: 'c4_corr_3',
      speaker: 'Ты',
      portraitKey: 'portrait_protagonist_ch04',
      text: 'Да никого нету тут, видишь.',
    },
  ],
  anticafeCorridorKissModal: {
    kicker: 'ТО САМОЕ АНТИКАФЕ • КОРИДОР ПОСЛЕ РЕСЕПШЕНА',
    caption: '«ДА НИКОГО НЕТУ ТУТ, ВИДИШЬ»',
    subcaption: 'Тот самый второй этаж, где вы впервые встретились — только теперь в этом коридоре всё иначе.',
    buttonLabel: 'ПРОДОЛЖИТЬ',
  },
  anticafeAfterKissLines: [
    {
      id: 'c4_corr_after_1',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch04',
      text: 'Ладно… и правда никого. Только давай не палиться, а то Рафа снова на всё антикафе закричит, хаха.',
    },
    {
      id: 'c4_corr_after_2',
      style: 'thought',
      speaker: 'Мысли',
      portraitKey: 'portrait_protagonist_ch04',
      text: 'Но самые тёплые воспоминания той зимы ждали нас не вечером — а каждое холодное утро…',
    },
  ],
  morningMontageCards: [
    {
      title: '08:15 УТРА • ЗИМА',
      sub: 'КАЖДЫЙ ДЕНЬ МЫ ПРОГУЛИВАЛИ ШКОЛУ…',
    },
    {
      title: 'НА УЛИЦЕ МОРОЗ',
      sub: 'ПОЭТОМУ МЫ СИДЕЛИ ВДВОЁМ В ПОДЪЕЗДЕ',
    },
  ],
  stairwellIntroLines: [
    {
      id: 'c4_st_1',
      style: 'thought',
      speaker: 'Мысли',
      portraitKey: 'portrait_protagonist_ch04',
      text: 'Восемь утра. Первый урок уже идёт, а мы снова с рюкзаками — в нашем тёплом подъезде, потому что на улице жуткий холод.',
    },
    {
      id: 'c4_st_2',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch04',
      text: 'Фух, на улице вообще невозможно стоять… садись сюда, ближе к батарее! Греться будем.',
    },
  ],
  stairwellPrompts: {
    sitTogether: '[E] СЕСТЬ С АЙЛОЙ У БАТАРЕИ',
    backpacks: '[E] ШКОЛЬНЫЕ РЮКЗАКИ',
    window: '[E] ХОЛОДНОЕ ОКНО',
    radiator: '[E] ТЁПЛАЯ БАТАРЕЯ',
  },
  stairwellInspect: {
    backpacks: [
      {
        id: 'c4_st_bp',
        style: 'thought',
        speaker: 'Мысли',
        portraitKey: 'portrait_protagonist_ch04',
        text: 'Два школьных рюкзака сиротливо стоят у стены. Математика и физика сегодня точно обойдутся без нас.',
      },
    ],
    window: [
      {
        id: 'c4_st_win',
        style: 'thought',
        speaker: 'Мысли',
        portraitKey: 'portrait_protagonist_ch04',
        text: 'За замёрзшим стеклом серое зимнее утро и ледяной ветер. А здесь внутри — тихо и уютно.',
      },
    ],
    radiator: [
      {
        id: 'c4_st_rad',
        style: 'thought',
        speaker: 'Мысли',
        portraitKey: 'portrait_protagonist_ch04',
        text: 'Старая чугунная батарея еле тёплая, но вдвоём в обнимку всё равно теплее в десять раз.',
      },
    ],
  },
  stairwellBeforeMinigame: [
    {
      id: 'c4_st_pre_mg_1',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch04',
      text: 'Брр, из-под входной двери дует! Обними меня покрепче — давай согреваться, пока никто не ходит!',
    },
  ],
  stairwellCozyLines: [
    {
      id: 'c4_st_cozy_1',
      style: 'narration',
      text: 'Становится совсем тепло и тихо. Вы сидите на ступеньках, обнимаетесь, тихо целуетесь, разговариваете шёпотом…',
    },
    {
      id: 'c4_st_cozy_2',
      speaker: 'Айла',
      portraitKey: 'portrait_girlfriend_ch04',
      text: 'Я так не выспалась сегодня… можно я на пять минуток голову тебе на плечо положу?',
    },
    {
      id: 'c4_st_cozy_3',
      speaker: 'Ты',
      portraitKey: 'portrait_protagonist_ch04',
      text: 'Конечно. Спи спокойно, я никуда не ухожу.',
    },
  ],
  stairwellSleepModal: {
    kicker: 'ЗИМНЕЕ УТРО • НАШ ПОДЪЕЗД • 09:10',
    caption: 'СПАЛИ ПРЯМО В ПОДЪЕЗДЕ',
    subcaption: 'За окном мороз, в школе идут уроки — а вы обнялись, согрелись и уснули друг у друга на плече.',
    buttonLabel: 'ПРОДОЛЖИТЬ',
  },
  stairwellEndingLines: [
    {
      id: 'c4_st_end_1',
      style: 'thought',
      speaker: 'Мысли',
      portraitKey: 'portrait_protagonist_ch04',
      text: 'Кто бы мог подумать, что обычный холодный подъезд станет самым тёплым местом этой зимы.',
    },
    {
      id: 'c4_st_end_2',
      style: 'thought',
      speaker: 'Мысли',
      portraitKey: 'portrait_protagonist_ch04',
      text: 'И каждое утро, когда мы прогуливали школу, обнимались, целовались и засыпали там вдвоём — было лучше любого кино.',
    },
  ],
  finale: {
    kicker: 'ЗИМА • ПРОГУЛКИ • АНТИКАФЕ • ПОДЪЕЗД',
    title: 'TWO FLOORS UP',
    subtitle: 'КОНЕЦ ГЛАВЫ 04 — ПРОДОЛЖЕНИЕ СЛЕДУЕТ…',
    replayBtn: 'ПЕРЕИГРАТЬ ГЛАВУ 04',
    menuBtn: 'В ГЛАВНОЕ МЕНЮ',
  },
};
