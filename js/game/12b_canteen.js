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
        if (gameState.scene !== 'canteen' || activeDialogue || gameState.modalOpen) return;
        for (const w of canteenWalkers) {
          if (w.state === 'away') {
            w.delay -= dt;
            if (w.delay <= 0) Object.assign(w, { state: 'line', x: CANTEEN_EXIT_X, stop: 0, time: 0 });
          } else if (w.state === 'line') {
            // не наезжать на того, кто впереди в очереди
            if (canteenWalkers.some(o => o !== w && o.state === 'line' && o.x > w.x && o.x - w.x < 60)) { w.walk = 0; continue; }
            if (w.time > 0) { w.time -= dt; if (w.time <= 0) w.stop++; continue; }
            if (w.stop >= CANTEEN_STOPS.length) {
              w.seat = CANTEEN_FREE.findIndex((s, i) => !canteenWalkers.some(o => o !== w && o.seat === i));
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
            if (p) canteenSitter(x, y, -side, CANTEEN_LOOKS[p.look]); else canteenChair(x, y, -side);
          });
          canteenTable(t, y);
          people.filter(p => p.t === ti).forEach(p => canteenMeal(t.x, y, p.side, p.look));
          ctx.restore();
        });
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
