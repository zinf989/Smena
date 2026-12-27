      // --- ГЛАВНОЕ МЕНЮ ---
      const MM_SPRITES = { civilian: 'pictures/menu_civilian.webp', work: 'pictures/menu_work.webp' }, MM_KEY = 'ivanna_outfit_v2'; // новый ключ: старое сохранённое значение не берём
      let mmOpen = true, mmStarted = false, mmOutfit = 'civilian';
      try { mmOutfit = localStorage.getItem(MM_KEY) === 'work' ? 'work' : 'civilian'; } catch (e) {}
      const mm = id => document.getElementById(id);
      function mmSave() { // полотенце не считается: остаётся прошлый наряд
        const o = gameState.playerOutfit;
        if (!mmStarted || o === 'towel' || o === mmOutfit || (o === 'civilian' && introStep === 0)) return; // гражданское на старте не затирает робу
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
      function mmPipes(shift) { // трубы с дымом; shift укорачивает их, чтобы верхушки были в кадре
        mm('mm-pipes').innerHTML = [[712, 120], [852, 70], [1212, 100]].map(([x, base], n) => {
          const top = base + shift;
          const anim = (name, from, to, i) => `<animate attributeName="${name}" from="${from}" to="${to}" dur="5s" begin="-${i + n * 0.3}s" repeatCount="indefinite"/>`;
          const smoke = [0, 1, 2, 3, 4].map(i => `<circle cx="${x}" cy="${top}" r="14" fill="#e5e7eb" opacity="0">${anim('cx', x, x + 80, i)}${anim('cy', top - 8, top - 110, i)}${anim('r', 14, 44, i)}${anim('opacity', 0.95, 0, i)}</circle>`).join('');
          const stripes = [16, 66, 116].map(d => `<rect x="${x - 16}" y="${top + d}" width="32" height="20" fill="#c62828"/>`).join('');
          return `${smoke}<path d="M${x - 22} 612L${x - 14} ${top}H${x + 14}L${x + 22} 612Z" fill="#8b929b"/>${stripes}`;
        }).join('');
      }
      function mmFit() { // на телефоне вертикально показываем героиню и проходную целиком
        const tall = innerWidth < innerHeight;
        mm('mm-bg').setAttribute('viewBox', tall ? '420 0 800 900' : '0 0 1280 720');
        mm('mm-bg').setAttribute('preserveAspectRatio', tall ? 'xMidYMin slice' : 'xMaxYMax slice');
        // сколько сцены срезано сверху на широком экране
        const cut = tall ? 0 : Math.max(0, 720 - 1280 * innerHeight / innerWidth);
        // героиня опускается, чтобы голова не срезалась; уменьшается только на экранах шире 2,16:1
        const size = Math.min(1, (720 - cut) / 591), y = tall ? 80 : Math.max(80, 720 - 610 * size);
        const hero = mm('mm-hero');
        hero.setAttribute('height', 610 * size); hero.setAttribute('width', 340 * size);
        hero.setAttribute('x', 600 - 170 * size);
        hero.setAttribute('y', cut > 0 ? Math.min(y, 110 + (1 - size) * 610) : 80);
        mmPipes(cut + 20);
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
      mm('mm-open')?.remove(); // кнопка «Главное меню» в игровом меню не нужна
      mmFit(); mmShow();

      document.getElementById('ext-drop').addEventListener('click', e => { e.currentTarget.blur(); dropExtinguisher(); });
      document.getElementById('ext-pin').addEventListener('click', e => { e.currentTarget.blur(); pullPin(); });
      const release = () => { sprayHeldDown = false; };
      let skipClick = false;
      ui.btnAction.addEventListener('pointerdown', e => {
        skipClick = false;
        if (gameState.scene === 'coke' && !activeDialogue) { e.preventDefault(); skipClick = true; cokeAction(); } // прыжок сразу, даже когда держишь стрелку
        else if (canSprayNow()) { e.preventDefault(); skipClick = true; sprayHeldDown = true; startSpray(); }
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
