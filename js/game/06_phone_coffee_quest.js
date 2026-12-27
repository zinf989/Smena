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
        if (dayStage) { ui.questText.textContent = dayStage === 3 ? 'Первый рабочий день завершён' : 'Отправиться в столовую на обед'; ui.questCounter.textContent = dayStage === 3 ? '1/1' : '0/1'; return; }
        if (!SAP_QUEST_ENABLED || introStep < 3 || jobStep < 6) { updateIntroQuestUI(); return; }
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
          coke: 'Коксовый цех',
          room_master: 'Цех — Кабинет мастера',
          room_econ: 'Цех — Экономист и кладовщик',
          room_food: 'Цех — Комната приёма пищи',
          room_ot: 'Заводоуправление — Кабинет 209, охрана труда',
          room_chief: 'Цех — Кабинет начальника цеха',
          yard: 'Территория завода',
          canteen: 'Заводская столовая',
          checkpoint_street: 'Перед проходной',
          checkpoint: 'Проходная',
          room_pass: 'Проходная — Отдел пропусков',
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

