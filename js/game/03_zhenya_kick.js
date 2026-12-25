      // --- ЖЕНЯ-КУРЬЕР: ждёт подписи, ксерит и разносит документы ---
      const COPY_SEC = 120, COPY_X = 1820, PRINT_TABLE_X = 1875;
      const WAIT_PHRASES = ['Жду подписи…', 'Кабинет закрыт, жду человека.', 'Ну сколько можно подписывать?'];
      const CHIEFS = [
        { title: 'Главный механик', floor: 2, x: 1320 },
        { title: 'Главный конструктор', floor: 2, x: 820 },
        { title: 'Главный технолог', floor: 2, x: 580 },
        { title: 'Директор', floor: 2, x: 1980 },
        { title: 'Технический директор', floor: 1, x: 1540 }
      ];
      const CHIEF_SHOUTS = [
        'ЧТО ЭТО ТАКОЕ?! Я должен это подписать?!',
        'А-А-А! Мои глаза! Объяснитесь немедленно!',
        'Молодой человек, это какой отдел такое заказывал?!'
      ];
      const courier = { mode: 'gone', visits: 0, left: 0, yaoi: 0, waitText: '', story: false, x: 0, floor: 1, chief: null, inside: 0, stopSound: null };
      let zhenyaX = ZHENYA_X;

      function printYaoi(copies) {
        if (courier.mode !== 'copy') { showToast('Отправлено, но вскоре эти листы выбросила уборщица'); return; }
        courier.yaoi += copies;
        showToast('Отправлено на принтер заводоуправления: ' + copies + ' копий');
      }

      function startCarry() {
        const options = CHIEFS.filter(c => c !== courier.chief);
        courier.chief = options[Math.floor(Math.random() * options.length)];
        Object.assign(courier, { mode: 'carry', x: zhenyaX, floor: 1, inside: 0 });
        zhenyaHere = false; zhenyaPhraseUntil = 0;
      }

      function chiefScream() {
        const c = courier.chief;
        if (!watching && !gameState.scene.startsWith('office')) { changeDisp('zhenya', -ZHENYA_STEP); courier.story = true; return; }
        startDialogue([
          { speaker: c.title + ' (из-за двери)', text: CHIEF_SHOUTS[Math.floor(Math.random() * CHIEF_SHOUTS.length)] },
          { speaker: 'Женя', mood: 'scared', ivanna: 'laugh', text: 'Это не моё! Оно само напечаталось!' },
          { speaker: c.title + ' (из-за двери)', text: 'Объяснительную мне на стол. Сегодня же!' }
        ], () => { changeDisp('zhenya', -ZHENYA_STEP); startKick(c); });
      }

      // --- ПИНОК ИЗ КАБИНЕТА: Женя вылетает вместе с «сюрпризом» ---
      let kick = null;
      // Картинки на листе: 0 — нарисованная, дальше четыре присланные
      const SHEET_ART = ["pictures/sheet_1.jpg", "pictures/sheet_2.jpg", "pictures/sheet_3.jpg", "pictures/sheet_4.jpg"].map(src => Object.assign(new Image(), { src }));
      let artShown = 0;
      const artBag = [1, 2, 3, 4];
      // первый раз всегда рисунок, потом остальные без повторов, после всех пяти — любая из пяти
      function nextSheetArt() {
        if (artShown++ === 0) return 0;
        if (artBag.length) return artBag.splice(Math.floor(Math.random() * artBag.length), 1)[0];
        return Math.floor(Math.random() * 5);
      }
      const KICK_PHASES = [ // имя, секунды, путь по полу, высота подскока
        ['open', 0.8], ['boot', 0.25], ['fly', 0.75, 150, 85], ['hop1', 0.5, 80, 42], ['hop2', 0.38, 50, 20],
        ['slide', 0.4, 35, 0], ['sit', 1.3], ['pick', 0.8], ['look', 6], ['back', 0.6], ['pause', 3], ['rise', 0.5], ['walk', 0], ['fade', 0.6]
      ];

      function kickTone(type, from, to, dur, vol, delay = 0, wobble = 0) {
        try {
          ensureAudio();
          if (!audioCtx) return;
          const t = audioCtx.currentTime + delay, osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(from, t);
          osc.frequency.exponentialRampToValueAtTime(to, t + dur);
          if (wobble) {
            const lfo = audioCtx.createOscillator(), depth = audioCtx.createGain();
            lfo.frequency.value = 22; depth.gain.value = wobble;
            lfo.connect(depth); depth.connect(osc.frequency); lfo.start(t); lfo.stop(t + dur);
          }
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.start(t); osc.stop(t + dur + 0.05);
        } catch (e) {}
      }
      const soundDoorOpen = () => { kickTone('square', 900, 600, 0.05, 0.12); kickTone('sawtooth', 110, 260, 0.6, 0.07, 0.08, 35); };
      const soundDoorSlam = () => { kickTone('sine', 140, 40, 0.25, 0.45); kickTone('square', 320, 80, 0.08, 0.12); };
      const soundToonKick = () => {
        kickTone('square', 700, 90, 0.09, 0.3);              // хрясь
        kickTone('sine', 190, 45, 0.3, 0.6);                 // бум
        kickTone('sine', 160, 620, 0.35, 0.25, 0.05, 90);    // пружинное «боиннг»
        kickTone('sine', 450, 2100, 0.65, 0.2, 0.12);        // свисток улетает вверх
      };
      const soundBoing = power => { kickTone('sine', 110, 420, 0.28, 0.35 * power, 0, 70); kickTone('sine', 150, 50, 0.14, 0.4 * power); };

      function startKick(chief) {
        const scene = chief.floor === 2 ? 'office_2f' : 'office';
        const dir = OFFICE_WIDTH / 2 >= chief.x ? 1 : -1; // летит в сторону выхода
        // повторная картинка и Иванны нет рядом: всё происходит без неё
        if (!watching && (gameState.scene !== scene || Math.abs(gameState.playerX - chief.x) > 450)) { courier.story = true; return; }
        if (!watching) { gameState.facing = chief.x >= gameState.playerX ? 1 : -1; gameState.walkPhase = 0; gameState.isSitting = false; }
        kick = { scene, doorX: chief.x, dir, i: 0, time: 0, x: chief.x, from: chief.x, lift: 0, rot: 0, sheets: [], art: nextSheetArt(), asked: false, area: 0 };
        soundDoorOpen();
      }

      function enterKickPhase(name) {
        kick.from = kick.x;
        if (name === 'boot') soundToonKick();
        if (name === 'fly') {
          kick.sheets = Array.from({ length: 12 }, (_, i) => ({
            x: kick.doorX, y: 50, vx: kick.dir * (30 + i * 26) + (i % 3 - 1) * 25, vy: 90 + (i * 47) % 160, a: i, color: SHEET_COLORS[i % 4]
          }));
        }
        if (name === 'hop1') soundBoing(1);
        if (name === 'hop2') soundBoing(0.75);
        if (name === 'slide') { soundBoing(0.5); kickTone('sawtooth', 900, 300, 0.35, 0.05, 0, 60); }
        if (name === 'sit') soundDoorSlam();
        if (name === 'pick' || name === 'look') playPaperRustle();
        if (name === 'fade') soundDoorOpen();
      }

      function nextKickPhase() {
        kick.i++; kick.time = 0;
        if (kick.i >= KICK_PHASES.length) { kick = null; courier.story = true; soundDoorSlam(); return; }
        enterKickPhase(KICK_PHASES[kick.i][0]);
      }

      function updateKick(dt) {
        if (!kick) return;
        inspectorGrace = Math.max(inspectorGrace, 5); // охрана труда не перебивает сцену
        const [name, sec, way = 0, high = 0] = KICK_PHASES[kick.i];
        kick.time += dt;
        for (const s of kick.sheets) {
          if (s.y <= 0) continue;
          s.x = Math.max(30, Math.min(OFFICE_WIDTH - 30, s.x + s.vx * dt));
          s.vy -= 260 * dt; s.y = Math.max(0, s.y + s.vy * dt); s.a += dt * 5;
          if (s.y === 0) s.a = (s.a % 1) - 0.5;
        }
        if (name === 'walk') {
          const d = OFFICE_WIDTH / 2 - kick.x;
          kick.x += Math.sign(d) * Math.min(Math.abs(d), 130 * dt);
          if (Math.abs(d) >= 3) return;
          if (watching && kick.scene === 'office_2f') { // спускается и идёт к выходу из здания
            kick.scene = 'office'; kick.x = OFFICE_WIDTH - 120; kick.sheets = [];
          } else nextKickPhase();
          return;
        }
        const p = Math.min(1, kick.time / sec);
        if (way) {
          kick.x = kick.from + kick.dir * way * (name === 'slide' ? p * (2 - p) : p);
          kick.lift = high * 4 * p * (1 - p);
          kick.rot = name === 'fly' ? Math.sin(p * Math.PI) * 0.6 : name === 'slide' ? 0 : Math.sin(p * Math.PI) * 0.2;
        }
        if (kick.time < sec) return;
        if (name !== 'look') { nextKickPhase(); return; }
        // крупный план держится, пока не нажмут «Далее»
        if (!kick.asked) {
          kick.asked = true;
          startDialogue([{ speaker: 'Женя', mood: 'scared', text: 'Я этого не печатал...' }], nextKickPhase);
          // на узком экране портреты закрыли бы картинку
          if (matchMedia('(orientation: portrait) and (max-width: 699px)').matches) {
            ['dialogue-avatar', 'dialogue-avatar-right'].forEach(id => document.getElementById(id).classList.add('hidden'));
          }
        }
      }

      const ZHENYA_LOOK = {
        workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc', pantsColor: '#3f444c',
        longHair: '#4a3426', glasses: true, mustache: true
      };

      // Женя сидит на полу, ноги вперёд
      function drawSittingZhenya(x, y, facing, rot, holding) {
        ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1); ctx.rotate(-rot);
        ctx.fillStyle = '#3f444c'; ctx.fillRect(-6, -12, 34, 10);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(16, -12, 3, 10);
        ctx.fillStyle = '#111827'; ctx.fillRect(27, -17, 7, 15);
        // корпус и голова те же, что у стоящего, только опущены
        ctx.save(); ctx.beginPath(); ctx.rect(-40, -120, 80, 112); ctx.clip();
        drawCharacter(0, 22, { ...ZHENYA_LOOK, facing: 1 });
        ctx.restore();
        if (holding) {
          ctx.strokeStyle = '#4b5563'; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(8, -36); ctx.lineTo(22, -28); ctx.stroke();
          drawSheet(29, -32, -0.35, '#f472b6');
        }
        ctx.restore();
      }

      function drawKickScene(groundY) {
        if (!kick || gameState.scene !== kick.scene) return;
        const [name, sec] = KICK_PHASES[kick.i];
        const { doorX, dir } = kick;
        if (kick.i <= 6) { // дверь распахнута до того, как Женя приземлится
          const open = name === 'open' ? Math.min(1, kick.time / 0.4) : name === 'sit' ? Math.max(0, 1 - kick.time / 0.2) : 1;
          ctx.fillStyle = '#05070c'; ctx.fillRect(doorX - 34, groundY - 116, 68, 116);
          const w = 68 * (1 - open * 0.8);
          ctx.fillStyle = '#5a3210'; ctx.fillRect(dir > 0 ? doorX - 34 : doorX + 34 - w, groundY - 116, w, 116);
        }
        for (const s of kick.sheets) drawSheet(s.x, groundY - 5 - s.y, s.a, s.color);
        // при полёте он смотрит на дверь, спиной вперёд
        if (name === 'open' || name === 'boot') {
          drawCharacter(doorX + dir * 4, groundY, { ...ZHENYA_LOOK, facing: -dir });
        } else if (name === 'rise' && kick.time > sec / 2 || name === 'walk' || name === 'fade') {
          const face = OFFICE_WIDTH / 2 >= kick.x ? 1 : -1;
          ctx.save(); if (name === 'fade') ctx.globalAlpha = Math.max(0, 1 - kick.time / sec);
          drawCharacter(kick.x, groundY, { ...ZHENYA_LOOK, facing: face, walkPhase: name === 'walk' ? Date.now() / 110 : 0 });
          ctx.restore();
        } else {
          drawSittingZhenya(kick.x, groundY - kick.lift, -dir, kick.rot, name === 'look' || name === 'back' || name === 'pause' || (name === 'pick' && kick.time > 0.4));
        }
        if (name === 'boot' || (name === 'fly' && kick.time < 0.35)) { // нога начальника
          const reach = name === 'boot' ? Math.min(1, kick.time / 0.12) : 1;
          ctx.save(); ctx.translate(doorX - dir * 18, groundY - 36); ctx.scale(dir, 1);
          ctx.fillStyle = '#1f2937'; ctx.fillRect(-8, -8, 14 + reach * 34, 15);
          ctx.fillStyle = '#0b0f19'; ctx.beginPath(); ctx.roundRect(4 + reach * 34, -12, 18, 24, 5); ctx.fill();
          ctx.restore();
          if (name === 'fly' || reach === 1) {
            ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < 16; i++) {
              const r = i % 2 ? 14 : 34, a = i * Math.PI / 8;
              ctx.lineTo(doorX + dir * 45 + Math.cos(a) * r, groundY - 40 + Math.sin(a) * r);
            }
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#991b1b'; ctx.font = 'bold 15px Inter, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('БАМ!', doorX + dir * 45, groundY - 35);
          }
        }
      }

      // Крупный план: руки Жени и листок
      function drawKickCloseup(cw, ch, groundY, zoom) {
        if (!kick) return;
        const [name, sec] = KICK_PHASES[kick.i];
        if (name !== 'look' && name !== 'back') return;
        const p = name === 'look' ? Math.min(1, kick.time / 0.6) : Math.max(0, 1 - kick.time / sec);
        const k = p * p * (3 - 2 * p);
        const img = kick.art ? SHEET_ART[kick.art - 1] : null;
        // ширина листа по пропорциям картинки, чтобы ничего не обрезать
        const half = img && img.naturalWidth ? 180 * img.naturalWidth / img.naturalHeight : 130;
        // пока открыт диалог, лист уезжает выше него
        const top = activeDialogue ? ui.dialogueBox.getBoundingClientRect().top - 8 : ch;
        const head = cw <= ch && cw < 700 ? 105 : 0; // место под плашки сверху
        const room = Math.max(70, top - head);
        kick.area = kick.area ? kick.area + (room - kick.area) * 0.15 : room;
        const full = Math.min(cw / (half * 2 + 100), kick.area / 385);
        const fromX = (kick.x - cameraX) * zoom, fromY = groundY - 30 * zoom;
        const t = Date.now() / 1000;
        ctx.save();
        ctx.fillStyle = 'rgba(2,6,23,' + 0.92 * k + ')'; ctx.fillRect(0, 0, cw, ch);
        ctx.globalAlpha = Math.min(1, k * 2);
        ctx.translate(fromX + (cw / 2 - fromX) * k, fromY + (head + kick.area / 2 + 10 * full - fromY) * k);
        const scale = full * (0.1 + 0.9 * k);
        ctx.scale(scale, scale);
        ctx.translate(Math.sin(t * 31) * 1.2, Math.cos(t * 27) * 1.2); // руки дрожат
        ctx.rotate(-0.03);
        if (img) {
          ctx.fillStyle = '#fff'; ctx.fillRect(-half - 6, -196, half * 2 + 12, 372);
          if (img.naturalWidth) ctx.drawImage(img, -half, -190, half * 2, 360);
        } else drawSurpriseArt();
        for (const side of [-1, 1]) {
          ctx.save(); ctx.translate(side * (half - 120), 0); drawZhenyaHand(side); ctx.restore();
        }
        ctx.restore();
      }

      // Картинка на листе (центр листа в 0,0; размер 260×360)
      function drawSurpriseArt() {
        ctx.fillStyle = '#fff7fb'; ctx.fillRect(-130, -190, 260, 360);
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.strokeRect(-130, -190, 260, 360);
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath(); ctx.moveTo(0, 105);
        ctx.bezierCurveTo(-190, -10, -100, -170, 0, -80);
        ctx.bezierCurveTo(100, -170, 190, -10, 0, 105); ctx.fill();
        for (const side of [-1, 1]) { // два чиби-слесаря, щека к щеке
          ctx.save(); ctx.translate(side * 43, -10); ctx.rotate(-side * 0.14);
          ctx.fillStyle = side < 0 ? '#2563eb' : '#475569';
          ctx.beginPath(); ctx.roundRect(-30, 36, 60, 55, 18); ctx.fill();
          ctx.fillStyle = '#fde3c8'; ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = side < 0 ? '#f8fafc' : '#facc15';
          ctx.beginPath(); ctx.arc(0, -17, 43, Math.PI, 0); ctx.fill(); ctx.fillRect(-48, -20, 96, 8);
          ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
          for (const eye of [-14, 14]) { ctx.beginPath(); ctx.arc(eye, 5, 7, Math.PI, 0); ctx.stroke(); }
          ctx.beginPath(); ctx.arc(0, 17, 8, 0.2, Math.PI - 0.2); ctx.stroke();
          ctx.fillStyle = 'rgba(244,114,182,0.6)';
          for (const cheek of [-25, 25]) { ctx.beginPath(); ctx.ellipse(cheek, 17, 9, 5, 0, 0, Math.PI * 2); ctx.fill(); }
          ctx.restore();
        }
        ctx.textAlign = 'center'; ctx.fillStyle = '#be185d';
        ctx.font = 'bold 30px Inter, sans-serif'; ctx.fillText('♥   ♥   ♥', 0, -135);
        ctx.fillStyle = '#1e293b'; ctx.font = 'bold 17px Inter, sans-serif';
        ctx.fillText('Виктор', -55, 111); ctx.fillText('Александр', 55, 111);
        ctx.fillStyle = '#be185d'; ctx.fillText('ЛЮБОВЬ В РЕМОНТНОМ', 0, 140);
        ctx.fillText('ЦЕХЕ. Глава 1', 0, 160);
      }

      function drawZhenyaHand(side) {
        ctx.save(); ctx.scale(side, 1);
        ctx.fillStyle = '#4b5563'; // рукав
        ctx.beginPath(); ctx.moveTo(122, 120); ctx.lineTo(190, 100); ctx.lineTo(300, 330); ctx.lineTo(180, 370); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(163, 196); ctx.lineTo(232, 170); ctx.stroke();
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(125, 126); ctx.lineTo(188, 108); ctx.stroke();
        ctx.fillStyle = '#f0c4a0'; ctx.strokeStyle = '#a16207'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(148, 82, 30, 50, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.roundRect(126, 42 + i * 25, 44, 21, 10); ctx.fill(); ctx.stroke(); }
        ctx.restore();
      }

      // --- КАМЕРА СЛЕДИТ ЗА ЖЕНЕЙ (пока есть ещё не показанные картинки) ---
      let watching = false, watchLast = null;
      const WATCH_SEC = 10;

      const freeToWatch = () => !activeDialogue && !gameState.modalOpen && !isTransitioning && !escort && !b3Active &&
        !gameState.isPlayerChanging && !gameState.isPlayerShowering && ui.vendingModal.classList.contains('hidden') &&
        !zombies.some(z => z.hp > 0);

      function watchView() {
        if (kick) return { scene: kick.scene, x: kick.x };
        if (courier.mode === 'copy') return { scene: 'office', x: COPY_X - 60 };
        if (courier.mode === 'carry') return { scene: courier.floor === 2 ? 'office_2f' : 'office', x: courier.x };
        return null;
      }

      function updateWatch() {
        if (!watching) return;
        inspectorGrace = Math.max(inspectorGrace, 5);
        const view = watchView();
        if (view) watchLast = view;
        else if (!activeDialogue) { // Женя ушёл — возвращаемся к Иванне
          watching = false; watchLast = null;
          const viewW = innerWidth / sceneZoom(gameState.scene, innerWidth, innerHeight);
          cameraX = framedCameraX(getCurrentWorldWidth(), viewW, gameState.playerX);
        }
      }

      function updateCourier(dt) {
        const near = courier.mode === 'copy' && (watching || gameState.scene === 'office' && Math.abs(gameState.playerX - PRINT_TABLE_X) < 600);
        if (near && !courier.stopSound) courier.stopSound = loopSfx('print', 0.35);
        else if (!near && courier.stopSound) { courier.stopSound(); courier.stopSound = null; }

        if (courier.mode === 'copy') {
          courier.left -= dt;
          // с сюрпризом в лотке он не заканчивает, пока Иванна не придёт посмотреть
          const unseen = courier.yaoi && artShown < 5;
          if (unseen && !watching && courier.left <= WATCH_SEC) {
            if (freeToWatch()) { watching = true; stopSpray(); sprayHeldDown = false; gameState.walkPhase = 0; }
            else courier.left = WATCH_SEC; // ждём, пока Иванна освободится
          }
          if (courier.yaoi && !unseen && gameState.scene !== 'office') courier.left = Math.max(courier.left, 12);
          if (courier.left <= 0) startCarry();
        } else if (courier.mode === 'carry') {
          const stairs = courier.floor === 1 && courier.chief.floor === 2;
          const target = stairs ? OFFICE_WIDTH - 120 : courier.chief.x;
          const d = target - courier.x;
          if (Math.abs(d) > 3) courier.x += Math.sign(d) * Math.min(Math.abs(d), 150 * dt);
          else if (stairs) { courier.floor = 2; courier.x = OFFICE_WIDTH / 2; }
          else {
            courier.inside += dt;
            if (courier.inside >= 2.5 && !activeDialogue && !gameState.modalOpen && !isTransitioning) {
              courier.mode = 'gone';
              if (courier.yaoi) { chiefScream(); courier.yaoi = 0; }
            }
          }
        }
      }

      // Листок: цветной - с тем самым сюрпризом (розовый фон и сердечко)
      function drawSheet(x, y, angle, color) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
        ctx.fillStyle = color || '#f8fafc'; ctx.fillRect(-8, -5, 16, 10);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 0.8; ctx.strokeRect(-8, -5, 16, 10);
        if (color) { ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♥', 0, 3.5); }
        ctx.restore();
      }
      const SHEET_COLORS = ['#f472b6', '#a78bfa', '#38bdf8', '#fb7185'];

      function drawCopyStation(groundY) {
        const x = PRINT_TABLE_X;
        ctx.fillStyle = '#451a03'; ctx.fillRect(x - 32, groundY - 40, 6, 40); ctx.fillRect(x + 26, groundY - 40, 6, 40);
        ctx.fillStyle = '#92400e'; ctx.fillRect(x - 40, groundY - 46, 80, 8);
        drawPrinter(x, groundY - 46);
        if (courier.mode !== 'copy') return;
        const t = Date.now() / 1000, done = 1 - courier.left / COPY_SEC;
        // стопка растёт, из принтера вылетают новые листы
        for (let i = 0; i < 2 + Math.floor(done * 10); i++) drawSheet(x - 28, groundY - 50 - i * 2, 0, courier.yaoi && i % 2 ? SHEET_COLORS[i % 4] : null);
        for (let i = 0; i < 3; i++) {
          const p = (t * 0.8 + i / 3) % 1, n = Math.floor(t * 0.8 + i / 3) * 3 + i;
          drawSheet(x - 4 - p * 26, groundY - 76 + p * p * 24, -p * 0.7, courier.yaoi && n % 2 === 0 ? SHEET_COLORS[n % 4] : null);
        }
      }

      function drawCourier(groundY, floor) {
        if (courier.mode !== 'carry' || courier.floor !== floor || courier.inside > 0) return;
        const target = courier.floor === 1 && courier.chief.floor === 2 ? OFFICE_WIDTH - 120 : courier.chief.x;
        const dir = target >= courier.x ? 1 : -1;
        drawCharacter(courier.x, groundY, { facing: dir, walkPhase: Date.now() / 110, workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc', pantsColor: '#3f444c', longHair: '#4a3426', glasses: true, mustache: true });
        for (let i = 0; i < 8; i++) drawSheet(courier.x + dir * 16, groundY - 42 - i * 2.5, 0, courier.yaoi && i % 2 ? SHEET_COLORS[i % 4] : null);
      }

      let officeNPCs1F = [];
      let officeNPCs2F = [];

      function pickDifferentPoint(points, currentX) {
        const candidates = points.filter(px => Math.abs(px - currentX) > 40);
        return candidates[Math.floor(Math.random() * candidates.length)];
      }

      function createOfficeNPCList(points, presets) {
        return presets.map((p, idx) => {
          const startX = points[(idx * 2 + 1) % points.length];
          const targetX = pickDifferentPoint(points, startX);
          return {
            ...p,
            x: startX,
            targetX,
            speed: 45 + Math.random() * 20,
            facing: targetX >= startX ? 1 : -1,
            walkPhase: 0,
            state: idx === 0 ? 'walking' : 'hidden',
            waitTimer: idx === 0 ? 0 : (4 + idx * 6 + Math.random() * 5),
            alpha: idx === 0 ? 1 : 0,
            isOffice: true
          };
        });
      }

      function initOfficeNPCs() {
        const presets1F = [
          { jacketColor: '#1e3a8a', accentColor: '#93c5fd', pantsColor: '#0f172a', folderColor: '#f8fafc' },
          { jacketColor: '#0f766e', accentColor: '#99f6e4', pantsColor: '#1f2937', folderColor: '#fde68a' },
          { jacketColor: '#4c1d95', accentColor: '#ddd6fe', pantsColor: '#1e293b', folderColor: '#e2e8f0' }
        ];
        const presets2F = [
          { jacketColor: '#7f1d1d', accentColor: '#fecaca', pantsColor: '#1f2937', folderColor: '#f8fafc' },
          { jacketColor: '#1e40af', accentColor: '#bfdbfe', pantsColor: '#0f172a', folderColor: '#fef08a' }
        ];
        officeNPCs1F = createOfficeNPCList(OFFICE_1F_POINTS, presets1F);
        officeNPCs2F = createOfficeNPCList(OFFICE_2F_POINTS, presets2F);
      }

      function updateOfficeNPCs(dt) {
        const is1F = gameState.scene === 'office';
        const is2F = gameState.scene === 'office_2f';
        if (!is1F && !is2F) return;
        const list = is1F ? officeNPCs1F : officeNPCs2F;
        const points = is1F ? OFFICE_1F_POINTS : OFFICE_2F_POINTS;

        for (const npc of list) {
          if (npc.state === 'hidden') {
            npc.waitTimer -= dt;
            if (npc.waitTimer <= 0) {
              npc.targetX = pickDifferentPoint(points, npc.x);
              npc.facing = npc.targetX >= npc.x ? 1 : -1;
              npc.state = 'entering';
            }
          } else if (npc.state === 'entering') {
            npc.alpha = Math.min(1, npc.alpha + dt * 2.5);
            if (npc.alpha >= 1) npc.state = 'walking';
          } else if (npc.state === 'walking') {
            const dist = npc.targetX - npc.x;
            if (Math.abs(dist) <= 4) {
              npc.x = npc.targetX;
              npc.walkPhase = 0;
              npc.state = 'exiting';
            } else {
              npc.facing = Math.sign(dist);
              npc.x += npc.facing * npc.speed * dt;
              npc.walkPhase += dt * 7.2;
            }
          } else if (npc.state === 'exiting') {
            npc.alpha = Math.max(0, npc.alpha - dt * 2.5);
            if (npc.alpha <= 0) {
              npc.state = 'hidden';
              npc.waitTimer = 10 + Math.random() * 15;
            }
          }
        }
      }

