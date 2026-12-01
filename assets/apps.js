/* Курстар сайтына қосылған сервистер (бөлек сайттар/қосымшалар) — бір жерде.
 * Жаңа сервис қосу үшін осы тізімге бір жол жазу жеткілікті:
 *   student — студенттер сайтының мәзіріндегі сілтеме (жоқ болса — көрсетілмейді)
 *   teacher — оқытушы панеліндегі басқару сілтемесі (жоқ болса — көрсетілмейді)
 */
export const APPS = [
  {
    id: 'ustazai',
    name: 'AI көмекші',
    mark: '✦',
    icon: 'sparkles',
    tone: 'cyan',
    student: '/tools/ustazai/',
  },
  {
    id: 'jarys',
    name: 'Жарыстар',
    mark: '🏆',
    icon: 'trophy',
    tone: 'amber',
    desc: 'Спорт жарыстары: тіркелу, кесте, нәтижелер',
    student: 'https://jarys.bakytzhanovbeket02.workers.dev/',
    teacher: 'https://jarys.bakytzhanovbeket02.workers.dev/admin',
    teacherName: 'Жарыстар панелі',
  },
];

/** Сыртқы сайт па (жаңа қойындыда ашу үшін емес — тек белгі үшін) */
export const isExternal = (href) => /^https?:\/\//.test(href) && !href.startsWith(location.origin);
