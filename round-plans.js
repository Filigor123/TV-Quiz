// Explicit, per-quiz finales. Short sets are pilots, never padded with repeats.
(() => {
  'use strict';
  const choice = (id, text, answers, explanation, source) => ({id, text, answers, correct: 0, explanation, source});
  const number = (id, text, value, explanation) => ({id, text, correctValue: String(value), answerMode: 'number', unit: '', explanation});
  const music = [
    choice('final-rock-1', 'Подсказки: братья Лиам и Ноэл Галлахеры, альбом Definitely Maybe. Назовите группу.', ['Oasis','Blur','Radiohead','Pulp'], 'Definitely Maybe — дебютный альбом Oasis; в группе играли братья Галлахеры.', 'https://www.oasisinet.com/the-story/'),
    choice('final-rock-2', 'Подсказки: Фредди Меркьюри, Брайан Мэй и выступление на Live Aid. Какая это группа?', ['Queen','The Beatles','Pink Floyd','The Who'], 'Меркьюри и Мэй — участники Queen, выступившей на Live Aid в 1985 году.', 'https://www.queenonline.com/queen')
  ];
  const queen = [
    choice('final-queen-1', 'На полке нужен альбом Queen с Bohemian Rhapsody и Love of My Life. Какой выбрать?', ['A Night at the Opera','News of the World','The Game','The Miracle'], 'Обе песни входят в A Night at the Opera.', 'https://store-us.queenonline.com/products/a-night-at-the-opera-50th-anniversary-edition'),
    choice('final-queen-2', 'Ищем участника Queen: гитарист, вместе с отцом построил Red Special. Кто это?', ['Брайан Мэй','Роджер Тейлор','Джон Дикон','Фредди Меркьюри'], 'Red Special — гитара Брайана Мэя.', 'https://brianmay.com/brian-news/2020/10/how-the-red-special-got-its-name/')
  ];
  const pop = [
    choice('final-pop-1', 'Подсказки: шведский квартет и победа на Евровидении с Waterloo. Кто это?', ['ABBA','a-ha','Ace of Base','Roxette'], 'ABBA победили на Евровидении 1974 года с Waterloo.', 'https://abbasite.com/story/'),
    choice('final-pop-2', 'Ищем исполнительницу: альбом 21, песни Rolling in the Deep и Someone Like You. Кто это?', ['Адель','Эми Уайнхаус','Мадонна','Шакира'], 'Эти песни входят в альбом 21 Адель.', 'https://www.adele.com/')
  ];
  const cinema = [
    choice('final-film-1', 'Герой ищет древний ковчег, носит шляпу и пользуется кнутом. Кто это?', ['Индиана Джонс','Люк Скайуокер','Шерлок Холмс','Джеймс Бонд'], 'Археолог Индиана Джонс — герой «В поисках утраченного ковчега».', 'https://www.lucasfilm.com/productions/raiders-of-the-lost-ark/'),
    choice('final-film-2', 'Контрабандист летает с Чубаккой на «Тысячелетнем соколе». Назовите героя.', ['Хан Соло','Оби-Ван Кеноби','Дарт Вейдер','Лэндо Калриссиан'], 'Хан Соло и Чубакка — экипаж «Тысячелетнего сокола».', 'https://www.starwars.com/databank/han-solo')
  ];
  const soviet = [
    choice('final-soviet-1', 'Студент работает на стройке, готовится к экзамену и охраняет склад. Как зовут героя трёх новелл?', ['Шурик','Гоша','Деточкин','Остап Бендер'], 'Это три новеллы фильма «Операция „Ы“ и другие приключения Шурика».', 'https://www.mosfilm.ru/cinema/films/operatsiya-y-i-drugie-priklyucheniya-shurika/'),
    choice('final-soviet-2', 'Управдом оказывается в XVI веке, а царь — в квартире изобретателя. Назовите фильм.', ['Иван Васильевич меняет профессию','Джентльмены удачи','Берегись автомобиля','Служебный роман'], 'Машина времени меняет местами управдома и Ивана Грозного.', 'https://www.mosfilm.ru/cinema/films/ivan-vasilevich-menyaet-professiyu/')
  ];
  const auto = [
    {id:'final-auto-1',text:'У четырёхтактного двигателя рабочий цикл включает впуск, сжатие, рабочий ход и выпуск.',answers:['Правда','Вымысел'],correct:0,explanation:'Четыре такта — впуск, сжатие, рабочий ход и выпуск.',source:'https://global.honda/en/technical-review/PDF/026-2/Vol.26-2e.pdf'},
    {id:'final-auto-2',text:'В обозначении полного привода 4×4 второе число означает число передач коробки.',answers:['Правда','Вымысел'],correct:1,explanation:'Второе число обозначает число ведущих колёс, а не передач.',source:'https://www.jeep.com/4x4/faq-and-glossary.html'}
  ];
  const geography = [
    number('final-geo-1','На карте масштаба 1:100 000 маршрут занимает 7 см. Сколько это километров?',7,'1 см соответствует 1 км; 7 см — 7 км.'),
    number('final-geo-2','Путешественник идёт 3 часа со скоростью 4 км/ч. Сколько километров он пройдёт?',12,'Расстояние равно скорости, умноженной на время: 4 × 3 = 12 км.')
  ];
  const space = [
    number('final-space-1','Учебная модель: сигнал идёт со скоростью 300 000 км/с. Сколько секунд нужно на 900 000 км?',3,'900 000 / 300 000 = 3 секунды. Используется указанная в условии модель.'),
    number('final-space-2','Учебная орбита: аппарат совершает оборот за 90 минут. Сколько полных оборотов займут 9 часов?',6,'9 часов — 540 минут; 540 / 90 = 6 оборотов.')
  ];
  const physics = [
    number('final-physics-1','Поезд движется равномерно со скоростью 20 м/с. Сколько метров он пройдёт за 15 секунд?',300,'20 × 15 = 300 метров.'),
    number('final-physics-2','Лампа мощностью 60 Вт работает 5 часов. Сколько ватт-часов энергии она потребит?',300,'60 Вт × 5 ч = 300 Вт·ч.')
  ];
  const logic = [
    number('final-logic-1','В турнире 6 игроков. Каждый играет с каждым ровно один раз. Сколько всего игр?',15,'6 × 5 / 2 = 15 пар.'),
    number('final-logic-2','Код состоит из трёх цифр от 0 до 9, повторы и ведущий ноль разрешены. Сколько разных кодов?',1000,'Для каждого разряда 10 вариантов: 10³ = 1000.')
  ];
  const finales = {};
  const extra=window.QUIZ_FINALE_EXTRAS;
  for(const [name,bank] of Object.entries({music,queen,pop,cinema,soviet,auto,geography,space,physics,logic}))bank.push(...extra[name]);
  const register = (ids, title, type, questions, requireMedia = false) => ids.forEach(id => {
    finales[id] = {title, type, questions, requireMedia};
  });
  register(['rock-legends','music-groups'], 'Группа по подсказкам', 'choice', music);
  register(['queen-story'], 'Досье Queen', 'choice', queen);
  register(['pop-hits','music-hits'], 'Музыкальные подсказки', 'choice', [...pop, ...window.QUIZ_LICENSED_AUDIO], true);
  register(['screen-worlds','big-cinema','film-cinema'], 'Герой в ситуации', 'choice', [...cinema, ...window.QUIZ_LICENSED_VIDEO], true);
  register(['film-makers'], 'Герой в ситуации', 'choice', cinema);
  register(['soviet-cinema'], 'Узнай сюжет', 'choice', soviet);
  register(['auto-cars','auto-engine'], 'Автомифы: правда или вымысел', 'true-false', auto);
  register(['world-travel','geo-globe','geo-mountains'], 'Маршрут в числах', 'closest', geography);
  register(['space-discoveries','science-space'], 'Космический расчёт', 'closest', space);
  register(['science-atom'], 'Физика в числах', 'closest', physics);
  register(['visual-logic','logic-numbers'], 'Числовая логика', 'closest', logic);
  // Reserve these facts for the finale instead of asking the same relationship twice.
  finales['queen-story'].excludeTexts = [
    'Как называется альбом Queen с песней «Bohemian Rhapsody»?',
    'Как называется знаменитая самодельная гитара Брайана Мэя?'
  ];
  finales['soviet-cinema'].excludeTexts = ['Какое устройство построил инженер Шурик Тимофеев в фильме «Иван Васильевич меняет профессию»?'];
  for (const id of ['rock-legends','music-groups']) finales[id].excludeTexts = [
    'Какую группу называют «ливерпульской четвёркой»?',
    'Какая группа выпустила альбом «The Dark Side of the Moon»?',
    'Какая группа выпустила «Smells Like Teen Spirit»?',
  ];
  for (const id of ['pop-hits','music-hits']) finales[id].excludeTexts = ['Какой певец известен альбомом Purple Rain?'];

  const freeText = (question, acceptableAnswers = []) => {
    const {answers, correct, ...prompt} = question;
    return {...prompt, type:'free-text', correctAnswer:answers[correct], acceptableAnswers};
  };
  const written = (id, text, correctAnswer, acceptableAnswers, explanation, media) =>
    ({id,type:'free-text',text,correctAnswer,acceptableAnswers,explanation,media});
  const photo = (file, alt) => ({type:'image',src:'assets/licensed/'+file+'.webp',alt});
  const audition = (id, text, correctAnswer, acceptableAnswers, explanation, endSeconds = 4.8) => ({
    id, type:'free-text', format:'listening', text, correctAnswer, acceptableAnswers, explanation,
    media:{type:'audio', src:'assets/quiz-media/'+id+'.wav', endSeconds}
  });
  const rockAuditions = [
    audition('rock-riff', 'Послушай фрагмент. Как называется короткий гитарный мотив, который повторяется?', 'Рифф', ['Гитарный рифф','Riff'], 'Такой повторяющийся мотив называют риффом. Для задания записан оригинальный синтезированный фрагмент.'),
    {id:'cool-rock-bass',type:'free-text',text:'Какой струнный инструмент ведёт низкий повторяющийся рисунок в рок-фрагменте?',
      correctAnswer:'Бас-гитара',acceptableAnswers:['Бас','Басгитара','Bass','Bass guitar'],
      explanation:'Во вступлении Cool Rock низкий повторяющийся рисунок играет бас-гитара. Запись Кевина Маклауда.',
      media:{type:'audio',src:'assets/licensed/rock-01.mp3',endSeconds:8}},
    audition('rock-count', 'Сколько ударов в каждой группе: один низкий акцент и следующие за ним высокие удары?', '3', ['Три','Три удара'], 'После низкого акцента звучат два высоких удара, всего три.'),
    audition('rock-backbeat', 'Низкий и высокий удар чередуются. Напиши номер первой высокой доли при счёте «раз, два, три, четыре».', '2', ['Два','Вторая','Вторая доля'], 'Первый высокий удар приходится на вторую долю, следующий — на четвёртую.')
  ];
  const rockGuitar = {
    id:'rock-contagion-guitar', type:'free-text', format:'listening',
    text:'Послушай вступление. Поверх фоновых звуков появляется мелодия с тянущимися и скользящими нотами. Какой струнный инструмент её играет?',
    correctAnswer:'Электрогитара', acceptableAnswers:['Электрическая гитара','Гитара','Electric guitar','Guitar'],
    explanation:'Мелодию во вступлении Contagion Скотта Бакли играет электрогитара.',
    source:'media-credits.html', media:{type:'audio',src:'assets/licensed/rock-02.mp3',endSeconds:12}
  };
  const rockSongIntro = {
    id:'rock-rising-sun-intro', type:'free-text', format:'song-intro',
    text:'Узнай песню по вступлению. Подсказка: в 1960-х эту народную песню сделали рок-хитом The Animals.',
    correctAnswer:'House of the Rising Sun',
    acceptableAnswers:['The House of the Rising Sun','House of Rising Sun','Дом восходящего солнца','Дом восходящего солнышка','Дом восходящего солнца The Animals'],
    explanation:'Это House of the Rising Sun в исполнении Holizna. The Animals записали свою версию этой народной песни в 1964 году.',
    source:'media-credits.html', media:{type:'audio',src:'assets/licensed/rock-03.mp3',endSeconds:14}
  };
  const rockPerformance = {
    id:'rock-live-violin', type:'free-text', format:'concert',
    text:'В кадре рок-группа Mortaz. Какой смычковый инструмент держит музыкант справа, у плеча?',
    correctAnswer:'Скрипка', acceptableAnswers:['Скрипку','Violin','Fiddle'],
    explanation:'Справа музыкант держит скрипку. Это концертная съёмка исполнения Back to the Nature группой Mortaz.',
    source:'media-credits.html', media:{type:'video',src:'assets/licensed/v04.mp4',endSeconds:9}
  };
  const eltonByVideo = {
    id:'music-elton-video', type:'free-text', format:'performer',
    text:'Посмотри видео. Как зовут британского музыканта в тёмных очках слева?',
    correctAnswer:'Элтон Джон', acceptableAnswers:['Elton John','Елтон Джон','Элтон','Сэр Элтон Джон'],
    explanation:'Слева — Элтон Джон на благотворительном вечере перед церемонией «Оскар» в 2016 году. Справа — Дэвид Ферниш.',
    source:'media-credits.html', media:{type:'video',src:'assets/licensed/v05.mp4',endSeconds:6}
  };
  const mariahByVideo = {
    id:'music-mariah-video', type:'free-text', format:'performer',
    text:'Назови певицу в кадре. Подсказка: она записала свой рождественский хит для альбома Merry Christmas.',
    correctAnswer:'Мэрайя Кэри', acceptableAnswers:['Mariah Carey','Мэрайа Кэри','Мэрайя Кери','Марайя Кэри','Мерайя Кэри'],
    explanation:'Это Мэрайя Кэри. Её песня All I Want for Christmas Is You вошла в альбом Merry Christmas.',
    source:'media-credits.html', media:{type:'video',src:'assets/licensed/v06.mp4',endSeconds:6}
  };
  const rockTitle = {
    id:'rock-title', type:'free-text', format:'song', text:'Группа Nirvana, альбом Nevermind. Как называется первый сингл с этой пластинки?',
    correctAnswer:'Smells Like Teen Spirit', acceptableAnswers:['Смеллс лайк тин спирит'],
    explanation:'Smells Like Teen Spirit открывает Nevermind и вышла первым синглом альбома.',
    source:'https://www.nirvana.com/'
  };
  const rockGroup = {...freeText(music[0], ['Оазис']), id:'rock-group-writing', format:'artist'};
  const variedRockFinal = {
    ...finales['rock-legends'], title:'На слух, по песне и по концертному кадру', type:'free-text',
    requiredFormats:['song-intro','artist','performer','listening','concert'],
    questions:[rockSongIntro, rockGroup, eltonByVideo, rockGuitar, rockPerformance, rockTitle, ...finales['rock-legends'].questions
      .filter(q=>q.id!==music[0].id&&q.id!=='rock-4')
      .map(q=>freeText(q, ({
        'final-rock-2':['Куин','Квин'], 'rock-3':['Beatles','Битлз','Битлс','Битлз группа','The Битлз'],
        'rock-5':['Пинк Флойд'], 'rock-6':['ACDC','Эй Си Ди Си'], 'rock-7':['Ху','Зе Ху'],
        'rock-8':['Лед Зеппелин','Лед Зеппелинн'], 'rock-9':['Doors','Дорз','Дорс','Зе Дорз'],
        'rock-10':['Блэк Саббат','Блэк Саббатх','Блэк Сэббэт'], 'rock-11':['Дип Пёрпл'],
        'rock-12':['Police','Полис','Зе Полис']
      })[q.id]||[]))]
  };

  const eliseByEar = {
    id:'music-elise-intro',type:'free-text',text:'Послушай вступление. Как называется эта пьеса Бетховена?',
    correctAnswer:'К Элизе',acceptableAnswers:['Для Элизы','Элизе','Für Elise','Fur Elise','For Elise','Багатель ля минор'],
    explanation:'Это «К Элизе», багатель ля минор WoO 59. Исполняет V. Gao.',
    source:'media-credits.html',media:{type:'audio',src:'assets/licensed/a03.mp3',endSeconds:9}
  };
  const balletByEar = {
    id:'music-nutcracker-celesta',type:'free-text',text:'Из какого балета Чайковского этот танец с узнаваемым звучанием челесты?',
    correctAnswer:'Щелкунчик',acceptableAnswers:['Балет Щелкунчик','The Nutcracker','Nutcracker'],
    explanation:'Танец Феи Драже звучит в балете «Щелкунчик». В игре используется аранжировка Кевина Маклауда.',
    source:'media-credits.html',media:{type:'audio',src:'assets/licensed/a04.mp3',endSeconds:12}
  };
  const musicActivities = {
    'rock-legends': {title:'Рок на слух', practice:rockAuditions, finale:variedRockFinal},
    'queen-story': {
      title:'Подбери запись к выпуску',
      practice:[
        {...freeText(queen.find(q=>q.id==='queen-4'), ['Ньюс оф зе уорлд']), format:'release'},
        {...freeText(queen.find(q=>q.id==='queen-10'), ['Зе Уоркс']), format:'release'}
      ],
      formats:{'final-queen-2':'person','queen-8':'live-release','queen-11':'soundtrack'}
    },
    'pop-hits': {
      title:'Узнай мелодию и тембр',
      practice:[eliseByEar,freeText(window.QUIZ_LICENSED_AUDIO[0], ['Укулеле сопрано','Гавайская гитара','Ukulele'])],
      formats:{[balletByEar.id]:'recording',[mariahByVideo.id]:'performer','pop-7':'album'},extra:[balletByEar,mariahByVideo]
    },
    'music-groups': {
      title:'Собери состав',
      practice:[
        freeText(music.find(q=>q.id==='rock-12'), ['Police','Полис','Зе Полис']),
        freeText(music.find(q=>q.id==='rock-7'), ['Ху','Зе Ху'])
      ],
      formats:{'rock-3':'lineup','rock-5':'cover','rock-9':'song'}
    },
    'music-hits': {
      title:'Распознай балет и тембр',
      practice:[balletByEar,freeText(window.QUIZ_LICENSED_AUDIO[1], ['Флейты','Flute'])],
      formats:{[eliseByEar.id]:'recording',[eltonByVideo.id]:'performer','pop-10':'song'},extra:[eliseByEar,eltonByVideo]
    }
  };

  const filmSequence = {
    id:'film-sequence-ring', format:'sequence',
    text:'Что происходит раньше всего по сюжету «Братства кольца»?',
    answers:['Бильбо оставляет кольцо Фродо','Фродо добирается до Ривенделла','Братство проходит через Морию','Фродо уплывает на лодке с Сэмом'],
    correct:0, explanation:'Фродо получает кольцо в Шире, ещё до путешествия.',
    source:'https://www.warnerbros.com/movies/lord-rings-fellowship-ring'
  };
  const sovietSequence = {
    id:'soviet-sequence-shurik', format:'sequence',
    text:'Какая из трёх новелл открывает «Операцию „Ы“»?',
    answers:['Напарник','Наваждение','Операция «Ы»','Операция «Трест»'],
    correct:0, explanation:'Сначала идёт «Напарник», затем «Наваждение» и «Операция „Ы“».',
    source:'https://www.mosfilm.ru/cinema/films/operatsiya-y-i-drugie-priklyucheniya-shurika/'
  };
  const filmPractice = index=>freeText(window.QUIZ_LICENSED_VIDEO[index],index===0?['Большой кролик']:['Дракончик','Маленький дракон']);
  const moonFilm = {
    id:'melies-moon-title',type:'free-text',text:'Как называется немой фильм, из которого взят этот фрагмент?',
    correctAnswer:'Путешествие на Луну',
    acceptableAnswers:['Путешествие к Луне','Le Voyage dans la Lune','A Trip to the Moon','A Voyage to the Moon'],
    explanation:'Капсула попадает в глаз Луны в немом фильме Жоржа Мельеса «Путешествие на Луну» (1902).',
    source:'media-credits.html',
    media:{type:'video',src:'assets/licensed/v03.mp4',endSeconds:11}
  };
  const sovietStill = {
    id:'protazanov-mars-title',type:'free-text',text:'Как называется этот советский немой фильм Якова Протазанова о полёте на Марс?',
    correctAnswer:'Аэлита',acceptableAnswers:['Аэлита королева Марса','Aelita','Aelita Queen of Mars'],
    explanation:'Это «Аэлита» (1924), экранизация романа Алексея Толстого. Марсианскую правительницу сыграла Юлия Солнцева.',
    source:'media-credits.html',
    media:{type:'image',src:'assets/licensed/cinema-still-01.jpg',alt:'Чёрно-белый кадр с женщиной в необычном головном уборе'}
  };
  const vertovFrame = photo('cinema-still-02','Чёрно-белый кадр с большим аппаратом и фигурой человека');
  const vertovFilm = written('vertov-film-title','Как называется документальный фильм Дзиги Вертова, который открывается этим трюком?',
    'Человек с киноаппаратом',['Человек с кино аппаратом','Man with a Movie Camera'],
    'В начале фильма «Человек с киноаппаратом» (1929) оператор с маленькой камерой появляется на огромном киноаппарате.',vertovFrame);
  const vertovTechnique = written('vertov-frame-technique','Оператор кажется крошечным рядом с аппаратом. Как называется приём, при котором два изображения совмещают в одном кадре?',
    'Наложение изображений',['Наложение','Совмещение','Совмещение изображений','Двойная экспозиция','Мультиэкспозиция','Суперимпозиция','Комбинированная съёмка'],
    'Изображение маленького оператора наложено на изображение крупного аппарата.',vertovFrame);
  const animationClue = written('animation-secret-identity','На острове злодей испытывает боевых роботов. Он собирается публично победить собственного робота и прославиться. Под каким именем он известен в «Суперсемейке»?',
    'Синдром',['Syndrome'],'Антагонист «Суперсемейки» Бадди Пайн выдаёт себя за героя по имени Синдром.');
  const missingSound = written('film-sound-offscreen','Камера показывает пустой коридор. Слышны шаги персонажа из соседней комнаты, а сам он в кадр не попадает. Как называют такой звук?',
    'Внекадровый звук',['Закадровый звук','Звук за кадром','Звук вне кадра','Внекадровый','Закадровый'],
    'Персонаж находится внутри мира фильма, но источник звука расположен вне кадра.');
  const filmActivities = {
    'screen-worlds': {title:'Узнай героя по сцене',practice:[filmPractice(0),animationClue],formats:{'licensed-v02':'scene','film-4':'appearance'},extra:[filmSequence]},
    'big-cinema': {title:'Узнай фильм и деталь кадра',practice:[moonFilm,filmPractice(1),missingSound],formats:{'licensed-v01':'scene','film-7':'scenario'},extra:[filmSequence]},
    'film-cinema': {title:'Узнай деталь сцены',practice:[filmPractice(0),moonFilm],formats:{'licensed-v02':'scene','film-9':'scenario'},extra:[filmSequence]},
    'film-makers': {title:'Разбери приём съёмки',practice:[vertovTechnique,missingSound,filmPractice(1)],formats:{'licensed-v01':'scene','film-6':'character'},extra:[filmSequence,window.QUIZ_LICENSED_VIDEO[0]]},
    'soviet-cinema': {
      title:'Узнай фильм по кадру и сюжету',
      practice:[sovietStill,vertovFilm,freeText(soviet.find(q=>q.id==='soviet-3'))],
      formats:{'final-soviet-1':'character','soviet-5':'relationship'},extra:[sovietSequence]
    }
  };
  const estimate = (question, format) => ({...question,type:'closest',format});
  const f40 = written('auto-model-photo','Назови модель Ferrari по фотографии. Подсказка: это купе выпустили к сорокалетию марки.',
    'Ferrari F40',['F40','Феррари Ф40','Ф40'],'На снимке Ferrari F40, представленная в 1987 году.',
    photo('car-01','Красное спортивное купе с клиновидным кузовом'));
  const autoTread = written('auto-wet-road','Вода остаётся между шиной и дорогой, и сцепление резко пропадает. Как называют это явление?',
    'Аквапланирование',['Гидропланирование','Аквапланирование шин'],'При аквапланировании водяная плёнка отделяет шину от дороги.');
  const autoPart = written('engine-part-diagram','Как называется выделенная деталь двигателя?', 'Поршень',
    ['Поршень двигателя','Поршень ДВС'],'Стрелка указывает на поршень: он движется в цилиндре и через шатун передаёт усилие коленвалу.',
    {type:'image',src:'assets/quiz-media/auto-i02.svg',alt:'Схема двигателя со стрелкой'});
  const autoPhoto = written('engine-part-photo','На какую деталь двигателя указывает стрелка на фотографии?', 'Шатун',
    ['Шатун двигателя','Шатун поршня'],'Шатун соединяет поршень с коленчатым валом.',
    {type:'image',src:'assets/licensed/auto-part-01.webp',alt:'Фотография двух деталей двигателя со стрелкой'});
  const autoStarter = written('engine-belt-charge','После обрыва приводного ремня зажглась лампа зарядки. Какой узел обычно перестал вращаться и заряжать аккумулятор?',
    'Генератор',['Автомобильный генератор','Генератор переменного тока'],'Ремень приводит генератор во вращение. Без него электрическая система расходует запас аккумулятора.');
  const autoDiagnosis = {...written('engine-start-diagnosis',
    'Стартер вращает двигатель, но в бензиновом моторе измеритель подтверждает отсутствие искры на всех свечах. Какую систему следует проверить первой?',
    'Зажигание',['Система зажигания','Систему зажигания'],'Проверки системы зажигания помогут найти общую причину отсутствия искры.'),format:'diagnosis'};
  const autoCapacity = estimate(number('engine-displacement','В двигателе четыре цилиндра. Рабочий объём каждого — 400 см³. Сколько кубических сантиметров составляет общий рабочий объём?',
    1600,'Четыре цилиндра по 400 см³ дают 1600 см³.'),'estimate');
  const carRange = estimate(number('car-electric-range','Электромобиль расходует 16 кВт·ч на 100 км. Доступно 48 кВт·ч. На сколько километров хватит заряда при таком расходе?',
    300,'На 48 кВт·ч можно проехать три отрезка по 100 км.'),'estimate');
  const carSpeed = {...written('car-wheel-speed','На машину поставили шины большего диаметра. Спидометр по-прежнему переводит обороты колёс в скорость по старому диаметру. При одинаковом показании реальная скорость стала выше или ниже?',
    'Выше',['Стала выше','Повысилась','Больше','Выше прежней'],'Большее колесо проходит больший путь за один оборот.'),format:'diagnosis'};
  const flag = (index, aliases=[]) => freeText(window.QUIZ_BANK_SUPPLEMENTS['geo-globe'].filter(q=>q.media)[index],aliases);
  const route = {...written('map-route-compass',
    'Старт лицом на север. Поверни направо, пройди прямо и поверни ещё раз направо. Какая сторона света теперь перед тобой?',
    'Юг',['На юг','К югу'],'Два правых поворота по 90° разворачивают тебя на юг.'),format:'route'};
  const atlas = {...choice('map-route-scale','На бумажной карте 1 см соответствует 5 км. Как обозначить масштаб?',
    ['1:500 000','1:50 000','1:5 000','1:5 000 000'],'В 5 км 500 000 сантиметров.',''),type:'choice',format:'scale'};
  const agraPhoto = photo('location-01','Большое белое здание с куполом и четырьмя башнями');
  const agraCity = written('geo-agra-city','На фотографии Тадж-Махал. В каком городе находится этот мавзолей?', 'Агра',
    ['В Агре','Agra'],'Тадж-Махал стоит на берегу реки Ямуны в Агре.',agraPhoto);
  const indiaPhoto = written('geo-india-landmark','Назови страну по знаменитому зданию на фотографии.', 'Индия',
    ['Республика Индия','India'],'Это Тадж-Махал в индийском городе Агра.',agraPhoto);
  const cityOffset = written('geo-time-east','Два города живут по UTC+2 и UTC+5. В первом городе 14:20. Какое время во втором? Введи часы и минуты.',
    '17:20',['17 20','17.20','1720'],'Разница составляет три часа. Во втором городе 17:20.');
  const travelDirection = {...written('travel-city-detour','По схеме станция к северу от музея, а гостиница к востоку от станции. В каком направлении гостиница от музея?',
    'Северо-восток',['На северо-восток','Северо восток','На северо востоке','СВ'],'От музея до гостиницы нужно сместиться и к северу, и к востоку.'),format:'route'};
  const terrainDirection = {...written('terrain-stream-slope','На схеме ручей пересекает горизонтали 300, 250 и 200 м. Отметка 300 м севернее, 200 м южнее. В какую сторону течёт ручей?',
    'На юг',['Юг','К югу','С севера на юг'],'Ручей течёт от более высоких отметок к более низким, с севера на юг.'),format:'route'};
  const orbit = written('orbit-simulation','В учебной модели Луна перекрыла наблюдателю диск Солнца. Как называется это явление?',
    'Солнечное затмение',['Затмение Солнца'],'Наблюдатель оказывается в лунной тени.');
  const jupiterPhoto = written('space-voyager-photo','Посмотри на полосы облаков и овальный вихрь. Какую планету сфотографировал «Вояджер»?',
    'Юпитер',['Jupiter','Планета Юпитер'],'Это Юпитер. Овал в нижней части диска — Большое красное пятно, огромный вихрь.',
    photo('planet-01','Полосатая планета с овальным вихрем'));
  const moonSignal = written('space-lunar-light','Сигнал от Земли до Луны идёт 1,3 секунды. Сколько секунд занимает путь сигнала туда и обратно? Введи число.',
    '2,6',['2.6','2,6 секунды'],'Сигнал проходит два одинаковых отрезка пути: 1,3 × 2 = 2,6 секунды.');
  const plasma = {...written('space-log-signal','Радиосигнал от аппарата не приходит, пока тот скрыт за Луной. Что на пути радиосигнала?',
    'Луна',['Лунный диск','Тело Луны'],'В модели прямой путь сигнала перекрыт телом Луны.'),format:'diagnosis'};
  const orbitOrder = {...choice('space-orbit-order','Каков порядок планет от Солнца?',
    ['Меркурий → Венера → Земля → Марс','Венера → Меркурий → Земля → Марс','Земля → Венера → Марс → Меркурий','Меркурий → Земля → Венера → Марс'],
    'Первые четыре планеты — Меркурий, Венера, Земля, Марс.','https://science.nasa.gov/solar-system/planets/'),type:'choice',format:'sequence'};
  const experiment = written('physics-experiment','С равной высоты в вакууме одновременно отпустили молоток и перо. Как они достигнут пола?',
    'Одновременно',['Вместе','В одно и то же время','Упадут одновременно'],'В вакууме сопротивление воздуха отсутствует, поэтому ускорение одинаково.');
  const experimentGlass = written('physics-glass-refraction','В прозрачном стакане соломинка кажется надломленной у поверхности воды. Как называется явление, которое это объясняет?',
    'Преломление',['Преломление света','Рефракция'],'На границе воды и воздуха лучи меняют направление. Из-за этого видимая линия соломинки смещается.');
  const experimentFloating = written('physics-ice-volume','Кусок чистого льда плавает в стакане с водой. Лёд растаял, плотность воды считаем постоянной. Уровень воды поднялся, опустился или остался прежним?',
    'Остался прежним',['Не изменился','Не изменится','Остался таким же','Таким же','Прежним','Останется прежним','На том же уровне','Без изменений'],
    'Плавающий лёд вытесняет столько воды по массе, сколько сам добавляет при таянии.');
  const experimentOrder = {...choice('physics-boil-order','В каком порядке вода меняет состояние при обычном нагревании, если начали со льда?',
    ['Лёд → вода → водяной пар','Водяной пар → вода → лёд','Вода → лёд → водяной пар','Лёд → водяной пар → вода'],
    'При атмосферном давлении лёд тает, затем жидкая вода может закипеть.',''),type:'choice',format:'sequence'};
  const experimentDiagnosis = {...written('physics-condensation','На внешней стенке холодной бутылки появились капли из влажного воздуха. Как называется переход пара в жидкость?',
    'Конденсация',['Конденсация пара','Конденсация воды'],'Водяной пар рядом с холодной поверхностью охлаждается и конденсируется.'),format:'diagnosis'};
  const pattern = written('logic-pattern-step','Последовательность строится чередованием «+3, ×2»: 2 → 5 → 10 → 13 → 26 → ?. Запиши следующее число.',
    '29',['Двадцать девять'],'После умножения снова прибавляем 3: 26 + 3 = 29.');
  const mirrorSteps = written('logic-pattern-shift','Символы идут по кругу: круг, квадрат, треугольник, круг. Какой символ стоит на 11-м месте?',
    'Квадрат',['Квадратик','Square'],'Символы повторяются тройками. После девяти символов начинаются круг и квадрат.');
  const numberedSeats = written('logic-seats-pairs','На каждой из четырёх сторон стола посчитали по четыре стула. Каждый угловой стул посчитали у двух соседних сторон. Сколько разных стульев вокруг стола?',
    '12',['Двенадцать','12 стульев'],'Сумма по сторонам равна 16. Четыре угловых стула посчитаны дважды, поэтому остаётся 12.');
  const orderLogic = {...written('logic-order-line','Аня стоит впереди Бориса, Борис впереди Вики, а Глеб сзади Вики. Кто второй в очереди?',
    'Борис',['Боря'],'Единственный порядок с этими условиями: Аня, Борис, Вика, Глеб.'),format:'sequence'};
  const logicTrial = {...choice('logic-trial-deductions','Известно только, что всё синее лежит в коробке, а ручка лежит в коробке. Какой вывод верен?',
    ['О цвете ручки сведений недостаточно','Ручка обязательно синяя','Ручка точно не синяя','В коробке лежат только синие вещи'],
    'Условие ничего не говорит о цвете остальных предметов в коробке.',''),type:'choice',format:'deduction'};
  const autoActivity = {title:'Найди деталь по схеме',practice:[autoPart],formats:{'auto-3':'marking'},
    extra:[autoDiagnosis,autoCapacity]};
  const geoActivity = (mapIndex,a,b,title,application,direction) => {
    const country=flag(a);
    const map={...country,text:'Назови страну, выделенную цветом на карте.',
      explanation:'На карте выделена страна '+country.correctAnswer+'.',
      media:{type:'image',src:'assets/licensed/map-0'+mapIndex+'.webp',alt:'Карта с выделенной страной'}};
    return {title,practice:[map,flag(b,b===3?['Южная Африка','Южно-Африканская Республика']:[]),application],
      formats:{'final-geo-1':'estimate'},extra:[direction,atlas]};
  };
  const spaceActivity = {title:'Рассмотри снимок и предскажи результат',practice:[jupiterPhoto,orbit,moonSignal],
    formats:{'final-space-1':'estimate'},extra:[plasma,orbitOrder]};
  const logicActivity = {title:'Продолжи закономерность',practice:[pattern,mirrorSteps,numberedSeats],
    formats:{'final-logic-1':'estimate'},extra:[orderLogic,logicTrial]};
  const activities = {
    ...musicActivities,...filmActivities,
    'auto-cars':{...autoActivity,title:'Узнай модель по фото и разбери ситуацию',practice:[f40,autoTread],extra:[carSpeed,carRange]},
    'auto-engine':{...autoActivity,title:'Опознай детали двигателя',practice:[autoPart,autoPhoto,autoStarter]},
    'world-travel':geoActivity(1,0,1,'Узнай страну по карте, флагу и фото',indiaPhoto,travelDirection),
    'geo-globe':geoActivity(2,2,3,'Узнай страну и определи местное время',cityOffset,route),
    'geo-mountains':geoActivity(3,4,5,'Узнай страны и город по фото',agraCity,terrainDirection),
    'space-discoveries':spaceActivity,'science-space':spaceActivity,
    'science-atom':{title:'Предскажи результат опыта',practice:[experiment,experimentGlass,experimentFloating],formats:{'final-physics-1':'estimate'},extra:[experimentOrder,experimentDiagnosis]},
    'visual-logic':logicActivity,'logic-numbers':logicActivity
  };

  function activityRoundPlan(activity, warmup, finale) {
    const {title, practice, formats, extra = [], finale: customFinal} = activity;
    const reservedIds = new Set(practice.map(question=>question.id));
    return [
      {title:'Разминка',type:'choice',questions:warmup},
      {title,type:'free-text',allowWager:true,questions:practice},
      {...(customFinal||{
        ...finale, title:'Разные задания', requiredFormats:[...new Set([
          ...Object.values(formats),...extra.map(question=>question.format||formats[question.id]).filter(Boolean)
        ])],
        questions:[...finale.questions,...extra].filter(question=>!reservedIds.has(question.id)).map(question=>({
          ...question, format:question.format||formats[question.id]
        }))
      }),questionLimit:10}
    ];
  }

  function withFinalFormats(rounds, groups, added = []) {
    const [first, second, final] = rounds;
    const formats=new Map(Object.entries(groups).flatMap(([format,ids])=>ids.map(id=>[id,format])));
    return [first,second,{
      ...final,requiredFormats:Object.keys(groups),
      questions:[...final.questions,...added].map(question=>({...question,format:formats.get(question.id)}))
    }];
  }

  const slangMissing = written('slang-missing-cringe','Восстанови пропущенные буквы: «кр_н_». В чате так называют неловкость, которую испытывают за чужой поступок.',
    'Кринж',['Cringe'],'«Кринж» в этой реплике означает неловкость или стыд за ситуацию.');
  const shortened = written('slang-missing-aggro','Восстанови слово по подсказке: «аг_и_ься». В чате так говорят, когда кто-то резко злится в ответ.',
    'Агриться',[],'«Агриться» — реагировать раздражённо, злиться.');
  const abbreviation = written('abbr-format-svg','Что означает буква V в SVG, формате масштабируемых рисунков?',
    'Vector',['Вектор','Векторная','Векторные','Векторный'],'SVG расшифровывается как Scalable Vector Graphics, масштабируемая векторная графика.');
  const correction={...choice('abbr-correction-usb','Какое слово нужно поставить вместо Service в ошибочной фразе Universal Serial Service?',
    ['Bus','Bridge','Buffer','Base'],'В USB буква B обозначает Bus.','https://www.usb.org/'),type:'choice'};
  const missingLetters = written('scramble-missing-harmonica','Восстанови слово «г_рмо_ика». Так называют, например, небольшой губной музыкальный инструмент.',
    'Гармоника',[],'С пропущенными буквами А и Н получается «гармоника».');
  const crossword = written('scramble-clue-palette','Слово из семи букв. У художника на этом предмете лежат краски, а в графическом редакторе так называют набор цветов.',
    'Палитра',[],'Палитра — и дощечка для красок, и набор цветов.');
  const estimateImage = {...number('closest-visual-count','Прикинь, сколько цветных кружков на изображении.',56,'В сетке 7 × 9 было бы 63 ячейки. Семь пустые, поэтому всего 56 кружков.'),
    media:{type:'image',src:'assets/quiz-media/closest-count.webp',alt:'Цветные кружки на тёмном поле'}};
  const estimatePractice=number('closest-numeric-practice','Представь, что 17 одинаковых коробок стоят в одном ряду без зазоров. Каждая шириной 24 см. Сколько сантиметров занимает ряд?',
    408,'17 × 24 см = 408 см.');
  const nasaVoice = written('sound-nasa-first-step','Послушай запись радиосвязи. Кто произнёс эту фразу, впервые ступив на Луну?',
    'Нил Армстронг',['Армстронг','Neil Armstrong','Armstrong'],'Голос Нила Армстронга записан во время высадки экипажа «Аполлона-11».',
    {type:'audio',src:'assets/licensed/a05.mp3',endSeconds:7.15});

  function plan(quiz, pool) {
    if (quiz.multiRound) return withFinalFormats(extendFinal(window.QUIZ_SLENG.rounds,extra.slang),
      {chat:['slang-chat-imba','slang-chat-crush'],restore:[slangMissing.id,shortened.id],usage:['slang-chat-skuf']},[slangMissing,shortened]);
    if (quiz.multiQuiz === window.QUIZ_AUDIO) {
      const [first,second,final]=quiz.multiQuiz.rounds;
      const challenge={...second,questions:[...second.questions,nasaVoice]};
      return withFinalFormats(extendFinal([first,challenge,final], window.QUIZ_LICENSED_AUDIO),
        {intro:['music-003','music-004','music-005','music-006','music-007'],instrument:['licensed-a01','licensed-a02'],rhythm:['rock-count']},[rockAuditions.find(question=>question.id==='rock-count')]);
    }
    if (quiz.multiQuiz === window.QUIZ_MEDIA_PREVIEW) return withFinalFormats(extendFinal(quiz.multiQuiz.rounds, window.QUIZ_LICENSED_VIDEO),
      {scene:['licensed-v01','licensed-v02'],instrument:['licensed-a02'],rhythm:['rock-riff']},[window.QUIZ_LICENSED_AUDIO[1],rockAuditions[0]]);
    if (quiz.multiQuiz === window.QUIZ_FACTS) return withFinalFormats(extendFinal(quiz.multiQuiz.rounds,extra.facts),
      {claim:['fact-nasa','fact-pdf'],letter:[abbreviation.id],correction:[correction.id]},[abbreviation,correction]);
    if (quiz.multiQuiz === window.QUIZ_SCRAMBLED) {
      const [first,second,final]=quiz.multiQuiz.rounds;
      const challenge={...second,title:'Восстанови слово без вариантов',type:'free-text',questions:second.questions.map(question=>freeText(question))};
      return withFinalFormats([first,challenge,final],
        {scramble:[final.questions[0].id,final.questions[1].id],letters:[missingLetters.id],definition:[crossword.id]},[missingLetters,crossword]);
    }
    if (quiz.multiQuiz) return quiz.multiQuiz.rounds;
    if (quiz.id === 'closest-numbers') {
      const [first,second,final]=window.QUIZ_CLOSEST_ROUNDS;
      const challenge={...second,questions:[estimatePractice,...second.questions.slice(0,-1)]};
      return withFinalFormats([first,challenge,final],
        {visual:[estimateImage.id],minimum:['closest-final-5','closest-final-7'],route:['closest-final-3','closest-final-8']},[estimateImage]);
    }
    const finale = finales[quiz.id];
    if (!finale) return [];
    const activity=activities[quiz.id];
    const usedIds=new Set((activity?.practice||[]).map(question=>question.id));
    const unique = [...new Map(pool.filter(q=>!(finale.excludeTexts||[]).includes(q.text))
      .map(q => [q.text+'\0'+(q.media?.src||''),q])).values()];
    const split=Math.ceil(Math.min(20,unique.length)/2);
    if (activity && unique.length>1) {
      const eligible=unique.filter(question=>!usedIds.has(question.id));
      if (eligible.length) return activityRoundPlan(activity,eligible.slice(0,10),finale);
    }
    return [
      {title:'Разминка',type:'choice',questions:unique.slice(0,split)},
      {title:'Проверка знаний',type:'choice',allowWager:true,questions:unique.slice(split,20)},
      {...finale,questionLimit:10}
    ];
  }
  function extendFinal(rounds,questions){return rounds.map((r,i)=>i===2?{...r,questionLimit:Math.min(10,r.questions.length),questions:[...r.questions,...questions]}:r);}
  function counts(rounds) {return rounds.map(r => Math.min(r.questionLimit||10,r.questions.length));}
  const previousFinals=new Map();
  function select(rounds,key,random=Math.random){
    return rounds.map((r,i)=>{
      const count=counts([r])[0];
      if(i!==2)return r.questions.slice(0,count);
      const pool=r.questions.slice();
      for(let j=pool.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[pool[j],pool[k]]=[pool[k],pool[j]];}
      const id=q=>q.id||q.text;
      const requirements=r.requiredFormats|| (r.requireMedia?['media']:[]);
      const format=q=>q.format||(q.media?'media':'text');
      const reserved=requirements.map(kind=>pool.find(q=>format(q)===kind)).filter(Boolean);
      const reservedIds=new Set(reserved.map(id));
      const picked=[...reserved,...pool.filter(q=>!reservedIds.has(id(q)))].slice(0,count);
      const previous=previousFinals.get(key);
      // A replay must change the set, even when the random draw repeats it.
      if(previous&&pool.length>count&&picked.every(q=>previous.has(id(q)))){
        const replacement=pool.find(q=>!previous.has(id(q)));
        if(replacement){
          const replaceAt=picked.length>reserved.length?picked.length-1:picked.findIndex(q=>format(q)===format(replacement));
          if(replaceAt>=0)picked[replaceAt]=replacement;
        }
      }
      previousFinals.set(key,new Set(picked.map(id)));
      return picked;
    });
  }
  function label(rounds) {
    const sizes=counts(rounds);
    return '3 раунда · '+sizes.join(' / ')+(sizes.every(n=>n===10)?' вопросов':' · пилот');
  }
  window.QuizRoundPlans=Object.freeze({plan,counts,label,finales,select});
})();
