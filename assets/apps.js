/* Курстар сайтына қосылған сервистер (бөлек сайттар/қосымшалар) — бір жерде.
 * Жаңа сервис қосу үшін осы тізімге бір жол жазу жеткілікті:
 *   student — студенттер сайтының мәзіріндегі сілтеме (жоқ болса — көрсетілмейді)
 *   teacher — оқытушы панеліндегі басқару сілтемесі (жоқ болса — көрсетілмейді)
 *   studentName — студенттер мәзіріндегі атауы, name-нен өзгеше болса
 */
export const APPS = [
  {
    id: 'ustazai',
    name: 'ЖИ көмекші',
    studentName: 'ЖИ көмекші (ақылы)',
    mark: '✦',
    icon: 'sparkles',
    tone: 'cyan',
    desc: 'ҚМЖ, презентация, тест және сыныптағы ойындар',
    student: '/tools/ustazai/',
    teacher: '/tools/ustazai/',
  },
  {
    id: 'jarys',
    name: 'Жарыстар',
    mark: '🏆',
    icon: 'trophy',
    tone: 'amber',
    desc: 'Спорт жарыстары: тіркелу, кесте, нәтижелер',
    student: 'https://jarys.bbkz.workers.dev/',
    teacher: 'https://jarys.bbkz.workers.dev/admin',
    teacherName: 'Жарыстар панелі',
  },
];

/** Сыртқы сайт па (жаңа қойындыда ашу үшін емес — тек белгі үшін) */
export const isExternal = (href) => /^https?:\/\//.test(href) && !href.startsWith(location.origin);
