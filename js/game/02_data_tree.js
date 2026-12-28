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
      const tree = { fallAt: 0, dir: 0, landed: false, pinned: false, cry: '', hit: false, waited: 0, helper: null, walker: null, restored: false, ruined: '', ruinAt: 0 };
      const TREE_BURN_MS = 6000;

      function fellTree(dir) {
        if (tree.fallAt || tree.ruined) return;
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

      const treeInReach = () => !tree.ruined && (weapon === 'grinder' || weapon === 'sledge') && !activeDialogue &&
        Math.abs(gameState.playerX - TREE_X) <= WEAPONS[weapon].range + 30;

      // где сейчас ёлка: стоит или лежит
      const treeCenter = () => TREE_X + (tree.fallAt ? tree.dir * 110 : 0);
      // поставили на место — можно валить снова
      function standTree() {
        Object.assign(tree, { fallAt: 0, dir: 0, landed: false, pinned: false, cry: '', waited: 0, helper: null, restored: false });
        broken.delete('office:tree'); propHp.delete('office:tree');
      }
      // kind: 'burnt' | 'blown'; восстановится только в новую смену
      function ruinTree(kind) {
        if (tree.ruined === 'blown' || tree.ruined === kind) return;
        const h = tree.helper;
        if (h && h.npc) { h.who.state = 'walking'; h.who.facing = Math.sign(h.who.targetX - h.who.x) || 1; }
        if (tree.pinned) { zhenyaHere = false; courier.mode = 'gone'; tree.walker = { x: ZHENYA_X, alpha: 1, phase: 0 }; }
        standTree();
        tree.ruined = kind; tree.ruinAt = Date.now();
        broken.add('office:tree');
      }
      function treeThrowHit(o, kind) {
        if (o.scene === 'office' && Math.abs(o.x1 - treeCenter()) <= WEAPONS[o.kind].radius + (tree.fallAt ? 70 : 30)) ruinTree(kind);
      }

      function updateTree(dt) {
        const w = tree.walker;
        if (w && gameState.scene === 'office') { // Женя молча уходит влево и пропадает
          w.x -= 70 * dt; w.phase += dt * 7;
          if (w.x < ZHENYA_X - 100) w.alpha -= dt * 2;
          if (w.alpha <= 0) tree.walker = null;
        }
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
        const h = tree.helper;
        if (!h) {
          tree.waited += dt;
          if (tree.waited < 2) return; // даём прочитать крик (или осмотреться)
          const goal = tree.pinned ? ZHENYA_X : TREE_X; // сначала помогают Жене, иначе сразу к ёлке
          const near = n => n && n.alpha > 0.5 && Math.abs(n.x - goal) < 90;
          const npc = officeNPCs1F.find(n => (n.state === 'walking' || n.state === 'entering') && near(n));
          const insp = inspector && inspector.scene === 'office' && near(inspector) ? inspector : null;
          const who = npc || insp;
          if (!who) {
            if (tree.waited > 8) { // долго никого нет: ближайший прохожий сворачивает на крик
              const walking = officeNPCs1F.filter(n => n.state === 'walking').sort((p, q) => Math.abs(p.x - goal) - Math.abs(q.x - goal));
              if (walking[0]) walking[0].targetX = goal;
            }
            return;
          }
          tree.helper = { who, npc: Boolean(npc), phase: tree.pinned ? 'man' : 'go', time: 0 };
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
          if (h.npc) { h.who.state = 'walking'; h.who.facing = Math.sign(h.who.targetX - h.who.x) || 1; }
          standTree();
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
        zhenyaHere = shiftNo > 1 && Math.random() < ZHENYA_SPAWN_CHANCE; zhenyaOffered = false; // в 1-й рабочий день Жени нет
        if (!zhenyaHere) { courier.mode = 'gone'; return; }
        // по очереди: ждёт у входа или ксерит; под лежащей ёлкой не стоит
        courier.visits++;
        const copy = courier.visits % 2 === 0 || Boolean(tree.fallAt && !tree.restored);
        courier.mode = copy ? 'copy' : 'wait';
        courier.left = COPY_SEC; courier.yaoi = 0;
        courier.waitText = WAIT_PHRASES[Math.floor(Math.random() * WAIT_PHRASES.length)];
        zhenyaX = copy ? COPY_X : ZHENYA_X;
      }

