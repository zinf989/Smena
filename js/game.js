
    (function () {
      const canvas = document.getElementById('gameCanvas');
      const ctx = canvas.getContext('2d');

      const WORLD_WIDTH = 1400;
      const OFFICE_WIDTH = 2200;
      const WORKSHOP_WIDTH = 2400;
      const YARD_OFFSET_X = 240;
      const YARD_WIDTH = 2120;

      // Размеры помещений СБО (баня)
      const SBO_HALL_WIDTH = 1100;
      const SBO_TOILET_WIDTH = 900;
      const SBO_LOCKER_WIDTH = 1520;
      const SBO_SHOWER_WIDTH = 960;

      // Проходная
      const STOP_SPACE = 820; // место слева под остановку и автобус
      const CP_STREET_WIDTH = 1300 + STOP_SPACE;
      const BUS_STOP_X = 300;       // левый край стоящего автобуса
      const BUS_LENGTH = 470;
      const CP_WIDTH = 1200;
      const CP_STREET_DOOR_X = 1010 + STOP_SPACE;
      const CP_TURNSTILE_X = 700;
      let turnstileOpenUntil = 0;

      // Координаты на улице (yard)
      const VENDING_MACHINE_X = WORLD_WIDTH - 305 + YARD_OFFSET_X; // 1335 (у заводоуправления)
      const SBO_BUILDING_X = WORLD_WIDTH + YARD_OFFSET_X + 160;    // 1800
      const SBO_DOOR_X = SBO_BUILDING_X + 130;                     // 1930
      // Кофеаппарат СБО теперь внутри холла между дверью туалета (240) и выходом (550)
      const SBO_HALL_VENDING_X = 395;

      // Пристройка в цеху: двери кабинетов
      const ROOM_WIDTH = 900;
      const ROOM_WIDTHS = { room_food: 1100, room_master: 980, room_chief: 980 };
      const roomW = () => ROOM_WIDTHS[gameState.scene] || ROOM_WIDTH;
      const ROOM_EXIT_X = 100;
      const ANNEX_DOORS = [
        { id: 'to_room_master', scene: 'room_master', x: 140, label: 'Кабинет мастера' },
        { id: 'to_room_econ', scene: 'room_econ', x: 340, label: 'Экономист и кладовщик' },
        { id: 'to_room_chief', scene: 'room_chief', x: 540, label: 'Начальник цеха' }
      ];

      // Отдельная пристройка: комната приёма пищи
      const FOOD_DOOR_X = 970;
      const FOOD_TABLES = [330, 600];
      const FOOD_BENCHES = FOOD_TABLES.flatMap((t, i) => [
        { id: 'bench_food_' + (i * 2 + 1), x: t - 78, face: 1 },
        { id: 'bench_food_' + (i * 2 + 2), x: t + 78, face: -1 }
      ]);
      const SEASONINGS = {
        salt: { name: 'соль', who: 'Соль', adj: 'Солёный' },
        pepper: { name: 'перец', who: 'Перец', adj: 'Перчёный' }
      };

      function getCurrentWorldWidth() {
        switch (gameState.scene) {
          case 'workshop': return WORKSHOP_WIDTH;
          case 'yard': return YARD_WIDTH;
          case 'checkpoint_street': return CP_STREET_WIDTH;
          case 'checkpoint': return CP_WIDTH;
          case 'room_master':
          case 'room_econ':
          case 'room_food':
          case 'room_chief': return roomW();
          case 'office':
          case 'office_2f': return OFFICE_WIDTH;
          case 'sbo_hall': return SBO_HALL_WIDTH;
          case 'sbo_toilet': return SBO_TOILET_WIDTH;
          case 'sbo_men':
          case 'sbo_women': return SBO_LOCKER_WIDTH;
          case 'sbo_men_shower':
          case 'sbo_women_shower': return SBO_SHOWER_WIDTH;
          default: return WORLD_WIDTH;
        }
      }

      const ui = {
        questCounter: document.getElementById('quest-counter'),
        questText: document.getElementById('quest-text'),
        locationBadge: document.getElementById('location-badge'),
        drinkButtonsContainer: document.getElementById('drink-buttons-container'),
        btnLeft: document.getElementById('btn-left'),
        btnRight: document.getElementById('btn-right'),
        btnAction: document.getElementById('btn-action'),
        dialogueBox: document.getElementById('dialogue-box'),
        dialogueSpeaker: document.getElementById('dialogue-speaker'),
        dialogueText: document.getElementById('dialogue-text'),
        dialogueNextBtn: document.getElementById('dialogue-next-btn'),
        lockerModal: document.getElementById('locker-modal'),
        lockerCanvas: document.getElementById('locker-canvas'),
        lockerCloseBtn: document.getElementById('locker-close-btn'),
        lockerLoadingOverlay: document.getElementById('locker-loading-overlay'),
        lockerLoadingLabel: document.getElementById('locker-loading-label'),
        lockerLoadingBar: document.getElementById('locker-loading-bar'),
        lockerLoadingPct: document.getElementById('locker-loading-pct'),
        lockerStatusHint: document.getElementById('locker-status-hint'),
        lockerBtnWork: document.getElementById('locker-btn-work'),
        lockerBtnCivilian: document.getElementById('locker-btn-civilian'),
        lockerBtnShower: document.getElementById('locker-btn-shower'),
        pcMenuModal: document.getElementById('pc-menu-modal'),
        pcMenuClose: document.getElementById('pc-menu-close'),
        pcDeskDrinksArea: document.getElementById('pc-desk-drinks-area'),
        openSapBtn: document.getElementById('open-sap-btn'),
        openPresBtn: document.getElementById('open-pres-btn'),
        vendingModal: document.getElementById('vending-modal'),
        vendingModalTitle: document.getElementById('vending-modal-title'),
        vendingCloseBtn: document.getElementById('vending-close-btn'),
        vendingMenuView: document.getElementById('vending-menu-view'),
        vendingBalance: document.getElementById('vending-balance'),
        vendingInserted: document.getElementById('vending-inserted'),
        vendingStatusMsg: document.getElementById('vending-status-msg'),
        vendingMenuGrid: document.getElementById('vending-menu-grid'),
        vendingDispenseView: document.getElementById('vending-dispense-view'),
        vendingDispenseTitle: document.getElementById('vending-dispense-title'),
        vendingCamCanvas: document.getElementById('vending-cam-canvas'),
        vendingDispenseHint: document.getElementById('vending-dispense-hint'),
        vendingPickupBtn: document.getElementById('vending-pickup-btn'),
        sapModal: document.getElementById('sap-modal'),
        sapCloseBtn: document.getElementById('sap-close-btn'),
        sapTitleText: document.getElementById('sap-title-text'),
        sapSubtitleText: document.getElementById('sap-subtitle-text'),
        sapStatusLine: document.getElementById('sap-status-line'),
        sapCmdInput: document.getElementById('sap-cmd-input'),
        sapCmdGo: document.getElementById('sap-cmd-go'),
        sapScreenLogon: document.getElementById('sap-screen-logon'),
        sapScreenMenu: document.getElementById('sap-screen-menu'),
        sapScreenIw31: document.getElementById('sap-screen-iw31'),
        sapScreenIw3d: document.getElementById('sap-screen-iw3d'),
        sapLoginBtn: document.getElementById('sap-login-btn'),
        sapOpenIw31Fav: document.getElementById('sap-open-iw31-fav'),
        sapOpenIw31Tree: document.getElementById('sap-open-iw31-tree'),
        sapOpenIw3dFav: document.getElementById('sap-open-iw3d-fav'),
        sapOpenIw3dTree: document.getElementById('sap-open-iw3d-tree'),
        sapWaterCanvas: document.getElementById('sap-water-canvas'),
        iw31TabOrders: document.getElementById('iw31-tab-orders'),
        iw31TabServices: document.getElementById('iw31-tab-services'),
        iw31BackBtn: document.getElementById('iw31-back-btn'),
        iw31ListTitle: document.getElementById('iw31-list-title'),
        iw31ItemsList: document.getElementById('iw31-items-list'),
        iw31SelectedInfo: document.getElementById('iw31-selected-info'),
        iw31CreateBtn: document.getElementById('iw31-create-btn'),
        iw31ResultMsg: document.getElementById('iw31-result-msg'),
        iw3dStepSelect: document.getElementById('iw3d-step-select'),
        iw3dStepDetail: document.getElementById('iw3d-step-detail'),
        iw3dOrdersArea: document.getElementById('iw3d-orders-area'),
        iw3dOrderSelect: document.getElementById('iw3d-order-select'),
        iw3dEmptyMsg: document.getElementById('iw3d-empty-msg'),
        iw3dNextBtn: document.getElementById('iw3d-next-btn'),
        iw3dBackBtn: document.getElementById('iw3d-back-btn'),
        iw3dDetailBackBtn: document.getElementById('iw3d-detail-back-btn'),
        iw3dPrintOpenBtn: document.getElementById('iw3d-print-open-btn'),
        iw3dDetailOrderNum: document.getElementById('iw3d-detail-order-num'),
        iw3dDetailTitle: document.getElementById('iw3d-detail-title'),
        iw3dDetailStatus: document.getElementById('iw3d-detail-status'),
        iw3dDetailWorkcenter: document.getElementById('iw3d-detail-workcenter'),
        iw3dDetailPriority: document.getElementById('iw3d-detail-priority'),
        iw3dDetailEquipment: document.getElementById('iw3d-detail-equipment'),
        iw3dDetailStart: document.getElementById('iw3d-detail-start'),
        iw3dDetailOperation: document.getElementById('iw3d-detail-operation'),
        iw3dPrinterDialog: document.getElementById('iw3d-printer-dialog'),
        iw3dPrinterSelect: document.getElementById('iw3d-printer-select'),
        iw3dPrinterOkBtn: document.getElementById('iw3d-printer-ok-btn'),
        iw3dPrinterCancelBtn: document.getElementById('iw3d-printer-cancel-btn'),
        iw3dPrinterCancelX: document.getElementById('iw3d-printer-cancel-x'),
        iw3dPrintingName: document.getElementById('iw3d-printing-name'),
        iw3dPrintProgressBox: document.getElementById('iw3d-print-progress-box'),
        iw3dPrintBar: document.getElementById('iw3d-print-bar'),
        iw3dPrintTimer: document.getElementById('iw3d-print-timer'),
        presModal: document.getElementById('pres-modal'),
        presCloseBtn: document.getElementById('pres-close-btn'),
        presSelectArea: document.getElementById('pres-select-area'),
        presOptions: document.getElementById('pres-options'),
        presFeedback: document.getElementById('pres-feedback'),
        presSubmitBtn: document.getElementById('pres-submit-btn'),
        presLoadingArea: document.getElementById('pres-loading-area'),
        presTimerText: document.getElementById('pres-timer-text'),
        presProgressBar: document.getElementById('pres-progress-bar'),
        winModal: document.getElementById('win-modal'),
        restartBtn: document.getElementById('restart-btn')
      };

      // --- СОСТОЯНИЕ ИГРЫ (старт на улице прямо перед СБО (баня)) ---
      const gameState = {
        scene: 'room_econ', // старт у кладовщика
        questStage: 0,
        weather: 'sun', // 'sun' | 'rain' | 'storm'
        playerX: 600,
        facing: 1,
        walkPhase: 0,
        isMovingLeft: false,
        isMovingRight: false,
        modalOpen: false,
        isPrinting: false,
        isMakingPres: false,
        selectedSlides: new Set(),
        hasBossSignature: false,
        hasPrintedSheets: false,
        questTargets: [],
        coins: 300,
        vendingInserted: 0,
        heldDrinks: [],
        seasoning: null, // 'salt' | 'pepper' в руках
        seasoningFrom: -1,
        deskDrinks: [],
        drinkAnimTimer: 0,
        // Образ Иванны: 'work' | 'civilian' | 'towel'
        playerOutfit: 'work',
        // Полоса прогрузки переодевания игрока (внутри камеры шкафчика)
        isPlayerChanging: false,
        playerChangeProgress: 0,
        playerChangeLabel: '',
        playerPendingOutfit: null,
        // Купание игрока в душевой
        isPlayerShowering: false,
        playerShowerIdx: -1,
        playerShowerProgress: 0,
        // Сидение на скамейке
        isSitting: false
      };

      let cameraX = 0;
      let activeDialogue = null;
      let dialogueIdx = 0;
      let onDialogueEnd = null;
      let isTransitioning = false;
      let fadeAlpha = 0;
      let printInterval = null;
      let presInterval = null;
      const sparks = [];

      // --- ДАННЫЕ КАБИНЕТОВ ЗАВОДОУПРАВЛЕНИЯ (1 И 2 ЭТАЖ) ---
      const OFFICE_1F_DOORS = [
        { id: 'door_101', x: 220, num: '101', shortName: 'Отдел сбыта', fullName: 'Кабинет 101 — Отдел сбыта', speaker: 'Отдел сбыта (101)', msg: 'Сейчас отгружаем партию проката, загляните попозже!' },
        { id: 'door_102', x: 440, num: '102', shortName: 'Финансовый', fullName: 'Кабинет 102 — Финансовый отдел', speaker: 'Финансовый отдел (102)', msg: 'Мы считаем бюджет на квартал. Подпись по заказам — в бухгалтерии (204).' },
        { id: 'door_103', x: 660, num: '103', shortName: 'Планово-эконом.', fullName: 'Кабинет 103 — Планово-экономический отдел', speaker: 'Планово-экономический отдел (103)', msg: 'Сводки по цеху готовы! Но с вашими документами нужно в соседний 204-й.' },
        { id: 'door_204', x: 880, num: '204', shortName: 'Бухгалтерия', fullName: 'Кабинет 204 — Бухгалтерия', isQuest: true },
        { id: 'door_106', x: 1540, num: '106', shortName: 'Тех. директор', fullName: 'Кабинет 106 — Технический директор', speaker: 'Секретарь (106)', msg: 'Технический директор на совещании. Попробуйте в 204-й.' },
        { id: 'door_107', x: 1760, num: '107', shortName: 'ИТ-отдел', fullName: 'Кабинет 107 — Отдел информационных технологий (ИТ-отдел)', speaker: 'ИТ-отдел (107)', msg: 'SAP работает стабильно! Если принтер зажуёт бумагу — зовите.' },
        { id: 'door_108', x: 1980, num: '108', shortName: 'Плановый отдел', fullName: 'Кабинет 108 — Плановый отдел', speaker: 'Плановый отдел (108)', msg: 'Вам не к нам, подпись ставят в 204-м кабинете!' }
      ];

      const OFFICE_2F_DOORS = [
        { id: 'door_105', x: 110, num: '105', shortName: 'Гл. инженер', fullName: 'Кабинет 105 — Кабинет главного инженера', speaker: 'Главный инженер (105)', msg: 'Главный инженер ушёл проверять участок №3. Заявки подписывают в бухгалтерии.' },
        { id: 'door_201', x: 340, num: '201', shortName: 'ООТиЗ', fullName: 'Кабинет 201 — Отдел организации труда и заработной платы', speaker: 'ООТиЗ (201)', msg: 'Табели и премии в работе! Всё будет выплачено вовремя.' },
        { id: 'door_202', x: 580, num: '202', shortName: 'Гл. технолог', fullName: 'Кабинет 202 — Отдел главного технолога', speaker: 'Отдел главного технолога (202)', msg: 'Проверяем техкарты ремонта вагонов и режимы сварки.' },
        { id: 'door_203', x: 820, num: '203', shortName: 'Гл. конструктор', fullName: 'Кабинет 203 — Отдел главного конструктора', speaker: 'Отдел главного конструктора (203)', msg: 'Чертежи новых узлов уже почти согласованы.' },
        { id: 'door_205', x: 1320, num: '205', shortName: 'Гл. механик', fullName: 'Кабинет 205 — Отдел главного механика', speaker: 'Отдел главного механика (205)', msg: 'График ППР оборудования обновлён на текущий месяц.' },
        { id: 'door_206', x: 1540, num: '206', shortName: 'Юридический', fullName: 'Кабинет 206 — Юридический отдел', speaker: 'Юридический отдел (206)', msg: 'Договоры с подрядчиками на проверке. Без визы бухгалтерии не запускаем.' },
        { id: 'door_207', x: 1760, num: '207', shortName: 'Зал совещаний', fullName: 'Кабинет 207 — Зал совещаний', speaker: 'Зал совещаний (207)', msg: 'Тише! Идёт производственная планёрка.' },
        { id: 'door_208', x: 1980, num: '208', shortName: 'Ген. директор', fullName: 'Кабинет 208 — Кабинет генерального директора', speaker: 'Приёмная ген. директора (208)', msg: 'Генеральный директор занят важными переговорами.' }
      ];

      OFFICE_2F_DOORS.push(
        { id: 'door_209', x: 955, num: '209', shortName: 'Охрана труда', fullName: 'Кабинет 209 — Отдел охраны труда', speaker: 'Охрана труда (209)', msg: 'Инструктаж пройден? Огнетушитель — не игрушка!' },
        { id: 'door_210', x: 1210, num: '210', shortName: 'Отдел кадров', fullName: 'Кабинет 210 — Отдел кадров', speaker: 'Отдел кадров (210)', msg: 'Заявление на отпуск? Приносите с подписью начальника цеха.' }
      );

      // --- ДАННЫЕ ШКАФЧИКОВ СБО (БАНЯ) ---
      const SBO_MEN_LOCKERS = [
        { num: 1, label: 'РМЦ. Сергей Петренко' },
        { num: 2, label: 'Коксовый. Андрей Коваль' },
        { num: 3, label: 'ЖДЦ. Олег Савченко' },
        { num: 4, label: 'УПЦ. Дмитрий Мельник' },
        { num: 5, label: 'УХПК. Игорь Бондарь' },
        { num: 6, label: 'СБО. Виктор Ткаченко' },
        { num: 7, label: 'РМЦ. Максим Лысенко' },
        { num: 8, label: 'Коксовый. Николай Мороз' },
        { num: 9, label: 'ЖДЦ. Евгений Кравченко' },
        { num: 10, label: 'УПЦ. Александр Руденко' },
        { num: 11, label: 'УХПК. Роман Сидоренко' },
        { num: 12, label: 'СБО. Владимир Павленко' }
      ];

      const SBO_WOMEN_LOCKERS = [
        { num: 14, label: 'РМЦ. Ольга Шевченко' },
        { num: 15, label: 'Коксовый. Наталья Бойко' },
        { num: 16, label: 'УПЦ. Татьяна Кравчук' },
        { num: 17, label: 'УХПК. Светлана Олейник' },
        { num: 18, label: 'СБО. Елена Марченко' },
        { num: 19, label: 'РМЦ. Ирина Полищук' },
        { num: 20, label: 'Коксовый. Марина Захаренко' },
        { num: 21, label: 'ЖДЦ. Иванна База', isPlayerLocker: true },
        { num: 22, label: 'УПЦ. Анна Гончар' },
        { num: 23, label: 'УХПК. Людмила Федоренко' },
        { num: 24, label: 'СБО. Юлия Кузьменко' },
        { num: 25, label: 'ЖДЦ. Виктория Гриценко' }
      ];

      function getLockerX(idx) {
        return 260 + idx * 82;
      }

      const OFFICE_1F_POINTS = [...OFFICE_1F_DOORS.map(d => d.x), OFFICE_WIDTH / 2, OFFICE_WIDTH - 120];
      const OFFICE_2F_POINTS = [...OFFICE_2F_DOORS.map(d => d.x), OFFICE_WIDTH / 2];

      // Женя: 1.0 = появляется всегда (тест). Шанс 30% -> 0.3
      const ZHENYA_SPAWN_CHANCE = 1.0;
      const ZHENYA_X = 990;
      let zhenyaHere = false;
      const ZHENYA_GREETINGS = [
        'Иванна, привет!',
        'О, Иванна! Как смена?',
        'Привет, Иванна! Кофе уже пила?',
        'Иванна, здорово! Каску не забыла, молодец!',
        'Иванна, привет! Бежишь за подписью?'
      ];
      let zhenyaNear = false, zhenyaPhrase = '', zhenyaPhraseUntil = 0;
      // Здоровается один раз на каждый подход; фраза не повторяется дважды подряд
      function updateZhenyaGreeting() {
        const dist = Math.abs(gameState.playerX - zhenyaX);
        if (!zhenyaHere || gameState.scene !== 'office' || tree.pinned) { zhenyaNear = false; zhenyaPhraseUntil = 0; return; }
        // одежда не по форме: реагирует при любом расположении
        const outfit = gameState.playerOutfit;
        if (outfit !== 'work' && gameState.questStage !== 6) {
          if (!zhenyaNear && dist < 150 && !isTransitioning) {
            zhenyaNear = true;
            zhenyaPhrase = outfit === 'towel' ? 'Ооо... а ты секси.' : 'А что, ты уже сдала смену?';
            zhenyaPhraseUntil = Date.now() + 3500;
            if (outfit === 'towel') giveOnce('towel', 'zhenya', 2);
          } else if (zhenyaNear && dist > 210) zhenyaNear = false;
          return;
        }
        if (dispLevel('zhenya') < 2) { zhenyaNear = false; zhenyaPhraseUntil = 0; return; }
        if (!zhenyaNear && dist < 150 && !isTransitioning) {
          zhenyaNear = true;
          const options = ZHENYA_GREETINGS.filter(t => t !== zhenyaPhrase);
          zhenyaPhrase = options[Math.floor(Math.random() * options.length)];
          zhenyaPhraseUntil = Date.now() + 3500;
        } else if (zhenyaNear && dist > 210) zhenyaNear = false;
      }
      // --- ЁЛКА: можно спилить или сбить кувалдой ---
      const TREE_X = 1228, TREE_FALL_MS = 1800, HELP_SEC = 3, LIFT_SEC = 3;
      const TREE_CRIES = [
        'Помогите, на меня упала ёлка!',
        'Снимите это с меня! Иголки везде!',
        'Мои очки! Кто-нибудь, спасите фотографа!',
        'Только не камера! И меня заодно вытащите!',
        'Это покушение на гения! Помогите!'
      ];
      const tree = { fallAt: 0, dir: 0, landed: false, pinned: false, cry: '', hit: false, waited: 0, helper: null, walker: null, restored: false };

      function fellTree(dir) {
        if (tree.fallAt) return;
        Object.assign(tree, { fallAt: Date.now(), dir });
        broken.add('office:tree');
        const n = inspector;
        if (dir < 0 && zhenyaHere && courier.mode === 'wait' && !escort && n && n.scene === 'office' && n.alpha > 0.5 && Math.abs(n.x - gameState.playerX) < 330) {
          catchPlayer(n, 'повалила ёлку на сотрудника');
        }
        loadSfx(); ensureAudio();
        const buf = sfxBuffers.tree;
        if (audioCtx && buf) { const src = audioCtx.createBufferSource(); src.buffer = buf; src.connect(audioCtx.destination); src.start(); }
      }

      const treeInReach = () => (weapon === 'grinder' || weapon === 'sledge') && !activeDialogue &&
        Math.abs(gameState.playerX - TREE_X) <= WEAPONS[weapon].range + 30;

      function updateTree(dt) {
        if (!tree.fallAt) return;
        if (!tree.landed) {
          if (Date.now() - tree.fallAt < TREE_FALL_MS) return;
          tree.landed = true;
          if (tree.dir < 0 && zhenyaHere && courier.mode === 'wait') {
            tree.pinned = tree.hit = true; zhenyaPhraseUntil = 0;
            tree.cry = TREE_CRIES[Math.floor(Math.random() * TREE_CRIES.length)];
            changeDisp('zhenya', -ZHENYA_STEP);
          }
          return;
        }
        if (gameState.scene !== 'office') return;
        const w = tree.walker;
        if (w) { // Женя молча уходит влево и пропадает
          w.x -= 70 * dt; w.phase += dt * 7;
          if (w.x < ZHENYA_X - 100) w.alpha -= dt * 2;
          if (w.alpha <= 0) tree.walker = null;
        }
        if (!tree.hit || tree.restored) return;
        const h = tree.helper;
        if (!h) {
          tree.waited += dt;
          if (tree.waited < 2) return; // даём прочитать крик
          const near = n => n && n.alpha > 0.5 && Math.abs(n.x - ZHENYA_X) < 90;
          const npc = officeNPCs1F.find(n => (n.state === 'walking' || n.state === 'entering') && near(n));
          const insp = inspector && inspector.scene === 'office' && near(inspector) ? inspector : null;
          const who = npc || insp;
          if (!who) {
            if (tree.waited > 8) { // долго никого нет: ближайший прохожий сворачивает на крик
              const walking = officeNPCs1F.filter(n => n.state === 'walking').sort((p, q) => Math.abs(p.x - ZHENYA_X) - Math.abs(q.x - ZHENYA_X));
              if (walking[0]) walking[0].targetX = ZHENYA_X;
            }
            return;
          }
          tree.helper = { who, npc: Boolean(npc), phase: 'man', time: 0 };
          if (npc) { npc.state = 'helping'; npc.alpha = 1; }
          who.walkPhase = 0;
          return;
        }
        const face = x => { h.who[h.npc ? 'facing' : 'dir'] = x >= h.who.x ? 1 : -1; };
        if (h.phase === 'man') { // поднимает Женю
          face(ZHENYA_X); h.time += dt;
          if (h.time < HELP_SEC) return;
          tree.pinned = false; zhenyaHere = false; courier.mode = 'gone';
          tree.walker = { x: ZHENYA_X, alpha: 1, phase: 0 };
          h.phase = 'go'; h.time = 0;
        } else if (h.phase === 'go') { // идёт к основанию ёлки
          const spot = TREE_X + 25, d = spot - h.who.x;
          face(spot);
          h.who.x += Math.sign(d) * Math.min(Math.abs(d), 75 * dt);
          h.who.walkPhase += dt * 7;
          if (Math.abs(d) <= 2) { h.phase = 'tree'; h.who.walkPhase = 0; }
        } else { // ставит ёлку на место
          face(TREE_X - 100); h.time += dt;
          if (h.time < LIFT_SEC) return;
          tree.restored = true;
          if (h.npc) { h.who.state = 'walking'; h.who.facing = Math.sign(h.who.targetX - h.who.x) || 1; }
          tree.helper = null;
        }
      }

      // Наклон помощника, пока он кого-то или что-то поднимает
      function bendHelper(who, x, groundY, facing, draw) {
        const h = tree.helper;
        if (!h || h.who !== who || h.phase === 'go') { draw(); return; }
        ctx.save(); ctx.translate(x, groundY); ctx.rotate(facing * 0.55); ctx.translate(-x, -groundY);
        draw();
        ctx.restore();
      }

      function rollZhenya() {
        if (tree.pinned || courier.mode === 'copy' || courier.mode === 'carry') return; // занят, не перебрасываем
        tree.walker = null;
        zhenyaHere = Math.random() < ZHENYA_SPAWN_CHANCE; zhenyaOffered = false;
        if (!zhenyaHere) { courier.mode = 'gone'; return; }
        // по очереди: ждёт у входа или ксерит; под лежащей ёлкой не стоит
        courier.visits++;
        const copy = courier.visits % 2 === 0 || Boolean(tree.fallAt && !tree.restored);
        courier.mode = copy ? 'copy' : 'wait';
        courier.left = COPY_SEC; courier.yaoi = 0;
        courier.waitText = WAIT_PHRASES[Math.floor(Math.random() * WAIT_PHRASES.length)];
        zhenyaX = copy ? COPY_X : ZHENYA_X;
      }

      // --- ЖЕНЯ-КУРЬЕР: ждёт подписи, ксерит и разносит документы ---
      const COPY_SEC = 120, COPY_X = 1820, PRINT_TABLE_X = 1875;
      const WAIT_PHRASES = ['Жду подписи…', 'Кабинет закрыт, жду человека.', 'Ну сколько можно подписывать?'];
      const CHIEFS = [
        { title: 'Главный механик', floor: 2, x: 1320 },
        { title: 'Главный конструктор', floor: 2, x: 820 },
        { title: 'Главный технолог', floor: 2, x: 580 },
        { title: 'Директор', floor: 2, x: 1980 },
        { title: 'Технический директор', floor: 1, x: 1540 }
      ];
      const CHIEF_SHOUTS = [
        'ЧТО ЭТО ТАКОЕ?! Я должен это подписать?!',
        'А-А-А! Мои глаза! Объяснитесь немедленно!',
        'Молодой человек, это какой отдел такое заказывал?!'
      ];
      const courier = { mode: 'gone', visits: 0, left: 0, yaoi: 0, waitText: '', story: false, x: 0, floor: 1, chief: null, inside: 0, stopSound: null };
      let zhenyaX = ZHENYA_X;

      function printYaoi(copies) {
        if (courier.mode !== 'copy') { showToast('Отправлено, но вскоре эти листы выбросила уборщица'); return; }
        courier.yaoi += copies;
        showToast('Отправлено на принтер заводоуправления: ' + copies + ' копий');
      }

      function startCarry() {
        const options = CHIEFS.filter(c => c !== courier.chief);
        courier.chief = options[Math.floor(Math.random() * options.length)];
        Object.assign(courier, { mode: 'carry', x: zhenyaX, floor: 1, inside: 0 });
        zhenyaHere = false; zhenyaPhraseUntil = 0;
      }

      function chiefScream() {
        const c = courier.chief;
        if (!watching && !gameState.scene.startsWith('office')) { changeDisp('zhenya', -ZHENYA_STEP); courier.story = true; return; }
        startDialogue([
          { speaker: c.title + ' (из-за двери)', text: CHIEF_SHOUTS[Math.floor(Math.random() * CHIEF_SHOUTS.length)] },
          { speaker: 'Женя', mood: 'scared', ivanna: 'laugh', text: 'Это не моё! Оно само напечаталось!' },
          { speaker: c.title + ' (из-за двери)', text: 'Объяснительную мне на стол. Сегодня же!' }
        ], () => { changeDisp('zhenya', -ZHENYA_STEP); startKick(c); });
      }

      // --- ПИНОК ИЗ КАБИНЕТА: Женя вылетает вместе с «сюрпризом» ---
      let kick = null;
      // Картинки на листе: 0 — нарисованная, дальше четыре присланные
      const SHEET_ART = ["pictures/sheet_1.jpg", "pictures/sheet_2.jpg", "pictures/sheet_3.jpg", "pictures/sheet_4.jpg"].map(src => Object.assign(new Image(), { src }));
      let artShown = 0;
      const artBag = [1, 2, 3, 4];
      // первый раз всегда рисунок, потом остальные без повторов, после всех пяти — любая из пяти
      function nextSheetArt() {
        if (artShown++ === 0) return 0;
        if (artBag.length) return artBag.splice(Math.floor(Math.random() * artBag.length), 1)[0];
        return Math.floor(Math.random() * 5);
      }
      const KICK_PHASES = [ // имя, секунды, путь по полу, высота подскока
        ['open', 0.8], ['boot', 0.25], ['fly', 0.75, 150, 85], ['hop1', 0.5, 80, 42], ['hop2', 0.38, 50, 20],
        ['slide', 0.4, 35, 0], ['sit', 1.3], ['pick', 0.8], ['look', 6], ['back', 0.6], ['pause', 3], ['rise', 0.5], ['walk', 0], ['fade', 0.6]
      ];

      function kickTone(type, from, to, dur, vol, delay = 0, wobble = 0) {
        try {
          ensureAudio();
          if (!audioCtx) return;
          const t = audioCtx.currentTime + delay, osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(from, t);
          osc.frequency.exponentialRampToValueAtTime(to, t + dur);
          if (wobble) {
            const lfo = audioCtx.createOscillator(), depth = audioCtx.createGain();
            lfo.frequency.value = 22; depth.gain.value = wobble;
            lfo.connect(depth); depth.connect(osc.frequency); lfo.start(t); lfo.stop(t + dur);
          }
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.start(t); osc.stop(t + dur + 0.05);
        } catch (e) {}
      }
      const soundDoorOpen = () => { kickTone('square', 900, 600, 0.05, 0.12); kickTone('sawtooth', 110, 260, 0.6, 0.07, 0.08, 35); };
      const soundDoorSlam = () => { kickTone('sine', 140, 40, 0.25, 0.45); kickTone('square', 320, 80, 0.08, 0.12); };
      const soundToonKick = () => {
        kickTone('square', 700, 90, 0.09, 0.3);              // хрясь
        kickTone('sine', 190, 45, 0.3, 0.6);                 // бум
        kickTone('sine', 160, 620, 0.35, 0.25, 0.05, 90);    // пружинное «боиннг»
        kickTone('sine', 450, 2100, 0.65, 0.2, 0.12);        // свисток улетает вверх
      };
      const soundBoing = power => { kickTone('sine', 110, 420, 0.28, 0.35 * power, 0, 70); kickTone('sine', 150, 50, 0.14, 0.4 * power); };

      function startKick(chief) {
        const scene = chief.floor === 2 ? 'office_2f' : 'office';
        const dir = OFFICE_WIDTH / 2 >= chief.x ? 1 : -1; // летит в сторону выхода
        // повторная картинка и Иванны нет рядом: всё происходит без неё
        if (!watching && (gameState.scene !== scene || Math.abs(gameState.playerX - chief.x) > 450)) { courier.story = true; return; }
        if (!watching) { gameState.facing = chief.x >= gameState.playerX ? 1 : -1; gameState.walkPhase = 0; gameState.isSitting = false; }
        kick = { scene, doorX: chief.x, dir, i: 0, time: 0, x: chief.x, from: chief.x, lift: 0, rot: 0, sheets: [], art: nextSheetArt(), asked: false, area: 0 };
        soundDoorOpen();
      }

      function enterKickPhase(name) {
        kick.from = kick.x;
        if (name === 'boot') soundToonKick();
        if (name === 'fly') {
          kick.sheets = Array.from({ length: 12 }, (_, i) => ({
            x: kick.doorX, y: 50, vx: kick.dir * (30 + i * 26) + (i % 3 - 1) * 25, vy: 90 + (i * 47) % 160, a: i, color: SHEET_COLORS[i % 4]
          }));
        }
        if (name === 'hop1') soundBoing(1);
        if (name === 'hop2') soundBoing(0.75);
        if (name === 'slide') { soundBoing(0.5); kickTone('sawtooth', 900, 300, 0.35, 0.05, 0, 60); }
        if (name === 'sit') soundDoorSlam();
        if (name === 'pick' || name === 'look') playPaperRustle();
        if (name === 'fade') soundDoorOpen();
      }

      function nextKickPhase() {
        kick.i++; kick.time = 0;
        if (kick.i >= KICK_PHASES.length) { kick = null; courier.story = true; soundDoorSlam(); return; }
        enterKickPhase(KICK_PHASES[kick.i][0]);
      }

      function updateKick(dt) {
        if (!kick) return;
        inspectorGrace = Math.max(inspectorGrace, 5); // охрана труда не перебивает сцену
        const [name, sec, way = 0, high = 0] = KICK_PHASES[kick.i];
        kick.time += dt;
        for (const s of kick.sheets) {
          if (s.y <= 0) continue;
          s.x = Math.max(30, Math.min(OFFICE_WIDTH - 30, s.x + s.vx * dt));
          s.vy -= 260 * dt; s.y = Math.max(0, s.y + s.vy * dt); s.a += dt * 5;
          if (s.y === 0) s.a = (s.a % 1) - 0.5;
        }
        if (name === 'walk') {
          const d = OFFICE_WIDTH / 2 - kick.x;
          kick.x += Math.sign(d) * Math.min(Math.abs(d), 130 * dt);
          if (Math.abs(d) >= 3) return;
          if (watching && kick.scene === 'office_2f') { // спускается и идёт к выходу из здания
            kick.scene = 'office'; kick.x = OFFICE_WIDTH - 120; kick.sheets = [];
          } else nextKickPhase();
          return;
        }
        const p = Math.min(1, kick.time / sec);
        if (way) {
          kick.x = kick.from + kick.dir * way * (name === 'slide' ? p * (2 - p) : p);
          kick.lift = high * 4 * p * (1 - p);
          kick.rot = name === 'fly' ? Math.sin(p * Math.PI) * 0.6 : name === 'slide' ? 0 : Math.sin(p * Math.PI) * 0.2;
        }
        if (kick.time < sec) return;
        if (name !== 'look') { nextKickPhase(); return; }
        // крупный план держится, пока не нажмут «Далее»
        if (!kick.asked) {
          kick.asked = true;
          startDialogue([{ speaker: 'Женя', mood: 'scared', text: 'Я этого не печатал...' }], nextKickPhase);
          // на узком экране портреты закрыли бы картинку
          if (matchMedia('(orientation: portrait) and (max-width: 699px)').matches) {
            ['dialogue-avatar', 'dialogue-avatar-right'].forEach(id => document.getElementById(id).classList.add('hidden'));
          }
        }
      }

      const ZHENYA_LOOK = {
        workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc', pantsColor: '#3f444c',
        longHair: '#4a3426', glasses: true, mustache: true
      };

      // Женя сидит на полу, ноги вперёд
      function drawSittingZhenya(x, y, facing, rot, holding) {
        ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1); ctx.rotate(-rot);
        ctx.fillStyle = '#3f444c'; ctx.fillRect(-6, -12, 34, 10);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(16, -12, 3, 10);
        ctx.fillStyle = '#111827'; ctx.fillRect(27, -17, 7, 15);
        // корпус и голова те же, что у стоящего, только опущены
        ctx.save(); ctx.beginPath(); ctx.rect(-40, -120, 80, 112); ctx.clip();
        drawCharacter(0, 22, { ...ZHENYA_LOOK, facing: 1 });
        ctx.restore();
        if (holding) {
          ctx.strokeStyle = '#4b5563'; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(8, -36); ctx.lineTo(22, -28); ctx.stroke();
          drawSheet(29, -32, -0.35, '#f472b6');
        }
        ctx.restore();
      }

      function drawKickScene(groundY) {
        if (!kick || gameState.scene !== kick.scene) return;
        const [name, sec] = KICK_PHASES[kick.i];
        const { doorX, dir } = kick;
        if (kick.i <= 6) { // дверь распахнута до того, как Женя приземлится
          const open = name === 'open' ? Math.min(1, kick.time / 0.4) : name === 'sit' ? Math.max(0, 1 - kick.time / 0.2) : 1;
          ctx.fillStyle = '#05070c'; ctx.fillRect(doorX - 34, groundY - 116, 68, 116);
          const w = 68 * (1 - open * 0.8);
          ctx.fillStyle = '#5a3210'; ctx.fillRect(dir > 0 ? doorX - 34 : doorX + 34 - w, groundY - 116, w, 116);
        }
        for (const s of kick.sheets) drawSheet(s.x, groundY - 5 - s.y, s.a, s.color);
        // при полёте он смотрит на дверь, спиной вперёд
        if (name === 'open' || name === 'boot') {
          drawCharacter(doorX + dir * 4, groundY, { ...ZHENYA_LOOK, facing: -dir });
        } else if (name === 'rise' && kick.time > sec / 2 || name === 'walk' || name === 'fade') {
          const face = OFFICE_WIDTH / 2 >= kick.x ? 1 : -1;
          ctx.save(); if (name === 'fade') ctx.globalAlpha = Math.max(0, 1 - kick.time / sec);
          drawCharacter(kick.x, groundY, { ...ZHENYA_LOOK, facing: face, walkPhase: name === 'walk' ? Date.now() / 110 : 0 });
          ctx.restore();
        } else {
          drawSittingZhenya(kick.x, groundY - kick.lift, -dir, kick.rot, name === 'look' || name === 'back' || name === 'pause' || (name === 'pick' && kick.time > 0.4));
        }
        if (name === 'boot' || (name === 'fly' && kick.time < 0.35)) { // нога начальника
          const reach = name === 'boot' ? Math.min(1, kick.time / 0.12) : 1;
          ctx.save(); ctx.translate(doorX - dir * 18, groundY - 36); ctx.scale(dir, 1);
          ctx.fillStyle = '#1f2937'; ctx.fillRect(-8, -8, 14 + reach * 34, 15);
          ctx.fillStyle = '#0b0f19'; ctx.beginPath(); ctx.roundRect(4 + reach * 34, -12, 18, 24, 5); ctx.fill();
          ctx.restore();
          if (name === 'fly' || reach === 1) {
            ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < 16; i++) {
              const r = i % 2 ? 14 : 34, a = i * Math.PI / 8;
              ctx.lineTo(doorX + dir * 45 + Math.cos(a) * r, groundY - 40 + Math.sin(a) * r);
            }
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#991b1b'; ctx.font = 'bold 15px Inter, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('БАМ!', doorX + dir * 45, groundY - 35);
          }
        }
      }

      // Крупный план: руки Жени и листок
      function drawKickCloseup(cw, ch, groundY, zoom) {
        if (!kick) return;
        const [name, sec] = KICK_PHASES[kick.i];
        if (name !== 'look' && name !== 'back') return;
        const p = name === 'look' ? Math.min(1, kick.time / 0.6) : Math.max(0, 1 - kick.time / sec);
        const k = p * p * (3 - 2 * p);
        const img = kick.art ? SHEET_ART[kick.art - 1] : null;
        // ширина листа по пропорциям картинки, чтобы ничего не обрезать
        const half = img && img.naturalWidth ? 180 * img.naturalWidth / img.naturalHeight : 130;
        // пока открыт диалог, лист уезжает выше него
        const top = activeDialogue ? ui.dialogueBox.getBoundingClientRect().top - 8 : ch;
        const head = cw <= ch && cw < 700 ? 105 : 0; // место под плашки сверху
        const room = Math.max(70, top - head);
        kick.area = kick.area ? kick.area + (room - kick.area) * 0.15 : room;
        const full = Math.min(cw / (half * 2 + 100), kick.area / 385);
        const fromX = (kick.x - cameraX) * zoom, fromY = groundY - 30 * zoom;
        const t = Date.now() / 1000;
        ctx.save();
        ctx.fillStyle = 'rgba(2,6,23,' + 0.92 * k + ')'; ctx.fillRect(0, 0, cw, ch);
        ctx.globalAlpha = Math.min(1, k * 2);
        ctx.translate(fromX + (cw / 2 - fromX) * k, fromY + (head + kick.area / 2 + 10 * full - fromY) * k);
        const scale = full * (0.1 + 0.9 * k);
        ctx.scale(scale, scale);
        ctx.translate(Math.sin(t * 31) * 1.2, Math.cos(t * 27) * 1.2); // руки дрожат
        ctx.rotate(-0.03);
        if (img) {
          ctx.fillStyle = '#fff'; ctx.fillRect(-half - 6, -196, half * 2 + 12, 372);
          if (img.naturalWidth) ctx.drawImage(img, -half, -190, half * 2, 360);
        } else drawSurpriseArt();
        for (const side of [-1, 1]) {
          ctx.save(); ctx.translate(side * (half - 120), 0); drawZhenyaHand(side); ctx.restore();
        }
        ctx.restore();
      }

      // Картинка на листе (центр листа в 0,0; размер 260×360)
      function drawSurpriseArt() {
        ctx.fillStyle = '#fff7fb'; ctx.fillRect(-130, -190, 260, 360);
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.strokeRect(-130, -190, 260, 360);
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath(); ctx.moveTo(0, 105);
        ctx.bezierCurveTo(-190, -10, -100, -170, 0, -80);
        ctx.bezierCurveTo(100, -170, 190, -10, 0, 105); ctx.fill();
        for (const side of [-1, 1]) { // два чиби-слесаря, щека к щеке
          ctx.save(); ctx.translate(side * 43, -10); ctx.rotate(-side * 0.14);
          ctx.fillStyle = side < 0 ? '#2563eb' : '#475569';
          ctx.beginPath(); ctx.roundRect(-30, 36, 60, 55, 18); ctx.fill();
          ctx.fillStyle = '#fde3c8'; ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = side < 0 ? '#f8fafc' : '#facc15';
          ctx.beginPath(); ctx.arc(0, -17, 43, Math.PI, 0); ctx.fill(); ctx.fillRect(-48, -20, 96, 8);
          ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
          for (const eye of [-14, 14]) { ctx.beginPath(); ctx.arc(eye, 5, 7, Math.PI, 0); ctx.stroke(); }
          ctx.beginPath(); ctx.arc(0, 17, 8, 0.2, Math.PI - 0.2); ctx.stroke();
          ctx.fillStyle = 'rgba(244,114,182,0.6)';
          for (const cheek of [-25, 25]) { ctx.beginPath(); ctx.ellipse(cheek, 17, 9, 5, 0, 0, Math.PI * 2); ctx.fill(); }
          ctx.restore();
        }
        ctx.textAlign = 'center'; ctx.fillStyle = '#be185d';
        ctx.font = 'bold 30px Inter, sans-serif'; ctx.fillText('♥   ♥   ♥', 0, -135);
        ctx.fillStyle = '#1e293b'; ctx.font = 'bold 17px Inter, sans-serif';
        ctx.fillText('Виктор', -55, 111); ctx.fillText('Александр', 55, 111);
        ctx.fillStyle = '#be185d'; ctx.fillText('ЛЮБОВЬ В РЕМОНТНОМ', 0, 140);
        ctx.fillText('ЦЕХЕ. Глава 1', 0, 160);
      }

      function drawZhenyaHand(side) {
        ctx.save(); ctx.scale(side, 1);
        ctx.fillStyle = '#4b5563'; // рукав
        ctx.beginPath(); ctx.moveTo(122, 120); ctx.lineTo(190, 100); ctx.lineTo(300, 330); ctx.lineTo(180, 370); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(163, 196); ctx.lineTo(232, 170); ctx.stroke();
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(125, 126); ctx.lineTo(188, 108); ctx.stroke();
        ctx.fillStyle = '#f0c4a0'; ctx.strokeStyle = '#a16207'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(148, 82, 30, 50, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.roundRect(126, 42 + i * 25, 44, 21, 10); ctx.fill(); ctx.stroke(); }
        ctx.restore();
      }

      // --- КАМЕРА СЛЕДИТ ЗА ЖЕНЕЙ (пока есть ещё не показанные картинки) ---
      let watching = false, watchLast = null;
      const WATCH_SEC = 10;

      const freeToWatch = () => !activeDialogue && !gameState.modalOpen && !isTransitioning && !escort && !b3Active &&
        !gameState.isPlayerChanging && !gameState.isPlayerShowering && ui.vendingModal.classList.contains('hidden') &&
        !zombies.some(z => z.hp > 0);

      function watchView() {
        if (kick) return { scene: kick.scene, x: kick.x };
        if (courier.mode === 'copy') return { scene: 'office', x: COPY_X - 60 };
        if (courier.mode === 'carry') return { scene: courier.floor === 2 ? 'office_2f' : 'office', x: courier.x };
        return null;
      }

      function updateWatch() {
        if (!watching) return;
        inspectorGrace = Math.max(inspectorGrace, 5);
        const view = watchView();
        if (view) watchLast = view;
        else if (!activeDialogue) { // Женя ушёл — возвращаемся к Иванне
          watching = false; watchLast = null;
          const viewW = innerWidth / sceneZoom(gameState.scene, innerWidth, innerHeight);
          cameraX = framedCameraX(getCurrentWorldWidth(), viewW, gameState.playerX);
        }
      }

      function updateCourier(dt) {
        const near = courier.mode === 'copy' && (watching || gameState.scene === 'office' && Math.abs(gameState.playerX - PRINT_TABLE_X) < 600);
        if (near && !courier.stopSound) courier.stopSound = loopSfx('print', 0.35);
        else if (!near && courier.stopSound) { courier.stopSound(); courier.stopSound = null; }

        if (courier.mode === 'copy') {
          courier.left -= dt;
          // с сюрпризом в лотке он не заканчивает, пока Иванна не придёт посмотреть
          const unseen = courier.yaoi && artShown < 5;
          if (unseen && !watching && courier.left <= WATCH_SEC) {
            if (freeToWatch()) { watching = true; stopSpray(); sprayHeldDown = false; gameState.walkPhase = 0; }
            else courier.left = WATCH_SEC; // ждём, пока Иванна освободится
          }
          if (courier.yaoi && !unseen && gameState.scene !== 'office') courier.left = Math.max(courier.left, 12);
          if (courier.left <= 0) startCarry();
        } else if (courier.mode === 'carry') {
          const stairs = courier.floor === 1 && courier.chief.floor === 2;
          const target = stairs ? OFFICE_WIDTH - 120 : courier.chief.x;
          const d = target - courier.x;
          if (Math.abs(d) > 3) courier.x += Math.sign(d) * Math.min(Math.abs(d), 150 * dt);
          else if (stairs) { courier.floor = 2; courier.x = OFFICE_WIDTH / 2; }
          else {
            courier.inside += dt;
            if (courier.inside >= 2.5 && !activeDialogue && !gameState.modalOpen && !isTransitioning) {
              courier.mode = 'gone';
              if (courier.yaoi) { chiefScream(); courier.yaoi = 0; }
            }
          }
        }
      }

      // Листок: цветной - с тем самым сюрпризом (розовый фон и сердечко)
      function drawSheet(x, y, angle, color) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
        ctx.fillStyle = color || '#f8fafc'; ctx.fillRect(-8, -5, 16, 10);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 0.8; ctx.strokeRect(-8, -5, 16, 10);
        if (color) { ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♥', 0, 3.5); }
        ctx.restore();
      }
      const SHEET_COLORS = ['#f472b6', '#a78bfa', '#38bdf8', '#fb7185'];

      function drawCopyStation(groundY) {
        const x = PRINT_TABLE_X;
        ctx.fillStyle = '#451a03'; ctx.fillRect(x - 32, groundY - 40, 6, 40); ctx.fillRect(x + 26, groundY - 40, 6, 40);
        ctx.fillStyle = '#92400e'; ctx.fillRect(x - 40, groundY - 46, 80, 8);
        drawPrinter(x, groundY - 46);
        if (courier.mode !== 'copy') return;
        const t = Date.now() / 1000, done = 1 - courier.left / COPY_SEC;
        // стопка растёт, из принтера вылетают новые листы
        for (let i = 0; i < 2 + Math.floor(done * 10); i++) drawSheet(x - 28, groundY - 50 - i * 2, 0, courier.yaoi && i % 2 ? SHEET_COLORS[i % 4] : null);
        for (let i = 0; i < 3; i++) {
          const p = (t * 0.8 + i / 3) % 1, n = Math.floor(t * 0.8 + i / 3) * 3 + i;
          drawSheet(x - 4 - p * 26, groundY - 76 + p * p * 24, -p * 0.7, courier.yaoi && n % 2 === 0 ? SHEET_COLORS[n % 4] : null);
        }
      }

      function drawCourier(groundY, floor) {
        if (courier.mode !== 'carry' || courier.floor !== floor || courier.inside > 0) return;
        const target = courier.floor === 1 && courier.chief.floor === 2 ? OFFICE_WIDTH - 120 : courier.chief.x;
        const dir = target >= courier.x ? 1 : -1;
        drawCharacter(courier.x, groundY, { facing: dir, walkPhase: Date.now() / 110, workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc', pantsColor: '#3f444c', longHair: '#4a3426', glasses: true, mustache: true });
        for (let i = 0; i < 8; i++) drawSheet(courier.x + dir * 16, groundY - 42 - i * 2.5, 0, courier.yaoi && i % 2 ? SHEET_COLORS[i % 4] : null);
      }

      let officeNPCs1F = [];
      let officeNPCs2F = [];

      function pickDifferentPoint(points, currentX) {
        const candidates = points.filter(px => Math.abs(px - currentX) > 40);
        return candidates[Math.floor(Math.random() * candidates.length)];
      }

      function createOfficeNPCList(points, presets) {
        return presets.map((p, idx) => {
          const startX = points[(idx * 2 + 1) % points.length];
          const targetX = pickDifferentPoint(points, startX);
          return {
            ...p,
            x: startX,
            targetX,
            speed: 45 + Math.random() * 20,
            facing: targetX >= startX ? 1 : -1,
            walkPhase: 0,
            state: idx === 0 ? 'walking' : 'hidden',
            waitTimer: idx === 0 ? 0 : (4 + idx * 6 + Math.random() * 5),
            alpha: idx === 0 ? 1 : 0,
            isOffice: true
          };
        });
      }

      function initOfficeNPCs() {
        const presets1F = [
          { jacketColor: '#1e3a8a', accentColor: '#93c5fd', pantsColor: '#0f172a', folderColor: '#f8fafc' },
          { jacketColor: '#0f766e', accentColor: '#99f6e4', pantsColor: '#1f2937', folderColor: '#fde68a' },
          { jacketColor: '#4c1d95', accentColor: '#ddd6fe', pantsColor: '#1e293b', folderColor: '#e2e8f0' }
        ];
        const presets2F = [
          { jacketColor: '#7f1d1d', accentColor: '#fecaca', pantsColor: '#1f2937', folderColor: '#f8fafc' },
          { jacketColor: '#1e40af', accentColor: '#bfdbfe', pantsColor: '#0f172a', folderColor: '#fef08a' }
        ];
        officeNPCs1F = createOfficeNPCList(OFFICE_1F_POINTS, presets1F);
        officeNPCs2F = createOfficeNPCList(OFFICE_2F_POINTS, presets2F);
      }

      function updateOfficeNPCs(dt) {
        const is1F = gameState.scene === 'office';
        const is2F = gameState.scene === 'office_2f';
        if (!is1F && !is2F) return;
        const list = is1F ? officeNPCs1F : officeNPCs2F;
        const points = is1F ? OFFICE_1F_POINTS : OFFICE_2F_POINTS;

        for (const npc of list) {
          if (npc.state === 'hidden') {
            npc.waitTimer -= dt;
            if (npc.waitTimer <= 0) {
              npc.targetX = pickDifferentPoint(points, npc.x);
              npc.facing = npc.targetX >= npc.x ? 1 : -1;
              npc.state = 'entering';
            }
          } else if (npc.state === 'entering') {
            npc.alpha = Math.min(1, npc.alpha + dt * 2.5);
            if (npc.alpha >= 1) npc.state = 'walking';
          } else if (npc.state === 'walking') {
            const dist = npc.targetX - npc.x;
            if (Math.abs(dist) <= 4) {
              npc.x = npc.targetX;
              npc.walkPhase = 0;
              npc.state = 'exiting';
            } else {
              npc.facing = Math.sign(dist);
              npc.x += npc.facing * npc.speed * dt;
              npc.walkPhase += dt * 7.2;
            }
          } else if (npc.state === 'exiting') {
            npc.alpha = Math.max(0, npc.alpha - dt * 2.5);
            if (npc.alpha <= 0) {
              npc.state = 'hidden';
              npc.waitTimer = 10 + Math.random() * 15;
            }
          }
        }
      }

      // --- ЖИВЫЕ NPC В СБО (БАНЯ): 4 МУЖЧИНЫ И 4 ЖЕНЩИНЫ ---
      const SBO_DOOR_HALL_X = 120;
      const SBO_DOOR_SHOWER_X = SBO_LOCKER_WIDTH - 120;
      const SBO_SHOWER_EXIT_X = 120;
      function getShowerHeadX(showerIdx) {
        return 240 + showerIdx * 112 + 52;
      }

      let sboMenNPCs = [];
      let sboWomenNPCs = [];

      function createSboNPCList(isWomen, presets) {
        return presets.map((p, idx) => {
          const lockerX = getLockerX(p.lockerIdx);
          const showerX = getShowerHeadX(idx);
          let state = 'hidden';
          let room = 'locker';
          let x = SBO_DOOR_HALL_X;
          let outfit = 'work';
          let alpha = 0;
          let waitTimer = 0;
          let progress = 0;
          let facing = 1;

          if (idx === 0) {
            state = 'to_locker_undress'; room = 'locker'; x = lockerX - 95; outfit = 'work'; alpha = 1; facing = 1;
          } else if (idx === 1) {
            state = 'undressing'; room = 'locker'; x = lockerX; outfit = 'work'; alpha = 1; progress = 0.35; facing = 1;
          } else if (idx === 2) {
            state = 'showering'; room = 'shower'; x = showerX; outfit = 'towel'; alpha = 1; progress = 0.4; facing = -1;
          } else if (idx === 3) {
            state = 'to_locker_dress'; room = 'locker'; x = lockerX + 180; outfit = 'towel'; alpha = 1; facing = -1;
          }

          return {
            ...p,
            isWomen,
            showerIdx: idx,
            lockerX,
            showerX,
            x,
            room,
            state,
            outfit,
            speed: 54 + Math.random() * 18,
            facing,
            walkPhase: 0,
            alpha,
            waitTimer,
            progress,
            actionDuration: 4.5 + Math.random() * 1.5,
            showerDuration: 6.0 + Math.random() * 2.0
          };
        });
      }

      function initSboNPCs() {
        const menPresets = [
          { lockerIdx: 0, workJacket: '#1e3a8a', workAccent: '#f59e0b', workPants: '#1f2937', helmetColor: '#facc15', towelColor: '#e2e8f0', homeJacket: '#15803d', homeAccent: '#bbf7d0', homePants: '#1e293b', hairColor: '#3b2f2f' },
          { lockerIdx: 2, workJacket: '#4b5563', workAccent: '#dc2626', workPants: '#111827', helmetColor: '#fb923c', towelColor: '#bae6fd', homeJacket: '#7c2d12', homeAccent: '#fed7aa', homePants: '#334155', hairColor: '#1f2937' },
          { lockerIdx: 5, workJacket: '#0f766e', workAccent: '#fde047', workPants: '#1e293b', helmetColor: '#f8fafc', towelColor: '#cbd5e1', homeJacket: '#3730a3', homeAccent: '#c7d2fe', homePants: '#0f172a', hairColor: '#5c4033' },
          { lockerIdx: 9, workJacket: '#334155', workAccent: '#38bdf8', workPants: '#111827', helmetColor: '#facc15', towelColor: '#f1f5f9', homeJacket: '#9a3412', homeAccent: '#ffedd5', homePants: '#1e293b', hairColor: '#27272a' }
        ];
        const womenPresets = [
          { lockerIdx: 1, workJacket: '#1e40af', workAccent: '#93c5fd', workPants: '#1e293b', helmetColor: '#f8fafc', towelColor: '#f472b6', homeJacket: '#be185d', homeAccent: '#fbcfe8', homePants: '#334155', hairColor: '#451a03' },
          { lockerIdx: 4, workJacket: '#047857', workAccent: '#a7f3d0', workPants: '#1f2937', helmetColor: '#fde047', towelColor: '#f9a8d4', homeJacket: '#7e22ce', homeAccent: '#e9d5ff', homePants: '#1e293b', hairColor: '#92400e' },
          { lockerIdx: 8, workJacket: '#374151', workAccent: '#fbbf24', workPants: '#0f172a', helmetColor: '#f8fafc', towelColor: '#ec4899', homeJacket: '#0369a1', homeAccent: '#bae6fd', homePants: '#1e293b', hairColor: '#1f2937' },
          { lockerIdx: 11, workJacket: '#4c1d95', workAccent: '#ddd6fe', workPants: '#1e293b', helmetColor: '#fb923c', towelColor: '#fb7fc0', homeJacket: '#b91c1c', homeAccent: '#fecaca', homePants: '#0f172a', hairColor: '#713f12' }
        ];
        sboMenNPCs = createSboNPCList(false, menPresets);
        sboWomenNPCs = createSboNPCList(true, womenPresets);
      }

      function updateSboNPCList(list, dt) {
        for (const npc of list) {
          switch (npc.state) {
            case 'hidden':
              npc.waitTimer -= dt;
              if (npc.waitTimer <= 0) {
                npc.room = 'locker'; npc.x = SBO_DOOR_HALL_X; npc.outfit = 'work';
                npc.facing = 1; npc.progress = 0; npc.state = 'entering_hall';
              }
              break;
            case 'entering_hall':
              npc.alpha = Math.min(1, npc.alpha + dt * 2.5);
              if (npc.alpha >= 1) npc.state = 'to_locker_undress';
              break;
            case 'to_locker_undress': {
              const dist = npc.lockerX - npc.x;
              if (Math.abs(dist) <= 3) {
                npc.x = npc.lockerX; npc.walkPhase = 0; npc.progress = 0; npc.state = 'undressing';
              } else {
                npc.facing = Math.sign(dist); npc.x += npc.facing * npc.speed * dt; npc.walkPhase += dt * 7.5;
              }
              break;
            }
            case 'undressing':
              npc.progress += dt / npc.actionDuration;
              if (npc.progress >= 1) {
                npc.progress = 0; npc.outfit = 'towel'; npc.state = 'to_shower_door';
              }
              break;
            case 'to_shower_door': {
              const dist = SBO_DOOR_SHOWER_X - npc.x;
              if (Math.abs(dist) <= 3) {
                npc.x = SBO_DOOR_SHOWER_X; npc.walkPhase = 0; npc.state = 'exiting_to_shower';
              } else {
                npc.facing = Math.sign(dist); npc.x += npc.facing * npc.speed * dt; npc.walkPhase += dt * 7.5;
              }
              break;
            }
            case 'exiting_to_shower':
              npc.alpha = Math.max(0, npc.alpha - dt * 3.0);
              if (npc.alpha <= 0) {
                npc.room = 'shower'; npc.x = SBO_SHOWER_EXIT_X; npc.facing = 1; npc.state = 'entering_shower';
              }
              break;
            case 'entering_shower':
              npc.alpha = Math.min(1, npc.alpha + dt * 3.0);
              if (npc.alpha >= 1) npc.state = 'to_shower_head';
              break;
            case 'to_shower_head': {
              const dist = npc.showerX - npc.x;
              if (Math.abs(dist) <= 3) {
                npc.x = npc.showerX; npc.walkPhase = 0; npc.facing = -1; npc.progress = 0; npc.state = 'showering';
              } else {
                npc.facing = Math.sign(dist); npc.x += npc.facing * npc.speed * dt; npc.walkPhase += dt * 7.5;
              }
              break;
            }
            case 'showering':
              npc.progress += dt / npc.showerDuration;
              if (npc.progress >= 1) {
                npc.progress = 0; npc.state = 'to_shower_exit';
              }
              break;
            case 'to_shower_exit': {
              const dist = SBO_SHOWER_EXIT_X - npc.x;
              if (Math.abs(dist) <= 3) {
                npc.x = SBO_SHOWER_EXIT_X; npc.walkPhase = 0; npc.state = 'exiting_to_locker';
              } else {
                npc.facing = Math.sign(dist); npc.x += npc.facing * npc.speed * dt; npc.walkPhase += dt * 7.5;
              }
              break;
            }
            case 'exiting_to_locker':
              npc.alpha = Math.max(0, npc.alpha - dt * 3.0);
              if (npc.alpha <= 0) {
                npc.room = 'locker'; npc.x = SBO_DOOR_SHOWER_X; npc.facing = -1; npc.state = 'entering_locker_after_shower';
              }
              break;
            case 'entering_locker_after_shower':
              npc.alpha = Math.min(1, npc.alpha + dt * 3.0);
              if (npc.alpha >= 1) npc.state = 'to_locker_dress';
              break;
            case 'to_locker_dress': {
              const dist = npc.lockerX - npc.x;
              if (Math.abs(dist) <= 3) {
                npc.x = npc.lockerX; npc.walkPhase = 0; npc.progress = 0; npc.state = 'dressing';
              } else {
                npc.facing = Math.sign(dist); npc.x += npc.facing * npc.speed * dt; npc.walkPhase += dt * 7.5;
              }
              break;
            }
            case 'dressing':
              npc.progress += dt / npc.actionDuration;
              if (npc.progress >= 1) {
                npc.progress = 0; npc.outfit = 'home'; npc.state = 'to_hall_exit';
              }
              break;
            case 'to_hall_exit': {
              const dist = SBO_DOOR_HALL_X - npc.x;
              if (Math.abs(dist) <= 3) {
                npc.x = SBO_DOOR_HALL_X; npc.walkPhase = 0; npc.state = 'exiting_hall';
              } else {
                npc.facing = Math.sign(dist); npc.x += npc.facing * npc.speed * dt; npc.walkPhase += dt * 7.5;
              }
              break;
            }
            case 'exiting_hall':
              npc.alpha = Math.max(0, npc.alpha - dt * 2.5);
              if (npc.alpha <= 0) {
                npc.state = 'hidden'; npc.waitTimer = 6 + Math.random() * 8;
              }
              break;
          }
        }
      }

      function updateSboNPCs(dt) {
        updateSboNPCList(sboMenNPCs, dt);
        updateSboNPCList(sboWomenNPCs, dt);
      }

      function drawProgressBar(x, y, pct, label) {
        ctx.save();
        const w = 54, h = 9;
        ctx.fillStyle = 'rgba(15,23,42,0.88)';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x - w / 2, y, w, h, 4);
        ctx.fill();
        ctx.stroke();

        const fillW = Math.max(0, Math.min(1, pct)) * (w - 4);
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.roundRect(x - w / 2 + 2, y + 2, fillW, h - 4, 2);
        ctx.fill();

        if (label) {
          ctx.font = 'bold 10px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(15,23,42,0.85)';
          ctx.fillText(label, x + 1, y - 3);
          ctx.fillStyle = '#bbf7d0';
          ctx.fillText(label, x, y - 4);
        }
        ctx.restore();
      }

      // --- КРАСНАЯ ШЕСТИКОНЕЧНАЯ ЭМБЛЕМА (МЕТИНВЕСТ) НА КАСКЕ ---
      function drawMetinvestEmblem(c, cx, cy, r) {
        c.save();
        c.translate(cx, cy);
        c.strokeStyle = '#dc2626';
        c.fillStyle = '#dc2626';
        c.lineWidth = Math.max(1.2, r * 0.28);
        c.lineJoin = 'round';
        c.beginPath();
        for (let i = 0; i < 12; i++) {
          const angle = (i * Math.PI) / 6 - Math.PI / 2;
          const rad = i % 2 === 0 ? r : r * 0.56;
          const px = Math.cos(angle) * rad;
          const py = Math.sin(angle) * rad;
          if (i === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
        c.closePath();
        c.stroke();
        c.fillStyle = '#f8fafc';
        c.beginPath();
        c.arc(0, 0, r * 0.34, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }

      // --- ОТРИСОВКА ИНТЕРАКТИВНОГО ШКАФЧИКА №21 (ЖДЦ. Иванна База) ---
      function drawLockerModalCanvas() {
        const lc = ui.lockerCanvas;
        if (!lc) return;
        const c = lc.getContext('2d');
        const w = lc.width, h = lc.height;
        const outfit = gameState.playerOutfit; // 'work' | 'civilian' | 'towel'

        c.clearRect(0, 0, w, h);

        // Фон комнаты
        c.fillStyle = '#cbd5e1';
        c.fillRect(0, 0, w, h);

        // Внешний корпус металлического шкафчика
        const bx = 42, by = 22, bw = 290, bh = 396;
        c.fillStyle = '#94a3b8';
        c.fillRect(bx, by, bw, bh);
        c.strokeStyle = '#475569';
        c.lineWidth = 3;
        c.strokeRect(bx, by, bw, bh);

        // Внутренняя полость
        const ix = bx + 14, iy = by + 14, iw = bw - 28, ih = bh - 28;
        const bgGrad = c.createLinearGradient(ix, iy, ix, iy + ih);
        bgGrad.addColorStop(0, '#cbd5e1');
        bgGrad.addColorStop(0.5, '#e2e8f0');
        bgGrad.addColorStop(1, '#cbd5e1');
        c.fillStyle = bgGrad;
        c.fillRect(ix, iy, iw, ih);
        c.strokeStyle = '#64748b';
        c.lineWidth = 1.5;
        c.strokeRect(ix, iy, iw, ih);

        // Заклёпки по углам
        c.fillStyle = '#64748b';
        [[bx+7,by+7],[bx+bw-7,by+7],[bx+7,by+bh-7],[bx+bw-7,by+bh-7]].forEach(([rx,ry]) => {
          c.beginPath(); c.arc(rx, ry, 2.5, 0, Math.PI * 2); c.fill();
        });

        // --- ВЕРХНЯЯ ПОЛКА ---
        const shelfY = iy + 96;
        c.fillStyle = '#f1f5f9';
        c.fillRect(ix, shelfY, iw, 10);
        c.strokeStyle = '#64748b';
        c.strokeRect(ix, shelfY, iw, 10);
        c.fillStyle = '#94a3b8';
        c.fillRect(ix, shelfY + 10, iw, 5);

        // Чёрная вязаная шапка с ушками (лежит на полке, если НЕ в гражданском)
        if (outfit !== 'civilian') {
          c.save();
          c.translate(ix + 58, shelfY);
          // Помпоны/ушки
          c.fillStyle = '#1f2937';
          c.beginPath(); c.arc(-22, -40, 9, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(22, -40, 9, 0, Math.PI * 2); c.fill();
          // Основная часть шапки
          c.fillStyle = '#1e293b';
          c.beginPath();
          c.arc(0, -14, 28, Math.PI, 0);
          c.lineTo(28, -2); c.lineTo(-28, -2);
          c.closePath(); c.fill();
          // Отворот
          c.fillStyle = '#334155';
          c.beginPath(); c.roundRect(-30, -13, 60, 13, 4); c.fill();
          c.strokeStyle = '#0f172a'; c.lineWidth = 1.5; c.stroke();
          // Вязаная фактура
          c.strokeStyle = 'rgba(255,255,255,0.12)';
          for (let vx = -22; vx <= 22; vx += 7) {
            c.beginPath(); c.moveTo(vx, -12); c.lineTo(vx, -1); c.stroke();
          }
          c.restore();
        }

        // Шампунь, два мыла и радужная мочалка (убираются, когда Иванна раздевается купаться)
        if (outfit !== 'towel') {
          // Флакон шампуня
          c.save();
          c.translate(ix + 148, shelfY);
          c.fillStyle = '#cbd5e1';
          c.beginPath(); c.roundRect(-12, -52, 24, 52, 7); c.fill();
          c.strokeStyle = '#64748b'; c.lineWidth = 1.2; c.stroke();
          c.fillStyle = '#f8fafc';
          c.fillRect(-9, -36, 18, 22);
          c.fillStyle = '#38bdf8';
          c.fillRect(-6, -58, 12, 7);
          c.restore();

          // Два куска мыла
          c.fillStyle = '#fef3c7';
          c.strokeStyle = '#b45309';
          c.lineWidth = 1;
          c.beginPath(); c.roundRect(ix + 162, shelfY - 12, 28, 12, 3); c.fill(); c.stroke();
          c.fillStyle = '#fde68a';
          c.beginPath(); c.roundRect(ix + 164, shelfY - 23, 26, 11, 3); c.fill(); c.stroke();

          // Радужная мочалка
          c.save();
          c.translate(ix + 220, shelfY - 24);
          // Шнурок
          c.strokeStyle = '#d6d3d1'; c.lineWidth = 2;
          c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(6, 40, -2, 42); c.quadraticCurveTo(-8, 40, 0, 14); c.stroke();
          const puffColors = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#c084fc'];
          puffColors.forEach((col, i) => {
            const ang = (i / puffColors.length) * Math.PI * 2;
            c.fillStyle = col;
            c.beginPath();
            c.arc(Math.cos(ang) * 10, Math.sin(ang) * 9, 11, 0, Math.PI * 2);
            c.fill();
          });
          c.fillStyle = '#fde68a';
          c.beginPath(); c.arc(0, 0, 8, 0, Math.PI * 2); c.fill();
          c.restore();
        } else {
          // Подпись что вещи взяты в душ
          c.fillStyle = 'rgba(100,116,139,0.75)';
          c.font = 'italic 10px Inter, sans-serif';
          c.textAlign = 'center';
          c.fillText('Шампунь и мочалка в душе', ix + 188, shelfY - 14);
        }

        // --- ШТАНГА ДЛЯ ВЕШАЛОК ---
        const rodY = shelfY + 34;
        c.fillStyle = '#94a3b8';
        c.fillRect(ix, rodY, iw, 7);
        c.strokeStyle = '#475569';
        c.lineWidth = 1;
        c.strokeRect(ix, rodY, iw, 7);

        // Вспомогательная функция крючка вешалки
        function drawHanger(hx, hy) {
          c.strokeStyle = '#475569';
          c.lineWidth = 2.5;
          c.beginPath();
          c.arc(hx, hy - 3, 5, Math.PI, 0);
          c.lineTo(hx, hy + 8);
          c.moveTo(hx, hy + 8); c.lineTo(hx - 26, hy + 24);
          c.moveTo(hx, hy + 8); c.lineTo(hx + 26, hy + 24);
          c.stroke();
        }

        // 1) КРЕМОВАЯ КУРТКА с меховым капюшоном (висит, если НЕ в гражданском)
        if (outfit !== 'civilian') {
          const jx = ix + 105, jy = rodY + 26;
          drawHanger(jx, rodY + 2);
          // Капюшон с мехом
          c.fillStyle = '#d6c3a5';
          c.beginPath(); c.ellipse(jx, jy + 6, 26, 12, 0, Math.PI, 0); c.fill();
          c.strokeStyle = '#a89271'; c.lineWidth = 2; c.stroke();
          // Рукава кремовые
          c.fillStyle = '#efe1c6';
          c.strokeStyle = '#8b7355';
          c.lineWidth = 1.5;
          c.beginPath(); c.roundRect(jx - 44, jy + 10, 18, 86, 6); c.fill(); c.stroke();
          c.beginPath(); c.roundRect(jx + 26, jy + 10, 18, 86, 6); c.fill(); c.stroke();
          // Корпус куртки (кремовый цвет)
          c.fillStyle = '#f5ead6';
          c.beginPath();
          c.moveTo(jx - 28, jy + 6);
          c.lineTo(jx + 28, jy + 6);
          c.lineTo(jx + 34, jy + 114);
          c.lineTo(jx - 34, jy + 114);
          c.closePath();
          c.fill();
          c.stroke();
          // Молния и карманы
          c.strokeStyle = '#a89271';
          c.beginPath(); c.moveTo(jx, jy + 6); c.lineTo(jx, jy + 114); c.stroke();
          c.fillStyle = '#e5d4b7';
          c.fillRect(jx - 25, jy + 68, 18, 22); c.strokeRect(jx - 25, jy + 68, 18, 22);
          c.fillRect(jx + 7, jy + 68, 18, 22); c.strokeRect(jx + 7, jy + 68, 18, 22);
        }

        // 2) РАБОЧАЯ РОБА (стилизована под фото: тёмно-серая, красный воротник/вставки, белые полосы, флаг UA)
        if (outfit !== 'work') {
          const rx = ix + 195, ry = rodY + 26;
          drawHanger(rx, rodY + 2);
          // Рукава с красными вставками и белыми СОП
          c.fillStyle = '#4b5563';
          c.strokeStyle = '#1f2937';
          c.lineWidth = 1.5;
          c.beginPath(); c.roundRect(rx - 38, ry + 10, 16, 78, 5); c.fill(); c.stroke();
          c.beginPath(); c.roundRect(rx + 22, ry + 10, 16, 78, 5); c.fill(); c.stroke();
          // Красные боковые вставки
          c.fillStyle = '#dc2626';
          c.fillRect(rx - 25, ry + 16, 6, 56);
          c.fillRect(rx + 19, ry + 16, 6, 56);
          // Корпус куртки робы
          c.fillStyle = '#4b5563';
          c.fillRect(rx - 22, ry + 6, 44, 96);
          c.strokeRect(rx - 22, ry + 6, 44, 96);
          // Красный воротник
          c.fillStyle = '#dc2626';
          c.fillRect(rx - 18, ry + 2, 36, 9);
          // Белая светоотражающая полоса на рукавах
          c.fillStyle = '#f8fafc';
          c.fillRect(rx - 38, ry + 40, 16, 8);
          c.fillRect(rx + 22, ry + 40, 16, 8);
          // Флажок Украины на правом рукаве
          c.fillStyle = '#0057b7'; c.fillRect(rx - 36, ry + 22, 12, 4);
          c.fillStyle = '#ffd700'; c.fillRect(rx - 36, ry + 26, 12, 4);
          // Молния и карманы
          c.strokeStyle = '#dc2626'; c.lineWidth = 1.5;
          c.beginPath(); c.moveTo(rx, ry + 11); c.lineTo(rx, ry + 102); c.stroke();
          c.strokeStyle = '#1f2937'; c.lineWidth = 1;
          c.strokeRect(rx - 18, ry + 22, 14, 16);
          c.strokeRect(rx + 4, ry + 22, 14, 16);
          c.strokeRect(rx - 18, ry + 62, 14, 18);
          c.strokeRect(rx + 4, ry + 62, 14, 18);
        }

        // --- ПОЛ ШКАФЧИКА (НИЗ) ---
        const floorY = iy + ih - 8;

        // 1) Зимние ботинки с мехом (стоят слева)
        const drawBoot = (bx2) => {
          c.fillStyle = '#94a3b8';
          c.strokeStyle = '#334155';
          c.lineWidth = 1.5;
          c.beginPath(); c.roundRect(bx2, floorY - 52, 26, 44, 4); c.fill(); c.stroke();
          c.beginPath(); c.roundRect(bx2 - 2, floorY - 18, 36, 18, 6); c.fill(); c.stroke();
          // Меховая опушка
          c.fillStyle = '#e7e5e4';
          c.fillRect(bx2 - 2, floorY - 56, 30, 8);
          // Подошва
          c.fillStyle = '#475569';
          c.fillRect(bx2 - 3, floorY - 6, 38, 6);
        };
        drawBoot(ix + 14);
        drawBoot(ix + 54);

        // 2) Чёрный рюкзак (на полу, когда Иванна НЕ в гражданском)
        if (outfit !== 'civilian') {
          c.save();
          c.translate(ix + 132, floorY - 6);
          c.fillStyle = '#111827';
          c.strokeStyle = '#374151';
          c.lineWidth = 1.5;
          // Ручка сверху
          c.beginPath(); c.arc(0, -56, 8, Math.PI, 0); c.stroke();
          // Тело рюкзака
          c.beginPath(); c.roundRect(-24, -52, 48, 56, 10); c.fill(); c.stroke();
          // Передний карман на молнии
          c.fillStyle = '#1f2937';
          c.beginPath(); c.roundRect(-17, -28, 34, 24, 6); c.fill(); c.stroke();
          c.strokeStyle = '#9ca3af'; c.lineWidth = 1.5;
          c.beginPath(); c.moveTo(-14, -22); c.lineTo(14, -22); c.stroke();
          c.restore();
        }

        // 3) Пакет АТБ
        c.save();
        c.translate(ix + 206, floorY);
        c.fillStyle = '#f8fafc';
        c.strokeStyle = '#cbd5e1';
        c.lineWidth = 1.5;
        // Ручки пакета-майки
        c.beginPath();
        c.moveTo(-26, -54); c.lineTo(-22, -78); c.lineTo(-10, -78); c.lineTo(-10, -54);
        c.moveTo(26, -54); c.lineTo(22, -78); c.lineTo(10, -78); c.lineTo(10, -54);
        c.fill(); c.stroke();
        // Тело пакета
        c.beginPath();
        c.moveTo(-30, -54); c.lineTo(30, -54);
        c.lineTo(34, -2); c.lineTo(-34, -2);
        c.closePath();
        c.fill(); c.stroke();
        // Зелёная надпись сверху «ЗЕЛЕНИЙ ПАКЕТ»
        c.fillStyle = '#4d7c0f';
        c.font = '900 6.5px Inter, sans-serif';
        c.textAlign = 'center';
        c.fillText('ЗЕЛЕНИЙ ПАКЕТ', 0, -40);
        // Крупный красный логотип «АТБ»
        c.fillStyle = '#dc2626';
        c.font = 'italic 900 20px Inter, sans-serif';
        c.fillText('АТБ', 0, -18);
        // Зелёная трава внизу
        c.fillStyle = '#65a30d';
        c.fillRect(-33, -9, 66, 7);
        c.beginPath();
        for (let gx = -32; gx < 32; gx += 6) {
          c.moveTo(gx, -9); c.lineTo(gx + 3, -15); c.lineTo(gx + 6, -9);
        }
        c.fill();
        c.restore();

        // 4) Белая каска с красной эмблемой (кладётся вниз, когда Иванна НЕ в робе)
        if (outfit !== 'work') {
          c.save();
          c.translate(ix + 114, floorY - 4);
          c.fillStyle = '#f8fafc';
          c.strokeStyle = '#94a3b8';
          c.lineWidth = 1.5;
          c.beginPath();
          c.arc(0, -10, 22, Math.PI, 0);
          c.closePath();
          c.fill(); c.stroke();
          // Козырёк
          c.fillStyle = '#e2e8f0';
          c.fillRect(-25, -10, 50, 6);
          c.strokeRect(-25, -10, 50, 6);
          // Красная шестиконечная эмблема Метинвест
          drawMetinvestEmblem(c, 0, -21, 7.5);
          c.restore();
        }

        // --- ОТКРЫТАЯ ДВЕРЦА ШКАФЧИКА (СПРАВА) ---
        const dx = bx + bw + 4, dw = 136;
        c.fillStyle = '#cbd5e1';
        c.beginPath();
        c.moveTo(dx, by); c.lineTo(dx + dw, by + 16);
        c.lineTo(dx + dw, by + bh - 16); c.lineTo(dx, by + bh);
        c.closePath();
        c.fill();
        c.strokeStyle = '#475569';
        c.lineWidth = 2.5;
        c.stroke();

        // Прорези вентиляции сверху дверцы
        c.fillStyle = '#64748b';
        for (let vy = 0; vy < 4; vy++) {
          c.fillRect(dx + 34, by + 46 + vy * 12, 62, 5);
        }

        // Замок дверцы
        c.fillStyle = '#94a3b8';
        c.beginPath(); c.roundRect(dx + dw - 24, by + 200, 12, 24, 4); c.fill();
        c.strokeStyle = '#334155'; c.lineWidth = 1; c.stroke();

        // Крючок на дверце
        const hookX = dx + 56, hookY = by + 128;
        c.fillStyle = '#64748b';
        c.fillRect(hookX - 6, hookY - 8, 12, 18);

        // Длинное РОЗОВОЕ полотенце (убирается, когда Иванна раздета для душа)
        if (outfit !== 'towel') {
          c.save();
          c.translate(hookX, hookY + 2);
          c.fillStyle = '#f472b6';
          c.strokeStyle = '#be185d';
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(0, 0);
          c.quadraticCurveTo(-24, 40, -32, 165);
          c.lineTo(-10, 152);
          c.lineTo(4, 178);
          c.lineTo(24, 155);
          c.lineTo(32, 130);
          c.quadraticCurveTo(22, 40, 0, 0);
          c.closePath();
          c.fill();
          c.stroke();
          // Полоски и складки полотенца
          c.strokeStyle = 'rgba(255,255,255,0.45)';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(-24, 128); c.lineTo(24, 120);
          c.moveTo(-28, 140); c.lineTo(22, 132);
          c.stroke();
          c.restore();
        } else {
          c.fillStyle = 'rgba(100,116,139,0.75)';
          c.font = 'italic 10px Inter, sans-serif';
          c.textAlign = 'center';
          c.fillText('Полотенце', hookX, hookY + 34);
          c.fillText('в душе', hookX, hookY + 46);
        }

        // Обновление подписи статуса
        const labels = {
          work: 'Сейчас на Иванне: рабочая роба (с флагом и СОП) и белая каска с эмблемой',
          civilian: 'Сейчас на Иванне: кремовая куртка, чёрная шапка с ушками и чёрный рюкзак',
          towel: 'Сейчас на Иванне: длинное розовое полотенце (шампунь и мочалка с собой — можно в душ!)'
        };
        if (ui.lockerStatusHint) ui.lockerStatusHint.textContent = labels[outfit] || '';
      }

      function setLockerButtonsDisabled(disabled) {
        ui.lockerBtnWork.disabled = disabled;
        ui.lockerBtnCivilian.disabled = disabled;
        ui.lockerBtnShower.disabled = disabled;
        ui.lockerCloseBtn.disabled = disabled;
      }

      function openLockerModal() {
        gameState.modalOpen = true;
        drawLockerModalCanvas();
        ui.lockerLoadingOverlay.classList.add('hidden');
        setLockerButtonsDisabled(false);
        ui.lockerModal.classList.remove('hidden');
      }

      function closeLockerModal() {
        if (gameState.isPlayerChanging) return;
        gameState.modalOpen = false;
        ui.lockerModal.classList.add('hidden');
      }

      ui.lockerCloseBtn.addEventListener('click', closeLockerModal);
      function startPlayerOutfitChange(targetOutfit, label) {
        if (gameState.playerOutfit === targetOutfit || gameState.isPlayerChanging) return;
        playPaperRustle();
        // НЕ закрываем шкафчик — загрузка происходит прямо внутри камеры шкафчика
        gameState.isPlayerChanging = true;
        gameState.playerChangeProgress = 0;
        gameState.playerChangeLabel = label;
        gameState.playerPendingOutfit = targetOutfit;
        setLockerButtonsDisabled(true);
        ui.lockerLoadingLabel.textContent = label;
        ui.lockerLoadingBar.style.width = '0%';
        ui.lockerLoadingPct.textContent = '0%';
        ui.lockerLoadingOverlay.classList.remove('hidden');
      }
      ui.lockerBtnWork.addEventListener('click', () => {
        startPlayerOutfitChange('work', 'Одевается...');
      });
      ui.lockerBtnCivilian.addEventListener('click', () => {
        startPlayerOutfitChange('civilian', 'Одевается...');
      });
      ui.lockerBtnShower.addEventListener('click', () => {
        startPlayerOutfitChange('towel', 'Раздевается...');
      });

      // --- ОЧЕРЕДЬ К КОФЕАППАРАТУ У ЗАВОДОУПРАВЛЕНИЯ ---
      const QUEUE_FIRST_X = VENDING_MACHINE_X - 45;
      const QUEUE_STEP_X = 48;
      let vendingQueue = [];
      let leavingQueueNPCs = [];
      let lastFrameTime = performance.now();

      const WORKSHOP_JOKES = [
        'На заводе по изготовлению скотча не могут найти конец рабочего дня.',
        'Работник завода Иванов никогда не женится, потому что очень сильно боится БРАКА.',
        'Завод по производству медных тазов накрылся готовыми изделиями.',
        'Человек может вынести все, если снять охрану с проходной.',
        'Завод резино-технических изделий к своему столетию выпустил Царь-Клизму.',
        'Работник завода резиновых изделий, как никто другой умеет растянуть зарплату.',
        'Тульский завод медных тазов накрылся готовой продукцией.'
      ];

      let workshopChat = null;
      let smokingAreaGroup = [];
      let smokingChatState = { started: false, finished: false, lineIdx: 0, timer: 0, lineDuration: 5.4 };

      // --- ПОГОДА: солнце / лёгкий дождь / гроза ---
      const WEATHER = {
        sun:   { name: 'Солнечно',     toast: '☀ Выглянуло солнце',      drops: 0,   dim: 0,    sound: 0,    wet: 0 },
        rain:  { name: 'Лёгкий дождь', toast: '🌦 Пошёл лёгкий дождь',   drops: 170, dim: 0.34, sound: 0.07, wet: 18 },
        storm: { name: 'Гроза',        toast: '⛈ Ливень с грозой!',      drops: 620, dim: 0.55, sound: 0.22, wet: 5 }
      };
      let weatherTimer = 100, boltFlash = 0, boltTimer = 3, bolt = null, rainGain = null, playerWet = 0, wetOutfit = 'work', winTexture = null;
      const raining = () => gameState.weather !== 'sun';
      const isOutdoor = scene => scene === 'yard' || scene === 'checkpoint_street';

      function setWeather(kind, silent) {
        if (!WEATHER[kind]) return;
        gameState.weather = kind; weatherTimer = 150 + Math.random() * 150;
        boltFlash = 0; bolt = null; boltTimer = 1.5 + Math.random() * 3;
        if (raining() && vendingQueue.length) { // из-под дождя очередь расходится
          if (gameState.scene === 'yard') vendingQueue.forEach(n => leavingQueueNPCs.push({ ...n, dir: Math.random() < 0.5 ? -1 : 1, alpha: 1 }));
          vendingQueue.length = 0;
        }
        if (winTexture) { paintSeatWindow(winTexture.image.getContext('2d'), winTexture.image.width, winTexture.image.height); winTexture.needsUpdate = true; }
        if (!silent) showToast(WEATHER[kind].toast);
      }
      function randomWeather() {
        const r = Math.random();
        const next = r < 0.4 ? 'sun' : r < 0.72 ? 'rain' : 'storm';
        return next === gameState.weather ? (next === 'sun' ? 'rain' : 'sun') : next;
      }

      function noiseBuffer(sec) {
        const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * sec), audioCtx.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        return buf;
      }
      function setRainVolume(v) {
        if (!rainGain) {
          if (!v || !audioCtx) return;
          const src = audioCtx.createBufferSource(), hp = audioCtx.createBiquadFilter(), lp = audioCtx.createBiquadFilter();
          rainGain = audioCtx.createGain(); rainGain.gain.value = 0;
          src.buffer = noiseBuffer(3); src.loop = true;
          hp.type = 'highpass'; hp.frequency.value = 400; lp.type = 'lowpass'; lp.frequency.value = 5200;
          src.connect(hp); hp.connect(lp); lp.connect(rainGain); rainGain.connect(audioCtx.destination); src.start();
        }
        if (rainGain.level === v) return;
        rainGain.level = v; rainGain.gain.setTargetAtTime(v, audioCtx.currentTime, 0.4);
      }
      document.addEventListener('visibilitychange', () => { if (document.hidden) setRainVolume(0); });
      function playThunder(delay, volume) {
        if (!audioCtx) return;
        const t = audioCtx.currentTime + delay;
        const src = audioCtx.createBufferSource(), lp = audioCtx.createBiquadFilter(), gain = audioCtx.createGain();
        src.buffer = noiseBuffer(3.2);
        lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(90, t + 2.8);
        gain.gain.setValueAtTime(0.001, t); gain.gain.exponentialRampToValueAtTime(volume, t + 0.06);
        gain.gain.exponentialRampToValueAtTime(volume * 0.35, t + 0.5); gain.gain.exponentialRampToValueAtTime(volume * 0.7, t + 0.9);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 3);
        src.connect(lp); lp.connect(gain); gain.connect(audioCtx.destination); src.start(t);
      }

      function updateWeather(dt) {
        weatherTimer -= dt;
        if (weatherTimer <= 0 && !activeDialogue && !gameState.modalOpen) setWeather(randomWeather());
        const w = WEATHER[gameState.weather], out = isOutdoor(gameState.scene);
        setRainVolume(w.sound * (out ? 1 : 0.25));
        boltFlash = Math.max(0, boltFlash - dt * 3);
        if (gameState.weather === 'storm') {
          boltTimer -= dt;
          if (boltTimer <= 0) {
            boltTimer = 4 + Math.random() * 8; boltFlash = 1;
            const pts = []; let x = 0.1 + Math.random() * 0.8, y = 0;
            while (y < 0.55) { pts.push([x, y]); x += (Math.random() - 0.5) * 0.05; y += 0.03 + Math.random() * 0.05; }
            bolt = pts;
            playThunder(0.25 + Math.random() * 1.4, out ? 0.7 : 0.3);
          }
        }
        // одежда Иванны: мокнет на улице, медленно сохнет в помещении, после переодевания сухая
        if (gameState.playerOutfit !== wetOutfit) { wetOutfit = gameState.playerOutfit; playerWet = 0; }
        if (raining() && out) playerWet = Math.min(1, playerWet + dt / w.wet);
        else playerWet = Math.max(0, playerWet - dt / 120);
      }

      // капли и молния поверх уличной сцены (в координатах экрана)
      function drawWeather(cw, ch, ground) {
        const w = WEATHER[gameState.weather];
        if (!w.drops) return;
        const t = Date.now() * 0.001, storm = gameState.weather === 'storm';
        ctx.fillStyle = (storm ? 'rgba(38,44,56,' : 'rgba(84,94,110,') + w.dim + ')'; ctx.fillRect(0, 0, cw, ch);
        const count = Math.round(w.drops * Math.max(0.5, Math.min(1.4, cw / 1200)));
        const len = storm ? 24 : 12, speed = storm ? 1100 : 620, slant = storm ? 0.32 : 0.1;
        ctx.strokeStyle = storm ? 'rgba(200,220,245,0.6)' : 'rgba(215,232,250,0.55)'; ctx.lineWidth = storm ? 1.4 : 1;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const y = (i * 137.7 + t * speed * (0.85 + (i % 7) * 0.05)) % (ch + len) - len;
          const x = ((i * 89.3 - y * slant) % (cw + 40) + cw + 40) % (cw + 40) - 20;
          ctx.moveTo(x, y); ctx.lineTo(x - len * slant, y + len);
        }
        ctx.stroke();
        // круги на лужах
        ctx.strokeStyle = 'rgba(220,235,255,0.4)'; ctx.lineWidth = 1;
        for (let i = 0; i < count / 8; i++) {
          const p = (t * 1.8 + i * 0.37) % 1, cycle = Math.floor(t * 1.8 + i * 0.37);
          const x = (i * 211.3 + cycle * 97.1) % cw, y = ground + 6 + ((i * 53 + cycle * 31) % Math.max(20, ch - ground - 10));
          ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.ellipse(x, y, 2 + p * 9, 1 + p * 3, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        if (boltFlash > 0) {
          ctx.fillStyle = 'rgba(225,235,255,' + boltFlash * 0.55 + ')'; ctx.fillRect(0, 0, cw, ch);
          if (bolt && boltFlash > 0.3) {
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.shadowColor = '#bfdbfe'; ctx.shadowBlur = 18;
            ctx.beginPath(); bolt.forEach((p, i) => i ? ctx.lineTo(p[0] * cw, p[1] * ch) : ctx.moveTo(p[0] * cw, p[1] * ch)); ctx.stroke();
            ctx.shadowBlur = 0;
          }
        }
      }

      // дождь за стеклом
      function rainPane(x, y, w, h) {
        if (!raining()) return;
        const storm = gameState.weather === 'storm', t = Date.now() * 0.001;
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        ctx.fillStyle = storm ? 'rgba(30,41,59,0.72)' : 'rgba(71,85,105,0.55)'; ctx.fillRect(x, y, w, h);
        const count = Math.ceil(w * h / (storm ? 260 : 700)), speed = storm ? 260 : 130, len = storm ? 14 : 8;
        ctx.strokeStyle = 'rgba(219,234,254,0.75)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const dy = (i * 47.3 + t * speed) % (h + len) - len, dx = (i * 31.7 + x) % w;
          ctx.moveTo(x + dx, y + dy); ctx.lineTo(x + dx - (storm ? 4 : 1), y + dy + len);
        }
        ctx.stroke();
        ctx.fillStyle = 'rgba(241,245,249,0.8)';
        for (let i = 0; i < count / 2; i++) ctx.fillRect(x + (i * 23.9) % w, y + (i * 41.3 + t * (3 + i % 5)) % h, 2, 3);
        if (boltFlash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + boltFlash * 0.85 + ')'; ctx.fillRect(x, y, w, h); }
        ctx.restore();
      }

      // мокрая одежда и волосы (в координатах персонажа)
      function drawWet(level, c, bob) {
        if (level < 0.05) return;
        const t = Date.now() * 0.001;
        ctx.fillStyle = 'rgba(8,20,45,' + 0.34 * level + ')';
        ctx.fillRect(-14, -64 + c - bob, 28, 36 - c * 0.3); ctx.fillRect(-10, -28 + c, 20, 24 - c);
        ctx.fillRect(-14, -74 + c - bob, 8, 16);
        ctx.fillStyle = 'rgba(224,242,254,' + 0.75 * level + ')';
        ctx.fillRect(-11, -60 + c - bob, 2, 9); ctx.fillRect(8, -46 + c - bob, 2, 7); ctx.fillRect(-4, -36 + c - bob, 2, 5);
        for (let i = 0; i < 4; i++) {
          const p = (t * 1.3 + i * 0.27) % 1;
          ctx.fillRect([-15, 13, -7, 6][i], -60 + i * 9 + c + p * 22, 2, 3);
        }
      }

      function paintSeatWindow(g, w, h) {
        const storm = gameState.weather === 'storm';
        g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, w, h);
        g.fillStyle = !raining() ? '#7dd3fc' : storm ? '#334155' : '#8695a8'; g.fillRect(25, 25, w - 50, h - 50);
        g.fillStyle = raining() ? '#94a3b8' : '#f8fafc'; g.fillRect(25, 360, w - 50, 115);
        g.fillStyle = '#475569'; g.fillRect(90, 190, 50, 200); g.fillRect(180, 260, 130, 130);
        if (raining()) {
          g.strokeStyle = 'rgba(226,240,255,0.7)'; g.lineWidth = 3; g.beginPath();
          for (let i = 0; i < (storm ? 220 : 80); i++) {
            const x = 30 + (i * 73.7) % (w - 60), y = 30 + (i * 131.3) % (h - 90);
            g.moveTo(x, y); g.lineTo(x - 6, y + (storm ? 30 : 16));
          }
          g.stroke();
        }
        g.fillStyle = '#e5e7eb'; g.fillRect(w / 2 - 8, 25, 16, h - 50); g.fillRect(25, h / 2 - 8, w - 50, 16);
      }

      function generateVendingQueue() {
        vendingQueue = [];
        leavingQueueNPCs = [];
        const count = raining() ? 0 : 3 + Math.floor(Math.random() * 3); // в дождь очереди нет
        const presets = [
          { jacketColor: '#1e3a8a', accentColor: '#f59e0b', helmetColor: '#facc15', pantsColor: '#1f2937', isOffice: false },
          { jacketColor: '#374151', accentColor: '#10b981', helmetColor: null, pantsColor: '#111827', isOffice: true },
          { jacketColor: '#7c2d12', accentColor: '#fbbf24', helmetColor: '#f8fafc', pantsColor: '#1e293b', isOffice: false },
          { jacketColor: '#0f766e', accentColor: '#e2e8f0', helmetColor: null, pantsColor: '#1f2937', isOffice: true },
          { jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#fb923c', pantsColor: '#111827', isOffice: false }
        ];
        for (let i = 0; i < count; i++) {
          const p = presets[i % presets.length];
          vendingQueue.push({
            ...p,
            x: QUEUE_FIRST_X - i * QUEUE_STEP_X,
            targetX: QUEUE_FIRST_X - i * QUEUE_STEP_X,
            walkPhase: 0,
            buyTimer: 0,
            buyDuration: 4 + Math.random() * 2.5
          });
        }
      }

      function updateVendingQueue(dt) {
        if (gameState.scene !== 'yard') return;
        vendingQueue.forEach((npc, idx) => {
          npc.targetX = QUEUE_FIRST_X - idx * QUEUE_STEP_X;
          if (Math.abs(npc.x - npc.targetX) > 1.5) {
            const dir = Math.sign(npc.targetX - npc.x);
            npc.x += dir * 85 * dt;
            npc.walkPhase += dt * 10;
          } else {
            npc.x = npc.targetX;
            npc.walkPhase = 0;
          }
        });
        if (vendingQueue.length > 0) {
          const first = vendingQueue[0];
          if (Math.abs(first.x - first.targetX) <= 1.5) {
            first.buyTimer += dt;
            if (first.buyTimer >= first.buyDuration) {
              vendingQueue.shift();
              leavingQueueNPCs.push({
                ...first,
                dir: Math.random() < 0.5 ? -1 : 1,
                alpha: 1
              });
            }
          }
        }
        for (let i = leavingQueueNPCs.length - 1; i >= 0; i--) {
          const npc = leavingQueueNPCs[i];
          npc.x += npc.dir * 95 * dt;
          npc.walkPhase += dt * 11;
          npc.alpha = Math.max(0, npc.alpha - dt * 0.45);
          if (npc.alpha <= 0) leavingQueueNPCs.splice(i, 1);
        }
      }

      function generateWorkshopChatEvent() {
        workshopChat = null;
        if (Math.random() > 0.65) return;
        const roll = Math.random();
        let topic = 'joke';
        let lines = [];
        let leaveAfter = false;

        if (roll < 0.50) {
          topic = 'joke';
          const joke = WORKSHOP_JOKES[Math.floor(Math.random() * WORKSHOP_JOKES.length)];
          lines = [
            { speaker: 0, text: 'Олег, слыхал свежий анекдот?' },
            { speaker: 1, text: 'Давай, Саня, валяй!' },
            { speaker: 0, text: joke },
            { speaker: 1, text: 'Ха-ха! Ну ты выдал!' }
          ];
        } else if (roll < 0.68) {
          topic = 'salary';
          lines = [
            { speaker: 0, text: 'А ты слышал, что хотят поднимать зарплату?' },
            { speaker: 1, text: 'Нет, не слыхал. А откудова ты об этом знаешь?' },
            { speaker: 0, text: 'Да вот, слух от бухгалтеров пошёл.' }
          ];
        } else if (roll < 0.85) {
          topic = 'shop';
          const store = Math.random() < 0.5 ? 'МаркетОпт' : 'АТБ';
          const items = ['хлеба', 'морковки', 'лука', 'конфет'];
          const pick = items[Math.floor(Math.random() * items.length)];
          lines = [
            { speaker: 0, text: 'После смены зайду в ' + store + '.' },
            { speaker: 1, text: 'А что брать будешь?' },
            { speaker: 0, text: 'Да так — ' + pick + ' домой взять.' }
          ];
        } else {
          topic = 'coffee';
          const agree = Math.random() < 0.5;
          leaveAfter = agree;
          lines = agree
            ? [
                { speaker: 0, text: 'Олег, пойдём кофе попьём?' },
                { speaker: 1, text: 'О, дело говоришь! Пошли.' }
              ]
            : [
                { speaker: 0, text: 'Олег, пойдём кофе попьём?' },
                { speaker: 1, text: 'Не, Саня, надо сварку добить.' }
              ];
        }

        workshopChat = {
          topic, lines, lineIdx: 0, timer: 0, lineDuration: 5.6,
          started: false, finished: false, leaveAfter, leaving: false, leaveAlpha: 1,
          x1: 1600, x2: 1662, nodPhase: 0, walkPhase: 0,
          w1: { name: 'Слесарь Саня', jacketColor: '#1d4ed8', accentColor: '#f59e0b', helmetColor: '#facc15', pantsColor: '#1e293b' },
          w2: { name: 'Сварщик Олег', jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#fb923c', pantsColor: '#374151' }
        };
      }

      function updateWorkshopChat(dt) {
        if (gameState.scene !== 'workshop' || !workshopChat) return;
        workshopChat.nodPhase += dt * 7;
        if (workshopChat.leaving) {
          workshopChat.x1 += 90 * dt; workshopChat.x2 += 90 * dt;
          workshopChat.walkPhase += dt * 10;
          workshopChat.leaveAlpha = Math.max(0, workshopChat.leaveAlpha - dt * 0.45);
          if (workshopChat.leaveAlpha <= 0 || workshopChat.x1 > WORKSHOP_WIDTH - 90) workshopChat = null;
          return;
        }
        if (workshopChat.finished) return;
        const inView = (workshopChat.x2 >= cameraX - 20) && (workshopChat.x1 <= cameraX + canvas.width + 20);
        if (!workshopChat.started) {
          if (inView) workshopChat.started = true; else return;
        }
        workshopChat.timer += dt;
        if (workshopChat.timer >= workshopChat.lineDuration) {
          workshopChat.timer = 0; workshopChat.lineIdx++;
          if (workshopChat.lineIdx >= workshopChat.lines.length) {
            if (workshopChat.leaveAfter) workshopChat.leaving = true;
            else workshopChat.finished = true;
          }
        }
      }

      function generateSmokingAreaEvent() {
        smokingAreaGroup = [];
        smokingChatState = { started: false, finished: false, lineIdx: 0, timer: 0, lineDuration: 5.4 };
        if (Math.random() > 0.70) return;
        const count = 3 + Math.floor(Math.random() * 3);
        const presets = [
          { jacketColor: '#334155', accentColor: '#38bdf8', helmetColor: '#facc15', pantsColor: '#1e293b' },
          { jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#fb923c', pantsColor: '#374151' },
          { jacketColor: '#166534', accentColor: '#fde047', helmetColor: '#f8fafc', pantsColor: '#1f2937' },
          { jacketColor: '#7c2d12', accentColor: '#fed7aa', helmetColor: '#e2e8f0', pantsColor: '#292524' },
          { jacketColor: '#1e3a8a', accentColor: '#f59e0b', helmetColor: '#facc15', pantsColor: '#0f172a' }
        ];
        const baseLines = [
          'Ну что, скоро пересменка...',
          'Надоело уже в цеху шуметь.',
          'А ты в АТБ сегодня пойдёшь?',
          'Опять доплату задерживают.',
          WORKSHOP_JOKES[Math.floor(Math.random() * WORKSHOP_JOKES.length)]
        ];
        for (let i = 0; i < count; i++) {
          const p = presets[i % presets.length];
          smokingAreaGroup.push({
            ...p, x: 68 + i * 24, facing: i < count / 2 ? 1 : -1,
            nodPhase: Math.random() * Math.PI * 2, text: baseLines[i % baseLines.length]
          });
        }
      }

      function updateSmokingAreaChat(dt) {
        if (gameState.scene !== 'yard' || smokingAreaGroup.length === 0 || smokingChatState.finished) return;
        const inView = (185 >= cameraX) && (50 <= cameraX + canvas.width);
        if (!smokingChatState.started) {
          if (inView) smokingChatState.started = true; else return;
        }
        smokingChatState.timer += dt;
        if (smokingChatState.timer >= smokingChatState.lineDuration) {
          smokingChatState.timer = 0; smokingChatState.lineIdx++;
          if (smokingChatState.lineIdx >= smokingAreaGroup.length) smokingChatState.finished = true;
        }
      }

      // --- ЗВУКИ ---
      let audioCtx = null;
      let printerSoundTimer = null;
      let coffeeHumOsc = null;
      let coffeeHumGain = null;

      function ensureAudio() {
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      }

      function playPaperRustle() {
        try {
          ensureAudio();
          if (!audioCtx) return;
          const dur = 0.08;
          const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * dur, audioCtx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) * 0.22;
          const src = audioCtx.createBufferSource();
          src.buffer = buffer;
          const filter = audioCtx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.value = 1800;
          src.connect(filter); filter.connect(audioCtx.destination);
          src.start();
        } catch (e) {}
      }

      function playCoinSound() {
        try {
          ensureAudio();
          if (!audioCtx) return;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1180, audioCtx.currentTime);
          osc.frequency.setValueAtTime(1580, audioCtx.currentTime + 0.06);
          gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.start(); osc.stop(audioCtx.currentTime + 0.2);
        } catch (e) {}
      }

      // Звук банка «Приват24» (privat-bank.mp3) при зачислении или списании денег
      function playBankSound() {
        try {
          ensureAudio();
          if (audioCtx && sfxBuffers.bank) {
            const src = audioCtx.createBufferSource(), gain = audioCtx.createGain();
            src.buffer = sfxBuffers.bank;
            gain.gain.value = 0.85;
            src.connect(gain); gain.connect(audioCtx.destination);
            src.start();
            return;
          }
          if (!sfxDecoding) loadSfx();
        } catch (e) {}
        playCoinSound();
      }

      const SFX_DATA = {
        tree: 'sound/tree.mp3',
        coffee: 'sound/coffee.mp3',
        print: 'sound/print.mp3',
        spray: 'sound/spray.mp3'
      };
      SFX_DATA.bank = 'sound/bank.mp3'; // звук уведомления Приват24 (privat-bank.mp3)
      const sfxBuffers = {};
      let sfxDecoding = false;
      let coffeeSound = null, printSound = null;

      function loadSfx() {
        ensureAudio();
        if (sfxDecoding || !audioCtx) return;
        sfxDecoding = true;
        for (const key in SFX_DATA) {
          fetch(SFX_DATA[key]).then(r => r.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data, buf => { sfxBuffers[key] = buf; }))
            .catch(e => console.warn('Нет звука:', key, e));
        }
      }
      ['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, loadSfx, { passive: true }));

      // Зацикленный звук; возвращает функцию плавной остановки
      function loopSfx(name, volume) {
        ensureAudio();
        const buf = sfxBuffers[name];
        if (!audioCtx || !buf) return null;
        const src = audioCtx.createBufferSource(), gain = audioCtx.createGain();
        src.buffer = buf; src.loop = true;
        src.loopStart = 0.2; src.loopEnd = buf.duration - 0.2;
        gain.gain.setValueAtTime(0, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(volume, audioCtx.currentTime + 0.08);
        src.connect(gain); gain.connect(audioCtx.destination);
        src.start();
        return () => {
          gain.gain.cancelScheduledValues(audioCtx.currentTime);
          gain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.07);
          src.stop(audioCtx.currentTime + 0.4);
        };
      }

      function startPrinterSoundLoop() { stopPrinterSoundLoop(); printSound = loopSfx('print', 0.8); }
      function stopPrinterSoundLoop() { if (printSound) { printSound(); printSound = null; } }
      function startCoffeeMachineSound() { stopCoffeeMachineSound(); coffeeSound = loopSfx('coffee', 0.6); }
      function stopCoffeeMachineSound() { if (coffeeSound) { coffeeSound(); coffeeSound = null; } }

      // --- UI ХЕЛПЕРЫ ---
      function updateCoinsUI() {
        if (ui.vendingBalance) ui.vendingBalance.textContent = String(gameState.coins);
        if (ui.vendingInserted) ui.vendingInserted.textContent = String(gameState.vendingInserted);
        if (typeof updatePrivat24UI === 'function') updatePrivat24UI();
      }

      // --- ПРИВАТ24 ---
      const bankHistory = [];
      const bankTime = d => d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

      function updatePrivat24UI() {
        const balance = document.getElementById('p24-balance'), list = document.getElementById('p24-history');
        balance.textContent = gameState.coins + ' грн';
        list.innerHTML = bankHistory.length ? bankHistory.map(op =>
          '<div class="p24-op ' + op.type + '"><span class="p24-op-time">' + op.time + '</span><span>' + (op.type === 'credit' ? 'Зачисление' : 'Списание') +
          '</span><span class="p24-op-amt">' + (op.type === 'credit' ? '+' : '−') + op.amount + ' грн</span></div>').join('')
          : '<div class="p24-empty">Операций пока нет</div>';
      }

      // всплывающее сообщение банка на рабочем столе телефона; смахивается пальцем
      function bankNotify(type, amount) {
        const time = bankTime(new Date());
        if (type !== 'insufficient') {
          bankHistory.unshift({ type, amount, time });
          bankHistory.length = Math.min(bankHistory.length, 30);
          updatePrivat24UI();
          playBankSound();
        }
        const title = { credit: 'Зачисление', debit: 'Списание', insufficient: 'Недостаточно средств' }[type];
        const sign = type === 'credit' ? '+' : type === 'debit' ? '−' : '';
        const note = document.createElement('div');
        note.className = 'phone-notif ' + type;
        note.innerHTML = '<span class="phone-notif-icon" aria-hidden="true">П</span><div class="phone-notif-body">' +
          '<div class="phone-notif-head"><span class="phone-notif-title">Приват24 · ' + title + '</span><span class="phone-notif-time">' + time + '</span></div>' +
          '<div class="phone-notif-text">' + sign + amount + ' грн</div>' +
          '<div class="phone-notif-sub">Баланс: ' + gameState.coins + ' грн</div>' +
          '<div class="phone-notif-hint">Смахните, чтобы закрыть</div></div>';
        makeSwipeable(note);
        const box = document.getElementById('phone-notifications');
        box.prepend(note);
        while (box.children.length > 3) box.lastElementChild.remove();
      }

      function makeSwipeable(note) {
        let start = null, dx = 0;
        const reset = () => { start = null; dx = 0; note.style.transform = note.style.opacity = note.style.transition = ''; };
        note.addEventListener('pointerdown', e => { start = e.clientX; note.style.transition = 'none'; note.style.animation = 'none'; note.setPointerCapture(e.pointerId); });
        note.addEventListener('pointermove', e => {
          if (start === null) return;
          dx = e.clientX - start;
          note.style.transform = 'translateX(' + dx + 'px)';
          note.style.opacity = String(Math.max(0.2, 1 - Math.abs(dx) / 220));
        });
        note.addEventListener('pointerup', () => { if (Math.abs(dx) > 60) note.remove(); else reset(); });
        note.addEventListener('pointercancel', reset);
      }

      // Зачисление денег на счёт игрока (банк «Приват24»)
      function awardCoins(amount) {
        if (!(amount > 0)) return;
        gameState.coins += amount;
        shiftEarned += amount;
        updateCoinsUI();
        bankNotify('credit', amount);
      }

      // Списание со счёта с проверкой остатка; при нехватке — уведомление банка
      function spendCoins(amount) {
        if (!(amount > 0)) return true;
        if (gameState.coins < amount) {
          bankNotify('insufficient', amount);
          return false;
        }
        gameState.coins -= amount;
        updateCoinsUI();
        bankNotify('debit', amount);
        return true;
      }

      function useTable(table) {
        if (gameState.seasoning) {
          const back = SEASONINGS[gameState.seasoning].name;
          gameState.seasoning = null; gameState.seasoningFrom = -1; updateDrinkButtonUI();
          showToast('Положила ' + back + ' на место');
          return;
        }
        const take = kind => () => {
          gameState.seasoning = kind; gameState.seasoningFrom = table; updateDrinkButtonUI(); playPaperRustle();
          ui.dialogueBox.classList.add('hidden');
          showToast('В руках: ' + SEASONINGS[kind].name);
        };
        startDialogue([{ speaker: 'Иванна', text: 'Что взять со стола?', choices: [
          { label: 'Взять соль', pick: take('salt') },
          { label: 'Взять перец', pick: take('pepper') },
          { label: 'Ничего', pick: () => ui.dialogueBox.classList.add('hidden') }
        ] }]);
      }

      // Шуршание сыплющихся крупинок
      function playPour() {
        ensureAudio();
        if (!audioCtx) return;
        const rate = audioCtx.sampleRate, n = Math.floor(rate * 0.9), buf = audioCtx.createBuffer(1, n, rate), d = buf.getChannelData(0);
        let grain = 0;
        for (let i = 0; i < n; i++) {
          if (Math.random() < 0.004) grain = 0.5 + Math.random() * 0.5;
          grain *= 0.996;
          d[i] = (Math.random() * 2 - 1) * (0.08 + grain * 0.5) * Math.sin(Math.PI * i / n);
        }
        const src = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter();
        src.buffer = buf; f.type = 'highpass'; f.frequency.value = 2500;
        src.connect(f); f.connect(audioCtx.destination); src.start();
      }

      function pourSeasoning() {
        const drink = gameState.heldDrinks[gameState.heldDrinks.length - 1];
        if (!drink || !gameState.seasoning || drink.spice || activeDialogue || gameState.modalOpen) return;
        drink.spice = gameState.seasoning;
        gameState.seasoning = null; gameState.seasoningFrom = -1;
        playPour(); updateDrinkButtonUI();
        showToast('В «' + drink.name + '» насыпано: ' + SEASONINGS[drink.spice].name);
      }

      // Испорченный кофе: реакция Жени (-2) или начальника (-4)
      function giveSpiced(who) {
        const drink = gameState.heldDrinks.pop(); updateDrinkButtonUI();
        const salt = drink.spice === 'salt';
        const name = who === 'boss' ? 'Евгений Викторович' : 'Женя';
        const text = who === 'boss'
          ? (salt ? 'Тьфу! Он же солёный! Иванна, ты меня отравить решила?' : 'Кхе-кхе! Перец?! В кофе?! Это уже диверсия на производстве!')
          : (salt ? 'Пфу-у! Соль?! Ты испортила вкус человеку с идеальным вкусом!' : 'Кха-кха! Горит! Мои очки запотели! Воды!');
        startDialogue([
          { speaker: 'Иванна', mood: 'laugh', text: (who === 'boss' ? 'Евгений Викторович, угощайтесь' : 'Женя, угощайся') + '! Это «' + drink.name + '».' },
          { speaker: name, mood: who === 'boss' ? 'angry' : 'upset', ivanna: 'scared', text }
        ], () => changeDisp(who, who === 'boss' ? -4 : -ZHENYA_STEP));
      }

      function updateDrinkButtonUI() {
        const container = ui.drinkButtonsContainer;
        if (!container) return;
        container.innerHTML = '';
        if (!gameState.heldDrinks.length && !gameState.seasoning) {
          container.classList.add('hidden');
          return;
        }
        container.classList.remove('hidden');
        if (gameState.seasoning) {
          const kind = SEASONINGS[gameState.seasoning].name, top = gameState.heldDrinks[gameState.heldDrinks.length - 1];
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'px-4 py-2.5 rounded-2xl bg-slate-800 border-2 border-slate-300 shadow-2xl text-white font-extrabold text-xs sm:text-sm';
          btn.textContent = top && !top.spice ? '🧂 Высыпать ' + kind + ' в кофе' : '🧂 В руках: ' + kind;
          btn.addEventListener('click', () => { btn.blur(); pourSeasoning(); });
          container.appendChild(btn);
        }
        gameState.heldDrinks.forEach((drink, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'px-4 py-2.5 rounded-2xl bg-gradient-to-b from-amber-500 to-orange-700 hover:from-amber-400 hover:to-orange-600 active:scale-95 border-2 border-amber-200 shadow-2xl flex flex-col items-center gap-0.5 text-white font-extrabold transition';
          const handLabel = gameState.heldDrinks.length === 2 ? (idx === 0 ? ' (Прав.)' : ' (Лев.)') : '';
          btn.innerHTML =
            '<span class="text-lg">☕</span>' +
            '<span class="text-xs sm:text-sm text-center leading-tight">Пить ' + drink.name + handLabel + '</span>' +
            '<span class="text-[10px] font-mono bg-slate-950/50 px-2 py-0.5 rounded-full text-amber-200 mt-0.5">' + drink.sipsLeft + '/3</span>';
          btn.addEventListener('click', () => {
            if (gameState.modalOpen) return;
            playPaperRustle();
            gameState.drinkAnimTimer = 28;
            if (/Кофе|Эспрессо|Американо|Кортадо|Latte/.test(drink.name)) boostTime = 10;
            drink.sipsLeft--;
            if (drink.sipsLeft <= 0) {
              const finishedName = drink.name;
              gameState.heldDrinks.splice(idx, 1);
              updateDrinkButtonUI();
              startDialogue([{ speaker: 'Иванна', text: drink.spice ? 'Фу! ' + SEASONINGS[drink.spice].adj + '! Зачем я это допила?..' : 'Вкусно! Я допила «' + finishedName + '».' }]);
            } else {
              updateDrinkButtonUI();
            }
          });
          container.appendChild(btn);
        });
      }

      // --- КОФЕАППАРАТ ---
      const VENDING_LEFT_DRINKS = [
        { name: 'Эспрессо', price: 20, color: '#3b1f14', hasMilk: false },
        { name: 'Американо', price: 20, color: '#452315', hasMilk: false },
        { name: 'Эспрессо со сливками', price: 24, color: '#6b3e26', hasMilk: true },
        { name: 'Кофе Velvet', price: 28, color: '#5c3317', hasMilk: false },
        { name: 'Кофе Latte', price: 28, color: '#9c6644', hasMilk: true },
        { name: 'Кортадо', price: 26, color: '#7f4f24', hasMilk: true },
        { name: 'Чай чёрный', price: 15, color: '#7c2d12', hasMilk: false }
      ];
      const VENDING_RIGHT_DRINKS = [
        { name: 'Кофе Irish Whiskey', price: 27, color: '#4e2a1e', hasMilk: false },
        { name: 'Двойной Irish Whiskey', price: 29, color: '#3d1e12', hasMilk: false },
        { name: 'Irish Latte', price: 27, color: '#a47148', hasMilk: true },
        { name: 'Irish Chocolate', price: 27, color: '#4b2517', hasMilk: false },
        { name: 'Шоколад', price: 24, color: '#3e2723', hasMilk: false },
        { name: 'Молочный шоколад', price: 24, color: '#6d4c41', hasMilk: true },
        { name: 'Чай с молоком', price: 17, color: '#b08968', hasMilk: true },
        { name: 'Горячее молоко', price: 15, color: '#f8fafc', hasMilk: true }
      ];

      let vendingPhase = 'menu';
      let vendingActiveDrink = null;
      let vendingAnimRaf = null;
      let vendingCupY = 108;
      let vendingFillPct = 0;
      let vendingMilkPct = 0;

      function renderVendingMenuColumns() {
        const grid = ui.vendingMenuGrid;
        if (!grid) return;
        grid.innerHTML = '';
        const maxRows = Math.max(VENDING_LEFT_DRINKS.length, VENDING_RIGHT_DRINKS.length);
        const clearAll = () => {
          grid.querySelectorAll('.vending-drink-btn').forEach(el => el.classList.remove('selected-glow'));
          grid.querySelectorAll('.vending-indicator-btn').forEach(el => el.classList.remove('active-yellow'));
        };
        const makeCtrl = (drink) => {
          if (!drink) {
            const emptyBtn = document.createElement('div'); emptyBtn.className = 'min-w-0';
            const emptyInd = document.createElement('div'); emptyInd.className = 'w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] shrink-0 opacity-0';
            return { btnEl: emptyBtn, indEl: emptyInd };
          }
          const btnEl = document.createElement('button');
          btnEl.type = 'button';
          btnEl.className = 'vending-drink-btn w-full min-w-0 overflow-hidden rounded-lg px-1.5 sm:px-2 py-1.5 flex items-center justify-between gap-1 text-left shadow-sm min-h-[38px]';
          btnEl.innerHTML =
            '<span class="text-[10px] sm:text-xs font-bold leading-tight break-words min-w-0 flex-1">' + drink.name + '</span>' +
            '<span class="font-mono text-[10px] sm:text-[11px] font-extrabold text-amber-700 bg-amber-100 border border-amber-300 px-1 sm:px-1.5 py-0.5 rounded shrink-0">' + drink.price + '</span>';
          const indEl = document.createElement('button');
          indEl.type = 'button';
          indEl.className = 'vending-indicator-btn !w-[18px] !h-[18px] sm:!w-[20px] sm:!h-[20px] shrink-0';
          const onSelect = () => {
            clearAll(); btnEl.classList.add('selected-glow'); indEl.classList.add('active-yellow');
            if (gameState.heldDrinks.length >= 2) {
              ui.vendingStatusMsg.textContent = 'Обе руки заняты! Выпейте, угостите или поставьте на стол.';
              return;
            }
            if (coffeeTreat !== 'zhenya' && gameState.vendingInserted < drink.price) {
              ui.vendingStatusMsg.textContent = 'Сначала внесите монеты (нужно ' + drink.price + ', внесено ' + gameState.vendingInserted + ').';
              return;
            }
            if (coffeeTreat !== 'zhenya') { gameState.vendingInserted -= drink.price; updateCoinsUI(); }
            ui.vendingStatusMsg.textContent = 'Выбран напиток: ' + drink.name + '. Готовим...';
            setTimeout(() => startVendingDispense(drink), 350);
          };
          btnEl.addEventListener('click', onSelect); indEl.addEventListener('click', onSelect);
          return { btnEl, indEl };
        };
        for (let i = 0; i < maxRows; i++) {
          const leftCtrl = makeCtrl(VENDING_LEFT_DRINKS[i]);
          const rightCtrl = makeCtrl(VENDING_RIGHT_DRINKS[i]);
          const row = document.createElement('div');
          row.className = 'grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-1.5 sm:gap-2 items-stretch w-full';
          const centerCell = document.createElement('div');
          centerCell.className = 'vending-center-panel w-[54px] sm:w-[66px] h-full min-h-[38px] rounded-md px-1.5 py-1 flex items-center justify-between gap-1 shrink-0';
          centerCell.appendChild(leftCtrl.indEl); centerCell.appendChild(rightCtrl.indEl);
          row.appendChild(leftCtrl.btnEl); row.appendChild(centerCell); row.appendChild(rightCtrl.btnEl);
          grid.appendChild(row);
        }
      }

      function openVendingModal(locationLabel = 'Заводоуправление') {
        gameState.modalOpen = true; vendingPhase = 'menu';
        if (ui.vendingModalTitle) ui.vendingModalTitle.textContent = 'Кофеаппарат — ' + locationLabel;
        ui.vendingMenuView.classList.remove('hidden'); ui.vendingDispenseView.classList.add('hidden');
        ui.vendingStatusMsg.textContent = 'Сначала внесите монеты, затем выберите напиток';
        updateCoinsUI(); renderVendingMenuColumns(); ui.vendingModal.classList.remove('hidden');
      }

      function closeVendingModal() {
        if (vendingPhase === 'cup_drop' || vendingPhase === 'pouring' || vendingPhase === 'pouring_milk') return;
        stopCoffeeMachineSound();
        if (vendingAnimRaf) { cancelAnimationFrame(vendingAnimRaf); vendingAnimRaf = null; }
        coffeeTreat = null;
        gameState.modalOpen = false; ui.vendingModal.classList.add('hidden');
      }

      function drawVendingCamFrame() {
        const vc = ui.vendingCamCanvas, vctx = vc.getContext('2d'), w = vc.width, h = vc.height;
        vctx.fillStyle = '#1e293b'; vctx.fillRect(0, 0, w, h);
        const bgGrad = vctx.createLinearGradient(0, 20, 0, h);
        bgGrad.addColorStop(0, '#0f172a'); bgGrad.addColorStop(1, '#334155');
        vctx.fillStyle = bgGrad; vctx.fillRect(40, 24, w - 80, h - 24);
        vctx.fillStyle = '#475569'; vctx.fillRect(145, 24, 130, 56);
        vctx.fillStyle = '#0f172a'; vctx.fillRect(195, 80, 30, 28);
        vctx.fillStyle = '#94a3b8'; vctx.fillRect(202, 102, 16, 6);
        vctx.fillStyle = '#0f172a'; vctx.fillRect(40, 224, w - 80, 26);

        const cupBottomY = Math.min(228, vendingCupY), cupTopY = cupBottomY - 82;
        if (cupBottomY > 108) {
          if (vendingPhase === 'pouring' && vendingActiveDrink) {
            vctx.fillStyle = vendingActiveDrink.color;
            vctx.fillRect(206, 108, 8, Math.max(0, cupBottomY - 108 - (vendingFillPct * 0.52)));
          }
          if (vendingPhase === 'pouring_milk') {
            vctx.fillStyle = '#f8fafc';
            vctx.fillRect(206, 108, 8, Math.max(0, cupBottomY - 108 - 52));
          }
          vctx.save();
          vctx.beginPath();
          vctx.moveTo(176, cupTopY); vctx.lineTo(244, cupTopY);
          vctx.lineTo(234, cupBottomY); vctx.lineTo(186, cupBottomY);
          vctx.closePath();
          vctx.fillStyle = '#f8fafc'; vctx.fill();
          vctx.strokeStyle = '#cbd5e1'; vctx.lineWidth = 2; vctx.stroke();
          if (vendingFillPct > 0 && vendingActiveDrink) {
            const maxMainH = vendingActiveDrink.hasMilk ? 52 : 68;
            const fillH = (vendingFillPct / 100) * maxMainH;
            vctx.fillStyle = vendingActiveDrink.color;
            vctx.fillRect(188, cupBottomY - fillH - 4, 44, fillH);
            if (vendingMilkPct > 0) {
              const milkH = (vendingMilkPct / 100) * 16;
              vctx.fillStyle = '#ffffff';
              vctx.fillRect(188, cupBottomY - fillH - milkH - 4, 44, milkH);
            }
          }
          vctx.fillStyle = '#78350f'; vctx.fillRect(181, cupTopY + 28, 58, 22);
          vctx.fillStyle = '#fde68a'; vctx.font = 'bold 10px Inter, sans-serif'; vctx.textAlign = 'center';
          vctx.fillText('COFFEE', 210, cupTopY + 43);
          vctx.restore();
        }
      }

      function startVendingDispense(drink) {
        vendingActiveDrink = drink; vendingPhase = 'cup_drop';
        vendingCupY = 108; vendingFillPct = 0; vendingMilkPct = 0;
        ui.vendingMenuView.classList.add('hidden'); ui.vendingDispenseView.classList.remove('hidden');
        ui.vendingPickupBtn.classList.add('hidden');
        ui.vendingDispenseTitle.textContent = 'Готовим: ' + drink.name;
        ui.vendingDispenseHint.textContent = 'Подача стаканчика...';

        function step() {
          if (vendingPhase === 'cup_drop') {
            vendingCupY += 4;
            if (vendingCupY >= 228) {
              vendingCupY = 228; vendingPhase = 'pouring';
              ui.vendingDispenseHint.textContent = 'Наливаем напиток...'; startCoffeeMachineSound();
            }
          } else if (vendingPhase === 'pouring') {
            vendingFillPct += 0.5;
            if (vendingFillPct >= 100) {
              vendingFillPct = 100;
              if (drink.hasMilk) {
                vendingPhase = 'pouring_milk'; ui.vendingDispenseHint.textContent = 'Добавляем молоко и пенку...';
              } else {
                vendingPhase = 'ready'; stopCoffeeMachineSound();
                ui.vendingDispenseTitle.textContent = 'Готово: ' + drink.name + '!';
                ui.vendingDispenseHint.textContent = 'Нажмите «Забрать напиток» или клавишу [E]';
                ui.vendingPickupBtn.classList.remove('hidden');
              }
            }
          } else if (vendingPhase === 'pouring_milk') {
            vendingMilkPct += 0.9;
            if (vendingMilkPct >= 100) {
              vendingMilkPct = 100; vendingPhase = 'ready'; stopCoffeeMachineSound();
              ui.vendingDispenseTitle.textContent = 'Готово: ' + drink.name + '!';
              ui.vendingDispenseHint.textContent = 'Нажмите «Забрать напиток» или клавишу [E]';
              ui.vendingPickupBtn.classList.remove('hidden');
            }
          }
          drawVendingCamFrame();
          if (vendingPhase !== 'menu' && !ui.vendingModal.classList.contains('hidden')) {
            vendingAnimRaf = requestAnimationFrame(step);
          }
        }
        if (vendingAnimRaf) cancelAnimationFrame(vendingAnimRaf);
        vendingAnimRaf = requestAnimationFrame(step);
      }

      function pickupVendingDrink() {
        if (vendingPhase !== 'ready' || !vendingActiveDrink) return;
        playPaperRustle();
        const treat = coffeeTreat;
        if (treat === 'player') {
          const givenName = vendingActiveDrink.name;
          vendingPhase = 'menu'; closeVendingModal();
          startDialogue([
            { speaker: 'Иванна', mood: 'laugh', text: 'Держи, это «' + givenName + '».' },
            { speaker: 'Женя', mood: 'laugh', ivanna: 'laugh', text: 'Неплохо. У тебя почти мой уровень вкуса.' }
          ]);
          return;
        }
        gameState.heldDrinks.push({ name: vendingActiveDrink.name, color: vendingActiveDrink.color, hasMilk: vendingActiveDrink.hasMilk, sipsLeft: 3 });
        const pickedName = vendingActiveDrink.name;
        vendingPhase = 'menu'; updateDrinkButtonUI(); closeVendingModal();
        if (treat === 'zhenya') {
          startDialogue([
            { speaker: 'Иванна', mood: 'laugh', text: 'Спасибо за «' + pickedName + '», Женя!' },
            { speaker: 'Женя', mood: 'laugh', ivanna: 'laugh', text: 'Цени. А теперь снимок номер один…' }
          ]);
          return;
        }
        startDialogue([{ speaker: 'Иванна', text: 'Забрала горячий «' + pickedName + '»! Стаканчиков в руках: ' + gameState.heldDrinks.length + '/2.' }]);
      }

      document.querySelectorAll('.vending-coin-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const amount = Number(btn.getAttribute('data-coin')) || 0;
          if (gameState.coins < amount) { ui.vendingStatusMsg.textContent = 'Недостаточно монет!'; return; }
          gameState.coins -= amount; gameState.vendingInserted += amount;
          updateCoinsUI(); bankNotify('debit', amount);
          ui.vendingStatusMsg.textContent = 'Внесено ' + gameState.vendingInserted + ' монет. Выберите напиток!';
        });
      });
      ui.vendingCloseBtn.addEventListener('click', closeVendingModal);
      ui.vendingPickupBtn.addEventListener('click', pickupVendingDrink);

      // --- КАТАЛОГ IW31 И КВЕСТ ---
      const IW31_CATALOG = {
        orders: [
          'Дизельный двигатель Д49 для тепловоза',
          'Полувагон грузовой (мод. 12-132)',
          'Колёсная пара с буксами (ТЭМ2)',
          'Тяговый электродвигатель ЭД-118',
          'Тормозные колодки (комплект 40 шт.)',
          'Автосцепка СА-3 в сборе',
          'Рельсы Р65 (партия 500 м)',
          'Шпалы железобетонные (200 шт.)',
          'Компрессор тормозной КТ-6',
          'Аккумуляторная батарея 32ТН-450'
        ],
        services: [
          'Капитальный ремонт двигателя тепловоза',
          'Ремонт железнодорожных путей (участок №3)',
          'Плановый ремонт полувагона',
          'Дефектоскопия колёсных пар',
          'Настройка тормозной магистрали ТЭМ2',
          'Сварочно-наплавочные работы по раме',
          'Покраска и антикоррозия вагонов',
          'Техническое обслуживание автосцепок',
          'Диагностика электрооборудования локомотива',
          'Выправка и балластировка пути'
        ]
      };

      let iw31CurrentTab = 'orders';
      let iw31SelectedTitle = null;
      let nextOrderNumber = 352003009001;
      let sapOrders = [];

      function generateQuestTargets() {
        const all = [
          ...IW31_CATALOG.orders.map(title => ({ kind: 'Заказ', title })),
          ...IW31_CATALOG.services.map(title => ({ kind: 'Услуга', title }))
        ];
        gameState.questTargets = all.sort(() => Math.random() - 0.5).slice(0, 3).map(item => ({
          kind: item.kind, title: item.title, created: false, printed: false
        }));
      }

      function syncQuestProgressFromOrders() {
        if (!gameState.questTargets.length) return;
        // сначала точные совпадения с заданием, свободные места занимают любые другие созданные позиции
        const left = sapOrders.slice();
        const pull = test => { const i = left.findIndex(test); return i < 0 ? null : left.splice(i, 1)[0]; };
        const found = gameState.questTargets.map(t => pull(o => o.title === t.title && o.printed));
        const swap = (t, o) => { t.title = o.title; t.kind = IW31_CATALOG.services.includes(o.title) ? 'Услуга' : 'Заказ'; };
        gameState.questTargets.forEach((t, i) => {
          if (!found[i]) { found[i] = pull(o => o.printed); if (found[i]) swap(t, found[i]); }
        });
        gameState.questTargets.forEach((t, i) => {
          if (!found[i]) { found[i] = pull(o => o.title === t.title) || pull(() => true); if (found[i]) swap(t, found[i]); }
          t.created = !!found[i]; t.printed = !!(found[i] && found[i].printed);
        });
        if ((gameState.questStage === 1 || gameState.questStage === 2) && gameState.questTargets.every(t => t.printed)) {
          gameState.questStage = 2;
        }
        updateQuestUI();
      }

      function updateQuestUI() {
        if (gameState.questStage === 0) { ui.questText.textContent = 'Поговорите с Евгением Викторовичем'; ui.questCounter.textContent = '0/1'; return; }
        if (gameState.questStage === 6) { ui.questText.textContent = 'Смена завершена!'; ui.questCounter.textContent = '1/1'; return; }
        const createdCount = gameState.questTargets.filter(t => t.created).length;
        const printedCount = gameState.questTargets.filter(t => t.printed).length;
        const total = gameState.questTargets.length || 3;
        if (gameState.questStage === 1) {
          ui.questCounter.textContent = printedCount + '/' + total;
          ui.questText.innerHTML =
            '<div class="text-[11px] text-slate-300 mb-1">Создано: <b>' + createdCount + '/' + total + '</b> • Напечатано: <b>' + printedCount + '/' + total + '</b></div>' +
            '<div class="space-y-0.5 text-[11px] leading-tight">' +
            gameState.questTargets.map(t => '<div>' + (t.printed ? '✅' : (t.created ? '🖨' : '⬜')) + ' ' + t.title + '</div>').join('') +
            '</div>';
          return;
        }
        if (gameState.questStage === 2) {
          ui.questCounter.textContent = gameState.hasPrintedSheets ? '1/1' : '0/1';
          ui.questText.innerHTML = gameState.hasPrintedSheets
            ? 'Подойдите к Евгению Викторовичу за подписью'
            : 'Все 3 заказа напечатаны! Заберите листы с <b>Принтера LP01</b>';
          return;
        }
        if (gameState.questStage === 3) { ui.questCounter.textContent = '0/1'; ui.questText.textContent = 'Отнесите документы в бухгалтерию (каб. 204)'; return; }
        if (gameState.questStage === 4) { ui.questCounter.textContent = '0/1'; ui.questText.textContent = 'Сделайте презентацию к планёрке на ПК'; }
      }

      let locationBadgeTimer;
      function hideLocationBadge() {
        clearTimeout(locationBadgeTimer);
        ui.locationBadge.classList.remove('is-visible');
      }
      function showLocationBadge() {
        const names = {
          workshop: 'Железнодорожный цех',
          room_master: 'Цех — Кабинет мастера',
          room_econ: 'Цех — Экономист и кладовщик',
          room_food: 'Цех — Комната приёма пищи',
          room_chief: 'Цех — Кабинет начальника цеха',
          yard: 'Территория завода',
          checkpoint_street: 'Перед проходной',
          checkpoint: 'Проходная',
          office: 'Заводоуправление (1 этаж)',
          office_2f: 'Заводоуправление (2 этаж)',
          sbo_hall: 'СБО (баня) — Холл',
          sbo_toilet: 'СБО (баня) — Туалет',
          sbo_men: 'СБО — Мужская раздевалка',
          sbo_men_shower: 'СБО — Мужская душевая',
          sbo_women: 'СБО — Женская раздевалка (2 эт.)',
          sbo_women_shower: 'СБО — Женская душевая (2 эт.)'
        };
        ui.locationBadge.textContent = names[gameState.scene] || 'Завод';
        clearTimeout(locationBadgeTimer);
        ui.locationBadge.classList.add('is-visible');
        locationBadgeTimer = setTimeout(hideLocationBadge, 5000);
      }

      // --- АВАТАРЫ: имя -> эмоции. Иванна всегда слева, собеседник справа ---
      // В реплике: mood - эмоция говорящего, ivanna - эмоция Иванны, когда она слушает
      const AVATARS = {
        'Иванна': {
          normal: 'pictures/ivanna_normal.webp',
          angry: 'pictures/ivanna_angry.webp',
          laugh: 'pictures/ivanna_laugh.webp',
          scared: 'pictures/ivanna_scared.webp'
        },
        'Женя': {
          towel: 'pictures/zhenya_towel.webp',
          upset: 'pictures/zhenya_upset.webp',
          normal: 'pictures/zhenya_normal.webp',
          angry: 'pictures/zhenya_angry.webp',
          laugh: 'pictures/zhenya_laugh.webp',
          scared: 'pictures/zhenya_scared.webp'
        },
        'Евгений Викторович': {
          laugh: 'pictures/boss_laugh.webp',
          normal: 'pictures/boss_normal.webp',
          angry: 'pictures/boss_angry.webp',
          scared: 'pictures/boss_scared.webp'
        }
      };
      function setAvatar(id, name, mood, speaking) {
        const img = document.getElementById(id);
        const set = AVATARS[name];
        if (set) {
          img.src = set[mood] || set.normal;
          img.style.filter = speaking ? 'none' : 'brightness(0.65)';
        }
        img.classList.toggle('hidden', !set);
      }
      function showAvatars() {
        const line = activeDialogue[dialogueIdx];
        const isIvanna = line.speaker === 'Иванна';
        // собеседник: сам говорящий или последний, кто говорил с Иванной в этом диалоге
        let partner = line.speaker, partnerMood = line.mood;
        if (isIvanna) {
          const other = activeDialogue.slice(0, dialogueIdx).reverse().find(l => l.speaker !== 'Иванна')
            || activeDialogue.find(l => l.speaker !== 'Иванна');
          partner = other && other.speaker; partnerMood = other && other.mood;
        }
        // Женя видит Иванну в полотенце — особое лицо
        if (partner === 'Женя' && gameState.playerOutfit === 'towel') partnerMood = 'towel';
        const hasPartner = Boolean(AVATARS[partner]);
        setAvatar('dialogue-avatar', isIvanna || hasPartner ? 'Иванна' : null, isIvanna ? line.mood : line.ivanna, isIvanna);
        setAvatar('dialogue-avatar-right', partner, partnerMood, !isIvanna);
      }

      function renderChoices() {
        const box = document.getElementById('dialogue-choices');
        const choices = activeDialogue && activeDialogue[dialogueIdx].choices;
        box.innerHTML = '';
        box.classList.toggle('hidden', !choices);
        ui.dialogueNextBtn.classList.toggle('hidden', Boolean(choices));
        (choices || []).forEach(c => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'w-full text-left px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 border border-amber-500/70 text-slate-100 font-bold text-xs sm:text-sm';
          btn.textContent = c.label;
          btn.addEventListener('click', () => { btn.blur(); activeDialogue = null; onDialogueEnd = null; c.pick(); });
          box.appendChild(btn);
        });
      }

      function startDialogue(lines, onEnd = null) {
        if (!lines || !lines.length) return;
        activeDialogue = lines; dialogueIdx = 0; onDialogueEnd = onEnd;
        ui.dialogueSpeaker.textContent = activeDialogue[0].speaker;
        showAvatars();
        ui.dialogueText.textContent = activeDialogue[0].text;
        renderChoices();
        ui.dialogueBox.classList.remove('hidden');
      }

      function advanceDialogue() {
        if (!activeDialogue || activeDialogue[dialogueIdx].choices) return;
        dialogueIdx++;
        if (dialogueIdx >= activeDialogue.length) {
          activeDialogue = null; dialogueIdx = 0; ui.dialogueBox.classList.add('hidden');
          const cb = onDialogueEnd; onDialogueEnd = null;
          if (typeof cb === 'function') cb();
          return;
        }
        ui.dialogueSpeaker.textContent = activeDialogue[dialogueIdx].speaker;
        showAvatars();
        ui.dialogueText.textContent = activeDialogue[dialogueIdx].text;
        renderChoices();
      }
      ui.dialogueNextBtn.addEventListener('click', advanceDialogue);

      function switchScene(targetScene, spawnX) {
        if (isTransitioning) return;
        const previousScene = gameState.scene;
        isTransitioning = true;
        hideLocationBadge();
        gameState.isPlayerShowering = false;
        gameState.playerShowerIdx = -1;
        gameState.playerShowerProgress = 0;
        gameState.isSitting = false;
        let step = 0;
        const fadeTimer = setInterval(() => {
          step++;
          if (step <= 10) {
            fadeAlpha = step / 10;
            if (step === 10) {
              gameState.scene = targetScene; gameState.playerX = spawnX;
              if (targetScene === 'office' && previousScene === 'yard') rollZhenya();
              if (targetScene === 'yard') { generateVendingQueue(); generateSmokingAreaEvent(); }
              else if (targetScene === 'workshop' && previousScene === 'yard') { generateWorkshopChatEvent(); }
              if (targetScene === 'room_chief') enterChief();
            }
          } else {
            fadeAlpha = Math.max(0, 1 - (step - 10) / 10);
            if (step >= 20) {
              clearInterval(fadeTimer); fadeAlpha = 0; isTransitioning = false;
              if (targetScene !== previousScene) showLocationBadge();
            }
          }
        }, 25);
      }

      // --- SAP ---
      function drawSapWaterBackground() {
        const wc = ui.sapWaterCanvas; if (!wc) return;
        const rect = wc.getBoundingClientRect();
        wc.width = Math.max(200, Math.floor(rect.width));
        wc.height = Math.max(180, Math.floor(rect.height));
        const wctx = wc.getContext('2d'), w = wc.width, h = wc.height;
        const g = wctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#0a3d6e'); g.addColorStop(0.5, '#1976b5'); g.addColorStop(1, '#083358');
        wctx.fillStyle = g; wctx.fillRect(0, 0, w, h);
      }

      function populateIw3dOrders() {
        ui.iw3dOrderSelect.innerHTML = '';
        if (!sapOrders.length) {
          ui.iw3dOrdersArea.classList.add('hidden'); ui.iw3dEmptyMsg.classList.remove('hidden'); ui.iw3dNextBtn.disabled = true;
        } else {
          ui.iw3dOrdersArea.classList.remove('hidden'); ui.iw3dEmptyMsg.classList.add('hidden'); ui.iw3dNextBtn.disabled = false;
          sapOrders.forEach(o => {
            const opt = document.createElement('option'); opt.value = o.id;
            opt.textContent = o.id + ' — ' + o.title + (o.printed ? ' (напечатан)' : '');
            ui.iw3dOrderSelect.appendChild(opt);
          });
        }
      }

      function renderIw31List() {
        const list = IW31_CATALOG[iw31CurrentTab] || [];
        iw31SelectedTitle = null; ui.iw31CreateBtn.disabled = true;
        ui.iw31SelectedInfo.textContent = 'Позиция не выбрана'; ui.iw31ItemsList.innerHTML = '';
        list.forEach(title => {
          const isQuestItem = gameState.questTargets.some(t => t.title === title && !t.created);
          const btn = document.createElement('button'); btn.type = 'button';
          btn.className = 'text-left p-2 rounded border text-xs transition ' + (isQuestItem ? 'bg-amber-50 border-amber-400 hover:bg-amber-100' : 'bg-[#f4f8fc] border-[#b0c2d4] hover:bg-[#dce8f5]');
          btn.innerHTML = (isQuestItem ? '⭐ ' : '') + title;
          btn.addEventListener('click', () => {
            playPaperRustle(); iw31SelectedTitle = title;
            ui.iw31SelectedInfo.textContent = 'Выбрано: ' + title; ui.iw31CreateBtn.disabled = false;
            Array.from(ui.iw31ItemsList.children).forEach(el => el.classList.remove('ring-2', 'ring-blue-600', 'bg-[#fff3a1]'));
            btn.classList.add('ring-2', 'ring-blue-600', 'bg-[#fff3a1]');
          });
          ui.iw31ItemsList.appendChild(btn);
        });
      }

      function createIw31Order() {
        if (!iw31SelectedTitle) return;
        playPaperRustle(); const orderId = String(nextOrderNumber++);
        sapOrders.push({
          id: orderId, title: iw31SelectedTitle, status: 'CRTD REL',
          workcenter: '3520MR01 / ЖД Цех', priority: '2 — Высокий',
          equipment: 'ЖД Цех (ТЭМ2 / Вагоны)', start: '22.12.2026 08:00',
          operation: iw31SelectedTitle, printed: false
        });
        ui.iw31ResultMsg.classList.remove('hidden');
        ui.iw31ResultMsg.textContent = 'Заказ номер ' + orderId + ' создан («' + iw31SelectedTitle + '»). Теперь он доступен в транзакции IW3D для печати.';
        syncQuestProgressFromOrders(); renderIw31List();
      }

      function showSapScreen(screen) {
        ui.sapScreenLogon.classList.add('hidden'); ui.sapScreenMenu.classList.add('hidden');
        ui.sapScreenIw31.classList.add('hidden'); ui.sapScreenIw3d.classList.add('hidden');
        if (screen === 'logon') ui.sapScreenLogon.classList.remove('hidden');
        else if (screen === 'menu') { ui.sapScreenMenu.classList.remove('hidden'); requestAnimationFrame(drawSapWaterBackground); }
        else if (screen === 'iw31') { ui.sapScreenIw31.classList.remove('hidden'); ui.iw31ResultMsg.classList.add('hidden'); renderIw31List(); }
        else if (screen === 'iw3d') {
          ui.sapScreenIw3d.classList.remove('hidden'); ui.iw3dStepSelect.classList.remove('hidden');
          ui.iw3dStepDetail.classList.add('hidden'); ui.iw3dPrinterDialog.classList.add('hidden');
          ui.iw3dPrintProgressBox.classList.add('hidden'); populateIw3dOrders();
        }
      }

      ui.sapModal.firstElementChild.append(ui.iw3dPrinterDialog);
      function openSapModal() { gameState.modalOpen = true; webClose(); document.getElementById('yaoi-window').classList.add('hidden'); showSapScreen('logon'); ui.sapModal.classList.remove('hidden'); }
      function closeSapModal() { if (gameState.isPrinting) return; stopPrinterSoundLoop(); ui.sapModal.classList.add('hidden'); }

      function openIw3dOrderDetail() {
        const order = sapOrders.find(o => o.id === ui.iw3dOrderSelect.value); if (!order) return;
        playPaperRustle();
        ui.iw3dDetailOrderNum.textContent = order.id; ui.iw3dDetailTitle.textContent = order.title;
        ui.iw3dDetailStatus.textContent = order.status; ui.iw3dDetailWorkcenter.textContent = order.workcenter;
        ui.iw3dDetailPriority.textContent = order.priority; ui.iw3dDetailEquipment.textContent = order.equipment;
        ui.iw3dDetailStart.textContent = order.start; ui.iw3dDetailOperation.textContent = order.operation;
        ui.iw3dStepSelect.classList.add('hidden'); ui.iw3dStepDetail.classList.remove('hidden');
      }

      function startIw3dPrinting() {
        if (gameState.isPrinting) return;
        const order = sapOrders.find(o => o.id === ui.iw3dOrderSelect.value);
        ui.iw3dPrinterDialog.classList.add('hidden'); ui.iw3dStepDetail.classList.add('hidden'); gameState.isPrinting = true;
        ui.iw3dPrintProgressBox.classList.remove('hidden'); ui.iw3dPrintBar.style.width = '0%';
        startPrinterSoundLoop();
        const durationMs = 4500, startTime = Date.now();
        printInterval = setInterval(() => {
          const pct = Math.min(100, Math.floor(((Date.now() - startTime) / durationMs) * 100));
          ui.iw3dPrintBar.style.width = pct + '%'; ui.iw3dPrintTimer.textContent = pct + '%';
          if (pct >= 100) {
            clearInterval(printInterval); printInterval = null; stopPrinterSoundLoop();
            gameState.isPrinting = false;
            if (order && !order.printed) { order.printed = true; awardCoins(10); }
            syncQuestProgressFromOrders();
            setTimeout(() => {
              ui.iw3dPrintProgressBox.classList.add('hidden'); ui.iw3dStepDetail.classList.add('hidden');
              ui.iw3dStepSelect.classList.remove('hidden'); populateIw3dOrders();
            }, 350);
          }
        }, 100);
      }

      ui.sapCloseBtn.addEventListener('click', closeSapModal);
      ui.sapLoginBtn.addEventListener('click', () => { playPaperRustle(); showSapScreen('menu'); });
      ui.sapOpenIw31Fav.addEventListener('click', () => { playPaperRustle(); showSapScreen('iw31'); });
      ui.sapOpenIw31Tree.addEventListener('click', () => { playPaperRustle(); showSapScreen('iw31'); });
      ui.sapOpenIw3dFav.addEventListener('click', () => { playPaperRustle(); showSapScreen('iw3d'); });
      ui.sapOpenIw3dTree.addEventListener('click', () => { playPaperRustle(); showSapScreen('iw3d'); });
      ui.sapCmdGo.addEventListener('click', () => {
        const cmd = ui.sapCmdInput.value.trim().toUpperCase();
        if (cmd === 'IW3D') showSapScreen('iw3d');
        if (cmd === 'IW31') showSapScreen('iw31');
      });
      ui.iw31TabOrders.addEventListener('click', () => { iw31CurrentTab = 'orders'; renderIw31List(); });
      ui.iw31TabServices.addEventListener('click', () => { iw31CurrentTab = 'services'; renderIw31List(); });
      ui.iw31CreateBtn.addEventListener('click', createIw31Order);
      ui.iw31BackBtn.addEventListener('click', () => showSapScreen('menu'));
      ui.iw3dBackBtn.addEventListener('click', () => showSapScreen('menu'));
      ui.iw3dNextBtn.addEventListener('click', openIw3dOrderDetail);
      ui.iw3dDetailBackBtn.addEventListener('click', () => showSapScreen('iw3d'));
      ui.iw3dPrintOpenBtn.addEventListener('click', () => ui.iw3dPrinterDialog.classList.remove('hidden'));
      ui.iw3dPrinterCancelBtn.addEventListener('click', () => ui.iw3dPrinterDialog.classList.add('hidden'));
      ui.iw3dPrinterCancelX.addEventListener('click', () => ui.iw3dPrinterDialog.classList.add('hidden'));
      ui.iw3dPrinterOkBtn.addEventListener('click', startIw3dPrinting);

      // --- ПК МЕНЮ ---
      function openPcMenuModal() {
        gameState.modalOpen = true;
        const area = ui.pcDeskDrinksArea; area.innerHTML = ''; let hasAny = false;
        if (gameState.heldDrinks.length > 0 && gameState.deskDrinks.length < 2) {
          hasAny = true;
          const btn = document.createElement('button'); btn.type = 'button';
          btn.className = 'px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow';
          btn.textContent = '☕ Поставить «' + gameState.heldDrinks[gameState.heldDrinks.length - 1].name + '» на стол';
          btn.addEventListener('click', () => { gameState.deskDrinks.push(gameState.heldDrinks.pop()); updateDrinkButtonUI(); openPcMenuModal(); });
          area.appendChild(btn);
        }
        gameState.deskDrinks.forEach((d, idx) => {
          if (gameState.heldDrinks.length < 2) {
            hasAny = true;
            const btn = document.createElement('button'); btn.type = 'button';
            btn.className = 'px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow';
            btn.textContent = '☕ Забрать со стола «' + d.name + '» (' + d.sipsLeft + '/3)';
            btn.addEventListener('click', () => { gameState.heldDrinks.push(gameState.deskDrinks.splice(idx, 1)[0]); updateDrinkButtonUI(); openPcMenuModal(); });
            area.appendChild(btn);
          }
        });
        area.classList.toggle('hidden', !hasAny); ui.pcMenuModal.classList.remove('hidden');
        document.getElementById('yaoi-window').classList.add('hidden');
        webClose();
      }
      ui.pcMenuClose.addEventListener('click', () => {
        if (gameState.isPrinting || gameState.isMakingPres) { showToast('Дождитесь окончания'); return; }
        closeSapModal(); ui.presModal.classList.add('hidden');
        webClose(); gameState.modalOpen = false; ui.pcMenuModal.classList.add('hidden');
      });
      ui.openSapBtn.addEventListener('click', openSapModal);
      {
        const el = id => document.getElementById(id);
        const show = (id, on) => el(id).classList.toggle('hidden', !on);
        el('open-yaoi-btn').addEventListener('click', () => { show('yaoi-window', true); show('yaoi-dialog', false); });
        el('yaoi-close').addEventListener('click', () => show('yaoi-window', false));
        el('yaoi-print-btn').addEventListener('click', () => show('yaoi-dialog', true));
        el('yaoi-ok').addEventListener('click', () => {
          const copies = Math.max(1, Math.min(99, Math.floor(Number(el('yaoi-copies').value)) || 1));
          el('yaoi-copies').value = copies;
          show('yaoi-window', false);
          if (el('yaoi-printer').value === 'office') printYaoi(copies);
          else showToast('Напечаталось в цеху. Спрячь, пока мастер не увидел!');
          playPaperRustle();
        });
        // цифры в поле «Копий» не должны срабатывать как игровые клавиши
        el('yaoi-window').addEventListener('keydown', e => e.stopPropagation());
      }

      // --- БРАУЗЕР НА КОМПЬЮТЕРЕ ---
      const MANGA_URL = 'https://manga.in.ua/mangas/?g=61&xg=19';
      let webRequest = 0;
      function webShow(page) { // 'home' | 'status' | 'frame'
        for (const id of ['home', 'status', 'frame']) document.getElementById('web-' + id).classList.toggle('hidden', id !== page);
        document.getElementById('web-newtab').classList.toggle('hidden', page !== 'frame');
        document.getElementById('web-back').classList.toggle('hidden', page === 'home');
      }
      function webHome() {
        webRequest++;
        document.getElementById('web-frame').removeAttribute('src');
        document.getElementById('web-address').textContent = 'Новая вкладка';
        webShow('home');
      }
      function webClose() { if (webPopup && !webPopup.closed) { try { webPopup.close(); } catch (e) {} } webPopup = null; webHome(); document.getElementById('web-window').classList.add('hidden'); }
      // Настоящий сайт открывается окном браузера ровно поверх экрана монитора (на телефоне - новой вкладкой).
      // Внутрь самой игры многие сайты себя вставлять запрещают, поэтому так надёжнее.
      let webPopup = null;
      function openRealSite() {
        const r = document.getElementById('monitor-screen').getBoundingClientRect();
        const left = Math.round(window.screenX + (window.outerWidth - window.innerWidth) / 2 + r.left);
        const top = Math.round(window.screenY + Math.max(0, window.outerHeight - window.innerHeight) + r.top);
        webPopup = window.open(MANGA_URL, 'smenaManga', 'popup=yes,width=' + Math.round(r.width) + ',height=' + Math.round(r.height) + ',left=' + left + ',top=' + top);
        if (webPopup) { try { webPopup.opener = null; } catch (e) {} }
        return Boolean(webPopup);
      }
      function webOpenManga() {
        webRequest++;
        const status = document.getElementById('web-status');
        document.getElementById('web-address').textContent = MANGA_URL;
        status.textContent = ''; webShow('status');
        if (!navigator.onLine) { status.textContent = '⚠️ Соединение с сетью интернет недоступно'; return; }
        const opened = openRealSite();
        const box = document.createElement('div');
        box.style.cssText = 'display:flex;flex-direction:column;gap:10px;align-items:center';
        const text = document.createElement('div');
        text.textContent = opened ? 'Сайт открыт поверх монитора. Закройте то окно, чтобы вернуться в игру.' : 'Браузер не дал открыть окно. Нажмите кнопку ниже.';
        const link = document.createElement('a');
        link.className = 'sap-btn px-4 py-2 rounded font-bold';
        link.href = MANGA_URL; link.target = '_blank'; link.rel = 'noopener'; link.textContent = '📖 Открыть сайт ещё раз';
        const inside = document.createElement('button');
        inside.type = 'button'; inside.className = 'underline font-normal';
        inside.textContent = 'Показать внутри монитора (работает, только если сайт это разрешает)';
        inside.addEventListener('click', () => { document.getElementById('web-frame').src = MANGA_URL; webShow('frame'); });
        box.append(text, link, inside); status.appendChild(box);
      }
      document.getElementById('open-web-btn').addEventListener('click', () => {
        document.getElementById('yaoi-window').classList.add('hidden');
        webHome(); document.getElementById('web-window').classList.remove('hidden');
      });
      document.getElementById('web-close').addEventListener('click', webClose);
      document.getElementById('web-back').addEventListener('click', webHome);
      document.getElementById('web-manga').addEventListener('click', webOpenManga);

      // --- ПРЕЗЕНТАЦИЯ ---
      const SLIDES_DATA = [
        { id: 'loco', title: 'План ремонта тепловоза ТЭМ2', desc: 'График и замена колодок', correct: true },
        { id: 'cats', title: 'Мемы с котиками в робах', desc: 'Для поднятия духа', correct: false },
        { id: 'sap', title: 'Статус заказов в SAP', desc: 'Закрытие ТОРО и списание', correct: true },
        { id: 'tea', title: 'Рейтинг чая в столовой', desc: 'Сравнение пакетиков', correct: false },
        { id: 'kpi', title: 'Сроки выпуска вагонов', desc: 'Отчёт за текущую смену', correct: true },
        { id: 'horoscope', title: 'Гороскоп для слесарей', desc: 'Венера в ретрограде', correct: false }
      ];

      function openPresModal() {
        gameState.modalOpen = true; gameState.isMakingPres = false; gameState.selectedSlides.clear();
        webClose(); document.getElementById('yaoi-window').classList.add('hidden'); ui.presFeedback.textContent = '';
        ui.presSelectArea.classList.remove('hidden'); ui.presLoadingArea.classList.add('hidden'); ui.presOptions.innerHTML = '';
        SLIDES_DATA.forEach(slide => {
          const btn = document.createElement('button'); btn.type = 'button';
          btn.className = 'text-left rounded-xl p-3 border-2 border-slate-600 bg-slate-800 hover:border-slate-400 transition';
          btn.innerHTML = '<div class="font-bold text-xs sm:text-sm text-white">' + slide.title + '</div><div class="text-[11px] text-slate-400 mt-0.5">' + slide.desc + '</div>';
          btn.addEventListener('click', () => {
            if (gameState.selectedSlides.has(slide.id)) {
              gameState.selectedSlides.delete(slide.id);
              btn.className = 'text-left rounded-xl p-3 border-2 border-slate-600 bg-slate-800 hover:border-slate-400 transition';
            } else {
              gameState.selectedSlides.add(slide.id);
              btn.className = 'text-left rounded-xl p-3 border-2 border-amber-400 bg-amber-500/20 transition';
            }
          });
          ui.presOptions.appendChild(btn);
        });
        ui.presModal.classList.remove('hidden');
      }
      ui.openPresBtn.addEventListener('click', openPresModal);
      ui.presCloseBtn.addEventListener('click', () => { if (!gameState.isMakingPres) ui.presModal.classList.add('hidden'); });
      ui.presSubmitBtn.addEventListener('click', () => {
        const chosen = Array.from(gameState.selectedSlides);
        const correctIds = SLIDES_DATA.filter(s => s.correct).map(s => s.id);
        if (!(chosen.length === correctIds.length && correctIds.every(id => chosen.includes(id)))) {
          ui.presFeedback.textContent = 'Выберите ровно 3 рабочих слайда про тепловоз, SAP и вагоны!';
          ui.presFeedback.className = 'text-xs font-semibold min-h-[1.2rem] text-center text-rose-400'; return;
        }
        gameState.isMakingPres = true; ui.presSelectArea.classList.add('hidden'); ui.presLoadingArea.classList.remove('hidden');
        const durationMs = 6000, startTime = Date.now();
        presInterval = setInterval(() => {
          const elapsed = Date.now() - startTime;
          const pct = Math.min(100, Math.floor((elapsed / durationMs) * 100));
          ui.presProgressBar.style.width = pct + '%';
          ui.presTimerText.textContent = 'Осталось: ' + Math.max(0, Math.ceil((durationMs - elapsed) / 1000)) + ' сек.';
          if (elapsed >= durationMs) {
            clearInterval(presInterval); presInterval = null;
            gameState.isMakingPres = false; gameState.modalOpen = false;
            ui.presModal.classList.add('hidden'); ui.pcMenuModal.classList.add('hidden'); standUp(); gameState.questStage = 6; updateQuestUI(); ui.winModal.classList.remove('hidden');
          }
        }, 100);
      });

      ui.restartBtn.addEventListener('click', () => newShift());

      // --- ОГНЕТУШИТЕЛИ ---
      const EXT_PLACES = [
        ['workshop', 52, 2375], ['office', 52, 2160], ['office_2f', 52, 2160],
        ['sbo_hall', 90, 1070], ['sbo_women', 50, 1478]
      ];
      let extinguishers, foamDrops, foamPuddles, foamOnNpc, ringFly;
      let heldExt = null, spraying = false, spraySound = null, sprayMin = 0;
      // отложенные замечания и охранник, идущий за огнетушителем
      const pendingWarn = new Set();
      let warnTimer = 2, guardTrip = null;
      const GUARD_HOME = { L: 580, R: 830 };
      const guardX = side => guardTrip && guardTrip.side === side ? guardTrip.x : GUARD_HOME[side];

      function resetExtinguishers() {
        extinguishers = [];
        EXT_PLACES.forEach(([scene, leftX, rightX]) => {
          [[leftX, 'ОВП-4', 6], [rightX, 'ОВП-8', 11]].forEach(([x, type, seconds]) => {
            extinguishers.push({ id: 'ext_' + extinguishers.length, scene, x, type, seconds, charge: 1, pin: true, onFloor: false, homeScene: scene, homeX: x });
          });
        });
        extinguishers.push({ id: 'ext_cp', scene: 'checkpoint', x: 231, type: 'ОВП-4', seconds: 6, charge: 1, pin: true, onFloor: false, homeScene: 'checkpoint', homeX: 231 });
        pendingWarn.clear(); guardTrip = null;
        foamDrops = []; foamPuddles = []; foamOnNpc = new Map(); ringFly = null;
        heldExt = null; stopSpray();
      }

      function extInteractables() {
        return extinguishers.filter(e => e !== heldExt && e.scene === gameState.scene).map(e => ({ id: e.id, x: e.x, range: 42 }));
      }

      function takeExtinguisher(id) {
                if (heldExt) { startDialogue([{ speaker: 'Иванна', text: 'У меня уже есть огнетушитель в руках.' }]); return; }
        if (mug.where === 'hand') { startDialogue([{ speaker: 'Иванна', text: 'Сначала поставлю кружку на стол.' }]); return; }
        if (gameState.heldDrinks.length) { startDialogue([{ speaker: 'Иванна', text: 'Сначала освободите руки!' }]); return; }
        heldExt = extinguishers.find(e => e.id === id);
        weapon = null;
        updateExtUI();
      }

      function dropExtinguisher() {
        if (!heldExt || isTransitioning) return;
        stopSpray();
        heldExt.scene = gameState.scene; heldExt.x = gameState.playerX + gameState.facing * 24; heldExt.onFloor = true;
        heldExt = null;
        updateExtUI();
      }

      function playRingSound() {
        ensureAudio();
        if (!audioCtx) return;
        [[2600, 0], [3400, 0.07], [2900, 0.16]].forEach(([freq, delay]) => {
          const osc = audioCtx.createOscillator(), gain = audioCtx.createGain(), at = audioCtx.currentTime + delay;
          osc.type = 'triangle'; osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.12, at); gain.gain.exponentialRampToValueAtTime(0.001, at + 0.14);
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.start(at); osc.stop(at + 0.15);
        });
      }

      function pullPin() {
        if (!heldExt || !heldExt.pin) return;
        heldExt.pin = false;
        playRingSound();
        ringFly = { t: 0 };
        updateExtUI();
      }

      function startSpray() {
        if (!heldExt || heldExt.pin || spraying || heldExt.charge <= 0) return;
        if (activeDialogue || gameState.modalOpen || isTransitioning || gameState.isPlayerShowering) return;
        spraying = true; sprayMin = 0.35; burstId++;
        gameState.isSitting = false;
        spraySound = loopSfx('spray', 0.9);
      }

      function stopSpray() {
        spraying = false;
        if (spraySound) { spraySound(); spraySound = null; }
      }

      let sprayHeldDown = false;
      function updateExtUI() {
        const box = document.getElementById('ext-panel');
        box.classList.toggle('hidden', !heldExt);
        if (!heldExt) return;
        document.getElementById('ext-name').textContent = 'Огнетушитель ' + heldExt.type;
        document.getElementById('ext-pin').style.display = heldExt.pin ? '' : 'none';
        const hint = document.getElementById('ext-hint');
        hint.style.display = heldExt.pin ? 'none' : '';
        hint.textContent = heldExt.charge > 0 ? 'Удерживайте «Поливать»' : 'Пустой';
        updateExtBar();
      }

      function updateExtBar() {
        if (!heldExt) return;
        const pct = Math.round(heldExt.charge * 100);
        document.getElementById('ext-fill').style.width = pct + '%';
        document.getElementById('ext-pct').textContent = 'Заряд: ' + pct + '%';
      }

      // Кого можно залить пеной в текущей локации: { key, x, a }
      const staticTargets = {};
      function fixedTarget(name, x) {
        staticTargets[name] = staticTargets[name] || { name };
        return { key: staticTargets[name], x, a: 1 };
      }
      function foamTargets() {
        const list = [];
        const add = (arr, alphaKey = 'alpha') => arr.forEach(n => list.push({ key: n, x: n.x, a: n[alphaKey] === undefined ? 1 : n[alphaKey] }));
        switch (gameState.scene) {
          case 'checkpoint_street': add(streetWorkers); break;
          case 'checkpoint': add(insideWorkers); list.push(fixedTarget('guardL', guardX('L')), fixedTarget('guardR', guardX('R'))); break;
          case 'yard': add(vendingQueue); add(leavingQueueNPCs); add(smokingAreaGroup); break;
          case 'office':
            add(officeNPCs1F);
            if (zhenyaHere && !tree.pinned) list.push(fixedTarget('zhenya', zhenyaX));
            break;
          case 'office_2f': add(officeNPCs2F); break;
          case 'workshop':
            if (workshopChat) list.push({ key: workshopChat.w1, x: workshopChat.x1, a: workshopChat.leaveAlpha }, { key: workshopChat.w2, x: workshopChat.x2, a: workshopChat.leaveAlpha });
            break;
          case 'room_master': list.push(fixedTarget('master', 690)); break;
          case 'room_econ': list.push(fixedTarget('economist', 394), fixedTarget('storekeeper', 650)); break;
          case 'room_chief': list.push(fixedTarget('boss', tea.out ? -9999 : chief.x)); break;
          case 'sbo_men': add(sboMenNPCs.filter(n => n.room === 'locker')); break;
          case 'sbo_women': add(sboWomenNPCs.filter(n => n.room === 'locker')); break;
          case 'sbo_men_shower': add(sboMenNPCs.filter(n => n.room === 'shower')); break;
          case 'sbo_women_shower': add(sboWomenNPCs.filter(n => n.room === 'shower')); break;
        }
        zombies.forEach(z => { if (z.scene === gameState.scene && z.hp > 0) list.push({ key: z, x: z.x, a: 1 }); });
        return list;
      }

      const FOAM_SHOUTS = ['Эй! Ты что творишь?!', 'Я не горю!', 'Иванна, ну хватит!', 'Ой! Вся роба в пене!', 'Это же не игрушка!'];

      function updateExtinguishers(dt, groundY) {
        if (spraying) {
          sprayMin -= dt;
          const blocked = activeDialogue || gameState.modalOpen || isTransitioning || !heldExt;
          if (blocked || heldExt.charge <= 0 || (!sprayHeldDown && sprayMin <= 0)) stopSpray();
        }
        if (spraying) {
          heldExt.charge = Math.max(0, heldExt.charge - dt / heldExt.seconds);
          const dir = gameState.facing;
          for (let i = 0; i < 6; i++) {
            foamDrops.push({
              scene: gameState.scene, x: gameState.playerX + dir * 40, y: groundY - 46,
              vx: dir * (200 + Math.random() * 170), vy: -70 + Math.random() * 90, r: 3 + Math.random() * 4, life: 0.8
            });
          }
          foamTargets().forEach(t => {
            const old = foamOnNpc.get(t.key);
            const dist = (t.x + (old ? old.push : 0) - gameState.playerX) * dir;
            if (t.a < 0.2 || dist < 10 || dist > 200) return;
            // Женю струя берёт два раза за смену, начальника — один
            const hit = shiftFlags.hits[t.key.name];
            if (hit) {
              if (hit.burst !== burstId) { hit.burst = burstId; hit.n++; }
              if (hit.n > (t.key.name === 'zhenya' ? 2 : 1)) return;
            }
            let f = foamOnNpc.get(t.key);
            if (!f) {
              const special = t.key.name === 'boss' || t.key.name === 'guardL' || t.key.name === 'guardR';
              const kind = t.key.zombie ? 'shake' : special ? t.key.name.replace(/[LR]$/, '') : REACTIONS[Math.floor(Math.random() * REACTIONS.length)];
              f = { amount: 0, kind, age: 0, dir, step: 0, x: t.x, shout: t.key.zombie ? 'Ыыы…' : REACTION_SHOUTS[kind], shoutTime: 2.5, burst: 0, push: 0, vx: 0 };
              foamOnNpc.set(t.key, f);
            }
            if (f.burst !== burstId) { f.burst = burstId; f.vx += dir * 300; } // первый удар струи
            f.vx += dir * 900 * dt; // давление струи
            const name = t.key.name;
            if (gameState.scene === 'checkpoint' && !t.key.zombie) pendingWarn.add('guard');
            else if (name === 'boss' || name === 'zhenya') pendingWarn.add(name);
            f.x = t.x;
            f.amount = Math.min(1, f.amount + dt * 1.2);
            f.time = 12;
          });
          updateExtBar();
          if (heldExt && heldExt.charge <= 0) { stopSpray(); updateExtUI(); }
        }
        for (let i = foamDrops.length - 1; i >= 0; i--) {
          const d = foamDrops[i];
          d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 260 * dt; d.vx *= 1 - 1.4 * dt; d.r += 6 * dt; d.life -= dt;
          if (d.y >= groundY || d.life <= 0) {
            if (Math.random() < 0.3) foamPuddles.push({ scene: d.scene, x: d.x, r: d.r * 1.6, life: 12 });
            foamDrops.splice(i, 1);
          }
        }
        if (foamPuddles.length > 250) foamPuddles.splice(0, foamPuddles.length - 250);
        foamPuddles.forEach(p => { p.life -= dt; });
        foamPuddles = foamPuddles.filter(p => p.life > 0);
        foamOnNpc.forEach((f, key) => {
          f.time -= dt; f.shoutTime -= dt; f.age += dt; f.step -= dt;
          f.push = Math.max(-160, Math.min(160, f.push + f.vx * dt));
          f.push = Math.max(30 - f.x, Math.min(sceneWidth(gameState.scene) - 30 - f.x, f.push));
          f.vx *= Math.exp(-6 * dt);
          if (f.time < 10) f.push *= Math.exp(-1.5 * dt); // встают на своё место
          const moving = f.kind === 'run' && (f.age < 1.2 || (f.age > 3.2 && f.age < 5.2));
          if (moving && f.step <= 0) {
            f.step = 0.12;
            foamPuddles.push({ scene: gameState.scene, x: f.x + reactionPose(f).dx, r: 5, life: 8 });
          }
          if (f.kind === 'shake' && f.age < 1.8 && f.step <= 0) {
            f.step = 0.06;
            const side = Math.random() < 0.5 ? -1 : 1;
            foamDrops.push({ scene: gameState.scene, x: f.x, y: groundY - 30 - Math.random() * 50, vx: side * (60 + Math.random() * 90), vy: -60, r: 2, life: 0.5 });
            f.amount = Math.max(0.3, f.amount - 0.03);
          }
          if (f.time <= 0) foamOnNpc.delete(key);
        });
        if (ringFly) { ringFly.t += dt; if (ringFly.t > 0.8) ringFly = null; }
        updatePendingWarn(dt);
        updateGuardTrip(dt);
      }

      function drawExtinguisherBody(x, bottom, ext) {
        ctx.fillStyle = '#d61f26'; ctx.beginPath(); ctx.roundRect(x - 14, bottom - 50, 28, 50, [9, 9, 3, 3]); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(x - 10, bottom - 44, 4, 40);
        ctx.fillStyle = '#111827'; ctx.fillRect(x - 5, bottom - 57, 10, 8); ctx.fillRect(x - 9, bottom - 61, 20, 4);
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x + 5, bottom - 55); ctx.quadraticCurveTo(x + 20, bottom - 50, x + 15, bottom - 22); ctx.stroke();
        if (ext.pin) { ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x - 8, bottom - 56, 4, 0, Math.PI * 2); ctx.stroke(); }
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 14, bottom - 32, 28, 13);
        ctx.fillStyle = '#111827'; ctx.font = 'bold 8px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(ext.type, x, bottom - 22.5, 26);
      }

      // Всё, что рисуется между локацией и персонажем
      function drawExtinguisherScene(groundY) {
        ctx.save();
        const scene = gameState.scene;
        EXT_PLACES.forEach(([placeScene, leftX, rightX]) => {
          if (placeScene !== scene) return;
          [leftX, rightX].forEach(x => {
            ctx.fillStyle = '#b91c1c'; ctx.fillRect(x - 11, groundY - 122, 22, 22);
            ctx.fillStyle = '#ffffff'; ctx.font = '14px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🧯', x, groundY - 106);
            ctx.fillStyle = '#334155'; ctx.fillRect(x - 17, groundY - 24, 34, 5);
          });
        });
        extinguishers.forEach(e => {
          if (e !== heldExt && e.scene === scene) drawExtinguisherBody(e.x, e.onFloor ? groundY + 2 : groundY - 24, e);
        });
        foamPuddles.forEach(p => {
          if (p.scene !== scene) return;
          ctx.fillStyle = 'rgba(248,250,252,' + Math.min(0.9, p.life / 4) + ')';
          ctx.beginPath(); ctx.ellipse(p.x, groundY, p.r, p.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
      }

      // Пена на людях, струя и предмет в руках
      function drawExtinguisherFront(groundY) {
        ctx.save();
        foamTargets().forEach(t => {
          const f = foamOnNpc.get(t.key);
          if (!f || t.a < 0.05) return;
          const pose = reactionPose(f), x = t.x + pose.dx, y = groundY + pose.dy;
          ctx.globalAlpha = Math.min(1, t.a) * Math.min(1, f.time / 3);
          ctx.fillStyle = '#f8fafc';
          const blobs = [[0, -92, 9], [-8, -84, 6], [9, -80, 6], [-9, -60, 8], [6, -56, 9], [-2, -46, 8], [10, -40, 6], [-10, -30, 6], [4, -20, 7], [-6, -8, 6]];
          const count = f.kind === 'snow' ? blobs.length : Math.ceil(blobs.length * f.amount);
          for (let i = 0; i < count; i++) {
            ctx.beginPath(); ctx.arc(x + blobs[i][0], y + blobs[i][1], blobs[i][2], 0, Math.PI * 2); ctx.fill();
          }
          if (f.kind === 'snow') {
            [[0, -66, 14], [0, -46, 17], [0, -24, 19], [0, -78, 12]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill(); });
            ctx.fillStyle = '#111827';
            [-4, 4].forEach(dx => { ctx.beginPath(); ctx.arc(x + dx, y - 79, 1.8, 0, Math.PI * 2); ctx.fill(); });
          }
          ctx.globalAlpha = 1;
          if (f.shoutTime > 0) drawSpeechBubble(x, y - 114, f.shout);
        });
        ctx.globalAlpha = 1;
        if (heldExt) {
          const dir = gameState.facing, px = gameState.playerX, hx = px + dir * 24;
          ctx.save(); ctx.translate(hx, groundY - 18); ctx.scale(dir * 0.75, 0.75);
          drawExtinguisherBody(0, 0, { type: '', pin: heldExt.pin });
          ctx.restore();
          ctx.fillStyle = '#111827'; ctx.font = 'bold 6.5px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(heldExt.type, hx, groundY - 35, 20);
          if (ringFly) {
            const k = ringFly.t;
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5; ctx.globalAlpha = Math.max(0, 1 - k / 0.8);
            ctx.beginPath(); ctx.arc(hx - dir * (8 + 80 * k), groundY - 72 - 140 * k + 220 * k * k, 5, 0, Math.PI * 2); ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
        foamDrops.forEach(d => {
          if (d.scene !== gameState.scene) return;
          ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
      }

      // --- РЕАКЦИИ НА ПЕНУ ---
      const REACTIONS = ['jump', 'run', 'wipe', 'shake', 'snow'];
      const REACTION_SHOUTS = {
        jump: 'Эй! Ты что творишь?!', run: 'Спасайся, кто может!', wipe: 'Мои глаза!',
        shake: 'Фу-у, всю одежду залила!', snow: '…', boss: 'Иванна!!!', guard: '📢 ФЬЮ-ИТЬ!'
      };
      let reactionWalk = 0;
      let burstId = 0;

      // Смещение персонажа во время реакции
      function reactionPose(f) {
        const t = f.age;
        let dx = 0, dy = 0, flip = false, walk = 0;
        if (f.kind === 'jump' && t < 3) {
          dx = f.dir * 45 * Math.min(1, t / 0.45) * (t > 2 ? 3 - t : 1);
          dy = t < 0.6 ? -Math.sin(t / 0.6 * Math.PI) * 30 : 0;
        } else if (f.kind === 'run' && t < 5.2) {
          const k = t < 1.2 ? t / 1.2 : t < 3.2 ? 1 : 1 - (t - 3.2) / 2;
          dx = f.dir * 190 * k;
          if (t < 1.2 || t > 3.2) walk = t * 22;
        } else if (f.kind === 'wipe' && t < 3) {
          flip = Math.floor(t * 4) % 2 === 1;
          walk = t * 9;
        } else if (f.kind === 'shake' && t < 1.8) {
          dx = Math.sin(t * 55) * 4;
        } else if (f.kind === 'boss' && t < 1.8) {
          dy = -Math.abs(Math.sin(t * Math.PI / 0.6)) * 22;
        }
        return { dx: dx + (f.push || 0), dy, flip, walk };
      }

      function react(key, x, draw) {
        const f = foamOnNpc.get(key);
        if (!f) { draw(); return; }
        const pose = reactionPose(f);
        ctx.save(); ctx.translate(pose.dx, pose.dy);
        if (pose.flip) { ctx.translate(x, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); }
        reactionWalk = pose.walk;
        draw();
        reactionWalk = 0;
        ctx.restore();
      }

      // --- РАСПОЛОЖЕНИЕ ---
      const DISP_BASE = { boss: 50, zhenya: 70 };
      const ZHENYA_STEP = 2; // цена одного хорошего или плохого поступка
      const DISP_NAMES = { boss: 'Начальник цеха', zhenya: 'Женя' };
      const DISP_LEVELS = ['Враждебное', 'Холодное', 'Нейтральное', 'Хорошее', 'Отличное'];
      const disposition = { ...DISP_BASE };
      let shiftFlags, shiftEarned = 0;

      function resetShiftFlags() {
        shiftFlags = { coffee: {}, talk: {}, towel: {}, foam: { boss: 0, zhenya: 0 }, hits: { boss: { burst: 0, n: 0 }, zhenya: { burst: 0, n: 0 } }, robe: false };
        shiftEarned = 0;
      }
      resetShiftFlags();

      function dispLevel(who) {
        const v = disposition[who];
        return v < 20 ? 0 : v < 40 ? 1 : v < 60 ? 2 : v < 80 ? 3 : 4;
      }

      let toastTimer = null;
      function showToast(text) {
        const el = document.getElementById('toast');
        el.textContent = text; el.style.display = 'block';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { el.style.display = 'none'; }, 3200);
      }

      function changeDisp(who, delta) {
        disposition[who] = Math.max(0, Math.min(100, disposition[who] + delta));
        showToast('Расположение · ' + DISP_NAMES[who] + ': ' + (delta > 0 ? '+' : '−') + Math.abs(delta) + ' (' + disposition[who] + '%)');
      }

      function giveOnce(kind, who, delta) {
        if (shiftFlags[kind][who]) return;
        shiftFlags[kind][who] = true;
        changeDisp(who, delta);
      }

      function bossPremium(base) {
        return Math.round(base * [0, 0.7, 1, 1.2, 1.5][dispLevel('boss')]);
      }

      function takeCoins(amount) {
        const taken = Math.max(0, Math.min(gameState.coins, amount));
        gameState.coins -= taken;
        updateCoinsUI();
        if (taken > 0) bankNotify('debit', taken);
        return taken;
      }

      function confiscateExtinguisher() {
        if (!heldExt) return;
        stopSpray();
        heldExt.scene = heldExt.homeScene; heldExt.x = heldExt.homeX; heldExt.onFloor = false;
        heldExt = null;
        updateExtUI();
      }

      const bossSay = (text, mood = 'angry') => ({ speaker: 'Евгений Викторович', mood, ivanna: 'scared', text });

      // Замечание звучит через 2 секунды после того, как кнопку отпустили
      function updatePendingWarn(dt) {
        if (!pendingWarn.size || spraying || sprayHeldDown) { warnTimer = 2; return; }
        if (activeDialogue || gameState.modalOpen || isTransitioning || escort || watching) return;
        warnTimer -= dt;
        if (warnTimer > 0) return;
        if (pendingWarn.has('guard')) { guardCatch(); return; }
        const name = pendingWarn.values().next().value;
        pendingWarn.delete(name);
        onSpecialFoamed(name);
      }

      function returnCarriedExt() {
        const e = guardTrip && guardTrip.ext;
        if (e) { e.scene = e.homeScene; e.x = e.homeX; e.onFloor = false; }
        guardTrip = null;
      }

      function guardCatch() {
        pendingWarn.clear();
        returnCarriedExt();
        confiscateExtinguisher();
        inspector = null;
        gameState.isSitting = false;
        const who = 'Охранник Сергей';
        startDialogue([
          { speaker: who, text: 'ФЬЮ-ИТЬ! Стоять! Устроила тут пенную проходную!' },
          { speaker: 'Иванна', mood: 'scared', text: 'Ой… Оно само!' },
          { speaker: who, text: 'Начальнику цеха расскажешь. Пройдёмте.' }
        ], () => { escort = { name: who, guard: true, what: 'поливала людей из огнетушителя на проходной' }; });
      }

      // Охранник заметил огнетушитель с проходной: забирает и вешает на место
      function updateGuardTrip(dt) {
        if (gameState.scene !== 'checkpoint') { returnCarriedExt(); return; }
        if (activeDialogue || gameState.modalOpen || isTransitioning || spraying || pendingWarn.has('guard')) return;
        const ext = extinguishers.find(e => e.id === 'ext_cp');
        if (!guardTrip) {
          if (heldExt !== ext) return;
          const side = Math.abs(gameState.playerX - 580) <= Math.abs(gameState.playerX - 830) ? 'L' : 'R';
          if (Math.abs(gameState.playerX - GUARD_HOME[side]) > 230) return; // не видит
          guardTrip = { side, x: GUARD_HOME[side], wait: 0.8, ext: null, dir: -1, walk: 0 };
        }
        const g = guardTrip;
        if (g.wait > 0) { g.wait -= dt; return; }
        const onFloor = ext.scene === 'checkpoint' && ext.onFloor && heldExt !== ext;
        const target = g.ext ? ext.homeX : heldExt === ext ? gameState.playerX : onFloor ? ext.x : GUARD_HOME[g.side];
        const d = target - g.x;
        if (Math.abs(d) > (heldExt === ext ? 34 : 4)) {
          g.dir = Math.sign(d); g.x += g.dir * Math.min(Math.abs(d), 130 * dt); g.walk += dt * 9;
          return;
        }
        if (g.ext) { ext.scene = ext.homeScene; ext.x = ext.homeX; ext.onFloor = false; g.ext = null; }
        else if (heldExt === ext || onFloor) {
          if (heldExt === ext) { heldExt = null; updateExtUI(); }
          g.ext = ext; ext.scene = 'carried';
          startDialogue([{ speaker: g.side === 'L' ? 'Охранник Сергей' : 'Охранник Андрей', text: 'Это тебе не игрушка. Давай сюда, повешу на место.' }]);
        } else guardTrip = null;
      }

      function drawCpGuard(side, groundY) {
        const g = guardTrip && guardTrip.side === side ? guardTrip : null;
        const x = guardX(side), facing = g ? g.dir : side === 'L' ? 1 : -1;
        react(fixedTarget('guard' + side, x).key, x, () => {
          drawGuard(x, groundY - 8, facing);
          if (g && g.ext) {
            ctx.save(); ctx.translate(x + facing * 20, groundY - 24); ctx.scale(0.75, 0.75);
            drawExtinguisherBody(0, 0, { type: '', pin: g.ext.pin });
            ctx.restore();
          }
          if (g && g.wait > 0) drawSpeechBubble(x, groundY - 122, 'Эй! Положи на место!');
        });
      }

      function onSpecialFoamed(name) {
        if (name !== 'boss' && name !== 'zhenya') return;
        const n = ++shiftFlags.foam[name];
        const forgiven = disposition[name] >= 80;
        stopSpray();
        if (name === 'boss') {
          if (n > 1) return;
          if (forgiven) startDialogue([bossSay('Иванна, ну и шуточки! Ладно, на первый раз прощаю.', 'laugh')]);
          else { changeDisp('boss', -8); startDialogue([bossSay('Иванна! Это что за пенная вечеринка?!')]); }
        } else if (n === 1) {
          if (forgiven) startDialogue([{ speaker: 'Женя', text: 'Ха-ха, Иванна, ну ты даёшь! Ладно, прощаю.' }]);
          else {
            changeDisp('zhenya', -ZHENYA_STEP);
            startDialogue([{ speaker: 'Женя', text: 'Иванна, ты чего?! Я только переоделся!' }]);
          }
        } else if (n === 2) {
          startDialogue([{ speaker: 'Женя', text: 'Опять? Это уже не смешно.' }]);
        }
      }

      // --- ДИАЛОГИ ЖЕНИ ---
      // Поля: q - реплика Жени, yes / no - [ответ Иванны, реакция, очки, настроение реакции]
      const ZHENYA_TALKS = [
        { q: 'О, Иванна, привет! Тоже по бумагам в заводоуправление?', plain: [
          { speaker: 'Иванна', text: 'Привет, Женя! Да, дел сегодня хватает.' },
          { speaker: 'Женя', text: 'Бухгалтерия в 204-м. Только без подписи начальника туда не суйся.' }] },
        { q: 'Мне нужна модель. Тебе повезло: сниматься у меня мечтают многие.',
          yes: ['Ой, правда? Давай!', 'Ещё бы.', 6], no: ['Мне некогда позировать.', 'Упускаешь шанс войти в историю.', -4] },
        { q: 'Наденешь косплей, я сниму. Фото выложу у себя, с моим логотипом крупно.',
          yes: ['Хочу образ Се Ляня!', 'Да хоть кого, главное - свет мой.', 8], no: ['Только ради твоего логотипа?', 'А ради чего ещё?', -5] },
        { q: 'Купил объектив. Скинешься 30 монет? Ты же тоже будешь на фото.',
          yes: ['Ладно, держи.', 'Умница.', 7], no: ['Сам покупай!', 'Жадность не фотогенична.', -4], cost: 30 },
        { q: 'Я выложил шедевр. Поставь лайк и напиши, что я гений.',
          yes: ['Написала!', 'Честность украшает.', 4], no: ['Гений? Серьёзно?', 'Зависть, понимаю.', -5] },
        { q: 'Отретушировал твоё фото с пропуска. Теперь почти достойно стоять рядом с моими.',
          yes: ['Ух ты, спасибо!', 'Не благодари. Хотя нет, благодари.', 4], no: ['А чем оно было плохое?!', 'Всем.', -4] },
        { q: 'Сегодня буду играть в Factorio, катать в завод после завода. Слышала о такой?',
          yes: ['Да… что-то слышала.', 'Уже неплохо. Потом расскажу про свои конвейеры.', 5], no: ['Мне это не интересно.', 'Ну и ладно.', -4] },
        { q: 'Пошли, угощаю кофе. Заодно покажу 200 своих новых снимков.',
          yes: ['Пошли!', 'За мной. Начнём с первого снимка.', 8], no: ['Двести?!', 'Это только за вторник.', -5], coffee: 'zhenya' },
        { q: 'Угости кофе, карту дома оставил. В следующий раз я. Наверное.',
          yes: ['Ладно, угощу.', 'Я в тебе не сомневался.', 6], no: ['Ты и в прошлый раз так говорил!', 'И в прошлый раз это было правдой. Наверное.', -4], coffee: 'player' },
        { q: 'Всё равно идёшь наверх? Занеси мою бумажку.',
          yes: ['Давай.', 'Я знал, что ты не занята.', 5], no: ['У тебя ноги есть.', 'Я берегу их для съёмок.', -4] },
        { q: 'Есть топовое аниме. Мой вкус безупречен, записывай.',
          yes: ['Записываю!', 'Правильно. Спорить всё равно бесполезно.', 5], no: ['У меня свой список.', 'Значит, неправильный.', -3] },
        { q: 'Опять свой «дьявольский культ»? Посмотри лучше нормальный боевик.',
          yes: ['Ну ладно, гляну.', 'Вот и умница.', 4], no: ['Не трогай Вэй Усяня!', 'Всё, всё, не кипятись.', -4] },
        { q: 'Только не рассказывай про дорамы. Давай про меня.',
          yes: ['Ну давай про тебя.', 'Лучший выбор.', 6], no: ['А я всё равно расскажу!', 'Мне надо проверить камеру.', -6], leave: true },
        { q: 'Слушай, а «Хаски и его белый кот» - это про собаку и кота?',
          yes: ['Нет, смотри, это про…', 'Только коротко. Я уже жалею, что спросил.', 3], no: ['Идиот, ты всё опять не так понял.', 'Я?! Это у книги название такое.', -5] },
        { q: 'Косплей Хуа Чэна заказали. Расскажи, кто это, а деньги за съёмку мои.',
          yes: ['Слушай! Это из «Благословения небожителей»…', '(Полчаса спустя.) Полезная ты.', 7], no: ['Сам гугли, раз деньги твои.', 'Как негостеприимно.', -4] },
        { q: 'Дай почитать мангу. Верну. Когда-нибудь.',
          yes: ['Только аккуратно!', 'Я аккуратен со всем, что попадает в кадр.', 5], no: ['Ты прошлый том кофе залил!', 'Это был художественный эффект.', -4] },
        { q: 'Скоро косплей-фест. Пойдёшь со мной? Понесёшь технику.',
          yes: ['Ура, фестиваль!', 'Штатив тяжёлый. Зато компания великолепная - я.', 9], no: ['Носильщика поищи другого.', 'Ты многое теряешь.', -5] },
        { q: 'Мне нравятся девушки с большой кхм… душой. Они отлично выходят в разных позах в кадре.',
          yes: ['Если образ смотрится довольно хорошо, то почему бы и нет.', 'Вот! Наконец-то профессиональный подход.', 5], no: ['А как же остальные качества? Неужели это не важно?', 'А зачем…?', -4] },
        { q: 'С какой стороны я красивее: слева или справа?',
          yes: ['С обеих.', 'Правильный ответ.', 5], no: ['Со спины.', 'Очень грубо.', -6] },
        { q: 'Участвую в фотоконкурсе. Проголосуй и собери голоса всего цеха.',
          yes: ['Соберу!', 'Начинай прямо сейчас.', 8], no: ['Сам агитируй.', 'Гении не агитируют.', -4] },
        { q: 'Для тебя фотосессия всего 50 монет. Для остальных… тоже 50.',
          yes: ['Беру!', 'Отличный выбор фотографа.', 6], no: ['Ничего себе скидка!', 'Искусство не уценивают.', -3], cost: 50 },
        { q: 'Поставь на аватарку моё фото. Людям нужна красота.',
          yes: ['Ну… ладно.', 'Мир стал чуточку лучше.', 5], no: ['Там будет Лань Ванцзи!', 'Он даже не настоящий.', -4] }
      ];

      let zhenyaQueue = [], zhenyaLastTalk = null, zhenyaOffered = false, coffeeTreat = null;

      // Случайный порядок без повторов, пока не пройдены все диалоги
      function nextZhenyaTalk() {
        if (!zhenyaQueue.length) {
          zhenyaQueue = [...ZHENYA_TALKS];
          for (let i = zhenyaQueue.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [zhenyaQueue[i], zhenyaQueue[j]] = [zhenyaQueue[j], zhenyaQueue[i]];
          }
          const last = zhenyaQueue.length - 1;
          if (zhenyaQueue[last] === zhenyaLastTalk) [zhenyaQueue[0], zhenyaQueue[last]] = [zhenyaQueue[last], zhenyaQueue[0]];
        }
        zhenyaLastTalk = zhenyaQueue.pop();
        return zhenyaLastTalk;
      }

      function zhenyaLines() {
        const lines = [
          [{ speaker: 'Женя', text: 'Отстань. Мне некогда.' }],
          [{ speaker: 'Женя', text: 'Привет. Бухгалтерия в 204-м.' }]
        ][dispLevel('zhenya')];
        if (lines) return lines;
        if (zhenyaOffered) return [{ speaker: 'Женя', text: 'Я сейчас занят, потом поболтаем.' }];
        zhenyaOffered = true;
        const talk = nextZhenyaTalk();
        const first = { speaker: 'Женя', text: talk.q };
        if (talk.plain) return [first, ...talk.plain];
        const price = talk.cost ? ' (−' + talk.cost + ' монет)' : '';
        first.choices = [
          { label: '✅ ' + talk.yes[0] + price, pick: () => answerZhenya(talk, true) },
          { label: '❌ ' + talk.no[0], pick: () => answerZhenya(talk, false) }
        ];
        return [first];
      }

      function answerZhenya(talk, agreed) {
        const [answer, reply] = agreed ? talk.yes : talk.no;
        if (agreed && talk.cost && gameState.coins < talk.cost) {
          startDialogue([
            { speaker: 'Иванна', mood: 'scared', text: 'Ой, у меня столько монет нет…' },
            { speaker: 'Женя', text: 'Тогда накопи. Искусство подождёт.' }
          ]);
          return;
        }
        if (agreed && talk.cost) takeCoins(talk.cost);
        changeDisp('zhenya', agreed ? ZHENYA_STEP : -ZHENYA_STEP);
        let onEnd = null;
        if (agreed && talk.coffee) onEnd = () => goForCoffee(talk.coffee);
        if (!agreed && talk.leave) onEnd = () => { zhenyaHere = false; courier.mode = 'gone'; };
        startDialogue([
          { speaker: 'Иванна', mood: agreed ? 'laugh' : 'angry', text: answer },
          { speaker: 'Женя', mood: agreed ? 'laugh' : 'upset', ivanna: agreed ? 'laugh' : 'normal', text: reply }
        ], onEnd);
      }

      // payer: 'zhenya' - платит Женя, 'player' - Иванна покупает напиток Жене
      function goForCoffee(payer) {
        switchScene('yard', VENDING_MACHINE_X);
        setTimeout(() => {
          vendingQueue.length = 0;
          openVendingModal('Заводоуправление');
          coffeeTreat = payer;
          ui.vendingStatusMsg.textContent = payer === 'zhenya'
            ? 'Женя угощает! Выберите любой напиток, монеты вносить не нужно.'
            : 'Вы угощаете Женю: внесите монеты и выберите ему напиток.';
        }, 650);
      }

      const BOSS_HELLO = [
        'Явилась. И чтоб без фокусов, я за тобой слежу.',
        'Доброе утро. Давай сразу к делу.',
        'Доброе утро, Иванна! Мы сегодня без тебя как без рук.',
        'Иванна, доброе утро! Рад тебя видеть. Справишься хорошо — премия будет побольше.',
        'Иванна, моя лучшая сотрудница! За такую работу премии не жалко.'
      ];

      // --- ОХРАНА ТРУДА ---
      const SAFETY_PEOPLE = [
        { name: 'Инспектор ОТ Марина Сергеевна', woman: true },
        { name: 'Инспектор ОТ Олег Петрович', woman: false }
      ];
      const SAFETY_SCENES = ['room_food', 'yard', 'workshop', 'office', 'office_2f', 'sbo_hall', 'sbo_women', 'sbo_men', 'checkpoint', 'checkpoint_street', 'room_master', 'room_econ'];
      let inspector = null, inspectorTimer = 30, inspectorGrace = 0, escort = null;

      function sceneWidth(scene) {
        const current = gameState.scene;
        gameState.scene = scene;
        const w = getCurrentWorldWidth();
        gameState.scene = current;
        return w;
      }

      function sendInspector(scene) {
        const pool = SAFETY_PEOPLE.filter(p => !(scene === 'sbo_women' && !p.woman) && !(scene === 'sbo_men' && p.woman));
        const who = pool[Math.floor(Math.random() * pool.length)];
        const width = sceneWidth(scene);
        // в текущей локации появляется неподалёку от игрока
        const center = scene === gameState.scene ? gameState.playerX : width / 2;
        const side = center > width / 2 ? -1 : 1;
        const x = Math.max(60, Math.min(width - 60, center + side * 520));
        inspector = { ...who, scene, x, dir: -side, walked: 0, alpha: 0, walkPhase: 0 };
      }

      function violation() {
        if (spraying) return 'поливала из огнетушителя';
        if (gameState.scene === 'workshop' && gameState.playerOutfit !== 'work') return 'ходила по цеху без робы и каски';
        if (gameState.playerOutfit === 'towel' && !gameState.scene.startsWith('sbo_')) return 'разгуливала по заводу в полотенце';
        return null;
      }

      function updateSafety(dt) {
        const busy = activeDialogue || gameState.modalOpen || isTransitioning;
        if (escort) {
          if (!busy && gameState.scene !== 'room_chief') switchScene('room_chief', 440);
          else if (!busy) finishEscort();
          return;
        }
        if (busy) return;
        inspectorGrace -= dt;
        if (!inspector) {
          inspectorTimer -= dt;
          if (inspectorTimer <= 0) {
            sendInspector(Math.random() < 0.5 ? gameState.scene === 'room_chief' ? 'workshop' : gameState.scene : SAFETY_SCENES[Math.floor(Math.random() * SAFETY_SCENES.length)]);
            inspectorTimer = 25 + Math.random() * 25;
          }
          return;
        }
        const n = inspector;
        const width = sceneWidth(n.scene);
        if (!(tree.helper && tree.helper.who === n)) {
          n.x = Math.max(60, Math.min(width - 60, n.x + n.dir * 70 * dt));
          n.walkPhase += dt * 6; n.walked += 70 * dt;
        }
        const leaving = n.walked > 900 || n.x <= 60 || n.x >= width - 60;
        n.alpha = leaving ? n.alpha - dt * 1.2 : Math.min(1, n.alpha + dt * 1.5);
        if (n.alpha <= 0 && leaving) { inspector = null; return; }
        if (n.scene === gameState.scene && n.alpha > 0.5 && inspectorGrace <= 0 && Math.abs(n.x - gameState.playerX) < 330) {
          const what = violation();
          if (what) catchPlayer(n, what);
        }
      }

      function catchPlayer(n, what) {
        pendingWarn.clear(); returnCarriedExt();
        confiscateExtinguisher();
        stopSpray();
        gameState.isSitting = false; gameState.isPlayerShowering = false;
        n.dir = gameState.playerX >= n.x ? 1 : -1; n.walkPhase = 0;
        startDialogue([
          { speaker: n.name, text: 'Стоп! Иванна, я всё вижу: ты ' + what + '. Это нарушение охраны труда.' },
          { speaker: 'Иванна', mood: 'scared', text: 'Ой… Я больше не буду.' },
          { speaker: n.name, text: 'Это расскажешь своему начальнику. Пройдёмте.' }
        ], () => { escort = { ...n, what }; });
      }

      function finishEscort() {
        const what = escort.what, person = escort.name;
        escort = null; inspector = null; pendingWarn.clear(); inspectorGrace = 30; inspectorTimer = 45;
        gameState.facing = 1;
        startDialogue([
          { speaker: person, text: 'Евгений Викторович, принимайте нарушителя: Иванна ' + what + '.' },
          bossSay('Иванна, присаживайся. Охрана труда — это не формальность, из-за таких шуток люди получают травмы.'),
          bossSay(shiftEarned > 0 ? 'Всё, что ты заработала за эту смену (' + shiftEarned + ' монет), удерживаю.' : 'За эту смену ты ещё ничего не заработала, поэтому штраф 40 монет из зарплаты.')
        ], () => {
          takeCoins(shiftEarned > 0 ? shiftEarned : 40);
          shiftEarned = 0;
          changeDisp('boss', -10);
        });
      }

      function drawInspectorFigure(x, groundY, n, facing, alpha, walkPhase) {
        ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        drawCharacter(x, groundY, {
          facing, walkPhase, jacketColor: '#ea580c', accentColor: '#fde047', pantsColor: '#1e293b',
          helmetColor: '#2563eb', longHair: n.woman ? '#3b2416' : null, mustache: !n.woman, folderColor: '#f8fafc', glasses: n.woman
        });
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 9px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('ОТ', x, groundY - 38);
        ctx.restore();
      }

      function drawSafety(groundY) {
        if (escort || (gameState.scene === 'room_chief' && activeDialogue && inspectorGrace > 29)) {
          const who = escort || activeDialogue[0];
          if (String(who.name || who.speaker).startsWith('Охранник')) drawGuard(390, groundY, 1);
          else drawInspectorFigure(390, groundY, { woman: String(who.name || who.speaker).includes('Марина') }, 1, 1, 0);
          return;
        }
        if (!inspector || inspector.scene !== gameState.scene) return;
        bendHelper(inspector, inspector.x, groundY, inspector.dir, () => drawInspectorFigure(inspector.x, groundY, inspector, inspector.dir, inspector.alpha, activeDialogue ? 0 : inspector.walkPhase));
        ctx.save(); ctx.globalAlpha = Math.max(0, inspector.alpha);
        drawNameTag(inspector.x, groundY - 112, 'Охрана труда', false);
        ctx.restore();
      }

      // --- МЕНЮ ---
      function renderMenu() {
        const rows = Object.keys(DISP_BASE).map(who => `
          <div style="margin-bottom:10px">
            <div style="display:flex;justify-content:space-between"><span>${DISP_NAMES[who]}</span><span>${disposition[who]}% · ${DISP_LEVELS[dispLevel(who)]}</span></div>
            <div style="height:10px;background:#334155;border-radius:5px;overflow:hidden;margin-top:4px"><div style="height:100%;width:${disposition[who]}%;background:hsl(${disposition[who] * 1.2},70%,45%)"></div></div>
          </div>`).join('');
        const btn = (text, act, who = '', d = 0) => `<button data-act="${act}" data-who="${who}" data-d="${d}" style="background:#334155;border-radius:9px;padding:7px 10px;font-weight:700">${text}</button>`;
        const teleportTo = gameState.scene.startsWith('checkpoint') ? 'Территория завода' : 'Перед проходной';
        document.getElementById('menu-body').innerHTML =
          '<div style="margin-bottom:14px;display:flex;align-items:center;gap:10px">' +
          btn('⇄ Телепорт', 'teleport') + '<span style="color:#cbd5e1">' + teleportTo + '</span></div>' +
          '<div style="color:#fbbf24;margin-bottom:8px">Расположение</div>' + rows +
          '<div style="color:#38bdf8;margin:12px 0 8px">Тест (потом уберём)</div><div style="display:flex;flex-wrap:wrap;gap:6px">' +
          btn('Начальник −10', 'disp', 'boss', -10) + btn('Начальник +10', 'disp', 'boss', 10) +
          btn('Женя −10', 'disp', 'zhenya', -10) + btn('Женя +10', 'disp', 'zhenya', 10) +
          btn('Вызвать охрану труда', 'safety') + btn('Перезарядить огнетушители', 'ext') + btn('Новая смена', 'shift') + btn('Погода: ' + WEATHER[gameState.weather].name + ' ⇄', 'weather') + '</div>';
      }

      function openMenu() {
        if (activeDialogue || gameState.modalOpen || isTransitioning || gameState.isPlayerChanging) return;
        stopSpray();
        gameState.modalOpen = true;
        renderMenu();
        document.getElementById('menu-modal').style.display = 'flex';
      }

      function closeMenu() {
        document.getElementById('menu-modal').style.display = 'none';
        gameState.modalOpen = false;
      }

      function menuAction(act, who, d) {
        if (act === 'close') closeMenu();
        else if (act === 'teleport') {
          closeMenu();
          if (activeDialogue || kick || watching || gameState.isPlayerChanging || gameState.isPlayerShowering || b3Active) return;
          standUp(); gameState.isMovingLeft = gameState.isMovingRight = false;
          if (gameState.scene.startsWith('checkpoint')) switchScene('yard', 1850);
          else switchScene('checkpoint_street', 230);
        }
        else if (act === 'disp') { disposition[who] = Math.max(0, Math.min(100, disposition[who] + d)); renderMenu(); }
        else if (act === 'safety') { closeMenu(); inspectorGrace = 0; sendInspector(gameState.scene); }
        else if (act === 'ext') { resetExtinguishers(); updateExtUI(); closeMenu(); showToast('Огнетушители на местах и заряжены'); }
        else if (act === 'shift') { closeMenu(); newShift(); }
        else if (act === 'weather') {
          const kinds = Object.keys(WEATHER);
          setWeather(kinds[(kinds.indexOf(gameState.weather) + 1) % kinds.length]); renderMenu();
        }
      }

      function canSprayNow() {
        if (!heldExt || heldExt.pin || heldExt.charge <= 0 || activeDialogue || gameState.modalOpen || isTransitioning || gameState.isPlayerShowering) return false;
        const near = getNearbyInteractable();
        // двери, лестницы и турникет открываются как обычно
        if (!near) return true;
        if (/^(to_|exit_room|cp_turnstile)/.test(near.id)) return false;
        // у кабинета поливаем, только если впереди есть человек
        return !near.id.startsWith('door_') || foamTargets().some(t => { const d = (t.x - gameState.playerX) * gameState.facing; return t.a > 0.2 && d > 10 && d < 200; });
      }

      // --- НОВАЯ СМЕНА ---
      function newShift() {
        // обиды остывают: на 2 пункта к базовому значению
        if (disposition.boss < DISP_BASE.boss) disposition.boss = Math.min(DISP_BASE.boss, disposition.boss + 2);
        resetShiftFlags();
        standUp(); stopBoil(); resetTea(); Object.assign(kettle, { state: 'idle', time: 0, hot: 0 }); Object.assign(mug, { where: 'desk', fill: null, sips: 0, cool: 0, sip: 0, steam: 0 });
        inspector = null; escort = null; inspectorTimer = 30; inspectorGrace = 0; zombies = []; broken.clear(); propHp.clear(); if (courier.stopSound) courier.stopSound(); Object.assign(courier, { mode: 'gone', visits: 0, yaoi: 0, stopSound: null }); zhenyaHere = false; Object.assign(tree, { fallAt: 0, dir: 0, landed: false, pinned: false, cry: '', hit: false, waited: 0, helper: null, walker: null, restored: false }); hammerFrom = null; weapon = null; boostTime = 0; closeShop();
        ui.winModal.classList.add('hidden');
        const previousScene = gameState.scene;
        gameState.scene = 'room_econ'; gameState.questStage = 0; gameState.playerX = 600; turnstileOpenUntil = 0; resetBus(); resetExtinguishers(); updateExtUI();
        gameState.playerOutfit = 'work'; gameState.isPlayerShowering = false; gameState.isSitting = false;
        gameState.hasBossSignature = false; gameState.hasPrintedSheets = false;
        gameState.questTargets = []; gameState.vendingInserted = 0; zhenyaOffered = false; coffeeTreat = null;
        gameState.heldDrinks = []; gameState.deskDrinks = []; sapOrders = []; gameState.seasoning = null; gameState.seasoningFrom = -1;
        playerWet = 0; setWeather(randomWeather(), true);
        initSboNPCs(); generateVendingQueue(); generateSmokingAreaEvent(); generateWorkshopChatEvent();
        updateCoinsUI(); updateDrinkButtonUI(); updateQuestUI();
        if (previousScene !== gameState.scene) showLocationBadge(); else hideLocationBadge();
        showToast('Новая смена');
      }

      // --- ИНТЕРАКТИВНЫЕ ОБЪЕКТЫ ---
      function getInteractables() {
        return [...getSceneInteractables(), ...extInteractables()];
      }

      function getSceneInteractables() {
        if (gameState.scene === 'checkpoint_street') {
          return [{ id: 'to_checkpoint', x: CP_STREET_DOOR_X, range: 80 }, { id: 'bench_stop', x: 170, range: 70, isBench: true }];
        }
        if (gameState.scene === 'checkpoint') {
          return [
            { id: 'to_checkpoint_street', x: 110, range: 70 },
            { id: 'cp_booth', x: 350, range: 90 },
            { id: 'cp_guard_left', x: 580, range: 50 },
            { id: 'cp_turnstile', x: CP_TURNSTILE_X, range: 55 },
            { id: 'cp_guard_right', x: 830, range: 50 },
            { id: 'to_yard_from_cp', x: 1090, range: 75 }
          ];
        }
        if (gameState.scene === 'workshop') {
          return [
            ...(tea.out ? [{ id: 'boss', x: tea.walkX, range: 88 }] : []),
            ...ANNEX_DOORS.map(d => ({ id: d.id, x: d.x, range: 60 })),
            { id: 'sling_stand', x: 765, range: 80 },
            { id: 'to_food', x: FOOD_DOOR_X, range: 60 },
            { id: 'bench_1', x: 1920, range: 60 }, { id: 'bench_2', x: 2070, range: 60 },
            { id: 'to_yard', x: WORKSHOP_WIDTH - 80, range: 85 }
          ];
        }
        const exit = { id: 'exit_room', x: ROOM_EXIT_X, range: 70 };
        if (gameState.scene === 'room_food') {
          return [exit, { id: 'food_kettle', x: 874, range: 45 },
            ...FOOD_TABLES.map((t, i) => ({ id: 'table_' + i, x: t, range: 38 })),
            ...FOOD_BENCHES.map(b => ({ id: b.id, x: b.x, range: 38, isBench: true }))];
        }
        if (gameState.scene === 'room_master') {
          return [exit, { id: 'pc', x: 290, range: 62 }, { id: 'printer', x: 420, range: 60 }, { id: 'master', x: 690, range: 90 }, { id: 'kettle', x: KETTLE_X, range: 55 }];
        }
        if (gameState.scene === 'room_econ') {
          return [exit, { id: 'economist', x: 360, range: 90 }, { id: 'storekeeper', x: 650, range: 90 }];
        }
        if (gameState.scene === 'room_chief') {
          return [exit, { id: 'boss_mug', x: 570, range: 45 }, { id: 'boss_kettle', x: KETTLE_X, range: 60 },
            ...(tea.out || chief.state !== 'sit' ? [] : [{ id: 'boss', x: 670, range: 75 }])];
        }
        if (gameState.scene === 'yard') {
          return [
            { id: 'bench_smoking', x: 116, range: 52, isBench: true },
            { id: 'to_workshop', x: 125 + YARD_OFFSET_X, range: 95 },
            { id: 'vending_machine', x: VENDING_MACHINE_X, range: 72 },
            { id: 'to_office', x: WORLD_WIDTH - 130 + YARD_OFFSET_X, range: 90 },
            { id: 'to_sbo', x: SBO_DOOR_X, range: 90 }
          ];
        }
        if (gameState.scene === 'office') {
          return [
            { id: 'to_yard_from_office', x: OFFICE_WIDTH / 2, range: 85 },
            { id: 'to_office_2f', x: OFFICE_WIDTH - 120, range: 90 },
            ...(zhenyaHere && !tree.pinned ? [{ id: 'zhenya', x: zhenyaX, range: 60 }] : []),
            ...OFFICE_1F_DOORS.map(d => ({ id: d.id, x: d.x, range: 68 }))
          ];
        }
        if (gameState.scene === 'office_2f') {
          return [
            { id: 'to_office_1f', x: OFFICE_WIDTH / 2, range: 90 },
            ...OFFICE_2F_DOORS.map(d => ({ id: d.id, x: d.x, range: 68 }))
          ];
        }
        if (gameState.scene === 'sbo_hall') {
          return [
            { id: 'to_sbo_toilet', x: 240, range: 76 },
            { id: 'vending_machine_sbo', x: SBO_HALL_VENDING_X, range: 72 },
            { id: 'to_yard_from_sbo', x: SBO_HALL_WIDTH / 2, range: 86 },
            { id: 'to_sbo_men', x: 760, range: 76 },
            { id: 'to_sbo_women', x: SBO_HALL_WIDTH - 110, range: 90 }
          ];
        }
        if (gameState.scene === 'sbo_toilet') {
          return [
            { id: 'to_sbo_hall_from_toilet', x: 140, range: 82 },
            { id: 'bench_toilet', x: 254, range: 50, isBench: true }
          ];
        }
        if (gameState.scene === 'sbo_men') {
          return [
            { id: 'to_sbo_hall_from_men', x: 120, range: 82 },
            ...SBO_MEN_LOCKERS.map((l, idx) => ({ id: 'locker_men_' + l.num, x: getLockerX(idx), range: 44, locker: l })),
            { id: 'to_sbo_men_shower', x: SBO_LOCKER_WIDTH - 120, range: 82 }
          ];
        }
        if (gameState.scene === 'sbo_women') {
          return [
            { id: 'to_sbo_hall_from_women', x: 120, range: 82 },
            ...SBO_WOMEN_LOCKERS.map((l, idx) => ({ id: 'locker_women_' + l.num, x: getLockerX(idx), range: 44, locker: l })),
            { id: 'to_sbo_women_shower', x: SBO_LOCKER_WIDTH - 120, range: 82 }
          ];
        }
        if (gameState.scene === 'sbo_men_shower') {
          return [
            { id: 'to_sbo_men_from_shower', x: 120, range: 82 },
            { id: 'bench_men_shower', x: SBO_SHOWER_WIDTH - 160, range: 64, isBench: true }
          ];
        }
        if (gameState.scene === 'sbo_women_shower') {
          const items = [
            { id: 'to_sbo_women_from_shower', x: 120, range: 82 },
            { id: 'bench_women_shower', x: SBO_SHOWER_WIDTH - 160, range: 64, isBench: true }
          ];
          // Все 4 душевые лейки интерактивны
          for (let i = 0; i < 4; i++) {
            items.push({ id: 'shower_head_' + i, x: getShowerHeadX(i), range: 46, showerIdx: i });
          }
          return items;
        }
        return [];
      }

      function getNearbyInteractable() {
        if (watching) return null;
        const list = getInteractables();
        let best = null, bestDist = Infinity;
        for (const item of list) {
          const d = Math.abs(gameState.playerX - item.x);
          if (d <= item.range && d < bestDist) { best = item; bestDist = d; }
        }
        return best;
      }

      function triggerAction() {
        if (activeDialogue) { advanceDialogue(); return; }
        if (kick || watching) return;
        if (!ui.vendingModal.classList.contains('hidden')) {
          if (vendingPhase === 'ready') pickupVendingDrink();
          return;
        }
        if (gameState.modalOpen || isTransitioning || gameState.isPlayerShowering || gameState.isPlayerChanging) return;
        if (seat) { openPcMenuModal(); return; }
        if (gameState.isSitting) {
          gameState.isSitting = false;
          return;
        }
        if (canSprayNow()) { sprayHeldDown = true; startSpray(); return; }
        const near = getNearbyInteractable();
        if (canAttack()) { attack(); return; }
        if (near && near.id === 'storekeeper') { openShop(); return; }
        if (!near) return;
        if (near.id.startsWith('bench_') && !near.isBench) { toggleHammer(near.id); return; }

        // Взаимодействие со скамейкой
        if (near.isBench && broken.has(gameState.scene + ':' + Math.round(near.x))) { showToast('Скамейка сломана'); return; }
        if (near.isBench) {
          gameState.isSitting = true;
          gameState.playerX = near.x;
          gameState.walkPhase = 0;
          const seat = FOOD_BENCHES.find(b => b.id === near.id);
          if (seat) gameState.facing = seat.face;
          return;
        }

        // Шкафчик №21 — интерактивное окно
        if (near.locker) {
          if (near.locker.isPlayerLocker) {
            openLockerModal();
          } else {
            startDialogue([{ speaker: 'Шкафчик № ' + near.locker.num, text: 'Именная табличка: «' + near.locker.label + '».' }]);
          }
          return;
        }

        // Купание под любой незанятой лейкой в женской душевой
        if (typeof near.showerIdx === 'number' && gameState.scene === 'sbo_women_shower') {
          const occupied = sboWomenNPCs.some(n => n.room === 'shower' && n.showerIdx === near.showerIdx && (n.state === 'showering' || n.state === 'to_shower_head'));
          if (occupied) {
            startDialogue([{ speaker: 'Душевая', text: 'Эта лейка сейчас занята! Попробуйте другую свободную.' }]);
            return;
          }
          if (gameState.playerOutfit !== 'towel') {
            startDialogue([{ speaker: 'Иванна', text: 'Сначала разденьтесь в своём шкафчике №21, чтобы взять полотенце, шампунь и мочалку!' }]);
            return;
          }
          gameState.isPlayerShowering = true;
          gameState.playerShowerIdx = near.showerIdx;
          gameState.playerShowerProgress = 0;
          gameState.playerX = getShowerHeadX(near.showerIdx);
          gameState.facing = -1;
          gameState.walkPhase = 0;
          return;
        }

        if (near.id.startsWith('ext_')) {
          takeExtinguisher(near.id);
        } else if (heldExt && near.id.startsWith('vending_machine')) {
          startDialogue([{ speaker: 'Иванна', text: 'Руки заняты огнетушителем. Сначала поставлю его.' }]);
        } else if (near.id === 'to_checkpoint') {
          switchScene('checkpoint', 180);
        } else if (near.id === 'to_checkpoint_street') {
          switchScene('checkpoint_street', CP_STREET_DOOR_X);
        } else if (near.id === 'to_yard_from_cp') {
          switchScene('yard', 1850);
        } else if (near.id === 'cp_turnstile') {
          turnstileOpenUntil = Date.now() + 5000;
          playCoinSound();
        } else if (near.id === 'cp_guard_left') {
          startDialogue([
            { speaker: 'Охранник Сергей', text: 'Доброе утро! Пропуск приложите к турникету.' },
            { speaker: 'Иванна', text: 'Доброе утро! Сейчас приложу.' }
          ]);
        } else if (near.id === 'cp_guard_right') {
          startDialogue([{ speaker: 'Охранник Андрей', text: 'Проходите, не задерживайтесь. Каску на территории не снимать!' }]);
        } else if (near.id === 'cp_booth') {
          startDialogue([{ speaker: 'Дежурный охраны', text: 'Если забыли пропуск — подойдите к окошку, оформим временный.' }]);
        } else if (near.id === 'boss') {
          // Проверка одежды Иванны перед работой
          if (gameState.playerOutfit === 'civilian') {
            if (!shiftFlags.robe) { shiftFlags.robe = true; changeDisp('boss', -3); }
            startDialogue([{ speaker: 'Евгений Викторович', mood: 'angry', ivanna: 'scared', text: 'Иванна, ты чего в гражданском? По технике безопасности так на работу нельзя! Иди в СБО и переодевайся в робу и каску, потом подходи.' }]);
            return;
          }
          if (gameState.playerOutfit === 'towel') {
            if (!shiftFlags.robe) { shiftFlags.robe = true; changeDisp('boss', -3); }
            startDialogue([{ speaker: 'Евгений Викторович', mood: 'angry', ivanna: 'scared', text: 'Ого! Иванна, ты чего в одном полотенце по цеху ходишь?! Быстро иди обратно в СБО, вытирайся и одевайся в робу!' }]);
            return;
          }

          if (gameState.heldDrinks.some((d, i, a) => i === a.length - 1 && d.spice)) { giveSpiced('boss'); return; }

          if (gameState.heldDrinks.length > 0 && gameState.questStage !== 0 && !(gameState.questStage === 2 && !gameState.hasBossSignature)) {
            const treat = gameState.heldDrinks.pop(); updateDrinkButtonUI();
            giveOnce('coffee', 'boss', 4);
            startDialogue([
              { speaker: 'Иванна', mood: 'laugh', text: 'Евгений Викторович, угощайтесь! Это «' + treat.name + '».' },
              { speaker: 'Евгений Викторович', mood: 'laugh', ivanna: 'laugh', text: 'Ого, вот это сюрприз! Спасибо большое, Иванна!' }
            ]);
            return;
          }
          giveOnce('talk', 'boss', 1);
          if (gameState.questStage === 0) {
            generateQuestTargets();
            const listText = gameState.questTargets.map((t, i) => (i + 1) + ') ' + t.kind + ': «' + t.title + '»').join(' • ');
            startDialogue([
              { speaker: 'Евгений Викторович', text: BOSS_HELLO[dispLevel('boss')] },
              { speaker: 'Евгений Викторович', text: 'Создай в IW31 и распечатай в IW3D следующие 3 позиции: ' + listText + '.' }
            ], () => {
              gameState.questStage = 1; syncQuestProgressFromOrders();
              const toggle = document.getElementById('quest-toggle');
              if (toggle.getAttribute('aria-expanded') !== 'true') toggle.click();
            });
          } else if (gameState.questStage === 2 && !gameState.hasBossSignature) {
            if (!gameState.hasPrintedSheets) startDialogue([{ speaker: 'Евгений Викторович', text: 'Ты сначала листы с принтера забери, а потом подходи.' }]);
            else {
              const premium = bossPremium(30);
              awardCoins(premium);
              startDialogue([
                { speaker: 'Евгений Викторович', text: 'Ого, всё уже распечатано! Держи мою подпись. Премия: ' + premium + ' монет.' },
                { speaker: 'Евгений Викторович', text: 'Теперь неси их в заводоуправление, в бухгалтерию (кабинет 204).' }
              ], () => { gameState.hasBossSignature = true; gameState.questStage = 3; updateQuestUI(); });
            }
          } else startDialogue([{ speaker: 'Евгений Викторович', text: 'Как успехи с заказами в SAP?' }]);
        } else if (near.id === 'pc') {
          sitAtPc();
        } else if (near.id === 'boss_mug') {
          bossCup();
        } else if (near.id === 'boss_kettle') {
          useBossKettle();
        } else if (near.id === 'food_kettle') {
          useWithMug(fKettle, () => { Object.assign(fKettle, { state: 'heating', time: 0 }); kettleClick(); });
        } else if (near.id === 'kettle') {
          useKettle();
        } else if (near.id === 'printer') {
          const allPrinted = gameState.questTargets.length > 0 && gameState.questTargets.every(t => t.printed);
          if (allPrinted && !gameState.hasPrintedSheets) {
            if (gameState.heldDrinks.length > 0) { startDialogue([{ speaker: 'Иванна', text: 'Сначала освободите руки!' }]); return; }
            gameState.hasPrintedSheets = true; updateQuestUI();
            startDialogue([{ speaker: 'Иванна', text: 'Забрала все 3 распечатанных листа с принтера LP01.' }]);
          } else {
            startDialogue([{ speaker: 'Иванна', text: 'Принтер LP01. Распечатано заказов: ' + sapOrders.filter(o => o.printed).length + '.' }]);
          }
        } else if (near.id === 'vending_machine') {
          if (vendingQueue.length > 0) {
            startDialogue([{ speaker: 'Очередь', text: 'Подождите, пожалуйста! В очереди к кофеаппарату ещё ' + vendingQueue.length + ' чел. Вне очереди нельзя.' }]);
            return;
          }
          openVendingModal('Заводоуправление');
        } else if (near.id === 'vending_machine_sbo') {
          openVendingModal('СБО (баня)');
        } else if (near.id.startsWith('to_room_')) {
          switchScene(ANNEX_DOORS.find(d => d.id === near.id).scene, ROOM_EXIT_X + 50);
        } else if (near.id === 'exit_room') {
          switchScene('workshop', gameState.scene === 'room_food' ? FOOD_DOOR_X : ANNEX_DOORS.find(d => d.scene === gameState.scene).x);
        } else if (near.id === 'to_food') {
          switchScene('room_food', ROOM_EXIT_X + 50);
        } else if (near.id.startsWith('table_')) {
          useTable(Number(near.id.slice(6)));
        } else if (near.id === 'sling_stand') {
          startDialogue(SLING_RULES.map((rule, i) => ({ speaker: 'Правила строповки (' + (i + 1) + '/' + SLING_RULES.length + ')', text: rule })));
        } else if (near.id === 'master') {
          startDialogue([{ speaker: 'Мастер участка', text: 'Иванна, твой стол свободен. Заказы оформляй, начальник цеха ждёт.' }]);
        } else if (near.id === 'economist') {
          startDialogue([{ speaker: 'Экономист', text: 'Свожу отчёт по производительности цеха. Цифры пока сходятся!' }]);
        } else if (near.id === 'storekeeper') {
          startDialogue([{ speaker: 'Кладовщик', text: 'Принимаю материалы на склад. Накладные не забывай приносить.' }]);
        } else if (near.id === 'to_yard') {
          switchScene('yard', 165 + YARD_OFFSET_X);
        } else if (near.id === 'to_workshop') {
          switchScene('workshop', WORKSHOP_WIDTH - 140);
        } else if (near.id === 'to_office') {
          switchScene('office', OFFICE_WIDTH / 2);
        } else if (near.id === 'to_yard_from_office') {
          switchScene('yard', WORLD_WIDTH - 175 + YARD_OFFSET_X);
        } else if (near.id === 'to_office_2f') {
          switchScene('office_2f', OFFICE_WIDTH / 2);
        } else if (near.id === 'to_office_1f') {
          switchScene('office', OFFICE_WIDTH - 120);
        } else if (near.id === 'to_sbo') {
          switchScene('sbo_hall', SBO_HALL_WIDTH / 2);
        } else if (near.id === 'to_yard_from_sbo') {
          switchScene('yard', SBO_DOOR_X);
        } else if (near.id === 'to_sbo_toilet') {
          switchScene('sbo_toilet', 160);
        } else if (near.id === 'to_sbo_hall_from_toilet') {
          switchScene('sbo_hall', 240);
        } else if (near.id === 'to_sbo_men') {
          switchScene('sbo_men', 140);
        } else if (near.id === 'to_sbo_hall_from_men') {
          switchScene('sbo_hall', 760);
        } else if (near.id === 'to_sbo_women') {
          switchScene('sbo_women', 140);
        } else if (near.id === 'to_sbo_hall_from_women') {
          switchScene('sbo_hall', SBO_HALL_WIDTH - 110);
        } else if (near.id === 'to_sbo_men_shower') {
          switchScene('sbo_men_shower', 140);
        } else if (near.id === 'to_sbo_men_from_shower') {
          switchScene('sbo_men', SBO_LOCKER_WIDTH - 140);
        } else if (near.id === 'to_sbo_women_shower') {
          switchScene('sbo_women_shower', 140);
        } else if (near.id === 'to_sbo_women_from_shower') {
          switchScene('sbo_women', SBO_LOCKER_WIDTH - 140);
        } else if (near.id === 'zhenya') {
          gameState.facing = zhenyaX >= gameState.playerX ? 1 : -1;
          zhenyaPhraseUntil = 0;
          if (courier.story) { // один раз после пинка
            courier.story = false;
            startDialogue([{ speaker: 'Женя', text: 'Знаешь, Иванна, тут со мной такое случилось… Тебе лучше не знать.' }]);
            return;
          }
          if (gameState.heldDrinks.some((d, i, a) => i === a.length - 1 && d.spice)) { giveSpiced('zhenya'); return; }
          if (gameState.heldDrinks.length > 0) {
            const treat = gameState.heldDrinks.pop(); updateDrinkButtonUI();
            giveOnce('coffee', 'zhenya', ZHENYA_STEP);
            const cold = dispLevel('zhenya') < 2;
            startDialogue([
              { speaker: 'Иванна', mood: 'laugh', text: 'Женя, угощайся! Это «' + treat.name + '».' },
              { speaker: 'Женя', mood: cold ? 'normal' : 'laugh', ivanna: cold ? 'normal' : 'laugh', text: cold ? 'Ладно, давай сюда.' : 'Вот это да! Спасибо, Иванна, выручила!' }
            ]);
            return;
          }
          startDialogue(zhenyaLines());
        } else if (near.id === 'door_204') {
          if (!gameState.hasBossSignature) {
            startDialogue([{ speaker: 'Елена Петровна Ковалёва (бухгалтер)', text: 'Без подписи Евгения Викторовича я принять не могу!' }]);
          } else {
            awardCoins(60);
            startDialogue([{ speaker: 'Елена Петровна Ковалёва (бухгалтер)', text: 'Все заказы на месте и подпись есть. Принято! (+60 монет).' }], () => { gameState.questStage = 4; updateQuestUI(); changeDisp('boss', 8); });
          }
        } else {
          const allOfficeDoors = [...OFFICE_1F_DOORS, ...OFFICE_2F_DOORS];
          const foundDoor = allOfficeDoors.find(d => d.id === near.id);
          if (foundDoor) startDialogue([{ speaker: foundDoor.speaker, text: foundDoor.msg }]);
        }
      }

      // --- УПРАВЛЕНИЕ ---
      window.addEventListener('keydown', e => {
        if (inventoryDialog.open || phoneDialog.open) return;
        if ((e.code === 'Enter' || e.code === 'Space') && e.target instanceof Element && e.target.closest('#quest-toggle, #btn-menu, #btn-inventory')) return;
        if (activeDialogue && !e.repeat && /^(Digit|Numpad)[12]$/.test(e.code)) {
          const btn = document.getElementById('dialogue-choices').children[Number(e.code.slice(-1)) - 1];
          if (btn) btn.click();
        }
        if ((e.code === 'Digit0' || e.code === 'Numpad0') && !e.repeat) spawnZombies(); // тестовый спавн
        if (e.code === 'Digit9' && !e.repeat) { awardCoins(500); zombieKills += 10; if (shopBox.style.display !== 'none') renderShop(); } // тест
        if (e.code === 'KeyQ' && !e.repeat) cycleWeapon();
        if (e.code === 'Escape' && shopBox.style.display !== 'none') closeShop();
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') gameState.isMovingLeft = true;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') gameState.isMovingRight = true;
        if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
          if (e.repeat) { e.preventDefault(); return; }
          if (!gameState.modalOpen || !ui.vendingModal.classList.contains('hidden')) {
            e.preventDefault(); triggerAction();
          }
        }
      });
      window.addEventListener('keyup', e => {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') gameState.isMovingLeft = false;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') gameState.isMovingRight = false;
      });
      function bindHoldBtn(btn, key) {
        const on = e => { e.preventDefault(); gameState[key] = true; };
        const off = e => { e.preventDefault(); gameState[key] = false; };
        btn.addEventListener('mousedown', on); btn.addEventListener('mouseup', off); btn.addEventListener('mouseleave', off);
        btn.addEventListener('touchstart', on, { passive: false }); btn.addEventListener('touchend', off, { passive: false });
        btn.addEventListener('touchcancel', off, { passive: false });
      }
      bindHoldBtn(ui.btnLeft, 'isMovingLeft');
      bindHoldBtn(ui.btnRight, 'isMovingRight');
      ui.btnAction.addEventListener('click', () => { if (skipClick) { skipClick = false; return; } triggerAction(); });
      const questToggle = document.getElementById('quest-toggle');
      questToggle.addEventListener('click', () => {
        const expanded = questToggle.getAttribute('aria-expanded') !== 'true';
        questToggle.setAttribute('aria-expanded', String(expanded));
        ui.questText.classList.toggle('hidden', !expanded);
      });

      const inventoryButton = document.getElementById('btn-inventory');
      const inventoryDialog = document.getElementById('inventory');
      const phoneDialog = document.getElementById('game-phone');
      const phoneSlot = document.getElementById('inventory-phone');
      const usePhoneButton = document.getElementById('inventory-use');
      const phoneBack = document.getElementById('phone-back');
      const phoneTimeFormat = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });
      const phoneDateFormat = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
      const phoneApps = {
        tiktok: { title: 'TikTok', copy: 'В ленте пока нет видео.' },
        privat24: { title: 'Приват24', copy: '' },
        settings: { title: 'Настройки', copy: 'Об устройстве\nRedmi 14 · камера Leica' }
      };
      let phoneClockInterval;
      let currentPhoneApp = null;

      function selectPhone(selected) {
        phoneSlot.setAttribute('aria-expanded', String(selected));
        usePhoneButton.classList.toggle('hidden', !selected);
      }

      function closeInventory() {
        selectPhone(false);
        inventoryDialog.close();
        gameState.modalOpen = false;
        inventoryButton.focus();
      }

      function updatePhoneClock() {
        const now = new Date(), time = phoneTimeFormat.format(now);
        document.getElementById('phone-time').textContent = time;
        document.getElementById('phone-time-small').textContent = time;
        document.getElementById('phone-date').textContent = phoneDateFormat.format(now);
      }

      function showPhoneApp(appId) {
        const app = phoneApps[appId], previous = currentPhoneApp;
        document.getElementById('phone-home').classList.toggle('hidden', Boolean(app));
        document.getElementById('phone-app-page').classList.toggle('hidden', !app);
        phoneBack.classList.toggle('hidden', !app);
        document.getElementById('privat24-page').classList.toggle('hidden', appId !== 'privat24');
        document.getElementById('phone-notifications').classList.toggle('hidden', Boolean(app));
        if (appId === 'privat24') updatePrivat24UI();
        currentPhoneApp = appId;
        if (app) {
          document.getElementById('phone-app-title').textContent = app.title;
          document.getElementById('phone-app-copy').textContent = app.copy;
          phoneBack.focus();
        } else if (previous) phoneDialog.querySelector('[data-phone-app="' + previous + '"]').focus();
      }

      function closePhone() {
        clearInterval(phoneClockInterval);
        phoneDialog.close();
        gameState.modalOpen = false;
        inventoryButton.focus();
      }

      inventoryButton.addEventListener('click', () => {
        if (mmOpen || activeDialogue || gameState.modalOpen || isTransitioning || gameState.isPlayerChanging || gameState.isPlayerShowering || kick || watching || escort || b3Active) return;
        stopSpray(); sprayHeldDown = false;
        gameState.isMovingLeft = gameState.isMovingRight = false;
        gameState.modalOpen = true;
        selectPhone(false);
        inventoryDialog.showModal();
      });
      phoneSlot.addEventListener('click', () => selectPhone(phoneSlot.getAttribute('aria-expanded') !== 'true'));
      document.getElementById('inventory-close').addEventListener('click', closeInventory);
      inventoryDialog.addEventListener('click', e => {
        if (e.target.closest('button')) return;
        if (phoneSlot.getAttribute('aria-expanded') === 'true') selectPhone(false);
        else if (e.target === inventoryDialog) closeInventory();
      });
      inventoryDialog.addEventListener('cancel', e => {
        e.preventDefault();
        if (phoneSlot.getAttribute('aria-expanded') === 'true') { selectPhone(false); phoneSlot.focus(); }
        else closeInventory();
      });
      usePhoneButton.addEventListener('click', () => {
        selectPhone(false);
        inventoryDialog.close();
        showPhoneApp(null);
        updatePhoneClock();
        phoneDialog.showModal();
        phoneClockInterval = setInterval(updatePhoneClock, 1000);
      });
      phoneDialog.querySelectorAll('[data-phone-close]').forEach(btn => btn.addEventListener('click', closePhone));
      phoneDialog.querySelectorAll('[data-phone-app]').forEach(btn => btn.addEventListener('click', () => showPhoneApp(btn.dataset.phoneApp)));
      phoneBack.addEventListener('click', () => showPhoneApp(null));
      phoneDialog.addEventListener('cancel', e => {
        e.preventDefault();
        if (currentPhoneApp) showPhoneApp(null); else closePhone();
      });

      // --- ВСПОМОГАТЕЛЬНАЯ ОТРИСОВКА ---
      function drawNameTag(x, y, text, highlight, hint) {
        ctx.save();
        ctx.font = 'bold 12px Inter, sans-serif';
        const bw = Math.max(ctx.measureText(text).width, hint ? ctx.measureText(hint).width : 0) + 18;
        const bh = hint ? 38 : 24;
        ctx.fillStyle = highlight ? 'rgba(15,23,42,0.92)' : 'rgba(15,23,42,0.72)';
        ctx.strokeStyle = highlight ? '#fbbf24' : '#64748b';
        ctx.lineWidth = highlight ? 2 : 1;
        ctx.beginPath(); ctx.roundRect(x - bw / 2, y - bh, bw, bh, 8); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = highlight ? '#fde68a' : '#f8fafc';
        ctx.fillText(text, x, y - bh + 16);
        if (hint) {
          ctx.font = '600 10px Inter, sans-serif';
          ctx.fillStyle = '#38bdf8';
          ctx.fillText(hint, x, y - bh + 31);
        }
        ctx.restore();
      }

      function drawDoorPlate(x, y, num, label, isHighlight = false) {
        ctx.save();
        ctx.font = 'bold 10px Inter, sans-serif';
        const textW = Math.max(ctx.measureText('КАБ. ' + num).width, ctx.measureText(label).width);
        const w = Math.max(82, textW + 16), h = 30;
        ctx.fillStyle = isHighlight ? '#422006' : '#0f172a';
        ctx.strokeStyle = isHighlight ? '#fbbf24' : '#475569';
        ctx.lineWidth = isHighlight ? 2 : 1.5;
        ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, 5); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = isHighlight ? '#fde047' : '#38bdf8';
        ctx.fillText('КАБ. ' + num, x, y - h + 12);
        ctx.fillStyle = '#f8fafc'; ctx.font = '600 10px Inter, sans-serif';
        ctx.fillText(label, x, y - h + 24);
        ctx.restore();
      }

      function drawStaircase(x, groundY, isUp, isNear, topLabel = null) {
        ctx.save();
        ctx.fillStyle = '#0f172a'; ctx.fillRect(x - 54, groundY - 135, 108, 135);
        ctx.strokeStyle = isNear ? '#fbbf24' : '#38bdf8';
        ctx.lineWidth = isNear ? 4 : 2.5;
        ctx.strokeRect(x - 54, groundY - 135, 108, 135);
        for (let i = 0; i < 6; i++) {
          const sy = groundY - 16 - i * 16, sw = 88 - i * 6;
          ctx.fillStyle = i % 2 === 0 ? '#64748b' : '#475569';
          ctx.fillRect(x - sw / 2, sy, sw, 10);
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(x - sw / 2, sy, sw, 2);
        }
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 42, groundY - 2); ctx.lineTo(x - 24, groundY - 102);
        ctx.moveTo(x + 42, groundY - 2); ctx.lineTo(x + 24, groundY - 102);
        ctx.stroke();
        const label = topLabel || (isUp ? '▲ 2 ЭТАЖ' : '▼ 1 ЭТАЖ');
        ctx.fillStyle = '#0284c7'; ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(x - 54, groundY - 168, 108, 26, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 10px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(label, x, groundY - 151);
        ctx.restore();
      }

      // Светящаяся вывеска «ЮЖКОКС — Створений бути кращим» в холле заводоуправления
      function drawYuzhkoksSign(x, y, timeSec) {
        ctx.save();
        ctx.translate(x, y);
        const pulse = 0.72 + 0.28 * Math.sin(timeSec * 2.4);
        const w = 168, h = 82;

        // Крепёжные кронштейны к стене
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-w / 2 + 18, -h / 2 - 8, 8, 8);
        ctx.fillRect(w / 2 - 26, -h / 2 - 8, 8, 8);

        // Светлый щит с прежней пульсирующей янтарной подсветкой
        const bg = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
        bg.addColorStop(0, '#cbd5e1'); bg.addColorStop(0.5, '#a9b4c4'); bg.addColorStop(1, '#7f8da3');
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 16 * pulse;
        ctx.fillStyle = bg;
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.68 + 0.32 * pulse})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 6); ctx.fill(); ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        // Белое название с красным ореолом
        ctx.font = '900 27px Inter, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#e11d48';
        ctx.shadowBlur = 8 + 8 * pulse;
        ctx.fillText('ЮЖКОКС', 0, -18);
        ctx.fillText('ЮЖКОКС', 0, -18);
        // Слоган курсивом с тёплым свечением
        ctx.font = 'italic bold 16px Georgia, "Times New Roman", serif';
        ctx.fillStyle = '#fffbe8';
        ctx.shadowColor = '#92611a';
        ctx.shadowBlur = 5 * pulse + 2;
        ctx.fillText('Створений', 0, 8);
        ctx.fillText('бути кращим', 0, 27);
        ctx.restore();
      }

      function drawTreeBase(x, groundY) {
        ctx.save(); ctx.translate(x, groundY);
        ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(0, 2, 56, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#facc15'; ctx.fillRect(-52, -16, 18, 16);
        ctx.fillStyle = '#dc2626'; ctx.fillRect(-44, -16, 3, 16); ctx.fillRect(-52, -9, 18, 3);
        ctx.fillStyle = '#e7e5e4'; ctx.fillRect(-46, -34, 16, 18);
        ctx.fillStyle = '#b91c1c'; ctx.fillRect(-39, -34, 2, 18); ctx.fillRect(-46, -26, 16, 2);
        ctx.fillStyle = '#1e3a8a'; ctx.fillRect(34, -18, 18, 18);
        ctx.fillStyle = '#fbbf24'; ctx.fillRect(42, -18, 3, 18);
        ctx.restore();
      }

      function drawChristmasTree(x, groundY, timeSec) {
        ctx.save(); ctx.translate(x, groundY);
        ctx.fillStyle = '#f1f5f9'; ctx.beginPath(); ctx.ellipse(0, -4, 42, 10, 0, 0, Math.PI * 2); ctx.fill();
        const tiers = [
          { y: -12, w: 46, h: 48, col: '#14532d' }, { y: -42, w: 40, h: 46, col: '#166534' },
          { y: -72, w: 34, h: 44, col: '#14532d' }, { y: -102, w: 28, h: 42, col: '#15803d' },
          { y: -130, w: 22, h: 38, col: '#166534' }, { y: -156, w: 14, h: 32, col: '#14532d' }
        ];
        for (const t of tiers) {
          ctx.fillStyle = t.col; ctx.beginPath();
          ctx.moveTo(0, t.y - t.h); ctx.lineTo(-t.w, t.y);
          ctx.quadraticCurveTo(0, t.y + 8, t.w, t.y); ctx.closePath(); ctx.fill();
        }
        const ornaments = [
          { x: -4, y: -158, r: 3.5, c: '#dc2626' }, { x: 6, y: -144, r: 4, c: '#e2e8f0' },
          { x: -10, y: -112, r: 4.5, c: '#dc2626' }, { x: 14, y: -118, r: 3.8, c: '#cbd5e1' },
          { x: -2, y: -88, r: 4.8, c: '#b91c1c' }, { x: -22, y: -82, r: 4, c: '#e2e8f0' },
          { x: 20, y: -74, r: 4.5, c: '#dc2626' }, { x: -6, y: -50, r: 5, c: '#dc2626' },
          { x: 24, y: -46, r: 4.2, c: '#cbd5e1' }, { x: -28, y: -32, r: 4.8, c: '#b91c1c' },
          { x: 6, y: -22, r: 4.5, c: '#e2e8f0' }, { x: -18, y: -18, r: 4.2, c: '#dc2626' }
        ];
        for (const o of ornaments) { ctx.fillStyle = o.c; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill(); }

        // Переливающаяся гирлянда: тёмно-зелёные изогнутые провода по ярусам ёлки
        const garlandSwags = [
          { y1: -146, x1: -14, y2: -136, x2: 14, cy: -132 },
          { y1: -116, x1: -24, y2: -102, x2: 24, cy: -98 },
          { y1: -84, x1: -32, y2: -68, x2: 32, cy: -64 },
          { y1: -50, x1: -40, y2: -34, x2: 40, cy: -28 }
        ];
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 1.6;
        for (const g of garlandSwags) {
          ctx.beginPath();
          ctx.moveTo(g.x1, g.y1);
          ctx.quadraticCurveTo((g.x1 + g.x2) * 0.5, g.cy, g.x2, g.y2);
          ctx.stroke();
        }

        // Разноцветные мерцающие огоньки вдоль проводов гирлянды
        const lightColors = ['#ff3b30', '#ffd60a', '#38bdf8', '#4ade80', '#f472b6', '#fb923c'];
        let lightIdx = 0;
        for (const g of garlandSwags) {
          const bulbs = 6;
          for (let b = 0; b <= bulbs; b++) {
            const t = b / bulbs;
            const mt = 1 - t;
            const lx = mt * mt * g.x1 + 2 * mt * t * ((g.x1 + g.x2) * 0.5) + t * t * g.x2;
            const ly = mt * mt * g.y1 + 2 * mt * t * g.cy + t * t * g.y2;
            const col = lightColors[lightIdx % lightColors.length];
            const twinkle = 0.45 + 0.55 * Math.sin(timeSec * 3.8 + lightIdx * 1.15);
            ctx.save();
            ctx.globalAlpha = twinkle;
            ctx.shadowColor = col;
            ctx.shadowBlur = 10 + 6 * twinkle;
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(lx, ly + 1, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(lx - 0.6, ly + 0.4, 1.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            lightIdx++;
          }
        }

        // Светящаяся золотая пятиконечная звезда на макушке ёлки
        const starPulse = 0.85 + 0.15 * Math.sin(timeSec * 3.0);
        ctx.save();
        ctx.translate(0, -188);
        ctx.scale(starPulse, starPulse);
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 16 * starPulse;
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const angle = -Math.PI / 2 + (i * Math.PI) / 5;
          const r = i % 2 === 0 ? 11 : 4.8;
          const sx = Math.cos(angle) * r;
          const sy = Math.sin(angle) * r;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.restore();
      }

      function drawSpeechBubble(x, y, text) {
        ctx.save(); ctx.font = '600 11px Inter, sans-serif';
        const maxW = 230, words = text.split(' '), lines = []; let cur = '';
        for (const w of words) {
          const test = cur ? cur + ' ' + w : w;
          if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
        }
        if (cur) lines.push(cur);
        const bw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 20, bh = lines.length * 14 + 14;
        ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(x - bw / 2, y - bh, bw, bh, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center';
        lines.forEach((l, i) => ctx.fillText(l, x, y - bh + 16 + i * 14));
        ctx.restore();
      }

      function drawYardCloud(x, y, s) {
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.arc(22, -8, 26, 0, Math.PI * 2); ctx.arc(48, 0, 20, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      function drawSmokeStack(x, baseY, h, topW, botW, t) {
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.moveTo(x - botW / 2, baseY); ctx.lineTo(x + botW / 2, baseY);
        ctx.lineTo(x + topW / 2, baseY - h); ctx.lineTo(x - topW / 2, baseY - h); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#dc2626';
        for (let i = 1; i <= 3; i++) {
          const sy = baseY - h + i * 26, sw = topW + (botW - topW) * (i * 26 / h);
          ctx.fillRect(x - sw / 2, sy, sw, 11);
        }
        ctx.fillStyle = '#1e293b'; ctx.fillRect(x - topW / 2 - 2, baseY - h - 4, topW + 4, 6);
        for (let p = 0; p < 5; p++) {
          const age = (t * 0.45 + p * 0.35) % 1.8;
          ctx.fillStyle = 'rgba(226,232,240,' + Math.max(0, 0.45 - age * 0.25) + ')';
          ctx.beginPath(); ctx.arc(x + age * 28, baseY - h - 10 - age * 36, 9 + age * 14, 0, Math.PI * 2); ctx.fill();
        }
      }

      function drawRailCrossing(x, groundY) {
        const topY = groundY - 155, botY = groundY + 145;
        ctx.fillStyle = '#64748b';
        ctx.beginPath(); ctx.moveTo(x - 36, topY); ctx.lineTo(x + 36, topY);
        ctx.lineTo(x + 88, botY); ctx.lineTo(x - 88, botY); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#451a03';
        for (let i = 0; i < 18; i++) {
          const frac = i / 17, y = topY + frac * (botY - topY), halfW = 28 + frac * 42;
          ctx.fillRect(x - halfW, y, halfW * 2, 3 + frac * 5);
        }
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x - 16, topY); ctx.lineTo(x - 42, botY); ctx.moveTo(x + 16, topY); ctx.lineTo(x + 42, botY); ctx.stroke();
      }

      function drawRailTrafficLight(x, groundY, timeSec) {
        ctx.fillStyle = '#334155'; ctx.fillRect(x - 10, groundY - 6, 20, 6);
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#0f172a';
          ctx.fillRect(x - 4, groundY - 6 - (i + 1) * 16, 8, 16);
        }
        ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(x - 16, groundY - 196, 32, 72, 10); ctx.fill();
        const phase = Math.floor(timeSec / 3) % 3;
        [{ cy: groundY - 180, a: '#ef4444', d: '#450a0a', on: phase === 0 },
         { cy: groundY - 160, a: '#facc15', d: '#422006', on: phase === 1 },
         { cy: groundY - 140, a: '#22c55e', d: '#052e16', on: phase === 2 }].forEach(c => {
          ctx.beginPath(); ctx.arc(x, c.cy, 8, 0, Math.PI * 2); ctx.fillStyle = c.on ? c.a : c.d; ctx.fill();
        });
      }

      function drawSmokingArea(groundY, timeSec, nearbyId) {
        const sx = 54, sw = 132;
        ctx.fillStyle = '#334155'; ctx.fillRect(sx, groundY - 96, 5, 96); ctx.fillRect(sx + sw - 5, groundY - 96, 5, 96);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(sx - 6, groundY - 102, sw + 12, 10);
        ctx.fillStyle = '#0ea5e9'; ctx.fillRect(sx - 6, groundY - 104, sw + 12, 3);
        prop(116, groundY, 44, true, '#78350f', () => { ctx.fillStyle = '#78350f'; ctx.fillRect(sx + 18, groundY - 22, sw - 44, 6); });
        ctx.fillStyle = '#475569'; ctx.fillRect(sx + sw - 22, groundY - 26, 14, 26);
        const signX = sx + sw / 2, signY = groundY - 126;
        ctx.fillStyle = '#64748b'; ctx.fillRect(signX - 2, signY + 12, 4, 24);
        ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.roundRect(signX - 18, signY - 12, 36, 26, 5); ctx.fill();
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🚬', signX, signY + 5);
        if (smokingAreaGroup.length > 0) {
          smokingAreaGroup.forEach(npc => {
            const nod = Math.sin(timeSec * 3.5 + npc.nodPhase) * 2;
            react(npc, npc.x, () => drawCharacter(npc.x, groundY + nod * 0.25, {
              facing: npc.facing, jacketColor: npc.jacketColor, accentColor: npc.accentColor,
              helmetColor: npc.helmetColor, pantsColor: npc.pantsColor, smoking: true, timeSec
            }));
          });
          if (smokingChatState.started && !smokingChatState.finished) {
            const speaker = smokingAreaGroup[smokingChatState.lineIdx];
            if (speaker) drawSpeechBubble(speaker.x, groundY - 110, speaker.text);
          }
        }
        if (nearbyId === 'bench_smoking') {
          drawNameTag(116, groundY - 46, 'Скамейка', true, gameState.isSitting ? '[E] Встать' : '[E] Сесть');
        }
      }

      function drawLocomotive(x, y) {
        ctx.fillStyle = '#15803d'; ctx.fillRect(x, y - 92, 235, 68);
        ctx.fillStyle = '#166534'; ctx.fillRect(x + 150, y - 122, 72, 34);
        ctx.fillStyle = '#facc15'; ctx.fillRect(x, y - 34, 235, 6);
        ctx.fillStyle = '#bae6fd'; ctx.fillRect(x + 162, y - 114, 24, 20); ctx.fillRect(x + 192, y - 114, 22, 20);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(x + 14, y - 24, 206, 16);
        for (const wx of [34, 72, 152, 190]) {
          ctx.beginPath(); ctx.arc(x + wx, y - 10, 12, 0, Math.PI * 2);
          ctx.fillStyle = '#1e293b'; ctx.fill(); ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.stroke();
        }
      }

      function drawWagon(x, y) {
        ctx.fillStyle = '#7c2d12'; ctx.fillRect(x, y - 82, 208, 58);
        ctx.strokeStyle = '#431407'; ctx.lineWidth = 2; ctx.strokeRect(x, y - 82, 208, 58);
        for (let rx = 24; rx < 200; rx += 32) { ctx.fillStyle = '#9a3412'; ctx.fillRect(x + rx, y - 80, 6, 54); }
        ctx.fillStyle = '#0f172a'; ctx.fillRect(x + 6, y - 24, 196, 14);
        for (const wx of [32, 62, 146, 176]) {
          ctx.beginPath(); ctx.arc(x + wx, y - 10, 11, 0, Math.PI * 2);
          ctx.fillStyle = '#1e293b'; ctx.fill(); ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.stroke();
        }
      }

      function drawDesk(x, y, withPc) {
        prop(x, y, 45, true, '#78350f', () => paintDesk(x, y, withPc));
      }
      function paintDesk(x, y, withPc) {
        ctx.fillStyle = '#78350f'; ctx.fillRect(x - 45, y - 48, 90, 10);
        ctx.fillStyle = '#451a03'; ctx.fillRect(x - 40, y - 38, 8, 38); ctx.fillRect(x + 32, y - 38, 8, 38);
        if (withPc) {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(x - 22, y - 82, 44, 30);
          ctx.fillStyle = '#38bdf8'; ctx.fillRect(x - 19, y - 79, 38, 24);
          ctx.fillStyle = '#334155'; ctx.fillRect(x - 5, y - 52, 10, 6);
        }
      }

      function drawPrinter(x, y) {
        ctx.fillStyle = '#475569'; ctx.fillRect(x - 24, y - 40, 48, 40);
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x - 20, y - 60, 40, 22);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(x - 12, y - 52, 24, 5);
        ctx.fillStyle = gameState.questStage === 2 ? '#fef08a' : '#ffffff'; ctx.fillRect(x - 10, y - 68, 20, 10);
      }

      function drawVendingMachine(x, y) {
        // Корпус
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(x - 28, y - 118, 56, 118);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4; ctx.strokeRect(x - 28, y - 118, 56, 118);
        // Верхняя панель с кнопками
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x - 22, y - 110, 44, 54);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(x - 2, y - 110, 4, 54);
        // Ниша выдачи
        ctx.fillStyle = '#1e293b'; ctx.fillRect(x - 18, y - 48, 36, 36);

        // Внешний рисунок кофейного зерна на передней части кофеаппарата
        ctx.save();
        ctx.translate(x - 11, y - 83);
        ctx.rotate(-0.35);
        // Основной овал зерна
        ctx.fillStyle = '#5c3317';
        ctx.beginPath();
        ctx.ellipse(0, 0, 9.5, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b1f14';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        // Светлый блик
        ctx.fillStyle = 'rgba(217, 155, 102, 0.38)';
        ctx.beginPath();
        ctx.ellipse(-3.5, -3.5, 2.8, 5.5, 0.25, 0, Math.PI * 2);
        ctx.fill();
        // Изогнутая S-образная бороздка по центру зерна
        ctx.strokeStyle = '#29150b';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -11.5);
        ctx.bezierCurveTo(-4.5, -4, 4.5, 4, 0, 11.5);
        ctx.stroke();
        ctx.restore();

        // Небольшое декоративное второе зёрнышко справа от синей полосы
        ctx.save();
        ctx.translate(x + 12, y - 83);
        ctx.rotate(0.32);
        ctx.fillStyle = '#6b3e26';
        ctx.beginPath();
        ctx.ellipse(0, 0, 7.5, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b1f14';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.strokeStyle = '#29150b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.bezierCurveTo(-3.5, -3, 3.5, 3, 0, 9);
        ctx.stroke();
        ctx.restore();
      }

      // --- ОТРИСОВКА ПЕРСОНАЖА (Иванна: work / civilian / towel) ---
      function drawCharacter(x, y, opts = {}) {
        if (reactionWalk) opts = { ...opts, walkPhase: reactionWalk };
        const {
          facing = 1, isPlayer = false, isBoss = false, isCrouched = false, walkPhase = 0,
          tool = null, drinksCount = 0, drinkingOffset = 0, smoking = false, timeSec = 0,
          jacketColor = '#4b5563', accentColor = '#dc2626', helmetColor = '#f8fafc', pantsColor = '#3f444c',
          isOffice = false, folderColor = null, playerOutfit = 'work',
          longHair = null, glasses = false, mustache = false
        } = opts;
        ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
        const swing = (isPlayer || walkPhase !== 0) ? Math.sin(walkPhase) * 6 : 0;
        const bob = (isPlayer || walkPhase !== 0) ? Math.abs(Math.cos(walkPhase)) * 2 : 0;
        const c = isCrouched ? 12 : 0;

        // Режим ПОЛОТЕНЦА (длинное розовое полотенце для душа)
        if (isPlayer && playerOutfit === 'towel') {
          ctx.fillStyle = '#f1c2a0';
          ctx.fillRect(-9 - swing * 0.4, -26 + c, 7, 24 - c);
          ctx.fillRect(2 + swing * 0.4, -26 + c, 7, 24 - c);
          ctx.fillStyle = '#e2b08d';
          ctx.fillRect(-10 - swing * 0.4, -3, 9, 3);
          ctx.fillRect(1 + swing * 0.4, -3, 9, 3);
          // Тело (кожа)
          ctx.fillStyle = '#f8d5b8';
          ctx.fillRect(-12, -64 + c - bob, 24, 40 - c * 0.25);
          // Длинное розовое полотенце
          ctx.fillStyle = '#f472b6';
          ctx.fillRect(-14, -58 + c - bob, 28, 44 - c * 0.35);
          ctx.strokeStyle = '#be185d'; ctx.lineWidth = 1.2;
          ctx.strokeRect(-14, -58 + c - bob, 28, 44 - c * 0.35);
          // Белая полоска внизу полотенца
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.fillRect(-13, -22 + c * 0.65 - bob, 26, 3);
          // Рыжие волосы
          ctx.fillStyle = '#c2410c';
          ctx.beginPath(); ctx.ellipse(-6, -74 + c - bob, 9, 14, -0.15, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(-14, -74 + c - bob, 10, 22);
          ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(0, -76 + c - bob, 11, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1e293b'; ctx.fillRect(3, -78 + c - bob, 2.5, 2.5);
          drawWet(playerWet, c, bob);
          ctx.restore();
          return;
        }

        // Режим ГРАЖДАНСКОГО (кремовая куртка, чёрная шапка с ушками, чёрный рюкзак)
        if (isPlayer && playerOutfit === 'civilian') {
          // Чёрный рюкзак за плечами
          ctx.fillStyle = '#111827';
          ctx.strokeStyle = '#374151'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.roundRect(-22, -60 + c - bob, 11, 28, 4); ctx.fill(); ctx.stroke();
          // Ноги / ботинки
          ctx.fillStyle = '#334155';
          ctx.fillRect(-10 - swing * 0.4, -30 + c, 8, 26 - c);
          ctx.fillRect(2 + swing * 0.4, -30 + c, 8, 26 - c);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(-11 - swing * 0.4, -5, 11, 5);
          ctx.fillRect(1 + swing * 0.4, -5, 11, 5);
          // Кремовая куртка
          ctx.fillStyle = '#f5ead6';
          ctx.fillRect(-14, -64 + c - bob, 28, 36);
          ctx.strokeStyle = '#a89271'; ctx.lineWidth = 1; ctx.strokeRect(-14, -64 + c - bob, 28, 36);
          // Меховая опушка капюшона
          ctx.fillStyle = '#d6c3a5';
          ctx.fillRect(-15, -67 + c - bob, 30, 6);
          // Рыжие волосы
          ctx.fillStyle = '#c2410c';
          ctx.beginPath(); ctx.ellipse(-6, -74 + c - bob, 9, 14, -0.15, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(-14, -74 + c - bob, 10, 22);
          // Лицо
          ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(0, -76 + c - bob, 11, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1e293b'; ctx.fillRect(3, -78 + c - bob, 2.5, 2.5);
          // Чёрная вязаная шапка с ушками/помпонами
          ctx.fillStyle = '#1e293b';
          ctx.beginPath(); ctx.arc(0, -82 + c - bob, 12, Math.PI, 0); ctx.fill();
          ctx.fillRect(-12, -83 + c - bob, 24, 5);
          ctx.beginPath(); ctx.arc(-9, -91 + c - bob, 4.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(9, -91 + c - bob, 4.2, 0, Math.PI * 2); ctx.fill();
          if (drinksCount > 0) {
            ctx.fillStyle = '#f8fafc'; ctx.fillRect(12 - drinkingOffset * 6, -54 + c - bob - drinkingOffset * 20, 9, 12);
            ctx.fillStyle = '#78350f'; ctx.fillRect(12 - drinkingOffset * 6, -50 + c - bob - drinkingOffset * 20, 9, 4);
          }
          drawWet(playerWet, c, bob);
          ctx.restore();
          return;
        }

        // Обычный режим / РАБОЧАЯ РОБА (стилизована под фото для Иванны)
        const robe = isPlayer || opts.workRobe;
        ctx.fillStyle = pantsColor;
        ctx.fillRect(-10 - swing * 0.4, -30 + c, 8, 26 - c);
        ctx.fillRect(2 + swing * 0.4, -30 + c, 8, 26 - c);
        if (robe) {
          // Чёрные наколенники и белые светоотражающие полосы на штанинах
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-10 - swing * 0.4, -22 + c * 0.5, 8, Math.max(2, 6 - c * 0.25));
          ctx.fillRect(2 + swing * 0.4, -22 + c * 0.5, 8, Math.max(2, 6 - c * 0.25));
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(-10 - swing * 0.4, -12, 8, 3);
          ctx.fillRect(2 + swing * 0.4, -12, 8, 3);
        }
        ctx.fillStyle = '#111827';
        ctx.fillRect(-11 - swing * 0.4, -5, 11, 5);
        ctx.fillRect(1 + swing * 0.4, -5, 11, 5);
        ctx.fillStyle = jacketColor;
        ctx.fillRect(-14, -64 + c - bob, 28, 36);
        ctx.fillStyle = accentColor;
        ctx.fillRect(-14, -64 + c - bob, 6, 18); ctx.fillRect(8, -64 + c - bob, 6, 18);
        if (robe) {
          // Красный воротник, белая СОП на рукаве и флажок Украины
          ctx.fillStyle = '#dc2626'; ctx.fillRect(-12, -66 + c - bob, 24, 4);
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(-14, -46 + c - bob, 28, 3.5);
          ctx.fillStyle = '#0057b7'; ctx.fillRect(-2, -58 + c - bob, 8, 3);
          ctx.fillStyle = '#ffd700'; ctx.fillRect(-2, -55 + c - bob, 8, 3);
        }
        if (tool === 'wrench') {
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(10, -48 + c); ctx.lineTo(24, -42 + c); ctx.stroke();
        } else if (tool === 'welder') {
          ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(10, -48 + c); ctx.lineTo(26, -38 + c); ctx.stroke();
        }
        if (longHair) {
          ctx.fillStyle = longHair;
          ctx.beginPath(); ctx.ellipse(-4, -73 + c - bob, 10, 13, -0.1, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(-13, -74 + c - bob, 8, 17);
        }
        if (isPlayer) {
          ctx.fillStyle = '#c2410c';
          ctx.beginPath(); ctx.ellipse(-6, -74 + c - bob, 9, 14, -0.15, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(-14, -74 + c - bob, 10, 22);
        }
        ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(0, -76 + c - bob, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1e293b'; ctx.fillRect(3, -78 + c - bob, 2.5, 2.5);
        if (glasses) {
          ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.2;
          ctx.strokeRect(1, -80 + c - bob, 7, 5);
          ctx.beginPath(); ctx.moveTo(1, -78 + c - bob); ctx.lineTo(-6, -77 + c - bob); ctx.stroke();
        }
        if (mustache) { ctx.fillStyle = '#6b4f3a'; ctx.fillRect(4, -72 + c - bob, 6, 1.6); }
        if (smoking) {
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(8, -73 + c - bob, 8, 2.5);
          ctx.fillStyle = '#f97316'; ctx.fillRect(15, -73 + c - bob, 2, 2.5);
          const puff = (timeSec * 1.4 + x * 0.03) % 1;
          ctx.fillStyle = 'rgba(226,232,240,' + Math.max(0, 0.55 - puff * 0.5) + ')';
          ctx.beginPath(); ctx.arc(17 + puff * 6, -76 + c - bob - puff * 18, 2.5 + puff * 3.5, 0, Math.PI * 2); ctx.fill();
        }
        if (isBoss) { ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5; ctx.strokeRect(1, -80 + c - bob, 8, 5); }
        if (!isOffice && helmetColor) {
          ctx.fillStyle = helmetColor;
          ctx.beginPath(); ctx.arc(0, -82 + c - bob, 12.5, Math.PI, 0); ctx.fill();
          ctx.fillRect(-13, -83 + c - bob, 28, 3.5);
          if (robe) drawMetinvestEmblem(ctx, 5, -89 + c - bob, 4.2);
        }
        if (drinksCount > 0) {
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(12 - drinkingOffset * 6, -54 + c - bob - drinkingOffset * 20, 9, 12);
          ctx.fillStyle = '#78350f'; ctx.fillRect(12 - drinkingOffset * 6, -50 + c - bob - drinkingOffset * 20, 9, 4);
        }
        if (folderColor) {
          ctx.fillStyle = folderColor; ctx.fillRect(10, -54 + c - bob, 11, 15);
          ctx.strokeStyle = '#334155'; ctx.lineWidth = 1; ctx.strokeRect(10, -54 + c - bob, 11, 15);
        }
        drawWet(isPlayer ? playerWet : (raining() && isOutdoor(gameState.scene) && !smoking ? 0.8 : 0), c, bob);
        ctx.restore();
      }

      function drawSboCharacter(npc, groundY) {
        if (npc.alpha <= 0.02) return;
        ctx.save(); ctx.globalAlpha = npc.alpha;
        if (npc.outfit === 'towel') {
          ctx.translate(npc.x, groundY); ctx.scale(npc.facing, 1);
          const swing = npc.walkPhase !== 0 ? Math.sin(npc.walkPhase) * 5.5 : 0;
          const bob = npc.walkPhase !== 0 ? Math.abs(Math.cos(npc.walkPhase)) * 1.8 : 0;
          ctx.fillStyle = '#f1c2a0'; ctx.fillRect(-9 - swing * 0.4, -26, 7, 24); ctx.fillRect(2 + swing * 0.4, -26, 7, 24);
          ctx.fillStyle = '#e2b08d'; ctx.fillRect(-10 - swing * 0.4, -3, 9, 3); ctx.fillRect(1 + swing * 0.4, -3, 9, 3);
          ctx.fillStyle = '#f8d5b8'; ctx.fillRect(-12, -62 - bob, 24, 38);
          ctx.fillStyle = npc.towelColor;
          if (npc.isWomen) {
            ctx.fillRect(-13, -58 - bob, 26, 36);
            ctx.strokeStyle = 'rgba(15,23,42,0.18)'; ctx.lineWidth = 1; ctx.strokeRect(-13, -58 - bob, 26, 36);
          } else {
            ctx.fillRect(-13, -40 - bob, 26, 18);
            ctx.strokeStyle = 'rgba(15,23,42,0.18)'; ctx.lineWidth = 1; ctx.strokeRect(-13, -40 - bob, 26, 18);
          }
          if (npc.isWomen) {
            ctx.fillStyle = npc.hairColor;
            ctx.beginPath(); ctx.ellipse(-4, -73 - bob, 8, 12, -0.15, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(0, -75 - bob, 10.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = npc.hairColor; ctx.beginPath(); ctx.arc(0, -79 - bob, 10.5, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#1e293b'; ctx.fillRect(3, -77 - bob, 2.3, 2.3);
        } else if (npc.outfit === 'home') {
          drawCharacter(npc.x, groundY, {
            facing: npc.facing, walkPhase: npc.walkPhase,
            jacketColor: npc.homeJacket, accentColor: npc.homeAccent, pantsColor: npc.homePants, isOffice: true
          });
        } else {
          drawCharacter(npc.x, groundY, {
            facing: npc.facing, walkPhase: npc.walkPhase,
            jacketColor: npc.workJacket, accentColor: npc.workAccent, pantsColor: npc.workPants, helmetColor: npc.helmetColor, isOffice: false
          });
        }
        ctx.restore();
        if (npc.state === 'undressing') drawProgressBar(npc.x, groundY - 108, npc.progress, 'Раздевается...');
        else if (npc.state === 'dressing') drawProgressBar(npc.x, groundY - 108, npc.progress, 'Одевается...');
        else if (npc.state === 'showering') drawProgressBar(npc.x, groundY - 104, npc.progress, 'Купается...');
      }

      // --- КРАСНЫЕ БУКВЫ «ЮЖКОКС» НА КРЫШЕ ЗАВОДОУПРАВЛЕНИЯ ---
      function drawRedRoofSign(x, y, size) {
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.font = '900 ' + size + 'px Inter, sans-serif';
        const w = ctx.measureText('ЮЖКОКС').width;
        ctx.fillStyle = '#475569';
        ctx.fillRect(x - w / 2 - 6, y - 4, w + 12, 3);
        for (let k = 0; k < 6; k++) ctx.fillRect(x - w / 2 + k * w / 5 - 1, y - 4, 3, 6);
        ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff';
        ctx.strokeText('ЮЖКОКС', x, y - 6);
        ctx.shadowColor = 'rgba(220,38,38,0.7)'; ctx.shadowBlur = 8;
        ctx.fillStyle = '#c8102e';
        ctx.fillText('ЮЖКОКС', x, y - 6);
        ctx.restore();
      }

      // --- АВТОБУС И РАБОЧИЕ СМЕНЫ ---
      const BUS_DRIVE_TIME = 3.5;
      const BUS_ARRIVE_AT = 10;     // секунд от начала игры до остановки
      const WORKER_COUNT = 8;
      let bus, streetWorkers, insideWorkers;

      function resetBus() {
        bus = { time: 0, x: -3000, phase: 'wait', spawned: 0, spawnTimer: 0.8, speed: 0 };
        streetWorkers = []; insideWorkers = [];
      }
      resetBus();

      // --- ЗВУК АВТОБУСА (нарезка из MP3, моно 48 кбит/с) ---
      const BUS_SOUND_DATA = {
        arrive: 'sound/arrive.mp3',
        unload: 'sound/unload.mp3',
        leave: 'sound/leave.mp3'
      };
      const busBuffers = {};
      let busSound = null;       // { phase, src, gain }
      let busPhaseSeen = 'wait';
      let busPhaseStart = 0;
      let busDecoding = false;

      function loadBusSounds() {
        if (busDecoding || !audioCtx) return;
        busDecoding = true;
        for (const key in BUS_SOUND_DATA) {
          fetch(BUS_SOUND_DATA[key]).then(r => r.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data, buf => { busBuffers[key] = buf; }))
            .catch(e => console.warn('Нет звука:', key, e));
        }
      }

      // Браузер разрешает звук только после первого касания или клавиши
      ['pointerdown', 'touchstart', 'keydown'].forEach(ev =>
        window.addEventListener(ev, () => { ensureAudio(); loadBusSounds(); }, { passive: true }));

      function stopBusSound() {
        if (!busSound) return;
        const { src, gain } = busSound;
        gain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.2);
        src.stop(audioCtx.currentTime + 1);
        busSound = null;
      }

      function updateBusSound() {
        if (bus.phase !== busPhaseSeen) { busPhaseSeen = bus.phase; busPhaseStart = bus.time; }
        if (busSound && busSound.phase !== bus.phase) stopBusSound();
        const buf = busBuffers[bus.phase];
        if (!buf || !audioCtx || audioCtx.state !== 'running') return;

        // Громкость: у остановки полная, в проходной глуше, дальше не слышно
        let volume = gameState.scene === 'checkpoint_street' ? 0.8 : gameState.scene === 'checkpoint' ? 0.15 : 0;
        if (bus.phase === 'unload') volume *= 0.6;
        if (gameState.scene === 'checkpoint_street') {
          const dist = Math.abs(gameState.playerX - (bus.x + BUS_LENGTH / 2));
          volume *= Math.max(0.15, 1 - Math.max(0, dist - 400) / 1200);
        }

        if (!busSound) {
          const offset = bus.time - busPhaseStart;
          const loop = bus.phase === 'unload';
          if (!loop && offset >= buf.duration) return;
          const src = audioCtx.createBufferSource(), gain = audioCtx.createGain();
          src.buffer = buf; src.loop = loop;
          if (loop) { src.loopStart = 0.2; src.loopEnd = buf.duration - 0.2; }
          gain.gain.value = 0;
          src.connect(gain); gain.connect(audioCtx.destination);
          src.start(0, loop ? 0.2 : offset);
          busSound = { phase: bus.phase, src, gain };
        }
        busSound.gain.gain.setTargetAtTime(volume, audioCtx.currentTime, 0.15);
      }

      function makeWorker(i) {
        const jackets = ['#1e3a8a', '#365314', '#7c2d12', '#334155', '#581c87', '#0f766e', '#4b5563', '#9f1239'];
        const caps = ['#111827', '#1d4ed8', '#b45309', '#475569', '#166534', '#7f1d1d', '#0f172a', '#6b21a8'];
        return {
          x: BUS_STOP_X + BUS_LENGTH - 45, alpha: 0, leaving: false, walkPhase: 0,
          speed: 62 + Math.random() * 18,
          jacketColor: jackets[i % jackets.length], accentColor: jackets[(i + 3) % jackets.length],
          pantsColor: i % 2 ? '#1f2937' : '#374151', helmetColor: caps[i % caps.length]
        };
      }

      // Плавно появиться, дойти до двери, плавно исчезнуть
      function walkWorkers(list, doorX, dt, onGone) {
        for (let i = list.length - 1; i >= 0; i--) {
          const n = list[i];
          if (!n.leaving) {
            n.alpha = Math.min(1, n.alpha + dt * 1.6);
            n.x = Math.min(doorX, n.x + n.speed * dt);
            n.walkPhase += dt * n.speed / 14;
            if (n.x >= doorX) { n.leaving = true; n.walkPhase = 0; }
          } else {
            n.alpha -= dt * 1.4;
            if (n.alpha <= 0) { list.splice(i, 1); if (onGone) onGone(n); }
          }
        }
      }

      function updateBus(dt) {
        bus.time += dt;
        if (bus.phase === 'wait' && bus.time >= BUS_ARRIVE_AT - BUS_DRIVE_TIME) bus.phase = 'arrive';
        if (bus.phase === 'arrive') {
          const k = Math.min(1, (bus.time - (BUS_ARRIVE_AT - BUS_DRIVE_TIME)) / BUS_DRIVE_TIME);
          const from = -BUS_LENGTH - 900;
          bus.x = from + (BUS_STOP_X - from) * (1 - Math.pow(1 - k, 3));
          if (k >= 1) bus.phase = 'unload';
        } else if (bus.phase === 'unload') {
          bus.spawnTimer -= dt;
          if (bus.spawnTimer <= 0) {
            if (bus.spawned < WORKER_COUNT) {
              streetWorkers.push(makeWorker(bus.spawned++));
              bus.spawnTimer = 1.5;
            } else bus.phase = 'leave';
          }
        } else if (bus.phase === 'leave') {
          bus.speed = Math.min(320, bus.speed + 70 * dt);
          bus.x += bus.speed * dt;
          if (bus.x > CP_STREET_WIDTH + 1200) bus.phase = 'gone';
        }
        walkWorkers(streetWorkers, CP_STREET_DOOR_X, dt, n => {
          insideWorkers.push({ ...n, x: 110, alpha: 0, leaving: false });
        });
        walkWorkers(insideWorkers, 1090, dt);
      }

      function isTurnstileLit() {
        return Date.now() < turnstileOpenUntil || insideWorkers.some(n => Math.abs(n.x - CP_TURNSTILE_X) < 55);
      }

      function drawWorker(n, groundY) {
        ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, n.alpha));
        react(n, n.x, () => drawCharacter(n.x, groundY, { facing: 1, walkPhase: n.walkPhase, jacketColor: n.jacketColor, accentColor: n.accentColor, pantsColor: n.pantsColor, helmetColor: n.helmetColor }));
        ctx.restore();
      }

      // Красно-бежевый «Икарус», мордой вправо
      function drawBus(x, baseY) {
        if (bus.phase === 'wait' || bus.phase === 'gone') return;
        const w = BUS_LENGTH, top = baseY - 160;
        ctx.save(); ctx.translate(x, 0);
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(10, baseY - 6, w - 16, 6);
        ctx.fillStyle = '#c4272e'; ctx.beginPath(); ctx.roundRect(0, top, w, 142, [16, 22, 8, 8]); ctx.fill();
        ctx.fillStyle = '#d9532f'; ctx.fillRect(60, top - 9, 50, 10); ctx.fillRect(270, top - 9, 56, 10);
        ctx.fillStyle = '#e8dcc0'; ctx.fillRect(0, baseY - 62, w - 62, 44);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, baseY - 66, w, 4);
        for (let i = 0; i < 6; i++) {
          const wx = 16 + i * 60;
          ctx.fillStyle = '#1f2937'; ctx.fillRect(wx, top + 18, 52, 56);
          ctx.fillStyle = '#64748b'; ctx.fillRect(wx + 3, top + 21, 46, 50);
          ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(wx + 3, top + 21, 46, 14);
        }
        // Передняя дверь
        const open = bus.phase === 'unload';
        ctx.fillStyle = open ? '#111827' : '#a81f26'; ctx.fillRect(w - 94, top + 18, 40, 124);
        if (open) { ctx.fillStyle = '#c4272e'; ctx.fillRect(w - 94, top + 18, 7, 124); ctx.fillRect(w - 61, top + 18, 7, 124); }
        else { ctx.fillStyle = '#64748b'; ctx.fillRect(w - 89, top + 24, 30, 64); ctx.fillStyle = '#a81f26'; ctx.fillRect(w - 75, top + 18, 2, 124); }
        // Лобовое стекло, бампер, фары
        ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.roundRect(w - 46, top + 14, 46, 74, [4, 16, 2, 2]); ctx.fill();
        ctx.fillStyle = 'rgba(186,230,253,0.35)'; ctx.fillRect(w - 40, top + 20, 34, 62);
        ctx.fillStyle = '#111827'; ctx.fillRect(w - 50, baseY - 40, 56, 24);
        ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(w - 6, baseY - 28, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(w - 2, top + 30); ctx.lineTo(w + 14, top + 34); ctx.lineTo(w + 14, top + 58); ctx.stroke();
        ctx.fillStyle = '#f8fafc'; ctx.font = 'italic bold 13px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText('Ikarus', w - 26, baseY - 50);
        // Колёса
        const spin = x / 22;
        [86, w - 140].forEach(cx => {
          ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(cx, baseY - 20, 27, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#6b7280'; ctx.beginPath(); ctx.arc(cx, baseY - 20, 14, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(cx - Math.cos(spin) * 12, baseY - 20 - Math.sin(spin) * 12);
          ctx.lineTo(cx + Math.cos(spin) * 12, baseY - 20 + Math.sin(spin) * 12); ctx.stroke();
        });
        ctx.restore();
      }

      // Остановка: серый навес с дугой, стенка из профлиста, лавка
      function drawBusStop(cx, baseY) {
        const l = cx - 115, w = 230;
        ctx.save();
        ctx.fillStyle = '#8d96a3'; ctx.fillRect(l + 6, baseY - 122, w - 12, 104);
        ctx.fillStyle = '#7b8492';
        for (let x = l + 14; x < l + w - 10; x += 14) ctx.fillRect(x, baseY - 122, 5, 104);
        ctx.fillStyle = '#6b7280';
        [l, l + w / 2 - 3, l + w - 6].forEach(px => ctx.fillRect(px, baseY - 142, 6, 142));
        ctx.fillStyle = 'rgba(226,232,240,0.85)';
        ctx.beginPath(); ctx.moveTo(l - 20, baseY - 138); ctx.quadraticCurveTo(cx, baseY - 188, l + w + 20, baseY - 138); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 5; ctx.stroke();
        ctx.fillStyle = '#9ca3af'; ctx.fillRect(l + 14, baseY - 36, w - 28, 8);
        ctx.fillStyle = '#6b7280'; [l + 30, cx - 3, l + w - 36].forEach(px => ctx.fillRect(px, baseY - 28, 6, 28));
        ctx.fillStyle = '#1d4ed8'; ctx.fillRect(cx - 58, baseY - 116, 116, 24);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('ОСТАНОВКА', cx, baseY - 100);
        ctx.restore();
      }

      // --- УЛИЦА ПЕРЕД ПРОХОДНОЙ ---
      function drawSpruce(x, baseY, h) {
        ctx.fillStyle = '#5b3a1e'; ctx.fillRect(x - 6, baseY - 22, 12, 22);
        const tiers = 7;
        for (let i = 0; i < tiers; i++) {
          const y = baseY - 16 - i * (h - 30) / tiers;
          const w = h * 0.24 * (1 - i / (tiers + 1.5));
          ctx.fillStyle = i % 2 ? '#1f5c46' : '#17483a';
          ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x, y - h / 4.2); ctx.lineTo(x + w, y);
          ctx.quadraticCurveTo(x, y + 10, x - w, y); ctx.fill();
        }
      }

      function drawBush(x, y, r, color, flowers) {
        ctx.fillStyle = color;
        [[-r * 0.8, 0, r * 0.75], [0, -r * 0.4, r], [r * 0.8, 0, r * 0.75]].forEach(([dx, dy, rr]) => {
          ctx.beginPath(); ctx.arc(x + dx, y + dy, rr, 0, Math.PI * 2); ctx.fill();
        });
        if (flowers) {
          ctx.fillStyle = '#f43f5e';
          [[-12, -10], [4, -18], [14, -4]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, 3, 0, Math.PI * 2); ctx.fill(); });
        }
      }

      function drawPratSign(x, groundY) {
        const pole = (px, top) => {
          ctx.fillStyle = '#8b95a3'; ctx.fillRect(px - 4, top, 8, groundY - top);
          ctx.fillStyle = '#cbd5e1'; ctx.fillRect(px - 4, top, 3, groundY - top);
        };
        const bar = (x1, x2, y) => { ctx.fillStyle = '#aab3bf'; ctx.fillRect(x1, y, x2 - x1, 6); };
        pole(x - 132, groundY - 285); pole(x - 106, groundY - 270); pole(x - 80, groundY - 255);
        pole(x + 124, groundY - 182); pole(x + 148, groundY - 172); pole(x + 172, groundY - 165);
        bar(x + 74, x + 228, groundY - 152); bar(x - 230, x + 244, groundY - 122); bar(x - 230, x + 244, groundY - 68);
        ctx.save();
        ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
        ctx.shadowColor = 'rgba(15,23,42,0.55)'; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 3; ctx.shadowBlur = 3;
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 40px Inter, sans-serif';
        ctx.fillText('ПрАТ', x - 196, groundY - 76, 106);
        ctx.font = '900 62px Inter, sans-serif';
        ctx.fillText('ЮЖКОКС', x - 66, groundY - 68, 300);
        ctx.restore();
      }

      function drawCheckpointStreet(groundY, cw) {
        const t = Date.now() * 0.001;
        const left = -cw, full = CP_STREET_WIDTH + cw * 2;
        const sky = ctx.createLinearGradient(0, 0, 0, groundY);
        sky.addColorStop(0, '#0369a1'); sky.addColorStop(1, '#dbeafe');
        ctx.fillStyle = sky; ctx.fillRect(left, 0, full, groundY);
        ctx.fillStyle = '#0369a1'; ctx.fillRect(left, -1500, full, 1501);
        drawYardCloud(150 + Math.sin(t * 0.1) * 14, 90, 1.1);
        drawYardCloud(700 + Math.sin(t * 0.08 + 2) * 18, 60, 0.9);
        drawYardCloud(1300 + Math.sin(t * 0.09 + 1) * 16, 80, 1);
        drawYardCloud(1800 + Math.sin(t * 0.11 + 3) * 14, 64, 0.85);
        // Дорога для автобуса
        ctx.fillStyle = '#4b5563'; ctx.fillRect(left, groundY - 20, -left + STOP_SPACE + 20, 20);
        drawBus(bus.x, groundY - 2);
        drawBusStop(170, groundY - 4);
        const S = STOP_SPACE;
        drawSpruce(S + 70, groundY - 6, 230); drawSpruce(S + 170, groundY - 6, 165);
        drawSpruce(S + 720, groundY - 6, 320);

        // Здание проходной: серая крупная плитка
        const bx = S + 820, bw = 400, bh = 230, top = groundY - bh;
        ctx.fillStyle = '#9ca3af'; ctx.fillRect(bx, top, bw, bh);
        ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 2;
        for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) ctx.strokeRect(bx + c * bw / 6, top + r * bh / 4, bw / 6, bh / 4);
        ctx.fillStyle = '#4b5563'; ctx.fillRect(bx - 8, top - 12, bw + 16, 14);
        [bx + 26, bx + bw - 106].forEach(wx => {
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(wx, groundY - 130, 80, 68);
          ctx.fillStyle = '#7dd3fc'; ctx.fillRect(wx + 5, groundY - 125, 33, 58); ctx.fillRect(wx + 42, groundY - 125, 33, 58);
        });
        const dx = CP_STREET_DOOR_X;
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(dx - 44, groundY - 122, 88, 122);
        ctx.fillStyle = '#7dd3fc'; ctx.fillRect(dx - 34, groundY - 112, 68, 66);
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(dx - 34, groundY - 38, 68, 30);
        ctx.fillStyle = '#64748b'; ctx.fillRect(dx + 26, groundY - 58, 6, 20);
        ctx.fillStyle = '#334155'; ctx.fillRect(dx - 66, groundY - 134, 132, 12);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(dx - 78, groundY - 172, 156, 28);
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 15px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('ПРОХОДНАЯ', dx, groundY - 153);

        drawPratSign(S + 420, groundY - 4);
        // Зелень у таблички
        for (let k = 0; k < 9; k++) drawBush(S + 230 + k * 50, groundY - 12, 20 + (k % 3) * 4, k % 2 ? '#2f6b2f' : '#3f7f34', k === 2 || k === 6);
        drawBush(S + 770, groundY - 10, 18, '#3f7f34', true);

        // Газон, тротуар, дорожка к проходной
        ctx.fillStyle = '#4d8b31'; ctx.fillRect(left, groundY, full, 500);
        ctx.fillStyle = '#9ca3af'; ctx.fillRect(left, groundY - 4, full, 28);
        ctx.fillStyle = '#b8a99a';
        ctx.beginPath(); ctx.moveTo(dx - 50, groundY); ctx.lineTo(dx + 50, groundY); ctx.lineTo(dx + 150, groundY + 500); ctx.lineTo(dx - 190, groundY + 500); ctx.fill();
        ctx.strokeStyle = '#8f8174'; ctx.lineWidth = 1.5;
        for (let y = 36; y < 300; y += 28) {
          ctx.beginPath(); ctx.moveTo(dx - 50 - y * 0.28, groundY + y); ctx.lineTo(dx + 50 + y * 0.2, groundY + y); ctx.stroke();
        }
        for (let cx = left; cx < CP_STREET_WIDTH + cw; cx += 28) {
          if (cx > dx - 90 && cx < dx + 50) continue;
          ctx.fillStyle = Math.floor((cx - left) / 28) % 2 ? '#111827' : '#f8fafc';
          ctx.fillRect(cx, groundY + 24, 28, 8);
        }
        streetWorkers.forEach(n => drawWorker(n, groundY));
        const near = (!activeDialogue && !isTransitioning) ? getNearbyInteractable() : null;
        if (near && near.id === 'to_checkpoint') drawNameTag(dx, groundY - 182, 'Проходная ▸', true, '[E] Войти');
        if (near && near.id === 'bench_stop' && !gameState.isSitting) drawNameTag(170, groundY - 46, 'Лавочка', true, gameState.isSitting ? '[E] Встать' : '[E] Сесть');
      }

      // --- ПРОХОДНАЯ ВНУТРИ ---
      function drawGuard(x, groundY, facing) {
        drawCharacter(x, groundY, { facing, walkPhase: guardTrip && x === guardTrip.x ? guardTrip.walk : 0, jacketColor: '#111827', accentColor: '#1f2937', pantsColor: '#1f2937', helmetColor: null });
        ctx.save(); ctx.translate(x, groundY); ctx.scale(facing, 1);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(-12, -91, 24, 8); ctx.fillRect(4, -85, 13, 3);
        ctx.fillStyle = '#facc15'; ctx.fillRect(-2, -89, 5, 4);
        ctx.restore();
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 7px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('ОХРАНА', x, groundY - 44);
      }

      function drawCamera(x, y, dir, t) {
        ctx.save(); ctx.translate(x, y);
        ctx.fillStyle = '#e5e7eb'; ctx.fillRect(-4, -14, 8, 14);
        ctx.scale(dir, 1); ctx.rotate(0.3 + Math.sin(t * 0.7) * 0.15);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(-6, -6, 34, 14);
        ctx.fillStyle = '#111827'; ctx.fillRect(28, -4, 6, 10);
        ctx.fillStyle = Math.floor(t * 2) % 2 ? '#ef4444' : '#7f1d1d';
        ctx.beginPath(); ctx.arc(20, 1, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      function drawPvcDoor(x, groundY, label) {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(x - 46, groundY - 134, 92, 134);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.strokeRect(x - 46, groundY - 134, 92, 134);
        ctx.fillStyle = '#93c5fd'; ctx.fillRect(x - 36, groundY - 124, 72, 72); ctx.fillRect(x - 36, groundY - 42, 72, 32);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.moveTo(x - 30, groundY - 58); ctx.lineTo(x + 6, groundY - 120); ctx.lineTo(x + 20, groundY - 120); ctx.lineTo(x - 16, groundY - 58); ctx.fill();
        rainPane(x - 36, groundY - 124, 72, 72);
        ctx.fillStyle = '#475569'; ctx.fillRect(x + 24, groundY - 58, 14, 5);
        ctx.fillStyle = '#15803d'; ctx.fillRect(x - 48, groundY - 164, 96, 22);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(label, x, groundY - 149);
      }

      function drawTurnstile(x, baseY, open) {
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(x - 13, baseY - 56, 26, 56);
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x - 13, baseY - 56, 8, 56);
        ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.roundRect(x - 16, baseY - 66, 32, 12, 4); ctx.fill();
        ctx.fillStyle = open ? '#22c55e' : '#ef4444';
        ctx.beginPath(); ctx.arc(x, baseY - 42, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f1f5f9'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, baseY - 32);
        if (open) ctx.lineTo(x + 5, baseY - 4); else ctx.lineTo(x + 36, baseY - 32);
        ctx.stroke(); ctx.lineCap = 'butt';
      }

      function drawCheckpoint(groundY) {
        const t = Date.now() * 0.001, open = isTurnstileLit();
        // Стены и пол: серая крупная плитка
        ctx.fillStyle = '#9ca3af'; ctx.fillRect(0, 0, CP_WIDTH, groundY);
        for (let x = 0; x < CP_WIDTH; x += 120) for (let y = groundY, r = 0; y > 0; y -= 90, r++) {
          ctx.fillStyle = (x / 120 + r) % 2 ? '#a3aab5' : '#969da9'; ctx.fillRect(x, y - 90, 120, 90);
          ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 2; ctx.strokeRect(x, y - 90, 120, 90);
        }
        for (let x = 0; x < CP_WIDTH; x += 100) for (let y = 0; y < 200; y += 44) {
          ctx.fillStyle = (x / 100 + y / 44) % 2 ? '#6b7280' : '#737a86'; ctx.fillRect(x, groundY + y, 100, 44);
          ctx.strokeStyle = '#4b5563'; ctx.strokeRect(x, groundY + y, 100, 44);
        }
        [200, 600, 1000].forEach(x => {
          ctx.fillStyle = 'rgba(254,249,195,0.18)'; ctx.fillRect(x - 70, groundY - 262, 140, 22);
          ctx.fillStyle = '#fefce8'; ctx.fillRect(x - 55, groundY - 256, 110, 9);
        });

        drawPvcDoor(110, groundY, 'ВЫХОД В ГОРОД');
        drawPvcDoor(1090, groundY, 'НА ТЕРРИТОРИЮ');

        // Кабинка охраны из металлопластика с охранником внутри
        const bx = 260, bw = 180;
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(bx, groundY - 165, bw, 165);
        ctx.fillStyle = '#1e3a5f'; ctx.fillRect(bx + 10, groundY - 138, bw - 20, 84);
        ctx.save(); ctx.beginPath(); ctx.rect(bx + 10, groundY - 138, bw - 20, 84); ctx.clip();
        drawGuard(bx + 70, groundY - 22, 1);
        ctx.fillStyle = '#111827'; ctx.fillRect(bx + 112, groundY - 90, 40, 28);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(bx + 115, groundY - 87, 34, 22);
        ctx.fillStyle = 'rgba(186,230,253,0.18)'; ctx.fillRect(bx + 10, groundY - 138, bw - 20, 84);
        ctx.restore();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 5; ctx.strokeRect(bx + 10, groundY - 138, bw - 20, 84);
        ctx.beginPath(); ctx.moveTo(bx + bw / 2, groundY - 138); ctx.lineTo(bx + bw / 2, groundY - 54); ctx.stroke();
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(bx - 4, groundY - 54, bw + 8, 7);
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.strokeRect(bx + 14, groundY - 40, bw - 28, 32);
        ctx.fillStyle = '#1d4ed8'; ctx.fillRect(bx + 40, groundY - 162, 100, 18);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('ОХРАНА', bx + 90, groundY - 149);

        // Камеры, часы, стенд, огнетушитель
        drawCamera(480, groundY - 198, 1, t); drawCamera(940, groundY - 198, -1, t + 2);
        ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(700, groundY - 198, 24, 0, Math.PI * 2); ctx.fill();
        const d = new Date(), ha = (d.getHours() % 12 + d.getMinutes() / 60) * Math.PI / 6, ma = d.getMinutes() * Math.PI / 30;
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(700, groundY - 198); ctx.lineTo(700 + Math.sin(ha) * 12, groundY - 198 - Math.cos(ha) * 12);
        ctx.moveTo(700, groundY - 198); ctx.lineTo(700 + Math.sin(ma) * 19, groundY - 198 - Math.cos(ma) * 19); ctx.stroke();
        ctx.fillStyle = '#fef9c3'; ctx.fillRect(900, groundY - 140, 110, 62);
        ctx.strokeStyle = '#a16207'; ctx.lineWidth = 3; ctx.strokeRect(900, groundY - 140, 110, 62);
        ctx.fillStyle = '#7f1d1d'; ctx.font = 'bold 11px Inter, sans-serif';
        ctx.fillText('ПРЕДЪЯВИ', 955, groundY - 114); ctx.fillText('ПРОПУСК!', 955, groundY - 97);

        // Охранники по разные стороны турникетов и дальний турникет
        drawCpGuard('L', groundY);
        drawCpGuard('R', groundY);
        drawTurnstile(CP_TURNSTILE_X - 16, groundY - 14, open);

        insideWorkers.forEach(n => drawWorker(n, groundY));
        const near = (!activeDialogue && !isTransitioning) ? getNearbyInteractable() : null;
        const tags = {
          to_checkpoint_street: [110, 'Выход к табличке', '[E] Выйти'],
          cp_booth: [350, 'Кабинка охраны', '[E] Обратиться'],
          cp_guard_left: [580, 'Охранник Сергей', '[E] Поговорить'],
          cp_turnstile: [CP_TURNSTILE_X, open ? 'Проходите!' : 'Турникет', '[E] Приложить пропуск'],
          cp_guard_right: [830, 'Охранник Андрей', '[E] Поговорить'],
          to_yard_from_cp: [1090, 'На территорию завода', '[E] Пройти']
        };
        if (near && tags[near.id]) drawNameTag(tags[near.id][0], groundY - 172, tags[near.id][1], true, tags[near.id][2]);
      }

      // Ближний турникет рисуется поверх персонажа
      function drawCheckpointFront(groundY) {
        drawTurnstile(CP_TURNSTILE_X + 6, groundY + 22, isTurnstileLit());
      }

      // --- ОТРИСОВКА ЛОКАЦИЙ ---
      function drawWorkshop(groundY) {
        ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, WORKSHOP_WIDTH, groundY);
        ctx.fillStyle = '#334155'; ctx.fillRect(0, groundY, WORKSHOP_WIDTH, 180);
        drawFactoryWindows(groundY);
        const bgRailY = groundY - 46;
        ctx.fillStyle = '#252c38'; ctx.fillRect(0, bgRailY - 4, WORKSHOP_WIDTH, 50);
        ctx.fillStyle = '#64748b'; ctx.fillRect(1100, bgRailY, 1150, 4);
        ctx.save(); ctx.translate(1120, bgRailY); ctx.scale(0.95, 0.95);
        drawLocomotive(0, 0); drawWagon(270, 0); drawWagon(495, 0); drawWagon(720, 0); drawWagon(945, 0);
        ctx.restore();
        if (smokingAreaGroup.length === 0) {
          ctx.save(); ctx.translate(1300, bgRailY + 2); ctx.scale(0.78, 0.78);
          drawCharacter(0, 0, { facing: 1, isCrouched: true, tool: 'wrench' });
          drawCharacter(375, 0, { facing: -1, isCrouched: true, tool: 'welder' });
          drawCharacter(720, 0, { facing: 1, tool: 'wrench' });
          ctx.restore();
          for (const s of sparks) { ctx.fillStyle = Math.random() < 0.5 ? '#fde047' : '#fb923c'; ctx.fillRect(s.x, s.y, 3, 3); }
        }
        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;
        drawAnnex(groundY, nearbyId);
        drawFoodAnnex(groundY, nearbyId);
        drawSlingStand(765, groundY, nearbyId === 'sling_stand');
        drawWorkbench(1920, groundY);
        drawWorkbench(2070, groundY);
        drawBarrel(2165, groundY, '#1d4ed8'); drawBarrel(2203, groundY, '#b91c1c'); drawBarrel(2241, groundY, '#15803d');
        drawBarrel(668 - 2, groundY, '#ca8a04');
        drawLamps(groundY);
        if (workshopChat) {
          ctx.save(); ctx.globalAlpha = workshopChat.leaveAlpha;
          const nod = workshopChat.leaving ? 0 : Math.sin(workshopChat.nodPhase) * 2;
          react(workshopChat.w1, workshopChat.x1, () => drawCharacter(workshopChat.x1, groundY + nod * 0.2, { facing: 1, walkPhase: workshopChat.walkPhase, ...workshopChat.w1 }));
          react(workshopChat.w2, workshopChat.x2, () => drawCharacter(workshopChat.x2, groundY - nod * 0.2, { facing: workshopChat.leaving ? 1 : -1, walkPhase: workshopChat.walkPhase, ...workshopChat.w2 }));
          ctx.restore();
          if (workshopChat.started && !workshopChat.finished && !workshopChat.leaving) {
            const line = workshopChat.lines[workshopChat.lineIdx];
            if (line) drawSpeechBubble(line.speaker === 0 ? workshopChat.x1 : workshopChat.x2, groundY - 110, line.text);
          }
        }
        ctx.fillStyle = '#0f172a'; ctx.fillRect(WORKSHOP_WIDTH - 120, groundY - 120, 80, 120);
        ctx.strokeStyle = nearbyId === 'to_yard' ? '#fbbf24' : '#94a3b8';
        ctx.lineWidth = nearbyId === 'to_yard' ? 4 : 3;
        ctx.strokeRect(WORKSHOP_WIDTH - 120, groundY - 120, 80, 120);
        if (nearbyId === 'to_yard') drawNameTag(WORKSHOP_WIDTH - 80, groundY - 140, 'Выход на территорию ▸', true, '[E] Выйти');
      }

      function drawYard(groundY, viewW, viewTop, viewBottom) {
        const timeSec = Date.now() * 0.001;
        const skyTop = Math.min(0, viewTop);
        const sky = ctx.createLinearGradient(0, skyTop, 0, groundY);
        sky.addColorStop(0, '#0284c7'); sky.addColorStop(0.65, '#7dd3fc'); sky.addColorStop(1, '#bae6fd');
        ctx.fillStyle = sky; ctx.fillRect(-viewW, skyTop - 2, YARD_WIDTH + viewW * 2, groundY - skyTop + 3);
        drawYardCloud(260 + Math.sin(timeSec * 0.12) * 14, 78, 0.9);
        drawYardCloud(640 + Math.sin(timeSec * 0.09 + 1) * 18, 56, 1.05);
        drawYardCloud(1020 + Math.sin(timeSec * 0.1 + 2) * 12, 84, 0.85);
        drawYardCloud(1360 + Math.sin(timeSec * 0.11 + 3) * 14, 72, 0.9);
        drawYardCloud(1820 + Math.sin(timeSec * 0.1 + 4) * 16, 66, 0.95);
        const horizonY = groundY - 155;
        ctx.fillStyle = '#5c6b57'; ctx.fillRect(-viewW, horizonY + 12, YARD_WIDTH + viewW * 2, groundY - (horizonY + 12) - 12);
        const roadTop = groundY - 12, roadHeight = 148;
        ctx.fillStyle = '#3f444c'; ctx.fillRect(-viewW, roadTop, YARD_WIDTH + viewW * 2, roadHeight);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(-viewW, roadTop - 5, YARD_WIDTH + viewW * 2, 6);
        ctx.fillStyle = '#64748b'; ctx.fillRect(-viewW, roadTop + roadHeight - 2, YARD_WIDTH + viewW * 2, 7);
        ctx.fillStyle = 'rgba(248,250,252,0.78)';
        for (let rx = 30; rx < YARD_WIDTH - 30; rx += 64) ctx.fillRect(rx, roadTop + 62, 34, 5);
        ctx.fillStyle = '#334155'; ctx.fillRect(-viewW, roadTop + roadHeight + 5, YARD_WIDTH + viewW * 2, Math.max(160, viewBottom - roadTop - roadHeight));
        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;
        drawSmokingArea(groundY, timeSec, nearbyId);
        ctx.save(); ctx.translate(YARD_OFFSET_X, 0);
        drawSmokeStack(360, horizonY + 12, 165, 16, 30, timeSec);
        drawSmokeStack(560, horizonY + 12, 135, 14, 26, timeSec + 1.7);
        drawSmokeStack(955, horizonY + 12, 155, 15, 28, timeSec + 3.1);
        ctx.fillStyle = '#475569'; ctx.fillRect(210, horizonY - 42, 230, 54);
        ctx.fillStyle = '#526071'; ctx.fillRect(820, horizonY - 48, 250, 60);
        drawRailCrossing(460, groundY); drawRailCrossing(760, groundY); drawRailTrafficLight(400, groundY - 2, timeSec);
        const jdcW = 250, jdcH = 240, jdcTop = groundY - jdcH;
        ctx.fillStyle = '#475569'; ctx.fillRect(0, jdcTop, jdcW, jdcH);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(0, jdcTop - 10, jdcW + 8, 12);
        for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) { ctx.fillStyle = '#bae6fd'; ctx.fillRect(18 + col * 72, jdcTop + 26 + row * 50, 50, 30); }
        ctx.fillStyle = '#0f172a'; ctx.fillRect(62, groundY - 156, 126, 26);
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.strokeRect(62, groundY - 156, 126, 26);
        ctx.fillStyle = '#fde68a'; ctx.font = 'bold 14px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ЦЕХ ЖДЦ', 125, groundY - 138);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(85, groundY - 106, 80, 106);
        ctx.strokeStyle = nearbyId === 'to_workshop' ? '#fbbf24' : '#94a3b8'; ctx.lineWidth = nearbyId === 'to_workshop' ? 4 : 2; ctx.strokeRect(85, groundY - 106, 80, 106);
        ctx.fillStyle = '#334155'; ctx.fillRect(60, groundY - 118, 130, 12);
        if (nearbyId === 'to_workshop') drawNameTag(125, groundY - 170, '◂ Цех ЖДЦ', true, '[E] Войти');
        const offW = 260, offH = 280, offX = WORLD_WIDTH - offW, offTop = groundY - offH, doorX = WORLD_WIDTH - 130;
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(offX, offTop, offW, offH);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(offX - 6, offTop - 10, offW + 6, 12);
        for (let floor = 0; floor < 2; floor++) for (let col = 0; col < 4; col++) { ctx.fillStyle = '#0284c7'; ctx.fillRect(offX + 20 + col * 58, offTop + 26 + floor * 62, 40, 42); }
        drawRedRoofSign(doorX, offTop - 9, 34);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(offX + 22, groundY - 152, 216, 26);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.strokeRect(offX + 22, groundY - 152, 216, 26);
        ctx.fillStyle = '#e0f2fe'; ctx.font = 'bold 13px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ЗАВОДОУПРАВЛЕНИЕ', doorX, groundY - 134);
        ctx.fillStyle = '#78350f'; ctx.fillRect(doorX - 42, groundY - 108, 84, 94);
        ctx.strokeStyle = nearbyId === 'to_office' ? '#fbbf24' : '#451a03'; ctx.lineWidth = nearbyId === 'to_office' ? 4 : 2; ctx.strokeRect(doorX - 42, groundY - 108, 84, 94);
        ctx.fillStyle = '#1e3a8a'; ctx.fillRect(doorX - 62, groundY - 118, 124, 12);
        if (nearbyId === 'to_office') drawNameTag(doorX, groundY - 166, 'Заводоуправление ▸', true, '[E] Войти');
        ctx.restore();

        // СБО (БАНЯ)
        const sboW = 260, sboH = 260, sboTop = groundY - sboH;
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(SBO_BUILDING_X, sboTop, sboW, sboH);
        ctx.fillStyle = '#64748b'; ctx.fillRect(SBO_BUILDING_X - 6, sboTop - 10, sboW + 12, 12);
        ctx.fillStyle = '#0ea5e9'; ctx.fillRect(SBO_BUILDING_X, sboTop + 118, sboW, 8);
        for (let floor = 0; floor < 2; floor++) for (let col = 0; col < 4; col++) {
          const wx = SBO_BUILDING_X + 20 + col * 58, wy = sboTop + 26 + floor * 62;
          ctx.fillStyle = floor === 0 ? '#bae6fd' : '#7dd3fc'; ctx.fillRect(wx, wy, 40, 38);
          ctx.strokeStyle = '#475569'; ctx.lineWidth = 2; ctx.strokeRect(wx, wy, 40, 38);
          ctx.beginPath(); ctx.moveTo(wx + 20, wy); ctx.lineTo(wx + 20, wy + 38); ctx.stroke();
        }
        ctx.fillStyle = '#0f172a'; ctx.fillRect(SBO_BUILDING_X + 42, groundY - 152, 176, 28);
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.strokeRect(SBO_BUILDING_X + 42, groundY - 152, 176, 28);
        ctx.fillStyle = '#fde68a'; ctx.font = 'bold 14px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('СБО (БАНЯ)', SBO_DOOR_X, groundY - 133);
        ctx.fillStyle = '#334155'; ctx.fillRect(SBO_DOOR_X - 42, groundY - 108, 84, 108);
        ctx.strokeStyle = nearbyId === 'to_sbo' ? '#fbbf24' : '#94a3b8'; ctx.lineWidth = nearbyId === 'to_sbo' ? 4 : 2; ctx.strokeRect(SBO_DOOR_X - 42, groundY - 108, 84, 108);
        ctx.fillStyle = '#0284c7'; ctx.fillRect(SBO_DOOR_X - 62, groundY - 118, 124, 12);
        if (nearbyId === 'to_sbo') drawNameTag(SBO_DOOR_X, groundY - 166, 'СБО (баня)', true, '[E] Войти');

        // Кофеаппарат у заводоуправления (с очередью)
        drawVendingMachine(VENDING_MACHINE_X, groundY);
        vendingQueue.forEach((npc, idx) => {
          react(npc, npc.x, () => drawCharacter(npc.x, groundY, { facing: 1, walkPhase: npc.walkPhase, ...npc }));
          if (idx === 0 && Math.abs(npc.x - npc.targetX) <= 2) {
            const pct = Math.min(1, npc.buyTimer / npc.buyDuration);
            ctx.fillStyle = 'rgba(15,23,42,0.88)'; ctx.fillRect(npc.x - 24, groundY - 112, 48, 10);
            ctx.fillStyle = '#fbbf24'; ctx.fillRect(npc.x - 22, groundY - 110, 44 * pct, 6);
          }
        });
        leavingQueueNPCs.forEach(npc => {
          ctx.save(); ctx.globalAlpha = npc.alpha;
          react(npc, npc.x, () => drawCharacter(npc.x, groundY, { facing: npc.dir, walkPhase: npc.walkPhase, drinksCount: 1, ...npc }));
          ctx.restore();
        });
        if (nearbyId === 'vending_machine') drawNameTag(VENDING_MACHINE_X, groundY - 134, vendingQueue.length > 0 ? 'Очередь: ' + vendingQueue.length + ' чел.' : 'Кофеаппарат', true, vendingQueue.length > 0 ? '[E] Подождать' : '[E] Выбрать напиток');
      }

      function drawOffice(groundY) {
        const is2F = gameState.scene === 'office_2f', timeSec = Date.now() * 0.001;
        ctx.fillStyle = is2F ? '#2f3d52' : '#334155'; ctx.fillRect(0, 0, OFFICE_WIDTH, groundY);
        ctx.fillStyle = is2F ? '#1e293b' : '#263244'; ctx.fillRect(0, 0, OFFICE_WIDTH, groundY - 210);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(0, groundY - 12, OFFICE_WIDTH, 12);
        const floorGrad = ctx.createLinearGradient(0, groundY, 0, groundY + 180);
        floorGrad.addColorStop(0, '#475569'); floorGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = floorGrad; ctx.fillRect(0, groundY, OFFICE_WIDTH, 180);
        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;
        const doors = is2F ? OFFICE_2F_DOORS : OFFICE_1F_DOORS;
        for (const d of doors) {
          const isNear = nearbyId === d.id, isQuest = Boolean(d.isQuest && gameState.questStage === 3);
          ctx.fillStyle = d.isQuest ? '#5a3210' : '#4a2c14'; ctx.fillRect(d.x - 36, groundY - 118, 72, 118);
          ctx.strokeStyle = isNear ? '#fbbf24' : (isQuest ? '#f59e0b' : '#7c4a21'); ctx.lineWidth = isNear ? 4 : 2.5;
          ctx.strokeRect(d.x - 36, groundY - 118, 72, 118);
          ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(d.x + 22, groundY - 56, 3.5, 0, Math.PI * 2); ctx.fill();
          drawDoorPlate(d.x, groundY - 126, d.num, d.shortName, isQuest || isNear);
          if (isNear) drawNameTag(d.x, groundY - 166, d.fullName, true, '[E] Постучать / Открыть');
        }
        if (!is2F) {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(OFFICE_WIDTH / 2 - 48, groundY - 126, 96, 126);
          ctx.strokeStyle = nearbyId === 'to_yard_from_office' ? '#fbbf24' : '#38bdf8';
          ctx.lineWidth = nearbyId === 'to_yard_from_office' ? 4 : 2.5;
          ctx.strokeRect(OFFICE_WIDTH / 2 - 48, groundY - 126, 96, 126);
          drawTreeBase(TREE_X, groundY);
          sceneProps.set('office:tree', { scene: 'office', x: TREE_X, half: 40, wood: true, tree: true });
          if (!tree.fallAt || tree.restored) {
            const hurt = !tree.fallAt && propHp.get('office:tree') < 100 && (isFiring() || swing);
            drawChristmasTree(TREE_X + (hurt ? Math.random() * 3 - 1.5 : 0), groundY, timeSec);
            if (!tree.fallAt && treeInReach()) drawNameTag(TREE_X, groundY - 210, 'Ёлка', true, weapon === 'grinder' ? '[E] Пилить ёлку' : '[E] Ударить по ёлке');
          }
          if (nearbyId === 'to_yard_from_office') drawNameTag(OFFICE_WIDTH / 2, groundY - 148, 'Выход на территорию', true, '[E] Выйти');
          drawStaircase(OFFICE_WIDTH - 120, groundY, true, nearbyId === 'to_office_2f');
          if (nearbyId === 'to_office_2f') drawNameTag(OFFICE_WIDTH - 120, groundY - 180, 'Лестница на 2 этаж', true, '[E] Подняться');
        } else {
          drawStaircase(OFFICE_WIDTH / 2, groundY, false, nearbyId === 'to_office_1f');
          if (nearbyId === 'to_office_1f') drawNameTag(OFFICE_WIDTH / 2, groundY - 180, 'Лестница на 1 этаж', true, '[E] Спуститься');
        }
        if (!is2F) drawCopyStation(groundY);
        drawCourier(groundY, is2F ? 2 : 1);
        drawKickScene(groundY);
        if (!is2F && zhenyaHere && tree.pinned) {
          ctx.save(); ctx.translate(ZHENYA_X + 45, groundY - 12); ctx.rotate(-Math.PI / 2);
          drawCharacter(0, 0, {
            facing: 1, workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc', pantsColor: '#3f444c',
            longHair: '#4a3426', glasses: true, mustache: true
          });
          ctx.restore();
        } else if (!is2F && zhenyaHere) {
          react(fixedTarget('zhenya', 0).key, zhenyaX, () => drawCharacter(zhenyaX, groundY, {
            facing: courier.mode === 'copy' ? 1 : gameState.playerX >= zhenyaX ? 1 : -1, workRobe: true,
            jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc', pantsColor: '#3f444c',
            longHair: '#4a3426', glasses: true, mustache: true
          }));
          if (nearbyId === 'zhenya') drawNameTag(zhenyaX, groundY - 108, 'Женя', true, gameState.heldDrinks.length > 0 ? '[E] Угостить' : '[E] Поговорить');
          const phrase = Date.now() < zhenyaPhraseUntil ? zhenyaPhrase : courier.mode === 'wait' ? courier.waitText : '';
          if (!activeDialogue && phrase) drawSpeechBubble(zhenyaX, groundY - (courier.mode === 'copy' ? 188 : 154), phrase);
          if (courier.mode === 'copy') {
            const sec = Math.ceil(courier.left);
            drawProgressBar(zhenyaX, groundY - 168, 1 - courier.left / COPY_SEC, 'Ксерит… ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'));
          }
        }
        if (!is2F && tree.fallAt && !tree.restored) {
          const p = Math.min(1, (Date.now() - tree.fallAt) / TREE_FALL_MS);
          const lift = tree.helper && tree.helper.phase === 'tree' ? tree.helper.time / LIFT_SEC : 0;
          const k = p * p * p * (1 - lift);
          ctx.save();
          // основание отъезжает, крона поворачивается вокруг него
          ctx.translate(TREE_X + tree.dir * 45 * k, groundY - 26 * k);
          ctx.rotate(tree.dir * Math.PI / 2 * k);
          drawChristmasTree(0, 0, timeSec);
          ctx.restore();
          if (tree.pinned) drawSpeechBubble(ZHENYA_X - 60, groundY - 92, tree.cry);
          if (tree.walker) {
            ctx.save(); ctx.globalAlpha = Math.max(0, tree.walker.alpha);
            drawCharacter(tree.walker.x, groundY, {
              facing: -1, walkPhase: tree.walker.phase, workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc',
              pantsColor: '#3f444c', longHair: '#4a3426', glasses: true, mustache: true
            });
            ctx.restore();
          }
        }
        if (!is2F && tree.walker && tree.restored) {
          ctx.save(); ctx.globalAlpha = Math.max(0, tree.walker.alpha);
          drawCharacter(tree.walker.x, groundY, { facing: -1, walkPhase: tree.walker.phase, workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc', pantsColor: '#3f444c', longHair: '#4a3426', glasses: true, mustache: true });
          ctx.restore();
        }
        const npcList = is2F ? officeNPCs2F : officeNPCs1F;
        for (const npc of npcList) {
          if (npc.alpha <= 0.01) continue;
          ctx.save(); ctx.globalAlpha = npc.alpha;
          bendHelper(npc, npc.x, groundY, npc.facing, () => react(npc, npc.x, () => drawCharacter(npc.x, groundY, { facing: npc.facing, walkPhase: npc.walkPhase, jacketColor: npc.jacketColor, accentColor: npc.accentColor, pantsColor: npc.pantsColor, isOffice: true, folderColor: npc.folderColor })));
          ctx.restore();
        }
      }

      // --- ОБСТАНОВКА ЦЕХА ---
      const SLING_RULES = [
        'Перед подъёмом проверь стропы, крюки и бирку с грузоподъёмностью. Повреждённые стропы не применять.',
        'Масса груза не должна превышать грузоподъёмность стропа и крана.',
        'Угол между ветвями стропа не более 90°. Под острые кромки клади подкладки.',
        'Сначала приподними груз на 200–300 мм и убедись, что он закреплён надёжно.',
        'Не стой под грузом и не перемещай его над людьми. Сигналы крановщику подаёт один стропальщик.'
      ];
      function drawFactoryWindows(groundY) {
        for (let x = 80; x < WORKSHOP_WIDTH - 200; x += 290) {
          const y = groundY - 330, w = 180, h = 100;
          ctx.fillStyle = '#475569'; ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
          ctx.fillStyle = '#93c5fd'; ctx.fillRect(x, y, w, h); rainPane(x, y, w, h);
          ctx.strokeStyle = '#475569'; ctx.lineWidth = 3; ctx.beginPath();
          for (let i = 1; i < 6; i++) { ctx.moveTo(x + i * 30, y); ctx.lineTo(x + i * 30, y + h); }
          for (let i = 1; i < 3; i++) { ctx.moveTo(x, y + i * 33); ctx.lineTo(x + w, y + i * 33); }
          ctx.stroke();
        }
      }
      function drawLamps(groundY) {
        const lampY = groundY - 250;
        for (let x = 225; x < WORKSHOP_WIDTH - 100; x += 290) {
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, lampY); ctx.stroke();
          const glow = ctx.createLinearGradient(0, lampY, 0, groundY);
          glow.addColorStop(0, 'rgba(254,240,138,0.22)'); glow.addColorStop(1, 'rgba(254,240,138,0)');
          ctx.fillStyle = glow; ctx.beginPath(); ctx.moveTo(x - 18, lampY + 14); ctx.lineTo(x + 18, lampY + 14); ctx.lineTo(x + 80, groundY); ctx.lineTo(x - 80, groundY); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.moveTo(x - 9, lampY); ctx.lineTo(x + 9, lampY); ctx.lineTo(x + 22, lampY + 14); ctx.lineTo(x - 22, lampY + 14); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#fef08a'; ctx.fillRect(x - 16, lampY + 14, 32, 4);
        }
      }
      // --- МОЛОТОК И ЗОМБИ ---
      // type: melee — удар, stream — пока держишь, shot — выстрел
      const WEAPONS = {
        hammer:   { name: 'Молоток', price: 0, kills: 0, type: 'melee', dmg: 25, cd: 0.45, range: 60, desc: 'Быстрый, но слабый. Одна цель. Лежит на столах в цеху.' },
        wrench:   { name: 'Разводной ключ', price: 60, kills: 0, type: 'melee', dmg: 35, cd: 0.55, range: 65, stun: 0.25, desc: 'С шансом 25% оглушает на 1,2 с.' },
        grinder:  { name: 'Торцовочная пила', price: 300, kills: 20, type: 'stream', dmg: 60, range: 70, ammo: 12, desc: 'Тяните ручку на себя (держите атаку): диск пилит. Аккумулятора хватает на 12 с.' },
        sledge:   { name: 'Кувалда', price: 350, kills: 20, type: 'melee', dmg: 100, cd: 1.4, range: 95, all: true, push: 40, desc: 'Три тяжёлых удара. Хоккейный замах точно в голову убивает сразу.' },
        flamer:   { name: 'Самодельный огнемёт', price: 600, kills: 50, type: 'stream', dmg: 25, range: 190, burn: 14, all: true, ammo: 8, color: '#f97316', desc: 'На бензине. Жжёт всю толпу впереди. Бака хватает на 8 с.' }
      };
      WEAPONS.shotgun = { name: 'Двустволка', price: 100, kills: 0, type: 'gun', dmg: 130, cd: 0.35, range: 420, ammo: 20, desc: 'Два патрона, огромный урон вблизи. [R] перезарядка.' };
      const ZOMBIE_HP = 100;
      // Свои звуки: впишите сюда путь к файлу или data:-ссылку вместо null
      const SHOTGUN_FILES = { open: null, shell: null, close: null, shot: null };
      let shells = 2, reload = null, flash = 0;
      function gunSound(kind) {
        if (SHOTGUN_FILES[kind]) { new Audio(SHOTGUN_FILES[kind]).play().catch(() => {}); return; }
        ensureAudio(); if (!audioCtx) return;
        const burst = (at, dur, freq, vol, type = 'bandpass') => {
          const n = Math.floor(audioCtx.sampleRate * dur), buf = audioCtx.createBuffer(1, n, audioCtx.sampleRate), d = buf.getChannelData(0);
          for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
          const src = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
          src.buffer = buf; f.type = type; f.frequency.value = freq; g.gain.value = vol;
          src.connect(f); f.connect(g); g.connect(audioCtx.destination); src.start(audioCtx.currentTime + at);
        };
        if (kind === 'shot') { burst(0, .5, 900, 1.2, 'lowpass'); burst(0, .08, 3000, .7); burst(.03, .7, 220, 1, 'lowpass'); }
        if (kind === 'open') { burst(0, .04, 2500, .8); burst(.13, .09, 900, .7); }
        if (kind === 'shell') { burst(0, .09, 700, .6); burst(.09, .04, 1800, .7); }
        if (kind === 'close') { burst(0, .06, 1200, .9); burst(.05, .05, 3200, .8); }
      }
      function startReload() {
        if (weapon !== 'shotgun' || reload || shells >= Math.min(2, ammo.shotgun)) return;
        reload = { t: .5, closing: false, ins: false }; gunSound('open');
      }
      function updateReload(dt) {
        flash = Math.max(0, flash - dt);
        if (weapon !== 'shotgun') { reload = null; return; }
        shells = Math.min(shells, ammo.shotgun);
        if (!reload || (reload.t -= dt) > 0) return;
        if (reload.closing) reload = null;
        else if (shells < Math.min(2, ammo.shotgun)) { shells++; gunSound('shell'); reload.t = .55; reload.ins = true; }
        else { reload.closing = true; reload.t = .35; gunSound('close'); }
      }
      function shoot() {
        if (reload || hammerWait > 0) return;
        if (!ammo.shotgun) { showToast('Патронов нет. Пополните у кладовщика'); return; }
        if (!shells) { startReload(); return; }
        const z = zombiesAhead()[0];
        shells--; ammo.shotgun--; hammerWait = WEAPONS.shotgun.cd; flash = .09; gunSound('shot');
        if (z) {
          const dist = Math.hypot(z.x - gameState.playerX, (z.d || 0) - (gameState.depth || 0));
          damageZombie(z, WEAPONS.shotgun.dmg * (1 - .6 * dist / 420));
          z.hit = .3; z.vx = (z.x >= gameState.playerX ? 1 : -1) * 260;
        }
        if (!shells && ammo.shotgun) { startReload(); if (reload) reload.t += .35; }
      }
      addEventListener('keydown', e => { if (e.code === 'KeyR' && !e.repeat) startReload(); });
      let hammerFrom = null, weapon = null, hammerWait = 0, zombies = [];
      let zombieKills = 0, boostTime = 0, firing = 0, nailTrace = 0, shopSel = 'wrench';
      const owned = new Set(), ammo = {};
      let swing = null, lastAnim = '', sawPull = 0, sawSpin = 0, sawNode = null, kbTime = 0;
      const sceneProps = new Map(), broken = new Set(), propHp = new Map();
      // кадры: [доля времени, рука x, рука y, угол вверх, длина (минус — за спиной)]
      const ANIMS = {
        hookR: [[0,15,-46,65,1],[0.3,-6,-58,8,-1],[0.6,24,-56,0,1.1],[0.8,14,-52,-10,0.4],[1,15,-46,65,1]],
        hookL: [[0,15,-46,65,1],[0.3,4,-52,15,-0.45],[0.6,27,-50,5,1.1],[0.8,8,-56,20,-1],[1,15,-46,65,1]],
        down:  [[0,15,-46,65,1],[0.4,4,-72,45,1],[0.6,25,-52,0,1],[0.8,24,-50,0,1],[1,15,-46,65,1]],
        slam:  [[0,12,-44,60,1],[0.45,-4,-78,140,1],[0.65,20,-44,-55,1],[0.85,20,-44,-55,1],[1,12,-44,60,1]],
        hockey:[[0,12,-44,60,1],[0.35,-10,-50,215,1],[0.5,10,-38,272,1],[0.65,24,-56,400,1],[0.8,14,-70,460,1],[1,12,-44,420,1]],
        spin:  [[0,12,-48,0,1],[0.25,10,-52,0,0.2],[0.45,14,-52,0,-1],[0.65,24,-54,0,1.1],[0.85,22,-52,0,1],[1,12,-44,60,1]]
      };

      function pose(anim, p) {
        const k = ANIMS[anim];
        let i = 1; while (i < k.length - 1 && k[i][0] < p) i++;
        const a = k[i - 1], b = k[i], t = Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0])));
        return a.map((v, j) => v + (b[j] - v) * t);
      }
      // разворот корпуса во время удара с разворота
      const spinFacing = () => swing && swing.anim === 'spin' && swing.t / swing.dur < 0.55 && Math.cos(swing.t / swing.dur / 0.55 * Math.PI * 2) < 0 ? -1 : 1;

      SFX_DATA.saw = 'sound/saw.mp3';
      SFX_DATA.wood1 = 'sound/wood1.mp3';
      SFX_DATA.wood2 = 'sound/wood2.mp3';
      let woodTurn = 0;
      function playWood() { // два звука по очереди
        const buf = sfxBuffers[woodTurn++ % 2 ? 'wood2' : 'wood1'];
        if (!audioCtx || !buf) return;
        const src = audioCtx.createBufferSource();
        src.buffer = buf; src.connect(audioCtx.destination); src.start();
      }

      function sawSound(on) {
        if (on && !sawNode && audioCtx && sfxBuffers.saw) {
          sawNode = audioCtx.createBufferSource();
          Object.assign(sawNode, { buffer: sfxBuffers.saw, loop: true, loopStart: 0.65, loopEnd: 2.45 });
          sawNode.connect(audioCtx.destination); sawNode.start();
        } else if (!on && sawNode) {
          sawNode.stop(); sawNode = null;
          const tail = audioCtx.createBufferSource(); tail.buffer = sfxBuffers.saw; tail.connect(audioCtx.destination); tail.start(0, 2.75);
        }
      }

      function spawnZombies() {
        const w = sceneWidth(gameState.scene), px = gameState.playerX;
        for (let i = 0; i < 5; i++) {
          const side = i % 2 ? -1 : 1;
          let x = px + side * (220 + Math.random() * 200);
          if (x < 40 || x > w - 40) x = px - side * (220 + Math.random() * 200);
          zombies.push({ scene: gameState.scene, x: Math.max(40, Math.min(w - 40, x)), hp: ZOMBIE_HP, woman: Math.random() < 0.5,
            speed: 78 + Math.random() * 20, vx: 0, vz: 0, air: 0, phase: Math.random() * 6, d: (Math.random() - .5) * 1400, dir: 1, hit: 0, dead: 0, stun: 0, burn: 0, burnDps: 0, zombie: true });
        }
      }

      let b3Active = false, lock = null;
      const angleTo = z => Math.atan2((z.d || 0) - (gameState.depth || 0), z.x - gameState.playerX);
      const angleGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
      const distTo = z => Math.hypot(z.x - gameState.playerX, (z.d || 0) - (gameState.depth || 0));
      function arenaX(z, x) {
        const w = sceneWidth(z.scene);
        return b3Active ? Math.max(w / 2 - 900, Math.min(w / 2 + 900, x)) : Math.max(30, Math.min(w - 30, x));
      }
      function zombiesAhead() {
        if (b3Active) {
          const w = WEAPONS[weapon], aim = lock ? angleTo(lock) : gameState.heading || 0, cone = w && w.type === 'gun' ? .35 : 1;
          const exact = !touch && w && w.type === 'gun', onSight = z => { const y = 1.65 + Math.tan(pitch) * distTo(z) / 50; return angleGap(angleTo(z), aim) < Math.atan2(28, distTo(z)) && y > -.1 && y < 2.2; };
          return zombies.filter(z => z.scene === gameState.scene && z.hp > 0 && distTo(z) <= (w ? w.range : 0) && (exact ? onSight(z) : distTo(z) < 36 || angleGap(angleTo(z), aim) < cone))
            .sort((a, b) => (b === lock) - (a === lock) || distTo(a) - distTo(b));
        }
        const range = weapon ? WEAPONS[weapon].range : 0;
        const d = z => (z.x - gameState.playerX) * gameState.facing;
        return zombies.filter(z => z.scene === gameState.scene && z.hp > 0 && d(z) > -10 && d(z) <= range && Math.abs((z.d || 0) - (gameState.depth || 0)) <= 45).sort((a, b) => d(a) - d(b));
      }
      const zombieInRange = () => zombiesAhead()[0];

      function damageZombie(z, dmg) {
        if (z.hp <= 0) return;
        z.hp -= dmg;
        if (z.hp <= 0) zombieKills++;
      }

      function canAttack() {
        if (!weapon || heldExt || activeDialogue || gameState.modalOpen || isTransitioning || gameState.isPlayerShowering) return false;
        // у ёлки Иванна сама поворачивается к ней лицом
        if (gameState.scene === 'office' && !tree.fallAt && treeInReach()) gameState.facing = TREE_X >= gameState.playerX ? 1 : -1;
        const near = getNearbyInteractable();
        return !!zombieInRange() || !near || (near.id !== 'storekeeper' && propsAhead().length > 0);
      }

      function attack() {
        loadSfx(); ensureAudio();
        const w = WEAPONS[weapon];
        if (w.scene && w.scene !== gameState.scene) { showToast('Шланг достаёт только по цеху'); return; }
        if (w.ammo && !ammo[weapon]) { showToast('Пусто. Пополните у кладовщика'); return; }
        gameState.isSitting = false;
        if (w.type === 'gun') { shoot(); return; }
        if (w.type === 'stream') { loadSfx(); ensureAudio(); sprayHeldDown = true; firing = 0.25; return; }
        if (hammerWait > 0) return;
        hammerWait = w.cd;
        const names = (weapon === 'sledge' ? ['slam', 'hockey', 'spin'] : ['hookR', 'hookL', 'down']).filter(n => n !== lastAnim);
        lastAnim = names[Math.floor(Math.random() * names.length)];
        swing = { anim: lastAnim, id: weapon, t: 0, dur: weapon === 'sledge' ? 1.1 : w.cd * 0.93, done: false };
      }

      function updateSwing(dt) {
        sawPull += ((isFiring() ? 1 : 0) - sawPull) * Math.min(1, dt * 14);
        sawSpin += dt * (isFiring() ? 30 : 0);
        if (!swing) return;
        if (swing.id !== weapon) { swing = null; return; }
        swing.t += dt;
        const w = WEAPONS[weapon];
        if (!swing.done && swing.t / swing.dur >= 0.6) {
          swing.done = true;
          if (weapon === 'sledge') damageProps(w.dmg);
          const list = zombiesAhead();
          (w.all ? list : list.slice(0, 1)).forEach(z => {
            let dmg = w.dmg;
            if (swing.anim === 'hockey') {
              const d = Math.abs(z.x - gameState.playerX);
              if (d >= 50) { dmg = ZOMBIE_HP; showToast('В голову!'); } else dmg = 60;
            }
            damageZombie(z, dmg); z.hit = 0.25; knock(z, { hammer: 200, wrench: 300, sledge: 650 }[weapon]);
            if (w.stun && Math.random() < w.stun) z.stun = 1.2;
          });
        }
        if (swing.t >= swing.dur) swing = null;
      }

      function knock(z, v) {
        z.vx = gameState.facing * v;
        if (v > 100) z.vz = v * 0.4; // подскок, как в Террарии
      }

      function propsAhead() {
        if (weapon !== 'grinder' && weapon !== 'sledge') return [];
        const range = WEAPONS[weapon].range;
        return [...sceneProps.entries()].filter(([key, o]) => {
          const d = (o.x - gameState.playerX) * gameState.facing;
          return o.scene === gameState.scene && !broken.has(key) && (weapon === 'grinder' || o.wood) && d > -o.half && d - o.half <= range;
        });
      }

      function damageProps(dmg) {
        propsAhead().forEach(([key, o]) => {
          const hp = (propHp.has(key) ? propHp.get(key) : 100) - (o.tree && weapon === 'sledge' ? 34 : dmg);
          propHp.set(key, hp);
          // ёлка падает в сторону от Иванны
          if (o.tree) { if (hp <= 0) fellTree(gameState.playerX >= TREE_X ? -1 : 1); return; }
          if (hp <= 0) { broken.add(key); if (o.wood) playWood(); }
        });
      }

      // предмет, который можно сломать: пока цел — рисуется как обычно, потом обломки
      function prop(x, y, half, wood, color, draw) {
        const key = gameState.scene + ':' + Math.round(x);
        sceneProps.set(key, { scene: gameState.scene, x, half, wood });
        if (broken.has(key)) {
          ctx.fillStyle = color;
          [[-0.8, -8, 0.25], [-0.2, -5, -0.15], [0.45, -9, -0.5], [0.1, -13, 0.6]].forEach(([dx, dy, a]) => {
            ctx.save(); ctx.translate(x + dx * half, y + dy); ctx.rotate(a); ctx.fillRect(-half * 0.45, -3, half * 0.9, 7); ctx.restore();
          });
          return;
        }
        const hurt = propHp.has(key) && propHp.get(key) < 100;
        ctx.save();
        if (hurt && (isFiring() || swing)) ctx.translate(Math.random() * 3 - 1.5, 0);
        draw();
        ctx.restore();
      }

      function updateStream(dt) {
        if (!firing) return;
        const w = weapon && WEAPONS[weapon];
        firing -= dt;
        const off = !w || w.type !== 'stream' || heldExt || (w.scene && w.scene !== gameState.scene) || (w.ammo && !ammo[weapon]);
        if (off || (!sprayHeldDown && firing <= 0)) { firing = 0; return; }
        if (w.ammo) ammo[weapon] = Math.max(0, ammo[weapon] - dt);
        const list = zombiesAhead();
        kbTime -= dt;
        const pulse = kbTime <= 0;
        if (pulse) kbTime = 0.25;
        if (weapon === 'grinder') damageProps(w.dmg * dt);
        (w.all ? list : list.slice(0, 1)).forEach(z => {
          if (pulse) knock(z, weapon === 'flamer' ? 30 : 70);
          if (w.dmg) { damageZombie(z, w.dmg * dt); z.hit = 0.05; }
          if (w.burn) { z.burn = 4; z.burnDps = w.burn; }
          if (w.push) z.x = Math.min(sceneWidth(z.scene) - 30, Math.max(30, z.x + gameState.facing * w.push * dt));
        });
      }
      const isFiring = () => firing !== 0 && weapon && WEAPONS[weapon].type === 'stream';

      // смена оружия: Q или кнопка на экране
      function cycleWeapon() {
        if (gameState.modalOpen || activeDialogue) return;
        if (heldExt) { showToast('Сначала поставьте огнетушитель'); return; }
        const list = [null, ...(hammerFrom !== null ? ['hammer'] : []), ...owned];
        weapon = list[(list.indexOf(weapon) + 1) % list.length];
        firing = 0;
      }

      function toggleHammer(bench) {
        if (hammerFrom !== null) { hammerFrom = null; if (weapon === 'hammer') weapon = null; return; }
        if (heldExt || gameState.heldDrinks.length) { startDialogue([{ speaker: 'Иванна', text: 'Сначала освободите руки!' }]); return; }
        hammerFrom = bench; weapon = 'hammer';
      }

      // --- МАГАЗИН КЛАДОВЩИКА ---
      const shopBox = document.createElement('div');
      shopBox.style.cssText = 'position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(2,6,23,.75);padding:10px;color:#f1f5f9';
      document.body.appendChild(shopBox);
      const weaponBtn = document.createElement('button');
      weaponBtn.style.cssText = 'position:fixed;left:12px;top:142px;z-index:30;padding:8px 10px;border-radius:10px;border:2px solid #f59e0b;background:#0f172a;color:#fff;font-size:12px;display:none';
      weaponBtn.addEventListener('click', () => { weaponBtn.blur(); cycleWeapon(); });
      document.body.appendChild(weaponBtn);

      const TEST_UNLOCK_WEAPONS = true; // ВРЕМЕННО для теста: поставить false, чтобы вернуть замки и цены

      function openShop() { gameState.modalOpen = true; shopBox.style.display = 'flex'; renderShop(); }
      function closeShop() { gameState.modalOpen = false; shopBox.style.display = 'none'; }

      function renderShop() {
        const w = WEAPONS[shopSel], locked = !TEST_UNLOCK_WEAPONS && zombieKills < w.kills, have = owned.has(shopSel);
        const items = Object.entries(WEAPONS).filter(([id]) => id !== 'hammer').map(([id, x]) =>
          `<button data-id="${id}" style="display:block;width:100%;text-align:left;padding:8px;margin-bottom:4px;border-radius:8px;background:${id === shopSel ? '#b45309' : '#1e293b'}">${!TEST_UNLOCK_WEAPONS && zombieKills < x.kills ? '🔒 ' : owned.has(id) ? '✅ ' : ''}${x.name}</button>`).join('');
        const rate = w.type === 'stream' ? 'непрерывно' : 'раз в ' + w.cd + ' с';
        const full = have && w.ammo && ammo[shopSel] >= w.ammo;
        const refill = Math.round(w.price * 0.2);
        const label = locked ? 'Нужно убить зомби: ' + zombieKills + '/' + w.kills
          : !have ? 'Купить за ' + w.price : w.ammo && !full ? 'Пополнить за ' + refill : 'Взять в руки';
        shopBox.innerHTML = `<div style="width:min(640px,100%);max-height:90vh;display:flex;flex-direction:column;background:#0f172a;border:2px solid #f59e0b;border-radius:14px;padding:12px;font-size:13px">
          <div style="display:flex;justify-content:space-between;margin-bottom:8px"><b>Склад ЖДЦ. Монеты: ${gameState.coins}. Убито зомби: ${zombieKills}</b><button data-act="close">✕</button></div>
          <div style="display:flex;gap:10px;min-height:0">
            <div style="width:45%;overflow-y:auto">${items}</div>
            <div style="flex:1;display:flex;flex-direction:column;overflow-y:auto">
              <b style="font-size:16px">${w.name}</b><p style="margin:6px 0">${w.desc}</p>
              <p>Урон: ${w.dmg}${w.type === 'stream' ? ' в секунду' : ''}<br>Скорость: ${rate}<br>Дальность: ${w.range}<br>Цели: ${w.all ? 'все в зоне' : 'одна'}${have && w.ammo ? '<br>Запас: ' + Math.ceil(ammo[shopSel]) + ' из ' + w.ammo : ''}</p>
              <button data-act="buy" style="margin-top:auto;align-self:flex-end;padding:10px 14px;border-radius:10px;background:${locked ? '#475569' : '#16a34a'};font-weight:bold">${label}</button>
            </div></div></div>`;
      }

      shopBox.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.id) { shopSel = b.dataset.id; renderShop(); return; }
        if (b.dataset.act === 'close') { closeShop(); return; }
        const w = WEAPONS[shopSel], have = owned.has(shopSel);
        if (!TEST_UNLOCK_WEAPONS && zombieKills < w.kills) return;
        const refill = have && w.ammo && ammo[shopSel] < w.ammo;
        if (have && !refill) {
          if (heldExt) { showToast('Сначала поставьте огнетушитель'); return; }
          weapon = shopSel; closeShop(); return;
        }
        const cost = TEST_UNLOCK_WEAPONS ? 0 : refill ? Math.round(w.price * 0.2) : w.price;
        if (gameState.coins < cost) { showToast('Не хватает монет'); return; }
        takeCoins(cost); owned.add(shopSel);
        if (w.ammo) ammo[shopSel] = w.ammo;
        renderShop();
      });

      function updateZombies(dt) {
        weaponBtn.style.display = hammerFrom !== null || owned.size ? '' : 'none';
        const label = '🔧 ' + (weapon ? WEAPONS[weapon].name + (WEAPONS[weapon].ammo ? ' · ' + (weapon === 'shotgun' ? shells + '/' + (ammo.shotgun - shells) : Math.ceil(ammo[weapon])) : '') : 'Без оружия') + ' [Q]';
        if (weaponBtn.textContent !== label) weaponBtn.textContent = label;
        if (activeDialogue || gameState.modalOpen || isTransitioning) { firing = 0; sawSound(false); return; }
        hammerWait = Math.max(0, hammerWait - dt);
        boostTime = Math.max(0, boostTime - dt);
        nailTrace = Math.max(0, nailTrace - dt);
        updateStream(dt);
        updateSwing(dt);
        updateReload(dt);
        sawSound(isFiring() && weapon === 'grinder');
        zombies.forEach(z => {
          if (z.scene !== gameState.scene) return;
          if (z.hp <= 0) { z.dead += dt; return; }
          z.hit = Math.max(0, z.hit - dt);
          if (z.burn > 0) { z.burn -= dt; damageZombie(z, z.burnDps * dt); }
          z.x = arenaX(z, z.x + z.vx * dt);
          z.vx *= Math.exp(-7 * dt);
          z.air = Math.max(0, z.air + z.vz * dt);
          z.vz = z.air > 0 ? z.vz - 900 * dt : Math.max(0, z.vz);
          if (z.air > 0 || Math.abs(z.vx) > 40) return;
          if (z.stun > 0) { z.stun -= dt; return; }
          if (foamOnNpc.has(z)) { // ослеплён пеной: бредёт наугад
            z.phase += dt * 4;
            z.dir = Math.sin(z.phase * 0.35) > 0 ? 1 : -1;
            z.x = arenaX(z, z.x + z.dir * 14 * dt);
            return;
          }
          const d = gameState.playerX - z.x;
          z.dir = d >= 0 ? 1 : -1;
          const dd = (gameState.depth || 0) - (z.d || 0), dist = Math.hypot(d, dd);
          if (b3Active) {
            if (z.wind > 0) { z.wind -= dt; if (z.wind <= 0) { if (dist < 60) hurt(10); z.cd = 1.2; } return; }
            z.cd = Math.max(0, (z.cd || 0) - dt);
            if (dist <= 45 && !z.cd && !z.hit) { z.wind = .55; return; }
          }
          if (dist > 34 && !z.hit) {
            // рывками, приволакивая ногу
            z.phase += dt * 8;
            const go = z.speed * (0.35 + Math.abs(Math.sin(z.phase))) * dt;
            z.x += d / dist * go; z.d = (z.d || 0) + dd / dist * go;
          }
        });
        zombies = zombies.filter(z => z.dead < 1.5);
      }

      function drawZombies(groundY) {
        zombies.forEach(z => {
          if (z.scene !== gameState.scene) return;
          react(z, z.x, () => {
            ctx.save();
            ctx.translate(z.x, groundY - z.air);
            ctx.rotate(z.dir * (z.hp > 0 ? 0.13 + Math.sin(z.phase) * 0.07 : -Math.min(1, z.dead * 3) * 1.55));
            ctx.globalAlpha = Math.max(0, Math.min(1, (1.5 - z.dead) * 2));
            drawCharacter(0, 0, { facing: z.dir, walkPhase: z.phase || 0.1, helmetColor: '#dc2626', jacketColor: z.hit ? '#fecaca' : '#4d5b45',
              accentColor: '#78350f', pantsColor: '#2f3326', longHair: z.woman ? '#1c1917' : null, mustache: false });
            // вытянутые вперёд руки и горящие глаза
            const a = Math.sin(z.phase * 1.3) * 3;
            ctx.fillStyle = '#4d5b45'; ctx.fillRect(z.dir > 0 ? 2 : -24, -58 + a, 22, 6); ctx.fillRect(z.dir > 0 ? 0 : -20, -50 - a, 20, 6);
            ctx.fillStyle = '#86a873'; ctx.fillRect(z.dir > 0 ? 24 : -30, -59 + a, 6, 8); ctx.fillRect(z.dir > 0 ? 20 : -26, -51 - a, 6, 8);
            ctx.fillStyle = '#bef264'; ctx.fillRect(z.dir * 3 - 1, -80, 3, 3); ctx.fillRect(z.dir * 8 - 1, -80, 3, 3);
            ctx.restore();
          });
          if (z.hp > 0 && z.burn > 0) { for (let i = 0; i < 14; i++) {
              ctx.fillStyle = i % 3 ? 'rgba(249,115,22,.8)' : 'rgba(253,224,71,.9)';
              ctx.beginPath(); ctx.arc(z.x + (Math.random() - 0.5) * 24, groundY - z.air - 12 - Math.random() * 76, 2 + Math.random() * 4, 0, 7); ctx.fill();
            } }
          if (z.hp > 0 && z.stun > 0) { ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💫', z.x, groundY - 112); }
          if (z.hp > 0 && z.hp < ZOMBIE_HP) {
            ctx.fillStyle = '#111827'; ctx.fillRect(z.x - 18, groundY - 108, 36, 5);
            ctx.fillStyle = '#ef4444'; ctx.fillRect(z.x - 17, groundY - 107, 34 * z.hp / ZOMBIE_HP, 3);
          }
        });
      }

      function drawArm(sx, sy, hx, hy) {
        ctx.lineCap = 'round'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + hx) / 2 - 3, (sy + hy) / 2 + 7, hx, hy); ctx.stroke();
        ctx.strokeStyle = '#4b5563'; ctx.lineWidth = 6; ctx.stroke();
        ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(hx, hy, 3.5, 0, 7); ctx.fill();
      }

      function drawSaw() {
        const disc = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
        const box = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
        // диск с зубьями, без защитного кожуха
        ctx.save(); ctx.translate(38, -40); ctx.rotate(sawSpin);
        ctx.fillStyle = '#94a3b8'; ctx.beginPath();
        for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = i % 2 ? 16 : 19; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.fill(); disc(0, 0, 14, '#cbd5e1');
        ctx.fillStyle = '#64748b'; ctx.fillRect(-11, -1, 7, 2); ctx.fillRect(4, -1, 7, 2);
        ctx.restore();
        box(10, -38, 18, 17, 5, '#111827');                  // мешок для опилок
        box(9, -51, 25, 15, 7, '#dc2626'); disc(16, -43.5, 6, '#1f2937'); disc(16, -43.5, 2.5, '#475569'); // мотор
        disc(38, -40, 4.5, '#111827');
        // ручка: при атаке тянется на себя
        ctx.save(); ctx.translate(38, -40); ctx.rotate(-0.75 * sawPull);
        ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(4, -20); ctx.stroke();
        box(-6, -28, 18, 9, 4, '#dc2626'); box(-3, -26, 11, 5, 2, '#111827');
        ctx.restore();
        const a = -0.75 * sawPull;
        drawArm(3, -57, 38 + Math.cos(a) * 2 - Math.sin(a) * -24, -40 + Math.sin(a) * 2 + Math.cos(a) * -24);
      }

      function drawHeldHammer(groundY) {
        if (!weapon || heldExt) return;
        const dir = gameState.facing * spinFacing();
        ctx.save();
        ctx.translate(gameState.playerX, groundY + (gameState.isSitting ? 12 : 0));
        ctx.scale(dir, 1);
        if (weapon === 'shotgun') {
          ctx.fillStyle = '#7c4a21'; ctx.beginPath(); ctx.moveTo(-8, -50); ctx.lineTo(14, -52); ctx.lineTo(14, -45); ctx.lineTo(-8, -39); ctx.fill();
          ctx.save(); ctx.translate(14, -49); ctx.rotate(reload ? 0.6 : 0); // при перезарядке ствол переломлен
          ctx.fillStyle = '#7c4a21'; ctx.fillRect(2, 0, 13, 4);
          ctx.fillStyle = '#1f2937'; ctx.fillRect(0, -4, 34, 3); ctx.fillRect(0, -1, 34, 2);
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(0, -2, 34, 1);
          if (flash > 0) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.moveTo(34, -2); ctx.lineTo(52, -11); ctx.lineTo(47, -2); ctx.lineTo(54, 6); ctx.fill(); }
          ctx.restore();
          drawArm(3, -57, 13, -45);
        } else if (weapon === 'grinder') {
          if (isFiring()) ctx.translate(Math.random() - 0.5, Math.random() - 0.5);
          drawSaw();
          if (isFiring()) { ctx.fillStyle = '#fbbf24'; for (let i = 0; i < 18; i++) ctx.fillRect(44 + Math.random() * 22, -30 + Math.random() * 24, 3, 1.5); }
        } else if (weapon === 'flamer') {
          ctx.fillStyle = '#b91c1c'; ctx.fillRect(-4, -48, 13, 20);
          ctx.fillStyle = '#334155'; ctx.fillRect(10, -48, 34, 7);
          drawArm(3, -57, 18, -43);
          if (isFiring()) for (let i = 0; i < 130; i++) {
            const t = Math.random();
            ctx.fillStyle = i % 4 === 0 ? '#fef08a' : i % 4 === 1 ? '#ef4444' : '#f97316';
            ctx.beginPath(); ctx.arc(45 + t * 160, -45 + t * t * 7 + (Math.random() - 0.5) * (2 + 7 * t), 1.5 + 2.2 * t, 0, 7); ctx.fill();
          }
        } else {
          const big = weapon === 'sledge', p = swing ? swing.t / swing.dur : 0;
          const [, hx, hy, deg, len] = swing ? pose(swing.anim, p) : [0, big ? 12 : 15, big ? -44 : -46, big ? 60 : 65, 1];
          const L = big ? 42 : 22;
          if (swing && p > 0.35 && p < 0.72) { // след удара
            for (let i = 1; i <= 5; i++) {
              const q = pose(swing.anim, p - i * 0.035), r = q[3] * Math.PI / 180;
              ctx.fillStyle = 'rgba(226,232,240,' + (0.45 - i * 0.07) + ')';
              ctx.beginPath(); ctx.arc(q[1] + Math.cos(r) * L * q[4], q[2] - Math.sin(r) * L, big ? 8 : 5, 0, 7); ctx.fill();
            }
          }
          if (swing && swing.anim === 'slam' && p > 0.63 && p < 0.9) {
            ctx.fillStyle = 'rgba(161,161,170,.7)';
            for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.arc(46 + i * 9 * (p * 2 - 0.9), -4 - Math.abs(i % 2) * 5, 5, 0, 7); ctx.fill(); }
          }
          const r = deg * Math.PI / 180, ex = hx + Math.cos(r) * L * len, ey = hy - Math.sin(r) * L;
          ctx.lineCap = 'round'; ctx.strokeStyle = weapon === 'wrench' ? '#cbd5e1' : '#a16207'; ctx.lineWidth = big ? 5 : 4;
          ctx.beginPath(); ctx.moveTo(hx - (ex - hx) * 0.2, hy - (ey - hy) * 0.2); ctx.lineTo(ex, ey); ctx.stroke();
          ctx.save(); ctx.translate(ex, ey); ctx.rotate(Math.atan2(ey - hy, ex - hx));
          if (weapon === 'wrench') { ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-2, -7, 10, 5); ctx.fillRect(-2, 2, 10, 5); ctx.fillRect(-5, -7, 6, 14); }
          else { ctx.fillStyle = big ? '#475569' : '#94a3b8'; ctx.fillRect(-(big ? 8 : 4), -(big ? 14 : 8), big ? 16 : 8, big ? 28 : 17); }
          ctx.restore();
          drawArm(3, -57, hx, hy);
        }
        ctx.restore();
      }

      function drawWorkbench(x, groundY) {
        prop(x + 30, groundY, 55, true, '#a16207', () => paintWorkbench(x, groundY));
        const id = x < 2000 ? 'bench_1' : 'bench_2';
        if (broken.has(gameState.scene + ':' + (x + 30)) && hammerFrom !== id) { ctx.fillStyle = '#94a3b8'; ctx.fillRect(x + 50, groundY - 6, 8, 6); ctx.fillStyle = '#a16207'; ctx.fillRect(x + 30, groundY - 4, 20, 4); }
      }
      function paintWorkbench(x, groundY) {
        ctx.fillStyle = '#334155'; ctx.fillRect(x - 56, groundY - 40, 7, 40); ctx.fillRect(x + 49, groundY - 40, 7, 40); ctx.fillRect(x - 52, groundY - 16, 104, 5);
        ctx.fillStyle = '#92400e'; ctx.fillRect(x - 62, groundY - 48, 124, 9);
        // тиски, ящик с инструментом, молоток
        ctx.fillStyle = '#64748b'; ctx.fillRect(x - 48, groundY - 62, 20, 14); ctx.fillRect(x - 41, groundY - 70, 6, 8);
        ctx.fillStyle = '#dc2626'; ctx.fillRect(x - 8, groundY - 64, 34, 16); ctx.fillStyle = '#0f172a'; ctx.fillRect(x + 1, groundY - 68, 16, 4);
        if (hammerFrom !== (x < 2000 ? 'bench_1' : 'bench_2')) {
          ctx.fillStyle = '#a16207'; ctx.fillRect(x + 34, groundY - 53, 20, 4); ctx.fillStyle = '#94a3b8'; ctx.fillRect(x + 50, groundY - 58, 8, 10);
        }
      }
      function drawBarrel(x, groundY, color) {
        prop(x, groundY, 17, false, color, () => paintBarrel(x, groundY, color));
      }
      function paintBarrel(x, groundY, color) {
        ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - 17, groundY - 52, 34, 52, 5); ctx.fill();
        ctx.fillStyle = 'rgba(15,23,42,0.45)'; ctx.fillRect(x - 18, groundY - 40, 36, 4); ctx.fillRect(x - 18, groundY - 16, 36, 4);
        ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x - 11, groundY - 50, 5, 48);
      }
      function drawSlingStand(x, groundY, isNear) {
        const w = 176, top = groundY - 170;
        ctx.fillStyle = '#475569'; ctx.fillRect(x - 70, groundY - 46, 7, 46); ctx.fillRect(x + 63, groundY - 46, 7, 46);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(x - w / 2, top, w, 126);
        ctx.strokeStyle = isNear ? '#fbbf24' : '#1d4ed8'; ctx.lineWidth = 4; ctx.strokeRect(x - w / 2, top, w, 126);
        ctx.fillStyle = '#1d4ed8'; ctx.fillRect(x - w / 2, top, w, 20);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('СХЕМЫ СТРОПОВКИ', x, top + 14);
        // три схемы: крюк, стропы, груз
        [-56, 0, 56].forEach((dx, i) => {
          const cx = x + dx;
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5; ctx.beginPath();
          ctx.arc(cx, top + 30, 3, 0, Math.PI * 1.5);
          const half = [20, 14, 8][i];
          ctx.moveTo(cx, top + 34); ctx.lineTo(cx - half, top + 54); ctx.moveTo(cx, top + 34); ctx.lineTo(cx + half, top + 54); ctx.stroke();
          ctx.fillStyle = '#b45309'; ctx.fillRect(cx - 22, top + 54, 44, 12);
        });
        ctx.fillStyle = '#0f172a'; ctx.font = '600 9px Inter, sans-serif';
        ['• Проверь стропы до подъёма', '• Угол ветвей не более 90°', '• Сигналит один стропальщик'].forEach((t, i) => ctx.fillText(t, x, top + 82 + i * 12, w - 12));
        ctx.fillStyle = '#dc2626'; ctx.font = 'bold 10px Inter, sans-serif';
        ctx.fillText('НЕ СТОЙ ПОД ГРУЗОМ!', x, top + 121);
        if (isNear) drawNameTag(x, top - 8, 'Стенд строповки', true, '[E] Читать правила');
      }

      // --- ПРИСТРОЙКА ИЗ БЕЛОГО КИРПИЧА ---
      function drawAnnex(groundY, nearbyId) {
        const x0 = 40, w = 600, h = 180, top = groundY - h;
        ctx.fillStyle = '#f1f5f9'; ctx.fillRect(x0, top, w, h);
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
        for (let row = 0; row * 15 < h; row++) {
          const y = top + row * 15;
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y); ctx.stroke();
          for (let bx = x0 + (row % 2 ? 16 : 32); bx < x0 + w; bx += 32) {
            ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx, y + 15); ctx.stroke();
          }
        }
        ctx.fillStyle = '#64748b'; ctx.fillRect(x0 - 8, top - 10, w + 16, 10);
        for (const d of ANNEX_DOORS) {
          const isNear = nearbyId === d.id;
          ctx.fillStyle = '#5a3210'; ctx.fillRect(d.x - 36, groundY - 118, 72, 118);
          ctx.strokeStyle = isNear ? '#fbbf24' : '#451a03'; ctx.lineWidth = isNear ? 4 : 2.5;
          ctx.strokeRect(d.x - 36, groundY - 118, 72, 118);
          ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(d.x + 22, groundY - 56, 3.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#0f172a'; ctx.fillRect(d.x - 74, groundY - 148, 148, 22);
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 10.5px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(d.label, d.x, groundY - 133);
          if (isNear) drawNameTag(d.x, groundY - 186, d.label, true, '[E] Войти');
        }
      }

      function drawBricks(x0, top, w, h) {
        ctx.fillStyle = '#f1f5f9'; ctx.fillRect(x0, top, w, h);
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
        for (let row = 0; row * 15 < h; row++) {
          const y = top + row * 15;
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y); ctx.stroke();
          for (let bx = x0 + (row % 2 ? 16 : 32); bx < x0 + w; bx += 32) {
            ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx, Math.min(top + h, y + 15)); ctx.stroke();
          }
        }
      }

      function drawFoodAnnex(groundY, nearbyId) {
        const x = FOOD_DOOR_X, top = groundY - 180, isNear = nearbyId === 'to_food';
        drawBricks(x - 110, top, 220, 180);
        ctx.fillStyle = '#64748b'; ctx.fillRect(x - 118, top - 10, 236, 10);
        ctx.fillStyle = '#5a3210'; ctx.fillRect(x - 36, groundY - 118, 72, 118);
        ctx.strokeStyle = isNear ? '#fbbf24' : '#451a03'; ctx.lineWidth = isNear ? 4 : 2.5;
        ctx.strokeRect(x - 36, groundY - 118, 72, 118);
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(x + 22, groundY - 56, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a'; ctx.fillRect(x - 80, groundY - 148, 160, 22);
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 10.5px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Комната приёма пищи', x, groundY - 133);
        if (isNear) drawNameTag(x, groundY - 186, 'Комната приёма пищи', true, '[E] Войти');
      }

      function drawShaker(x, y, body, letter) {
        ctx.fillStyle = body; ctx.fillRect(x - 6, y - 17, 12, 17);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(x - 5, y - 22, 10, 6);
        ctx.fillStyle = body === '#f8fafc' ? '#0f172a' : '#f8fafc'; ctx.font = 'bold 9px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(letter, x, y - 6);
      }

      function drawFoodRoom(groundY) {
        ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, roomW(), groundY);
        drawBricks(0, groundY - 240, roomW(), 240);
        ctx.fillStyle = '#78716c'; ctx.fillRect(0, groundY, roomW(), 180);
        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;

        // два больших окна
        [190, 450, 880].forEach(x => {
          ctx.fillStyle = '#475569'; ctx.fillRect(x - 6, groundY - 204, 182, 112);
          ctx.fillStyle = '#93c5fd'; ctx.fillRect(x, groundY - 198, 170, 100); rainPane(x, groundY - 198, 170, 100);
          ctx.strokeStyle = '#475569'; ctx.lineWidth = 3; ctx.beginPath();
          ctx.moveTo(x + 85, groundY - 198); ctx.lineTo(x + 85, groundY - 98);
          ctx.moveTo(x, groundY - 162); ctx.lineTo(x + 170, groundY - 162); ctx.stroke();
        });
        // две навесные лампы
        FOOD_TABLES.forEach(x => {
          const y = groundY - 232;
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y); ctx.stroke();
          const glow = ctx.createLinearGradient(0, y, 0, groundY);
          glow.addColorStop(0, 'rgba(254,240,138,0.35)'); glow.addColorStop(1, 'rgba(254,240,138,0)');
          ctx.fillStyle = glow; ctx.beginPath(); ctx.moveTo(x - 18, y + 14); ctx.lineTo(x + 18, y + 14); ctx.lineTo(x + 90, groundY); ctx.lineTo(x - 90, groundY); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.lineTo(x + 22, y + 14); ctx.lineTo(x - 22, y + 14); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#fef08a'; ctx.fillRect(x - 16, y + 14, 32, 4);
        });
        // дверь
        ctx.fillStyle = '#5a3210'; ctx.fillRect(ROOM_EXIT_X - 38, groundY - 122, 76, 122);
        ctx.strokeStyle = nearbyId === 'exit_room' ? '#fbbf24' : '#451a03'; ctx.lineWidth = nearbyId === 'exit_room' ? 4 : 2.5;
        ctx.strokeRect(ROOM_EXIT_X - 38, groundY - 122, 76, 122);
        // холодильник
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(728, groundY - 136, 58, 136);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.strokeRect(728, groundY - 136, 58, 136);
        ctx.beginPath(); ctx.moveTo(728, groundY - 88); ctx.lineTo(786, groundY - 88); ctx.stroke();
        ctx.fillStyle = '#475569'; ctx.fillRect(774, groundY - 118, 4, 22); ctx.fillRect(774, groundY - 76, 4, 30);
        // тумба, микроволновка и электрочайник
        ctx.fillStyle = '#92400e'; ctx.fillRect(794, groundY - 58, 100, 58);
        ctx.fillStyle = '#451a03'; ctx.fillRect(792, groundY - 62, 104, 6);
        ctx.fillStyle = '#334155'; ctx.fillRect(798, groundY - 94, 54, 32);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(803, groundY - 89, 33, 22);
        ctx.fillStyle = '#4ade80'; ctx.fillRect(840, groundY - 88, 8, 4);
        ctx.save(); ctx.translate(874 - KETTLE_X, -6);
        drawKettle(groundY, nearbyId === 'food_kettle', fKettle, true);
        ctx.restore();
        drawWaterBottle(934, groundY);
        // лавочки и столы
        FOOD_BENCHES.forEach(b => {
          ctx.fillStyle = '#451a03'; ctx.fillRect(b.x - 24, groundY - 22, 5, 22); ctx.fillRect(b.x + 19, groundY - 22, 5, 22);
          ctx.fillStyle = '#b45309'; ctx.fillRect(b.x - 28, groundY - 28, 56, 8);
        });
        FOOD_TABLES.forEach((t, i) => {
          ctx.fillStyle = '#475569'; ctx.fillRect(t - 36, groundY - 46, 6, 46); ctx.fillRect(t + 30, groundY - 46, 6, 46);
          ctx.fillStyle = '#d6b48a'; ctx.fillRect(t - 46, groundY - 54, 92, 9);
          if (!(gameState.seasoningFrom === i && gameState.seasoning === 'salt')) drawShaker(t - 10, groundY - 54, '#f8fafc', 'С');
          if (!(gameState.seasoningFrom === i && gameState.seasoning === 'pepper')) drawShaker(t + 10, groundY - 54, '#3f3f46', 'П');
          if (nearbyId === 'table_' + i) drawNameTag(t, groundY - 108, 'Стол', true, gameState.seasoning ? '[E] Положить на место' : '[E] Взять соль или перец');
        });
        const seat = FOOD_BENCHES.find(b => b.id === nearbyId);
        if (seat) drawNameTag(seat.x, groundY - 46, 'Лавочка', true, gameState.isSitting ? '[E] Встать' : '[E] Сесть');
        if (nearbyId === 'exit_room') drawNameTag(ROOM_EXIT_X, groundY - 144, '◂ В цех', true, '[E] Выйти');
      }

      // --- ВНУТРИ КАБИНЕТОВ ---
      function drawWallFrame(x, y, w, h, title, paper) {
        ctx.fillStyle = '#5a3210'; ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
        ctx.fillStyle = paper; ctx.fillRect(x, y, w, h);
        ctx.fillStyle = paper === '#1d4ed8' ? '#dbeafe' : '#0f172a';
        ctx.font = 'bold 9px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(title, x + w / 2, y + 12, w - 8);
      }
      function drawReport(x, y) {
        drawWallFrame(x, y, 110, 78, 'ПРОИЗВОДИТЕЛЬНОСТЬ', '#f8fafc');
        [28, 40, 34, 48, 55].forEach((v, i) => { ctx.fillStyle = i === 4 ? '#16a34a' : '#2563eb'; ctx.fillRect(x + 12 + i * 19, y + 72 - v, 12, v); });
      }
      function drawWagonPhoto(x, y) {
        drawWallFrame(x, y, 120, 78, 'ПОЛУВАГОН 12-132', '#bae6fd');
        ctx.fillStyle = '#64748b'; ctx.fillRect(x, y + 66, 120, 12);
        ctx.save(); ctx.translate(x + 8, y + 70); ctx.scale(0.5, 0.5); drawWagon(0, 0); ctx.restore();
      }
      function drawBlueprint(x, y) {
        drawWallFrame(x, y, 120, 78, 'ЧЕРТЁЖ: ТЕЛЕЖКА', '#1d4ed8');
        ctx.strokeStyle = '#dbeafe'; ctx.lineWidth = 1.2;
        ctx.strokeRect(x + 22, y + 32, 76, 16);
        [34, 86].forEach(cx => { ctx.beginPath(); ctx.arc(x + cx, y + 56, 11, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(x + cx, y + 56, 3, 0, Math.PI * 2); ctx.stroke(); });
        ctx.beginPath(); ctx.moveTo(x + 22, y + 24); ctx.lineTo(x + 98, y + 24); ctx.moveTo(x + 22, y + 20); ctx.lineTo(x + 22, y + 28); ctx.moveTo(x + 98, y + 20); ctx.lineTo(x + 98, y + 28); ctx.stroke();
      }
      // сотрудник сидит за компьютером: сначала человек, потом стол перед ним
      function drawSeated(x, groundY, look) {
        drawSitter(x + 40, groundY, -1, look);
        drawDesk(x, groundY, true);
      }

      function drawRoom(groundY) {
        const scene = gameState.scene;
        ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, roomW(), groundY);
        ctx.fillStyle = '#e7e2d6'; ctx.fillRect(0, groundY - 240, roomW(), 240);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(0, groundY - 46, roomW(), 46);
        ctx.fillStyle = '#78552f'; ctx.fillRect(0, groundY, roomW(), 180);

        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;

        ctx.fillStyle = '#5a3210'; ctx.fillRect(ROOM_EXIT_X - 38, groundY - 122, 76, 122);
        ctx.strokeStyle = nearbyId === 'exit_room' ? '#fbbf24' : '#451a03'; ctx.lineWidth = nearbyId === 'exit_room' ? 4 : 2.5;
        ctx.strokeRect(ROOM_EXIT_X - 38, groundY - 122, 76, 122);
        if (nearbyId === 'exit_room') drawNameTag(ROOM_EXIT_X, groundY - 144, '◂ В цех', true, '[E] Выйти');

        if (scene === 'room_master') {
          drawReport(190, groundY - 220);
          drawBlueprint(620, groundY - 220);
          if (seat) drawSitter(330, groundY, -1, { pantsColor: '#3f444c', longHair: '#c2410c', workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc' });
          else drawChair(334, groundY, -1);
          drawDesk(290, groundY, true);
          if (mug.where === 'desk') drawSmallMug(256, groundY - 48, mug.fill, mug.steam);
          drawDesk(420, groundY, false);
          drawKettle(groundY, nearbyId === 'kettle');
          drawWaterBottle(905, groundY);
          drawPrinter(420, groundY - 48);
          react(fixedTarget('master', 690).key, 690, () => drawTeaMan(master, groundY, { workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc' }, 690));
          if (nearbyId === 'pc') drawNameTag(290, groundY - 102, 'Стол Иванны', true, '[E] Сесть');
          if (nearbyId === 'printer') drawNameTag(420, groundY - 128, 'Принтер LP01', true, '[E] Проверить');
          if (nearbyId === 'master') drawNameTag(724, groundY - 108, 'Мастер участка', true, '[E] Поговорить');
        } else if (scene === 'room_econ') {
          drawReport(330, groundY - 220);
          drawWagonPhoto(590, groundY - 220);
          react(fixedTarget('economist', 394).key, 394, () => drawSeated(360, groundY, { jacketColor: '#7e22ce', accentColor: '#e9d5ff', pantsColor: '#1e293b', isOffice: true, longHair: '#4a2c14', glasses: true }));
          react(fixedTarget('storekeeper', 650).key, 650, () => drawSeated(650, groundY, { jacketColor: '#166534', accentColor: '#fde047', pantsColor: '#1f2937', isOffice: true, mustache: true }));
          // стеллаж кладовщика
          ctx.fillStyle = '#475569'; ctx.fillRect(760, groundY - 140, 8, 140); ctx.fillRect(852, groundY - 140, 8, 140);
          [140, 95, 50].forEach(sh => {
            ctx.fillStyle = '#475569'; ctx.fillRect(760, groundY - sh, 100, 6);
            ctx.fillStyle = '#b45309'; ctx.fillRect(774, groundY - sh - 26, 30, 26); ctx.fillRect(812, groundY - sh - 20, 34, 20);
          });
          if (nearbyId === 'economist') drawNameTag(394, groundY - 108, 'Экономист', true, '[E] Поговорить');
          if (nearbyId === 'storekeeper') drawNameTag(684, groundY - 108, 'Кладовщик', true, '[E] Склад');
        } else {
          drawReport(230, groundY - 220);
          drawWagonPhoto(390, groundY - 220);
          drawBlueprint(560, groundY - 220);
          drawReport(730, groundY - 220);
          drawBossRoom(groundY, nearbyId);
          if (nearbyId === 'boss') {
            const hint = (gameState.playerOutfit === 'work' && gameState.heldDrinks.length > 0 && gameState.questStage !== 0 && !(gameState.questStage === 2 && !gameState.hasBossSignature)) ? '[E] Угостить' : '[E] Поговорить';
            drawNameTag(chief.x, groundY - 122, 'Евгений Викторович', true, hint);
          }
        }
      }

      // --- ХОЛЛ СБО (БАНЯ) ---
      function drawSboHall(groundY) {
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(0, 0, SBO_HALL_WIDTH, groundY);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, groundY - 110, SBO_HALL_WIDTH, 110);
        ctx.fillStyle = '#0ea5e9'; ctx.fillRect(0, groundY - 114, SBO_HALL_WIDTH, 6);
        const fGrad = ctx.createLinearGradient(0, groundY, 0, groundY + 180);
        fGrad.addColorStop(0, '#94a3b8'); fGrad.addColorStop(1, '#475569');
        ctx.fillStyle = fGrad; ctx.fillRect(0, groundY, SBO_HALL_WIDTH, 180);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1;
        for (let tx = 0; tx < SBO_HALL_WIDTH; tx += 48) { ctx.beginPath(); ctx.moveTo(tx, groundY); ctx.lineTo(tx, groundY + 180); ctx.stroke(); }

        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;

        // Кофеаппарат СБО внутри холла между туалетом и выходом
        drawVendingMachine(SBO_HALL_VENDING_X, groundY);
        if (nearbyId === 'vending_machine_sbo') {
          drawNameTag(SBO_HALL_VENDING_X, groundY - 134, 'Кофеаппарат СБО', true, '[E] Выбрать напиток');
        }

        // Дверь в туалет (слева)
        ctx.fillStyle = '#334155'; ctx.fillRect(240 - 38, groundY - 122, 76, 122);
        ctx.strokeStyle = nearbyId === 'to_sbo_toilet' ? '#fbbf24' : '#64748b';
        ctx.lineWidth = nearbyId === 'to_sbo_toilet' ? 4 : 2.5;
        ctx.strokeRect(240 - 38, groundY - 122, 76, 122);
        ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.roundRect(240 - 44, groundY - 156, 88, 26, 5); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('WC ТУАЛЕТ', 240, groundY - 139);
        if (nearbyId === 'to_sbo_toilet') drawNameTag(240, groundY - 170, 'Туалет СБО', true, '[E] Войти');

        // Выход на улицу (по центру)
        ctx.fillStyle = '#0f172a'; ctx.fillRect(SBO_HALL_WIDTH / 2 - 46, groundY - 126, 92, 126);
        ctx.strokeStyle = nearbyId === 'to_yard_from_sbo' ? '#fbbf24' : '#38bdf8';
        ctx.lineWidth = nearbyId === 'to_yard_from_sbo' ? 4 : 2.5;
        ctx.strokeRect(SBO_HALL_WIDTH / 2 - 46, groundY - 126, 92, 126);
        ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.roundRect(SBO_HALL_WIDTH / 2 - 42, groundY - 156, 84, 24, 5); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.fillText('ВЫХОД', SBO_HALL_WIDTH / 2, groundY - 140);
        if (nearbyId === 'to_yard_from_sbo') drawNameTag(SBO_HALL_WIDTH / 2, groundY - 170, 'Выход на улицу', true, '[E] Выйти');

        // Дверь в мужскую раздевалку (справа)
        ctx.fillStyle = '#1e3a8a'; ctx.fillRect(760 - 40, groundY - 122, 80, 122);
        ctx.strokeStyle = nearbyId === 'to_sbo_men' ? '#fbbf24' : '#93c5fd';
        ctx.lineWidth = nearbyId === 'to_sbo_men' ? 4 : 2.5;
        ctx.strokeRect(760 - 40, groundY - 122, 80, 122);
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(760 - 52, groundY - 156, 104, 26, 5); ctx.fill();
        ctx.fillStyle = '#bae6fd'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.fillText('МУЖСКАЯ ♂', 760, groundY - 139);
        if (nearbyId === 'to_sbo_men') drawNameTag(760, groundY - 170, 'Мужская раздевалка', true, '[E] Войти');

        // Лестница на 2 этаж (женская раздевалка)
        drawStaircase(SBO_HALL_WIDTH - 110, groundY, true, nearbyId === 'to_sbo_women', '▲ 2 ЭТ. ЖЕН.');
        if (nearbyId === 'to_sbo_women') drawNameTag(SBO_HALL_WIDTH - 110, groundY - 180, 'Женская раздевалка (2 эт.)', true, '[E] Подняться');
      }

      // --- ТУАЛЕТ СБО ---
      function drawSboToilet(groundY) {
        ctx.fillStyle = '#e0f2fe'; ctx.fillRect(0, 0, SBO_TOILET_WIDTH, groundY);
        ctx.fillStyle = '#bae6fd'; ctx.fillRect(0, groundY - 120, SBO_TOILET_WIDTH, 120);
        ctx.fillStyle = '#64748b'; ctx.fillRect(0, groundY, SBO_TOILET_WIDTH, 180);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1;
        for (let tx = 0; tx < SBO_TOILET_WIDTH; tx += 36) { ctx.beginPath(); ctx.moveTo(tx, groundY - 120); ctx.lineTo(tx, groundY + 180); ctx.stroke(); }

        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;

        ctx.fillStyle = '#334155'; ctx.fillRect(140 - 38, groundY - 122, 76, 122);
        ctx.strokeStyle = nearbyId === 'to_sbo_hall_from_toilet' ? '#fbbf24' : '#64748b';
        ctx.lineWidth = nearbyId === 'to_sbo_hall_from_toilet' ? 4 : 2.5;
        ctx.strokeRect(140 - 38, groundY - 122, 76, 122);
        if (nearbyId === 'to_sbo_hall_from_toilet') drawNameTag(140, groundY - 144, '◂ В холл СБО', true, '[E] Выйти');

        // Скамейка в туалете
        prop(254, groundY, 38, true, '#92400e', () => {
ctx.fillStyle = '#92400e'; ctx.fillRect(216, groundY - 24, 76, 8);
        ctx.fillStyle = '#334155'; ctx.fillRect(222, groundY - 16, 6, 16); ctx.fillRect(280, groundY - 16, 6, 16);
        });
        if (nearbyId === 'bench_toilet') drawNameTag(254, groundY - 46, 'Скамейка', true, gameState.isSitting ? '[E] Встать' : '[E] Сесть');

        [320, 460].forEach(sx => {
          ctx.fillStyle = '#bae6fd'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
          ctx.fillRect(sx - 28, groundY - 124, 56, 52); ctx.strokeRect(sx - 28, groundY - 124, 56, 52);
          ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.roundRect(sx - 24, groundY - 62, 48, 18, 4); ctx.fill(); ctx.stroke();
          ctx.fillRect(sx - 8, groundY - 44, 16, 44);
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(sx - 3, groundY - 72, 6, 12);
        });
        [620, 740].forEach((cx, i) => {
          ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
          ctx.fillRect(cx - 38, groundY - 134, 76, 134); ctx.strokeRect(cx - 38, groundY - 134, 76, 134);
          ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(cx + 22, groundY - 66, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#334155'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('WC #' + (i + 1), cx, groundY - 110);
        });
      }

      // --- РАЗДЕВАЛКА СБО (МУЖСКАЯ / ЖЕНСКАЯ) ---
      function drawSboLockerRoom(groundY, isWomen) {
        const lockers = isWomen ? SBO_WOMEN_LOCKERS : SBO_MEN_LOCKERS;
        const npcs = isWomen ? sboWomenNPCs : sboMenNPCs;

        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, SBO_LOCKER_WIDTH, groundY);
        ctx.fillStyle = '#0ea5e9'; ctx.fillRect(0, groundY - 46, SBO_LOCKER_WIDTH, 46);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(0, groundY, SBO_LOCKER_WIDTH, 180);
        ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1;
        for (let tx = 0; tx < SBO_LOCKER_WIDTH; tx += 44) { ctx.beginPath(); ctx.moveTo(tx, groundY); ctx.lineTo(tx, groundY + 180); ctx.stroke(); }

        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;

        // Вход в холл (слева)
        ctx.fillStyle = '#334155'; ctx.fillRect(120 - 38, groundY - 122, 76, 122);
        const backId = isWomen ? 'to_sbo_hall_from_women' : 'to_sbo_hall_from_men';
        ctx.strokeStyle = nearbyId === backId ? '#fbbf24' : '#64748b';
        ctx.lineWidth = nearbyId === backId ? 4 : 2.5;
        ctx.strokeRect(120 - 38, groundY - 122, 76, 122);
        if (nearbyId === backId) drawNameTag(120, groundY - 144, isWomen ? '▼ В холл (1 эт.)' : '◂ В холл СБО', true, '[E] Выйти');

        // Окна над шкафчиками
        [360, 680, 1020].forEach(wx => {
          ctx.fillStyle = '#bae6fd'; ctx.fillRect(wx, groundY - 214, 96, 70); rainPane(wx, groundY - 214, 96, 70);
          ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.strokeRect(wx, groundY - 214, 96, 70);
          ctx.beginPath();
          ctx.moveTo(wx + 32, groundY - 214); ctx.lineTo(wx + 32, groundY - 144);
          ctx.moveTo(wx + 64, groundY - 214); ctx.lineTo(wx + 64, groundY - 144);
          ctx.moveTo(wx, groundY - 180); ctx.lineTo(wx + 96, groundY - 180);
          ctx.stroke();
        });

        // 12 жёлтых шкафчиков с именными табличками
        lockers.forEach((l, idx) => {
          const lx = getLockerX(idx);
          const isNear = nearbyId === ('locker_' + (isWomen ? 'women_' : 'men_') + l.num);
          const isPlayerL = Boolean(l.isPlayerLocker);
          ctx.fillStyle = '#64748b'; ctx.fillRect(lx - 35, groundY - 165, 70, 165);
          ctx.fillStyle = isPlayerL ? '#facc15' : '#eab308'; ctx.fillRect(lx - 30, groundY - 160, 60, 155);
          if (isNear) { ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.strokeRect(lx - 35, groundY - 165, 70, 165); }
          // Вентиляция
          ctx.fillStyle = '#854d0e';
          for (let v = 0; v < 4; v++) ctx.fillRect(lx - 18, groundY - 151 + v * 6, 36, 2);
          // Номер
          ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center';
          ctx.font = 'bold 12px Inter, sans-serif';
          ctx.fillText('№ ' + l.num, lx, groundY - 113);
          // Ручка
          ctx.fillStyle = '#334155'; ctx.fillRect(lx + 19, groundY - 82, 5, 16);
          // Табличка: цех и имя
          const [dept, person] = l.label.split('. ');
          ctx.fillStyle = isPlayerL ? '#0f172a' : '#ffffff';
          ctx.strokeStyle = '#475569'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.roundRect(lx - 26, groundY - 58, 52, 26, 3); ctx.fill(); ctx.stroke();
          ctx.fillStyle = isPlayerL ? '#fde047' : '#0f172a';
          ctx.font = 'bold 8.5px Inter, sans-serif';
          ctx.fillText(dept + '.', lx, groundY - 47, 48);
          ctx.fillText(person.split(' ')[0], lx, groundY - 36, 48);
          // Нижняя планка
          ctx.fillStyle = '#f1f5f9'; ctx.fillRect(lx - 30, groundY - 10, 60, 5);
          if (isNear) {
            drawNameTag(lx, groundY - 176, 'Шкафчик №' + l.num + ' — ' + l.label, true, isPlayerL ? '[E] Открыть свой шкафчик' : '[E] Осмотреть табличку');
          }
        });

        // Дверь в душевую (справа)
        const shDoorX = SBO_LOCKER_WIDTH - 120;
        const shDoorId = isWomen ? 'to_sbo_women_shower' : 'to_sbo_men_shower';
        ctx.fillStyle = '#0284c7'; ctx.fillRect(shDoorX - 40, groundY - 122, 80, 122);
        ctx.strokeStyle = nearbyId === shDoorId ? '#fbbf24' : '#bae6fd';
        ctx.lineWidth = nearbyId === shDoorId ? 4 : 2.5;
        ctx.strokeRect(shDoorX - 40, groundY - 122, 80, 122);
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(shDoorX - 48, groundY - 156, 96, 26, 5); ctx.fill();
        ctx.fillStyle = '#bae6fd'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('🚿 ДУШЕВАЯ', shDoorX, groundY - 139);
        if (nearbyId === shDoorId) drawNameTag(shDoorX, groundY - 170, 'Душевая', true, '[E] Войти');

        // Живые NPC в раздевалке
        npcs.filter(n => n.room === 'locker').forEach(npc => react(npc, npc.x, () => drawSboCharacter(npc, groundY)));
      }

      // --- ДУШЕВАЯ СБО (МУЖСКАЯ / ЖЕНСКАЯ) ---
      function drawSboShower(groundY, isWomen, timeSec) {
        const npcs = isWomen ? sboWomenNPCs : sboMenNPCs;
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, SBO_SHOWER_WIDTH, groundY);
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
        for (let tx = 26; tx < SBO_SHOWER_WIDTH; tx += 28) { ctx.beginPath(); ctx.moveTo(tx, 0); ctx.lineTo(tx, groundY); ctx.stroke(); }
        for (let ty = groundY - 28; ty > 0; ty -= 28) { ctx.beginPath(); ctx.moveTo(0, ty); ctx.lineTo(SBO_SHOWER_WIDTH, ty); ctx.stroke(); }
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, 0, SBO_SHOWER_WIDTH, groundY - 190);
        ctx.fillRect(0, groundY, SBO_SHOWER_WIDTH, 180);
        // Окно
        ctx.fillStyle = '#bae6fd'; ctx.fillRect(518, groundY - 182, 112, 34); rainPane(518, groundY - 182, 112, 34);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.strokeRect(518, groundY - 182, 112, 34);
        // Деревянная полка на стене
        ctx.fillStyle = '#d6c3a5'; ctx.fillRect(866, groundY - 150, 44, 44);
        ctx.strokeStyle = '#78350f'; ctx.strokeRect(866, groundY - 150, 44, 44);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(866, groundY - 138, 44, 4); ctx.fillRect(866, groundY - 118, 44, 4);

        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning && !gameState.isPlayerShowering) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;

        // Выход в раздевалку
        const exitId = isWomen ? 'to_sbo_women_from_shower' : 'to_sbo_men_from_shower';
        ctx.fillStyle = '#334155'; ctx.fillRect(120 - 38, groundY - 122, 76, 122);
        ctx.strokeStyle = nearbyId === exitId ? '#fbbf24' : '#94a3b8';
        ctx.lineWidth = nearbyId === exitId ? 4 : 2.5;
        ctx.strokeRect(120 - 38, groundY - 122, 76, 122);
        if (nearbyId === exitId) drawNameTag(120, groundY - 144, '◂ В раздевалку', true, '[E] Выйти');

        // 4 душевые кабинки
        for (let i = 0; i < 4; i++) {
          const sx = 238 + i * 112;
          const headX = getShowerHeadX(i);
          // Стойка кабинки
          ctx.fillStyle = '#e2e8f0'; ctx.fillRect(sx, groundY - 140, 8, 140);
          ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5; ctx.strokeRect(sx, groundY - 140, 8, 140);
          // Красная и синяя трубы, основание
          ctx.fillStyle = '#dc2626'; ctx.fillRect(sx + 24, groundY - 122, 5, 70);
          ctx.fillStyle = '#2563eb'; ctx.fillRect(sx + 34, groundY - 122, 5, 70);
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(sx + 22, groundY - 52, 20, 6);
          // Лейка
          ctx.fillStyle = '#64748b'; ctx.fillRect(sx + 31, groundY - 142, 4, 20); ctx.fillRect(sx + 31, groundY - 142, 24, 5);
          ctx.fillStyle = '#475569'; ctx.fillRect(sx + 48, groundY - 137, 12, 5);
          const npcActive = npcs.some(n => n.room === 'shower' && n.showerIdx === i && n.state === 'showering');
          const playerActive = isWomen && gameState.isPlayerShowering && gameState.playerShowerIdx === i;
          const isActive = npcActive || playerActive;
          if (isActive) {
            ctx.strokeStyle = 'rgba(186,230,253,0.9)'; ctx.lineWidth = 1.6;
            for (let d = 0; d < 7; d++) {
              const offset = ((timeSec * 120 + d * 18) % 108);
              const dx = sx + 54 + (d - 3) * 3.5;
              ctx.beginPath(); ctx.moveTo(dx, groundY - 130 + offset); ctx.lineTo(dx, groundY - 120 + offset); ctx.stroke();
            }
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.beginPath(); ctx.arc(headX, groundY - 40 - ((timeSec * 18 + i * 13) % 45), 14, 0, Math.PI * 2); ctx.fill();
          }
          if (isWomen && nearbyId === 'shower_head_' + i) {
            const occupied = npcs.some(n => n.room === 'shower' && n.showerIdx === i && (n.state === 'showering' || n.state === 'to_shower_head'));
            drawNameTag(headX, groundY - 160, 'Душ #' + (i + 1), true, occupied ? 'Занято' : '[E] Купаться');
          }
        }

        // Скамейка в душевой
        const bx = SBO_SHOWER_WIDTH - 160;
        const bId = isWomen ? 'bench_women_shower' : 'bench_men_shower';
        prop(bx, groundY, 75, true, '#92400e', () => {
ctx.fillStyle = '#78350f'; ctx.fillRect(bx - 75, groundY - 26, 150, 8);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(bx - 60, groundY - 18, 7, 18); ctx.fillRect(bx + 55, groundY - 18, 7, 18);
        });
        if (nearbyId === bId) drawNameTag(bx, groundY - 46, 'Скамейка', true, gameState.isSitting ? '[E] Встать' : '[E] Сесть');

        // NPC в душевой
        npcs.filter(n => n.room === 'shower').forEach(npc => react(npc, npc.x, () => drawSboCharacter(npc, groundY)));
      }

      // --- ГЛАВНЫЙ ЦИКЛ ---
      // ===== ПРОБНЫЙ 3D-БОЙ: только рисует, логика боя остаётся 2D =====
      let b3 = null, b3On = true, b3Fail = !window.THREE;
      addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat) b3On = !b3On; });
      let b3Up = false, b3Down = false, b3Btns = null, b3Last = 0, b3Phase = 0;
      addEventListener('keydown', e => { if (e.code === 'KeyW' || e.code === 'ArrowUp') b3Up = true; if (e.code === 'KeyS' || e.code === 'ArrowDown') b3Down = true; });
      addEventListener('keyup', e => { if (e.code === 'KeyW' || e.code === 'ArrowUp') b3Up = false; if (e.code === 'KeyS' || e.code === 'ArrowDown') b3Down = false; });
      addEventListener('blur', () => { b3Up = b3Down = false; });
      let hp = 100, hurtT = 0, pitch = 0, hud = null, battle = 0, fireBtn = null;
      const touch = matchMedia('(pointer:coarse)').matches;
      function b3Hud(show) {
        if (!hud) {
          hud = document.createElement('div');
          hud.style.cssText = 'position:fixed;inset:0;z-index:25;pointer-events:none';
          hud.innerHTML = '<div style="position:absolute;left:50%;top:76px;transform:translateX(-50%);width:220px;height:22px;background:#2a0d0d;border:2px solid #fff;border-radius:6px;overflow:hidden"><i style="display:block;height:100%;background:#dc2626"></i><b style="position:absolute;inset:0;text-align:center;font:bold 13px/18px system-ui;color:#fff"></b></div>';
          document.body.append(hud);
          if (touch) {
            fireBtn = document.createElement('button'); fireBtn.textContent = '🔥';
            fireBtn.style.cssText = 'position:fixed;right:24px;bottom:100px;z-index:40;width:84px;height:84px;border-radius:50%;background:#b91c1ccc;border:3px solid #fecaca;font-size:36px;touch-action:none';
            let last = null;
            fireBtn.onpointerdown = e => { e.preventDefault(); last = e.clientX; fireBtn.setPointerCapture(e.pointerId); if (weapon) attack(); else showToast('Возьмите оружие'); };
            fireBtn.onpointermove = e => { if (last !== null) { look += (e.clientX - last) * .007; last = e.clientX; } };
            fireBtn.onpointerup = fireBtn.onpointercancel = () => { last = null; sprayHeldDown = false; };
            document.body.append(fireBtn);
          }
        }
        hud.style.display = show ? 'block' : 'none';
        if (fireBtn) { fireBtn.style.display = show ? 'block' : 'none'; ui.btnAction.style.visibility = show ? 'hidden' : ''; }
        if (!show) return;
        hud.querySelector('i').style.width = hp + '%'; hud.querySelector('b').textContent = hp + ' HP';
        hud.style.boxShadow = hurtT > 0 ? 'inset 0 0 90px #dc2626' : 'none';
      }
      function hurt(n) {
        if (hp <= 0) return;
        hp = Math.max(0, hp - n); hurtT = .35;
        if (!hp) { zombies = zombies.filter(z => z.scene !== 'workshop'); switchScene('room_econ', 600); showToast('Иванна без сил. Очнулась у кладовщика'); }
      }
      function b3Items(dt, t) {
        const T = THREE, n = b3.next;
        battle += dt;
        const spawn = kind => {
          const g = new T.Group(), a = Math.random() * 7, r = 3 + Math.random() * 5;
          const x = Math.max(b3.cx - 850, Math.min(b3.cx + 850, gameState.playerX + Math.cos(a) * r * 50));
          const z = Math.max(-850, Math.min(850, (gameState.depth || 0) + Math.sin(a) * r * 50));
          if (kind === 'ammo') for (let i = -1; i <= 1; i++) {
            b3.add(new T.CylinderGeometry(1, 1, 1, 12), 0xb3261e, i * .16, .05, 0, .065, .24, .065, g);
            b3.add(new T.CylinderGeometry(1, 1, 1, 12), 0xd9a441, i * .16, -.1, 0, .072, .07, .072, g);
          } else {
            const h = new T.Shape(); h.moveTo(0, -.3); h.bezierCurveTo(-.55, .05, -.3, .42, 0, .18); h.bezierCurveTo(.3, .42, .55, .05, 0, -.3);
            b3.add(new T.ExtrudeGeometry(h, { depth: .12, bevelEnabled: false }), 0xef2b3d, 0, 0, -.06, 1, 1, 1, g);
          }
          const aura = new T.Mesh(new T.SphereGeometry(.45, 16, 12), new T.MeshBasicMaterial({ color: kind === 'ammo' ? 0x39ff6a : 0xff5a7a, transparent: true, opacity: .25, blending: T.AdditiveBlending, depthWrite: false }));
          g.add(aura); g.position.set(x / 50, .55, z / 50); b3.scene.add(g); b3.items.push({ g, kind, x, z });
        };
        if (battle > n.ammo) { n.ammo = battle + 7 + Math.random() * 6; if (owned.has('shotgun') && b3.items.filter(i => i.kind === 'ammo').length < 3) spawn('ammo'); }
        if (battle > n.hearts[0]) { n.hearts.shift(); spawn('heart'); }
        b3.items = b3.items.filter(i => {
          i.g.rotation.y = t * 2; i.g.position.y = .55 + Math.sin(t * 3) * .1;
          if (Math.hypot(i.x - gameState.playerX, i.z - (gameState.depth || 0)) > 45) return true;
          if (i.kind === 'heart') { if (hp >= 100) return true; hp = Math.min(100, hp + 30); showToast('+30 HP'); }
          else { const k = 4 + Math.floor(Math.random() * 3); ammo.shotgun += k; showToast('+' + k + ' патронов'); }
          b3.scene.remove(i.g); return false;
        });
      }
      let jx = 0, jz = 0, look = 0, lookIdle = 1, drag = null, cross = null;
      const turnKeys = new Set();
      addEventListener('keydown', e => turnKeys.add(e.code));
      addEventListener('keyup', e => turnKeys.delete(e.code));
      addEventListener('blur', () => { turnKeys.clear(); drag = null; });
      const gameEl = document.getElementById('gameCanvas');
      gameEl.addEventListener('pointerdown', e => {
        if (!b3Active || gameState.modalOpen) return;
        drag = { id: e.pointerId, x: e.clientX };
        gameEl.setPointerCapture(e.pointerId);
        if (e.pointerType === 'mouse') {
          if (document.pointerLockElement) { if (weapon) attack(); else triggerAction(); }
          else try { const q = document.body.requestPointerLock(); if (q) q.catch(() => {}); } catch (_) {}
        }
      });
      gameEl.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id && !document.pointerLockElement) { look += (e.clientX - drag.x) * .007; drag.x = e.clientX; } });
      gameEl.addEventListener('pointerup', () => drag = null); gameEl.addEventListener('pointercancel', () => drag = null);
      addEventListener('mousemove', e => { if (b3Active && document.pointerLockElement) { look += e.movementX * .0025; pitch = Math.max(-.6, Math.min(.5, pitch - e.movementY * .0025)); } });
      addEventListener('mousedown', e => { if (b3Active && document.pointerLockElement === document.body && e.target === document.body) { if (weapon) attack(); else triggerAction(); } });
      addEventListener('mouseup', () => { if (b3Active) sprayHeldDown = false; });
      function crosshair(show) {
        if (!cross) {
          cross = document.createElement('div'); cross.textContent = '+';
          cross.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:30;font:28px monospace;pointer-events:none';
          document.body.append(cross);
        }
        cross.style.display = show ? 'block' : 'none';
        cross.style.color = lock || (b3Active && zombiesAhead().length) ? '#ff3b30' : '#fff';
      }
      function b3Buttons(show) {
        if (!matchMedia('(any-pointer:coarse)').matches) return;
        if (!b3Btns) {
          b3Btns = document.createElement('div');
          b3Btns.style.cssText = 'position:fixed;left:16px;bottom:24px;z-index:40;width:130px;height:130px;border-radius:50%;background:#202a2bbb;border:2px solid #ffefd3a0;touch-action:none;display:none';
          const knob = document.createElement('div');
          knob.style.cssText = 'position:absolute;left:41px;top:41px;width:44px;height:44px;border-radius:50%;background:#ffc65a;pointer-events:none';
          const re = document.createElement('button'); re.textContent = '⟳';
          re.style.cssText = 'position:absolute;left:140px;bottom:0;width:52px;height:52px;border-radius:50%;background:#202a2bcc;color:#ffc65a;font-size:24px';
          re.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); startReload(); };
          let id = null;
          const move = e => {
            if (e.pointerId !== id) return;
            const r = b3Btns.getBoundingClientRect(), x = e.clientX - r.left - 65, y = e.clientY - r.top - 65, k = Math.max(45, Math.hypot(x, y));
            jx = x / k; jz = y / k; knob.style.transform = `translate(${jx * 43}px,${jz * 43}px)`;
          };
          const stop = e => { if (e.pointerId !== id) return; id = null; jx = jz = 0; knob.style.transform = ''; };
          b3Btns.onpointerdown = e => { e.preventDefault(); id = e.pointerId; b3Btns.setPointerCapture(id); move(e); };
          b3Btns.onpointermove = move; b3Btns.onpointerup = b3Btns.onpointercancel = b3Btns.onlostpointercapture = stop;
          b3Btns.append(knob, re); document.body.append(b3Btns);
        }
        b3Btns.style.display = show ? 'block' : 'none';
        ui.btnLeft.style.visibility = ui.btnRight.style.visibility = show ? 'hidden' : '';
        if (!show) jx = jz = 0;
      }
      function b3Init() {
        const T = THREE, r = new T.WebGLRenderer({ antialias: true }), el = r.domElement;
        el.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:none;pointer-events:none';
        document.getElementById('gameCanvas').after(el);
        r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
        const scene = new T.Scene(), cam = new T.PerspectiveCamera(46, 1, .1, 90);
        scene.background = new T.Color(0x2b3438); scene.fog = new T.Fog(0x2b3438, 16, 48);
        scene.add(new T.HemisphereLight(0xfff0d8, 0x39424c, 2));
        const sun = new T.DirectionalLight(0xffdfae, 2); sun.position.set(-4, 9, 6); scene.add(sun);
        const mats = {}, cube = new T.BoxGeometry(1, 1, 1), sph = new T.SphereGeometry(1, 12, 9);
        const mat = c => mats[c] || (mats[c] = new T.MeshStandardMaterial({ color: c, roughness: .9 }));
        const add = (geo, c, x, y, z, w, h, d, p) => { const m = new T.Mesh(geo, mat(c)); m.position.set(x, y, z); m.scale.set(w, h, d); p.add(m); return m; };
        const box = (c, x, y, z, w, h, d, p = scene) => add(cube, c, x, y, z, w, h, d, p);
        const ball = (c, x, y, z, w, h, d, p) => add(sph, c, x, y, z, w, h, d, p);
        const len = sceneWidth('workshop') / 50, mid = len / 2;
        box(0x565d5e, mid, -.15, 0, len + 30, .3, 46);
        box(0x87938a, mid, 3.2, -18.3, len + 30, 6.4, .4);
        box(0x314548, mid, .5, -18.07, len + 30, 1, .1);
        for (let x = 0; x <= len; x += 6) {
          box(0x314548, x, 3.2, -17.95, .35, 6.4, .35);
          box(0x9fc4c8, x + 3, 3.9, -18.08, 2.8, 1.3, .06);
          box(0x314548, x + 3, 3.9, -18.03, .08, 1.3, .06);
          box(0x744634, x + 2, .85, -17.6, 1.9, .16, .9);
          for (const s of [-.8, .8]) box(0x222b2d, x + 2 + s, .4, -17.6, .12, .8, .7);
          box(x % 12 ? 0x2f6f5e : 0xa4493a, x + 4.6, .65, -17.6, .8, 1.3, .8);
        }
        const arena = new T.Group(); scene.add(arena);
        for (const v of [-18.2, 18.2]) { box(0xe5ad50, 0, .02, v, 36.5, .03, .18, arena); box(0xe5ad50, v, .02, 0, .18, .03, 36.5, arena); box(0x6f7b74, v * 1.03, 2.5, 0, .4, 5, 38, arena); }
        box(0x6f7b74, 0, 2.5, 18.75, 38, 5, .4, arena);
        const ring = new T.Mesh(new T.RingGeometry(.55, .7, 24), new T.MeshBasicMaterial({ color: 0xff3b30 })); ring.rotation.x = -Math.PI / 2; scene.add(ring);
        const fire = ball(0xffdd66, .95, 0, 0, .3, .18, .18, scene); fire.material = new T.MeshBasicMaterial({ color: 0xffdd66 });
        function person(o) {
          const g = new T.Group(), body = new T.Group(); g.add(body);
          const shirt = box(o.shirt, 0, 1.06, 0, .36, .66, .56, body);
          box(o.accent, 0, .86, 0, .38, .08, .58, body);
          const legs = [], arms = [];
          for (const s of [-1, 1]) {
            const leg = new T.Group(); leg.position.set(0, .72, s * .15); body.add(leg);
            box(o.pants, 0, -.3, 0, .25, .6, .23, leg); box(0x222426, .06, -.65, 0, .36, .14, .25, leg);
            const arm = new T.Group(); arm.position.set(0, 1.33, s * .37); body.add(arm);
            box(o.shirt, 0, -.24, 0, .18, .48, .16, arm); ball(o.skin, 0, -.53, 0, .09, .1, .09, arm);
            legs.push(leg); arms.push(arm);
          }
          ball(o.skin, 0, 1.62, 0, .23, .25, .22, body);
          if (o.hair) ball(o.hair, -.09, 1.55, 0, .2, .27, .25, body);
          ball(o.helmet, 0, 1.82, 0, .27, .16, .27, body); box(o.helmet, .05, 1.79, 0, .56, .05, .5, body);
          for (const s of [-.08, .08]) ball(o.eye, .215, 1.64, s, .03, .035, .035, body);
          scene.add(g);
          return { g, body, shirt, legs, arms };
        }
        const hero = person({ shirt: 0x4b5563, accent: 0xc83730, pants: 0x3f444c, skin: 0xf2b58f, hair: 0xc25126, helmet: 0xf8fafc, eye: 0x222222 });
        const tool = new T.Group(); hero.arms[1].add(tool); tool.position.y = -.53;
        box(0x8a5a36, .3, 0, 0, .7, .07, .07, tool); const head = box(0x9aa4a8, .66, 0, 0, .18, .34, .18, tool);
        const gun = new T.Group(); tool.add(gun);
        for (const z of [-.045, .045]) box(0x252b30, .52, .03, z, .75, .07, .07, gun);
        box(0x7c4a21, .08, -.04, 0, .42, .13, .12, gun);
        const stickMesh = tool.children[0];
        const drops = Array.from({ length: 24 }, () => ball(0xe8f4ff, 0, 0, 0, .07, .07, .07, scene));
        const foes = new Map();
        scene.add(cam); cam.near = .05;
        const view = new T.Group(); cam.add(view);
        const vg = new T.Group(), vm = new T.Group(); view.add(vg, vm);
        const barrels = new T.Group(); barrels.position.set(0, 0, -.2); vg.add(barrels);
        const tube = new T.CylinderGeometry(1, 1, 1, 16);
        const cyl = (c, x, y, z, rad, l, par) => { const m = add(tube, c, x, y, z, rad, l, rad, par); m.rotation.x = Math.PI / 2; return m; };
        const loads = [-.034, .034].map(x => {
          cyl(0x252b30, x, 0, -.37, .032, .74, barrels); cyl(0x07090a, x, 0, .002, .024, .006, barrels);
          const sh = new T.Group(); barrels.add(sh); cyl(0xb3261e, 0, 0, -.04, .022, .09, sh); cyl(0xd9a441, 0, 0, .012, .025, .025, sh);
          sh.position.x = x; return sh;
        });
        const hand = ball(0xf2b58f, 0, -.3, 0, .055, .05, .08, barrels);
        box(0x7c4a21, 0, -.06, -.45, .13, .07, .3, vg); box(0x7c4a21, 0, -.07, -.05, .1, .12, .34, vg);
        ball(0xf2b58f, 0, -.12, -.43, .07, .06, .09, vg); ball(0xf2b58f, .04, -.13, -.08, .07, .07, .09, vg);
        box(0x8a5a36, 0, .08, -.3, .05, .5, .05, vm); box(0x9aa4a8, 0, .34, -.3, .2, .12, .1, vm); ball(0xf2b58f, 0, -.14, -.3, .08, .08, .08, vm);
        return { barrels, loads, hand, items: [], next: {}, add, box, view, vg, vm, gun, stickMesh, arena, ring, fire, cx: 0, r, el, scene, cam, person, hero, tool, head, drops, foes, mat, camX: null };
      }
      function b3Frame() {
        if (b3Fail) return;
        const list = zombies.filter(z => z.scene === gameState.scene);
        const on = b3On && gameState.scene === 'workshop' && !isTransitioning && list.some(z => z.hp > 0 || z.dead < 1.5);
        if (!on) { if (b3) { b3.el.style.display = 'none'; b3.camX = null; b3Buttons(false); crosshair(false); b3Hud(false); b3.items.forEach(i => b3.scene.remove(i.g)); b3.items = []; pitch = 0; if (document.pointerLockElement) document.exitPointerLock(); } b3Active = false; lock = null; look = 0; gameState.depth = 0; zombies.forEach(z => z.d = 0); b3Last = 0; return; }
        try {
          if (!b3) b3 = b3Init();
          const { r, el, cam, hero, foes, drops } = b3, t = performance.now() / 1000;
          el.style.display = 'block'; b3Buttons(true);
          const now = performance.now(), dt = b3Last ? Math.min(.05, (now - b3Last) / 1000) : 0; b3Last = now;
          if (!b3Active) { b3Active = true; hp = 100; battle = 0; b3.next = { ammo: 4, hearts: [7 + Math.random() * 4, 20 + Math.random() * 8] }; b3.cx = sceneWidth('workshop') / 2; gameState.heading = gameState.facing > 0 ? 0 : Math.PI; }
          const free = !activeDialogue && !gameState.modalOpen;
          if (!free && document.pointerLockElement) document.exitPointerLock();
          const turnKey = free ? turnKeys.has('ArrowRight') - turnKeys.has('ArrowLeft') : 0;
          const turned = free ? look + turnKey * 2.6 * dt : 0; look = 0;
          gameState.heading += turned; lookIdle = turned ? 0 : lookIdle + dt;
          let fwd = free ? b3Up - b3Down - jz : 0, side = free ? turnKeys.has('KeyD') - turnKeys.has('KeyA') + jx : 0;
          const power = Math.hypot(fwd, side), moving = power > .1;
          if (moving) {
            gameState.isSitting = false;
            const sp = 280 * dt / Math.max(1, power), c = Math.cos(gameState.heading), n = Math.sin(gameState.heading);
            gameState.playerX = Math.max(b3.cx - 900, Math.min(b3.cx + 900, gameState.playerX + (c * fwd - n * side) * sp));
            gameState.depth = Math.max(-900, Math.min(900, (gameState.depth || 0) + (n * fwd + c * side) * sp));
          }
          if (lock && (lock.hp <= 0 || !list.includes(lock) || distTo(lock) > 700 || angleGap(angleTo(lock), gameState.heading) > .45)) lock = null;
          if (!touch) lock = null;
          else if (!lock) lock = list.filter(z => z.hp > 0 && distTo(z) <= 600 && angleGap(angleTo(z), gameState.heading) < .18)
            .sort((a, b) => distTo(a) - distTo(b))[0] || null;
          if (lock && lookIdle > .25) { // доводка прицела, пока игрок не крутит камеру
            const g = angleTo(lock) - gameState.heading;
            gameState.heading += Math.atan2(Math.sin(g), Math.cos(g)) * Math.min(1, dt * 8);
          }
          const aim = gameState.heading;
          if (Math.abs(Math.cos(aim)) > .1) gameState.facing = Math.cos(aim) > 0 ? 1 : -1;
          const hx = gameState.playerX / 50, hz = (gameState.depth || 0) / 50;
          b3.arena.position.x = b3.cx / 50;
          b3.ring.visible = !!lock; if (lock) b3.ring.position.set(lock.x / 50, .04, (lock.d || 0) / 50);
          b3.fire.visible = flash > 0; if (b3.fire.parent !== b3.vg) b3.vg.add(b3.fire);
          b3.fire.position.set(0, 0, -1); b3.fire.scale.set(.1, .1, .16);
          hero.g.visible = false;
          if (moving) b3Phase += dt * 10; else b3Phase = 0;
          const step = Math.sin(b3Phase) * .55;
          hero.legs[0].rotation.z = step; hero.legs[1].rotation.z = -step;
          hero.arms[0].rotation.z = -step * .7;
          const k = swing ? Math.min(1, swing.t / swing.dur) : 0;
          hero.arms[1].rotation.z = swing ? (k < .5 ? k * 5.6 : 2.8 - (k - .5) * 4.4) : weapon === 'shotgun' ? (reload ? .5 : 1.45) : weapon ? .5 : step * .7;
          b3.tool.visible = !!weapon; b3.tool.rotation.z = weapon === 'shotgun' ? (reload ? -1.6 : -1.45) : 0; b3.head.visible = b3.stickMesh.visible = weapon !== 'shotgun'; b3.gun.visible = weapon === 'shotgun';
          b3.head.scale.setScalar(weapon === 'sledge' ? .36 : .2);
          const spray = spraying || (isFiring() && weapon && WEAPONS[weapon].type === 'stream');
          drops.forEach((d, i) => {
            d.visible = !!spray;
            const p = (t * 2 + i / drops.length) % 1;
            const q = .6 + p * 4;
            d.position.set(hx + Math.cos(aim) * q, 1.15 - p * p * .7 + Math.sin(i * 7) * p * .25, hz + Math.sin(aim) * q + Math.cos(i * 5) * p * .4);
          });
          for (const [z, m] of foes) if (!list.includes(z)) { b3.scene.remove(m.g); foes.delete(z); }
          list.forEach(z => {
            let m = foes.get(z);
            if (!m) foes.set(z, m = b3.person({ shirt: 0x4d5b45, accent: 0x78350f, pants: 0x2f3326, skin: 0x86a873, hair: z.woman ? 0x1c1917 : null, helmet: 0xdc2626, eye: 0xbef264 }));
            m.g.position.set(z.x / 50, z.air / 50, (z.d || 0) / 50); m.g.rotation.y = Math.atan2(-(gameState.depth - (z.d || 0)), gameState.playerX - z.x);
            m.body.rotation.z = z.hp > 0 ? -.13 - Math.sin(z.phase) * .07 : Math.min(1, z.dead * 3) * 1.5;
            m.legs[0].rotation.z = Math.sin(z.phase) * .5; m.legs[1].rotation.z = -Math.sin(z.phase) * .15;
            m.arms.forEach((a, i) => a.rotation.z = z.wind > 0 ? 2.8 : 1.5 + Math.sin(z.phase * 1.3 + i * 3) * .12);
            m.shirt.material = b3.mat(z.hit ? 0xfecaca : z.burn > 0 ? 0xf97316 : 0x4d5b45);
          });
          if (el.width !== Math.floor(innerWidth * r.getPixelRatio()) || el.height !== Math.floor(innerHeight * r.getPixelRatio())) r.setSize(innerWidth, innerHeight, false);
          cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
          const bob = moving ? Math.sin(b3Phase) * .035 : 0, shotgun = weapon === 'shotgun';
          cam.fov = 70; cam.updateProjectionMatrix();
          cam.position.set(hx, 1.65 + bob, hz); cam.lookAt(hx + Math.cos(aim), 1.65 + bob + Math.tan(pitch), hz + Math.sin(aim));
          const p = swing ? Math.sin(Math.min(1, swing.t / swing.dur) * Math.PI) : 0;
          b3.vg.visible = shotgun; b3.vm.visible = !!weapon && !shotgun;
          const rl = shotgun ? reload : null, open = !rl ? 0 : rl.closing ? Math.max(0, rl.t / .35) : rl.ins ? 1 : Math.min(1, Math.max(0, (.5 - rl.t) / .3));
          b3.view.position.set(Math.min(.24, .18 * cam.aspect) * (1 - open * .7), -.24 + bob * .5 + open * .05, -.15 + (flash > 0 ? .1 : 0) - open * .12);
          b3.view.rotation.set(rl ? open * .3 : flash > 0 ? .14 : -p * 1.4, open * .25, rl ? open * .2 : p * .5);
          b3.barrels.rotation.x = -open * .75;
          const q2 = rl && rl.ins && !rl.closing ? Math.min(1, 1 - rl.t / .55) : 1;
          b3.hand.visible = q2 < 1;
          b3.loads.forEach((sh, i) => {
            sh.visible = open > .1 && i < shells;
            const k2 = i === shells - 1 ? Math.min(1, q2 * 1.4) : 1;
            sh.position.z = .2 * (1 - k2); sh.position.y = -.14 * (1 - k2);
            if (i === shells - 1) b3.hand.position.set(sh.position.x, sh.position.y - .04, sh.position.z + .09);
          });
          crosshair(free); hurtT = Math.max(0, hurtT - dt); if (free) b3Items(dt, t); b3Hud(true);
          r.render(b3.scene, cam);
        } catch (err) { console.error(err); b3Fail = true; if (b3) b3.el.style.display = 'none'; }
      }

      // --- ЧАЙ МАСТЕРА И НАЧАЛЬНИКА ---
      const newCup = () => ({ fill: null, sips: 0, cool: 0 });
      const master = { x: 730, seatX: 730, state: 'sit', job: null, t: 0, facing: -1, cup: newCup() };
      const chief = { x: 670, seatX: 670, state: 'sit', job: null, t: 0, facing: -1, cup: newCup() };
      const bKettle = { state: 'idle', time: 0, hot: 0 };
      const fKettle = { state: 'idle', time: 0, hot: 0 }; // комната приёма пищи
      const tea = { chance: 0.25, ask: false, req: null, ignores: 0, held: null, out: false, outT: 75, walkX: 600, dir: 1 };
      function resetTea() { // шанс просьбы копится и между сменами, штрафы - только за смену
        for (const n of [master, chief]) Object.assign(n, { x: n.seatX, state: 'sit', job: null, cup: newCup() });
        Object.assign(bKettle, { state: 'idle', time: 0, hot: 0 });
        Object.assign(fKettle, { state: 'idle', time: 0, hot: 0 });
        Object.assign(tea, { ask: false, req: null, ignores: 0, held: null, out: false, outT: 75 });
      }
      const goKettle = (n, job) => { n.job = job; n.state = 'go'; };
      const fillCup = (c, kind) => { c.fill = kind; c.sips = MUG_SIPS; c.cool = SIP_COOLDOWN; };
      function updateWalker(n, dt) {
        const c = n.cup;
        if (n.state === 'go' || n.state === 'back') {
          const d = (n.state === 'go' ? KETTLE_X - 34 : n.seatX) - n.x, step = 90 * dt;
          n.facing = d >= 0 ? 1 : -1;
          if (Math.abs(d) > step) { n.x += n.facing * step; return; }
          n.x += d;
          if (n.state === 'back') { n.state = 'sit'; return; }
          if (n.job === 'pour') { n.state = 'pour'; n.t = 4; }
          else { Object.assign(bKettle, { state: 'heating', time: 0 }); kettleClick(); n.state = 'back'; }
        } else if (n.state === 'pour') {
          n.t -= dt;
          if (n.t <= 0) { fillCup(c, 'hot'); n.state = 'back'; }
        } else if (c.fill) {
          c.cool -= dt;
          if (c.cool <= 0) { c.cool = SIP_COOLDOWN; if (--c.sips <= 0) c.fill = null; }
        }
      }
      function updateTea(dt) {
        updateWalker(master, dt); updateWalker(chief, dt);
        if (fKettle.state === 'heating') {
          fKettle.time += dt;
          if (fKettle.time >= KETTLE_SEC) { fKettle.state = 'done'; fKettle.hot = HOT_KEEP_SEC; if (gameState.scene === 'room_food') kettleClick(); showToast('Чайник в комнате приёма пищи вскипел'); }
        } else if (fKettle.state === 'done' && (fKettle.hot -= dt) <= 0) fKettle.state = 'idle';
        const here = gameState.scene === 'room_chief', k = bKettle;
        if (k.state === 'heating') {
          k.time += dt;
          if (k.time >= KETTLE_SEC) { k.state = 'done'; k.hot = HOT_KEEP_SEC; if (here) kettleClick(); showToast('Чайник начальника вскипел'); }
        } else if (k.state === 'done' && (k.hot -= dt) <= 0) k.state = 'idle';
        // он сам поставил чайник - когда вскипит, идёт наливать
        if (chief.job === 'switch' && chief.state === 'sit' && k.state === 'done') goKettle(chief, 'pour');
        if (tea.held && !here) tea.held = null; // кружка остаётся в кабинете
        const free = !activeDialogue && !gameState.modalOpen && !isTransitioning;
        if (tea.ask && free) {
          tea.ask = false;
          if (here) startDialogue([bossSay('Иванна, будь добра, сделай мне чаю. Кружка на столе, чайник в углу.', 'neutral')], () => { tea.req = { t: 10 }; });
        }
        if (tea.req && free && !tea.held && k.state === 'idle' && (tea.req.t -= dt) <= 0) {
          tea.req = null; goKettle(chief, 'switch');
          if (++tea.ignores >= 2) changeDisp('boss', -1);
          else showToast('Евгений Викторович сам пошёл ставить чайник');
        }
        const talkingInWorkshop = gameState.scene === 'workshop' && activeDialogue?.some(line => line.speaker === 'Евгений Викторович');
        if (tea.out && (talkingInWorkshop || (gameState.scene === 'workshop' && (inventoryDialog.open || phoneDialog.open)))) return;
        tea.outT -= dt;
        if (tea.out) {
          tea.walkX += tea.dir * 55 * dt;
          if (tea.walkX > 1200) tea.dir = -1; else if (tea.walkX < 300) tea.dir = 1;
          if (tea.outT <= 0) { tea.out = false; tea.outT = 60 + Math.random() * 60; }
        } else if (tea.outT <= 0 && !here && !tea.req && !tea.ask && chief.state === 'sit' && chief.job !== 'switch') {
          tea.out = true; tea.outT = 25 + Math.random() * 15;
        }
      }
      function enterChief() {
        if (tea.out || tea.req || chief.cup.fill || chief.state !== 'sit' || chief.job === 'switch') return;
        if (Math.random() < tea.chance) { tea.chance = 0.25; tea.ask = true; chief.job = null; }
        else tea.chance += 0.2;
      }
      function bossCup() {
        const c = chief.cup;
        if (tea.held) {
          const kind = tea.held.fill; c.fill = kind; c.sips = tea.held.sips; c.cool = SIP_COOLDOWN; tea.held = null;
          if (!kind || !tea.req) return;
          tea.req = null;
          if (kind === 'hot') startDialogue([bossSay('О, горяченький! Спасибо, Иванна, выручила.', 'neutral')]);
          else startDialogue([bossSay('Это что, холодная вода с пакетиком? Иванна, чайник для чего стоит?')], () => changeDisp('boss', -1));
          return;
        }
        if (chief.state !== 'sit' || chief.job === 'switch') { showToast('Он уже сам делает себе чай'); return; }
        if (c.fill) { showToast('Начальник ещё пьёт из кружки'); return; }
        if (mug.where === 'hand' || heldExt || gameState.heldDrinks.length >= 2) { showToast('Руки заняты'); return; }
        tea.held = newCup();
      }
      function useBossKettle() {
        const k = bKettle, h = tea.held;
        if (chief.state === 'go' || chief.state === 'pour') { showToast('Подождите: чай наливает начальник'); return; }
        if (mug.where === 'hand') { useWithMug(k, () => { Object.assign(k, { state: 'heating', time: 0 }); kettleClick(); }); return; }
        const boil = () => { Object.assign(k, { state: 'heating', time: 0 }); kettleClick(); };
        if (h && k.state === 'done') { fillCup(h, 'hot'); kickTone('sine', 300, 900, 0.9, 0.12, 0, 60); showToast('Залили кипяток. Поставьте кружку на стол'); return; }
        if (h && !h.fill) {
          const pick = action => () => { ui.dialogueBox.classList.add('hidden'); activeDialogue = null; action(); };
          const choices = [{ label: '🚰 Налить холодную воду', pick: pick(() => fillCup(h, 'cold')) }];
          if (k.state === 'idle') choices.push({ label: '🔌 Включить чайник', pick: pick(boil) });
          choices.push({ label: 'Ничего', pick: pick(() => {}) });
          startDialogue([{ speaker: 'Иванна', text: k.state === 'heating' ? 'Чайник ещё греется.' : 'Что делаем?', choices }]);
          return;
        }
        if (k.state === 'idle') boil();
        else showToast(k.state === 'heating' ? 'Чайник греется: ещё ' + Math.ceil(KETTLE_SEC - k.time) + ' сек.' : 'Вода горячая. Возьмите кружку на столе');
      }
      // человек с кружкой: за столом или идёт к чайнику
      function drawTeaMan(n, groundY, look, deskX) {
        const c = n.cup, sip = n.state === 'sit' && c.fill && c.cool > SIP_COOLDOWN - 1.2;
        if (n.state === 'sit') {
          if (n === chief) { drawBossChair(n.x, groundY); ctx.fillStyle = '#3f444c'; ctx.fillRect(n.x - 24, groundY - 33, 24, 9); ctx.fillRect(n.x - 28, groundY - 30, 8, 27);
            ctx.save(); ctx.beginPath(); ctx.rect(n.x - 45, groundY - 130, 90, 101); ctx.clip(); drawCharacter(n.x, groundY + 2, { ...look, facing: -1 }); ctx.restore();
          } else drawSitter(n.x, groundY, -1, look);
          drawDesk(deskX, groundY, true);
          if (sip) drawSmallMug(n.x - 13, groundY - 62, c.fill, 1);
          else drawSmallMug(deskX - 34, groundY - 48, c.fill, c.fill === 'hot' ? 1 : 0);
        } else {
          if (n === master) drawChair(734, groundY, -1); else drawBossChair(670, groundY);
          drawDesk(deskX, groundY, true);
          drawCharacter(n.x, groundY, { ...look, facing: n.facing, walkPhase: n.state === 'pour' ? 0 : Date.now() / 110 });
          drawSmallMug(n.x + n.facing * 18, groundY - 40, c.fill, c.fill === 'hot' ? 1 : 0);
          if (n.state === 'pour') drawProgressBar(n.x, groundY - 120, 1 - n.t / 4, 'Наливает… ' + Math.ceil(n.t) + ' с');
        }
      }
      function drawBossChair(x, groundY) {
        const r = (c, a, b, w, h, rad) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x + a, groundY + b, w, h, rad); ctx.fill(); };
        r('#1c1210', 6, -108, 22, 84, 10); r('#3b1f16', 9, -104, 15, 76, 8);   // высокая кожаная спинка
        r('#5a2f20', 10, -101, 12, 17, 6);                                     // подголовник
        for (let i = 0; i < 4; i++) r('#d4a84f', 16, -78 + i * 12, 3, 3, 2);   // латунные пуговицы
        r('#2a160f', -18, -27, 44, 10, 5);                                     // сиденье
        r('#cbd5e1', -2, -17, 6, 11, 1); r('#94a3b8', -22, -7, 46, 4, 2);      // хромированная ножка
        for (const d of [-20, -7, 8, 21]) r('#0f172a', d - 3, -5, 7, 6, 3);
        r('#cbd5e1', 2, -44, 3, 18, 1); r('#1c1210', -12, -48, 28, 6, 3);      // подлокотник
      }
      function drawBossRoom(groundY, nearbyId) {
        const look = { isBoss: true };
        if (tea.out) { drawBossChair(670, groundY); drawDesk(630, groundY, true); drawSmallMug(596, groundY - 48, chief.cup.fill, 0); }
        else {
          react(fixedTarget('boss', chief.x).key, chief.x, () => drawTeaMan(chief, groundY, look, 630));
        }
        if (tea.held) { ctx.fillStyle = '#e7e2d6'; ctx.fillRect(589, groundY - 62, 15, 14); }
        drawKettle(groundY, false, bKettle);
        drawWaterBottle(905, groundY);
        if (nearbyId === 'boss_kettle') drawNameTag(KETTLE_X - 20, groundY - 128, 'Чайник начальника', true, tea.held || mug.where === 'hand' ? '[E] Налить' : '[E] Включить');
        if (nearbyId === 'boss_mug') drawNameTag(590, groundY - 96, 'Кружка начальника', true, tea.held ? '[E] Поставить' : '[E] Взять');
        if (tea.req && !activeDialogue && bKettle.state === 'idle') drawNameTag(670, groundY - 140, 'Ждёт чай: ' + Math.ceil(tea.req.t) + ' с', false);
        if (tea.out) drawNameTag(670, groundY - 130, 'Начальник вышел в цех', false);
      }

      // --- ЧАЙНИК И КРУЖКА ---
      const KETTLE_X = 828, KETTLE_SEC = 60, BOIL_SOUND_SEC = 10, HOT_KEEP_SEC = 180;
      const kettle = { state: 'idle', time: 0, hot: 0 }; // idle | heating | done
      const MUG_SIPS = 5, SIP_COOLDOWN = 6, SIP_SEC = 1.6;
      const mug = { where: 'desk', fill: null, sips: 0, cool: 0, sip: 0, steam: 0, skin: 'BIG BOSS' };
      let boil = null;

      function stopBoil() {
        if (!boil) return;
        try { boil.src.stop(); } catch (e) {}
        boil = null;
      }
      function startBoil() {
        ensureAudio();
        if (!audioCtx || boil) return;
        const n = audioCtx.sampleRate * 2, buffer = audioCtx.createBuffer(1, n, audioCtx.sampleRate), data = buffer.getChannelData(0);
        let last = 0, pop = 0;
        for (let i = 0; i < n; i++) {
          last = last * 0.94 + (Math.random() * 2 - 1) * 0.12;        // гул воды
          if (Math.random() < 0.0016) pop = 0.5 + Math.random() * 0.5; // пузыри
          pop *= 0.992;
          data[i] = last * 0.9 + pop * Math.sin(i * (0.05 + 0.03 * Math.sin(i / 900))) * 0.45;
        }
        const src = audioCtx.createBufferSource(), gain = audioCtx.createGain();
        src.buffer = buffer; src.loop = true; gain.gain.value = 0;
        src.connect(gain); gain.connect(audioCtx.destination); src.start();
        boil = { src, gain };
      }
      function kettleClick() {
        kickTone('square', 2400, 900, 0.03, 0.25);
        kickTone('triangle', 500, 180, 0.07, 0.35, 0.035);
      }
      function updateKettle(dt) {
        mug.steam = Math.max(0, mug.steam - dt);
        mug.cool = Math.max(0, mug.cool - dt);
        if (mug.sip > 0) mug.sip = Math.max(0, mug.sip - dt);
        if (kettle.state === 'heating') {
          kettle.time += dt;
          const left = KETTLE_SEC - kettle.time, here = gameState.scene === 'room_master' && !watching;
          if (left <= BOIL_SOUND_SEC) startBoil();
          if (boil) boil.gain.gain.value = here ? 0.1 + 0.6 * Math.min(1, 1 - left / BOIL_SOUND_SEC) : 0;
          if (left <= 0) {
            kettle.state = 'done'; kettle.hot = HOT_KEEP_SEC; stopBoil();
            if (here) kettleClick();
            showToast('Щёлк! Чайник вскипел');
            if (!master.cup.fill && master.state === 'sit') goKettle(master, 'pour');
          }
        } else if (kettle.state === 'done') {
          kettle.hot -= dt;
          if (kettle.hot <= 0) kettle.state = 'idle';
        }
      }
      function switchKettle() {
        kettle.state = 'heating'; kettle.time = 0; kettleClick();
      }
      function pourMug(kind) {
        mug.fill = kind; mug.sips = MUG_SIPS; mug.steam = kind === 'hot' ? HOT_KEEP_SEC : 0;
        kickTone('sine', 300, 900, 0.9, 0.12, 0, 60);
        showToast(kind === 'hot' ? 'Налила кипяток, чай заваривается' : 'Налила холодную воду');
      }
      function useKettle() {
        if (master.state === 'go' || master.state === 'pour') { showToast('Подождите: чай наливает мастер'); return; }
        useWithMug(kettle, switchKettle);
      }
      function useWithMug(kettle, switchOn) {
        const hot = kettle.state === 'done', holding = mug.where === 'hand';
        if (!holding) {
          if (kettle.state === 'idle') switchOn();
          else showToast(hot ? 'Вода горячая. Подойдите со своей кружкой' : 'Чайник греется: ещё ' + Math.ceil(KETTLE_SEC - kettle.time) + ' сек.');
          return;
        }
        if (hot && (mug.fill !== 'hot' || mug.sips < MUG_SIPS)) { pourMug('hot'); return; }
        if (hot) { showToast('Кружка уже полная'); return; }
        const pick = action => () => { ui.dialogueBox.classList.add('hidden'); action(); };
        const choices = [];
        if (!mug.fill) choices.push({ label: '🚰 Налить холодную воду', pick: pick(() => pourMug('cold')) });
        else choices.push({ label: '🫗 Вылить из кружки', pick: pick(() => { mug.fill = null; mug.sips = 0; mug.steam = 0; }) });
        if (kettle.state === 'idle') choices.push({ label: '🔌 Включить чайник', pick: pick(switchOn) });
        choices.push({ label: 'Ничего', pick: pick(() => {}) });
        startDialogue([{ speaker: 'Иванна', text: kettle.state === 'heating' ? 'Чайник ещё греется.' : 'Что делаем?', choices }]);
      }

      function drawWaterBottle(x, y) {
        const box = (dx, dy, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x + dx, y - dy, w, h, r); ctx.fill(); };
        box(-22, 62, 44, 62, [12, 12, 5, 5], 'rgba(96,165,250,0.7)'); // бутыль
        box(-7, 71, 14, 11, 2, 'rgba(96,165,250,0.85)');              // горлышко
        [50, 17].forEach(h => box(-23, h, 46, 5, 2, '#3b82f6'));      // рёбра
        box(-16, 58, 4, 52, 2, 'rgba(255,255,255,0.35)');             // блик
        box(-1, 72, 3, 66, 1, '#e2e8f0');                             // трубка
        box(-11, 77, 22, 7, 2, '#3b82f6');                            // помпа
        box(-10, 96, 20, 19, 3, '#d1d5db');
        box(-9, 108, 18, 13, [6, 6, 1, 1], '#3b82f6');
        box(-25, 86, 16, 4, 1, '#2563eb');                            // краник
        box(-25, 85, 4, 9, 1, '#2563eb');
        box(-18, 40, 36, 17, 2, '#f8fafc');
        ctx.fillStyle = '#1d4ed8'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('ВОДА', x, y - 28);
      }
      function drawKettle(groundY, near, kettle2, noStand) {
        const k0 = kettle2 || kettle;
        { const kettle = k0;
        const x = KETTLE_X, t = Date.now() / 1000, p = kettle.state === 'heating' ? kettle.time / KETTLE_SEC : 0;
        if (!noStand) {
        // стойка
        ctx.fillStyle = '#6e3b23'; ctx.fillRect(x - 28, groundY - 52, 56, 8);
        ctx.fillStyle = '#4a2a18'; ctx.fillRect(x - 24, groundY - 44, 6, 44); ctx.fillRect(x + 18, groundY - 44, 6, 44); ctx.fillRect(x - 24, groundY - 20, 48, 4);
        }
        // чайник, носик влево
        ctx.fillStyle = '#1f2937'; ctx.fillRect(x - 14, groundY - 56, 28, 4);
        ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.roundRect(x - 12, groundY - 82, 24, 26, [8, 8, 3, 3]); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - 11, groundY - 76); ctx.lineTo(x - 21, groundY - 82); ctx.lineTo(x - 11, groundY - 68); ctx.fill();
        ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + 12, groundY - 70, 9, -1.4, 1.4); ctx.stroke();
        ctx.fillStyle = '#1f2937'; ctx.fillRect(x - 5, groundY - 86, 10, 4);
        ctx.fillStyle = kettle.state === 'heating' ? '#22c55e' : '#475569';
        ctx.beginPath(); ctx.arc(x, groundY - 62, 3, 0, Math.PI * 2); ctx.fill();
        if (kettle.state === 'heating') { ctx.fillStyle = 'rgba(34,197,94,0.3)'; ctx.beginPath(); ctx.arc(x, groundY - 62, 7, 0, Math.PI * 2); ctx.fill(); }
        // пар: чем ближе к кипению, тем гуще
        const power = kettle.state === 'heating' ? Math.max(0, p - 0.25) / 0.75 : kettle.state === 'done' ? Math.max(0, 1 - (HOT_KEEP_SEC - kettle.hot) / 25) : 0;
        for (let i = 0; i < Math.round(power * 16); i++) {
          const k = (t * (0.5 + power) + i * 0.137) % 1;
          ctx.fillStyle = 'rgba(248,250,252,' + (1 - k) * (0.25 + 0.55 * power) + ')';
          ctx.beginPath(); ctx.arc(x - 22 - k * 14 + Math.sin(i * 3 + t * 3) * 4 * k, groundY - 83 - k * (25 + 40 * power), 2 + k * (3 + 6 * power), 0, Math.PI * 2); ctx.fill();
        }
        if (kettle.state === 'heating') drawProgressBar(x, groundY - 100, p, 'Греется… ' + Math.ceil(KETTLE_SEC - kettle.time) + ' с');
        if (near) drawNameTag(x - 20, groundY - 128, 'Электрочайник', true, mug.where === 'hand' ? '[E] Налить' : kettle.state === 'idle' ? '[E] Включить' : '[E] Осмотреть');
      }

      }
      function drawSmallMug(x, y, fill, steam) {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(x - 6, y - 13, 12, 13);
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 7, y - 7, 3.5, -1.4, 1.4); ctx.stroke();
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 0.8; ctx.strokeRect(x - 6, y - 13, 12, 13);
        ctx.fillStyle = '#b91c1c'; ctx.font = 'bold 5px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('BOSS', x, y - 5);
        if (fill) { ctx.fillStyle = fill === 'hot' ? '#8a4a12' : '#60a5fa'; ctx.fillRect(x - 5, y - 13, 10, 2.5); }
        if (steam > 0) for (let i = 0; i < 4; i++) {
          const k = (Date.now() / 1400 + i / 4) % 1;
          ctx.fillStyle = 'rgba(248,250,252,' + (1 - k) * 0.7 + ')';
          ctx.beginPath(); ctx.arc(x + Math.sin(k * 7 + i) * 3, y - 16 - k * 18, 1.5 + k * 2.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Стул и человек, сидящий за столом (лицом в сторону facing)
      function drawChair(x, groundY, facing) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(x - facing * 17 - 3, groundY - 62, 6, 40);       // спинка
        ctx.fillRect(x - 17, groundY - 26, 34, 6);                    // сиденье
        ctx.fillRect(x - 3, groundY - 20, 6, 14);                     // ножка
        ctx.fillRect(x - 15, groundY - 7, 30, 4);
        ctx.fillStyle = '#0f172a';
        for (const d of [-13, 13]) { ctx.beginPath(); ctx.arc(x + d, groundY - 2, 3, 0, Math.PI * 2); ctx.fill(); }
      }
      function drawSitter(x, groundY, facing, look) {
        drawChair(x, groundY, facing);
        const pants = look.pantsColor || '#3f444c';
        ctx.fillStyle = pants;
        ctx.fillRect(facing < 0 ? x - 24 : x, groundY - 33, 24, 9); // бедро
        ctx.fillRect(x + facing * 24 - 4, groundY - 30, 8, 27);      // голень
        ctx.fillStyle = '#111827'; ctx.fillRect(x + facing * 24 - 5 + (facing < 0 ? -3 : 0), groundY - 5, 13, 5);
        ctx.save(); ctx.beginPath(); ctx.rect(x - 45, groundY - 130, 90, 101); ctx.clip();
        drawCharacter(x, groundY + 2, { ...look, facing });
        ctx.restore();
      }

      // --- ВИД ЗА СТОЛОМ (3D, от первого лица) ---
      let seat = null, seat3d = null;

      function canvasTexture(w, h, paint) {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        paint(c.getContext('2d'), w, h);
        const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
        return tex;
      }
      function mugTexture(skin) { // сюда потом можно добавить картинки-скины
        return canvasTexture(512, 180, (g, w, h) => {
          g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h);
          g.fillStyle = '#111827'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = '900 46px Inter, Arial, sans-serif'; g.fillText(skin, w / 2, h / 2, 170);
          g.fillStyle = '#b91c1c'; g.fillRect(w / 2 - 90, h / 2 + 32, 180, 7);
        });
      }

      function buildSeat3d() {
        const T = THREE, renderer = new T.WebGLRenderer({ antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        const root = document.createElement('div');
        root.id = 'seat-view';
        root.style.cssText = 'position:fixed;inset:0;z-index:25;background:#1e293b;touch-action:none;display:none';
        renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
        const bar = document.createElement('div');
        bar.style.cssText = 'position:absolute;left:0;right:0;top:max(8px,env(safe-area-inset-top));display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:0 8px';
        const button = (label, action) => {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
          b.style.cssText = 'padding:10px 16px;border-radius:12px;border:2px solid #f59e0b;background:rgba(15,23,42,.92);color:#fde68a;font:700 14px Inter,sans-serif';
          b.addEventListener('click', () => { b.blur(); if (!activeDialogue) action(); });
          bar.appendChild(b); return b;
        };
        button('🚶 Встать', standUp);
        root.append(renderer.domElement, bar);
        document.body.appendChild(root);

        const scene = new T.Scene(); scene.background = new T.Color(0x2b3440);
        const camera = new T.PerspectiveCamera(52, 1, 0.05, 20);
        camera.position.set(0, 1.27, 0.62); camera.rotation.order = 'YXZ';
        scene.add(new T.HemisphereLight(0xfff4e0, 0x4a3f38, 2.1));
        const sun = new T.DirectionalLight(0xffe2b8, 1.4); sun.position.set(-1.5, 3, 1.5); scene.add(sun);
        const mat = (color, extra) => new T.MeshStandardMaterial({ color, roughness: 0.75, ...extra });
        const add = (geo, material, x, y, z, parent = scene) => {
          const m = new T.Mesh(geo, material.isMaterial || Array.isArray(material) ? material : mat(material));
          m.position.set(x, y, z); parent.add(m); return m;
        };
        const box = (w, h, d, m, x, y, z, p) => add(new T.BoxGeometry(w, h, d), m, x, y, z, p);
        const picture = (w, h, tex, x, y, z, p) => add(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }), x, y, z, p);

        // комната
        box(5, 3, 0.1, 0xd9d3c5, 0, 1.5, -1.2); box(5, 0.75, 0.02, 0x8f9bab, 0, 0.375, -1.14);
        box(0.1, 3, 3, 0xcfc8b9, -1.9, 1.5, 0); box(0.1, 3, 3, 0xcfc8b9, 1.9, 1.5, 0);
        box(5, 0.1, 4, 0x6b4a2c, 0, -0.05, 0);
        picture(0.62, 0.42, canvasTexture(620, 420, (g, w, h) => {
          g.fillStyle = '#1d4e89'; g.fillRect(0, 0, w, h); g.strokeStyle = '#dbeafe'; g.lineWidth = 4;
          g.strokeRect(20, 20, w - 40, h - 40); g.strokeRect(90, 160, 440, 120);
          for (const x of [150, 250, 370, 470]) { g.beginPath(); g.arc(x, 300, 34, 0, Math.PI * 2); g.stroke(); }
          g.fillStyle = '#fff'; g.font = 'bold 34px Arial'; g.fillText('ПОЛУВАГОН 12-132', 40, 80);
        }), -0.95, 1.45, -1.12);
        winTexture = canvasTexture(550, 500, paintSeatWindow);
        picture(0.55, 0.5, winTexture, 1.05, 1.45, -1.12);

        // стол: ДСП, декор «каштан»
        const wood = canvasTexture(1024, 512, (g, w, h) => {
          g.fillStyle = '#6a321c'; g.fillRect(0, 0, w, h);
          let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
          for (let i = 0; i < 260; i++) {
            const y = rnd() * h, amp = 3 + rnd() * 12, phase = rnd() * 7;
            g.strokeStyle = rnd() < 0.55 ? 'rgba(48,18,8,' + (0.15 + rnd() * 0.35) + ')' : 'rgba(176,101,52,' + (0.12 + rnd() * 0.3) + ')';
            g.lineWidth = 0.6 + rnd() * 3.5; g.beginPath();
            for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / 170 + phase) * amp);
            g.stroke();
          }
          for (let i = 0; i < 5; i++) {
            const x = rnd() * w, y = rnd() * h;
            for (let r = 4; r < 24; r += 5) { g.strokeStyle = 'rgba(45,16,6,0.45)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r * 2.6, r * 0.6, 0, 0, Math.PI * 2); g.stroke(); }
          }
        });
        const top = mat(0xffffff, { map: wood, roughness: 0.5 }), edge = mat(0x4f2414);
        box(1.7, 0.04, 0.82, [edge, edge, top, edge, edge, edge], 0, 0.73, -0.24);
        for (const x of [-0.82, 0.82]) box(0.035, 0.72, 0.76, edge, x, 0.36, -0.26);

        // монитор
        const clickable = [];
        const screenTex = canvasTexture(1024, 576, (g, w, h) => {
          const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#0b3d91'); bg.addColorStop(0.55, '#1e88e5'); bg.addColorStop(1, '#4fc3f7');
          g.fillStyle = bg; g.fillRect(0, 0, w, h);
          g.textAlign = 'center';
          [['💻', 'SAP'], ['📊', 'PowerPoint'], ['📁', 'Яой'], ['🌐', 'Chrome']].forEach(([icon, label], i) => {
            g.font = '64px sans-serif'; g.fillText(icon, 80, 90 + i * 118);
            g.font = 'bold 22px Arial'; g.fillStyle = '#fff'; g.fillText(label, 80, 122 + i * 118);
          });
          g.fillStyle = '#0f172a'; g.fillRect(0, h - 48, w, 48);
          g.fillStyle = '#e2e8f0'; g.font = 'bold 22px Arial'; g.fillText('⊞ Пуск', 70, h - 16); g.fillText('Iva (ЖД Цех)', w / 2, h - 16);
        });
        const monitorZ = -0.46;
        clickable.push(box(0.7, 0.43, 0.035, 0x141518, 0, 1.08, monitorZ));
        clickable.push(picture(0.665, 0.374, screenTex, 0, 1.093, monitorZ + 0.019));
        picture(0.09, 0.022, canvasTexture(180, 44, (g, w, h) => {
          g.fillStyle = '#141518'; g.fillRect(0, 0, w, h); g.fillStyle = '#cbd5e1'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText('DELL', w / 2, 33);
        }), 0, 0.884, monitorZ + 0.019);
        box(0.06, 0.13, 0.03, 0x141518, 0, 0.82, monitorZ - 0.02);
        box(0.26, 0.015, 0.17, 0x141518, 0, 0.757, monitorZ);

        // клавиатура и мышь
        box(0.46, 0.022, 0.17, 0x1b1e24, -0.05, 0.761, -0.08);
        const key = new T.BoxGeometry(0.026, 0.012, 0.024), keyMat = mat(0x333945);
        for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) {
          if (r === 4 && c > 3 && c < 9) continue;
          add(key, keyMat, -0.253 + c * 0.031, 0.777, -0.14 + r * 0.03);
        }
        box(0.15, 0.012, 0.024, keyMat, -0.052, 0.777, -0.02);
        box(0.22, 0.004, 0.2, 0x111318, 0.33, 0.752, -0.07);
        add(new T.SphereGeometry(1, 24, 16), mat(0x262a33, { roughness: 0.4 }), 0.32, 0.765, -0.07).scale.set(0.034, 0.022, 0.054);
        box(0.008, 0.006, 0.022, 0x60a5fa, 0.32, 0.787, -0.09);

        // руки Иванны
        const skin = mat(0xf0c2a0), sleeve = mat(0x5b626e), red = mat(0xdc2626);
        const limb = (from, to, r, m, parent) => {
          const a = new T.Vector3(...from), b = new T.Vector3(...to), dir = b.clone().sub(a);
          const mesh = add(new T.CapsuleGeometry(r, dir.length(), 4, 12), m, 0, 0, 0, parent);
          mesh.position.copy(a).addScaledVector(dir, 0.5);
          mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
          return mesh;
        };
        const hands = [];
        for (const [x, y, z, side] of [[-0.16, 0.818, 0.035, -1], [0.32, 0.812, -0.01, 1]]) {
          const hand = new T.Group(); scene.add(hand); hands.push(hand);
          add(new T.SphereGeometry(1, 20, 14), skin, x, y, z, hand).scale.set(0.043, 0.022, 0.048);
          for (let i = 0; i < 4; i++) {
            const fx = x + (i - 1.5) * 0.021;
            limb([fx, y + 0.004, z - 0.03], [fx + (i - 1.5) * 0.004, y - 0.022, z - 0.085 + Math.abs(i - 1.5) * 0.008], 0.0095, skin, hand);
          }
          limb([x - side * 0.035, y - 0.004, z], [x - side * 0.07, y - 0.026, z - 0.04], 0.012, skin, hand);
          limb([x, y, z + 0.035], [x + side * 0.02, y + 0.004, z + 0.09], 0.027, skin, hand);
          limb([x + side * 0.024, y + 0.006, z + 0.11], [x + side * 0.032, y + 0.007, z + 0.125], 0.041, red, hand);
          limb([x + side * 0.034, y + 0.008, z + 0.15], [x + side * 0.14, y - 0.01, z + 0.48], 0.043, sleeve, hand);
        }

        // подставка и кружка
        add(new T.CylinderGeometry(0.072, 0.072, 0.008, 32), mat(0x2f3b2f), 0.55, 0.754, -0.08);
        const hidden = new T.MeshBasicMaterial({ visible: false });
        const coaster = add(new T.CylinderGeometry(0.1, 0.1, 0.03, 16), hidden, 0.55, 0.765, -0.08);
        const cup = new T.Group(); cup.position.set(0.55, 0.758, -0.08); scene.add(cup);
        const cupHit = add(new T.CylinderGeometry(0.085, 0.085, 0.17, 12), hidden, 0, 0.075, 0, cup);
        const skinMat = mat(0xffffff, { map: mugTexture(mug.skin), roughness: 0.35 }), china = mat(0xf4f1ea, { roughness: 0.35 });
        const shell = add(new T.CylinderGeometry(0.052, 0.049, 0.115, 40, 1, true), skinMat, 0, 0.0575, 0, cup);
        shell.rotation.y = Math.PI - 0.66;
        add(new T.CylinderGeometry(0.046, 0.044, 0.108, 40, 1, true), mat(0xe8e3d8, { side: T.BackSide }), 0, 0.061, 0, cup);
        add(new T.CylinderGeometry(0.049, 0.049, 0.008, 40), china, 0, 0.004, 0, cup);
        add(new T.TorusGeometry(0.052, 0.0045, 8, 40), china, 0, 0.115, 0, cup).rotation.x = Math.PI / 2;
        add(new T.TorusGeometry(0.031, 0.009, 10, 24, Math.PI), china, 0.05, 0.06, 0, cup).rotation.z = -Math.PI / 2;
        const drink = add(new T.CircleGeometry(0.046, 32), mat(0x8a4a12, { roughness: 0.15 }), 0, 0.102, 0, cup);
        drink.rotation.x = -Math.PI / 2;
        clickable.push(coaster, cupHit);
        // правая рука, которая держит кружку за ручку (двигается вместе с ней)
        const grip = new T.Group(); cup.add(grip);
        add(new T.SphereGeometry(1, 20, 14), skin, 0.105, 0.06, 0.004, grip).scale.set(0.027, 0.042, 0.036);
        for (let i = 0; i < 4; i++) {
          const y = 0.087 - i * 0.019;
          limb([0.108, y, -0.014], [0.066, y - 0.004, -0.028], 0.0092, skin, grip);
        }
        limb([0.103, 0.092, 0.014], [0.06, 0.098, 0.03], 0.0115, skin, grip);
        limb([0.115, 0.04, 0.012], [0.15, 0.002, 0.045], 0.026, skin, grip);
        limb([0.158, -0.006, 0.054], [0.17, -0.02, 0.068], 0.038, red, grip);
        limb([0.18, -0.032, 0.08], [0.23, -0.3, 0.26], 0.041, sleeve, grip);
        const puff = canvasTexture(64, 64, g => {
          const r = g.createRadialGradient(32, 32, 2, 32, 32, 30);
          r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = r; g.fillRect(0, 0, 64, 64);
        });
        const steam = Array.from({ length: 12 }, () => {
          const s = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false }));
          scene.add(s); return s;
        });
        // стаканчики из кофеаппарата, оставленные на столе
        const paper = [0, 1].map(i => {
          const g = new T.Group(); g.position.set(-0.55 - i * 0.11, 0.75, -0.2); scene.add(g);
          add(new T.CylinderGeometry(0.036, 0.027, 0.1, 24), mat(0xf8fafc), 0, 0.05, 0, g);
          add(new T.CylinderGeometry(0.034, 0.031, 0.035, 24), mat(0x92400e), 0, 0.05, 0, g);
          return g;
        });

        // обзор: мышь или палец плавно поворачивают голову
        const aim = { yaw: 0, pitch: 0 }, now = { yaw: 0, pitch: 0 }, ray = new T.Raycaster();
        const clamp = (v, m) => Math.max(-m, Math.min(m, v));
        let press = null;
        const el = renderer.domElement;
        el.addEventListener('pointerdown', e => { press = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, moved: 0 }; el.setPointerCapture(e.pointerId); });
        el.addEventListener('pointermove', e => {
          if (press) {
            press.moved = Math.max(press.moved, Math.hypot(e.clientX - press.x, e.clientY - press.y));
          }
          if (e.pointerType === 'mouse') {
            aim.yaw = clamp((0.5 - e.clientX / innerWidth) * 1.4, 0.65);
            aim.pitch = clamp((0.5 - e.clientY / innerHeight) * 0.75, 0.35);
          } else if (press) {
            aim.yaw = clamp(aim.yaw + (e.clientX - press.px) / innerWidth * 1.6, 0.65);
            aim.pitch = clamp(aim.pitch + (e.clientY - press.py) / innerHeight * 1.0, 0.35);
          }
          if (press) { press.px = e.clientX; press.py = e.clientY; }
        });
        el.addEventListener('pointercancel', () => { press = null; });
        el.addEventListener('pointerup', e => {
          const tap = press && press.moved < 10;
          press = null;
          if (!tap || activeDialogue) return;
          ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
          const hit = ray.intersectObjects(clickable)[0];
          if (!hit) return;
          if (hit.object === cupHit) mug.where === 'hand' ? sipMug() : takeMug();
          else if (hit.object === coaster) { if (mug.where === 'hand') putMug(); else takeMug(); }
          else openPcMenuModal();
        });

        let w = 0, h = 0;
        return {
          root, aim, now,
          draw() {
            if (w !== innerWidth || h !== innerHeight) {
              w = innerWidth; h = innerHeight;
              renderer.setSize(w, h, false);
              camera.aspect = w / h;
              camera.fov = camera.aspect > 1.35 ? 52 : Math.min(84, 2 * Math.atan(0.7 / camera.aspect) * 180 / Math.PI);
              camera.updateProjectionMatrix();
            }
            now.yaw += (aim.yaw - now.yaw) * 0.08; now.pitch += (aim.pitch - now.pitch) * 0.08;
            camera.rotation.set(-0.31 + now.pitch, now.yaw, 0);
            const t = performance.now() / 1000, held = mug.where === 'hand';
            grip.visible = held; hands[1].visible = !held;
            camera.updateMatrixWorld();
            // k: 0 - кружка в руке перед собой, 1 - у рта
            const p = mug.sip > 0 ? 1 - mug.sip / SIP_SEC : 0;
            const k = Math.min(1, Math.min(p / 0.35, (1 - p) / 0.3));
            const ease = k > 0 ? k * k * (3 - 2 * k) : 0;
            const goal = held ? new T.Vector3(0.19, 0.88, 0.07) : new T.Vector3(0.55, 0.758, -0.08);
            if (ease) goal.lerp(camera.localToWorld(new T.Vector3(0.015, -0.14, -0.25)), ease);
            if (mug.sip > 0) cup.position.copy(goal); else cup.position.lerp(goal, 0.2);
            cup.rotation.x = (held ? 0.28 : 0) + ease * 0.5; // в руке чуть наклонена, чтобы было видно, сколько осталось
            const level = mug.fill ? mug.sips / MUG_SIPS : 0;
            drink.visible = level > 0;
            drink.position.y = 0.014 + 0.088 * level;
            drink.material.color.set(mug.fill === 'hot' ? 0x7a3d0c : 0x9cc9e8);
            steam.forEach((puffSprite, i) => {
              const q = (t * 0.45 + i / steam.length) % 1;
              puffSprite.visible = mug.fill === 'hot' && mug.steam > 0 && !ease;
              puffSprite.position.set(cup.position.x + Math.sin(q * 6 + i) * 0.018 * q, cup.position.y + 0.112 + q * 0.17, cup.position.z);
              puffSprite.scale.setScalar(0.03 + q * 0.07); puffSprite.material.opacity = (1 - q) * 0.55;
            });
            paper.forEach((g, i) => { g.visible = i < gameState.deskDrinks.length; });
            renderer.render(scene, camera);
          }
        };
      }

      function takeMug() {
        if (tea.held) { showToast('Руки заняты'); return; }
        if (gameState.heldDrinks.length >= 2) showToast('Руки заняты');
        else mug.where = 'hand';
      }
      function putMug() { mug.where = 'desk'; mug.sip = 0; }

      function slurpSound() {
        ensureAudio();
        if (!audioCtx) return;
        const t = audioCtx.currentTime, len = Math.floor(audioCtx.sampleRate * 0.7);
        const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate), data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / 190)) * Math.sin(Math.PI * i / len);
        const src = audioCtx.createBufferSource(), band = audioCtx.createBiquadFilter(), gain = audioCtx.createGain();
        src.buffer = buffer; band.type = 'bandpass'; band.Q.value = 2.5;
        band.frequency.setValueAtTime(900, t); band.frequency.exponentialRampToValueAtTime(2600, t + 0.7);
        gain.gain.value = 0.3;
        src.connect(band); band.connect(gain); gain.connect(audioCtx.destination); src.start(t);
        kickTone('sine', 320, 110, 0.14, 0.4, 0.82); // глоток
      }
      // нажатие на кружку в руке
      function sipMug() {
        if (mug.sip > 0) return;
        if (!mug.fill) { showToast('Кружка пустая'); return; }
        if (mug.cool > 0) { showToast('Следующий глоток через ' + Math.ceil(mug.cool) + ' сек.'); return; }
        mug.sip = SIP_SEC; mug.cool = SIP_COOLDOWN;
        setTimeout(() => { // к этому моменту кружка уже у рта
          slurpSound();
          mug.sips = Math.max(0, mug.sips - 1);
          if (!mug.sips) { mug.fill = null; mug.steam = 0; showToast('Кружка допита'); }
        }, 600);
      }

      function sitAtPc() {
        if (heldExt) { startDialogue([{ speaker: 'Иванна', text: 'Сначала положу огнетушитель.' }]); return; }
        gameState.playerX = 324; gameState.facing = -1; gameState.walkPhase = 0;
        gameState.isMovingLeft = gameState.isMovingRight = false;
        try { if (!seat3d) seat3d = buildSeat3d(); }
        catch (e) { console.warn(e); openPcMenuModal(); return; } // без 3D сразу открываем компьютер
        seat3d.aim.yaw = seat3d.aim.pitch = seat3d.now.yaw = seat3d.now.pitch = 0;
        seat = true;
      }
      function standUp() {
        seat = null;
        if (seat3d) seat3d.root.style.display = 'none';
      }
      function seatFrame() {
        if (seat && gameState.scene !== 'room_master') standUp();
        if (!seat) return;
        inspectorGrace = Math.max(inspectorGrace, 3);
        const visible = !watching;
        seat3d.root.style.display = visible ? 'block' : 'none';
        if (visible) seat3d.draw();
      }
      window.addEventListener('keydown', e => { if (seat && e.code === 'Escape' && !gameState.modalOpen && !activeDialogue) standUp(); });

      function sceneZoom(scene, width, height) {
        if (scene === 'yard') {
          // Запас над крышей заводоуправления и верхушками труб.
          const verticalFit = Math.max(.1, (height * .78 - 48) / 340);
          return Math.min(.92, verticalFit, width > height ? width / 1180 : 1);
        }
        if (scene === 'checkpoint_street') return Math.min(.92, width / 640, Math.max(.1, (height * .78 - 42) / 330));
        if (width <= height || height > 540) return 1;
        // Низкий экран приближает сцену относительно пола, не сужая её до портретного кадра.
        return 1 + Math.min(0.34, (560 - height) / 750);
      }

      function framedCameraX(sceneW, viewW, focusX) {
        return sceneW < viewW ? (sceneW - viewW) / 2 : Math.max(0, Math.min(sceneW - viewW, focusX - viewW / 2));
      }

      function gameLoop() {
        if (mmOpen || document.getElementById('orientation-blocker').open) { setRainVolume(0); lastFrameTime = performance.now(); requestAnimationFrame(gameLoop); return; }
        mmSave();
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
        lastFrameTime = now;

        const dpr = Math.max(1, window.devicePixelRatio || 1);
        const cw = window.innerWidth, ch = window.innerHeight;
        if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
          canvas.width = Math.floor(cw * dpr); canvas.height = Math.floor(ch * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const groundY = Math.floor(ch * 0.72);
        const worldW = getCurrentWorldWidth();

        // Прогресс переодевания Иванны внутри камеры шкафчика
        if (gameState.isPlayerChanging) {
          gameState.playerChangeProgress += dt / 2.2;
          const pct = Math.min(100, Math.floor(gameState.playerChangeProgress * 100));
          if (ui.lockerLoadingBar) ui.lockerLoadingBar.style.width = pct + '%';
          if (ui.lockerLoadingPct) ui.lockerLoadingPct.textContent = pct + '%';
          if (gameState.playerChangeProgress >= 1) {
            gameState.isPlayerChanging = false;
            gameState.playerChangeProgress = 0;
            gameState.playerOutfit = gameState.playerPendingOutfit;
            gameState.playerPendingOutfit = null;
            if (ui.lockerLoadingOverlay) ui.lockerLoadingOverlay.classList.add('hidden');
            setLockerButtonsDisabled(false);
            drawLockerModalCanvas();
          }
        }

        // Прогресс купания Иванны в душевой
        if (gameState.isPlayerShowering) {
          gameState.playerShowerProgress += dt / 5.0;
          if (gameState.playerShowerProgress >= 1) {
            gameState.isPlayerShowering = false;
            gameState.playerShowerIdx = -1;
            gameState.playerShowerProgress = 0;
            startDialogue([{ speaker: 'Иванна', text: 'Ох, как хорошо освежилась! Можно идти обратно в раздевалку к шкафчику №21.' }]);
          }
        }

        if (!activeDialogue && !gameState.modalOpen && !isTransitioning && !kick && !watching && !seat && !gameState.isPlayerChanging && !gameState.isPlayerShowering) {
          if (gameState.isSitting && (gameState.isMovingLeft || gameState.isMovingRight)) {
            gameState.isSitting = false;
          }
          if (!gameState.isSitting && !b3Active) {
            const speed = 260 * dt;
            const prevX = gameState.playerX;
            if (gameState.isMovingLeft) { gameState.playerX -= speed; gameState.facing = -1; gameState.walkPhase += dt * 10; }
            else if (gameState.isMovingRight) { gameState.playerX += speed; gameState.facing = 1; gameState.walkPhase += dt * 10; }
            else gameState.walkPhase = 0;
            if (gameState.scene === 'checkpoint' && Date.now() >= turnstileOpenUntil) {
              const L = CP_TURNSTILE_X - 34, R = CP_TURNSTILE_X + 34;
              if (gameState.isMovingRight && prevX <= L) gameState.playerX = Math.min(gameState.playerX, L);
              if (gameState.isMovingLeft && prevX >= R) gameState.playerX = Math.max(gameState.playerX, R);
            }
            gameState.playerX = Math.max(46, Math.min(worldW - 46, gameState.playerX));
          }
        }

        if (gameState.drinkAnimTimer > 0) gameState.drinkAnimTimer--;
        updateBus(dt);
        updateBusSound();
        updateExtinguishers(dt, groundY);
        updateSafety(dt);
        updateZombies(dt);
        const actionLabel = ui.btnAction.querySelector('span');
        const actionText = canSprayNow() || spraying ? 'Поливать' : canAttack() ? 'Удар' : 'Действие';
        if (actionLabel.textContent !== actionText) actionLabel.textContent = actionText;
        updateWeather(dt);
        updateVendingQueue(dt);
        updateWorkshopChat(dt);
        updateSmokingAreaChat(dt);
        updateOfficeNPCs(dt);
        updateZhenyaGreeting();
        updateTree(dt);
        updateCourier(dt);
        updateKick(dt);
        updateKettle(dt);
        updateTea(dt);
        updateWatch();
        updateSboNPCs(dt);

        if (gameState.scene === 'workshop' && Math.random() < 0.25) {
          sparks.push({ x: 1565, y: groundY - 72, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 4, life: 22 });
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i]; s.x += s.vx; s.y += s.vy; s.vy += 0.2; s.life--;
          if (s.life <= 0) sparks.splice(i, 1);
        }

        // пока следим за Женей, рисуем его этаж; Иванна остаётся там, где была
        const realScene = gameState.scene;
        const view = watching ? watchLast || watchView() : null;
        if (view) {
          gameState.scene = view.scene;
          if (view.scene !== realScene) updateOfficeNPCs(dt);
        }
        const showPlayer = gameState.scene === realScene;
        const zoom = sceneZoom(gameState.scene, cw, ch);
        const viewW = cw / zoom;
        const sceneW = getCurrentWorldWidth();
        const focusX = view ? view.x : kick ? kick.x : gameState.playerX;
        const yardView = gameState.scene === 'yard' && viewW >= 1180;
        const yardCenter = Math.max(focusX - viewW * .44, Math.min(focusX + viewW * .44, 1158));
        const targetCamX = framedCameraX(sceneW, viewW, yardView ? yardCenter : focusX);
        if ((view && view.scene !== gameLoop.viewScene) || gameLoop.viewW !== viewW) cameraX = targetCamX;
        gameLoop.viewScene = view ? view.scene : null;
        gameLoop.viewW = viewW;
        cameraX += (targetCamX - cameraX) * 0.14;

        const outdoor = gameState.scene === 'yard' || gameState.scene === 'checkpoint_street';
        const screenGround = outdoor ? ch * .78 : groundY;
        const viewTop = groundY - screenGround / zoom, viewBottom = viewTop + ch / zoom;
        ctx.clearRect(0, 0, cw, ch);
        ctx.save(); ctx.translate(0, screenGround - groundY * zoom); ctx.scale(zoom, zoom); ctx.translate(-cameraX, 0);
        const timeSec = Date.now() * 0.001;
        switch (gameState.scene) {
          case 'workshop': drawWorkshop(groundY); break;
          case 'room_master':
          case 'room_econ':
          case 'room_chief': drawRoom(groundY); break;
          case 'room_food': drawFoodRoom(groundY); break;
          case 'yard': drawYard(groundY, viewW, viewTop, viewBottom); break;
          case 'checkpoint_street': drawCheckpointStreet(groundY, viewW); break;
          case 'checkpoint': drawCheckpoint(groundY); break;
          case 'office':
          case 'office_2f': drawOffice(groundY); break;
          case 'sbo_hall': drawSboHall(groundY); break;
          case 'sbo_toilet': drawSboToilet(groundY); break;
          case 'sbo_men': drawSboLockerRoom(groundY, false); break;
          case 'sbo_women': drawSboLockerRoom(groundY, true); break;
          case 'sbo_men_shower': drawSboShower(groundY, false, timeSec); break;
          case 'sbo_women_shower': drawSboShower(groundY, true, timeSec); break;
        }
        drawExtinguisherScene(groundY);
        drawSafety(groundY);
        drawZombies(groundY);
        const nearExt = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const dOff = gameState.drinkAnimTimer > 0 ? Math.sin((gameState.drinkAnimTimer / 28) * Math.PI) : 0;
        if (showPlayer) {
        if (!seat) drawCharacter(gameState.playerX, groundY - (gameState.isSitting && gameState.scene === 'checkpoint_street' ? 16 : 0), {
          facing: gameState.facing * spinFacing(), isPlayer: true, walkPhase: gameState.walkPhase,
          drinksCount: gameState.heldDrinks.length, drinkingOffset: dOff,
          playerOutfit: gameState.playerOutfit,
          isCrouched: gameState.isSitting
        });
        if (gameState.scene === 'checkpoint') drawCheckpointFront(groundY);
        drawHeldHammer(groundY);
        drawExtinguisherFront(groundY);
        if (mug.where === 'hand' && !seat) drawSmallMug(gameState.playerX + gameState.facing * 16, groundY - 34, mug.fill, mug.steam);
        if (tea.held) drawSmallMug(gameState.playerX + gameState.facing * 20, groundY - 38, tea.held.fill, tea.held.fill === 'hot' ? 1 : 0);
        if (tea.out && gameState.scene === 'workshop') {
          drawCharacter(tea.walkX, groundY, { isBoss: true, facing: tea.dir, walkPhase: activeDialogue || gameState.modalOpen ? 0 : Date.now() / 140 });
          if (nearExt?.id === 'boss') drawNameTag(tea.walkX, groundY - 126, 'Евгений Викторович', true, '[E] Поговорить');
        }
        }
        if (nearExt && gameState.scene === 'workshop' && /^bench_[12]$/.test(nearExt.id)) {
          const hint = hammerFrom !== null ? '[E] Положить' : '[E] Взять';
          drawNameTag(nearExt.x, groundY - 112, 'Молоток', true, hint);
        }
        if (nearExt && nearExt.id.startsWith('ext_')) {
          const e = extinguishers.find(item => item.id === nearExt.id);
          drawNameTag(e.x, groundY - 140, 'Огнетушитель ' + e.type + ' · ' + Math.round(e.charge * 100) + '%', true, '[E] Взять');
        }
        const hp = tree.helper;
        if (hp && gameState.scene === 'office' && hp.phase !== 'go') {
          const man = hp.phase === 'man';
          drawProgressBar(hp.who.x, groundY - (man ? 142 : 118), hp.time / (man ? HELP_SEC : LIFT_SEC), man ? 'Помогает встать…' : 'Поднимает ёлку…');
        }
        if (gameState.isPlayerShowering) {
          drawProgressBar(gameState.playerX, groundY - 104, gameState.playerShowerProgress, 'Купается...');
        }
        if (gameState.isSitting) {
          drawNameTag(gameState.playerX, groundY - 96, 'Сидит', false, '[←/→] или [E] Встать');
        }
        ctx.restore();
        if (outdoor) drawWeather(cw, ch, screenGround);
        gameState.scene = realScene;
        drawKickCloseup(cw, ch, groundY, zoom);

        if (fadeAlpha > 0) { ctx.fillStyle = 'rgba(0,0,0,' + fadeAlpha + ')'; ctx.fillRect(0, 0, cw, ch); }
        b3Frame();
        seatFrame();
        requestAnimationFrame(gameLoop);
      }

      resetExtinguishers();
      // --- ГЛАВНОЕ МЕНЮ ---
      const MM_SPRITES = { civilian: 'pictures/menu_civilian.webp', work: 'pictures/menu_work.webp' }, MM_KEY = 'ivanna_outfit';
      let mmOpen = true, mmStarted = false, mmOutfit = 'civilian';
      try { mmOutfit = localStorage.getItem(MM_KEY) === 'work' ? 'work' : 'civilian'; } catch (e) {}
      const mm = id => document.getElementById(id);
      function mmSave() { // полотенце не считается: остаётся прошлый наряд
        const o = gameState.playerOutfit;
        if (!mmStarted || o === 'towel' || o === mmOutfit) return;
        mmOutfit = o; try { localStorage.setItem(MM_KEY, o); } catch (e) {}
      }
      mm('main-menu').append(mm('mm-fullscreen-controls').content.cloneNode(true));
      const fullscreenBtn = mm('mm-fullscreen');
      const fullscreenNote = mm('mm-fullscreen-note');
      const fullscreenRoot = document.documentElement;
      const getFullscreen = () => document.fullscreenElement || document.webkitFullscreenElement;
      function syncFullscreenButton() {
        const active = Boolean(getFullscreen());
        const label = active ? 'Выйти из полноэкранного режима' : 'На весь экран';
        fullscreenBtn.title = label;
        fullscreenBtn.setAttribute('aria-label', label);
        fullscreenBtn.setAttribute('aria-pressed', String(active));
        fullscreenBtn.querySelector('path').setAttribute('d', active
          ? 'M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5'
          : 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5');
      }
      let fullscreenNoteTimer;
      fullscreenBtn.addEventListener('click', async () => {
        fullscreenNote.classList.add('hidden');
        try {
          const active = Boolean(getFullscreen());
          const toggle = active ? document.exitFullscreen || document.webkitExitFullscreen
            : fullscreenRoot.requestFullscreen || fullscreenRoot.webkitRequestFullscreen;
          if (!toggle) throw new Error('Fullscreen unavailable');
          await toggle.call(active ? document : fullscreenRoot);
        } catch {
          fullscreenNote.textContent = 'Браузер не разрешил полноэкранный режим.';
          fullscreenNote.classList.remove('hidden');
          clearTimeout(fullscreenNoteTimer);
          fullscreenNoteTimer = setTimeout(() => fullscreenNote.classList.add('hidden'), 4000);
        }
      });
      document.addEventListener('fullscreenchange', syncFullscreenButton);
      document.addEventListener('webkitfullscreenchange', syncFullscreenButton);
      function mmShow() {
        mmSave(); mmOpen = true;
        mm('mm-hero').setAttribute('href', MM_SPRITES[mmOutfit]);
        mm('main-menu').style.display = 'block';
      }
      function mmFit() { // на телефоне вертикально показываем героиню и проходную целиком
        const tall = innerWidth < innerHeight;
        mm('mm-bg').setAttribute('viewBox', tall ? '420 0 800 900' : '0 0 1280 720');
        mm('mm-bg').setAttribute('preserveAspectRatio', tall ? 'xMidYMin slice' : 'xMaxYMax slice');
      }
      mm('mm-g1').src = MM_SPRITES.civilian; mm('mm-g2').src = MM_SPRITES.work;
      mm('main-menu').addEventListener('click', e => {
        const a = e.target.dataset.mm;
        if (!a) return;
        e.target.blur();
        if (a === 'start') { mmOpen = false; mmStarted = true; mm('main-menu').style.display = 'none'; }
        else if (a === 'gallery') mm('mm-gallery').style.display = 'flex';
        else if (a === 'exit') { mmShow(); mm('mm-bye').style.display = 'flex'; window.close(); }
        else mm('mm-gallery').style.display = mm('mm-bye').style.display = 'none';
      });
      addEventListener('keydown', e => { if (mmOpen && !mm('main-menu').contains(e.target)) e.stopImmediatePropagation(); }, true);
      mm('main-menu').addEventListener('keydown', e => e.stopPropagation());
      addEventListener('resize', mmFit);
      addEventListener('pagehide', mmSave);
      mm('mm-open').addEventListener('click', () => { mm('menu-modal').style.display = 'none'; mmShow(); });
      mmFit(); mmShow();

      document.getElementById('ext-drop').addEventListener('click', e => { e.currentTarget.blur(); dropExtinguisher(); });
      document.getElementById('ext-pin').addEventListener('click', e => { e.currentTarget.blur(); pullPin(); });
      const release = () => { sprayHeldDown = false; };
      let skipClick = false;
      ui.btnAction.addEventListener('pointerdown', e => {
        skipClick = false;
        if (canSprayNow()) { e.preventDefault(); skipClick = true; sprayHeldDown = true; startSpray(); }
        else if (canAttack()) { e.preventDefault(); skipClick = true; sprayHeldDown = true; attack(); }
      });
      ui.btnAction.addEventListener('contextmenu', e => e.preventDefault());
      ui.btnAction.style.touchAction = 'none';
      ['pointerup', 'pointercancel', 'blur'].forEach(ev => window.addEventListener(ev, release));
      window.addEventListener('keyup', e => { if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') release(); });
      document.getElementById('btn-menu').addEventListener('click', e => { e.currentTarget.blur(); if (!kick && !watching) openMenu(); });
      document.getElementById('menu-modal').addEventListener('click', e => {
        const act = e.target.dataset.act;
        if (act) menuAction(act, e.target.dataset.who, Number(e.target.dataset.d));
      });

      // --- ПОЛНЫЙ ЭКРАН И ГОРИЗОНТАЛЬНАЯ ОРИЕНТАЦИЯ ---
      const rotateBlocker = document.getElementById('orientation-blocker');
      const touchDevice = matchMedia('(pointer: coarse)').matches;
      const portraitScreen = matchMedia('(orientation: portrait)');

      // пока открыт телефон из инвентаря, нужна вертикальная ориентация, иначе горизонтальная
      function lockOrientation() {
        if (!touchDevice || !getFullscreen() || !screen.orientation || !screen.orientation.lock) return;
        screen.orientation.lock(phoneDialog.open ? 'portrait' : 'landscape').catch(() => {});
      }

      function syncOrientation() {
        const block = touchDevice && portraitScreen.matches && !phoneDialog.open;
        if (block && !rotateBlocker.open) {
          gameState.isMovingLeft = gameState.isMovingRight = false;
          sprayHeldDown = false;
          rotateBlocker.showModal();
        } else if (!block && rotateBlocker.open) rotateBlocker.close();
        lockOrientation();
      }

      // браузер разрешает полный экран только после касания, поэтому включаем при первом же нажатии
      async function enterFullscreen(e) {
        if (!touchDevice || getFullscreen() || phoneDialog.open) return;
        if (e.target instanceof Element && e.target.closest('#mm-fullscreen, a')) return;
        if (portraitScreen.matches && !rotateBlocker.contains(e.target)) return;
        const request = fullscreenRoot.requestFullscreen || fullscreenRoot.webkitRequestFullscreen;
        if (!request) return; // например, Safari на iPhone
        try { await request.call(fullscreenRoot); } catch (err) { return; }
        lockOrientation();
      }

      addEventListener('pointerup', enterFullscreen, true);
      rotateBlocker.addEventListener('cancel', e => e.preventDefault());
      rotateBlocker.addEventListener('close', syncOrientation);
      addEventListener('keydown', e => { if (rotateBlocker.open) e.stopImmediatePropagation(); }, true);
      portraitScreen.addEventListener('change', syncOrientation);
      document.addEventListener('fullscreenchange', syncOrientation);
      document.addEventListener('webkitfullscreenchange', syncOrientation);
      new MutationObserver(syncOrientation).observe(phoneDialog, { attributes: true, attributeFilter: ['open'] });
      syncOrientation();

      initOfficeNPCs();
      initSboNPCs();
      generateVendingQueue();
      generateSmokingAreaEvent();
      generateWorkshopChatEvent();
      updateCoinsUI();
      updateDrinkButtonUI();
      updateQuestUI();
      gameLoop();
    })();
  