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
        if (scene === 'room_chief' && chief.doorT > 0) { // начальник открыл дверь
          ctx.fillStyle = '#111827'; ctx.fillRect(ROOM_EXIT_X - 35, groundY - 119, 70, 119);
          ctx.fillStyle = '#7c4a1e'; ctx.beginPath(); ctx.moveTo(ROOM_EXIT_X - 35, groundY - 119); ctx.lineTo(ROOM_EXIT_X - 57, groundY - 111);
          ctx.lineTo(ROOM_EXIT_X - 57, groundY + 8); ctx.lineTo(ROOM_EXIT_X - 35, groundY); ctx.fill();
        }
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
          if (nearbyId === 'master' && master.state !== 'away') drawNameTag(724, groundY - 108, 'Мастер участка', true, '[E] Поговорить');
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
          if (nearbyId === 'storekeeper') drawNameTag(684, groundY - 108, 'Кладовщик', true, otStep === 5 && introStep === 0 ? '[E] Поговорить' : '[E] Склад');
        } else {
          drawReport(230, groundY - 220);
          drawWagonPhoto(390, groundY - 220);
          drawBlueprint(560, groundY - 220);
          drawReport(730, groundY - 220);
          drawBossRoom(groundY, nearbyId);
          if (nearbyId === 'boss') {
            const hint = (gameState.playerOutfit === 'work' && gameState.heldDrinks.length > 0 && (gameState.questStage !== 0 || !SAP_QUEST_ENABLED) && !(gameState.questStage === 2 && !gameState.hasBossSignature)) ? '[E] Угостить' : '[E] Поговорить';
            drawNameTag(chief.x, groundY - 122, 'Евгений Викторович', true, hint);
          }
        }
      }

      // --- КАБИНЕТ 209: ОХРАНА ТРУДА ---
      const OT_CHAIRS = [235, 345, 555]; // на стуле 290 лежит каска
      const OT_SEAT_X = 555; // стул у стола инженера
      const OT_LOOK = { jacketColor: '#334e68', accentColor: '#e2e8f0', pantsColor: '#1f2937', helmetColor: null, longHair: '#5b3a29', glasses: true, isOffice: true };
      let otStep = 0; // 0 — не говорили, 1 — ждёт, пока сядем, 2 — инструктаж, 3 — прослушан, 4 — экзамен сдан, 5 — отметились у начальника

      function talkOtEngineer() {
        gameState.facing = gameState.playerX < 728 ? 1 : -1;
        if (otStep >= 4) { startDialogue([{ speaker: 'Инженер', text: 'Удачной работы!' }]); return; }
        if (otStep === 3) { startOtExam([]); return; } // пересдача
        otStep = 1;
        startDialogue([{ speaker: 'Инженер', text: 'Здравствуйте. Присаживайтесь' }]);
      }

      function startOtBriefing() {
        otStep = 2;
        startDialogue([
          { speaker: 'Инженер', text: 'Вы к нам на работу? Тогда сначала нужно пройти инструктаж по охране труда.' },
          { speaker: 'Иванна', text: 'Да, меня направили на инструктаж.' },
          { speaker: 'Инженер', text: 'Хорошо. Сначала ознакомимся с основными правилами безопасности, а затем вы пройдёте небольшой экзамен.' },
          { speaker: 'Инженер', text: 'Сначала начнём с правил поведения на территории предприятия, безопасных маршрутов, кардинальных требований…' }
        ], otBlackout);
      }

      // Экзамен: вопрос, затем варианты [текст, реакция инженера]; первый вариант — правильный
      const OT_PASS = 4;
      const OT_EXAM = [
        ['Что нужно надеть перед выходом в цех?',
          ['Каску, спецодежду и необходимые средства защиты.', 'Верно. Вот это уже разговор.'],
          ['Любимую кепку. Начальник всё равно не заметит.', 'Кепка, конечно, вещь хорошая, но голову она от падающего предмета не спасёт.'],
          ['Главное — надеть уверенное выражение лица.', 'Уверенность — это прекрасно. Но сертификата на ударопрочность у неё нет.']],
        ['Вы заметили, что оборудование искрит. Что делать?',
          ['Прекратить работу и сообщить руководителю.', 'Правильно. Геройствовать не нужно.'],
          ['Постучать по нему три раза. Обычно помогает.', 'Молотком по оборудованию стучать не нужно. Особенно если оно ещё работает.'],
          ['Позвать коллегу и сказать: «Смотри, что-то искрит».', 'Теперь искры смотрят уже двое. Безопаснее от этого не стало.']],
        ['Можно ли приступать к работе без инструктажа?',
          ['Нет, сначала необходимо пройти инструктаж.', 'Совершенно верно.'],
          ['Конечно. Я же не первый день живу.', 'Оптимизм — это хорошо, но инструктаж всё-таки обязателен.'],
          ['Можно, если очень хочется домой пораньше.', 'Домой хочется всем. Важно туда дойти целой.']],
        ['Что делать при пожаре?',
          ['Сообщить о пожаре, предупредить людей и действовать по плану эвакуации.', 'Отлично. Всё по порядку.'],
          ['Быстро сделать фотографию для рабочего чата.', 'Фотографии потом покажете. Сейчас главное — безопасность.'],
          ['Проверить, не горит ли что-нибудь ценное.', 'Самое ценное здесь — это вы и ваши коллеги. Всё остальное спишем.']],
        ['Можно ли находиться под поднятым грузом?',
          ['Нет, находиться под поднятым грузом запрещено.', 'Именно так.'],
          ['Можно, если крановщик хороший человек.', 'Крановщик может быть золотым человеком, а стропы — нет.'],
          ['Можно, если очень быстро пробежать.', 'Давайте оставим проверку скорости бега для спортивных соревнований.']]
      ];

      function startOtExam(before) {
        startDialogue([...before, { speaker: 'Инженер', text: 'Ну что, давайте проверим, насколько внимательно вы слушали. Всего пять вопросов. Постарайтесь ответить правильно.' }], () => askOt(0, 0));
      }

      function askOt(i, score) {
        const [question, ...answers] = OT_EXAM[i];
        const order = answers.map((a, k) => [Math.random(), a, k]).sort((p, q) => p[0] - q[0]);
        startDialogue([{ speaker: 'Инженер', text: 'Вопрос ' + (i + 1) + ' из ' + OT_EXAM.length + '. ' + question,
          choices: order.map(([, [label, reply], k]) => ({ label, pick: () => {
            const total = score + (k === 0 ? 1 : 0);
            startDialogue([{ speaker: 'Инженер', text: reply }], () => i + 1 < OT_EXAM.length ? askOt(i + 1, total) : finishOt(total));
          } })) }]);
      }

      function finishOt(score) {
        const result = 'Ваш результат: ' + score + ' из ' + OT_EXAM.length + '. ';
        if (score < OT_PASS) { startDialogue([{ speaker: 'Инженер', text: result + 'Пока не сдано. Подумайте и подходите на пересдачу.' }]); return; }
        otStep = 4;
        updateQuestUI();
        startDialogue([{ speaker: 'Инженер', text: result + 'Экзамен сдан!' }, { speaker: 'Инженер', text: 'Ах да… и вот ещё что…' }], showOtCard);
      }

      // Вид на руки с памяткой, 6 секунд
      function showOtCard() {
        const view = document.createElement('div');
        view.style.cssText = 'position:fixed;inset:0;z-index:9999;background:radial-gradient(circle,#6b5a45,#1c1917);display:flex;justify-content:center;align-items:flex-end;overflow:hidden';
        const cv = document.createElement('canvas'), img = new Image();
        cv.style.cssText = 'width:100%;height:100%';
        cv.setAttribute('aria-label', 'Анализ безопасности выполнения работ');
        view.appendChild(cv);
        img.onload = () => {
          const dpr = window.devicePixelRatio || 1, vw = window.innerWidth, vh = window.innerHeight;
          cv.width = vw * dpr; cv.height = vh * dpr;
          const c = cv.getContext('2d'), half = 180 * img.width / img.height; // высота листа 360, как у Жени
          const scale = Math.min(vw / (half * 2 + 100), vh * 0.92 / 370);
          c.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * vw / 2, dpr * vh / 2); c.rotate(-0.03);
          c.drawImage(img, -half, -190, half * 2, 360);
          const main = ctx; ctx = c; // drawZhenyaHand рисует в общий ctx
          for (const side of [-1, 1]) { c.save(); c.translate(side * (half - 120), 0); drawZhenyaHand(side); c.restore(); }
          ctx = main;
        };
        img.src = 'pictures/safety_card.png';
        document.body.appendChild(view);
        playShot('paper'); // шелест бумаги
        gameState.modalOpen = true;
        setTimeout(() => {
          view.remove(); gameState.modalOpen = false;
          startDialogue([
            { speaker: 'Инженер', text: 'Запомните эти правила, можете положить их себе пока в кармашек.' },
            { speaker: 'Инженер', text: 'Экзамен сдан. Теперь идите к начальнику цеха, отметьтесь у него. Он объяснит, где будете работать.' },
            { speaker: 'Инженер', text: 'Удачной работы!' }
          ]);
        }, 6000);
      }

      function talkBossNewcomer() {
        const boss = text => ({ speaker: 'Евгений Викторович', text }), me = text => ({ speaker: 'Иванна', text });
        startDialogue([
          boss('Так, новенькая? Иванна, правильно?'),
          { ...me('Да, здравствуйте.'), mood: 'laugh' },
          boss('Я начальник цеха. Здесь будете работать, поэтому сразу скажу: порядок, дисциплина и безопасность прежде всего.'),
          me('Поняла.'),
          boss('Сначала сходите к кладовщику. Получите рабочую одежду и каску. Без этого в цехе делать нечего.'),
          { ...me('Хорошо. А где его найти?'), mood: 'scared' },
          boss('Кабинет рядом. Спросите у него, он выдаст всё необходимое.')
        ], () => { otStep = 5; updateQuestUI(); });
      }

      // --- НАЧАЛО ИГРЫ: РОБА И «ПЕРВЫЙ РАБОЧИЙ ДЕНЬ» ---
      let introStep = 0; // 0 — формы нет, 1 — выдана, 2 — знакомимся с работниками, 3 — задание выполнено
      const introMet = new Set();
      // Поручения: 0 — не выдано; 1 — идти к Сане, 2 — мазут и молоток, 3 — доложить;
      // 4 — идти к кладовщику, 5 — отнести материалы начальнику, 6 — всё выполнено
      let jobStep = 0, hasMazut = false;
      // «Бумажная работа»: 0 — не выдано, 1 — нести документы в бухгалтерию, 2 — выполнено
      let paperStep = 0;
      const MAZUT_X = 666; // жёлтая бочка под стендом строповки
      const isJobActive = () => jobStep === 1 || jobStep === 2; // Саня и Олег нужны на месте
      const bossLine = text => ({ speaker: 'Евгений Викторович', text }), ivannaLine = text => ({ speaker: 'Иванна', text });

      function updateIntroQuestUI() {
        let text, count = '0/1';
        if (!gameState.hasPass) text = gameState.passRefused ? 'Оформите пропуск в отделе пропусков' : 'Дойдите до проходной';
        else if (!gameState.passAdmitted) text = 'Пройдите через проходную';
        else if (otStep < 4) text = 'Пройдите инструктаж по охране труда (каб. 209)';
        else if (otStep === 4) text = 'Отметьтесь у начальника цеха';
        else if (introStep === 0) text = 'Получите робу и каску у кладовщика';
        else if (introStep === 1) text = gameState.playerOutfit === 'work' ? 'Вернитесь к начальнику цеха' : 'Переоденьтесь в шкафчике №21 (СБО)';
        else {
          count = introMet.size + '/3';
          text = '«Первый рабочий день»: ' + (introStep === 3 ? 'выполнено' : introMet.size < 3 ? 'познакомьтесь с персоналом' : 'вернитесь к начальнику');
        }
        if (jobStep > 0) {
          const first = jobStep <= 3;
          count = (jobStep === 3 || jobStep === 6 ? 1 : 0) + '/1';
          text = (first ? '«Первое поручение»: ' : '«Материалы со склада»: ') + ['', 'подойдите к слесарю Сане в цеху',
            hasMazut ? 'мазут набран — возьмите молоток и идите к Сане' : 'наберите мазут из жёлтой бочки и принесите Сане молоток',
            'доложите начальнику цеха', 'сходите к кладовщику', 'отнесите материалы начальнику цеха', 'выполнено'][jobStep];
        }
        if (jobStep === 6) {
          count = (paperStep === 2 ? 1 : 0) + '/1';
          text = ['Подойдите к экономисту', '«Бумажная работа»: отнесите документы в бухгалтерию (заводоуправление, каб. 204)',
            '«Бумажная работа»: выполнено'][paperStep];
        }
        ui.questText.textContent = text; ui.questCounter.textContent = count;
      }

      function talkEconomistPaper() {
        const economist = text => ({ speaker: 'Экономист', text });
        startDialogue([
          economist('Иванна, у меня к тебе небольшая просьба. Нужно отнести распечатанные документы в бухгалтерию, в заводоуправление. У меня сейчас совсем нет времени отлучиться.'),
          ivannaLine('Хорошо, отнесу.'),
          economist('Вот документы. Передай их сотрудникам бухгалтерии.')
        ], () => { paperStep = 1; updateQuestUI(); showToast('Получено: документы (в рюкзаке)'); });
      }

      function talkAccountantPaper() {
        const accountant = text => ({ speaker: 'Бухгалтер', text });
        startDialogue([
          accountant('Здравствуйте. Вы к нам?'),
          ivannaLine('Здравствуйте. Экономист из ЖДЦ попросил передать вам документы.'),
          accountant('А, хорошо. Давайте сюда. Спасибо, что принесли.'),
          ivannaLine('Не за что.')
        ], () => { paperStep = 2; updateQuestUI(); showToast('Задание «Бумажная работа» выполнено'); });
      }

      function talkStorekeeperUniform() {
        const keeper = text => ({ speaker: 'Кладовщик', text });
        startDialogue([
          keeper('А, новенькая? Начальник уже отправил?'),
          ivannaLine('Да. Сказал получить у вас рабочую одежду и каску.'),
          keeper('Так, сейчас посмотрим... Вот тебе роба, а вот каска. Береги, второй комплект просто так не выдам.'),
          { ...ivannaLine('Спасибо.'), mood: 'laugh' },
          keeper('Не за что. Только в цех без каски не суйся, начальник этого не любит.'),
          ivannaLine('Надо переодеться. Мой шкафчик №21 — в женской раздевалке СБО.')
        ], () => { introStep = 1; updateQuestUI(); showToast('Получено: рабочая роба и защитная каска'); });
      }

      // Разговоры с начальником по сюжету; false — сюжетного разговора сейчас нет
      function talkBossStory() {
        if (introStep === 1 && gameState.playerOutfit === 'work') {
          startDialogue([
            bossLine('Ну что, форму получила?'),
            ivannaLine('Да, всё получила. Можно приступать.'),
            bossLine('Хорошо. Для начала познакомься с цехом и его работниками. Не хватало ещё, чтобы ты в первый день заблудилась.'),
            ivannaLine('А с чего мне начать?'),
            bossLine('Сходи к рабочим, узнай, чем они занимаются. Заодно посмотри, где у нас что находится. Потом вернёшься ко мне.')
          ], () => {
            introStep = 2; generateWorkshopChatEvent(); updateQuestUI();
            showToast('Новое задание: «Первый рабочий день»');
          });
          return true;
        }
        if (introStep === 2 && introMet.size === 3) {
          startDialogue([
            bossLine('Ну как, познакомилась с народом?'),
            ivannaLine('Да, немного осмотрелась. Вроде разобралась.'),
            bossLine('Вот и хорошо. Осваивайся, работы у нас хватает.'),
            bossLine('Раз уж немного освоилась, пора и за дело браться. Поможешь пока нашим рабочим. Сходи к одному из них, он объяснит, что нужно сделать.'),
            ivannaLine('Хорошо.'),
            bossLine('Не переживай, ничего сложного. Для начала посмотришь, как тут всё устроено.')
          ], () => { introStep = 3; giveFirstJob(); showToast('Новое задание: «Первое поручение»'); });
          return true;
        }
        if (jobStep === 3) {
          startDialogue([
            bossLine('Ну что, справилась?'),
            { ...ivannaLine('Да, всё сделала.'), mood: 'laugh' },
            bossLine('Хорошо. Главное — не торопись и внимательно относись к работе. Со временем освоишься.'),
            bossLine('Есть ещё одно дело. Нам понадобились кое-какие материалы для работы. Сходи на склад к кладовщику и забери их.'),
            { ...ivannaLine('Хорошо. А что именно нужно?'), mood: 'scared' },
            bossLine('Он знает. Я уже передал ему список. Скажи, что от меня.')
          ], () => { jobStep = 4; updateQuestUI(); showToast('Новое задание: «Материалы со склада»'); });
          return true;
        }
        if (jobStep === 5 && inDrawer('materials')) { drawerNote('Материалы'); return true; }
        if (jobStep === 5) {
          startDialogue([
            ivannaLine('Евгений Викторович, вот материалы от кладовщика.'),
            bossLine('Отлично, как раз вовремя. Спасибо.')
          ], () => { jobStep = 6; updateQuestUI(); showToast('Задание «Материалы со склада» выполнено'); });
          return true;
        }
        return false;
      }

      function giveFirstJob() {
        jobStep = 1; generateWorkshopChatEvent(); updateQuestUI(); // Саня и Олег на месте
      }

      function takeMazut() {
        hasMazut = true; updateQuestUI(); showToast('Получено: ёмкость с мазутом (в рюкзаке)');
      }

      function talkStorekeeperMaterials() {
        const keeper = text => ({ speaker: 'Кладовщик', text });
        startDialogue([
          ivannaLine('Здравствуйте. Я от начальника цеха, за материалами.'),
          keeper('А, от начальника? Да, ждал тебя. Вот, держи. Только не потеряй.'),
          ivannaLine('Спасибо.')
        ], () => { jobStep = 5; updateQuestUI(); showToast('Получено: материалы (в рюкзаке)'); });
      }

      // Разговор с рабочими по поручению; false — обычный разговор
      function talkJobWorker(sanya) {
        const say = text => ({ speaker: sanya ? 'Слесарь Саня' : 'Сварщик Олег', text });
        if (!sanya) {
          if (jobStep !== 1) return false;
          startDialogue([say('От начальника? Это тебе к Сане, он как раз помощника искал.')]);
        } else if (jobStep === 1) {
          startDialogue([
            ivannaLine('Евгений Викторович отправил помочь. Что нужно сделать?'),
            say('Помощь — это хорошо. Видишь, под стендом строповки стоит жёлтая бочка? Пойди набери мне там в ёмкость мазута.'),
            say('А ещё принеси молоток со стола, что в конце цеха. Буду им колёсные пары обстукивать.'),
            { ...ivannaLine('Поняла, сейчас принесу.'), mood: 'laugh' }
          ], () => { jobStep = 2; updateQuestUI(); });
        } else if (jobStep === 2 && !hasMazut) {
          startDialogue([say('А мазут? Жёлтая бочка под стендом строповки.')]);
        } else if (jobStep === 2 && inDrawer('mazut')) {
          startDialogue([say('А мазут? Ты его в ящике стола оставила, что ли?')]);
        } else if (jobStep === 2 && weapon !== 'hammer') {
          startDialogue([say('Мазут вижу. А молоток? Возьми на столе в конце цеха.')]);
        } else if (jobStep === 2) {
          startDialogue([
            ivannaLine('Вот мазут и молоток.'),
            say('Молодец. Молотком обстучу колёсные пары: звенит звонко — целое, отдаёт глухо — ищи трещину.'),
            say('А мазутом смажу подпятник тележки, на него кузов садится. Чтобы насухо не тёрлось и не ржавело.'),
            say('Всё, дальше я сам. Иди докладывай начальнику.')
          ], () => { takeJobHammer(); hasMazut = false; jobStep = 3; updateQuestUI(); });
        } else return false;
        return true;
      }

      function takeJobHammer() {
        hammerFrom = null; if (weapon === 'hammer') weapon = null;
      }

      function bossStoryReminder() {
        const text = isJobActive() ? 'Сначала помоги рабочим. Саня в цеху объяснит, что делать.'
          : jobStep === 4 ? 'Сходи на склад к кладовщику. Скажи, что от меня.'
          : otStep < 4 ? 'Сначала пройди инструктаж по охране труда в 209-м кабинете.'
          : introStep === 0 ? 'Сначала сходи к кладовщику за робой и каской.'
          : introStep === 2 ? 'Познакомься с мастером участка и рабочими в цехе. Потом вернёшься ко мне.'
          : 'Осваивайся, работы у нас хватает.';
        startDialogue([bossLine(text)]);
      }

      function talkWorker(id) {
        const sanya = id === 'worker_sanya', name = sanya ? 'Слесарь Саня' : 'Сварщик Олег';
        const say = text => ({ speaker: name, text });
        gameState.facing = gameState.playerX < (sanya ? workshopChat.x1 : workshopChat.x2) ? 1 : -1;
        if (talkJobWorker(sanya)) return;
        if (introMet.has(id)) { startDialogue([say('Осматривайся, не стесняйся.')]); return; }
        startDialogue([
          { ...ivannaLine('Здравствуйте, я Иванна, новенькая. А чем вы тут занимаетесь?'), mood: 'laugh' },
          ...(sanya
            ? [say('Саня, слесарь. Ремонтирую узлы вагонов: тележки, автосцепки, тормоза.'), say('Стенд со схемами строповки тоже глянь, пригодится.')]
            : [say('Олег, сварщик. Завариваю трещины и латаю кузова вагонов.'), say('На дугу без маски не смотри. И под грузом не стой.')]),
          ivannaLine('Поняла, спасибо!')
        ], () => { introMet.add(id); updateQuestUI(); });
      }

      let masterGreeted = false;
      function talkMaster() {
        if (SAP_QUEST_ENABLED && introStep === 3) { startDialogue([{ speaker: 'Мастер участка', text: 'Иванна, твой стол свободен. Заказы оформляй, начальник цеха ждёт.' }]); return; }
        const say = text => ({ speaker: 'Мастер участка', text });
        const meet = () => { if (introStep === 2) { introMet.add('master'); updateQuestUI(); } };
        if (master.serve) {
          meet();
          if (master.serve === 'wait') startDialogue([say('Сейчас подождём чутка, пока закипит.')]);
          else showToast('Мастер занят чаем');
          return;
        }
        const hello = masterGreeted ? [] : [
          say('О, новенькая! Иванна, да? Здравствуй. Я мастер участка, стол твой вон там.'),
          { ...ivannaLine('Здравствуйте. Приятно познакомиться.'), mood: 'laugh' }
        ];
        masterGreeted = true;
        if (mug.where !== 'desk' || mug.fill) { startDialogue([...hello, say('Вижу, кружка уже при деле. Осваивайся, если что — спрашивай.')], meet); return; }
        const choice = (label, text, then) => ({ label, pick: () => { meet(); startDialogue([say(text)], then); } });
        startDialogue([...hello, { ...say(hello.length ? 'Может, чайку с дороги?' : 'Ну что, Иванна, чайку сделать?'), choices: [
          choice('☕ С удовольствием', 'Добро. Сейчас чайник поставлю.', () => { master.serve = 'start'; }),
          choice('Спасибо, не сейчас', 'Ну смотри. Захочешь — скажи.')
        ] }]);
      }

      function otBlackout() {
        const veil = document.createElement('div');
        veil.textContent = 'Спустя некоторое время…';
        veil.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#000;color:#e2e8f0;display:flex;align-items:center;justify-content:center;font:bold 22px Inter,sans-serif;opacity:0;transition:opacity .6s';
        document.body.appendChild(veil);
        gameState.modalOpen = true; gameState.isMovingLeft = gameState.isMovingRight = false;
        requestAnimationFrame(() => requestAnimationFrame(() => { veil.style.opacity = 1; }));
        setTimeout(() => { veil.style.opacity = 0; }, 3200);
        setTimeout(() => {
          veil.remove(); gameState.modalOpen = false; otStep = 3;
          startOtExam([{ speaker: 'Инженер', text: 'Хорошо, надеюсь запомнили.' }]);
        }, 3800);
      }

      function drawOtRoom(groundY) {
        const g = groundY, w = roomW();
        const box = (x, y, bw, bh, c) => { ctx.fillStyle = c; ctx.fillRect(x, g - y, bw, bh); }; // y — высота верха над полом
        const text = (t, x, y, size, c, max) => { ctx.fillStyle = c; ctx.font = 'bold ' + size + 'px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(t, x, g - y, max); };
        const sheet = (x, y, sw, sh) => { box(x, y, sw, sh, '#f8fafc'); for (let i = 5; i < sh - 3; i += 5) box(x + 3, y - i, sw - 6, 1, '#94a3b8'); };
        const poster = (x, y, title, sub, c) => { box(x - 3, y + 3, 72, 82, '#57534e'); box(x, y, 66, 76, '#f1f5f9'); box(x, y, 66, 18, c); text(title, x + 33, y - 13, 9, '#fff', 60); text(sub, x + 33, y - 68, 8, '#0f172a', 60); };

        box(0, 1000, w, 1000, '#1e293b');
        box(0, 240, w, 240, '#ddd8c4'); box(0, 82, w, 82, '#7f9486'); box(0, 84, w, 3, '#52665a'); // панель масляной краской
        box(0, 0, w, 180, '#6b5a45');
        for (let x = 0; x < w; x += 70) box(x, 0, 2, 180, '#57493a');
        // фактура стены и паркета, потолок, светильники
        for (let i = 0; i < 520; i++) box((i * 137.5) % w, 4 + (i * 71.3) % 232, 1 + i % 3, 1, i % 2 ? 'rgba(70,60,40,0.14)' : 'rgba(255,255,250,0.35)');
        for (let y = 0, row = 0, h = 10; y < 180; y += h, h += 4, row++) {
          const step = 60 + row * 10;
          box(0, -y, w, 1, 'rgba(40,24,10,0.45)');
          for (let x = (row % 3) * step / 3, i = 0; x < w; x += step, i++) {
            box(x, -y, 1, h, 'rgba(40,24,10,0.45)');
            box(x + 9, -y - 3 - (i % 3) * 2, 18 + (i * 7) % 20, 1, i % 2 ? 'rgba(255,230,190,0.2)' : 'rgba(40,24,10,0.25)');
          }
        }
        box(0, 8, w, 8, '#4e4a40'); box(0, 240, w, 7, '#9b988a'); box(0, 254, w, 14, '#e8e7df'); box(0, 233, w, 9, 'rgba(50,44,28,0.16)');
        [250, 610].forEach(x => {
          const glow = ctx.createRadialGradient(x + 55, g - 236, 4, x + 55, g - 200, 150);
          glow.addColorStop(0, 'rgba(255,250,222,0.45)'); glow.addColorStop(1, 'rgba(255,250,222,0)');
          ctx.fillStyle = glow; ctx.fillRect(x - 100, g - 240, 310, 160);
          box(x - 3, 241, 116, 9, '#8f918a'); box(x, 236, 110, 4, '#fffdf0');
        });
        // тени под мебелью
        [[281, 190], [650, 140], [728, 60], [835, 112], [918, 50], [555, 44]].forEach(([x, sw]) => {
          ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, g + 2, sw / 2, 5, 0, 0, Math.PI * 2); ctx.fill();
        });

        const n = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const atExit = n && n.id === 'exit_room';
        box(ROOM_EXIT_X - 38, 122, 76, 122, '#5a3210');
        ctx.strokeStyle = atExit ? '#fbbf24' : '#451a03'; ctx.lineWidth = atExit ? 4 : 3; ctx.strokeRect(ROOM_EXIT_X - 38, g - 122, 76, 122);
        box(ROOM_EXIT_X + 22, 64, 7, 4, '#d6d3d1');
        // филёнки, наличник, петли
        ctx.strokeStyle = '#d8d3c2'; ctx.lineWidth = 3; ctx.strokeRect(ROOM_EXIT_X - 42, g - 126, 84, 126);
        [[112, 48], [56, 46]].forEach(([y, h]) => { box(ROOM_EXIT_X - 28, y, 56, h, 'rgba(0,0,0,0.2)'); box(ROOM_EXIT_X - 28, y - h, 56, 1.5, 'rgba(255,215,170,0.35)'); });
        [108, 66, 24].forEach(y => box(ROOM_EXIT_X - 40, y, 4, 10, '#b7a46a'));
        box(ROOM_EXIT_X - 32, 158, 64, 22, '#15803d'); text('ВЫХОД →', ROOM_EXIT_X, 143, 10, '#fff'); // эвакуационный знак

        // пожарный уголок
        box(150, 140, 26, 26, '#dc2626'); text('01', 163, 123, 11, '#fff'); text('101', 163, 105, 9, '#991b1b');
        box(156, 40, 15, 36, '#dc2626'); box(160, 46, 7, 6, '#1f2937'); box(170, 42, 5, 18, '#111827'); box(158, 26, 11, 8, '#f8fafc');

        // стенд
        box(195, 222, 172, 122, '#1e3a8a'); box(199, 202, 164, 98, '#e2e8f0'); text('ОХРАНА ТРУДА', 281, 208, 13, '#fde047');
        [['Инструкции', 0], ['Приказы', 1], ['Эвакуация', 2]].forEach(([t, i]) => { const x = 204 + i * 53; sheet(x, 196, 48, 40); text(t, x + 24, 147, 8, '#0f172a', 48); sheet(x, 141, 48, 32); });
        box(312, 186, 30, 2, '#16a34a'); box(340, 186, 2, 20, '#16a34a'); box(337, 168, 8, 5, '#dc2626'); // схема эвакуации

        poster(385, 218, 'РАБОТАЙ', 'в каске!', '#1d4ed8');
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(418, g - 171, 17, Math.PI, 0); ctx.fill(); box(397, 171, 42, 5, '#eab308');
        poster(468, 218, 'ОСТОРОЖНО', 'вращение', '#b45309');
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(501, g - 196); ctx.lineTo(523, g - 160); ctx.lineTo(479, g - 160); ctx.fill(); text('!', 501, 165, 20, '#111827');
        poster(551, 218, 'СТАНКИ', 'СИЗ и ограждения', '#b91c1c');
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 6; ctx.setLineDash([5, 3]); ctx.beginPath(); ctx.arc(584, g - 176, 14, 0, 7); ctx.stroke(); ctx.setLineDash([]);

        // блики на плакатах и рамке стенда
        [385, 468, 551].forEach(x => { cpLine([x + 6, g - 150, x + 30, g - 214], 'rgba(255,255,255,0.28)', 7); cpScrews(x, g - 218, 66, 76); });
        cpScrews(195, g - 222, 172, 122);

        // часы и аптечка
        ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(665, g - 205, 15, 0, 7); ctx.fill(); ctx.stroke();
        box(664, 216, 2, 12, '#111827'); box(665, 206, 9, 2, '#111827');
        box(725, 180, 38, 32, '#f8fafc'); box(740, 174, 8, 20, '#dc2626'); box(734, 168, 20, 8, '#dc2626');

        // стулья для инструктажа и памятка
        const stool = x => { box(x - 16, 60, 5, 60, '#475569'); box(x - 17, 62, 7, 24, '#92633a'); box(x - 16, 28, 33, 6, '#92633a'); box(x + 12, 22, 4, 22, '#475569'); };
        [235, 290, 345, 555].forEach(stool);
        box(280, 32, 20, 6, '#fb923c'); box(284, 37, 12, 5, '#fb923c'); // каска на сиденье
        drawSitter(728, g, -1, OT_LOOK); // инженер в своём кресле
        box(742, 66, 9, 40, '#1f2937'); box(712, 37, 24, 3, '#1f2937');

        // стол
        box(585, 48, 130, 8, '#92633a'); box(590, 40, 6, 40, '#4a2f1a'); box(662, 40, 48, 40, '#78502e');
        [32, 18].forEach(y => box(678, y, 16, 3, '#d6d3d1'));
        box(668, 92, 34, 30, '#1f2937'); box(671, 89, 28, 24, '#7dd3fc'); box(682, 62, 6, 10, '#374151'); box(674, 52, 22, 4, '#374151'); // монитор
        box(640, 51, 28, 3, '#334155'); box(630, 51, 6, 3, '#111827'); // клавиатура и мышь
        box(592, 56, 20, 8, '#7f1d1d'); box(590, 61, 24, 5, '#991b1b'); // телефон
        box(618, 53, 17, 5, '#f8fafc'); box(620, 55, 14, 2, '#cbd5e1'); // журнал инструктажей
        box(702, 62, 9, 14, '#1d4ed8'); box(704, 68, 2, 7, '#facc15'); // ручки
        box(645, 29, 14, 29, '#2563eb'); box(630, 25, 12, 25, '#b45309'); // коробки под столом

        // шкаф с папками
        box(785, 178, 100, 178, '#8a6a45'); box(791, 172, 88, 92, '#3f2d1d');
        [142, 112, 82].forEach((y, r) => { box(791, y, 88, 4, '#8a6a45'); for (let i = 0; i < 7; i++) { const x = 794 + i * 12; box(x, y + 26 - (i + r) % 3, 10, 26 - (i + r) % 3, ['#1d4ed8', '#b91c1c', '#15803d', '#475569'][(i * 3 + r) % 4]); box(x + 2, y + 18, 6, 6, '#f1f5f9'); } });
        box(834, 72, 2, 66, '#4a2f1a'); box(826, 42, 4, 10, '#d6d3d1'); box(840, 42, 4, 10, '#d6d3d1');
        box(798, 190, 30, 12, '#f8fafc'); box(840, 186, 34, 8, '#b45309');

        // вешалка со спецовкой и цветок
        box(905, 150, 46, 4, '#4a2f1a'); box(912, 146, 30, 58, '#1e3a8a'); box(912, 120, 30, 5, '#d1d5db'); box(918, 160, 18, 11, '#f8fafc');
        box(925, 24, 26, 24, '#9a3412'); [[-10, 46], [0, 56], [10, 42]].forEach(([dx, h]) => box(935 + dx, h, 6, h - 24, '#3f7d3a'));

        // блики и объём мебели
        box(585, 48, 130, 1.5, '#d3a46c'); box(585, 41, 130, 2, 'rgba(0,0,0,0.3)');
        box(785, 182, 104, 5, '#a9855c'); box(877, 172, 8, 172, 'rgba(0,0,0,0.22)');
        cpLine([797, g - 90, 822, g - 168], 'rgba(220,240,245,0.22)', 8);
        box(195, 100, 172, 4, 'rgba(0,0,0,0.25)');

        inspectorGrace = Math.max(inspectorGrace, 5); // инспектор не перебивает инструктаж
        if (gameState.isSitting) gameState.facing = 1;
        if (otStep === 1 && gameState.isSitting && gameState.playerX === OT_SEAT_X && !activeDialogue && !gameState.modalOpen) startOtBriefing();
        if (n && n.id === 'ot_engineer') drawNameTag(728, g - 112, 'Инженер по охране труда', true, '[E] Поговорить');
        if (n && n.isBench) drawNameTag(n.x, g - 112, 'Стул', true, gameState.isSitting ? '[E] Встать' : '[E] Сесть');

        if (atExit) drawNameTag(ROOM_EXIT_X, g - 168, '◂ В коридор', true, '[E] Выйти');
      }

      // --- ОТДЕЛКА СБО: общая графика (только рисунок, без механики) ---
      const SBO_CEIL = 224; // высота потолка над полом

      // белая плитка на стене, швы, цоколь, следы эксплуатации, потолок и светильники
      function sboShell(g, w, lamps, band) {
        const top = g - SBO_CEIL, TW = 26, TH = 22;
        ctx.fillStyle = '#f4f7f8'; ctx.fillRect(0, top, w, SBO_CEIL);
        // разный оттенок плиток (постоянный, не мерцает)
        for (let r = 0; r * TH < SBO_CEIL; r++) for (let c = 0; c * TW < w; c++) {
          const h = (c * 37 + r * 91) % 23, x = c * TW, y = g - (r + 1) * TH;
          if (h < 3) { ctx.fillStyle = h === 0 ? '#e7ecee' : '#edf2f4'; ctx.fillRect(x, y, Math.min(TW, w - x), TH); }
          ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(x + 2, y + 2, 7, 1.5); // блик глазури
        }
        // цветной бордюр
        if (band) {
          ctx.fillStyle = band; ctx.fillRect(0, g - TH * 3, w, TH);
          ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, g - TH * 3 + 2, w, 2);
        }
        // швы
        ctx.strokeStyle = '#b9c4ca'; ctx.lineWidth = 1; ctx.beginPath();
        for (let x = 0; x <= w; x += TW) { ctx.moveTo(x + 0.5, top); ctx.lineTo(x + 0.5, g); }
        for (let y = g - TH; y > top; y -= TH) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
        ctx.stroke();
        // сколы, трещинки и потемневшие швы
        for (let x = 90, i = 0; x < w - 40; x += 173, i++) {
          const cx = Math.floor(x / TW) * TW, cy = g - TH * (2 + (i * 5) % 6);
          if (i % 3 === 0) {
            ctx.fillStyle = '#a8a29e'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 6, cy); ctx.lineTo(cx, cy + 5); ctx.fill();
          } else if (i % 3 === 1) {
            ctx.strokeStyle = 'rgba(100,116,139,0.45)'; ctx.beginPath();
            ctx.moveTo(cx + 4, cy + 2); ctx.lineTo(cx + 11, cy + 9); ctx.lineTo(cx + 13, cy + 19); ctx.stroke();
          } else {
            ctx.fillStyle = 'rgba(120,113,108,0.35)'; ctx.fillRect(cx, cy, TW, 1.5);
          }
        }
        // углы помещения
        [[0, 1], [w, -1]].forEach(([x, d]) => {
          const sh = ctx.createLinearGradient(x, 0, x + d * 30, 0);
          sh.addColorStop(0, 'rgba(51,65,85,0.3)'); sh.addColorStop(1, 'rgba(51,65,85,0)');
          ctx.fillStyle = sh; ctx.fillRect(Math.min(x, x + d * 30), top, 30, SBO_CEIL);
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(x - (d < 0 ? 3 : 0), top, 3, SBO_CEIL);
        });
        // цоколь и налёт у пола
        const dirt = ctx.createLinearGradient(0, g - 24, 0, g);
        dirt.addColorStop(0, 'rgba(120,113,108,0)'); dirt.addColorStop(1, 'rgba(120,113,108,0.22)');
        ctx.fillStyle = dirt; ctx.fillRect(0, g - 24, w, 24);
        ctx.fillStyle = '#8b9aa5'; ctx.fillRect(0, g - 7, w, 7);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, g - 7, w, 1.5);
        // потолок
        if (top > 0) {
          ctx.fillStyle = '#c9d1d6'; ctx.fillRect(0, 0, w, top);
          ctx.fillStyle = '#e8ecee'; ctx.fillRect(0, top - 9, w, 9);
        }
        ctx.fillStyle = '#8b98a3'; ctx.fillRect(0, top, w, 2);
        // мягкий свет и влагозащищённые светильники
        lamps.forEach(x => {
          const glow = ctx.createRadialGradient(x, top, 4, x, top, 190);
          glow.addColorStop(0, 'rgba(255,250,225,0.5)'); glow.addColorStop(1, 'rgba(255,250,225,0)');
          ctx.fillStyle = glow; ctx.fillRect(x - 190, top, 380, 190);
          ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.roundRect(x - 30, top - 2, 60, 7, 2); ctx.fill();
          ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.roundRect(x - 26, top + 4, 52, 8, 4); ctx.fill();
          ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1; ctx.stroke();
          ctx.beginPath(); for (let k = -16; k <= 16; k += 16) { ctx.moveTo(x + k, top + 4); ctx.lineTo(x + k, top + 12); } ctx.stroke();
        });
      }

      // светлая противоскользящая плитка пола
      function sboFloor(g, w) {
        const grad = ctx.createLinearGradient(0, g, 0, g + 180);
        grad.addColorStop(0, '#d8ddd9'); grad.addColorStop(1, '#9ea8a6');
        ctx.fillStyle = grad; ctx.fillRect(0, g, w, 180);
        ctx.strokeStyle = '#87928f'; ctx.lineWidth = 1; ctx.beginPath();
        const rows = [0, 11, 25, 43, 66, 95, 132, 180];
        rows.forEach(y => { ctx.moveTo(0, g + y + 0.5); ctx.lineTo(w, g + y + 0.5); });
        for (let x = 0; x <= w; x += 34) { ctx.moveTo(x, g); ctx.lineTo(Math.max(0, Math.min(w, x + (x - w / 2) * 0.1)), g + 180); }
        ctx.stroke();
        // насечки против скольжения
        ctx.fillStyle = 'rgba(71,85,105,0.28)';
        for (let r = 0; r < 5; r++) for (let x = 8 + (r % 2) * 9; x < w - 3; x += 17) ctx.fillRect(x, g + [5, 18, 34, 54, 80][r], 2, 1.5);
        ctx.fillStyle = 'rgba(30,41,59,0.3)'; ctx.fillRect(0, g, w, 3);
      }

      // влажные пятна с бликами
      function sboWet(x, y, rx) {
        ctx.fillStyle = 'rgba(125,180,210,0.24)'; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.17, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x - rx * 0.5, y - 2, rx * 0.45, 1.5); ctx.fillRect(x + rx * 0.15, y + 2, rx * 0.25, 1);
      }

      // сливной трап
      function sboDrain(x, y) {
        ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.roundRect(x - 14, y - 4, 28, 9, 2); ctx.fill();
        ctx.fillStyle = '#334155'; for (let k = -10; k <= 8; k += 4.5) ctx.fillRect(x + k, y - 2, 2, 5);
      }

      // металлическая труба с бликом
      function sboPipe(x1, y1, x2, y2, color) {
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(51,65,85,0.18)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x1 + 4, y1 + 3); ctx.lineTo(x2 + 4, y2 + 3); ctx.stroke();
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.stroke();
        const dx = y1 === y2 ? 0 : -1, dy = y1 === y2 ? -1 : 0;
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x1 + dx, y1 + dy); ctx.lineTo(x2 + dx, y2 + dy); ctx.stroke();
        ctx.lineCap = 'butt';
      }

      // муфта и вентиль
      function sboJoint(x, y, upright) {
        ctx.fillStyle = '#64748b';
        if (upright) ctx.fillRect(x - 4.5, y - 3, 9, 6); else ctx.fillRect(x - 3, y - 4.5, 6, 9);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(x - 1, y - (upright ? 2 : 3.5), 2, upright ? 2 : 3);
      }
      function sboValve(x, y, color) {
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5); ctx.stroke();
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      }

      // белая перегородка: толщина, кромка, ножки, тень
      function sboPartition(x, g) {
        ctx.fillStyle = 'rgba(51,65,85,0.16)'; ctx.fillRect(x + 12, g - 138, 10, 131);
        ctx.fillStyle = '#64748b'; ctx.fillRect(x - 2, g - 14, 3, 14); ctx.fillRect(x + 7, g - 14, 3, 14);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(x - 4, g - 2, 7, 2); ctx.fillRect(x + 5, g - 2, 7, 2);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(x - 4, g - 146, 12, 134);
        ctx.fillStyle = '#cbd5da'; ctx.fillRect(x + 8, g - 143, 5, 131); // боковая грань
        ctx.strokeStyle = '#7b8b97'; ctx.lineWidth = 1.2; ctx.strokeRect(x - 4, g - 146, 12, 134); ctx.strokeRect(x + 8, g - 143, 5, 131);
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, g - 143, 2, 128);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(x - 5, g - 149, 19, 4); // верхний профиль
        ctx.fillStyle = 'rgba(120,113,108,0.25)'; ctx.fillRect(x - 3, g - 22, 10, 9);
      }

      // деревянная лавка на металлических ножках (x — центр, w — длина)
      function sboBench(x, g, w) {
        const l = x - w / 2;
        ctx.fillStyle = 'rgba(15,23,42,0.2)'; ctx.beginPath(); ctx.ellipse(x, g + 3, w / 2, 4, 0, 0, Math.PI * 2); ctx.fill();
        [l + 9, l + w - 14].forEach(px => {
          ctx.fillStyle = '#334155'; ctx.fillRect(px, g - 18, 5, 18); ctx.fillRect(px - 3, g - 2, 11, 2);
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(px + 1, g - 18, 1, 16);
        });
        ctx.fillStyle = '#334155'; ctx.fillRect(l + 12, g - 9, w - 24, 3);
        ctx.fillStyle = '#b7791f'; ctx.fillRect(l, g - 26, w, 4);
        ctx.fillStyle = '#92561a'; ctx.fillRect(l, g - 21, w, 4);
        ctx.fillStyle = '#e0ac5c'; ctx.fillRect(l, g - 26, w, 1);
        ctx.fillStyle = 'rgba(69,26,3,0.5)';
        for (let k = 8; k < w - 14; k += 23) { ctx.fillRect(l + k, g - 24, 11, 1); ctx.fillRect(l + k + 7, g - 19, 9, 1); }
        ctx.fillStyle = '#1e293b'; [l + 11, l + w - 12].forEach(px => { ctx.fillRect(px, g - 25, 2, 2); ctx.fillRect(px, g - 20, 2, 2); });
      }

      // дверное полотно с коробкой, филёнками и ручкой
      function sboDoor(x, g, w, h, color) {
        ctx.fillStyle = 'rgba(51,65,85,0.18)'; ctx.fillRect(x + w / 2, g - h, 9, h);
        ctx.fillStyle = '#d5dde2'; ctx.fillRect(x - w / 2 - 5, g - h - 5, w + 10, h + 5);
        ctx.fillStyle = color; ctx.fillRect(x - w / 2, g - h, w, h);
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
        ctx.strokeRect(x - w / 2 + 9, g - h + 10, w - 18, h * 0.4); ctx.strokeRect(x - w / 2 + 9, g - h * 0.45, w - 18, h * 0.34);
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x + w / 2 - 15, g - h * 0.5, 9, 3);
      }

      // --- ХОЛЛ СБО (БАНЯ) ---
      function drawSboHall(groundY) {
        sboShell(groundY, SBO_HALL_WIDTH, [130, 390, 650, 890], '#38a3d1');
        sboFloor(groundY, SBO_HALL_WIDTH);
        sboWet(550, groundY + 30, 46);
        sboDrain(400, groundY + 40);

        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;

        // Кофеаппарат СБО внутри холла между туалетом и выходом
        drawVendingMachine(SBO_HALL_VENDING_X, groundY);
        if (nearbyId === 'vending_machine_sbo') {
          drawNameTag(SBO_HALL_VENDING_X, groundY - 134, 'Кофеаппарат СБО', true, '[E] Выбрать напиток');
        }

        // Дверь в туалет (слева)
        sboDoor(240, groundY, 76, 122, '#334155');
        ctx.strokeStyle = nearbyId === 'to_sbo_toilet' ? '#fbbf24' : '#64748b';
        ctx.lineWidth = nearbyId === 'to_sbo_toilet' ? 4 : 2.5;
        ctx.strokeRect(240 - 38, groundY - 122, 76, 122);
        ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.roundRect(240 - 44, groundY - 156, 88, 26, 5); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('WC ТУАЛЕТ', 240, groundY - 139);
        if (nearbyId === 'to_sbo_toilet') drawNameTag(240, groundY - 170, 'Туалет СБО', true, '[E] Войти');

        // Выход на улицу (по центру)
        sboDoor(SBO_HALL_WIDTH / 2, groundY, 92, 126, '#1f2937');
        ctx.strokeStyle = nearbyId === 'to_yard_from_sbo' ? '#fbbf24' : '#38bdf8';
        ctx.lineWidth = nearbyId === 'to_yard_from_sbo' ? 4 : 2.5;
        ctx.strokeRect(SBO_HALL_WIDTH / 2 - 46, groundY - 126, 92, 126);
        ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.roundRect(SBO_HALL_WIDTH / 2 - 42, groundY - 156, 84, 24, 5); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.fillText('ВЫХОД', SBO_HALL_WIDTH / 2, groundY - 140);
        if (nearbyId === 'to_yard_from_sbo') drawNameTag(SBO_HALL_WIDTH / 2, groundY - 170, 'Выход на улицу', true, '[E] Выйти');

        // Дверь в мужскую раздевалку (справа)
        sboDoor(760, groundY, 80, 122, '#1e3a8a');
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
        sboShell(groundY, SBO_TOILET_WIDTH, [200, 450, 700], '#7cc4e4');
        sboFloor(groundY, SBO_TOILET_WIDTH);
        sboWet(390, groundY + 26, 60);
        sboDrain(540, groundY + 30);

        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;

        sboDoor(140, groundY, 76, 122, '#334155');
        ctx.strokeStyle = nearbyId === 'to_sbo_hall_from_toilet' ? '#fbbf24' : '#64748b';
        ctx.lineWidth = nearbyId === 'to_sbo_hall_from_toilet' ? 4 : 2.5;
        ctx.strokeRect(140 - 38, groundY - 122, 76, 122);
        if (nearbyId === 'to_sbo_hall_from_toilet') drawNameTag(140, groundY - 144, '◂ В холл СБО', true, '[E] Выйти');

        // Скамейка в туалете
        prop(254, groundY, 38, true, '#92400e', () => {
        sboBench(254, groundY, 76);
        });
        if (nearbyId === 'bench_toilet') drawNameTag(254, groundY - 46, 'Скамейка', true, gameState.isSitting ? '[E] Встать' : '[E] Сесть');

        // умывальники с зеркалами, смесителями и сифонами
        sboPipe(286, groundY - 36, 494, groundY - 36, '#aab6c0');
        [320, 460].forEach(sx => {
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(sx - 30, groundY - 126, 60, 56);
          const mir = ctx.createLinearGradient(sx - 26, groundY - 122, sx + 26, groundY - 74);
          mir.addColorStop(0, '#dbeefa'); mir.addColorStop(1, '#8fb6cc');
          ctx.fillStyle = mir; ctx.fillRect(sx - 27, groundY - 123, 54, 50);
          ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx - 18, groundY - 86); ctx.lineTo(sx - 2, groundY - 116); ctx.stroke();
          sboPipe(sx, groundY - 44, sx, groundY - 30, '#aab6c0');
          ctx.fillStyle = '#e2e8f0'; ctx.fillRect(sx - 6, groundY - 44, 12, 44);
          ctx.fillStyle = '#fff'; ctx.strokeStyle = '#7b8b97'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.roundRect(sx - 25, groundY - 60, 50, 17, [2, 2, 12, 12]); ctx.fill(); ctx.stroke();
          sboPipe(sx, groundY - 63, sx, groundY - 71, '#cbd5e1'); sboPipe(sx, groundY - 71, sx + 8, groundY - 71, '#cbd5e1');
          ctx.fillStyle = '#dc2626'; ctx.fillRect(sx - 9, groundY - 65, 4, 4); ctx.fillStyle = '#2563eb'; ctx.fillRect(sx + 6, groundY - 65, 4, 4);
        });
        // туалетные кабинки
        [620, 740].forEach((cx, i) => {
          ctx.fillStyle = 'rgba(51,65,85,0.18)'; ctx.fillRect(cx + 38, groundY - 138, 10, 132);
          ctx.fillStyle = '#64748b'; ctx.fillRect(cx - 36, groundY - 10, 4, 10); ctx.fillRect(cx + 32, groundY - 10, 4, 10);
          ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#7b8b97'; ctx.lineWidth = 2;
          ctx.fillRect(cx - 38, groundY - 142, 76, 134); ctx.strokeRect(cx - 38, groundY - 142, 76, 134);
          ctx.lineWidth = 1; ctx.strokeRect(cx - 29, groundY - 136, 58, 122);
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(cx - 40, groundY - 146, 80, 5);
          ctx.fillRect(cx - 36, groundY - 126, 5, 12); ctx.fillRect(cx - 36, groundY - 38, 5, 12);
          ctx.beginPath(); ctx.arc(cx + 21, groundY - 66, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#334155'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('WC #' + (i + 1), cx, groundY - 110);
        });
      }

      // --- РАЗДЕВАЛКА СБО (МУЖСКАЯ / ЖЕНСКАЯ) ---
      function drawSboLockerRoom(groundY, isWomen) {
        const lockers = isWomen ? SBO_WOMEN_LOCKERS : SBO_MEN_LOCKERS;
        const npcs = isWomen ? sboWomenNPCs : sboMenNPCs;

        sboShell(groundY, SBO_LOCKER_WIDTH, [200, 520, 850, 1190, 1400], '#38a3d1');
        sboFloor(groundY, SBO_LOCKER_WIDTH);
        sboWet(SBO_LOCKER_WIDTH - 130, groundY + 22, 70);
        sboWet(SBO_LOCKER_WIDTH - 250, groundY + 46, 34);
        sboDrain(SBO_LOCKER_WIDTH - 190, groundY + 30);

        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;

        // Вход в холл (слева)
        sboDoor(120, groundY, 76, 122, '#334155');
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
          ctx.fillStyle = 'rgba(51,65,85,0.18)'; ctx.fillRect(lx + 35, groundY - 160, 7, 160);
          ctx.fillStyle = '#64748b'; ctx.fillRect(lx - 35, groundY - 165, 70, 165);
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(lx - 37, groundY - 169, 74, 5);
          ctx.fillStyle = isPlayerL ? '#facc15' : '#eab308'; ctx.fillRect(lx - 30, groundY - 160, 60, 155);
          ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(lx - 28, groundY - 158, 3, 150);
          ctx.fillStyle = '#475569'; ctx.fillRect(lx - 31, groundY - 140, 3, 10); ctx.fillRect(lx - 31, groundY - 38, 3, 10);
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
        sboDoor(shDoorX, groundY, 80, 122, '#0284c7');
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
        const W = SBO_SHOWER_WIDTH;
        sboShell(groundY, W, [180, 350, 574, 800], null);
        sboFloor(groundY, W);
        // Окно
        ctx.fillStyle = '#d5dde2'; ctx.fillRect(513, groundY - 187, 122, 44);
        ctx.fillStyle = '#bae6fd'; ctx.fillRect(518, groundY - 182, 112, 34); rainPane(518, groundY - 182, 112, 34);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.strokeRect(518, groundY - 182, 112, 34);
        ctx.beginPath(); ctx.moveTo(555, groundY - 182); ctx.lineTo(555, groundY - 148); ctx.moveTo(593, groundY - 182); ctx.lineTo(593, groundY - 148); ctx.stroke();
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(511, groundY - 148, 126, 4);
        // Деревянная полка на стене
        ctx.fillStyle = 'rgba(51,65,85,0.18)'; ctx.fillRect(871, groundY - 145, 44, 44);
        ctx.fillStyle = '#d6a86a'; ctx.fillRect(866, groundY - 150, 44, 44);
        ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2; ctx.strokeRect(866, groundY - 150, 44, 44);
        ctx.fillStyle = '#92561a'; ctx.fillRect(866, groundY - 130, 44, 3);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(871, groundY - 140, 15, 10); ctx.fillStyle = '#38bdf8'; ctx.fillRect(892, groundY - 145, 7, 15);
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(870, groundY - 118, 34, 11); ctx.fillStyle = '#f472b6'; ctx.fillRect(870, groundY - 114, 34, 3);
        // Общая магистраль: горячая и холодная вода, стояки из потолка
        const hotY = groundY - 196, coldY = groundY - 184, ceil = groundY - SBO_CEIL;
        sboPipe(704, hotY, 704, ceil, '#c2554b'); sboPipe(716, coldY, 716, ceil, '#4b7bc2');
        sboPipe(262, hotY, 704, hotY, '#c2554b'); sboPipe(272, coldY, 716, coldY, '#4b7bc2');
        for (let x = 300; x <= 680; x += 95) {
          ctx.fillStyle = '#475569'; ctx.fillRect(x - 2, hotY - 7, 4, 22);
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(x - 4, hotY - 9, 8, 3);
        }
        sboValve(690, hotY, '#dc2626'); sboValve(694, coldY, '#2563eb');

        // Пол: сливной лоток, трапы и влага
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(238, groundY + 8, 448, 6);
        ctx.fillStyle = '#475569'; for (let x = 242; x < 684; x += 7) ctx.fillRect(x, groundY + 9, 3, 4);
        for (let i = 0; i < 4; i++) {
          sboWet(getShowerHeadX(i), groundY + 24, 44);
          sboDrain(getShowerHeadX(i), groundY + 30);
        }
        sboWet(190, groundY + 44, 30); sboWet(742, groundY + 34, 26);

        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning && !gameState.isPlayerShowering) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;

        // Выход в раздевалку
        const exitId = isWomen ? 'to_sbo_women_from_shower' : 'to_sbo_men_from_shower';
        sboDoor(120, groundY, 76, 122, '#334155');
        ctx.strokeStyle = nearbyId === exitId ? '#fbbf24' : '#94a3b8';
        ctx.lineWidth = nearbyId === exitId ? 4 : 2.5;
        ctx.strokeRect(120 - 38, groundY - 122, 76, 122);
        if (nearbyId === exitId) drawNameTag(120, groundY - 144, '◂ В раздевалку', true, '[E] Выйти');

        // 4 душевые кабинки
        for (let i = 0; i < 4; i++) {
          const sx = 238 + i * 112;
          const headX = getShowerHeadX(i);
          sboPartition(sx, groundY);
          // отводы от магистрали к смесителю
          const hx = sx + 26, cx = sx + 36;
          sboPipe(hx, hotY, hx, groundY - 62, '#c2554b');
          sboPipe(cx, coldY, cx, groundY - 62, '#4b7bc2');
          sboJoint(hx, hotY, false); sboJoint(cx, coldY, false);
          [-132, -66].forEach(dy => { sboJoint(hx, groundY + dy, true); sboJoint(cx, groundY + dy, true); });
          // смеситель и вентили
          sboPipe(hx, groundY - 60, cx, groundY - 60, '#aab6c0');
          sboValve(hx - 6, groundY - 90, '#dc2626'); sboValve(cx + 7, groundY - 90, '#2563eb');
          // стойка и лейка
          sboPipe(sx + 31, groundY - 60, sx + 31, groundY - 142, '#cbd5e1');
          sboPipe(sx + 31, groundY - 142, sx + 54, groundY - 142, '#cbd5e1');
          sboPipe(sx + 54, groundY - 142, sx + 54, groundY - 138, '#cbd5e1');
          ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(sx + 51, groundY - 139); ctx.lineTo(sx + 57, groundY - 139); ctx.lineTo(sx + 63, groundY - 132); ctx.lineTo(sx + 45, groundY - 132); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#334155'; for (let k = 0; k < 5; k++) ctx.fillRect(sx + 47 + k * 3.5, groundY - 132, 1.5, 2);
          // мыльница и потёк под смесителем
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(sx + 62, groundY - 78, 22, 3); ctx.fillStyle = '#f9d77e'; ctx.fillRect(sx + 67, groundY - 83, 11, 5);
          ctx.fillStyle = 'rgba(161,98,7,0.18)'; ctx.fillRect(sx + 30, groundY - 56, 2, 30 + i * 4);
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

        sboPartition(238 + 4 * 112, groundY); // замыкающая перегородка

        // Скамейка в душевой
        const bx = SBO_SHOWER_WIDTH - 160;
        const bId = isWomen ? 'bench_women_shower' : 'bench_men_shower';
        prop(bx, groundY, 75, true, '#92400e', () => {
        sboBench(bx, groundY, 150);
        });
        if (nearbyId === bId) drawNameTag(bx, groundY - 46, 'Скамейка', true, gameState.isSitting ? '[E] Встать' : '[E] Сесть');

        // NPC в душевой
        npcs.filter(n => n.room === 'shower').forEach(npc => react(npc, npc.x, () => drawSboCharacter(npc, groundY)));
      }

