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

