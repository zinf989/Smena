      // --- ВСТУПЛЕНИЕ: приезд на автобусе, отказ на проходной, оформление пропуска ---
      const PASS_DOOR_X = 510;  // дверь отдела пропусков в проходной
      const PASS_WINDOW_X = 620; // окошко внутри отдела
      const PASS_LOOK = { jacketColor: '#7c3a5b', accentColor: '#f1f5f9', pantsColor: '#1f2937', helmetColor: null, longHair: '#3b2416', glasses: true, isOffice: true };
      let passIssuing = false;

      const passLine = (speaker, text) => ({ speaker, text });

      // Охранник не пускает без пропуска
      function refuseNoPass() {
        gameState.isMovingLeft = gameState.isMovingRight = false;
        gameState.facing = 1;
        const guard = text => passLine('Охранник Сергей', text);
        if (gameState.passRefused) {
          startDialogue([guard('Без пропуска на территорию нельзя. Отдел пропусков вон там, за дверью.')]);
          return;
        }
        startDialogue([
          guard('Стойте. Пропуск есть?'),
          passLine('Иванна', 'Нет, я сегодня первый день на работу.'),
          guard('Без пропуска на территорию нельзя. Сначала оформите его. Вон там, за дверью, отдел пропусков.'),
          passLine('Иванна', 'Хорошо, спасибо.')
        ], () => { gameState.passRefused = true; updateQuestUI(); });
      }

      // Первый раз Иванна сама прикладывает пропуск к турникету — тогда охранник её впускает
      let passHinted = false;
      function admitWithPass() {
        gameState.isMovingLeft = gameState.isMovingRight = false;
        gameState.facing = 1;
        startDialogue([
          passLine('Охранник Сергей', gameState.passRefused ? 'А, это снова вы. С пропуском — другое дело. Проходите.' : 'Пропуск в порядке. Проходите.'),
          passLine('Иванна', 'Спасибо!')
        ], () => {
          gameState.passAdmitted = true; turnstileOpenUntil = Date.now() + 8000;
          playCoinSound(); updateQuestUI();
        });
      }

      // Каждый кадр: выход из автобуса и охранник, окликающий Иванну у турникета
      function updatePassIntro() {
        if (gameState.onBus && !bus.boarded && bus.phase !== 'wait' && bus.phase !== 'arrive') gameState.onBus = false;
        if (gameState.passAdmitted || gameState.scene !== 'checkpoint' || activeDialogue || gameState.modalOpen || isTransitioning) return;
        const x = gameState.playerX;
        if (x < 600 || x >= CP_TURNSTILE_X) return;
        if (gameState.hasPass) { if (!passHinted) { passHinted = true; showToast('Охранник: «Пропуск приложите к турникету»'); } }
        else if (!gameState.passRefused) refuseNoPass();
      }

      // пропуск лежит в сейфе: охранник не пропускает
      function guardWantsPass() {
        gameState.isMovingLeft = gameState.isMovingRight = false; gameState.walkPhase = 0;
        const guard = text => passLine('Охранник Сергей', text);
        const me = text => ({ ...passLine('Иванна', text), mood: 'scared' });
        startDialogue([{ ...guard('Стоп, а пропуск где? Без него не пропущу. Вернитесь и заберите или пишите заявление о пропаже.'), ivanna: 'scared', choices: [
          { label: 'Вернусь поищу', pick: () => startDialogue([me('Ой, кажется я его в цеху или на бане оставила..сейчас вернусь посмотрю..')]) },
          { label: 'Напишу заявление о пропаже', pick: () => {
            const inside = gameState.playerX > CP_TURNSTILE_X;
            startDialogue([me('Ой, кажется я его в цеху или на бане оставила.. Лучше напишу заявление.'),
              guard(inside ? 'Ладно, пропущу к окошку. Отдел пропусков вон там, за дверью.' : 'Отдел пропусков вон там, за дверью.')],
              () => { if (inside) turnstileOpenUntil = Date.now() + 8000; });
          } }
        ] }]);
      }

      // в окошке оформляют пропуск пару секунд, потом выдают
      function issuePass(words, done) {
        passIssuing = true; gameState.modalOpen = true;
        showToast('Оформляется пропуск…');
        setTimeout(() => {
          passIssuing = false; gameState.modalOpen = false;
          startDialogue([passLine('Женщина в окошке', words), passLine('Иванна', 'Спасибо!')], done);
        }, 3200);
      }

      function talkPassClerk() {
        gameState.facing = gameState.playerX < PASS_WINDOW_X ? 1 : -1;
        const woman = text => passLine('Женщина в окошке', text);
        if (gameState.hasPass && inDrawer('pass')) {
          startDialogue([{ ...woman('Здравствуйте. Что у вас случилось?'), choices: [
            { label: 'Написать заявление о пропаже', pick: () => startDialogue([
              { ...passLine('Иванна', 'Я потеряла пропуск. Хочу написать заявление о пропаже.'), mood: 'scared' },
              woman('Пишите. Старый пропуск аннулируем и оформим новый.')
            ], () => issuePass('Вот ваш новый пропуск. Больше не теряйте.', () => {
              drawer.delete('pass'); slotPos.delete('pass'); updateQuestUI(); showToast('Получено: новый пропуск');
            })) },
            { label: 'Сначала поищу', pick: () => startDialogue([passLine('Иванна', 'Извините, я сначала ещё поищу.')]) }
          ] }]);
          return;
        }
        if (gameState.hasPass) {
          startDialogue([woman('Пропуск вы уже получили. На инструктаж — в заводоуправление.')]);
          return;
        }
        startDialogue([
          woman('Здравствуйте. Что вам нужно?'),
          passLine('Иванна', 'Я сегодня впервые пришла на работу. Меня направили оформить пропуск.'),
          woman('Понятно. Назовите фамилию и подождите немного.')
        ], () => issuePass('Вот ваш пропуск. Не теряйте его. А теперь вам нужно пройти инструктаж по охране труда. Обратитесь в заводоуправление.',
          () => { gameState.hasPass = true; updateQuestUI(); showToast('Получено: пропуск (в рюкзаке)'); }));
      }

      // --- ОТДЕЛ ПРОПУСКОВ ---
      // Неподвижная часть комнаты рисуется один раз в отдельный холст (чтобы не грузить телефон),
      // каждый кадр поверх неё идут дверь, окошко, часы и свет.
      const PASS_ART = { x: -200, w: 1300, top: 300, bottom: 180, scale: 2 };
      const PASS_BULB_X = 440, PASS_LAMP_X = 215, PASS_CEIL = 214;
      let passBg = null, passBgFonts = '';
      const passFlicker = { next: 0, until: 0, step: 0, on: 1 };

      // Постоянный «случайный» узор: одинаковый при каждой отрисовке
      function passRandom(seed) {
        return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      }

      // Шкаф с папками (полки за стеклом и два ящика)
      function passCabinet(x, g, w, h, rnd) {
        cpBox(x - 3, g - 4, w + 10, 8, 'rgba(0,0,0,0.25)', 4);
        cpBox(x, g - h, w, h, '#6f7767', 2);
        cpBox(x, g - h, w, 6, '#8b9481', 2);
        cpBox(x + w - 6, g - h, 6, h, 'rgba(0,0,0,0.2)');
        const colors = ['#4d6b57', '#7a5c43', '#59687a', '#8b8470', '#6e4b47', '#b0a68c'];
        const shelfH = (h - 52) / 2;
        for (let row = 0; row < 2; row++) {
          const y = g - h + 10 + row * shelfH;
          cpBox(x + 7, y, w - 14, shelfH - 4, '#2f342f');
          for (let fx = x + 9; fx < x + w - 15;) {
            const fw = 6 + Math.floor(rnd() * 5), fh = shelfH - 10 - rnd() * 7;
            if (fx + fw > x + w - 9) break;
            cpBox(fx, y + shelfH - 5 - fh, fw - 1, fh, colors[Math.floor(rnd() * colors.length)], 1);
            cpBox(fx + 1, y + shelfH - 1 - fh, fw - 3, 5, '#d8d2bd');
            fx += fw;
          }
          ctx.fillStyle = 'rgba(190,215,220,0.10)';
          ctx.beginPath(); ctx.moveTo(x + 12, y + shelfH - 4); ctx.lineTo(x + 34, y); ctx.lineTo(x + 48, y); ctx.lineTo(x + 26, y + shelfH - 4); ctx.fill();
          cpLine([x + w / 2, y, x + w / 2, y + shelfH - 4], '#8b9481', 2);
        }
        for (let i = 0; i < 2; i++) {
          const dx = x + 5 + i * (w - 10) / 2, dw = (w - 14) / 2;
          cpBox(dx, g - 38, dw, 32, '#7d8673', 2);
          cpBox(dx + dw / 2 - 10, g - 33, 20, 8, '#d8d2bd', 1);
          cpBox(dx + dw / 2 - 8, g - 19, 16, 3, cpSteel(dx + dw / 2 - 8, 16), 1);
        }
        cpLine([x + 2, g - h + 2, x + w - 2, g - h + 2], 'rgba(255,255,255,0.18)');
      }

      function passPaper(x, y, w, h, title, color, lined = true) {
        cpBox(x + 1.5, y + 2, w, h, 'rgba(0,0,0,0.25)');
        cpBox(x, y, w, h, color);
        cpText(title, x + w / 2, y + 9, 6, '#27313a', w - 4);
        for (let ly = y + 14; lined && ly < y + h - 3; ly += 4) cpLine([x + 4, ly, x + w - 4 - ((ly * 7) % 11), ly], 'rgba(60,70,80,0.45)');
        ctx.fillStyle = '#a63d32'; ctx.beginPath(); ctx.arc(x + w / 2, y + 1.5, 1.8, 0, Math.PI * 2); ctx.fill();
      }

      function passBuildBackground() {
        const A = PASS_ART, canvas = document.createElement('canvas');
        canvas.width = A.w * A.scale; canvas.height = (A.top + A.bottom) * A.scale;
        const main = ctx, rnd = passRandom(4711);
        ctx = canvas.getContext('2d');
        ctx.scale(A.scale, A.scale); ctx.translate(-A.x, A.top);
        const g = 0, left = A.x, wx = PASS_WINDOW_X; // здесь пол — это y = 0

        // Стена: побелка сверху, крашеная панель снизу
        ctx.fillStyle = '#b9bba6'; ctx.fillRect(left, -A.top, A.w, A.top);
        ctx.fillStyle = '#667561'; ctx.fillRect(left, g - 78, A.w, 78);
        for (let i = 0; i < 2600; i++) {
          ctx.fillStyle = rnd() < 0.5 ? 'rgba(60,55,40,0.07)' : 'rgba(255,255,240,0.08)';
          ctx.fillRect(left + rnd() * A.w, -rnd() * PASS_CEIL, 1 + rnd() * 3, 1 + rnd() * 2);
        }
        // пятна, подтёки и потёртости
        for (let i = 0; i < 40; i++) {
          const x = left + rnd() * A.w, y = -rnd() * PASS_CEIL, r = 14 + rnd() * 34;
          const spot = ctx.createRadialGradient(x, y, 0, x, y, r);
          spot.addColorStop(0, 'rgba(78,70,45,0.11)'); spot.addColorStop(1, 'rgba(78,70,45,0)');
          ctx.fillStyle = spot; ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        for (let i = 0; i < 70; i++) {
          const x = left + rnd() * A.w, y = -6 - rnd() * 60;
          cpLine([x, y, x + 3 + rnd() * 12, y + rnd() * 3 - 1.5], rnd() < 0.5 ? 'rgba(210,210,190,0.28)' : 'rgba(25,30,25,0.25)');
        }
        // трещина и облупившаяся краска
        cpLine([732, -PASS_CEIL, 738, -196, 733, -184, 744, -170, 741, -160], 'rgba(70,64,48,0.55)');
        cpLine([738, -196, 748, -190], 'rgba(70,64,48,0.45)');
        ctx.fillStyle = '#a3a38f';
        [[168, -76], [500, -70], [884, -52]].forEach(([x, y]) => {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 9, y + 2); ctx.lineTo(x + 7, y + 8); ctx.lineTo(x + 2, y + 6); ctx.fill();
        });
        cpBox(left, -80, A.w, 4, '#48544a'); cpLine([left, -80, left + A.w, -80], '#8f9c86');
        cpBox(left, -7, A.w, 7, '#3c3f38');

        // Потолок с балками
        cpBox(left, -A.top, A.w, A.top - PASS_CEIL, '#6d7069');
        for (let x = left; x < left + A.w; x += 130) {
          cpBox(x, -A.top, 14, A.top - PASS_CEIL, '#565952');
          cpBox(x + 30 + rnd() * 50, -PASS_CEIL - 30 - rnd() * 30, 30 + rnd() * 30, 14, 'rgba(70,58,35,0.18)', 7);
        }
        cpBox(left, -PASS_CEIL - 5, A.w, 7, '#4c4f48');
        const shade = ctx.createLinearGradient(0, -PASS_CEIL, 0, -PASS_CEIL + 34);
        shade.addColorStop(0, 'rgba(0,0,0,0.32)'); shade.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = shade; ctx.fillRect(left, -PASS_CEIL + 2, A.w, 34);
        // проводка к лампам
        cpLine([left, -PASS_CEIL + 6, 905, -PASS_CEIL + 6], '#3b3d38', 1.5);

        // Пол: потёртая плитка
        for (let row = 0, y = 0, h = 14; y < A.bottom; row++, y += h, h += 7) {
          const tw = 46 + row * 12;
          for (let x = left - (row % 2) * tw / 2, i = 0; x < left + A.w; x += tw, i++) {
            cpBox(x, y, tw, h, (i + row) % 2 ? '#62645d' : '#727269');
            for (let k = 0; k < 9; k++) {
              ctx.fillStyle = rnd() < 0.5 ? 'rgba(30,28,22,0.22)' : 'rgba(215,210,190,0.14)';
              ctx.fillRect(x + rnd() * (tw - 3), y + rnd() * (h - 2), 1 + rnd() * 3, 1 + rnd() * 2);
            }
            ctx.strokeStyle = '#484a44'; ctx.lineWidth = 1; ctx.strokeRect(x, y, tw, h);
          }
        }
        // протоптанная дорожка и коврик у двери
        for (let i = 0; i < 90; i++) cpBox(100 + rnd() * 520, 2 + rnd() * 30, 4 + rnd() * 20, 1.5, 'rgba(35,30,22,0.14)');
        cpBox(58, 1, 84, 12, '#36352f', 3);
        for (let x = 63; x < 140; x += 6) cpLine([x, 3, x, 11], '#4b4a41');
        const floorShade = ctx.createLinearGradient(0, 0, 0, 24);
        floorShade.addColorStop(0, 'rgba(0,0,0,0.4)'); floorShade.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = floorShade; ctx.fillRect(left, 0, A.w, 24);

        // Наличник двери и указатель
        cpBox(46, -140, 108, 140, '#4d5348', 2); cpBox(50, -138, 100, 138, '#7e8577', 1);
        cpBox(158, -112, 10, 15, '#d8d2bd', 2); cpBox(161.5, -108, 3, 6, '#55534a'); // выключатель
        cpLine([163, -112, 163, -PASS_CEIL + 6], '#8d8b7c', 1.5);

        // Информационный стенд
        cpBox(183, -166, 126, 92, 'rgba(0,0,0,0.25)', 3);
        cpBox(180, -170, 126, 92, '#6b4a2f', 3); cpBox(184, -166, 118, 84, '#46604c', 1);
        cpText('ИНФОРМАЦИЯ', 243, -155, 9, '#ece6d2');
        passPaper(188, -150, 52, 62, 'ПРАВИЛА', '#e4dfcc', false);
        cpText('1. Паспорт', 214, -112, 5.5, '#27313a'); cpText('2. Направление', 214, -103, 5.5, '#27313a'); cpText('3. Инструктаж', 214, -94, 5.5, '#27313a');
        passPaper(245, -149, 52, 30, 'ЧАСЫ ПРИЁМА', '#d9d3b4', false); cpText('8:00 – 17:00', 271, -125, 7, '#27313a');
        passPaper(247, -114, 48, 28, 'ОБЪЯВЛЕНИЕ', '#cfd9d4');

        // Радиатор под стендом
        cpLine([186, -50, 172, -50, 172, 0], '#5d6258', 4);
        for (let x = 190; x < 290; x += 11) {
          cpBox(x, -58, 9, 48, '#9da091', 4); cpBox(x + 1.5, -55, 2, 42, '#c0c2b2', 1);
          cpBox(x, -14, 9, 3, 'rgba(110,70,35,0.4)');
        }
        cpBox(188, -50, 104, 4, '#83877a'); cpBox(188, -20, 104, 4, '#83877a');

        // Шкаф для документов в зале, коробки и стопка бумаг сверху
        passCabinet(322, g, 104, 140, rnd);
        cpBox(330, -160, 34, 20, '#8f7450', 1); cpBox(330, -154, 34, 3, '#6f5738'); cpText('2019', 347, -144, 6, '#3d2f1d');
        for (let i = 0; i < 5; i++) cpBox(378 + (i % 2) * 3, -143 - i * 3, 30, 3, i % 2 ? '#d5d0bc' : '#bdb7a0');

        // Таблички у окна
        cpBox(449, -128, 74, 34, '#d6d0ba', 2);
        cpText('ПРЕДЪЯВИТЕ', 486, -115, 8, '#2c3b33', 68); cpText('ДОКУМЕНТЫ', 486, -103, 8, '#2c3b33', 68);
        cpScrews(449, -128, 74, 34);
        cpBox(453, -84, 66, 18, '#2f5a45', 2); cpText('ОЧЕРЕДЬ →', 486, -72, 8, '#e9eee6');

        // Стул для посетителей и урна
        cpBox(454, -30, 40, 6, '#6a4b32', 2); cpBox(454, -58, 7, 28, '#6a4b32', 2);
        cpLine([458, -24, 456, 0], '#34373a', 3); cpLine([490, -24, 492, 0], '#34373a', 3);
        cpBox(500, -26, 20, 26, cpSteel(500, 20), 3); cpBox(498, -29, 24, 5, '#4a5058', 2);
        cpBox(505, -33, 9, 6, '#ddd8c4', 3);

        // Бюро пропусков: вывеска и рама окошка (размеры прежние)
        cpBox(wx - 77, -181, 160, 24, 'rgba(0,0,0,0.25)', 2);
        cpBox(wx - 80, -184, 160, 24, '#2c4a63', 2);
        ctx.strokeStyle = '#c9d2d6'; ctx.lineWidth = 1; ctx.strokeRect(wx - 77, -181, 154, 18);
        cpText('БЮРО ПРОПУСКОВ', wx, -167, 13, '#eef0e8');
        cpScrews(wx - 81, -185, 162, 26);
        cpBox(wx + 80, -146, 8, 146, 'rgba(0,0,0,0.22)');
        cpBox(wx - 80, -150, 160, 150, '#a9ab9c', 2);
        cpBox(wx - 76, -146, 152, 102, '#5d6459', 1);
        // низ окошка: деревянная отделка со следами ног
        cpBox(wx - 76, -44, 152, 41, '#6d5039', 1);
        for (let x = wx - 76; x < wx + 76; x += 38) {
          ctx.strokeStyle = '#4a3525'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 4, -39, 30, 30);
          cpLine([x + 6, -37, x + 32, -37], 'rgba(255,225,180,0.2)');
        }
        for (let i = 0; i < 22; i++) {
          const x = wx - 74 + rnd() * 140;
          cpLine([x, -40 + rnd() * 30, x + 3 + rnd() * 8, -40 + rnd() * 30], rnd() < 0.5 ? 'rgba(40,25,15,0.22)' : 'rgba(225,200,160,0.10)');
        }
        for (let i = 0; i < 26; i++) cpBox(wx - 74 + rnd() * 140, -14 + rnd() * 9, 2 + rnd() * 9, 1.5, 'rgba(20,16,12,0.45)');

        // Комната за стеклом: стена, шкафы и полки с папками
        ctx.save(); ctx.beginPath(); ctx.rect(wx - 70, -140, 140, 90); ctx.clip();
        cpBox(wx - 70, -140, 140, 90, '#5c675a');
        passCabinet(wx - 68, -30, 56, 112, rnd);
        for (const y of [-112, -82]) {
          cpBox(wx - 6, y, 76, 4, '#6a4b32');
          for (let x = wx - 2; x < wx + 64; x += 9) {
            cpBox(x, y - 19 - rnd() * 4, 7, 19 + rnd() * 3, ['#4d6b57', '#7a5c43', '#59687a', '#8b8470'][Math.floor(rnd() * 4)], 1);
            cpBox(x + 1.5, y - 14, 4, 5, '#d8d2bd');
          }
        }
        passPaper(wx + 36, -76, 24, 22, 'ГРАФИК', '#d9d4c0');
        ctx.restore();

        // Справа: шкаф с ящиками, календарь, каска на крючке
        cpBox(727, -79, 62, 79, '#6a7064', 2);
        for (let i = 0; i < 3; i++) {
          cpBox(731, -74 + i * 24, 54, 21, '#7f8777', 2);
          cpBox(747, -70 + i * 24, 22, 7, '#d8d2bd', 1);
          cpBox(750, -60 + i * 24, 16, 3, cpSteel(750, 16), 1);
        }
        cpBox(724, -83, 68, 5, '#8b9481', 1);
        cpBox(734, -98, 14, 15, '#c9cfd0', 2); cpBox(736, -106, 10, 9, '#7fa2a8', 3); // графин
        cpBox(754, -93, 9, 10, '#d8d5c6', 2); // стакан
        cpBox(766, -89, 22, 6, '#8d3f35', 1);
        passPaper(724, -160, 38, 46, 'ДЕКАБРЬ', '#e4dfcc');
        cpBox(780, -154, 4, 4, '#3b3d38');
        ctx.fillStyle = '#c7982f'; ctx.beginPath(); ctx.arc(782, -138, 14, Math.PI, 0); ctx.fill();
        cpBox(765, -139, 34, 4, '#a57c22', 2); cpBox(780, -152, 4, 13, '#dcb34a', 1);

        // Плакат по безопасности и фикус
        cpBox(805, -167, 66, 80, '#d9d2b2', 1); cpBox(805, -167, 66, 16, '#a04335', 1);
        cpText('ВНИМАНИЕ!', 838, -156, 8, '#f3eede');
        cpText('ПРОПУСК', 838, -139, 8.5, '#27313a', 60); cpText('ВСЕГДА', 838, -128, 8.5, '#27313a', 60); cpText('ПРИ СЕБЕ', 838, -117, 8.5, '#27313a', 60);
        ctx.fillStyle = '#d3a62c'; ctx.beginPath(); ctx.moveTo(838, -112); ctx.lineTo(850, -92); ctx.lineTo(826, -92); ctx.fill();
        cpText('!', 838, -95, 12, '#27313a');
        cpScrews(805, -167, 66, 80);
        cpBox(818, -4, 40, 6, 'rgba(0,0,0,0.25)', 3);
        ctx.fillStyle = '#7c4f38'; ctx.beginPath(); ctx.moveTo(822, -28); ctx.lineTo(854, -28); ctx.lineTo(849, 0); ctx.lineTo(827, 0); ctx.fill();
        cpBox(819, -31, 38, 6, '#8d5c42', 2);
        cpLine([838, -30, 836, -72], '#4a3b28', 3);
        for (let i = 0; i < 24; i++) {
          ctx.fillStyle = ['#3f5c3c', '#52704a', '#66835a'][i % 3];
          ctx.beginPath(); ctx.ellipse(824 + rnd() * 30, -38 - rnd() * 40, 8, 4, rnd() * 3, 0, Math.PI * 2); ctx.fill();
        }

        // Паутина в углу и угловые тени
        for (let i = 0; i < 4; i++) cpLine([2, -PASS_CEIL + 2, 34 - i * 10, -PASS_CEIL + 4 + i * 10], 'rgba(225,225,215,0.3)');
        cpLine([24, -PASS_CEIL + 3, 16, -PASS_CEIL + 14, 3, -PASS_CEIL + 26], 'rgba(225,225,215,0.3)');
        for (const [x, dir] of [[0, 1], [900, -1]]) {
          const corner = ctx.createLinearGradient(x, 0, x + dir * 46, 0);
          corner.addColorStop(0, 'rgba(0,0,0,0.38)'); corner.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = corner; ctx.fillRect(Math.min(x, x + dir * 46), -PASS_CEIL, 46, PASS_CEIL);
          cpLine([x, -PASS_CEIL, x, 0], '#4a4d43', 2);
        }

        ctx = main;
        return canvas;
      }

      function passWallClock(x, y) {
        const now = new Date(), min = now.getMinutes(), hour = now.getHours() % 12 + min / 60;
        const circle = (r, color, dx = 0, dy = 0) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill(); };
        circle(17, 'rgba(0,0,0,0.25)', 2, 3); circle(17, '#4a3a2a'); circle(14, '#e6e1cf');
        for (let i = 0; i < 12; i++) {
          const a = i * Math.PI / 6;
          cpLine([x + Math.sin(a) * 11, y - Math.cos(a) * 11, x + Math.sin(a) * 13, y - Math.cos(a) * 13], '#3a3a34');
        }
        const hand = (a, len, color, width) => cpLine([x, y, x + Math.sin(a) * len, y - Math.cos(a) * len], color, width);
        hand(hour * Math.PI / 6, 7, '#27292b', 2); hand(min * Math.PI / 30, 11, '#27292b', 1.5);
        hand(now.getSeconds() * Math.PI / 30, 11, '#a63d32', 0.7); circle(1.5, '#27292b');
      }

      function drawPassRoom(groundY) {
        const A = PASS_ART, w = roomW(), wx = PASS_WINDOW_X, g = groundY;
        const fonts = document.fonts ? document.fonts.status : '';
        if (!passBg || passBgFonts !== fonts) { passBg = passBuildBackground(); passBgFonts = fonts; }
        // за краями комнаты на широких экранах
        ctx.fillStyle = '#4d5348'; ctx.fillRect(-900, -900, w + 1800, g + 900);
        ctx.fillStyle = '#484a44'; ctx.fillRect(-900, g, w + 1800, 700);
        ctx.drawImage(passBg, A.x, g - A.top, A.w, A.top + A.bottom);

        // Дверь и потёртости на ней
        drawPvcDoor(ROOM_EXIT_X, g, 'ВЫХОД');
        cpBox(ROOM_EXIT_X - 44, g - 12, 88, 10, 'rgba(80,75,60,0.28)');
        cpBox(ROOM_EXIT_X + 22, g - 60, 18, 9, cpSteel(ROOM_EXIT_X + 22, 18), 2);
        for (const y of [-118, -68, -22]) cpBox(ROOM_EXIT_X - 47, g + y, 4, 11, '#59616b', 1);

        passWallClock(486, g - 162);

        // Женщина за стеклом, рабочее место и отражения
        ctx.save(); ctx.beginPath(); ctx.rect(wx - 70, g - 140, 140, 90); ctx.clip();
        drawCharacter(wx + 5, g - 22 + (passIssuing ? Math.sin(Date.now() / 90) * 1.5 : 0), { ...PASS_LOOK, facing: -1 });
        cpBox(wx - 70, g - 59, 140, 10, '#5b4330');
        cpBox(wx + 36, g - 84, 30, 22, '#33383c', 2); cpBox(wx + 48, g - 62, 7, 5, '#33383c'); // монитор
        cpLine([wx - 60, g - 59, wx - 62, g - 76, wx - 52, g - 82], '#2d3033', 2); // настольная лампа
        cpBox(wx - 56, g - 87, 16, 8, '#46604c', 4);
        const glow = ctx.createRadialGradient(wx - 46, g - 76, 2, wx - 46, g - 76, 50);
        glow.addColorStop(0, 'rgba(255,208,130,0.45)'); glow.addColorStop(1, 'rgba(255,208,130,0)');
        ctx.fillStyle = glow; ctx.fillRect(wx - 70, g - 120, 90, 70);
        for (let i = 0; i < 4; i++) cpBox(wx - 40 + (i % 2), g - 61 - i * 2, 20, 2, i % 2 ? '#d5d0bc' : '#a99f85');
        cpBox(wx - 70, g - 140, 140, 90, 'rgba(160,200,205,0.10)');
        ctx.fillStyle = 'rgba(235,245,245,0.11)';
        for (const [x, width] of [[-52, 20], [-24, 6], [44, 12]]) {
          ctx.beginPath(); ctx.moveTo(wx + x, g - 50); ctx.lineTo(wx + x + 30, g - 140); ctx.lineTo(wx + x + 30 + width, g - 140); ctx.lineTo(wx + x + width, g - 50); ctx.fill();
        }
        ctx.restore();

        // Металлическая рама, переговорное окошко, наклейка, прорезь для документов
        ctx.strokeStyle = '#59616b'; ctx.lineWidth = 5; ctx.strokeRect(wx - 70, g - 140, 140, 90);
        ctx.strokeStyle = '#c3cbd1'; ctx.lineWidth = 1; ctx.strokeRect(wx - 71, g - 141, 142, 92);
        cpScrews(wx - 76, g - 146, 152, 102);
        cpBox(wx - 66, g - 137, 34, 13, 'rgba(225,221,202,0.92)', 1); cpText('ОКНО №1', wx - 49, g - 128, 7, '#2c3b33', 30);
        ctx.fillStyle = 'rgba(40,48,52,0.6)';
        for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(wx - 27 + (i % 3) * 5, g - 90 + Math.floor(i / 3) * 5, 1.3, 0, Math.PI * 2); ctx.fill(); }
        cpBox(wx - 24, g - 55, 48, 5, '#23262a', 2);

        // Стойка (176×8, как раньше) и мелочи на ней
        cpBox(wx - 88, g - 44, 176, 7, 'rgba(0,0,0,0.3)');
        cpBox(wx - 88, g - 52, 176, 8, '#8a6238', 1);
        cpLine([wx - 87, g - 51.5, wx + 87, g - 51.5], '#c49a66');
        cpLine([wx - 80, g - 48, wx - 34, g - 47], '#6b4a29'); cpLine([wx + 8, g - 49, wx + 70, g - 48], '#6b4a29');
        for (const x of [wx - 72, wx + 68]) { cpBox(x, g - 44, 4, 14, '#3e4248'); cpLine([x + 2, g - 32, x + (x < wx ? 14 : -10), g - 44], '#3e4248', 2); }
        cpBox(wx - 76, g - 55, 26, 3, '#e4dfcc'); cpLine([wx - 70, g - 56, wx - 54, g - 55], '#2b4a7a', 1.5);
        cpLine([wx - 70, g - 56, wx - 80, g - 47, wx - 82, g - 52], '#70767c'); // ручка на цепочке
        cpBox(wx + 56, g - 57, 14, 5, '#32363b', 1); cpBox(wx + 60, g - 64, 6, 8, '#7a2f2a', 2); // печать
        cpBox(wx + 74, g - 56, 11, 4, '#4d6b57', 1);
      }

      // Треск неисправной лампы (только когда звук уже разрешён браузером)
      function passCrackle() {
        try {
          if (!audioCtx || audioCtx.state !== 'running') return;
          const size = Math.floor(audioCtx.sampleRate * 0.07);
          const buffer = audioCtx.createBuffer(1, size, audioCtx.sampleRate), data = buffer.getChannelData(0);
          for (let i = 0; i < size; i++) data[i] = Math.random() < 0.12 ? (Math.random() * 2 - 1) * (1 - i / size) * 0.18 : 0;
          const src = audioCtx.createBufferSource(), filter = audioCtx.createBiquadFilter();
          src.buffer = buffer; filter.type = 'highpass'; filter.frequency.value = 1400;
          src.connect(filter); filter.connect(audioCtx.destination); src.start();
        } catch (e) {}
      }

      // Яркость лампочки: раз в 5–14 секунд короткая серия миганий
      function passBulbPower() {
        const f = passFlicker, now = Date.now();
        if (now > f.next) {
          if (f.next) f.until = now + 350 + Math.random() * 700;
          f.next = now + 5000 + Math.random() * 9000;
        }
        if (now >= f.until) f.on = 1;
        else if (now > f.step) {
          f.step = now + 50 + Math.random() * 110;
          const on = f.on > 0.5 ? 0.12 : 1;
          if (on === 1) passCrackle();
          f.on = on;
        }
        return f.on;
      }

      // Полумрак, свет ламп и подсказки. Вызывается после персонажей.
      function drawPassLight(groundY, viewW, viewTop, viewBottom) {
        const g = groundY, wx = PASS_WINDOW_X, power = passBulbPower();
        const fill = () => ctx.fillRect(cameraX - 50, viewTop - 50, viewW + 100, viewBottom - viewTop + 100);
        const light = ctx.createRadialGradient(PASS_BULB_X + 70, g - 130, 40, PASS_BULB_X + 70, g - 110, 500);
        light.addColorStop(0, 'rgba(8,12,18,' + (0.14 + (1 - power) * 0.36) + ')');
        light.addColorStop(0.5, 'rgba(8,12,18,' + (0.34 + (1 - power) * 0.26) + ')');
        light.addColorStop(1, 'rgba(8,12,18,0.66)');
        ctx.fillStyle = light; fill();

        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const glow = (x, y, r, color) => {
          const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
          grad.addColorStop(0, color); grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad; ctx.fillRect(x - r, y - r, r * 2, r * 2);
        };
        glow(PASS_BULB_X, g - 180, 150, 'rgba(255,190,100,' + 0.24 * power + ')');
        glow(PASS_BULB_X, g - 182, 24, 'rgba(255,225,160,' + 0.75 * power + ')');
        glow(PASS_LAMP_X, g - 172, 100, 'rgba(205,215,190,0.12)');
        glow(wx - 45, g - 80, 55, 'rgba(255,200,120,0.14)');
        ctx.restore();

        // Лампочка на проводе и плафон над стендом
        cpLine([PASS_BULB_X, g - PASS_CEIL, PASS_BULB_X, g - 193], '#2b2c28', 1.5);
        cpBox(PASS_BULB_X - 4, g - 194, 8, 8, '#4c4f48', 1);
        ctx.fillStyle = power > 0.5 ? '#ffe7ad' : '#8d8770';
        ctx.beginPath(); ctx.arc(PASS_BULB_X, g - 181, 6.5, 0, Math.PI * 2); ctx.fill();
        cpLine([PASS_LAMP_X, g - PASS_CEIL, PASS_LAMP_X, g - 192], '#2b2c28', 2);
        ctx.fillStyle = '#3f5648'; ctx.beginPath(); ctx.moveTo(PASS_LAMP_X - 8, g - 193); ctx.lineTo(PASS_LAMP_X + 8, g - 193); ctx.lineTo(PASS_LAMP_X + 20, g - 180); ctx.lineTo(PASS_LAMP_X - 20, g - 180); ctx.fill();
        cpBox(PASS_LAMP_X - 17, g - 180, 34, 3, '#d9d8b8', 1);

        const near = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        if (near && near.id === 'pass_clerk') drawNameTag(wx, g - 196, 'Женщина в окошке', true, '[E] Поговорить');
        if (near && near.id === 'exit_room') drawNameTag(ROOM_EXIT_X, g - 104, 'Проходная', true, '[E] Выйти');
      }
