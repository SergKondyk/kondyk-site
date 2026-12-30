// Надписи интерфейса на двух языках. Тексты страниц — в content/ (русские) и content/en/ (английские).
// Новая надпись = одинаковый ключ в ru и en.
const lcfirst = s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;

export const dict = {
  ru: {
    locale: 'ru_RU', country: 'RU',
    // неразрывный пробел после коротких предлогов и союзов — чтобы не висели в конце строки
    nbsp: /(^|[\s(«])(в|во|и|а|с|со|к|ко|о|об|у|по|на|за|из|от|до|не|но|для|без|под|над|при|про|что|как|или|ни)\s/gi,
    switch_label: 'Английская версия',
    nav_label: 'Основное меню', menu_label: 'Меню', menu_open: 'Открыть меню',
    home: 'Главная', work: 'Работы', lab: 'Лаборатория', about: 'Обо мне', contact: 'Контакты',
    who: (name, role) => `${name} — ${role}.`,
    get_in_touch: 'Связаться', telegram_hint: 'Быстрее всего',
    mail: 'Почта', phone: 'Телефон', copy: 'Копировать',
    menu_contacts: ['telegram', 'mail', 'phone', 'instagram'],
    footer_contacts: ['mail', 'phone', 'telegram', 'instagram'],
    ask_via: 'telegram', ask_prefill: 'Привет! Есть задача: ', footer_ask: 'Есть задача? Напишите →',
    video: 'Видео', close: 'Закрыть', status: 'Идёт рендер. Можно писать — отвечу между кадрами.',
    frame: 'кадр', ph_video: 'Видео 9:16<br>заглушка', ph_photo: 'Фото процесса<br>заглушка',
    showreel: 'Шоурил', showreel_label: 'Тизер шоурила — смотреть', intro: 'О себе',
    filters_label: 'Фильтр работ', filter_all: 'Все',
    watch: 'Смотреть', watch_film: 'Смотреть ролик', film_frame: 'Кадр из ролика',
    frames: 'кадры', carousel_label: 'Карусель: листайте вбок', archive: 'архив',
    model: '3D-модель', model_hint: 'Крутите мышкой',
    case_title: 'кейс', adults_only: 'Только для совершеннолетних', all_work: '← Все работы',
    credits: 'Кредиты', team: 'Команда', client_side: 'Со стороны клиента', next_case: 'Следующий кейс',
    lab_title: 'лаборатория', back_lab: '← Лаборатория', experiment: 'Эксперимент №', open: 'открыть ↗',
    watch_instagram: 'Смотреть в Instagram ↗', how_made: 'Как делал', more_lab: 'Ещё в лаборатории', all_lab: 'Все →',
    nf_title: 'Страница не найдена', nf_1: 'Такой страницы нет.', nf_2: 'Возможно, кейс переехал.', nf_home: 'На главную →', nf_work: 'Все работы →',
    knows: ['видеопрезентации', 'онбординг', 'моушн-дизайн', '3D-анимация', 'интерфейсы', 'интерактивные стенды', 'видеосъёмка'],
    alternate_name: 'Sergey Kondyk',
    clients: 'Клиенты', site: 'Сайт', city: 'Город', other_version: 'Английская версия'
  },
  en: {
    locale: 'en_US', country: 'EE',
    nbsp: /(^|[\s(“])(a|an|the|I)\s/gi,
    switch_label: 'Russian version',
    nav_label: 'Main menu', menu_label: 'Menu', menu_open: 'Open menu',
    home: 'Home', work: 'Work', lab: 'Lab', about: 'About', contact: 'Contact',
    who: (name, role) => `${name}, ${lcfirst(role)}.`,
    get_in_touch: 'Get in touch', telegram_hint: 'The fastest way',
    mail: 'Email', phone: 'Phone', copy: 'Copy',
    menu_contacts: ['mail', 'telegram', 'phone', 'instagram', 'linkedin'],
    footer_contacts: ['mail', 'telegram', 'phone', 'instagram', 'linkedin'],
    ask_via: 'mail', ask_prefill: '', footer_ask: 'Have a project? Write to me →',
    video: 'Video', close: 'Close', status: 'Rendering. Write to me, I will reply between frames.',
    frame: 'frame', ph_video: 'Video 9:16<br>placeholder', ph_photo: 'Process photo<br>placeholder',
    showreel: 'Showreel', showreel_label: 'Showreel teaser, watch', intro: 'Intro',
    filters_label: 'Filter work', filter_all: 'All',
    watch: 'Watch', watch_film: 'Watch the film', film_frame: 'Frame from the film',
    frames: 'frames', carousel_label: 'Carousel: swipe sideways', archive: 'archive',
    model: '3D model', model_hint: 'Drag to rotate',
    case_title: 'case study', adults_only: 'Adults only', all_work: '← All work',
    credits: 'Credits', team: 'Team', client_side: 'Client side', next_case: 'Next case',
    lab_title: 'lab', back_lab: '← Lab', experiment: 'Experiment No.', open: 'open ↗',
    watch_instagram: 'Watch on Instagram ↗', how_made: 'How it was made', more_lab: 'More from the lab', all_lab: 'All →',
    nf_title: 'Page not found', nf_1: 'There is no such page.', nf_2: 'The case may have moved.', nf_home: 'Home →', nf_work: 'All work →',
    knows: ['art direction', 'motion graphics', 'films', '3D animation', 'interactive exhibits', 'interfaces'],
    alternate_name: '',
    clients: 'Clients', site: 'Website', city: 'City', other_version: 'Russian version'
  }
};
