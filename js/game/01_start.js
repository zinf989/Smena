      const canvas = document.getElementById('gameCanvas');
      let ctx = canvas.getContext('2d');

      const WORLD_WIDTH = 1400;
      const OFFICE_WIDTH = 2200;
      const WORKSHOP_WIDTH = 2400;
      const YARD_OFFSET_X = 240;
      const YARD_WIDTH = 2540; // справа — здание столовой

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
      let shiftNo = 1; // номер рабочего дня (растёт с каждой новой сменой)

      // Координаты на улице (yard)
      const YARD_CP_X = 1720; // калитка к проходной между заводоуправлением и баней
      const BUS_DOOR_X = 725;  // дверь стоящего автобуса
      const VENDING_MACHINE_X = WORLD_WIDTH - 305 + YARD_OFFSET_X; // 1335 (у заводоуправления)
      const SBO_BUILDING_X = WORLD_WIDTH + YARD_OFFSET_X + 160;    // 1800
      const SBO_DOOR_X = SBO_BUILDING_X + 130;                     // 1930
      // Кофеаппарат СБО теперь внутри холла между дверью туалета (240) и выходом (550)
      const SBO_HALL_VENDING_X = 395;

      // Пристройка в цеху: двери кабинетов
      const ROOM_WIDTH = 900;
      const ROOM_WIDTHS = { room_food: 1100, room_master: 980, room_chief: 980, room_ot: 980, room_pass: 900 };
      const cheats = { god: false, arsenal: false }; // тест из меню: бессмертие и всё оружие с бесконечными патронами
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
          case 'coke': return COKE_WIDTH;
          case 'yard': return YARD_WIDTH;
          case 'canteen': return CANTEEN_WIDTH;
          case 'checkpoint_street': return CP_STREET_WIDTH;
          case 'checkpoint': return CP_WIDTH;
          case 'room_master':
          case 'room_econ':
          case 'room_food':
          case 'room_chief':
          case 'room_ot':
          case 'room_pass': return roomW();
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

      // --- СОСТОЯНИЕ ИГРЫ (старт: приезд на завод на автобусе) ---
      const SAP_QUEST_ENABLED = false; // квест с заказами SAP временно отключён; true — вернуть
      const gameState = {
        scene: 'checkpoint_street', // вступление начинается у проходной
        // Вступление: едет ли Иванна ещё в автобусе, пропуск, отказ и впуск на проходной
        onBus: true,
        hasPass: false,
        hasKeys: false,    // ключи от ячеек (выдаёт кладовщик)
        hasUniform: false, // каска, роба и штаны
        uniformInLocker: false, // сняты и висят в шкафчике СБО
        passRefused: false,
        passAdmitted: false,
        // ЖДЦ после заражения; false — мирная версия. Значение берётся из сохранения
        jdcInfected: (() => { try { return localStorage.getItem('smena.jdcInfected') === '1'; } catch (e) { return false; } })(),
        questStage: 0,
        weather: 'sun', // 'sun' | 'rain' | 'storm'
        playerX: BUS_STOP_X + BUS_LENGTH - 45, // дверь автобуса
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
        playerOutfit: 'civilian',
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

