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

      // Охранник видит пропуск и открывает турникет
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
        if (gameState.onBus && bus.phase !== 'wait' && bus.phase !== 'arrive') gameState.onBus = false;
        if (gameState.passAdmitted || gameState.scene !== 'checkpoint' || activeDialogue || gameState.modalOpen || isTransitioning) return;
        const x = gameState.playerX;
        if (x < 600 || x >= CP_TURNSTILE_X) return;
        if (gameState.hasPass) admitWithPass();
        else if (!gameState.passRefused) refuseNoPass();
      }

      function talkPassClerk() {
        gameState.facing = gameState.playerX < PASS_WINDOW_X ? 1 : -1;
        const woman = text => passLine('Женщина в окошке', text);
        if (gameState.hasPass) {
          startDialogue([woman('Пропуск вы уже получили. На инструктаж — в заводоуправление.')]);
          return;
        }
        startDialogue([
          woman('Здравствуйте. Что вам нужно?'),
          passLine('Иванна', 'Я сегодня впервые пришла на работу. Меня направили оформить пропуск.'),
          woman('Понятно. Назовите фамилию и подождите немного.')
        ], () => {
          passIssuing = true; gameState.modalOpen = true;
          showToast('Оформляется пропуск…');
          setTimeout(() => {
            passIssuing = false; gameState.modalOpen = false;
            startDialogue([
              woman('Вот ваш пропуск. Не теряйте его. А теперь вам нужно пройти инструктаж по охране труда. Обратитесь в заводоуправление.'),
              passLine('Иванна', 'Спасибо!')
            ], () => { gameState.hasPass = true; updateQuestUI(); showToast('Получено: пропуск (в рюкзаке)'); });
          }, 3200);
        });
      }

      // --- ОТДЕЛ ПРОПУСКОВ ---
      function drawPassRoom(groundY) {
        const w = roomW(), wx = PASS_WINDOW_X;
        ctx.fillStyle = '#cbd5c0'; ctx.fillRect(-600, -600, w + 1200, groundY + 600);
        ctx.fillStyle = '#8a9a7b'; ctx.fillRect(-600, groundY - 70, w + 1200, 70);
        ctx.fillStyle = '#6b7280'; ctx.fillRect(-600, groundY, w + 1200, 500);
        drawPvcDoor(ROOM_EXIT_X, groundY, 'ВЫХОД');

        ctx.fillStyle = '#1d4ed8'; ctx.fillRect(wx - 80, groundY - 184, 160, 24);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('БЮРО ПРОПУСКОВ', wx, groundY - 167);

        // Окошко и женщина за ним
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(wx - 80, groundY - 150, 160, 150);
        ctx.save(); ctx.beginPath(); ctx.rect(wx - 70, groundY - 140, 140, 90); ctx.clip();
        ctx.fillStyle = '#334155'; ctx.fillRect(wx - 70, groundY - 140, 140, 90);
        drawCharacter(wx + 5, groundY - 22 + (passIssuing ? Math.sin(Date.now() / 90) * 1.5 : 0), { ...PASS_LOOK, facing: -1 });
        ctx.fillStyle = 'rgba(186,230,253,0.16)'; ctx.fillRect(wx - 70, groundY - 140, 140, 90);
        ctx.restore();
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3; ctx.strokeRect(wx - 70, groundY - 140, 140, 90);
        ctx.fillStyle = '#a16207'; ctx.fillRect(wx - 88, groundY - 52, 176, 8);

        const near = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        if (near && near.id === 'pass_clerk') drawNameTag(wx, groundY - 196, 'Женщина в окошке', true, '[E] Поговорить');
        if (near && near.id === 'exit_room') drawNameTag(ROOM_EXIT_X, groundY - 104, 'Проходная', true, '[E] Выйти');
      }
