      // --- ОЧЕРЕДЬ К КОФЕАППАРАТУ У ЗАВОДОУПРАВЛЕНИЯ ---
      const QUEUE_FIRST_X = VENDING_MACHINE_X - 45;
      const QUEUE_STEP_X = 48;
      let vendingQueue = [];
      let leavingQueueNPCs = [];
      let lastFrameTime = performance.now();

      const WORKSHOP_JOKES = [
        'На заводе по изготовлению скотча не могут найти конец рабочего дня.',
        'Работник завода Иванов никогда не женится, потому что очень сильно боится БРАКА.',
        'Завод по производству медных тазов накрылся готовыми изделиями.',
        'Человек может вынести все, если снять охрану с проходной.',
        'Завод резино-технических изделий к своему столетию выпустил Царь-Клизму.',
        'Работник завода резиновых изделий, как никто другой умеет растянуть зарплату.',
        'Тульский завод медных тазов накрылся готовой продукцией.'
      ];

      let workshopChat = null;
      let smokingAreaGroup = [];
      let smokingChatState = { started: false, finished: false, lineIdx: 0, timer: 0, lineDuration: 5.4 };

      // --- ПОГОДА: солнце / лёгкий дождь / гроза ---
      const WEATHER = {
        sun:   { name: 'Солнечно',     toast: '☀ Выглянуло солнце',      drops: 0,   dim: 0,    sound: 0,    wet: 0 },
        rain:  { name: 'Лёгкий дождь', toast: '🌦 Пошёл лёгкий дождь',   drops: 170, dim: 0.34, sound: 0.07, wet: 18 },
        storm: { name: 'Гроза',        toast: '⛈ Ливень с грозой!',      drops: 620, dim: 0.55, sound: 0.22, wet: 5 }
      };
      let weatherTimer = 100, boltFlash = 0, boltTimer = 3, bolt = null, rainGain = null, playerWet = 0, wetOutfit = 'work', winTexture = null;
      const raining = () => gameState.weather !== 'sun';
      const isOutdoor = scene => scene === 'yard' || scene === 'checkpoint_street' || scene === 'coke';

      // коксовый цех — всегда гроза; первый рабочий день — без дождя
      let rainTest = false; // тестовая кнопка погоды разрешает дождь и в первый день
      const forcedWeather = () => gameState.scene === 'coke' ? 'storm' : workDay === 1 && !rainTest ? 'sun' : null;
      let weatherBeforeCoke = null;
      function setWeather(kind, silent) {
        kind = forcedWeather() || kind;
        if (!WEATHER[kind]) return;
        gameState.weather = kind; weatherTimer = 150 + Math.random() * 150;
        boltFlash = 0; bolt = null; boltTimer = 1.5 + Math.random() * 3;
        if (raining() && vendingQueue.length) { // из-под дождя очередь расходится
          if (gameState.scene === 'yard') vendingQueue.forEach(n => leavingQueueNPCs.push({ ...n, dir: Math.random() < 0.5 ? -1 : 1, alpha: 1 }));
          vendingQueue.length = 0;
        }
        if (winTexture) { paintSeatWindow(winTexture.image.getContext('2d'), winTexture.image.width, winTexture.image.height); winTexture.needsUpdate = true; }
        if (!silent) showToast(WEATHER[kind].toast);
      }
      function randomWeather() {
        const r = Math.random();
        const next = r < 0.4 ? 'sun' : r < 0.72 ? 'rain' : 'storm';
        return next === gameState.weather ? (next === 'sun' ? 'rain' : 'sun') : next;
      }

      function noiseBuffer(sec) {
        const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * sec), audioCtx.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        return buf;
      }
      function setRainVolume(v) {
        if (!rainGain) {
          if (!v || !audioCtx) return;
          const src = audioCtx.createBufferSource(), hp = audioCtx.createBiquadFilter(), lp = audioCtx.createBiquadFilter();
          rainGain = audioCtx.createGain(); rainGain.gain.value = 0;
          src.buffer = noiseBuffer(3); src.loop = true;
          hp.type = 'highpass'; hp.frequency.value = 400; lp.type = 'lowpass'; lp.frequency.value = 5200;
          src.connect(hp); hp.connect(lp); lp.connect(rainGain); rainGain.connect(audioCtx.destination); src.start();
        }
        if (rainGain.level === v) return;
        rainGain.level = v; rainGain.gain.setTargetAtTime(v, audioCtx.currentTime, 0.4);
      }
      document.addEventListener('visibilitychange', () => { if (document.hidden) setRainVolume(0); });
      function playThunder(delay, volume) {
        if (!audioCtx) return;
        const t = audioCtx.currentTime + delay;
        const src = audioCtx.createBufferSource(), lp = audioCtx.createBiquadFilter(), gain = audioCtx.createGain();
        src.buffer = noiseBuffer(3.2);
        lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(90, t + 2.8);
        gain.gain.setValueAtTime(0.001, t); gain.gain.exponentialRampToValueAtTime(volume, t + 0.06);
        gain.gain.exponentialRampToValueAtTime(volume * 0.35, t + 0.5); gain.gain.exponentialRampToValueAtTime(volume * 0.7, t + 0.9);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 3);
        src.connect(lp); lp.connect(gain); gain.connect(audioCtx.destination); src.start(t);
      }

      function updateWeather(dt) {
        weatherTimer -= dt;
        if (gameState.scene === 'coke') { if (weatherBeforeCoke === null) weatherBeforeCoke = gameState.weather; }
        else if (weatherBeforeCoke !== null) { const back = weatherBeforeCoke; weatherBeforeCoke = null; setWeather(back, true); }
        const forced = forcedWeather();
        if (forced && gameState.weather !== forced) setWeather(forced, true);
        if (weatherTimer <= 0 && !activeDialogue && !gameState.modalOpen) setWeather(randomWeather());
        const w = WEATHER[gameState.weather], out = isOutdoor(gameState.scene);
        setRainVolume(w.sound * (out ? 1 : 0.25) * zsDuck());
        boltFlash = Math.max(0, boltFlash - dt * 3);
        if (gameState.weather === 'storm') {
          boltTimer -= dt;
          if (boltTimer <= 0) {
            boltTimer = 4 + Math.random() * 8; boltFlash = 1;
            const pts = []; let x = 0.1 + Math.random() * 0.8, y = 0;
            while (y < 0.55) { pts.push([x, y]); x += (Math.random() - 0.5) * 0.05; y += 0.03 + Math.random() * 0.05; }
            bolt = pts;
            playThunder(0.25 + Math.random() * 1.4, out ? 0.7 : 0.3);
          }
        }
        // одежда Иванны: мокнет на улице, медленно сохнет в помещении, после переодевания сухая
        if (gameState.playerOutfit !== wetOutfit) { wetOutfit = gameState.playerOutfit; playerWet = 0; }
        if (raining() && out) playerWet = Math.min(1, playerWet + dt / w.wet);
        else playerWet = Math.max(0, playerWet - dt / 120);
      }

      // капли и молния поверх уличной сцены (в координатах экрана)
      function drawWeather(cw, ch, ground, zoom) {
        const w = WEATHER[gameState.weather];
        if (!w.drops) { drips = []; streaks = []; return; }
        const t = Date.now() * 0.001, storm = gameState.weather === 'storm';
        ctx.fillStyle = (storm ? 'rgba(38,44,56,' : 'rgba(84,94,110,') + w.dim * (gameState.scene === 'coke' && touch3 ? 0.35 : 1) + ')'; ctx.fillRect(0, 0, cw, ch);
        const count = Math.round(w.drops * Math.max(0.5, Math.min(1.4, cw / 1200)));
        const len = storm ? 24 : 12, speed = storm ? 1100 : 620, slant = storm ? 0.32 : 0.1;
        ctx.strokeStyle = storm ? 'rgba(200,220,245,0.6)' : 'rgba(215,232,250,0.55)'; ctx.lineWidth = storm ? 1.4 : 1;
        const blockers = rainBlockers(cw, ground, zoom), impacts = [];
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const y = (i * 137.7 + t * speed * (0.85 + (i % 7) * 0.05)) % (ch + len) - len;
          const x = ((i * 89.3 - y * slant) % (cw + 40) + cw + 40) % (cw + 40) - 20;
          const hit = blockers.length ? rainHit(blockers, x, y, x - len * slant, y + len, slant) : null;
          if (!hit) { ctx.moveTo(x, y); ctx.lineTo(x - len * slant, y + len); }
          else if (hit.y > y) { ctx.moveTo(x, y); ctx.lineTo(hit.x, hit.y); impacts.push(hit); } // капля только что ударилась
        }
        ctx.stroke();
        impacts.forEach(hit => rainImpact(hit, storm, slant, ground, zoom));
        drawRainImpacts(ground, zoom);
        ctx.lineWidth = 1;
        // круги на лужах
        ctx.strokeStyle = 'rgba(220,235,255,0.4)'; ctx.lineWidth = 1;
        for (let i = 0; i < count / 8; i++) {
          const p = (t * 1.8 + i * 0.37) % 1, cycle = Math.floor(t * 1.8 + i * 0.37);
          const x = (i * 211.3 + cycle * 97.1) % cw, y = ground + 6 + ((i * 53 + cycle * 31) % Math.max(20, ch - ground - 10));
          ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.ellipse(x, y, 2 + p * 9, 1 + p * 3, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        if (boltFlash > 0) {
          ctx.fillStyle = 'rgba(225,235,255,' + boltFlash * 0.55 + ')'; ctx.fillRect(0, 0, cw, ch);
          if (bolt && boltFlash > 0.3) {
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.shadowColor = '#bfdbfe'; ctx.shadowBlur = 18;
            ctx.beginPath(); bolt.forEach((p, i) => i ? ctx.lineTo(p[0] * cw, p[1] * ch) : ctx.moveTo(p[0] * cw, p[1] * ch)); ctx.stroke();
            ctx.shadowBlur = 0;
          }
        }
      }

      // дождь за стеклом
      function rainPane(x, y, w, h) {
        if (!raining()) return;
        const storm = gameState.weather === 'storm', t = Date.now() * 0.001;
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        ctx.fillStyle = storm ? 'rgba(30,41,59,0.72)' : 'rgba(71,85,105,0.55)'; ctx.fillRect(x, y, w, h);
        const count = Math.ceil(w * h / (storm ? 260 : 700)), speed = storm ? 260 : 130, len = storm ? 14 : 8;
        ctx.strokeStyle = 'rgba(219,234,254,0.75)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const dy = (i * 47.3 + t * speed) % (h + len) - len, dx = (i * 31.7 + x) % w;
          ctx.moveTo(x + dx, y + dy); ctx.lineTo(x + dx - (storm ? 4 : 1), y + dy + len);
        }
        ctx.stroke();
        ctx.fillStyle = 'rgba(241,245,249,0.8)';
        for (let i = 0; i < count / 2; i++) ctx.fillRect(x + (i * 23.9) % w, y + (i * 41.3 + t * (3 + i % 5)) % h, 2, 3);
        if (boltFlash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + boltFlash * 0.85 + ')'; ctx.fillRect(x, y, w, h); }
        ctx.restore();
      }

      // мокрая одежда и волосы (в координатах персонажа)
      function drawWet(level, c, bob) {
        if (level < 0.05) return;
        const t = Date.now() * 0.001;
        ctx.fillStyle = 'rgba(8,20,45,' + 0.34 * level + ')';
        ctx.fillRect(-14, -64 + c - bob, 28, 36 - c * 0.3); ctx.fillRect(-10, -28 + c, 20, 24 - c);
        ctx.fillRect(-14, -74 + c - bob, 8, 16);
        ctx.fillStyle = 'rgba(224,242,254,' + 0.75 * level + ')';
        ctx.fillRect(-11, -60 + c - bob, 2, 9); ctx.fillRect(8, -46 + c - bob, 2, 7); ctx.fillRect(-4, -36 + c - bob, 2, 5);
        for (let i = 0; i < 4; i++) {
          const p = (t * 1.3 + i * 0.27) % 1;
          ctx.fillRect([-15, 13, -7, 6][i], -60 + i * 9 + c + p * 22, 2, 3);
        }
      }

      function paintSeatWindow(g, w, h) {
        const storm = gameState.weather === 'storm';
        g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, w, h);
        g.fillStyle = !raining() ? '#7dd3fc' : storm ? '#334155' : '#8695a8'; g.fillRect(25, 25, w - 50, h - 50);
        g.fillStyle = raining() ? '#94a3b8' : '#f8fafc'; g.fillRect(25, 360, w - 50, 115);
        g.fillStyle = '#475569'; g.fillRect(90, 190, 50, 200); g.fillRect(180, 260, 130, 130);
        if (raining()) {
          g.strokeStyle = 'rgba(226,240,255,0.7)'; g.lineWidth = 3; g.beginPath();
          for (let i = 0; i < (storm ? 220 : 80); i++) {
            const x = 30 + (i * 73.7) % (w - 60), y = 30 + (i * 131.3) % (h - 90);
            g.moveTo(x, y); g.lineTo(x - 6, y + (storm ? 30 : 16));
          }
          g.stroke();
        }
        g.fillStyle = '#e5e7eb'; g.fillRect(w / 2 - 8, 25, 16, h - 50); g.fillRect(25, h / 2 - 8, w - 50, 16);
      }

      function generateVendingQueue() {
        vendingQueue = [];
        leavingQueueNPCs = [];
        const count = raining() ? 0 : 3 + Math.floor(Math.random() * 3); // в дождь очереди нет
        const presets = [
          { jacketColor: '#1e3a8a', accentColor: '#f59e0b', helmetColor: '#facc15', pantsColor: '#1f2937', isOffice: false },
          { jacketColor: '#374151', accentColor: '#10b981', helmetColor: null, pantsColor: '#111827', isOffice: true, casual: 'jacket' },
          { jacketColor: '#7c2d12', accentColor: '#fbbf24', helmetColor: '#f8fafc', pantsColor: '#1e293b', isOffice: false },
          { jacketColor: '#0f766e', accentColor: '#e2e8f0', helmetColor: null, pantsColor: '#1f2937', isOffice: true, casual: 'hoodie' },
          { jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#fb923c', pantsColor: '#111827', isOffice: false }
        ];
        for (let i = 0; i < count; i++) {
          const p = presets[i % presets.length];
          vendingQueue.push({
            ...p,
            x: QUEUE_FIRST_X - i * QUEUE_STEP_X,
            targetX: QUEUE_FIRST_X - i * QUEUE_STEP_X,
            walkPhase: 0,
            buyTimer: 0,
            buyDuration: 4 + Math.random() * 2.5
          });
        }
      }

      function updateVendingQueue(dt) {
        if (gameState.scene !== 'yard') return;
        vendingQueue.forEach((npc, idx) => {
          npc.targetX = QUEUE_FIRST_X - idx * QUEUE_STEP_X;
          if (Math.abs(npc.x - npc.targetX) > 1.5) {
            const dir = Math.sign(npc.targetX - npc.x);
            npc.x += dir * 85 * dt;
            npc.walkPhase += dt * 10;
          } else {
            npc.x = npc.targetX;
            npc.walkPhase = 0;
          }
        });
        if (vendingQueue.length > 0) {
          const first = vendingQueue[0];
          if (Math.abs(first.x - first.targetX) <= 1.5) {
            first.buyTimer += dt;
            if (first.buyTimer >= first.buyDuration) {
              vendingQueue.shift();
              leavingQueueNPCs.push({
                ...first,
                dir: Math.random() < 0.5 ? -1 : 1,
                alpha: 1
              });
            }
          }
        }
        for (let i = leavingQueueNPCs.length - 1; i >= 0; i--) {
          const npc = leavingQueueNPCs[i];
          npc.x += npc.dir * 95 * dt;
          npc.walkPhase += dt * 11;
          npc.alpha = Math.max(0, npc.alpha - dt * 0.45);
          if (npc.alpha <= 0) leavingQueueNPCs.splice(i, 1);
        }
      }

      function generateWorkshopChatEvent() {
        workshopChat = null;
        const needed = introStep === 2 || isJobActive(); // по заданию Саня и Олег всегда на месте
        if (!needed && Math.random() > 0.65) return;
        const roll = Math.random();
        let topic = 'joke';
        let lines = [];
        let leaveAfter = false;

        if (needed || roll < 0.50) { // по заданию они травят анекдоты
          topic = 'joke';
          const joke = WORKSHOP_JOKES[Math.floor(Math.random() * WORKSHOP_JOKES.length)];
          lines = [
            { speaker: 0, text: 'Олег, слыхал свежий анекдот?' },
            { speaker: 1, text: 'Давай, Саня, валяй!' },
            { speaker: 0, text: joke },
            { speaker: 1, text: 'Ха-ха! Ну ты выдал!' }
          ];
        } else if (roll < 0.68) {
          topic = 'salary';
          lines = [
            { speaker: 0, text: 'А ты слышал, что хотят поднимать зарплату?' },
            { speaker: 1, text: 'Нет, не слыхал. А откудова ты об этом знаешь?' },
            { speaker: 0, text: 'Да вот, слух от бухгалтеров пошёл.' }
          ];
        } else if (roll < 0.85) {
          topic = 'shop';
          const store = Math.random() < 0.5 ? 'МаркетОпт' : 'АТБ';
          const items = ['хлеба', 'морковки', 'лука', 'конфет'];
          const pick = items[Math.floor(Math.random() * items.length)];
          lines = [
            { speaker: 0, text: 'После смены зайду в ' + store + '.' },
            { speaker: 1, text: 'А что брать будешь?' },
            { speaker: 0, text: 'Да так — ' + pick + ' домой взять.' }
          ];
        } else {
          topic = 'coffee';
          const agree = Math.random() < 0.5;
          leaveAfter = agree && !needed;
          lines = agree
            ? [
                { speaker: 0, text: 'Олег, пойдём кофе попьём?' },
                { speaker: 1, text: 'О, дело говоришь! Пошли.' }
              ]
            : [
                { speaker: 0, text: 'Олег, пойдём кофе попьём?' },
                { speaker: 1, text: 'Не, Саня, надо сварку добить.' }
              ];
        }

        workshopChat = {
          topic, lines, lineIdx: 0, timer: 0, lineDuration: 5.6,
          started: false, finished: false, leaveAfter, leaving: false, leaveAlpha: 1,
          x1: 1600, x2: 1662, nodPhase: 0, walkPhase: 0,
          w1: { name: 'Слесарь Саня', jacketColor: '#1d4ed8', accentColor: '#f59e0b', helmetColor: '#facc15', pantsColor: '#1e293b' },
          w2: { name: 'Сварщик Олег', jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#fb923c', pantsColor: '#374151' }
        };
      }

      function updateWorkshopChat(dt) {
        if (gameState.scene !== 'workshop' || !workshopChat || isZhdcInfected() || lightsOff() || powerFix) return;
        workshopChat.nodPhase += dt * 7;
        if (workshopChat.leaving) {
          workshopChat.x1 += 90 * dt; workshopChat.x2 += 90 * dt;
          workshopChat.walkPhase += dt * 10;
          workshopChat.leaveAlpha = Math.max(0, workshopChat.leaveAlpha - dt * 0.45);
          if (workshopChat.leaveAlpha <= 0 || workshopChat.x1 > WORKSHOP_WIDTH - 90) workshopChat = null;
          return;
        }
        if (workshopChat.finished) return;
        const inView = (workshopChat.x2 >= cameraX - 20) && (workshopChat.x1 <= cameraX + canvas.width + 20);
        if (!workshopChat.started) {
          if (inView) workshopChat.started = true; else return;
        }
        workshopChat.timer += dt;
        if (workshopChat.timer >= workshopChat.lineDuration) {
          workshopChat.timer = 0; workshopChat.lineIdx++;
          if (workshopChat.lineIdx >= workshopChat.lines.length) {
            if (workshopChat.leaveAfter) workshopChat.leaving = true;
            else workshopChat.finished = true;
          }
        }
      }

      function generateSmokingAreaEvent() {
        smokingAreaGroup = [];
        smokingChatState = { started: false, finished: false, lineIdx: 0, timer: 0, lineDuration: 5.4 };
        if (raining() || dayStage || Math.random() > 0.70) return;
        const count = 3 + Math.floor(Math.random() * 3);
        const presets = [
          { jacketColor: '#334155', accentColor: '#38bdf8', helmetColor: '#facc15', pantsColor: '#1e293b' },
          { jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#fb923c', pantsColor: '#374151' },
          { jacketColor: '#166534', accentColor: '#fde047', helmetColor: '#f8fafc', pantsColor: '#1f2937' },
          { jacketColor: '#7c2d12', accentColor: '#fed7aa', helmetColor: '#e2e8f0', pantsColor: '#292524' },
          { jacketColor: '#1e3a8a', accentColor: '#f59e0b', helmetColor: '#facc15', pantsColor: '#0f172a' }
        ];
        const baseLines = [
          'Ну что, скоро пересменка...',
          'Надоело уже в цеху шуметь.',
          'А ты в АТБ сегодня пойдёшь?',
          'Опять доплату задерживают.',
          WORKSHOP_JOKES[Math.floor(Math.random() * WORKSHOP_JOKES.length)]
        ];
        for (let i = 0; i < count; i++) {
          const p = presets[i % presets.length];
          smokingAreaGroup.push({
            ...p, x: 68 + i * 24, facing: i < count / 2 ? 1 : -1,
            nodPhase: Math.random() * Math.PI * 2, text: baseLines[i % baseLines.length]
          });
        }
      }

      function updateSmokingAreaChat(dt) {
        if (raining()) smokingAreaGroup.length = 0; // в дождь курить не выходят
        if (gameState.scene !== 'yard' || smokingAreaGroup.length === 0 || smokingChatState.finished) return;
        const inView = (185 >= cameraX) && (50 <= cameraX + canvas.width);
        if (!smokingChatState.started) {
          if (inView) smokingChatState.started = true; else return;
        }
        smokingChatState.timer += dt;
        if (smokingChatState.timer >= smokingChatState.lineDuration) {
          smokingChatState.timer = 0; smokingChatState.lineIdx++;
          if (smokingChatState.lineIdx >= smokingAreaGroup.length) smokingChatState.finished = true;
        }
      }

      // --- ЗВУКИ ---
      let audioCtx = null;
      let printerSoundTimer = null;
      let coffeeHumOsc = null;
      let coffeeHumGain = null;

      let masterGain = null, soundMuted = false;
      try { soundMuted = localStorage.getItem('smena.mute') === '1'; } catch (e) {}
      function toggleSound() {
        soundMuted = !soundMuted;
        try { localStorage.setItem('smena.mute', soundMuted ? '1' : '0'); } catch (e) {}
        if (masterGain) masterGain.gain.value = soundMuted ? 0 : 1;
        showToast(soundMuted ? '🔇 Звук выключен' : '🔊 Звук включён');
      }

      function ensureAudio() {
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) {
            audioCtx = new AC();
            // общий мастер-гейн: все звуки игры идут через него
            masterGain = audioCtx.createGain(); masterGain.gain.value = soundMuted ? 0 : 1;
            masterGain.connect(audioCtx.destination);
            Object.defineProperty(audioCtx, 'destination', { value: masterGain });
          }
        }
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      }

      function playPaperRustle() {
        try {
          ensureAudio();
          if (!audioCtx) return;
          const dur = 0.08;
          const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * dur, audioCtx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) * 0.22;
          const src = audioCtx.createBufferSource();
          src.buffer = buffer;
          const filter = audioCtx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.value = 1800;
          src.connect(filter); filter.connect(audioCtx.destination);
          src.start();
        } catch (e) {}
      }

      function playCoinSound() {
        try {
          ensureAudio();
          if (!audioCtx) return;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1180, audioCtx.currentTime);
          osc.frequency.setValueAtTime(1580, audioCtx.currentTime + 0.06);
          gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.start(); osc.stop(audioCtx.currentTime + 0.2);
        } catch (e) {}
      }

      // Звук банка «Приват24» (privat-bank.mp3) при зачислении или списании денег
      function playBankSound() {
        try {
          ensureAudio();
          if (audioCtx && sfxBuffers.bank) {
            const src = audioCtx.createBufferSource(), gain = audioCtx.createGain();
            src.buffer = sfxBuffers.bank;
            gain.gain.value = 0.85;
            src.connect(gain); gain.connect(audioCtx.destination);
            src.start();
            return;
          }
          if (!sfxDecoding) loadSfx();
        } catch (e) {}
        playCoinSound();
      }

      const SFX_DATA = {
        tree: 'sound/tree.mp3',
        coffee: 'sound/coffee.mp3',
        print: 'sound/print.mp3',
        spray: 'sound/spray.mp3',
        paper: 'sound/paper.mp3',
        door: 'sound/door.mp3'
      };
      SFX_DATA.bank = 'sound/bank.mp3'; // звук уведомления Приват24 (privat-bank.mp3)
      const sfxBuffers = {};
      let sfxDecoding = false;
      let coffeeSound = null, printSound = null;

      function loadSfx() {
        ensureAudio();
        if (sfxDecoding || !audioCtx) return;
        sfxDecoding = true;
        for (const key in SFX_DATA) {
          fetch(SFX_DATA[key]).then(r => r.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data, buf => { sfxBuffers[key] = buf; }))
            .catch(e => console.warn('Нет звука:', key, e));
        }
      }
      ['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, loadSfx, { passive: true }));

      function playShot(name) {
        ensureAudio();
        if (!audioCtx || !sfxBuffers[name]) return;
        const src = audioCtx.createBufferSource(); src.buffer = sfxBuffers[name]; src.connect(audioCtx.destination); src.start();
      }

      // Зацикленный звук; возвращает функцию плавной остановки
      function loopSfx(name, volume) {
        ensureAudio();
        const buf = sfxBuffers[name];
        if (!audioCtx || !buf) return null;
        const src = audioCtx.createBufferSource(), gain = audioCtx.createGain();
        src.buffer = buf; src.loop = true;
        src.loopStart = 0.2; src.loopEnd = buf.duration - 0.2;
        gain.gain.setValueAtTime(0, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(volume, audioCtx.currentTime + 0.08);
        src.connect(gain); gain.connect(audioCtx.destination);
        src.start();
        return () => {
          gain.gain.cancelScheduledValues(audioCtx.currentTime);
          gain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.07);
          src.stop(audioCtx.currentTime + 0.4);
        };
      }

      function startPrinterSoundLoop() { stopPrinterSoundLoop(); printSound = loopSfx('print', 0.8); }
      function stopPrinterSoundLoop() { if (printSound) { printSound(); printSound = null; } }
      function startCoffeeMachineSound() { stopCoffeeMachineSound(); coffeeSound = loopSfx('coffee', 0.6); }
      function stopCoffeeMachineSound() { if (coffeeSound) { coffeeSound(); coffeeSound = null; } }

