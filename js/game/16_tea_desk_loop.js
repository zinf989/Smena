      // --- ЧАЙ МАСТЕРА И НАЧАЛЬНИКА ---
      const newCup = () => ({ fill: null, sips: 0, cool: 0 });
      const master = { x: 730, seatX: 730, state: 'sit', job: null, t: 0, facing: -1, cup: newCup() };
      const chief = { x: 670, seatX: 670, state: 'sit', job: null, t: 0, facing: -1, cup: newCup() };
      const bKettle = { state: 'idle', time: 0, hot: 0 };
      const fKettle = { state: 'idle', time: 0, hot: 0 }; // комната приёма пищи
      const tea = { chance: 0.25, ask: false, req: null, ignores: 0, held: null, out: false, outT: 75, walkX: 600, dir: 1 };
      function resetTea() { // шанс просьбы копится и между сменами, штрафы - только за смену
        for (const n of [master, chief]) Object.assign(n, { x: n.seatX, state: 'sit', job: null, serve: null, cup: newCup(), entering: false, doorT: 0 });
        Object.assign(bKettle, { state: 'idle', time: 0, hot: 0 });
        Object.assign(fKettle, { state: 'idle', time: 0, hot: 0 });
        Object.assign(tea, { ask: false, req: null, ignores: 0, held: null, out: false, outT: 75 });
      }
      // сообщения о чае и чайниках видны только тому, кто сейчас в этой комнате
      const roomToast = (scene, text) => { if (gameState.scene === scene && !watching) showToast(text); };
      const goKettle = (n, job) => { n.job = job; n.state = 'go'; };
      const fillCup = (c, kind) => { c.fill = kind; c.sips = MUG_SIPS; c.cool = SIP_COOLDOWN; };
      function updateWalker(n, dt) {
        const c = n.cup;
        if (n.doorT > 0) n.doorT -= dt; // дверь за ним ещё открыта
        if (n.state === 'enter') { // задержался в дверях
          if ((n.t -= dt) <= 0) n.state = 'back';
        } else if (n.state === 'go' || n.state === 'back') {
          const d = (n.state === 'go' ? KETTLE_X - 34 : n.seatX) - n.x, step = (n.entering ? CHIEF_WALK : 90) * dt;
          n.facing = d >= 0 ? 1 : -1;
          if (Math.abs(d) > step) { n.x += n.facing * step; return; }
          n.x += d;
          if (n.state === 'back') { n.state = 'sit'; n.facing = -1; n.entering = false; return; }
          if (n.job === 'pour') { n.state = 'pour'; n.t = 4; }
          else { Object.assign(bKettle, { state: 'heating', time: 0 }); if (gameState.scene === 'room_chief') kettleClick(); n.state = 'back'; }
        } else if (n.state === 'pour') {
          n.t -= dt;
          if (n.t <= 0) { fillCup(c, 'hot'); n.state = 'back'; }
        } else if (c.fill) {
          c.cool -= dt;
          if (c.cool <= 0) { c.cool = SIP_COOLDOWN; if (--c.sips <= 0) c.fill = null; }
        }
      }
      // Начальник вернулся с обхода: открывает дверь, осматривается и идёт к креслу
      const CHIEF_DOOR_SEC = 1.5, CHIEF_WALK = 75; // пауза в дверях и скорость — время отойти от сейфа
      function chiefComesIn() {
        Object.assign(chief, { x: ROOM_EXIT_X, state: 'enter', t: CHIEF_DOOR_SEC, doorT: CHIEF_DOOR_SEC + 0.8, facing: 1, entering: true, job: null });
        if (gameState.scene === 'room_chief') { loadSfx(); playShot('door'); }
      }
      // Мастер угощает Иванну чаем: start → switch → back → wait → fetch → carry → pour → deliver → home
      const MY_DESK_X = 225; // где он стоит у стола Иванны
      function updateMasterServe(dt) {
        const m = master, step = m.serve;
        if (!step) return;
        const walk = to => {
          const d = to - m.x, s = 90 * dt;
          m.state = 'serve'; m.facing = d >= 0 ? 1 : -1;
          if (Math.abs(d) > s) { m.x += m.facing * s; return false; }
          m.x = to; return true;
        };
        if (step === 'start') {
          if (m.state !== 'sit' && m.state !== 'serve') return; // сначала закончит со своей кружкой
          m.serve = kettle.state === 'idle' ? 'switch' : 'wait';
        } else if (step === 'switch') {
          if (!walk(KETTLE_X - 34)) return;
          if (kettle.state === 'idle') switchKettle();
          m.serve = 'back';
        } else if (step === 'back') {
          if (!walk(m.seatX)) return;
          m.state = 'sit'; m.facing = -1; m.serve = 'wait';
          if (gameState.scene === 'room_master' && !activeDialogue && !gameState.modalOpen) startDialogue([{ speaker: 'Мастер участка', text: 'Сейчас подождём чутка, пока закипит.' }]);
        } else if (step === 'wait') {
          if (kettle.state === 'done') m.serve = 'fetch';
          else if (kettle.state === 'idle') m.serve = 'switch';
        } else if (step === 'fetch') {
          if (!walk(MY_DESK_X)) return;
          if (mug.where !== 'desk') { roomToast('room_master', 'Мастер: «Кружка у тебя — тогда наливай сама»'); m.serve = 'home'; return; }
          mug.where = 'master'; m.serve = 'carry';
        } else if (step === 'carry') {
          if (walk(KETTLE_X - 34)) { m.serve = 'pour'; m.t = 4; }
        } else if (step === 'pour') {
          if ((m.t -= dt) > 0) return;
          pourMug('hot'); roomToast('room_master', 'Мастер налил тебе чаю'); m.serve = 'deliver';
        } else if (step === 'deliver') {
          if (!walk(MY_DESK_X)) return;
          mug.where = 'desk'; m.serve = 'home';
          roomToast('room_master', 'Чай на твоём столе');
        } else if (walk(m.seatX)) { m.state = 'sit'; m.facing = -1; m.serve = null; }
      }
      function updateTea(dt) {
        updateMasterServe(dt);
        updateWalker(master, dt); updateWalker(chief, dt);
        if (fKettle.state === 'heating') {
          fKettle.time += dt;
          if (fKettle.time >= KETTLE_SEC) { fKettle.state = 'done'; fKettle.hot = HOT_KEEP_SEC; if (gameState.scene === 'room_food') kettleClick(); roomToast('room_food', 'Чайник в комнате приёма пищи вскипел'); }
        } else if (fKettle.state === 'done' && (fKettle.hot -= dt) <= 0) fKettle.state = 'idle';
        const here = gameState.scene === 'room_chief', k = bKettle;
        if (k.state === 'heating') {
          k.time += dt;
          if (k.time >= KETTLE_SEC) { k.state = 'done'; k.hot = HOT_KEEP_SEC; if (here) kettleClick(); roomToast('room_chief', 'Чайник начальника вскипел'); }
        } else if (k.state === 'done' && (k.hot -= dt) <= 0) k.state = 'idle';
        // он сам поставил чайник - когда вскипит, идёт наливать
        if (chief.job === 'switch' && chief.state === 'sit' && k.state === 'done') goKettle(chief, 'pour');
        if (tea.held && !here) tea.held = null; // кружка остаётся в кабинете
        const free = !activeDialogue && !gameState.modalOpen && !isTransitioning;
        if (tea.ask && free) {
          tea.ask = false;
          if (here) startDialogue([bossSay('Иванна, будь добра, сделай мне чаю. Кружка на столе, чайник в углу.', 'neutral')], () => { tea.req = { t: 10 }; });
        }
        if (tea.req && free && !tea.held && k.state === 'idle' && (tea.req.t -= dt) <= 0) {
          tea.req = null; goKettle(chief, 'switch');
          roomToast('room_chief', 'Евгений Викторович сам пошёл ставить чайник');
        }
        const talkingInWorkshop = gameState.scene === 'workshop' && activeDialogue?.some(line => line.speaker === 'Евгений Викторович');
        if (tea.out && (talkingInWorkshop || (gameState.scene === 'workshop' && (inventoryDialog.open || phoneDialog.open)))) return;
        tea.outT -= dt;
        if (powerFix && powerFix.who === 'boss') return; // идёт к рубильнику
        if (tea.out) {
          tea.walkX += tea.dir * 55 * dt;
          if (tea.walkX > 1200) tea.dir = -1; else if (tea.walkX < 300) tea.dir = 1;
          if (tea.outT <= 0) { tea.out = false; tea.outT = 60 + Math.random() * 60; chiefComesIn(); }
        } else if (tea.outT <= 0 && !here && !tea.req && !tea.ask && chief.state === 'sit' && chief.job !== 'switch') {
          tea.out = true; tea.outT = 25 + Math.random() * 15;
        }
      }
      function enterChief() {
        if (shiftNo === 1) return; // в первый день начальник чай не просит
        if (tea.out || tea.req || chief.cup.fill || chief.state !== 'sit' || chief.job === 'switch') return;
        if (Math.random() < tea.chance) { tea.chance = 0.25; tea.ask = true; chief.job = null; }
        else tea.chance += 0.2;
      }
      function bossCup() {
        const c = chief.cup;
        if (tea.held) {
          const kind = tea.held.fill; c.fill = kind; c.sips = tea.held.sips; c.cool = SIP_COOLDOWN; tea.held = null;
          if (!kind || !tea.req) return;
          tea.req = null;
          if (kind === 'hot') startDialogue([bossSay('О, горяченький! Спасибо, Иванна, выручила.', 'neutral')]);
          else startDialogue([bossSay('Это что, холодная вода с пакетиком? Иванна, чайник для чего стоит?')], () => changeDisp('boss', -1));
          return;
        }
        if (chief.state !== 'sit' || chief.job === 'switch') { showToast(chief.entering ? 'Он только вошёл, подождите' : 'Он уже сам делает себе чай'); return; }
        if (c.fill) { showToast('Начальник ещё пьёт из кружки'); return; }
        if (mug.where === 'hand' || heldExt || gameState.heldDrinks.length >= 2) { showToast('Руки заняты'); return; }
        tea.held = newCup();
      }
      function useBossKettle() {
        const k = bKettle, h = tea.held;
        if (chief.state === 'go' || chief.state === 'pour') { showToast('Подождите: чай наливает начальник'); return; }
        if (mug.where === 'hand') { useWithMug(k, () => { Object.assign(k, { state: 'heating', time: 0 }); kettleClick(); }); return; }
        const boil = () => { Object.assign(k, { state: 'heating', time: 0 }); kettleClick(); };
        if (h && k.state === 'done') { fillCup(h, 'hot'); kickTone('sine', 300, 900, 0.9, 0.12, 0, 60); showToast('Залили кипяток. Поставьте кружку на стол'); return; }
        if (h && !h.fill) {
          const pick = action => () => { ui.dialogueBox.classList.add('hidden'); activeDialogue = null; action(); };
          const choices = [{ label: '🚰 Налить холодную воду', pick: pick(() => fillCup(h, 'cold')) }];
          if (k.state === 'idle') choices.push({ label: '🔌 Включить чайник', pick: pick(boil) });
          choices.push({ label: 'Ничего', pick: pick(() => {}) });
          startDialogue([{ speaker: 'Иванна', text: k.state === 'heating' ? 'Чайник ещё греется.' : 'Что делаем?', choices }]);
          return;
        }
        if (k.state === 'idle') boil();
        else showToast(k.state === 'heating' ? 'Чайник греется: ещё ' + Math.ceil(KETTLE_SEC - k.time) + ' сек.' : 'Вода горячая. Возьмите кружку на столе');
      }
      // человек с кружкой: за столом или идёт к чайнику
      function drawTeaMan(n, groundY, look, deskX) {
        const c = n.cup, sip = n.state === 'sit' && c.fill && c.cool > SIP_COOLDOWN - 1.2;
        if (n.state === 'sit') {
          if (n === chief) { drawBossChair(n.x, groundY); ctx.fillStyle = '#3f444c'; ctx.fillRect(n.x - 24, groundY - 33, 24, 9); ctx.fillRect(n.x - 28, groundY - 30, 8, 27);
            ctx.save(); ctx.beginPath(); ctx.rect(n.x - 45, groundY - 130, 90, 101); ctx.clip(); drawCharacter(n.x, groundY + 2, { ...look, facing: -1 }); ctx.restore();
          } else drawSitter(n.x, groundY, -1, look);
          drawDesk(deskX, groundY, true);
          if (sip) drawSmallMug(n.x - 13, groundY - 62, c.fill, 1);
          else if (n !== chief || !tea.held) drawSmallMug(deskX - 34, groundY - 48, c.fill, c.fill === 'hot' ? 1 : 0);
        } else if (n.state === 'away') { // ушёл к рубильнику
          drawChair(734, groundY, -1); drawDesk(deskX, groundY, true);
        } else {
          if (n === master) drawChair(734, groundY, -1); else drawBossChair(670, groundY);
          drawDesk(deskX, groundY, true);
          drawCharacter(n.x, groundY, { ...look, facing: n.facing, walkPhase: n.state === 'pour' || n.state === 'enter' || n.serve === 'pour' ? 0 : Date.now() / 110 });
          if (n.entering) drawSmallMug(deskX - 34, groundY - 48, c.fill, 0); // кружка ждёт на столе
          else if (n.state !== 'serve') drawSmallMug(n.x + n.facing * 18, groundY - 40, c.fill, c.fill === 'hot' ? 1 : 0);
          else if (mug.where === 'master') drawSmallMug(n.x + n.facing * 18, groundY - 40, mug.fill, mug.steam);
          if (n.serve === 'pour') drawProgressBar(n.x, groundY - 120, 1 - n.t / 4, 'Наливает… ' + Math.ceil(n.t) + ' с');
          if (n.state === 'pour') drawProgressBar(n.x, groundY - 120, 1 - n.t / 4, 'Наливает… ' + Math.ceil(n.t) + ' с');
        }
      }
      function drawBossChair(x, groundY) {
        const r = (c, a, b, w, h, rad) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x + a, groundY + b, w, h, rad); ctx.fill(); };
        r('#1c1210', 6, -108, 22, 84, 10); r('#3b1f16', 9, -104, 15, 76, 8);   // высокая кожаная спинка
        r('#5a2f20', 10, -101, 12, 17, 6);                                     // подголовник
        for (let i = 0; i < 4; i++) r('#d4a84f', 16, -78 + i * 12, 3, 3, 2);   // латунные пуговицы
        ctx.setLineDash([2, 2]); ctx.strokeStyle = '#d4a84f'; ctx.lineWidth = 0.7; // прострочка
        ctx.strokeRect(x + 11.5, groundY - 102, 10, 68); ctx.setLineDash([]);
        r('rgba(255,210,170,0.25)', 8, -102, 2, 70, 1);                         // фаска
        r('#2a160f', -18, -27, 44, 10, 5);                                     // сиденье
        r('rgba(255,210,170,0.22)', -15, -26, 38, 2, 1);
        r('#cbd5e1', -2, -17, 6, 11, 1); r('#94a3b8', -22, -7, 46, 4, 2);      // хромированная ножка
        for (const d of [-20, -7, 8, 21]) r('#0f172a', d - 3, -5, 7, 6, 3);
        r('#cbd5e1', 2, -44, 3, 18, 1); r('#1c1210', -12, -48, 28, 6, 3);      // подлокотник
      }
      // --- СЕЙФ НАЧАЛЬНИКА (квест на ключ будет позже) ---
      const SAFE_X = 752;
      function drawBossSafe(groundY, near) {
        const x = SAFE_X, y = groundY - 110;
        const r = (c, a, b, w, h, rad = 2) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x + a, y + b, w, h, rad); ctx.fill(); };
        r('rgba(0,0,0,0.25)', -27, 106, 54, 6, 3);
        r('#374151', -24, 0, 48, 108, 3); r('#4b5563', -21, 3, 42, 100); r('#1f2937', -21, 103, 7, 7); r('#1f2937', 14, 103, 7, 7);
        const steel = ctx.createLinearGradient(x - 17, 0, x + 17, 0);
        steel.addColorStop(0, '#9ca3af'); steel.addColorStop(0.45, '#6b7280'); steel.addColorStop(1, '#4b5563');
        r(steel, -17, 8, 34, 90); r('#d1d5db', -17, 8, 34, 1.5); r('#374151', -17, 96, 34, 2);
        [[-14, 11], [12, 11], [-14, 92], [12, 92]].forEach(([a, b]) => r('#e5e7eb', a, b, 2.5, 2.5, 1.25));
        r('#d4a84f', -12, 14, 22, 8, 1); ctx.fillStyle = '#1c1210'; ctx.font = 'bold 5.5px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('СЕЙФ', x - 1, y + 20);
        r('#111827', 17, 20, 4, 12); r('#111827', 17, 74, 4, 12); // петли
        ctx.fillStyle = '#d1d5db'; ctx.beginPath(); ctx.arc(x - 1, y + 36, 9, 0, Math.PI * 2); ctx.fill(); // кодовый диск
        ctx.fillStyle = '#374151'; ctx.beginPath(); ctx.arc(x - 1, y + 36, 4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 3; // штурвал
        ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.moveTo(x - 1 - Math.cos(a) * 10, y + 64 - Math.sin(a) * 10); ctx.lineTo(x - 1 + Math.cos(a) * 10, y + 64 + Math.sin(a) * 10); } ctx.stroke();
        r('#d4a84f', -12, 82, 6, 8, 3); // замочная скважина
        r('#111827', -10, 84, 2, 4, 1);
        if (near) { ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3; ctx.strokeRect(x - 24, y, 48, 108); }
      }
      function useBossSafe() {
        gameState.facing = gameState.playerX <= SAFE_X ? 1 : -1;
        if (!tea.out) startDialogue([bossSay('Ты что там забыла?? А ну не лезь туда!')]); // начальник всё видит
        else showToast('Заперто. Нужен ключ.');
      }
      function drawBossRoom(groundY, nearbyId) {
        const look = { isBoss: true };
        drawBossSafe(groundY, nearbyId === 'boss_safe');
        if (tea.out) { drawBossChair(670, groundY); drawDesk(630, groundY, true); if (!tea.held) drawSmallMug(596, groundY - 48, chief.cup.fill, 0); }
        else {
          react(fixedTarget('boss', chief.x).key, chief.x, () => drawTeaMan(chief, groundY, look, 630));
        }
        drawKettle(groundY, false, bKettle);
        drawWaterBottle(905, groundY);
        ofBossGlints(groundY);
      }

      // --- ЧАЙНИК И КРУЖКА ---
      const KETTLE_X = 828, KETTLE_SEC = 60, BOIL_SOUND_SEC = 10, HOT_KEEP_SEC = 180;
      const kettle = { state: 'idle', time: 0, hot: 0 }; // idle | heating | done
      const MUG_SIPS = 5, SIP_COOLDOWN = 6, SIP_SEC = 1.6;
      const mug = { where: 'desk', fill: null, sips: 0, cool: 0, sip: 0, steam: 0, skin: 'BIG BOSS' };
      let boil = null;

      function stopBoil() {
        if (!boil) return;
        try { boil.src.stop(); } catch (e) {}
        boil = null;
      }
      function startBoil() {
        ensureAudio();
        if (!audioCtx || boil) return;
        const n = audioCtx.sampleRate * 2, buffer = audioCtx.createBuffer(1, n, audioCtx.sampleRate), data = buffer.getChannelData(0);
        let last = 0, pop = 0;
        for (let i = 0; i < n; i++) {
          last = last * 0.94 + (Math.random() * 2 - 1) * 0.12;        // гул воды
          if (Math.random() < 0.0016) pop = 0.5 + Math.random() * 0.5; // пузыри
          pop *= 0.992;
          data[i] = last * 0.9 + pop * Math.sin(i * (0.05 + 0.03 * Math.sin(i / 900))) * 0.45;
        }
        const src = audioCtx.createBufferSource(), gain = audioCtx.createGain();
        src.buffer = buffer; src.loop = true; gain.gain.value = 0;
        src.connect(gain); gain.connect(audioCtx.destination); src.start();
        boil = { src, gain };
      }
      function kettleClick() {
        kickTone('square', 2400, 900, 0.03, 0.25);
        kickTone('triangle', 500, 180, 0.07, 0.35, 0.035);
      }
      function updateKettle(dt) {
        mug.steam = Math.max(0, mug.steam - dt);
        mug.cool = Math.max(0, mug.cool - dt);
        if (mug.sip > 0) mug.sip = Math.max(0, mug.sip - dt);
        if (kettle.state === 'heating') {
          kettle.time += dt;
          const left = KETTLE_SEC - kettle.time, here = gameState.scene === 'room_master' && !watching;
          if (left <= BOIL_SOUND_SEC) startBoil();
          if (boil) boil.gain.gain.value = here ? 0.1 + 0.6 * Math.min(1, 1 - left / BOIL_SOUND_SEC) : 0;
          if (left <= 0) {
            kettle.state = 'done'; kettle.hot = HOT_KEEP_SEC; stopBoil();
            if (here) kettleClick();
            roomToast('room_master', 'Щёлк! Чайник вскипел');
            if (!master.serve && !master.cup.fill && master.state === 'sit') goKettle(master, 'pour');
          }
        } else if (kettle.state === 'done') {
          kettle.hot -= dt;
          if (kettle.hot <= 0) kettle.state = 'idle';
        }
      }
      function switchKettle() {
        kettle.state = 'heating'; kettle.time = 0; kettleClick();
      }
      function pourMug(kind) {
        mug.fill = kind; mug.sips = MUG_SIPS; mug.steam = kind === 'hot' ? HOT_KEEP_SEC : 0;
        kickTone('sine', 300, 900, 0.9, 0.12, 0, 60);
        showToast(kind === 'hot' ? 'Налила кипяток, чай заваривается' : 'Налила холодную воду');
      }
      function useKettle() {
        if (master.state === 'go' || master.state === 'pour' || master.serve === 'pour') { showToast('Подождите: чай наливает мастер'); return; }
        useWithMug(kettle, switchKettle);
      }
      function useWithMug(kettle, switchOn) {
        const hot = kettle.state === 'done', holding = mug.where === 'hand';
        if (!holding) {
          if (kettle.state === 'idle') switchOn();
          else showToast(hot ? 'Вода горячая. Подойдите со своей кружкой' : 'Чайник греется: ещё ' + Math.ceil(KETTLE_SEC - kettle.time) + ' сек.');
          return;
        }
        if (hot && (mug.fill !== 'hot' || mug.sips < MUG_SIPS)) { pourMug('hot'); return; }
        if (hot) { showToast('Кружка уже полная'); return; }
        const pick = action => () => { ui.dialogueBox.classList.add('hidden'); action(); };
        const choices = [];
        if (!mug.fill) choices.push({ label: '🚰 Налить холодную воду', pick: pick(() => pourMug('cold')) });
        else choices.push({ label: '🫗 Вылить из кружки', pick: pick(() => { mug.fill = null; mug.sips = 0; mug.steam = 0; }) });
        if (kettle.state === 'idle') choices.push({ label: '🔌 Включить чайник', pick: pick(switchOn) });
        choices.push({ label: 'Ничего', pick: pick(() => {}) });
        startDialogue([{ speaker: 'Иванна', text: kettle.state === 'heating' ? 'Чайник ещё греется.' : 'Что делаем?', choices }]);
      }

      function drawWaterBottle(x, y) {
        const box = (dx, dy, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x + dx, y - dy, w, h, r); ctx.fill(); };
        box(-22, 62, 44, 62, [12, 12, 5, 5], 'rgba(96,165,250,0.7)'); // бутыль
        box(-7, 71, 14, 11, 2, 'rgba(96,165,250,0.85)');              // горлышко
        [50, 17].forEach(h => box(-23, h, 46, 5, 2, '#3b82f6'));      // рёбра
        box(-16, 58, 4, 52, 2, 'rgba(255,255,255,0.35)');             // блик
        box(-1, 72, 3, 66, 1, '#e2e8f0');                             // трубка
        box(-11, 77, 22, 7, 2, '#3b82f6');                            // помпа
        box(-10, 96, 20, 19, 3, '#d1d5db');
        box(-9, 108, 18, 13, [6, 6, 1, 1], '#3b82f6');
        box(-25, 86, 16, 4, 1, '#2563eb');                            // краник
        box(-25, 85, 4, 9, 1, '#2563eb');
        box(-18, 40, 36, 17, 2, '#f8fafc');
        ctx.fillStyle = '#1d4ed8'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('ВОДА', x, y - 28);
      }
      function drawKettle(groundY, near, kettle2, noStand) {
        const k0 = kettle2 || kettle;
        { const kettle = k0;
        const x = KETTLE_X, t = Date.now() / 1000, p = kettle.state === 'heating' ? kettle.time / KETTLE_SEC : 0;
        if (!noStand) {
        // стойка
        ctx.fillStyle = '#6e3b23'; ctx.fillRect(x - 28, groundY - 52, 56, 8);
        ctx.fillStyle = '#4a2a18'; ctx.fillRect(x - 24, groundY - 44, 6, 44); ctx.fillRect(x + 18, groundY - 44, 6, 44); ctx.fillRect(x - 24, groundY - 20, 48, 4);
        }
        // чайник, носик влево
        ctx.fillStyle = '#1f2937'; ctx.fillRect(x - 14, groundY - 56, 28, 4);
        ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.roundRect(x - 12, groundY - 82, 24, 26, [8, 8, 3, 3]); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - 11, groundY - 76); ctx.lineTo(x - 21, groundY - 82); ctx.lineTo(x - 11, groundY - 68); ctx.fill();
        ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + 12, groundY - 70, 9, -1.4, 1.4); ctx.stroke();
        ctx.fillStyle = '#1f2937'; ctx.fillRect(x - 5, groundY - 86, 10, 4);
        ctx.fillStyle = kettle.state === 'heating' ? '#22c55e' : '#475569';
        ctx.beginPath(); ctx.arc(x, groundY - 62, 3, 0, Math.PI * 2); ctx.fill();
        if (kettle.state === 'heating') { ctx.fillStyle = 'rgba(34,197,94,0.3)'; ctx.beginPath(); ctx.arc(x, groundY - 62, 7, 0, Math.PI * 2); ctx.fill(); }
        // пар: чем ближе к кипению, тем гуще
        const power = kettle.state === 'heating' ? Math.max(0, p - 0.25) / 0.75 : kettle.state === 'done' ? Math.max(0, 1 - (HOT_KEEP_SEC - kettle.hot) / 25) : 0;
        for (let i = 0; i < Math.round(power * 16); i++) {
          const k = (t * (0.5 + power) + i * 0.137) % 1;
          ctx.fillStyle = 'rgba(248,250,252,' + (1 - k) * (0.25 + 0.55 * power) + ')';
          ctx.beginPath(); ctx.arc(x - 22 - k * 14 + Math.sin(i * 3 + t * 3) * 4 * k, groundY - 83 - k * (25 + 40 * power), 2 + k * (3 + 6 * power), 0, Math.PI * 2); ctx.fill();
        }
        if (kettle.state === 'heating') drawProgressBar(x, groundY - 100, p, 'Греется… ' + Math.ceil(KETTLE_SEC - kettle.time) + ' с');
        if (near) drawNameTag(x - 20, groundY - 128, 'Электрочайник', true, mug.where === 'hand' ? '[E] Налить' : kettle.state === 'idle' ? '[E] Включить' : '[E] Осмотреть');
      }

      }
      function drawSmallMug(x, y, fill, steam) {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(x - 6, y - 13, 12, 13);
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 7, y - 7, 3.5, -1.4, 1.4); ctx.stroke();
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 0.8; ctx.strokeRect(x - 6, y - 13, 12, 13);
        ctx.fillStyle = '#b91c1c'; ctx.font = 'bold 5px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('BOSS', x, y - 5);
        if (fill) { ctx.fillStyle = fill === 'hot' ? '#8a4a12' : '#60a5fa'; ctx.fillRect(x - 5, y - 13, 10, 2.5); }
        if (steam > 0) for (let i = 0; i < 4; i++) {
          const k = (Date.now() / 1400 + i / 4) % 1;
          ctx.fillStyle = 'rgba(248,250,252,' + (1 - k) * 0.7 + ')';
          ctx.beginPath(); ctx.arc(x + Math.sin(k * 7 + i) * 3, y - 16 - k * 18, 1.5 + k * 2.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Стул и человек, сидящий за столом (лицом в сторону facing)
      function drawChair(x, groundY, facing) {
        if (ofScene()) { ofChair(x, groundY, facing); return; }
        ctx.fillStyle = '#334155';
        ctx.fillRect(x - facing * 17 - 3, groundY - 62, 6, 40);       // спинка
        ctx.fillRect(x - 17, groundY - 26, 34, 6);                    // сиденье
        ctx.fillRect(x - 3, groundY - 20, 6, 14);                     // ножка
        ctx.fillRect(x - 15, groundY - 7, 30, 4);
        ctx.fillStyle = '#0f172a';
        for (const d of [-13, 13]) { ctx.beginPath(); ctx.arc(x + d, groundY - 2, 3, 0, Math.PI * 2); ctx.fill(); }
      }
      function drawSitter(x, groundY, facing, look) {
        drawChair(x, groundY, facing);
        const pants = look.pantsColor || '#3f444c';
        ctx.fillStyle = pants;
        ctx.fillRect(facing < 0 ? x - 24 : x, groundY - 33, 24, 9); // бедро
        ctx.fillRect(x + facing * 24 - 4, groundY - 30, 8, 27);      // голень
        ctx.fillStyle = '#111827'; ctx.fillRect(x + facing * 24 - 5 + (facing < 0 ? -3 : 0), groundY - 5, 13, 5);
        ctx.save(); ctx.beginPath(); ctx.rect(x - 45, groundY - 130, 90, 101); ctx.clip();
        drawCharacter(x, groundY + 2, { ...look, facing });
        ctx.restore();
      }

      // --- ВИД ЗА СТОЛОМ (3D, от первого лица) ---
      let seat = null, seat3d = null;

      function canvasTexture(w, h, paint) {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        paint(c.getContext('2d'), w, h);
        const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
        return tex;
      }
      function mugTexture(skin) { // сюда потом можно добавить картинки-скины
        return canvasTexture(512, 180, (g, w, h) => {
          g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h);
          g.fillStyle = '#111827'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = '900 46px Inter, Arial, sans-serif'; g.fillText(skin, w / 2, h / 2, 170);
          g.fillStyle = '#b91c1c'; g.fillRect(w / 2 - 90, h / 2 + 32, 180, 7);
        });
      }

      function buildSeat3d() {
        const T = THREE, renderer = new T.WebGLRenderer({ antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        const root = document.createElement('div');
        root.id = 'seat-view';
        root.style.cssText = 'position:fixed;inset:0;z-index:25;background:#1e293b;touch-action:none;display:none';
        renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
        renderer.domElement.id = 'seat3d-dark';
        const bar = document.createElement('div');
        bar.style.cssText = 'position:absolute;left:0;right:0;top:max(8px,env(safe-area-inset-top));display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:0 8px';
        const button = (label, action) => {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
          b.style.cssText = 'padding:10px 16px;border-radius:12px;border:2px solid #f59e0b;background:rgba(15,23,42,.92);color:#fde68a;font:700 14px Inter,sans-serif';
          b.addEventListener('click', () => { b.blur(); if (!activeDialogue) action(); });
          bar.appendChild(b); return b;
        };
        button('🚶 Встать', standUp);
        let drawerOpen = false;
        root.append(renderer.domElement, bar);
        document.body.appendChild(root);

        const scene = new T.Scene(); scene.background = new T.Color(0x2b3440);
        const camera = new T.PerspectiveCamera(52, 1, 0.05, 20);
        camera.position.set(0, 1.27, 0.62); camera.rotation.order = 'YXZ';
        scene.add(new T.HemisphereLight(0xfff4e0, 0x4a3f38, 2.1));
        const sun = new T.DirectionalLight(0xffe2b8, 1.4); sun.position.set(-1.5, 3, 1.5); scene.add(sun);
        const mat = (color, extra) => new T.MeshStandardMaterial({ color, roughness: 0.75, ...extra });
        const add = (geo, material, x, y, z, parent = scene) => {
          const m = new T.Mesh(geo, material.isMaterial || Array.isArray(material) ? material : mat(material));
          m.position.set(x, y, z); parent.add(m); return m;
        };
        const box = (w, h, d, m, x, y, z, p) => add(new T.BoxGeometry(w, h, d), m, x, y, z, p);
        const picture = (w, h, tex, x, y, z, p) => add(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }), x, y, z, p);

        // комната
        box(5, 3, 0.1, 0xd9d3c5, 0, 1.5, -1.2); box(5, 0.75, 0.02, 0x8f9bab, 0, 0.375, -1.14);
        box(0.1, 3, 3, 0xcfc8b9, -1.9, 1.5, 0); box(0.1, 3, 3, 0xcfc8b9, 1.9, 1.5, 0);
        box(5, 0.1, 4, 0x6b4a2c, 0, -0.05, 0);
        picture(0.62, 0.42, canvasTexture(620, 420, (g, w, h) => {
          g.fillStyle = '#1d4e89'; g.fillRect(0, 0, w, h); g.strokeStyle = '#dbeafe'; g.lineWidth = 4;
          g.strokeRect(20, 20, w - 40, h - 40); g.strokeRect(90, 160, 440, 120);
          for (const x of [150, 250, 370, 470]) { g.beginPath(); g.arc(x, 300, 34, 0, Math.PI * 2); g.stroke(); }
          g.fillStyle = '#fff'; g.font = 'bold 34px Arial'; g.fillText('ПОЛУВАГОН 12-132', 40, 80);
        }), -0.95, 1.45, -1.12);
        winTexture = canvasTexture(550, 500, paintSeatWindow);
        picture(0.55, 0.5, winTexture, 1.05, 1.45, -1.12);

        // стол: ДСП, декор «каштан»
        const wood = canvasTexture(1024, 512, (g, w, h) => {
          g.fillStyle = '#6a321c'; g.fillRect(0, 0, w, h);
          let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
          for (let i = 0; i < 260; i++) {
            const y = rnd() * h, amp = 3 + rnd() * 12, phase = rnd() * 7;
            g.strokeStyle = rnd() < 0.55 ? 'rgba(48,18,8,' + (0.15 + rnd() * 0.35) + ')' : 'rgba(176,101,52,' + (0.12 + rnd() * 0.3) + ')';
            g.lineWidth = 0.6 + rnd() * 3.5; g.beginPath();
            for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / 170 + phase) * amp);
            g.stroke();
          }
          for (let i = 0; i < 5; i++) {
            const x = rnd() * w, y = rnd() * h;
            for (let r = 4; r < 24; r += 5) { g.strokeStyle = 'rgba(45,16,6,0.45)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r * 2.6, r * 0.6, 0, 0, Math.PI * 2); g.stroke(); }
          }
        });
        const top = mat(0xffffff, { map: wood, roughness: 0.5 }), edge = mat(0x4f2414);
        box(1.7, 0.04, 0.82, [edge, edge, top, edge, edge, edge], 0, 0.73, -0.24);
        for (const x of [-0.82, 0.82]) box(0.035, 0.72, 0.76, edge, x, 0.36, -0.26);

        // тумба справа под столешницей: два выдвижных отделения
        const clickable = [];
        const inside = mat(0x2a150b), steel = mat(0xcbd5e1, { metalness: 0.6, roughness: 0.3 });
        box(0.42, 0.36, 0.02, edge, 0.575, 0.53, -0.3); box(0.42, 0.02, 0.45, edge, 0.575, 0.35, -0.08);
        for (const x of [0.37, 0.78]) box(0.02, 0.36, 0.45, edge, x, 0.53, -0.08);
        const drawers = [0.625, 0.445].map(y => {
          const g = new T.Group(); g.position.set(0.575, y, 0.165); scene.add(g);
          const front = box(0.39, 0.165, 0.02, top, 0, 0, 0, g);
          box(0.13, 0.018, 0.022, steel, 0, 0.035, 0.022, g);
          box(0.36, 0.012, 0.3, inside, 0, -0.07, -0.16, g); box(0.36, 0.11, 0.012, edge, 0, -0.02, -0.31, g);
          for (const x of [-0.175, 0.175]) box(0.012, 0.11, 0.3, edge, x, -0.02, -0.16, g);
          clickable.push(front);
          return { g, front };
        });
        // кнопка «Положить» лежит на дне верхнего ящика и выезжает вместе с ним
        const putPlate = picture(0.28, 0.13, canvasTexture(560, 260, (g, w, h) => {
          g.fillStyle = '#f59e0b'; g.fillRect(0, 0, w, h);
          g.fillStyle = '#111827'; g.fillRect(14, 14, w - 28, h - 28);
          g.fillStyle = '#fde68a'; g.font = 'bold 88px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('📥 Положить', w / 2, h / 2, w - 60);
        }), 0, -0.012, -0.13, drawers[0].g);
        putPlate.rotation.x = -Math.PI / 2;
        clickable.push(putPlate);

        // монитор
        const screenTex = canvasTexture(1024, 576, (g, w, h) => {
          const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#0b3d91'); bg.addColorStop(0.55, '#1e88e5'); bg.addColorStop(1, '#4fc3f7');
          g.fillStyle = bg; g.fillRect(0, 0, w, h);
          g.textAlign = 'center';
          [['💻', 'SAP'], ['📊', 'PowerPoint'], ['📁', 'Яой'], ['🌐', 'Chrome']].forEach(([icon, label], i) => {
            g.font = '64px sans-serif'; g.fillText(icon, 80, 90 + i * 118);
            g.font = 'bold 22px Arial'; g.fillStyle = '#fff'; g.fillText(label, 80, 122 + i * 118);
          });
          g.fillStyle = '#0f172a'; g.fillRect(0, h - 48, w, 48);
          g.fillStyle = '#e2e8f0'; g.font = 'bold 22px Arial'; g.fillText('⊞ Пуск', 70, h - 16); g.fillText('Iva (ЖД Цех)', w / 2, h - 16);
        });
        const monitorZ = -0.46;
        clickable.push(box(0.7, 0.43, 0.035, 0x141518, 0, 1.08, monitorZ));
        clickable.push(picture(0.665, 0.374, screenTex, 0, 1.093, monitorZ + 0.019));
        picture(0.09, 0.022, canvasTexture(180, 44, (g, w, h) => {
          g.fillStyle = '#141518'; g.fillRect(0, 0, w, h); g.fillStyle = '#cbd5e1'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText('DELL', w / 2, 33);
        }), 0, 0.884, monitorZ + 0.019);
        box(0.06, 0.13, 0.03, 0x141518, 0, 0.82, monitorZ - 0.02);
        box(0.26, 0.015, 0.17, 0x141518, 0, 0.757, monitorZ);

        // клавиатура и мышь
        box(0.46, 0.022, 0.17, 0x1b1e24, -0.05, 0.761, -0.08);
        const key = new T.BoxGeometry(0.026, 0.012, 0.024), keyMat = mat(0x333945);
        for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) {
          if (r === 4 && c > 3 && c < 9) continue;
          add(key, keyMat, -0.253 + c * 0.031, 0.777, -0.14 + r * 0.03);
        }
        box(0.15, 0.012, 0.024, keyMat, -0.052, 0.777, -0.02);
        box(0.22, 0.004, 0.2, 0x111318, 0.33, 0.752, -0.07);
        add(new T.SphereGeometry(1, 24, 16), mat(0x262a33, { roughness: 0.4 }), 0.32, 0.765, -0.07).scale.set(0.034, 0.022, 0.054);
        box(0.008, 0.006, 0.022, 0x60a5fa, 0.32, 0.787, -0.09);

        // руки Иванны
        const skin = mat(0xf0c2a0), sleeve = mat(0x5b626e), red = mat(0xdc2626);
        const limb = (from, to, r, m, parent) => {
          const a = new T.Vector3(...from), b = new T.Vector3(...to), dir = b.clone().sub(a);
          const mesh = add(new T.CapsuleGeometry(r, dir.length(), 4, 12), m, 0, 0, 0, parent);
          mesh.position.copy(a).addScaledVector(dir, 0.5);
          mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
          return mesh;
        };
        const hands = [];
        for (const [x, y, z, side] of [[-0.16, 0.818, 0.035, -1], [0.32, 0.812, -0.01, 1]]) {
          const hand = new T.Group(); scene.add(hand); hands.push(hand);
          add(new T.SphereGeometry(1, 20, 14), skin, x, y, z, hand).scale.set(0.043, 0.022, 0.048);
          for (let i = 0; i < 4; i++) {
            const fx = x + (i - 1.5) * 0.021;
            limb([fx, y + 0.004, z - 0.03], [fx + (i - 1.5) * 0.004, y - 0.022, z - 0.085 + Math.abs(i - 1.5) * 0.008], 0.0095, skin, hand);
          }
          limb([x - side * 0.035, y - 0.004, z], [x - side * 0.07, y - 0.026, z - 0.04], 0.012, skin, hand);
          limb([x, y, z + 0.035], [x + side * 0.02, y + 0.004, z + 0.09], 0.027, skin, hand);
          limb([x + side * 0.024, y + 0.006, z + 0.11], [x + side * 0.032, y + 0.007, z + 0.125], 0.041, red, hand);
          limb([x + side * 0.034, y + 0.008, z + 0.15], [x + side * 0.14, y - 0.01, z + 0.48], 0.043, sleeve, hand);
        }

        // подставка и кружка
        add(new T.CylinderGeometry(0.072, 0.072, 0.008, 32), mat(0x2f3b2f), 0.55, 0.754, -0.08);
        const hidden = new T.MeshBasicMaterial({ visible: false });
        const coaster = add(new T.CylinderGeometry(0.1, 0.1, 0.03, 16), hidden, 0.55, 0.765, -0.08);
        const cup = new T.Group(); cup.position.set(0.55, 0.758, -0.08); scene.add(cup);
        const cupHit = add(new T.CylinderGeometry(0.085, 0.085, 0.17, 12), hidden, 0, 0.075, 0, cup);
        const skinMat = mat(0xffffff, { map: mugTexture(mug.skin), roughness: 0.35 }), china = mat(0xf4f1ea, { roughness: 0.35 });
        const shell = add(new T.CylinderGeometry(0.052, 0.049, 0.115, 40, 1, true), skinMat, 0, 0.0575, 0, cup);
        shell.rotation.y = Math.PI - 0.66;
        add(new T.CylinderGeometry(0.046, 0.044, 0.108, 40, 1, true), mat(0xe8e3d8, { side: T.BackSide }), 0, 0.061, 0, cup);
        add(new T.CylinderGeometry(0.049, 0.049, 0.008, 40), china, 0, 0.004, 0, cup);
        add(new T.TorusGeometry(0.052, 0.0045, 8, 40), china, 0, 0.115, 0, cup).rotation.x = Math.PI / 2;
        add(new T.TorusGeometry(0.031, 0.009, 10, 24, Math.PI), china, 0.05, 0.06, 0, cup).rotation.z = -Math.PI / 2;
        const drink = add(new T.CircleGeometry(0.046, 32), mat(0x8a4a12, { roughness: 0.15 }), 0, 0.102, 0, cup);
        drink.rotation.x = -Math.PI / 2;
        clickable.push(coaster, cupHit);
        // правая рука, которая держит кружку за ручку (двигается вместе с ней)
        const grip = new T.Group(); cup.add(grip);
        add(new T.SphereGeometry(1, 20, 14), skin, 0.105, 0.06, 0.004, grip).scale.set(0.027, 0.042, 0.036);
        for (let i = 0; i < 4; i++) {
          const y = 0.087 - i * 0.019;
          limb([0.108, y, -0.014], [0.066, y - 0.004, -0.028], 0.0092, skin, grip);
        }
        limb([0.103, 0.092, 0.014], [0.06, 0.098, 0.03], 0.0115, skin, grip);
        limb([0.115, 0.04, 0.012], [0.15, 0.002, 0.045], 0.026, skin, grip);
        limb([0.158, -0.006, 0.054], [0.17, -0.02, 0.068], 0.038, red, grip);
        limb([0.18, -0.032, 0.08], [0.23, -0.3, 0.26], 0.041, sleeve, grip);
        const puff = canvasTexture(64, 64, g => {
          const r = g.createRadialGradient(32, 32, 2, 32, 32, 30);
          r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = r; g.fillRect(0, 0, 64, 64);
        });
        const steam = Array.from({ length: 12 }, () => {
          const s = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false }));
          scene.add(s); return s;
        });
        // стаканчики из кофеаппарата, оставленные на столе
        const paper = [0, 1].map(i => {
          const g = new T.Group(); g.position.set(-0.55 - i * 0.11, 0.75, -0.2); scene.add(g);
          add(new T.CylinderGeometry(0.036, 0.027, 0.1, 24), mat(0xf8fafc), 0, 0.05, 0, g);
          add(new T.CylinderGeometry(0.034, 0.031, 0.035, 24), mat(0x92400e), 0, 0.05, 0, g);
          return g;
        });

        // обзор: мышь или палец плавно поворачивают голову
        const aim = { yaw: 0, pitch: 0 }, now = { yaw: 0, pitch: 0 }, ray = new T.Raycaster();
        const clamp = (v, m) => Math.max(-m, Math.min(m, v));
        const lookY = v => Math.max(-0.55, Math.min(0.35, v)); // вниз можно сильнее — там ящики
        let press = null;
        const el = renderer.domElement;
        el.addEventListener('pointerdown', e => { press = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, moved: 0 }; el.setPointerCapture(e.pointerId); });
        el.addEventListener('pointermove', e => {
          if (press) {
            press.moved = Math.max(press.moved, Math.hypot(e.clientX - press.x, e.clientY - press.y));
          }
          if (e.pointerType === 'mouse') {
            aim.yaw = clamp((0.5 - e.clientX / innerWidth) * 1.4, 0.65);
            aim.pitch = lookY((0.5 - e.clientY / innerHeight) * (e.clientY > innerHeight / 2 ? 1.1 : 0.75));
          } else if (press) {
            aim.yaw = clamp(aim.yaw + (e.clientX - press.px) / innerWidth * 1.6, 0.65);
            aim.pitch = lookY(aim.pitch + (e.clientY - press.py) / innerHeight * 1.0);
          }
          if (press) { press.px = e.clientX; press.py = e.clientY; }
        });
        el.addEventListener('pointercancel', () => { press = null; });
        el.addEventListener('pointerup', e => {
          const tap = press && press.moved < 10;
          press = null;
          if (!tap || activeDialogue) return;
          ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
          const hit = ray.intersectObjects(clickable)[0];
          if (!hit) return;
          if (hit.object === putPlate) { if (drawerOpen) openDrawerBox(); }
          else if (hit.object === drawers[0].front) { drawerOpen = !drawerOpen; playPaperRustle(); if (drawerOpen) { aim.yaw = -0.35; aim.pitch = -0.5; } }
          else if (hit.object === drawers[1].front) showToast('Нижнее отделение пока не открывается');
          else if (hit.object === cupHit) mug.where === 'hand' ? sipMug() : takeMug();
          else if (hit.object === coaster) { if (mug.where === 'hand') putMug(); else takeMug(); }
          else openPcMenuModal();
        });

        let w = 0, h = 0;
        return {
          root, aim, now,
          closeDrawer() { drawerOpen = false; drawers[0].g.position.z = 0.165; },
          draw() {
            drawers[0].g.position.z += ((drawerOpen ? 0.395 : 0.165) - drawers[0].g.position.z) * 0.2;
            if (w !== innerWidth || h !== innerHeight) {
              w = innerWidth; h = innerHeight;
              renderer.setSize(w, h, false);
              camera.aspect = w / h;
              camera.fov = camera.aspect > 1.35 ? 52 : Math.min(84, 2 * Math.atan(0.7 / camera.aspect) * 180 / Math.PI);
              camera.updateProjectionMatrix();
            }
            now.yaw += (aim.yaw - now.yaw) * 0.08; now.pitch += (aim.pitch - now.pitch) * 0.08;
            camera.rotation.set(-0.31 + now.pitch, now.yaw, 0);
            const t = performance.now() / 1000, held = mug.where === 'hand';
            grip.visible = held; hands[1].visible = !held && !drawerOpen; // правая рука не загораживает открытый ящик cup.visible = mug.where !== 'master';
            camera.updateMatrixWorld();
            // k: 0 - кружка в руке перед собой, 1 - у рта
            const p = mug.sip > 0 ? 1 - mug.sip / SIP_SEC : 0;
            const k = Math.min(1, Math.min(p / 0.35, (1 - p) / 0.3));
            const ease = k > 0 ? k * k * (3 - 2 * k) : 0;
            const goal = held ? new T.Vector3(0.19, 0.88, 0.07) : new T.Vector3(0.55, 0.758, -0.08);
            if (ease) goal.lerp(camera.localToWorld(new T.Vector3(0.015, -0.14, -0.25)), ease);
            if (mug.sip > 0) cup.position.copy(goal); else cup.position.lerp(goal, 0.2);
            cup.rotation.x = (held ? 0.28 : 0) + ease * 0.5; // в руке чуть наклонена, чтобы было видно, сколько осталось
            const level = mug.fill ? mug.sips / MUG_SIPS : 0;
            drink.visible = level > 0;
            drink.position.y = 0.014 + 0.088 * level;
            drink.material.color.set(mug.fill === 'hot' ? 0x7a3d0c : 0x9cc9e8);
            steam.forEach((puffSprite, i) => {
              const q = (t * 0.45 + i / steam.length) % 1;
              puffSprite.visible = mug.fill === 'hot' && mug.steam > 0 && !ease;
              puffSprite.position.set(cup.position.x + Math.sin(q * 6 + i) * 0.018 * q, cup.position.y + 0.112 + q * 0.17, cup.position.z);
              puffSprite.scale.setScalar(0.03 + q * 0.07); puffSprite.material.opacity = (1 - q) * 0.55;
            });
            paper.forEach((g, i) => { g.visible = i < gameState.deskDrinks.length; });
            renderer.render(scene, camera);
          }
        };
      }

      function takeMug() {
        if (mug.where === 'master') { showToast('Кружка у мастера'); return; }
        if (tea.held) { showToast('Руки заняты'); return; }
        if (gameState.heldDrinks.length >= 2) showToast('Руки заняты');
        else mug.where = 'hand';
      }
      function putMug() { mug.where = 'desk'; mug.sip = 0; }

      function slurpSound() {
        ensureAudio();
        if (!audioCtx) return;
        const t = audioCtx.currentTime, len = Math.floor(audioCtx.sampleRate * 0.7);
        const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate), data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / 190)) * Math.sin(Math.PI * i / len);
        const src = audioCtx.createBufferSource(), band = audioCtx.createBiquadFilter(), gain = audioCtx.createGain();
        src.buffer = buffer; band.type = 'bandpass'; band.Q.value = 2.5;
        band.frequency.setValueAtTime(900, t); band.frequency.exponentialRampToValueAtTime(2600, t + 0.7);
        gain.gain.value = 0.3;
        src.connect(band); band.connect(gain); gain.connect(audioCtx.destination); src.start(t);
        kickTone('sine', 320, 110, 0.14, 0.4, 0.82); // глоток
      }
      // нажатие на кружку в руке
      function sipMug() {
        if (mug.sip > 0) return;
        if (!mug.fill) { showToast('Кружка пустая'); return; }
        if (mug.cool > 0) { showToast('Следующий глоток через ' + Math.ceil(mug.cool) + ' сек.'); return; }
        mug.sip = SIP_SEC; mug.cool = SIP_COOLDOWN;
        setTimeout(() => { // к этому моменту кружка уже у рта
          slurpSound();
          mug.sips = Math.max(0, mug.sips - 1);
          if (!mug.sips) { mug.fill = null; mug.steam = 0; showToast('Кружка допита'); }
        }, 600);
      }

      function sitAtPc() {
        if (heldExt) { startDialogue([{ speaker: 'Иванна', text: 'Сначала положу огнетушитель.' }]); return; }
        gameState.playerX = 324; gameState.facing = -1; gameState.walkPhase = 0;
        gameState.isMovingLeft = gameState.isMovingRight = false;
        try { if (!seat3d) seat3d = buildSeat3d(); }
        catch (e) { console.warn(e); openPcMenuModal(); return; } // без 3D сразу открываем компьютер
        seat3d.closeDrawer();
        seat3d.aim.yaw = seat3d.aim.pitch = seat3d.now.yaw = seat3d.now.pitch = 0;
        seat = true;
      }
      function standUp() {
        seat = null;
        if (drawerBox.style.display !== 'none') closeDrawerBox();
        if (seat3d) seat3d.root.style.display = 'none';
      }
      function seatFrame() {
        if (seat) { const c = document.querySelector('#seat3d-dark'); if (c) c.style.filter = masterDark() ? 'brightness(0.4)' : ''; }
        if (seat && gameState.scene !== 'room_master') standUp();
        if (!seat) return;
        inspectorGrace = Math.max(inspectorGrace, 3);
        const visible = !watching;
        seat3d.root.style.display = visible ? 'block' : 'none';
        if (visible) seat3d.draw();
      }
      window.addEventListener('keydown', e => { if (seat && e.code === 'Escape' && !gameState.modalOpen && !activeDialogue) standUp(); });

      function sceneZoom(scene, width, height) {
        if (scene === 'coke') return height / 820; // в кадре батарея, рампа и нижний путь ДСМ
        if (scene === 'yard') {
          // Запас над крышей заводоуправления и верхушками труб.
          const verticalFit = Math.max(.1, (height * .78 - 48) / 340);
          return Math.min(.92, verticalFit, width > height ? width / 1180 : 1);
        }
        if (scene === 'checkpoint_street') return Math.min(.92, width / 640, Math.max(.1, (height * .78 - 42) / 330));
        if (width <= height || height > 540) return 1;
        // Низкий экран приближает сцену относительно пола, не сужая её до портретного кадра.
        return 1 + Math.min(0.34, (560 - height) / 750);
      }

      function framedCameraX(sceneW, viewW, focusX) {
        return sceneW < viewW ? (sceneW - viewW) / 2 : Math.max(0, Math.min(sceneW - viewW, focusX - viewW / 2));
      }

      function gameLoop() {
        if (mmOpen || document.getElementById('orientation-blocker').open) { setRainVolume(0); setCanteenSound(false); lastFrameTime = performance.now(); requestAnimationFrame(gameLoop); return; }
        mmSave();
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
        lastFrameTime = now;

        const dpr = Math.max(1, window.devicePixelRatio || 1);
        const cw = window.innerWidth, ch = window.innerHeight;
        if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
          canvas.width = Math.floor(cw * dpr); canvas.height = Math.floor(ch * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const groundY = Math.floor(ch * 0.72);
        const worldW = getCurrentWorldWidth();

        // Прогресс переодевания Иванны внутри камеры шкафчика
        if (gameState.isPlayerChanging) {
          gameState.playerChangeProgress += dt / 2.2;
          const pct = Math.min(100, Math.floor(gameState.playerChangeProgress * 100));
          if (ui.lockerLoadingBar) ui.lockerLoadingBar.style.width = pct + '%';
          if (ui.lockerLoadingPct) ui.lockerLoadingPct.textContent = pct + '%';
          if (gameState.playerChangeProgress >= 1) {
            gameState.isPlayerChanging = false;
            gameState.playerChangeProgress = 0;
            const next = gameState.playerPendingOutfit;
            if (next === 'work') gameState.uniformInLocker = false;
            else if (gameState.playerOutfit === 'work') gameState.uniformInLocker = true;
            gameState.playerOutfit = next;
            gameState.playerPendingOutfit = null;
            updateQuestUI();
            if (ui.lockerLoadingOverlay) ui.lockerLoadingOverlay.classList.add('hidden');
            setLockerButtonsDisabled(false);
            drawLockerModalCanvas();
          }
        }

        // Прогресс купания Иванны в душевой
        if (gameState.isPlayerShowering) {
          gameState.playerShowerProgress += dt / 5.0;
          if (gameState.playerShowerProgress >= 1) {
            gameState.isPlayerShowering = false;
            gameState.playerShowerIdx = -1;
            gameState.playerShowerProgress = 0;
            if (dayStage === 3) { bathed = true; updateQuestUI(); }
            startDialogue([{ speaker: 'Иванна', text: 'Ох, как хорошо освежилась! Можно идти обратно в раздевалку к шкафчику №21.' }]);
          }
        }

        if (!activeDialogue && !gameState.modalOpen && !isTransitioning && !kick && !watching && !seat && !gameState.isPlayerChanging && !gameState.isPlayerShowering && !gameState.onBus) {
          if (gameState.isSitting && (gameState.isMovingLeft || gameState.isMovingRight)) {
            gameState.isSitting = false;
          }
          if (!gameState.isSitting) {
            const speed = 260 * dt * (cokeBreathing() ? 0.2 : 1); // отдышка: 20% скорости
            const prevX = gameState.playerX;
            if (gameState.isMovingLeft) { gameState.playerX -= speed; gameState.facing = -1; gameState.walkPhase += dt * 10; }
            else if (gameState.isMovingRight) { gameState.playerX += speed; gameState.facing = 1; gameState.walkPhase += dt * 10; }
            else gameState.walkPhase = 0;
            if (gameState.scene === 'checkpoint' && Date.now() >= turnstileOpenUntil) {
              const L = CP_TURNSTILE_X - 34, R = CP_TURNSTILE_X + 34;
              if (gameState.isMovingRight && prevX <= L) gameState.playerX = Math.min(gameState.playerX, L);
              if (gameState.isMovingLeft && prevX >= R) gameState.playerX = Math.max(gameState.playerX, R);
            }
            gameState.playerX = Math.max(46 - (gameState.scene === 'room_master' ? MR_LEFT : 0), Math.min(worldW - 46, gameState.playerX));
          }
        }

        if (gameState.drinkAnimTimer > 0) gameState.drinkAnimTimer--;
        updateBus(dt);
        updatePassIntro();
        updateBusSound();
        updateExtinguishers(dt, groundY);
        updateSafety(dt);
        updateZombies(dt);
        updateCoke(dt);
        const actionLabel = ui.btnAction.querySelector('span');
        const actionText = gameState.scene === 'coke' ? (coke && (coke.down || coke.ended) ? 'Удар' : 'Прыжок') : canSprayNow() || spraying ? 'Поливать' : canAttack() ? 'Удар' : 'Действие';
        if (actionLabel.textContent !== actionText) actionLabel.textContent = actionText;
        updateWeather(dt);
        updateVendingQueue(dt);
        updateWorkshopChat(dt);
        updateSmokingAreaChat(dt);
        updateOfficeNPCs(dt);
        updateZhenyaGreeting();
        updateTree(dt);
        updateCourier(dt);
        updateKick(dt);
        updateKettle(dt);
        updateTea(dt);
        updatePower(dt);
        updateWatch();
        updateSboNPCs(dt);
        updateCanteen(dt);
        updateDayEnd(dt);
        setCanteenSound(gameState.scene === 'canteen');

        if (gameState.scene === 'workshop' && Math.random() < 0.25) {
          sparks.push({ x: 1565, y: groundY - 72, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 4, life: 22 });
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i]; s.x += s.vx; s.y += s.vy; s.vy += 0.2; s.life--;
          if (s.life <= 0) sparks.splice(i, 1);
        }

        // пока следим за Женей, рисуем его этаж; Иванна остаётся там, где была
        const realScene = gameState.scene;
        const view = watching ? watchLast || watchView() : null;
        if (view) {
          gameState.scene = view.scene;
          if (view.scene !== realScene) updateOfficeNPCs(dt);
        }
        const showPlayer = gameState.scene === realScene && !(gameState.onBus && gameState.scene === 'checkpoint_street');
        const zoom = sceneZoom(gameState.scene, cw, ch) * (gameState.scene === 'coke' ? czZoom() : 1);
        const viewW = cw / zoom;
        const sceneW = getCurrentWorldWidth();
        const busCam = view || kick ? null : busCameraX();
        const focusX = view ? view.x : kick ? kick.x : busCam ?? gameState.playerX;
        const pad = gameState.scene === 'room_master' ? MR_LEFT : 0;
        const targetCamX = framedCameraX((busCam === null ? sceneW : STREET_VIEW_W) + pad, viewW, focusX + pad) - pad;
        if ((view && view.scene !== gameLoop.viewScene) || gameLoop.viewW !== viewW) cameraX = targetCamX;
        gameLoop.viewScene = view ? view.scene : null;
        gameLoop.viewW = viewW;
        cameraX += (targetCamX - cameraX) * 0.14;

        const outdoor = gameState.scene === 'yard' || gameState.scene === 'checkpoint_street';
        const screenGround = outdoor ? ch * .78 : gameState.scene === 'coke' ? ch * czView() : groundY;
        const viewTop = groundY - screenGround / zoom, viewBottom = viewTop + ch / zoom;
        ctx.clearRect(0, 0, cw, ch);
        ctx.save(); ctx.translate(0, screenGround - groundY * zoom); ctx.scale(zoom, zoom); ctx.translate(-cameraX, 0);
        ctx.translate(...blastShake());
        const timeSec = Date.now() * 0.001;
        if (gameState.scene === 'coke' && coke && coke.dead && coke.dead.kind === 'zombie' && coke.dead.t < 0.7) {
          const k = (0.7 - coke.dead.t) / 0.7, a = 7 * k;
          ctx.translate(cameraX + viewW / 2 + Math.sin(timeSec * 83) * a, groundY + Math.sin(timeSec * 97) * a);
          ctx.scale(1 + 0.05 * k, 1 + 0.05 * k);
          ctx.translate(-cameraX - viewW / 2, -groundY);
        }
        switch (gameState.scene) {
          case 'workshop': drawWorkshop(groundY); break;
          case 'coke': drawCoke(groundY, viewW); break;
          case 'room_master':
          case 'room_econ':
          case 'room_chief': drawRoom(groundY); break;
          case 'room_food': drawFoodRoom(groundY); break;
          case 'room_ot': drawOtRoom(groundY); break;
          case 'room_pass': drawPassRoom(groundY); break;
          case 'yard': drawYard(groundY, viewW, viewTop, viewBottom); break;
          case 'canteen': drawCanteen(groundY); break;
          case 'checkpoint_street': drawCheckpointStreet(groundY, viewW); break;
          case 'checkpoint': drawCheckpoint(groundY); break;
          case 'office':
          case 'office_2f': drawOffice(groundY); break;
          case 'sbo_hall': drawSboHall(groundY); break;
          case 'sbo_toilet': drawSboToilet(groundY); break;
          case 'sbo_men': drawSboLockerRoom(groundY, false); break;
          case 'sbo_women': drawSboLockerRoom(groundY, true); break;
          case 'sbo_men_shower': drawSboShower(groundY, false, timeSec); break;
          case 'sbo_women_shower': drawSboShower(groundY, true, timeSec); break;
        }
        drawPuddles(groundY, viewW, showPlayer);
        drawLunchCrowd(groundY);
        drawExtinguisherScene(groundY);
        drawSafety(groundY);
        if (gameState.scene !== 'coke') drawFireGround(groundY);
        drawZombies(groundY);
        drawThrows(groundY);
        const nearExt = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const dOff = gameState.drinkAnimTimer > 0 ? Math.sin((gameState.drinkAnimTimer / 28) * Math.PI) : 0;
        if (showPlayer && !(canteenSeated() && gameState.scene === 'canteen')) {
        ctx.globalAlpha = hurtAlpha();
        if (gameState.scene === 'coke' && coke) drawCokeHero(groundY, dOff);
        else if (!seat) {
          if (throwArmBehind()) drawHeldHammer(groundY); // на замахе рука уходит за спину
          drawCharacter(gameState.playerX, groundY - (gameState.isSitting && gameState.scene === 'checkpoint_street' ? 16 : 0), {
          facing: gameState.facing * spinFacing(), isPlayer: true, walkPhase: gameState.walkPhase,
          drinksCount: gameState.heldDrinks.length, drinkingOffset: dOff,
          playerOutfit: gameState.playerOutfit,
          isCrouched: gameState.isSitting
          });
        }
        if (gameState.scene === 'checkpoint') drawCheckpointFront(groundY);
        if (!(coke && (coke.dead || coke.fall)) && !cokeOwnsWeapon() && !(throwArmBehind() && gameState.scene !== 'coke' && !seat)) drawHeldHammer(cokeG(groundY));
        ctx.globalAlpha = 1;
        if (gameState.scene === 'coke') drawCokeFront(groundY);
        drawCanteenCarry(groundY);
        drawExtinguisherFront(groundY);
        if (mug.where === 'hand' && !seat) drawSmallMug(gameState.playerX + gameState.facing * 16, groundY - 34, mug.fill, mug.steam);
        if (tea.held) drawSmallMug(gameState.playerX + gameState.facing * 20, groundY - 38, tea.held.fill, tea.held.fill === 'hot' ? 1 : 0);
        if (tea.out && gameState.scene === 'workshop') {
          const fix = powerFix && powerFix.who === 'boss' ? powerFix : null;
          drawCharacter(tea.walkX, groundY, { isBoss: true, facing: fix ? fix.facing : tea.dir, walkPhase: fix ? fix.phase : activeDialogue || gameState.modalOpen ? 0 : Date.now() / 140 });
          if (nearExt?.id === 'boss') drawNameTag(tea.walkX, groundY - 126, 'Евгений Викторович', true, '[E] Поговорить');
        }
        }
        if (gameState.scene === 'yard') drawYardTraffic(groundY); // пешеходы и машины на дороге перед героиней
        if (gameState.scene === 'room_pass') drawPassLight(groundY, viewW, viewTop, viewBottom);
        // свет выключен: цех, кабинеты и все в них в полумраке
        if (gameState.scene === 'room_master') drawMasterDark(groundY, cameraX - 50, viewTop - 50, viewW + 100, viewBottom - viewTop + 100, nearExt?.id);
        else if (ofScene()) drawOfficeDark(groundY, cameraX - 50, viewTop - 50, viewW + 100, viewBottom - viewTop + 100, nearExt?.id);
        else if (gameState.scene === 'room_food') drawFoodDark(groundY, cameraX - 50, viewTop - 50, viewW + 100, viewBottom - viewTop + 100, nearExt?.id);
        else if (DARK_SCENES.includes(gameState.scene) && lightsOff()) {
          ctx.fillStyle = 'rgba(3,8,20,0.62)'; ctx.fillRect(cameraX - 50, viewTop - 50, viewW + 100, viewBottom - viewTop + 100);
        }
        drawPowerTalk(groundY);
        if (nearExt && nearExt.id === 'board_bus') drawNameTag(EVE_DOOR_X, groundY - 150, 'Автобус', true, '[E] Сесть');
        if (nearExt && nearExt.id === 'light_box') drawBreakerTag(groundY);
        if (nearExt && gameState.scene === 'workshop' && /^bench_[12]$/.test(nearExt.id)) {
          const hint = hammerFrom !== null ? '[E] Положить' : '[E] Взять';
          drawNameTag(nearExt.x, groundY - 112, 'Молоток', true, hint);
        }
        if (nearExt && nearExt.id.startsWith('ext_')) {
          const e = extinguishers.find(item => item.id === nearExt.id);
          drawNameTag(e.x, groundY - 140, 'Огнетушитель ' + e.type + ' · ' + Math.round(e.charge * 100) + '%', true, '[E] Взять');
        }
        const hp = tree.helper;
        if (hp && gameState.scene === 'office' && hp.phase !== 'go') {
          const man = hp.phase === 'man';
          drawProgressBar(hp.who.x, groundY - (man ? 142 : 118), hp.time / (man ? HELP_SEC : LIFT_SEC), man ? 'Помогает встать…' : 'Поднимает ёлку…');
        }
        if (gameState.isPlayerShowering) {
          drawProgressBar(gameState.playerX, groundY - 104, gameState.playerShowerProgress, 'Купается...');
        }
        if (gameState.isSitting) {
          drawNameTag(gameState.playerX, groundY - 96, 'Сидит', false, '[←/→] или [E] Встать');
        }
        ctx.restore();
        // вечером на улице темнее: солнца уже меньше
        if (outdoor && yardEvening()) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#c4aeb8'; ctx.fillRect(0, 0, cw, ch); ctx.restore(); }
        if (isOutdoor(gameState.scene)) drawWeather(cw, ch, screenGround, zoom);
        if (gameState.scene === 'coke' && touch3) { // на маленьком экране тёмный металл сливается: поднимаем тени
          ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(150,162,176,0.3)'; ctx.fillRect(0, 0, cw, ch); ctx.restore();
        }
        gameState.scene = realScene;
        drawKickCloseup(cw, ch, groundY, zoom);
        if (gameState.scene === 'coke') drawCokeHud(cw, ch);

        if (fadeAlpha > 0) { ctx.fillStyle = 'rgba(0,0,0,' + fadeAlpha + ')'; ctx.fillRect(0, 0, cw, ch); }
        seatFrame();
        requestAnimationFrame(gameLoop);
      }

      resetExtinguishers();
