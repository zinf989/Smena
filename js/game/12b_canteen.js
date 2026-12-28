      // --- ЗАВОДСКАЯ СТОЛОВАЯ: вход со двора, обеденный зал, линия раздачи ---
      const CANTEEN_WIDTH = 1900;
      const CANTEEN_BUILDING_X = 2150; // здание на территории, правее бани
      const CANTEEN_DOOR_X = CANTEEN_BUILDING_X + 160;
      const CANTEEN_EXIT_X = 100;
      const CANTEEN_SERVER_X = 1430;
      const CANTEEN_ZONE_X = 990; // отсюда начинается раздача

      const canteenMan = (jacketColor, accentColor, hair) => ({ jacketColor, accentColor, pantsColor: '#1f2937', helmetColor: null, hair });
      const CANTEEN_LOOKS = [
        canteenMan('#1e40af', '#facc15', '#3f2a1a'), canteenMan('#334155', '#f97316', '#9ca3af'),
        canteenMan('#1e3a8a', '#e2e8f0', '#111827'), canteenMan('#365314', '#facc15', '#5b3a1e'),
        { jacketColor: '#1d4ed8', accentColor: '#f97316', pantsColor: '#1e293b', helmetColor: null, longHair: '#5b3a29' },
        canteenMan('#475569', '#38bdf8', '#1c1917'), canteenMan('#1e40af', '#e2e8f0', '#6b7280'),
        { jacketColor: '#334155', accentColor: '#facc15', pantsColor: '#1f2937', helmetColor: null, longHair: '#7c2d12' },
        canteenMan('#0f766e', '#facc15', '#292524')
      ];

      // Столы: x, ряд (back — дальний)
      const CANTEEN_TABLES = [
        { x: 330, back: true }, { x: 550, back: true }, { x: 770, back: true },
        { x: 300, back: false }, { x: 570, back: false }, { x: 840, back: false }
      ];
      // Постоянно сидящие: [стол, сторона, внешность]
      const CANTEEN_SEATED = [[0, -1, 1], [0, 1, 7], [2, -1, 3], [3, -1, 0], [3, 1, 2], [5, 1, 4]];
      // Свободные стулья для тех, кто приходит с раздачи
      const CANTEEN_FREE = [[1, -1], [4, -1], [4, 1], [2, 1]];

      const CANTEEN_CHAT = [
        'Борщ сегодня что надо.', 'Котлеты ещё остались?', 'Смена длинная, надо поесть как следует.',
        'После обеда снова на участок.', 'Передай соль, пожалуйста.', 'Компот сегодня из сухофруктов.',
        'Видел новый график?', 'Пюрешка как дома.'
      ];
      let canteenChat = { wait: 2, time: 0, who: null, text: '' };

      // Посетители: раздача → касса → стол → выход
      const canteenWalkers = [0, 1, 2].map(i => ({ look: [5, 6, 8][i], delay: i * 5 + 0.5, state: 'away', x: CANTEEN_EXIT_X, dir: 1, walk: 0, time: 0, seat: null, stop: 0 }));
      const CANTEEN_STOPS = [1120, 1330, 1560, 1750];

      const canteenSeatX = (t, side) => CANTEEN_TABLES[t].x + side * 50;

      function canteenGo(w, target, dt) {
        const d = target - w.x, step = 75 * dt;
        if (Math.abs(d) <= step) { w.x = target; w.walk = 0; return true; }
        w.dir = Math.sign(d); w.x += w.dir * step; w.walk += dt * 8;
        return false;
      }

      function updateCanteen(dt) {
        if (gameState.scene !== 'canteen') { lunch = null; return; }
        if (activeDialogue || gameState.modalOpen) return;
        updateLunch(dt);
        for (const w of canteenWalkers) {
          if (w.state === 'away') {
            w.delay -= dt;
            if (w.delay <= 0) Object.assign(w, { state: 'line', x: CANTEEN_EXIT_X, stop: 0, time: 0 });
          } else if (w.state === 'line') {
            // не наезжать на того, кто впереди в очереди
            if (canteenWalkers.some(o => o !== w && o.state === 'line' && o.x > w.x && o.x - w.x < 60)) { w.walk = 0; continue; }
            if (w.time > 0) { w.time -= dt; if (w.time <= 0) w.stop++; continue; }
            if (w.stop >= CANTEEN_STOPS.length) {
              w.seat = CANTEEN_FREE.findIndex((s, i) => !canteenWalkers.some(o => o !== w && o.seat === i)
                && !(canteenSeated() && lunch.seat[0] === s[0] && lunch.seat[1] === s[1]));
              w.state = 'toSeat';
            } else if (canteenGo(w, CANTEEN_STOPS[w.stop], dt)) w.time = 2;
          } else if (w.state === 'toSeat') {
            const [t, side] = CANTEEN_FREE[w.seat];
            if (canteenGo(w, canteenSeatX(t, side), dt)) { w.state = 'eat'; w.time = 16 + Math.random() * 10; }
          } else if (w.state === 'eat') {
            w.time -= dt;
            if (w.time <= 0) { w.state = 'leave'; w.seat = null; }
          } else if (canteenGo(w, CANTEEN_EXIT_X, dt)) Object.assign(w, { state: 'away', delay: 4 + Math.random() * 6 });
        }
        const c = canteenChat;
        if (c.who !== null) {
          c.time -= dt;
          if (c.time <= 0) { c.who = null; c.wait = 2 + Math.random() * 3; }
        } else if ((c.wait -= dt) <= 0) {
          c.who = Math.floor(Math.random() * CANTEEN_SEATED.length); c.time = 3;
          c.text = CANTEEN_CHAT[Math.floor(Math.random() * CANTEEN_CHAT.length)];
        }
      }

      // --- ФОНОВЫЙ ЗВУК СТОЛОВОЙ ---
      // Одна зацикленная запись; при каждом входе играет с нового случайного места
      const CANTEEN_SOUND_URL = 'sound/canteen.mp3';
      const CANTEEN_VOLUME = 0.6; // громкость фона, 0…1
      const CANTEEN_LOOP_START = 0.5, CANTEEN_LOOP_LENGTH = 114.5; // бесшовный участок файла, секунды
      let canteenBuffer = null, canteenLoading = false, canteenSound = null, canteenLastOffset = -100;

      function loadCanteenSound() {
        if (canteenLoading || !audioCtx) return;
        canteenLoading = true;
        fetch(CANTEEN_SOUND_URL).then(r => r.arrayBuffer())
          .then(data => audioCtx.decodeAudioData(data, buf => { canteenBuffer = buf; }))
          .catch(() => { canteenLoading = false; });
      }

      function setCanteenSound(on) {
        if (!on) {
          if (!canteenSound) return;
          const { src, gain } = canteenSound;
          canteenSound = null;
          gain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.15);
          src.stop(audioCtx.currentTime + 0.8);
          return;
        }
        loadCanteenSound();
        if (canteenSound || !canteenBuffer || audioCtx.state !== 'running') return;
        // новое место не ближе 20 секунд к прошлому
        let offset;
        do offset = Math.random() * CANTEEN_LOOP_LENGTH; while (Math.abs(offset - canteenLastOffset) < 20);
        canteenLastOffset = offset;
        const src = audioCtx.createBufferSource(), gain = audioCtx.createGain();
        src.buffer = canteenBuffer; src.loop = true;
        src.loopStart = CANTEEN_LOOP_START; src.loopEnd = CANTEEN_LOOP_START + CANTEEN_LOOP_LENGTH;
        gain.gain.value = 0;
        gain.gain.setTargetAtTime(CANTEEN_VOLUME, audioCtx.currentTime, 0.4);
        src.connect(gain); gain.connect(audioCtx.destination);
        src.start(0, CANTEEN_LOOP_START + offset);
        canteenSound = { src, gain };
      }
      document.addEventListener('visibilitychange', () => { if (document.hidden) setCanteenSound(false); });

      // --- ПЕРСОНАЖИ ---
      function canteenHair(x, y, facing, color) {
        if (!color) return;
        ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(0, -77, 11.5, Math.PI * 0.95, Math.PI * 1.9); ctx.fill();
        ctx.fillRect(-11, -79, 5, 8);
        ctx.restore();
      }

      // Женщина в белой куртке и колпаке
      function drawCanteenCook(x, y, facing) {
        drawCharacter(x, y, { facing, jacketColor: '#f8fafc', accentColor: '#cbd5e1', pantsColor: '#334155', helmetColor: null, longHair: '#6b3f1d' });
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(x - 11, y - 100, 22, 16, 5); ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#dc2626'; ctx.fillRect(x - 11, y - 88, 22, 4);
      }

      // --- ПОСУДА И ЕДА ---
      function canteenPlate(x, y, food) {
        ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.ellipse(x, y, 10, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 0.8; ctx.stroke();
        if (food) { ctx.fillStyle = food; ctx.beginPath(); ctx.ellipse(x, y - 2, 6, 3, 0, Math.PI, 0); ctx.fill(); }
      }

      function canteenGlass(x, y, drink) {
        ctx.fillStyle = 'rgba(226,232,240,0.9)'; ctx.fillRect(x - 3.5, y - 11, 7, 11);
        ctx.fillStyle = drink; ctx.fillRect(x - 2.5, y - 8, 5, 7);
      }

      function canteenTray(x, y) {
        ctx.fillStyle = '#92400e'; ctx.fillRect(x - 19, y - 3, 38, 4);
        canteenPlate(x - 7, y - 4, '#d97706'); canteenGlass(x + 9, y - 3, '#b91c1c');
      }

      function canteenStack(x, y, n, color) {
        ctx.fillStyle = color; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 0.8;
        for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.roundRect(x - 13, y - 3 - i * 3, 26, 3, 1.5); ctx.fill(); ctx.stroke(); }
      }

      function canteenBowl(x, y, food) {
        ctx.fillStyle = food; ctx.beginPath(); ctx.ellipse(x, y - 6, 7, 3.5, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#f1f5f9'; ctx.beginPath(); ctx.moveTo(x - 8, y - 6); ctx.lineTo(x + 8, y - 6); ctx.lineTo(x + 5, y); ctx.lineTo(x - 5, y); ctx.fill();
      }

      function canteenPot(x, y, w, h) {
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(x - w / 2, y - h, w, h);
        ctx.fillStyle = '#f1f5f9'; ctx.fillRect(x - w / 2 + 3, y - h, 4, h);
        ctx.fillStyle = '#64748b'; ctx.fillRect(x - w / 2 - 2, y - h - 3, w + 4, 4);
        ctx.fillRect(x - w / 2 - 6, y - h + 5, 6, 3); ctx.fillRect(x + w / 2, y - h + 5, 6, 3); ctx.fillRect(x - 4, y - h - 7, 8, 4);
      }

      function canteenText(text, x, y, size, color, weight) {
        ctx.fillStyle = color; ctx.font = (weight || 'bold') + ' ' + size + 'px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(text, x, y);
      }

      // --- ЗАЛ ---
      // Простой стул: металлический каркас, бордовое сиденье; facing — куда смотрит сидящий
      function canteenChair(x, y, facing) {
        const back = x - facing * 13;
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(back - 2, y - 66, 3, 66); ctx.fillRect(x + facing * 10 - 1, y - 27, 3, 27);
        [-62, -52].forEach(h => ctx.fillRect(back - 3, y + h, 5, 3));
        ctx.fillStyle = '#7f1d1d'; ctx.fillRect(x - 14, y - 30, 28, 5);
      }

      function canteenSitter(x, y, facing, look) {
        canteenChair(x, y, facing);
        ctx.fillStyle = look.pantsColor;
        ctx.fillRect(facing < 0 ? x - 24 : x, y - 33, 24, 9);
        ctx.fillRect(x + facing * 24 - 4, y - 30, 8, 27);
        ctx.fillStyle = '#111827'; ctx.fillRect(x + facing * 24 - (facing < 0 ? 8 : 5), y - 5, 13, 5);
        const bob = Math.sin(Date.now() / 320 + x) > 0.6 ? 1.5 : 0; // ест
        ctx.save(); ctx.beginPath(); ctx.rect(x - 45, y - 130, 90, 101); ctx.clip();
        drawCharacter(x, y + 2 + bob, { ...look, facing });
        canteenHair(x, y + 2 + bob, facing, look.hair);
        ctx.restore();
      }

      function canteenTable(t, y) {
        const x = t.x;
        ctx.fillStyle = '#64748b'; ctx.fillRect(x - 28, y - 40, 3, 40); ctx.fillRect(x + 25, y - 40, 3, 40);
        ctx.fillStyle = '#a3c46c'; ctx.beginPath(); ctx.moveTo(x - 33, y - 44); ctx.lineTo(x + 33, y - 44);
        ctx.lineTo(x + 37, y - 27); ctx.lineTo(x - 37, y - 27); ctx.fill();
        ctx.fillStyle = '#bbd787'; ctx.fillRect(x - 34, y - 46, 68, 5);
        ctx.fillStyle = '#8fae5c'; [-18, 4, 22].forEach(dx => ctx.fillRect(x + dx, y - 40, 2, 13));
        // салфетница, соль и перец
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x - 5, y - 53, 10, 7);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x - 5, y - 53); ctx.lineTo(x, y - 60); ctx.lineTo(x + 5, y - 53); ctx.fill();
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(x + 8, y - 52, 3, 6); ctx.fillStyle = '#44403c'; ctx.fillRect(x + 12, y - 52, 3, 6);
      }

      function canteenMeal(x, y, side, seed) {
        canteenPlate(x + side * 20, y - 47, ['#b91c1c', '#d97706', '#fde68a', '#78350f'][seed % 4]);
        canteenGlass(x + side * 8, y - 46, seed % 2 ? '#b45309' : '#be123c');
      }

      // Дальний ряд мельче и выше по полу — так видно глубину зала
      const CANTEEN_BACK_SCALE = 0.78;

      function drawCanteenRow(groundY, back) {
        const y = back ? groundY - 40 : groundY - 5;
        const people = CANTEEN_SEATED.map(([t, side, look]) => ({ t, side, look }))
          .concat(canteenWalkers.filter(w => w.state === 'eat').map(w => ({ t: CANTEEN_FREE[w.seat][0], side: CANTEEN_FREE[w.seat][1], look: w.look })));
        CANTEEN_TABLES.forEach((t, ti) => {
          if (t.back !== back) return;
          ctx.save();
          if (back) { ctx.translate(t.x, y); ctx.scale(CANTEEN_BACK_SCALE, CANTEEN_BACK_SCALE); ctx.translate(-t.x, -y); }
          [-1, 1].forEach(side => {
            const p = people.find(o => o.t === ti && o.side === side), x = canteenSeatX(ti, side);
            if (p) canteenSitter(x, y, -side, CANTEEN_LOOKS[p.look]);
            else if (canteenSeated() && lunch.seat[0] === ti && lunch.seat[1] === side) canteenPlayerSitter(x, y, -side);
            else canteenChair(x, y, -side);
          });
          canteenTable(t, y);
          people.filter(p => p.t === ti).forEach(p => canteenMeal(t.x, y, p.side, p.look));
          if (canteenSeated() && lunch.seat[0] === ti) canteenPlayerMeal(t.x, y);
          ctx.restore();
        });
      }

      // --- ОБЕД ИВАННЫ: меню, поднос, еда за столом, посуда ---
      // heal — сколько здоровья вернёт блюдо, когда в игре появятся сердечки
      const CANTEEN_MENU = [
        { slot: 'first', title: 'Первое', items: [
          { name: 'Борщ украинский', img: 'borsch', price: 35, heal: 25, color: '#b91c1c' },
          { name: 'Суп гороховый', img: 'pea_soup', price: 30, heal: 20, color: '#ca8a04' }] },
        { slot: 'second', title: 'Второе', items: [
          { name: 'Котлета с пюре', img: 'cutlet_puree', price: 55, heal: 35, color: '#78350f', side: '#fde68a' },
          { name: 'Котлета с гречкой', img: 'cutlet_buckwheat', price: 50, heal: 35, color: '#78350f', side: '#8a5a2b' },
          { name: 'Курица с пюре', img: 'chicken_puree', price: 65, heal: 40, color: '#d97706', side: '#fde68a' }] },
        { slot: 'salad', title: 'Салат', items: [{ name: 'Салат из капусты', img: 'salad', price: 20, heal: 10, color: '#65a30d' },
          { name: 'Винегрет', img: 'vinegret', price: 22, heal: 12, color: '#9f1239' },
          { name: 'Квашеные помидоры', img: 'pickled_tomatoes', price: 25, heal: 10, color: '#dc2626' }] },
        { slot: 'bread', title: 'Хлеб', items: [{ name: 'Хлеб', img: 'bread', price: 3, heal: 5, color: '#b45309' },
          { name: 'Булочка', img: 'bun', price: 10, heal: 8, color: '#d97706' },
          { name: 'Мини-пицца', img: 'pizza', price: 30, heal: 15, color: '#ea580c' }] },
        { slot: 'drink', title: 'Напиток', items: [
          { name: 'Компот', img: 'compote', price: 12, heal: 10, color: '#be123c' },
          { name: 'Чай', img: 'tea', price: 8, heal: 10, color: '#b45309' }] }
      ];
      const LUNCH_SEC = 20;
      const LUNCH_WEIGHT = { first: 6, second: 7, salad: 3, bread: 2, drink: 3 };
      const PLAYER_SEATS = [[1, 1], [4, -1], [5, -1]]; // [стол, сторона]
      const CANTEEN_RACK_X = 935; // стойка для грязной посуды

      // state: 'carry' — несёт поднос, 'eat' — сидит и ест, 'dirty' — несёт пустую посуду
      let lunch = null;
      const canteenSeated = () => !!lunch && lunch.state === 'eat';
      const lunchDish = slot => lunch.dishes.find(d => d.slot === slot);
      const canteenItems = () => lunch ? [['🍽️', lunch.state === 'dirty' ? 'Посуда' : 'Обед']] : [];

      // Задел на будущее: сработает, когда у игрока появится здоровье (gameState.hp и maxHp)
      function healPlayer(points) {
        if (typeof gameState.hp !== 'number') return;
        gameState.hp = Math.min(gameState.maxHp, gameState.hp + points);
      }

      const foodSrc = name => 'pictures/food/' + name + '.webp';
      CANTEEN_MENU.forEach(g => g.items.forEach(d => { new Image().src = foodSrc(d.img); })); // чтобы меню открывалось сразу с картинками

      // Оформление меню: слева доска с блюдами, справа поднос с выбранным
      const menuStyle = document.createElement('style');
      menuStyle.textContent = `
        #canteen-menu { position:fixed; inset:0; z-index:60; display:none; align-items:center; justify-content:center;
          background:rgba(10,18,44,.62); backdrop-filter:blur(5px); -webkit-backdrop-filter:blur(5px);
          padding:max(6px,env(safe-area-inset-top)) max(6px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(6px,env(safe-area-inset-left)); color:#eef2ff; }
        #canteen-menu button { cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent; }
        .cm-win { --side:clamp(140px,20vw,210px); --d:min(96px, calc((100vw - var(--side) - 100px) / 7), 23vh);
          max-width:100%; max-height:100%; display:flex; gap:10px; padding:8px 10px; background:linear-gradient(160deg,#22346a,#141f45); border:1px solid #3d54a0; border-radius:18px; }
        .cm-board { min-width:0; display:flex; flex-direction:column; }
        .cm-head { display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px; font-size:15px; font-weight:800; }
        .cm-head span { color:#ffd257; font-size:13px; }
        .cm-list { min-height:0; overflow-y:auto; touch-action:pan-y; display:grid; grid-template-columns:repeat(7,var(--d)); column-gap:6px; row-gap:6px; padding:0 8px 6px; }
        .cm-group { display:contents; }
        .cm-list h3 { grid-row:var(--r); grid-column:var(--c) / span var(--n); margin:0; font-size:12px; font-weight:700; color:#9fb4ec; border-bottom:1px solid rgba(159,180,236,.25); }
        .cm-dish { touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; grid-row:calc(var(--r) + 1); display:flex; flex-direction:column; align-items:center; gap:2px; padding:0; min-width:0; background:none; color:inherit; }
        .cm-pic { display:flex; width:var(--d); height:var(--d); padding:4px; border-radius:50%; background:#0b1330; border:3px solid #2b3d78; transition:background .15s,border-color .15s,box-shadow .15s; }
        .cm-pic img, .cm-slot img { width:100%; height:100%; object-fit:contain; pointer-events:none; }
        .cm-dish .cm-name { min-height:2.3em; display:flex; align-items:center; font-size:11px; line-height:1.15; font-weight:700; text-align:center; }
        .cm-dish b { font-size:12px; color:#ffd257; white-space:nowrap; }
        .cm-dish.on .cm-pic { background:radial-gradient(circle,#7a5c14 0%,#33290f 75%); border-color:#ffc93c; box-shadow:0 0 12px rgba(255,201,60,.65); }
        .cm-dish.on .cm-name { color:#ffd257; }
        .cm-side { width:var(--side); display:flex; flex-direction:column; justify-content:space-between; gap:6px; }
        .cm-close { align-self:flex-end; padding:2px 14px; border-radius:8px; background:#2b3d78; font-weight:700; }
        .cm-tray { display:flex; flex-wrap:wrap; justify-content:center; align-content:center; gap:4px; flex:1; min-height:0; padding:6px; background:#101a3b; border:1px solid #2b3d78; border-radius:14px; }
        .cm-slot { display:flex; align-items:center; justify-content:center; width:min(var(--d), calc((var(--side) - 24px) / 3), 18vh); aspect-ratio:1; padding:3px; border-radius:50%; background:#0b1330; border:1px dashed #3d54a0; color:#7f93cc; font-size:10px; }
        .cm-slot.full { border:2px solid #ffc93c; }
        .cm-total { display:flex; justify-content:space-between; align-items:baseline; font-size:14px; font-weight:800; }
        .cm-total.short { color:#ff9b9b; }
        .cm-buy { padding:9px; border-radius:12px; background:#ffc93c; color:#141f45; font-weight:800; font-size:15px; }
        #canteen-menu .cm-buy.off { background:#2b3d78; color:#9fb4ec; }
        .cm-win { flex:none; transform-origin:center; }
        #canteen-menu.drag .cm-tray { border:2px dashed #ffc93c; }
        #canteen-menu.drag .cm-tray.over { background:#3b3212; box-shadow:0 0 16px rgba(255,201,60,.7); }
        .cm-ghost { position:fixed; z-index:61; width:84px; height:84px; margin:-62px 0 0 -42px; pointer-events:none; filter:drop-shadow(0 8px 8px rgba(0,0,0,.6)); }
      `;
      document.head.appendChild(menuStyle);
      const menuBox = document.createElement('div');
      menuBox.id = 'canteen-menu';
      document.body.appendChild(menuBox);
      let menuPick = {};

      const menuChosen = () => CANTEEN_MENU.flatMap(g => menuPick[g.slot] === undefined ? [] : [{ slot: g.slot, ...g.items[menuPick[g.slot]], left: 1 }]);
      const menuCost = () => menuChosen().reduce((sum, d) => sum + d.price, 0);

      function renderCanteenMenu() {
        const list = menuBox.querySelector('[data-scroll]'), top = list ? list.scrollTop : 0;
        const cost = menuCost(), short = cost > gameState.coins;
        // сетка из 7 столбцов: в верхнем ряду первое, второе и напиток, в нижнем салат и хлеб
        const places = { first: [1, 1], second: [1, 3], drink: [1, 6], salad: [3, 1], bread: [3, 4] }; // [ряд, столбец]
        const groups = CANTEEN_MENU.map(g => {
          const [r, c] = places[g.slot];
          return '<section class="cm-group"><h3 style="--r:' + r + ';--c:' + c + ';--n:' + g.items.length + '">' + g.title + '</h3>' +
            g.items.map((d, i) => '<button class="cm-dish' + (menuPick[g.slot] === i ? ' on' : '') + '" style="--r:' + r + ';grid-column:' + (c + i) + '" data-slot="' + g.slot + '" data-i="' + i + '" aria-pressed="' + (menuPick[g.slot] === i) + '">' +
              '<span class="cm-pic"><img src="' + foodSrc(d.img) + '" alt=""></span><span class="cm-name">' + d.name + '</span><b>' + d.price + ' грн</b></button>').join('') +
            '</section>';
        }).join('');
        // поднос: пять мест по разделам меню, нажатие на блюдо убирает его
        const tray = CANTEEN_MENU.map(g => {
          const i = menuPick[g.slot];
          return i === undefined ? '<div class="cm-slot">' + g.title + '</div>'
            : '<button class="cm-slot full" data-slot="' + g.slot + '" data-i="' + i + '" aria-label="Убрать: ' + g.items[i].name + '"><img src="' + foodSrc(g.items[i].img) + '" alt=""></button>';
        }).join('');
        menuBox.innerHTML = '<div class="cm-win">' +
          '<div class="cm-board"><div class="cm-head">Меню столовой<span>на счету ' + gameState.coins + ' грн</span></div><div class="cm-list" data-scroll>' + groups + '</div></div>' +
          '<div class="cm-side"><button class="cm-close" data-act="close" aria-label="Закрыть">✕</button><div class="cm-tray">' + tray + '</div>' +
          '<div class="cm-total' + (short ? ' short' : '') + '"><span>' + (short ? 'Не хватает' : 'Итого') + '</span><span>' + cost + ' грн</span></div>' +
          '<button class="cm-buy' + (cost && !short ? '' : ' off') + '" data-act="buy">Купить</button></div></div>';
        menuBox.querySelector('[data-scroll]').scrollTop = top;
        fitCanteenMenu();
      }

      // на низком экране телефона уменьшаем всё окно целиком, чтобы кнопка «Купить» всегда была видна
      function fitCanteenMenu() {
        const win = menuBox.querySelector('.cm-win');
        if (!win) return;
        win.style.transform = ''; win.style.maxWidth = win.style.maxHeight = 'none';
        const view = window.visualViewport, w = view ? view.width : innerWidth, h = view ? view.height : innerHeight;
        const k = Math.min(1, (w - 12) / win.offsetWidth, (h - 12) / win.offsetHeight);
        if (k < 1) win.style.transform = 'scale(' + k + ')';
      }
      addEventListener('resize', () => { if (menuBox.style.display !== 'none') fitCanteenMenu(); });

      // перетаскивание блюда пальцем на поднос: зажать (или сразу потянуть) и отпустить над подносом
      let cmDrag = null, cmSkipClick = 0;
      const overTray = e => !!document.elementFromPoint(e.clientX, e.clientY)?.closest('#canteen-menu .cm-side');
      function cmLift() {
        if (!cmDrag || cmDrag.ghost) return;
        const g = cmDrag.ghost = document.createElement('img');
        g.className = 'cm-ghost'; g.src = cmDrag.src; g.style.left = cmDrag.x + 'px'; g.style.top = cmDrag.y + 'px';
        document.body.appendChild(g); menuBox.classList.add('drag');
      }
      function cmEnd(e) {
        if (!cmDrag || (e && e.pointerId !== cmDrag.id)) return;
        const d = cmDrag; cmDrag = null; clearTimeout(d.timer);
        if (!d.ghost) return;                 // обычное нажатие обработает click
        d.ghost.remove(); menuBox.classList.remove('drag'); cmSkipClick = performance.now() + 350;
        if (e && e.type === 'pointerup' && overTray(e) && menuBox.style.display !== 'none') menuPick[d.slot] = d.i;
        renderCanteenMenu();
      }
      menuBox.addEventListener('pointerdown', e => {
        const b = e.target.closest('.cm-dish');
        if (!b || cmDrag) return;
        cmDrag = { id: e.pointerId, slot: b.dataset.slot, i: Number(b.dataset.i), src: b.querySelector('img').src, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, timer: setTimeout(cmLift, 220) };
      });
      addEventListener('pointermove', e => {
        if (!cmDrag || e.pointerId !== cmDrag.id) return;
        cmDrag.x = e.clientX; cmDrag.y = e.clientY;
        if (!cmDrag.ghost && Math.hypot(e.clientX - cmDrag.x0, e.clientY - cmDrag.y0) > 10) cmLift();
        if (!cmDrag.ghost) return;
        cmDrag.ghost.style.left = e.clientX + 'px'; cmDrag.ghost.style.top = e.clientY + 'px';
        menuBox.querySelector('.cm-tray').classList.toggle('over', overTray(e));
      });
      addEventListener('pointerup', cmEnd);
      addEventListener('pointercancel', cmEnd);
      menuBox.addEventListener('contextmenu', e => e.preventDefault());

      function openCanteenMenu() {
        menuPick = {}; gameState.modalOpen = true;
        gameState.isMovingLeft = gameState.isMovingRight = false;
        menuBox.style.display = 'flex'; renderCanteenMenu();
      }
      function closeCanteenMenu() { gameState.modalOpen = false; menuBox.style.display = 'none'; }

      menuBox.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b || performance.now() < cmSkipClick) return;
        if (b.dataset.act === 'close') { closeCanteenMenu(); return; }
        if (b.dataset.act === 'buy') {
          const dishes = menuChosen();
          if (!dishes.length) { showToast('Выберите блюда'); return; }
          if (!spendCoins(menuCost())) { renderCanteenMenu(); return; }
          lunch = { state: 'carry', dishes, time: 0, seat: null };
          closeCanteenMenu();
          showToast('Обед на подносе. Найдите свободное место');
          return;
        }
        const i = Number(b.dataset.i);
        if (menuPick[b.dataset.slot] === i) delete menuPick[b.dataset.slot]; else menuPick[b.dataset.slot] = i;
        renderCanteenMenu();
      });
      window.addEventListener('keydown', e => { if (e.code === 'Escape' && menuBox.style.display !== 'none') closeCanteenMenu(); });

      function talkCanteenServer() {
        const say = text => [{ speaker: 'Сотрудница столовой', text }];
        if (lunch) startDialogue(say(lunch.state === 'dirty' ? 'Посуду, пожалуйста, на стойку у зала.' : 'Сначала съешьте то, что взяли. Приятного аппетита!'));
        else startDialogue(say('Здравствуйте! Что будете брать?'), openCanteenMenu);
      }

      // Свободные места для Иванны и стойка для посуды
      function canteenLunchSpots() {
        if (!lunch || canteenSeated()) return [];
        if (lunch.state === 'dirty') return [{ id: 'canteen_rack', x: CANTEEN_RACK_X, range: 55 }];
        return PLAYER_SEATS
          .filter(([t, side]) => !canteenWalkers.some(w => w.seat !== null && CANTEEN_FREE[w.seat][0] === t && CANTEEN_FREE[w.seat][1] === side))
          .map(([t, side]) => ({ id: 'canteen_seat_' + t + '_' + side, x: canteenSeatX(t, side), range: 45, seat: [t, side] }));
      }

      function sitForLunch(spot) {
        lunch.state = 'eat'; lunch.seat = spot.seat;
        gameState.playerX = spot.x; gameState.facing = -spot.seat[1]; gameState.walkPhase = 0;
        gameState.isMovingLeft = gameState.isMovingRight = false;
      }

      function standFromLunch() { if (canteenSeated()) lunch.state = 'carry'; }

      function returnDishes() {
        lunch = null; showToast('Посуда убрана. Спасибо!');
        if (dayStage === 2) finishFirstDay();
      }

      // Какое блюдо сейчас едят: по очереди, общее время — LUNCH_SEC
      function lunchCourse() {
        const order = lunch.dishes.filter(d => d.slot !== 'bread' || lunch.dishes.length === 1);
        const bread = lunch.dishes.length > 1 && lunchDish('bread');
        const weight = d => LUNCH_WEIGHT[d.slot] + (bread && d === order[0] ? LUNCH_WEIGHT.bread : 0);
        const total = order.reduce((s, d) => s + weight(d), 0);
        let start = 0;
        for (const d of order) {
          const len = weight(d) / total * LUNCH_SEC;
          if (lunch.time < start + len) return { dish: d, part: (lunch.time - start) / len, bread: bread && d === order[0] ? bread : null };
          start += len;
        }
        return null;
      }

      function updateLunch(dt) {
        if (!canteenSeated()) return;
        if (gameState.isMovingLeft || gameState.isMovingRight) { standFromLunch(); return; }
        lunch.time += dt;
        const c = lunchCourse();
        // всё, что стоит в очереди раньше текущего блюда, уже съедено
        for (const d of lunch.dishes) {
          if (c && d === c.dish) { d.left = 1 - c.part; break; }
          if (c && d.slot === 'bread' && lunch.dishes.length > 1) continue;
          if (d.left > 0) { d.left = 0; healPlayer(d.heal); }
        }
        const bread = lunch.dishes.length > 1 && lunchDish('bread');
        if (bread && bread.left > 0) {
          if (c && c.bread) bread.left = 1 - c.part;
          else { bread.left = 0; healPlayer(bread.heal); }
        }
        if (!c) {
          lunch.state = 'dirty';
          showToast('Вкусно! Отнесите посуду на стойку');
        }
      }

      // Поднос с блюдами: съеденное убывает, посуда остаётся
      function canteenLunchTray(x, y, dir, skipDrink) {
        ctx.fillStyle = '#92400e'; ctx.fillRect(x - 27, y - 3, 54, 4);
        const bread = lunchDish('bread');
        if (bread && bread.left > 0) {
          ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.roundRect(x - dir * 8 - 5, y - 11, 10 * bread.left, 6, 2); ctx.fill(); ctx.stroke();
        }
        for (const d of lunch.dishes) {
          const k = d.left;
          if (d.slot === 'first') {
            const bx = x - dir * 17;
            ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.ellipse(bx, y - 6, 8, 6, 0, 0, Math.PI); ctx.fill();
            ctx.strokeStyle = '#64748b'; ctx.lineWidth = 0.8; ctx.stroke();
            if (k > 0) { ctx.fillStyle = d.color; ctx.beginPath(); ctx.ellipse(bx, y - 6, 7 * (0.35 + 0.65 * k), 2.4, 0, 0, Math.PI * 2); ctx.fill(); }
          } else if (d.slot === 'second') {
            const px = x - dir;
            canteenPlate(px, y - 4, null);
            if (k > 0) {
              ctx.fillStyle = d.side; ctx.beginPath(); ctx.ellipse(px - 3, y - 5, 5 * k, 4 * k, 0, Math.PI, 0); ctx.fill();
              ctx.fillStyle = d.color; ctx.beginPath(); ctx.ellipse(px + 4, y - 5, 4 * k, 3.5 * k, 0, Math.PI, 0); ctx.fill();
            }
          } else if (d.slot === 'salad') {
            const sx = x + dir * 13;
            ctx.fillStyle = '#e2e8f0'; ctx.fillRect(sx - 5, y - 7, 10, 4);
            if (k > 0) { ctx.fillStyle = d.color; ctx.beginPath(); ctx.ellipse(sx, y - 7, 5 * k, 4 * k, 0, Math.PI, 0); ctx.fill(); }
          } else if (d.slot === 'drink' && !skipDrink) lunchGlass(x + dir * 22, y - 3, d);
        }
      }

      function lunchGlass(x, y, d) {
        ctx.fillStyle = 'rgba(226,232,240,0.9)'; ctx.fillRect(x - 3.5, y - 11, 7, 11);
        ctx.fillStyle = d.color; ctx.fillRect(x - 2.5, y - 1 - 7 * d.left, 5, 7 * d.left);
      }

      const lunchArmColor = () => gameState.playerOutfit === 'civilian' ? '#e7d8bb' : '#4b5563';

      function lunchArm(x1, y1, x2, y2) {
        ctx.strokeStyle = lunchArmColor(); ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(x2, y2, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.lineCap = 'butt';
      }

      // Сидящая Иванна (ноги и туловище; стол рисуется поверх)
      function canteenPlayerSitter(x, y, facing) {
        canteenChair(x, y, facing);
        ctx.fillStyle = gameState.playerOutfit === 'civilian' ? '#334155' : '#3f444c';
        ctx.fillRect(facing < 0 ? x - 24 : x, y - 33, 24, 9);
        ctx.fillRect(x + facing * 24 - 4, y - 30, 8, 27);
        ctx.fillStyle = '#111827'; ctx.fillRect(x + facing * 24 - (facing < 0 ? 8 : 5), y - 5, 13, 5);
        ctx.save(); ctx.beginPath(); ctx.rect(x - 45, y - 130, 90, 101); ctx.clip();
        drawCharacter(x, y + 2, { facing, isPlayer: true, playerOutfit: gameState.playerOutfit });
        ctx.restore();
      }

      // Поднос на столе и рука с ложкой, вилкой или стаканом
      function canteenPlayerMeal(tableX, y) {
        const side = lunch.seat[1], facing = -side, x = tableX + side * 24, ty = y - 45;
        const c = lunchCourse();
        if (!c) return;
        const slot = c.dish.slot, drink = slot === 'drink';
        canteenLunchTray(x, ty, facing, drink);
        const up = (1 - Math.cos(lunch.time * Math.PI * 2 / 1.4)) / 2; // 0 — у тарелки, 1 — у рта
        const dishX = x + facing * { first: -17, second: -1, salad: 13, bread: -8, drink: 22 }[slot];
        const seatX = canteenSeatX(lunch.seat[0], side), mouthX = seatX + facing * 12;
        const hx = dishX + (mouthX - dishX) * up, hy = ty - 9 - 23 * up;
        lunchArm(seatX + facing * 4, y - 56, hx, hy);
        if (drink) lunchGlass(hx + facing * 2, hy + 5, c.dish);
        else if (slot !== 'bread') {
          ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + facing * 3, hy - 7); ctx.stroke();
          ctx.fillStyle = c.dish.color; ctx.beginPath(); ctx.arc(hx + facing * 3.5, hy - 8, 2.4, 0, Math.PI * 2); ctx.fill();
        } else { ctx.fillStyle = '#f59e0b'; ctx.fillRect(hx - 4, hy - 6, 8, 5); }
      }

      // Поднос в руках, пока Иванна идёт
      function drawCanteenCarry(groundY) {
        if (gameState.scene !== 'canteen' || !lunch || canteenSeated()) return;
        const x = gameState.playerX, f = gameState.facing, y = groundY - 36;
        canteenLunchTray(x + f * 30, y, f);
        lunchArm(x + f * 3, groundY - 54, x + f * 13, y);
      }

      // Подсказки и полоса «Ест…»
      function drawCanteenLunchUI(groundY, near) {
        if (near && near.id === 'canteen_rack') drawNameTag(CANTEEN_RACK_X, groundY - 112, 'Стойка для посуды', true, '[E] Убрать');
        if (near && near.seat) drawNameTag(near.x, groundY - (CANTEEN_TABLES[near.seat[0]].back ? 122 : 100), 'Свободное место', true, '[E] Сесть');
        if (!canteenSeated()) return;
        const c = lunchCourse();
        if (c) drawProgressBar(gameState.playerX, groundY - (CANTEEN_TABLES[lunch.seat[0]].back ? 134 : 112), lunch.time / LUNCH_SEC, (c.dish.slot === 'drink' ? 'Пьёт: ' : 'Ест: ') + c.dish.name);
      }

      // --- КОНЕЦ ДНЯ: звонок, обеденный перерыв, переход на новый день ---
      // dayStage: 0 — работа, 1 — звонок, 2 — идти на обед, 3 — баня и дорога домой, 4 — смена окончена
      var bathed = false; // помылась после обеда
      var dayStage = 0, workDay = 1, bellTime = 0, lunchCrowd = [], crowdClock = 0;

      // Электрический заводской звонок: дребезжащие гармоники
      function playFactoryBell() {
        ensureAudio();
        if (!audioCtx) return;
        const t = audioCtx.currentTime, out = audioCtx.createGain(), hit = audioCtx.createGain(), lfo = audioCtx.createOscillator(), depth = audioCtx.createGain();
        out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.5, t + 0.03);
        out.gain.setValueAtTime(0.5, t + 2.6); out.gain.exponentialRampToValueAtTime(0.001, t + 3.2);
        hit.gain.value = 0.55; depth.gain.value = 0.45; lfo.type = 'square'; lfo.frequency.value = 22;
        lfo.connect(depth); depth.connect(hit.gain); hit.connect(out); out.connect(audioCtx.destination);
        [[760, 0.4], [1180, 0.3], [1930, 0.22], [2710, 0.14]].forEach(([f, v]) => {
          const o = audioCtx.createOscillator(), g = audioCtx.createGain();
          o.type = f < 1000 ? 'square' : 'sine'; o.frequency.value = f; g.gain.value = v;
          o.connect(g); g.connect(hit); o.start(t); o.stop(t + 3.2);
        });
        lfo.start(t); lfo.stop(t + 3.2);
      }

      // Рабочие идут к выходу из заводоуправления и по двору в столовую
      function crowdWalker(scene, x, delay) {
        const n = crowdClock++;
        return { scene, x, start: x, delay, walk: 0, look: n % CANTEEN_LOOKS.length, speed: 80 + n % 3 * 18, target: scene === 'yard' ? CANTEEN_DOOR_X : OFFICE_WIDTH / 2 };
      }

      function startLunchBreak() {
        dayStage = 1; bellTime = 0; gameState.modalOpen = true;
        gameState.isMovingLeft = gameState.isMovingRight = false;
        smokingAreaGroup.length = 0;
        const x = gameState.playerX, door = WORLD_WIDTH - 175 + YARD_OFFSET_X;
        lunchCrowd = [
          ...[-260, 230, 330, -380].map((d, i) => crowdWalker('office', x + d, 3 + i * 0.6)),
          // часть уже в пути по двору, чтобы их было видно сразу
          ...[0, 1, 2, 3, 4, 5].map(i => ({ ...crowdWalker('yard', door + i * 130, 0), start: door }))
        ];
        playFactoryBell(); showToast('🔔 Обеденный перерыв');
      }

      function updateDayEnd(dt) {
        if (dayStage && paperStep !== 2) { dayStage = 0; lunchCrowd = []; updateQuestUI(); } // началась новая смена
        if (!dayStage) {
          if (paperStep === 2 && !activeDialogue && !gameState.modalOpen && !isTransitioning && !kick && !watching) startLunchBreak();
          return;
        }
        if (dayStage === 3) updateEvening();
        for (const w of lunchCrowd) {
          if (w.scene !== gameState.scene) continue;
          if (w.delay > 0) { w.delay -= dt; w.walk = 0; continue; }
          const d = w.target - w.x;
          if (Math.abs(d) < 4) { w.x = w.start; w.delay = 2 + Math.random() * 5; }
          else { w.x += Math.sign(d) * Math.min(Math.abs(d), w.speed * dt); w.walk += dt * w.speed / 10; }
        }
        if (dayStage === 1 && (bellTime += dt) > 4.2) { // звонок отзвенел, короткая пауза
          gameState.modalOpen = false; dayStage = 2; updateQuestUI();
          startDialogue([
            { speaker: 'Рабочий', text: 'Ну наконец-то, обед!' },
            { speaker: 'Другой рабочий', text: 'Пошли скорее, а то опять очередь будет.' },
            { speaker: 'Иванна', text: 'Похоже, пора и мне перекусить.' }
          ]);
        }
      }

      function drawLunchCrowd(groundY) {
        for (const w of lunchCrowd) {
          if (w.scene !== gameState.scene || (w.delay > 0 && w.scene === 'yard')) continue;
          const look = CANTEEN_LOOKS[w.look], facing = w.target >= w.x ? 1 : -1;
          drawCharacter(w.x, groundY - 2, { ...look, facing, walkPhase: w.walk });
          canteenHair(w.x, groundY - 2, facing, look.hair);
        }
      }

      // Плавное затемнение, вывеска нового дня, плавное осветление
      function showNewDay() {
        const box = document.createElement('div');
        box.style.cssText = 'position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#171a1f;color:#e5e7eb;font-family:Inter,sans-serif;text-align:center;opacity:0;transition:opacity 1.6s';
        box.innerHTML = '<div style="font-size:14px;letter-spacing:1px;color:#9ca3af">ЗАВОД ЮЖКОКС</div>' +
          '<div style="font-size:34px;font-weight:800;color:#fff;margin:12px 0 10px">ДЕНЬ ' + (++workDay) + '</div>' +
          '<div style="width:130px;height:1px;background:#9ca3af"></div>' +
          '<div style="font-size:15px;margin-top:10px">НОВАЯ СМЕНА</div>';
        document.body.appendChild(box);
        gameState.modalOpen = true;
        gameState.isMovingLeft = gameState.isMovingRight = false;
        requestAnimationFrame(() => requestAnimationFrame(() => { box.style.opacity = '1'; }));
        setTimeout(() => { newShift(); gameState.modalOpen = true; }, 1700); // мир меняется под чёрным экраном
        setTimeout(() => { box.style.opacity = '0'; }, 5200);
        setTimeout(() => { box.remove(); gameState.modalOpen = false; }, 6900);
      }

      function finishFirstDay() { // после обеда: баня, гражданское, автобус
        dayStage = 3; bathed = false; lunchCrowd = []; updateQuestUI();
        startDialogue([{ speaker: 'Иванна', text: 'Вкусно! Теперь в баню: помоюсь, переоденусь — и домой, на автобус.' }]);
      }
      function updateEveningQuestUI() {
        const o = gameState.playerOutfit;
        ui.questCounter.textContent = dayStage === 4 ? '1/1' : '0/1';
        ui.questText.textContent = dayStage === 4 ? 'Рабочий день завершён'
          : !bathed ? (o === 'towel' ? 'Помыться в женской душевой' : 'Баня (СБО): переодеться в полотенце в шкафчике №21')
          : o !== 'civilian' ? 'Переодеться в гражданское в шкафчике №21'
          : gameState.scene !== 'checkpoint_street' ? 'Через проходную выйти на остановку'
          : bus.evening && bus.phase === 'unload' ? 'Сесть в автобус' : 'Дождаться автобуса на остановке';
      }
      function boardBus() {
        bus.boarded = true; bus.spawnTimer = 1.2;
        gameState.onBus = true; gameState.isSitting = false; gameState.isMovingLeft = gameState.isMovingRight = false;
        playShot('door'); showToast('Поехали домой!');
      }
      // вечер: следим за остановкой и отъездом автобуса
      function updateEvening() {
        if (bus.boarded) {
          if (bus.phase === 'gone' || (bus.x > GATE_X + 90 && gateOpen === 0)) { dayStage = 4; updateQuestUI(); showNewDay(); }
          return;
        }
        if (!bathed || gameState.playerOutfit !== 'civilian') return;
        if (gameState.scene === 'checkpoint_street' && !bus.evening) { // вечерний автобус приезжает через 6 с
          resetBus(); Object.assign(bus, { evening: true, spawned: WORKER_COUNT, time: BUS_ARRIVE_AT - BUS_DRIVE_TIME - 6 });
        }
        const key = gameState.scene + bus.phase;
        if (key !== updateEvening.key) { updateEvening.key = key; updateQuestUI(); }
      }

      // --- СТЕНЫ И ПОЛ ---
      function drawCanteenShell(groundY) {
        const W = CANTEEN_WIDTH, Z = CANTEEN_ZONE_X;
        ctx.fillStyle = '#eef0e4'; ctx.fillRect(-600, groundY - 217, W + 1200, 217);
        ctx.fillStyle = '#d9e6d3'; ctx.fillRect(-600, groundY - 72, Z + 600, 72);
        // потолочная плитка и светильники
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(-600, groundY - 1200, W + 1200, 983);
        ctx.strokeStyle = '#d1d5db'; ctx.lineWidth = 1;
        for (let x = -600; x < W + 600; x += 60) { ctx.beginPath(); ctx.moveTo(x, groundY - 330); ctx.lineTo(x, groundY - 217); ctx.stroke(); }
        [-276, -249, -217].forEach(dy => { ctx.beginPath(); ctx.moveTo(-600, groundY + dy); ctx.lineTo(W + 600, groundY + dy); ctx.stroke(); });
        for (let x = 180; x < W; x += 300) {
          ctx.fillStyle = 'rgba(254,249,195,0.6)'; ctx.fillRect(x - 6, groundY - 231, 132, 14);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(x, groundY - 229, 120, 9);
        }
        // оранжевая плитка в зоне раздачи
        ctx.fillStyle = '#f97316'; ctx.fillRect(Z, groundY - 162, W - Z + 600, 162);
        ctx.strokeStyle = '#fdba74'; ctx.lineWidth = 1;
        for (let x = Z; x <= W; x += 26) { ctx.beginPath(); ctx.moveTo(x, groundY - 162); ctx.lineTo(x, groundY); ctx.stroke(); }
        for (let y = 0; y <= 162; y += 27) { ctx.beginPath(); ctx.moveTo(Z, groundY - y); ctx.lineTo(W + 600, groundY - y); ctx.stroke(); }
        // оранжевый столб между залом и раздачей
        ctx.fillStyle = '#ea580c'; ctx.fillRect(Z - 28, groundY - 222, 28, 222);
        ctx.fillStyle = '#f59e0b'; ctx.fillRect(Z - 28, groundY - 222, 6, 222);
        // светлый кафель на полу с тёмной дорожкой вдоль раздачи
        ctx.fillStyle = '#e7dcc8'; ctx.fillRect(-600, groundY, W + 1200, 600);
        ctx.fillStyle = '#9a6a4f'; ctx.fillRect(Z - 28, groundY, W - Z + 628, 14);
        ctx.strokeStyle = '#c4b59d'; ctx.lineWidth = 1;
        for (let x = -600; x < W + 600; x += 48) { ctx.beginPath(); ctx.moveTo(x, groundY); ctx.lineTo(x - 30, groundY + 180); ctx.stroke(); }
        for (let y = 14; y < 200; y += 26) { ctx.beginPath(); ctx.moveTo(-600, groundY + y); ctx.lineTo(W + 600, groundY + y); ctx.stroke(); }
      }

      function drawCanteenWindow(x, groundY) {
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 56, groundY - 190, 112, 96);
        ctx.fillStyle = '#bfdbfe'; ctx.fillRect(x - 50, groundY - 184, 100, 84);
        rainPane(x - 50, groundY - 184, 100, 84);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        for (let bx = x - 50; bx < x + 46; bx += 9) ctx.fillRect(bx, groundY - 186, 5, 86); // вертикальные жалюзи
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x - 60, groundY - 96, 120, 6);
      }

      function drawCanteenDecor(groundY) {
        [330, 640].forEach(x => drawCanteenWindow(x, groundY));
        // часы с текущим временем
        const cx = 190, cy = groundY - 180, d = new Date();
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        const ha = (d.getHours() % 12 + d.getMinutes() / 60) * Math.PI / 6, ma = d.getMinutes() * Math.PI / 30;
        ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ha) * 8, cy - Math.cos(ha) * 8);
        ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ma) * 13, cy - Math.cos(ma) * 13); ctx.stroke();
        // объявления
        const note = (x, title, lines, head) => {
          ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 46, groundY - 184, 92, 74);
          ctx.fillStyle = head; ctx.fillRect(x - 46, groundY - 184, 92, 17);
          canteenText(title, x, groundY - 172, 9, '#ffffff');
          lines.forEach((l, i) => canteenText(l, x, groundY - 153 + i * 13, 8, '#1f2937', '600'));
        };
        note(485, 'ОБЪЯВЛЕНИЕ', ['Обеденный перерыв', '12:00 – 13:00', 'по графику участков'], '#dc2626');
        note(810, 'ПРОСЬБА', ['Уберите за собой', 'посуду', 'Приятного аппетита!'], '#1d4ed8');
        // стойка для грязной посуды
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(912, groundY - 98, 4, 90); ctx.fillRect(954, groundY - 98, 4, 90);
        [30, 56, 82].forEach(h => {
          ctx.fillStyle = '#cbd5e1'; ctx.fillRect(912, groundY - h, 46, 4);
          canteenStack(935, groundY - h, 3, '#f8fafc');
        });
        // урны
        [205, 450].forEach(x => {
          ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.moveTo(x - 11, groundY - 32); ctx.lineTo(x + 11, groundY - 32); ctx.lineTo(x + 8, groundY - 2); ctx.lineTo(x - 8, groundY - 2); ctx.fill();
          ctx.fillStyle = '#334155'; ctx.fillRect(x - 13, groundY - 36, 26, 5);
        });
        // горшок с цветком
        ctx.fillStyle = '#b45309'; ctx.fillRect(160, groundY - 26, 22, 24);
        ctx.fillStyle = '#15803d'; [[-8, -34, 8], [4, -44, 10], [10, -32, 7]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(171 + dx, groundY + dy, r, 0, Math.PI * 2); ctx.fill(); });
        // дверь выхода
        const ex = CANTEEN_EXIT_X;
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(ex - 42, groundY - 126, 84, 126);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.strokeRect(ex - 42, groundY - 126, 84, 126);
        ctx.fillStyle = '#93c5fd'; ctx.fillRect(ex - 32, groundY - 116, 64, 62); ctx.fillRect(ex - 32, groundY - 44, 64, 34);
        ctx.fillStyle = '#475569'; ctx.fillRect(ex + 20, groundY - 60, 12, 5);
        ctx.fillStyle = '#15803d'; ctx.fillRect(ex - 34, groundY - 152, 68, 18);
        canteenText('ВЫХОД', ex, groundY - 139, 11, '#ffffff');
      }

      // --- ЛИНИЯ РАЗДАЧИ ---
      // Всё, что стоит за прилавком: вывеска, меню, полки, кастрюли, холодильник, сотрудницы
      function drawCanteenKitchen(groundY) {
        ctx.fillStyle = '#ffffff'; ctx.fillRect(1080, groundY - 214, 150, 24);
        canteenText('СТОЛОВАЯ № 1', 1155, groundY - 197, 14, '#c2410c', '900');
        // меню на доске
        ctx.fillStyle = '#1f3a2e'; ctx.fillRect(1250, groundY - 214, 260, 74);
        ctx.strokeStyle = '#a16207'; ctx.lineWidth = 4; ctx.strokeRect(1250, groundY - 214, 260, 74);
        canteenText('МЕНЮ НА СЕГОДНЯ', 1380, groundY - 200, 11, '#fde68a');
        [['Борщ украинский', 'Суп гороховый', 'Котлета домашняя', 'Курица запечённая'],
          ['Пюре картофельное', 'Гречка с подливой', 'Салат из капусты', 'Компот, чай']].forEach((col, c) =>
          col.forEach((l, i) => canteenText(l, 1315 + c * 130, groundY - 185 + i * 12, 9, '#f8fafc', '600')));
        // вытяжка
        ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.moveTo(1548, groundY - 222); ctx.lineTo(1622, groundY - 222); ctx.lineTo(1650, groundY - 174); ctx.lineTo(1520, groundY - 174); ctx.fill();
        ctx.fillStyle = '#64748b'; ctx.fillRect(1520, groundY - 176, 130, 6);
        // полки с посудой и половники
        [[1070, 1220], [1525, 1650]].forEach(([a, b]) => {
          ctx.fillStyle = '#cbd5e1'; ctx.fillRect(a, groundY - 122, b - a, 5);
          canteenPot(a + 28, groundY - 122, 32, 24); canteenPot(a + 72, groundY - 122, 26, 18);
          canteenStack(b - 22, groundY - 122, 6, '#f8fafc');
        });
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
        [1545, 1565, 1585, 1605].forEach(x => {
          ctx.beginPath(); ctx.moveTo(x, groundY - 168); ctx.lineTo(x, groundY - 146); ctx.stroke();
          ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(x, groundY - 143, 4, 0, Math.PI); ctx.fill();
        });
        // холодильник
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(1826, groundY - 168, 66, 168);
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.strokeRect(1826, groundY - 168, 66, 168);
        ctx.fillStyle = '#64748b'; ctx.fillRect(1832, groundY - 130, 4, 40);
        // сотрудницы
        const bob = Math.sin(Date.now() / 450) * 1.5;
        drawCanteenCook(CANTEEN_SERVER_X + Math.sin(Date.now() / 1700) * 22, groundY - 16 + bob, -1);
        drawCanteenCook(1792, groundY - 16, -1);
      }

      function canteenGlassCase(x, y, w, h) {
        ctx.fillStyle = 'rgba(186,230,253,0.28)'; ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x + 10, y + h - 8); ctx.lineTo(x + 26, y + 8); ctx.stroke();
      }

      function drawCanteenCounter(groundY) {
        const top = groundY - 52;
        // корпус из нержавейки
        ctx.fillStyle = '#aeb8c4'; ctx.fillRect(1040, top, 750, 52 - 4);
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(1034, top - 4, 762, 7);
        ctx.strokeStyle = '#7b8794'; ctx.lineWidth = 1.5;
        for (let x = 1040; x < 1790; x += 125) ctx.strokeRect(x + 4, top + 8, 117, 36);
        ctx.fillStyle = '#475569'; for (let x = 1052; x < 1790; x += 125) ctx.fillRect(x, groundY - 5, 8, 5);
        // подносы и приборы в начале линии
        canteenStack(1066, top - 4, 7, '#b45309');
        ctx.fillStyle = '#64748b'; ctx.fillRect(1092, top - 16, 14, 12);
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.5;
        [1095, 1099, 1103].forEach(x => { ctx.beginPath(); ctx.moveTo(x, top - 16); ctx.lineTo(x + (x - 1099), top - 27); ctx.stroke(); });
        // холодная витрина: салаты и сметана
        const salads = ['#65a30d', '#ea580c', '#dc2626', '#eab308', '#7c2d12'];
        [top - 6, top - 33, top - 60].forEach((sy, row) => {
          ctx.fillStyle = '#e2e8f0'; ctx.fillRect(1126, sy, 146, 3);
          for (let i = 0; i < 8; i++) canteenBowl(1137 + i * 18, sy, row === 0 ? '#f8fafc' : salads[(i + row * 2) % 5]);
        });
        canteenGlassCase(1122, top - 82, 154, 78);
        // горячее: лотки, стекло и тарелки
        ['#b91c1c', '#d9a441', '#fde68a', '#7c4a21', '#8a5a2b'].forEach((food, i) => {
          const x = 1300 + i * 42;
          ctx.fillStyle = '#64748b'; ctx.fillRect(x - 18, top - 13, 36, 10);
          ctx.fillStyle = food; ctx.beginPath(); ctx.ellipse(x, top - 13, 15, 5, 0, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 9, top + 11, 18, 9);
        });
        ctx.fillStyle = 'rgba(186,230,253,0.35)'; ctx.fillRect(1278, top - 32, 212, 14);
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(1278, top - 4); ctx.lineTo(1278, top - 32); ctx.lineTo(1490, top - 32); ctx.lineTo(1490, top - 4); ctx.stroke();
        canteenStack(1514, top - 4, 10, '#ffffff');
        // хлеб и выпечка
        [top - 6, top - 28].forEach(sy => {
          ctx.fillStyle = '#dc2626'; ctx.fillRect(1536, sy, 70, 3);
          for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#d97706' : '#b45309'; ctx.beginPath(); ctx.ellipse(1546 + i * 17, sy - 5, 8, 6, 0, 0, Math.PI * 2); ctx.fill(); }
        });
        // напитки: компот и чай
        [top - 4, top - 22].forEach((sy, row) => {
          if (row) { ctx.fillStyle = '#e2e8f0'; ctx.fillRect(1616, sy, 72, 3); }
          for (let i = 0; i < 7; i++) canteenGlass(1622 + i * 10, sy, row ? '#b45309' : i % 2 ? '#f59e0b' : '#be123c');
        });
        // касса
        ctx.fillStyle = '#1f2937'; ctx.fillRect(1722, top - 18, 34, 14);
        ctx.fillRect(1734, top - 28, 4, 10); ctx.fillRect(1722, top - 48, 32, 22);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(1725, top - 45, 26, 16);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(1760, top - 44, 34, 15); canteenText('КАССА', 1777, top - 33, 9, '#c2410c');
        // направляющие для подносов
        ctx.fillStyle = '#64748b'; for (let x = 1060; x < 1780; x += 118) ctx.fillRect(x, top + 2, 5, 16);
        [top + 7, top + 12, top + 17].forEach(y => { ctx.fillStyle = '#f1f5f9'; ctx.fillRect(1040, y, 752, 2.5); });
      }

      // Перила очереди перед раздачей
      function drawCanteenRail(groundY) {
        ctx.fillStyle = '#cbd5e1';
        [1006, 1034].forEach(x => { ctx.fillRect(x - 3, groundY - 58, 6, 58); ctx.beginPath(); ctx.arc(x, groundY - 58, 4, 0, Math.PI * 2); ctx.fill(); });
        ctx.fillRect(1006, groundY - 52, 28, 4); ctx.fillRect(1006, groundY - 28, 28, 4);
      }

      function drawCanteen(groundY) {
        drawCanteenShell(groundY);
        drawCanteenDecor(groundY);
        drawCanteenKitchen(groundY);
        drawCanteenCounter(groundY);
        drawCanteenRail(groundY);
        drawCanteenRow(groundY, true);
        drawCanteenRow(groundY, false);
        canteenWalkers.forEach(w => {
          if (w.state === 'away' || w.state === 'eat') return;
          const look = CANTEEN_LOOKS[w.look], y = groundY - 3;
          drawCharacter(w.x, y, { ...look, facing: w.dir, walkPhase: w.walk });
          canteenHair(w.x, y, w.dir, look.hair);
          if (w.stop > 0 || w.state !== 'line') { if (w.state !== 'leave') canteenTray(w.x + w.dir * 20, y - 40); }
        });
        const c = canteenChat;
        if (!activeDialogue && c.who !== null) {
          const [t, side] = CANTEEN_SEATED[c.who];
          drawSpeechBubble(canteenSeatX(t, side), groundY - (CANTEEN_TABLES[t].back ? 114 : 98), c.text);
        }
        const near = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        if (near && near.id === 'to_yard_from_canteen') drawNameTag(CANTEEN_EXIT_X, groundY - 108, 'На территорию', true, '[E] Выйти');
        if (near && near.id === 'canteen_server') drawNameTag(CANTEEN_SERVER_X, groundY - 122, 'Сотрудница столовой', true, '[E] Поговорить');
        drawCanteenLunchUI(groundY, near);
      }

      // --- ЗДАНИЕ СТОЛОВОЙ НА ТЕРРИТОРИИ ---
      function drawCanteenBuilding(groundY, nearbyId) {
        const x = CANTEEN_BUILDING_X, w = 320, h = 190, top = groundY - h, dx = CANTEEN_DOOR_X;
        ctx.fillStyle = '#e8d9b5'; ctx.fillRect(x, top, w, h);
        ctx.fillStyle = '#8b5e3c'; ctx.fillRect(x - 6, top - 10, w + 12, 12);
        ctx.fillStyle = '#ea580c'; ctx.fillRect(x, groundY - 22, w, 22);
        [x + 18, x + 66, x + 214, x + 262].forEach(wx => {
          ctx.fillStyle = '#bae6fd'; ctx.fillRect(wx, groundY - 112, 40, 58);
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.strokeRect(wx, groundY - 112, 40, 58);
          ctx.beginPath(); ctx.moveTo(wx + 20, groundY - 112); ctx.lineTo(wx + 20, groundY - 54); ctx.stroke();
        });
        ctx.fillStyle = '#9a3412'; ctx.fillRect(dx - 92, groundY - 160, 184, 30);
        canteenText('СТОЛОВАЯ', dx, groundY - 140, 15, '#fef3c7');
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(dx - 42, groundY - 108, 84, 108);
        ctx.fillStyle = '#93c5fd'; ctx.fillRect(dx - 32, groundY - 98, 64, 60);
        ctx.strokeStyle = nearbyId === 'to_canteen' ? '#fbbf24' : '#94a3b8'; ctx.lineWidth = nearbyId === 'to_canteen' ? 4 : 2; ctx.strokeRect(dx - 42, groundY - 108, 84, 108);
        ctx.fillStyle = '#c2410c'; ctx.fillRect(dx - 62, groundY - 120, 124, 12);
        if (nearbyId === 'to_canteen') drawNameTag(dx, groundY - 170, 'Столовая', true, '[E] Войти');
      }
