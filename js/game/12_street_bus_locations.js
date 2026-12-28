      // --- КРАСНЫЕ БУКВЫ «ЮЖКОКС» НА КРЫШЕ ЗАВОДОУПРАВЛЕНИЯ ---
      function drawRedRoofSign(x, y, size) {
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.font = '900 ' + size + 'px Inter, sans-serif';
        const w = ctx.measureText('ЮЖКОКС').width;
        ctx.fillStyle = '#475569';
        ctx.fillRect(x - w / 2 - 6, y - 4, w + 12, 3);
        for (let k = 0; k < 6; k++) ctx.fillRect(x - w / 2 + k * w / 5 - 1, y - 4, 3, 6);
        ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff';
        ctx.strokeText('ЮЖКОКС', x, y - 6);
        ctx.shadowColor = 'rgba(220,38,38,0.7)'; ctx.shadowBlur = 8;
        ctx.fillStyle = '#c8102e';
        ctx.fillText('ЮЖКОКС', x, y - 6);
        ctx.restore();
      }

      // --- АВТОБУС И РАБОЧИЕ СМЕНЫ ---
      const BUS_DRIVE_TIME = 3.5;
      const BUS_ARRIVE_AT = 10;     // секунд от начала игры до остановки
      const WORKER_COUNT = 8;
      let bus, streetWorkers, insideWorkers;

      function resetBus() {
        bus = { time: BUS_ARRIVE_AT - BUS_DRIVE_TIME - 0.3, x: -3000, phase: 'wait', spawned: 0, spawnTimer: 0.8, speed: 0 };
        streetWorkers = []; insideWorkers = [];
      }
      resetBus();

      // --- ЗВУК АВТОБУСА (нарезка из MP3, моно 48 кбит/с) ---
      const BUS_SOUND_DATA = {
        arrive: 'sound/arrive.mp3',
        unload: 'sound/unload.mp3',
        leave: 'sound/leave.mp3'
      };
      const busBuffers = {};
      let busSound = null;       // { phase, src, gain }
      let busPhaseSeen = 'wait';
      let busPhaseStart = 0;
      let busDecoding = false;

      function loadBusSounds() {
        if (busDecoding || !audioCtx) return;
        busDecoding = true;
        for (const key in BUS_SOUND_DATA) {
          fetch(BUS_SOUND_DATA[key]).then(r => r.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data, buf => { busBuffers[key] = buf; }))
            .catch(e => console.warn('Нет звука:', key, e));
        }
      }

      // Браузер разрешает звук только после первого касания или клавиши
      ['pointerdown', 'touchstart', 'keydown'].forEach(ev =>
        window.addEventListener(ev, () => { ensureAudio(); loadBusSounds(); }, { passive: true }));

      function stopBusSound() {
        if (!busSound) return;
        const { src, gain } = busSound;
        gain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.2);
        src.stop(audioCtx.currentTime + 1);
        busSound = null;
      }

      function updateBusSound() {
        if (bus.phase !== busPhaseSeen) { busPhaseSeen = bus.phase; busPhaseStart = bus.time; }
        if (busSound && busSound.phase !== bus.phase) stopBusSound();
        const buf = busBuffers[bus.phase];
        if (!buf || !audioCtx || audioCtx.state !== 'running') return;

        // Громкость: у остановки полная, в проходной глуше, дальше не слышно
        let volume = gameState.scene === 'checkpoint_street' ? 0.8 : gameState.scene === 'checkpoint' ? 0.15 : 0;
        if (bus.phase === 'unload') volume *= 0.6;
        if (gameState.scene === 'checkpoint_street') {
          const dist = Math.abs(gameState.playerX - (bus.x + BUS_LENGTH / 2));
          volume *= Math.max(0.15, 1 - Math.max(0, dist - 400) / 1200);
        }

        if (!busSound) {
          const offset = bus.time - busPhaseStart;
          const loop = bus.phase === 'unload';
          if (!loop && offset >= buf.duration) return;
          const src = audioCtx.createBufferSource(), gain = audioCtx.createGain();
          src.buffer = buf; src.loop = loop;
          if (loop) { src.loopStart = 0.2; src.loopEnd = buf.duration - 0.2; }
          gain.gain.value = 0;
          src.connect(gain); gain.connect(audioCtx.destination);
          src.start(0, loop ? 0.2 : offset);
          busSound = { phase: bus.phase, src, gain };
        }
        busSound.gain.gain.setTargetAtTime(volume, audioCtx.currentTime, 0.15);
      }

      function makeWorker(i) {
        const jackets = ['#1e3a8a', '#365314', '#7c2d12', '#334155', '#581c87', '#0f766e', '#4b5563', '#9f1239'];
        const caps = ['#111827', '#1d4ed8', '#b45309', '#475569', '#166534', '#7f1d1d', '#0f172a', '#6b21a8'];
        return {
          x: BUS_STOP_X + BUS_LENGTH - 45, alpha: 0, leaving: false, walkPhase: 0,
          speed: 62 + Math.random() * 18,
          jacketColor: jackets[i % jackets.length], accentColor: jackets[(i + 3) % jackets.length],
          pantsColor: i % 2 ? '#1f2937' : '#374151', helmetColor: caps[i % caps.length]
        };
      }

      // Плавно появиться, дойти до двери, плавно исчезнуть
      function walkWorkers(list, doorX, dt, onGone) {
        for (let i = list.length - 1; i >= 0; i--) {
          const n = list[i];
          if (!n.leaving) {
            n.alpha = Math.min(1, n.alpha + dt * 1.6);
            n.x = Math.min(doorX, n.x + n.speed * dt);
            n.walkPhase += dt * n.speed / 14;
            if (n.x >= doorX) { n.leaving = true; n.walkPhase = 0; }
          } else {
            n.alpha -= dt * 1.4;
            if (n.alpha <= 0) { list.splice(i, 1); if (onGone) onGone(n); }
          }
        }
      }

      function updateBus(dt) {
        bus.time += dt;
        if (bus.phase === 'wait' && bus.time >= BUS_ARRIVE_AT - BUS_DRIVE_TIME) bus.phase = 'arrive';
        if (bus.phase === 'arrive') {
          const k = Math.min(1, (bus.time - (BUS_ARRIVE_AT - BUS_DRIVE_TIME)) / BUS_DRIVE_TIME);
          const from = -BUS_LENGTH - 900;
          bus.x = from + (BUS_STOP_X - from) * (1 - Math.pow(1 - k, 3));
          if (k >= 1) bus.phase = 'unload';
        } else if (bus.phase === 'unload' && bus.evening) { // вечером ждёт, пока Иванна не сядет
          if (bus.boarded && (bus.spawnTimer -= dt) <= 0) bus.phase = 'leave';
        } else if (bus.phase === 'unload') {
          bus.spawnTimer -= dt;
          if (bus.spawnTimer <= 0) {
            if (bus.spawned < WORKER_COUNT) {
              streetWorkers.push(makeWorker(bus.spawned++));
              bus.spawnTimer = 1.5;
            } else bus.phase = 'leave';
          }
        } else if (bus.phase === 'leave') {
          bus.speed = Math.min(320, bus.speed + 70 * dt);
          bus.x += bus.speed * dt;
          if (bus.x > CP_STREET_WIDTH + 1200) bus.phase = 'gone';
        }
        walkWorkers(streetWorkers, CP_STREET_DOOR_X, dt, n => {
          insideWorkers.push({ ...n, x: 110, alpha: 0, leaving: false });
        });
        walkWorkers(insideWorkers, 1090, dt);
      }

      function isTurnstileLit() {
        return Date.now() < turnstileOpenUntil || insideWorkers.some(n => Math.abs(n.x - CP_TURNSTILE_X) < 55);
      }

      function drawWorker(n, groundY) {
        ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, n.alpha));
        react(n, n.x, () => drawCharacter(n.x, groundY, { facing: 1, walkPhase: n.walkPhase, jacketColor: n.jacketColor, accentColor: n.accentColor, pantsColor: n.pantsColor, helmetColor: n.helmetColor }));
        ctx.restore();
      }

      // Красно-бежевый «Икарус», мордой вправо
      function drawBus(x, baseY) {
        if (bus.phase === 'wait' || bus.phase === 'gone') return;
        const w = BUS_LENGTH, top = baseY - 160;
        ctx.save(); ctx.translate(x, 0);
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(10, baseY - 6, w - 16, 6);
        ctx.fillStyle = '#c4272e'; ctx.beginPath(); ctx.roundRect(0, top, w, 142, [16, 22, 8, 8]); ctx.fill();
        ctx.fillStyle = '#d9532f'; ctx.fillRect(60, top - 9, 50, 10); ctx.fillRect(270, top - 9, 56, 10);
        ctx.fillStyle = '#e8dcc0'; ctx.fillRect(0, baseY - 62, w - 62, 44);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, baseY - 66, w, 4);
        for (let i = 0; i < 6; i++) {
          const wx = 16 + i * 60;
          ctx.fillStyle = '#1f2937'; ctx.fillRect(wx, top + 18, 52, 56);
          ctx.fillStyle = '#64748b'; ctx.fillRect(wx + 3, top + 21, 46, 50);
          ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(wx + 3, top + 21, 46, 14);
        }
        // Передняя дверь
        const open = bus.phase === 'unload';
        ctx.fillStyle = open ? '#111827' : '#a81f26'; ctx.fillRect(w - 94, top + 18, 40, 124);
        if (open) { ctx.fillStyle = '#c4272e'; ctx.fillRect(w - 94, top + 18, 7, 124); ctx.fillRect(w - 61, top + 18, 7, 124); }
        else { ctx.fillStyle = '#64748b'; ctx.fillRect(w - 89, top + 24, 30, 64); ctx.fillStyle = '#a81f26'; ctx.fillRect(w - 75, top + 18, 2, 124); }
        // Лобовое стекло, бампер, фары
        ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.roundRect(w - 46, top + 14, 46, 74, [4, 16, 2, 2]); ctx.fill();
        ctx.fillStyle = 'rgba(186,230,253,0.35)'; ctx.fillRect(w - 40, top + 20, 34, 62);
        ctx.fillStyle = '#111827'; ctx.fillRect(w - 50, baseY - 40, 56, 24);
        ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(w - 6, baseY - 28, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(w - 2, top + 30); ctx.lineTo(w + 14, top + 34); ctx.lineTo(w + 14, top + 58); ctx.stroke();
        ctx.fillStyle = '#f8fafc'; ctx.font = 'italic bold 13px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText('Ikarus', w - 26, baseY - 50);
        // Колёса
        const spin = x / 22;
        [86, w - 140].forEach(cx => {
          ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(cx, baseY - 20, 27, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#6b7280'; ctx.beginPath(); ctx.arc(cx, baseY - 20, 14, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(cx - Math.cos(spin) * 12, baseY - 20 - Math.sin(spin) * 12);
          ctx.lineTo(cx + Math.cos(spin) * 12, baseY - 20 + Math.sin(spin) * 12); ctx.stroke();
        });
        ctx.restore();
      }

      // --- УЛИЦА ПЕРЕД ПРОХОДНОЙ ---
      function drawSpruce(x, baseY, h) {
        ctx.fillStyle = '#5b3a1e'; ctx.fillRect(x - 6, baseY - 22, 12, 22);
        const tiers = 7;
        for (let i = 0; i < tiers; i++) {
          const y = baseY - 16 - i * (h - 30) / tiers;
          const w = h * 0.24 * (1 - i / (tiers + 1.5));
          ctx.fillStyle = i % 2 ? '#1f5c46' : '#17483a';
          ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x, y - h / 4.2); ctx.lineTo(x + w, y);
          ctx.quadraticCurveTo(x, y + 10, x - w, y); ctx.fill();
        }
      }

      function drawBush(x, y, r, color, flowers) {
        ctx.fillStyle = color;
        [[-r * 0.8, 0, r * 0.75], [0, -r * 0.4, r], [r * 0.8, 0, r * 0.75]].forEach(([dx, dy, rr]) => {
          ctx.beginPath(); ctx.arc(x + dx, y + dy, rr, 0, Math.PI * 2); ctx.fill();
        });
        if (flowers) {
          ctx.fillStyle = '#f43f5e';
          [[-12, -10], [4, -18], [14, -4]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, 3, 0, Math.PI * 2); ctx.fill(); });
        }
      }

      function drawPratSign(x, groundY) {
        const pole = (px, top) => {
          ctx.fillStyle = '#8b95a3'; ctx.fillRect(px - 4, top, 8, groundY - top);
          ctx.fillStyle = '#cbd5e1'; ctx.fillRect(px - 4, top, 3, groundY - top);
        };
        const bar = (x1, x2, y) => { ctx.fillStyle = '#aab3bf'; ctx.fillRect(x1, y, x2 - x1, 6); };
        pole(x - 132, groundY - 285); pole(x - 106, groundY - 270); pole(x - 80, groundY - 255);
        pole(x + 124, groundY - 182); pole(x + 148, groundY - 172); pole(x + 172, groundY - 165);
        bar(x + 74, x + 228, groundY - 152); bar(x - 230, x + 244, groundY - 122); bar(x - 230, x + 244, groundY - 68);
        ctx.save();
        ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
        ctx.shadowColor = 'rgba(15,23,42,0.55)'; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 3; ctx.shadowBlur = 3;
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 40px Inter, sans-serif';
        ctx.fillText('ПрАТ', x - 196, groundY - 76, 106);
        ctx.font = '900 62px Inter, sans-serif';
        ctx.fillText('ЮЖКОКС', x - 66, groundY - 68, 300);
        ctx.restore();
      }

      // --- ПРОХОДНАЯ ВНУТРИ ---
      function drawGuard(x, groundY, facing) {
        drawCharacter(x, groundY, { facing, walkPhase: guardTrip && x === guardTrip.x ? guardTrip.walk : 0, jacketColor: '#111827', accentColor: '#1f2937', pantsColor: '#1f2937', helmetColor: null });
        ctx.save(); ctx.translate(x, groundY); ctx.scale(facing, 1);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(-12, -91, 24, 8); ctx.fillRect(4, -85, 13, 3);
        ctx.fillStyle = '#facc15'; ctx.fillRect(-2, -89, 5, 4);
        ctx.restore();
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 7px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('ОХРАНА', x, groundY - 44);
      }

      function drawPvcDoor(x, groundY, label) {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(x - 46, groundY - 134, 92, 134);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.strokeRect(x - 46, groundY - 134, 92, 134);
        ctx.fillStyle = '#93c5fd'; ctx.fillRect(x - 36, groundY - 124, 72, 72); ctx.fillRect(x - 36, groundY - 42, 72, 32);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.moveTo(x - 30, groundY - 58); ctx.lineTo(x + 6, groundY - 120); ctx.lineTo(x + 20, groundY - 120); ctx.lineTo(x - 16, groundY - 58); ctx.fill();
        rainPane(x - 36, groundY - 124, 72, 72);
        ctx.fillStyle = '#475569'; ctx.fillRect(x + 24, groundY - 58, 14, 5);
        ctx.fillStyle = '#15803d'; ctx.fillRect(x - 48, groundY - 164, 96, 22);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(label, x, groundY - 149);
      }

      // Металл: вертикальный цилиндр с бликом
      function cpSteel(x, w) {
        const g = ctx.createLinearGradient(x, 0, x + w, 0);
        g.addColorStop(0, '#5b6673'); g.addColorStop(0.22, '#eef2f6'); g.addColorStop(0.42, '#aeb8c4');
        g.addColorStop(0.75, '#7b8695'); g.addColorStop(1, '#4a5461');
        return g;
      }
      function cpBox(x, y, w, h, fill, r = 0) {
        ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
      }
      function cpText(str, x, y, size, color, maxW) {
        ctx.fillStyle = color; ctx.font = 'bold ' + size + 'px Inter, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(str, x, y, maxW);
      }
      function cpLine(points, color, width = 1) {
        ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(points[0], points[1]);
        for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
        ctx.stroke();
      }
      function cpScrews(x, y, w, h) {
        [[x + 4, y + 4], [x + w - 4, y + 4], [x + 4, y + h - 4], [x + w - 4, y + h - 4]].forEach(([sx, sy]) => {
          ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(sx, sy, 1.6, 0, Math.PI * 2); ctx.fill();
        });
      }
      function cpShadow(x, y, rx, a = 0.28) {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, 'rgba(15,23,42,' + a + ')'); g.addColorStop(1, 'rgba(15,23,42,0)');
        ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.22); ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }

      // --- Стены, потолок и пол: рисуются один раз в отдельный холст ---
      const CP_UP = 1100, CP_DOWN = 420, CP_RES = 1.5;
      let cpBackdrop = null;
      function buildCpBackdrop() {
        const canvas2 = document.createElement('canvas');
        canvas2.width = CP_WIDTH * CP_RES; canvas2.height = (CP_UP + CP_DOWN) * CP_RES;
        const c = canvas2.getContext('2d');
        c.scale(CP_RES, CP_RES); c.translate(0, CP_UP); // y = 0 — линия пола
        let seed = 7;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const rect = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
        const grad = (x1, y1, x2, y2, ...stops) => {
          const g = c.createLinearGradient(x1, y1, x2, y2);
          stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
          return g;
        };
        const speckle = (x, y, w, h, n) => {
          for (let i = 0; i < n; i++) {
            const s = rnd() < 0.92 ? 1 + rnd() : 2 + rnd() * 2;
            rect(x + rnd() * (w - s), y + rnd() * (h - s), s, s, rnd() < 0.5 ? 'rgba(30,41,59,0.17)' : 'rgba(241,245,249,0.17)');
          }
        };
        const blot = (x, y, r, color) => {
          const g = c.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
        };
        const crack = (x, y, len, dir) => {
          const pts = [[x, y]];
          for (let i = 0; i < len; i++) { x += dir * (3 + rnd() * 6); y += 2 + rnd() * 7; pts.push([x, y]); }
          [['rgba(255,255,255,0.28)', 1.2], ['rgba(45,55,72,0.55)', 0]].forEach(([color, off]) => {
            c.strokeStyle = color; c.lineWidth = 0.9; c.beginPath();
            pts.forEach(([px, py], i) => i ? c.lineTo(px + off, py) : c.moveTo(px + off, py));
            c.stroke();
          });
        };

        // Бетонные панели с прежней сеткой швов
        for (let x = 0; x < CP_WIDTH; x += 120) for (let y = 0, r = 0; y > -CP_UP; y -= 90, r++) {
          const tone = ((x / 120 + r) % 2 ? 160 : 151) + Math.floor(rnd() * 9) - 4;
          rect(x, y - 90, 120, 90, `rgb(${tone},${tone + 5},${tone + 11})`);
          for (let i = 0; i < 3; i++) blot(x + 20 + rnd() * 80, y - 70 + rnd() * 50, 14 + rnd() * 26,
            rnd() < 0.5 ? 'rgba(51,65,85,0.11)' : 'rgba(248,250,252,0.13)');
          speckle(x, y - 90, 120, 90, 150);
          rect(x, y - 90, 120, 2, 'rgba(255,255,255,0.28)'); rect(x, y - 90, 2, 90, 'rgba(255,255,255,0.2)');
          rect(x + 118, y - 90, 2, 90, 'rgba(51,65,85,0.55)'); rect(x, y - 2, 120, 2, 'rgba(51,65,85,0.55)');
          [[10, 12], [110, 12], [10, 78], [110, 78]].forEach(([dx, dy]) => {
            c.fillStyle = 'rgba(51,65,85,0.45)'; c.beginPath(); c.arc(x + dx, y - dy, 2, 0, Math.PI * 2); c.fill();
          });
        }
        [[196, -262, 7, 1], [618, -176, 8, -1], [860, -268, 6, 1], [1180, -200, 9, -1], [42, -282, 5, 1],
         [420, -470, 9, 1], [990, -420, 7, -1]].forEach(a => crack(...a));
        // Потёки от стыков
        for (let i = 0; i < 22; i++) {
          const x = rnd() * CP_WIDTH, y = -90 * (2 + Math.floor(rnd() * 3)), h = 24 + rnd() * 60;
          rect(x, y, 2 + rnd() * 5, h, grad(0, y, 0, y + h, 'rgba(71,85,105,0.3)', 'rgba(71,85,105,0)'));
        }

        // Крашеная нижняя панель, отбойный кант и плинтус
        rect(0, -90, CP_WIDTH, 90, grad(0, -90, 0, 0, '#64788c', '#52657a', '#46576b'));
        speckle(0, -90, CP_WIDTH, 90, 1100);
        for (let x = 0; x < CP_WIDTH; x += 120) { rect(x, -90, 1, 90, 'rgba(15,23,42,0.35)'); rect(x + 1, -90, 1, 90, 'rgba(255,255,255,0.12)'); }
        for (let i = 0; i < 90; i++) rect(rnd() * CP_WIDTH, -26 + rnd() * 18, 2 + rnd() * 9, 1, 'rgba(203,213,225,0.4)');
        rect(0, -94, CP_WIDTH, 5, grad(0, -94, 0, -89, '#e2e8f0', '#64748b'));
        rect(0, -9, CP_WIDTH, 9, grad(0, -9, 0, 0, '#475569', '#1f2937'));

        // Потолок: перекрытие, балки, трубы, кабельный лоток
        rect(0, -CP_UP, CP_WIDTH, CP_UP - 302, grad(0, -600, 0, -302, '#2b333f', '#4b5563'));
        speckle(0, -520, CP_WIDTH, 218, 1600);
        for (let x = 0; x <= CP_WIDTH; x += 240) {
          rect(x - 12, -CP_UP, 24, CP_UP - 318, grad(x - 12, 0, x + 12, 0, '#232a35', '#556070', '#232a35'));
        }
        [[-372, 14, '#64748b'], [-352, 9, '#7f5f4a']].forEach(([y, h, color]) => {
          rect(0, y, CP_WIDTH, h, color); rect(0, y + 1, CP_WIDTH, 3, 'rgba(255,255,255,0.3)'); rect(0, y + h - 3, CP_WIDTH, 3, 'rgba(0,0,0,0.3)');
          for (let x = 60; x < CP_WIDTH; x += 190) rect(x, y - 2, 7, h + 4, '#2f3946');
        });
        rect(0, -336, CP_WIDTH, 3, '#94a3b8'); rect(0, -324, CP_WIDTH, 3, '#64748b');
        for (let x = 0; x < CP_WIDTH; x += 16) rect(x, -336, 2, 15, '#7b8695');
        [['#111827', -329], ['#1e3a8a', -332]].forEach(([color, y]) => rect(0, y, CP_WIDTH, 2.5, color));
        rect(0, -318, CP_WIDTH, 18, grad(0, -318, 0, -300, '#8b95a3', '#4b5563'));
        for (let x = 30; x < CP_WIDTH; x += 80) { c.fillStyle = '#cbd5e1'; c.beginPath(); c.arc(x, -309, 2.2, 0, Math.PI * 2); c.fill(); }
        rect(0, -300, CP_WIDTH, 26, grad(0, -300, 0, -274, 'rgba(15,23,42,0.45)', 'rgba(15,23,42,0)'));

        // Подвесы и мягкое свечение светильников (без лучей и конусов)
        [200, 600, 1000].forEach(x => {
          rect(x - 42, -302, 3, 40, '#64748b'); rect(x + 39, -302, 3, 40, '#64748b');
          c.save(); c.translate(x, -251); c.scale(1, 0.55); blot(0, 0, 170, 'rgba(254,249,225,0.3)'); c.restore();
        });
        // Кабель-каналы, распредкоробки, розетки
        rect(0, -232, CP_WIDTH, 5, '#cbd5e1'); rect(0, -228, CP_WIDTH, 1.5, 'rgba(51,65,85,0.6)');
        [480, 940].forEach(x => { rect(x - 2, -230, 4, 20, '#cbd5e1'); rect(x - 8, -234, 16, 11, '#e2e8f0'); });
        [[206, -44], [582, -44], [1022, -44]].forEach(([x, y]) => {
          rect(x, y, 14, 14, '#e2e8f0'); rect(x + 3, y + 5, 3, 3, '#334155'); rect(x + 8, y + 5, 3, 3, '#334155');
        });
        // Мягкие тени от объектов на стене
        c.save(); c.shadowColor = 'rgba(15,23,42,0.6)'; c.shadowBlur = 24; c.shadowOffsetX = 12; c.shadowOffsetY = 12;
        [[64, -134, 92, 134], [464, -134, 92, 134], [1044, -134, 92, 134], [260, -165, 180, 165], [900, -140, 110, 62]]
          .forEach(([x, y, w, h]) => rect(x, y, w, h, '#64748b'));
        c.restore();

        // Пол: бетонные плиты, дорожка износа, разметка
        for (let x = 0; x < CP_WIDTH; x += 100) for (let y = 0, r = 0; y < CP_DOWN; y += 44, r++) {
          const tone = ((x / 100 + r) % 2 ? 108 : 116) + Math.floor(rnd() * 7) - 3;
          rect(x, y, 100, 44, `rgb(${tone},${tone + 7},${tone + 18})`);
          blot(x + 20 + rnd() * 60, y + 22, 18 + rnd() * 14, rnd() < 0.5 ? 'rgba(30,41,59,0.14)' : 'rgba(226,232,240,0.1)');
          speckle(x, y, 100, 44, 80);
          rect(x, y, 100, 1.5, 'rgba(255,255,255,0.2)'); rect(x, y + 42.5, 100, 1.5, 'rgba(30,41,59,0.6)');
          rect(x + 98.5, y, 1.5, 44, 'rgba(30,41,59,0.6)');
        }
        c.save(); c.translate(600, 22); c.scale(1, 0.05); blot(0, 0, 560, 'rgba(226,232,240,0.22)'); c.restore();
        for (let i = 0; i < 130; i++) rect(80 + rnd() * 1040, 4 + rnd() * 34, 3 + rnd() * 9, 1.2, 'rgba(30,41,59,0.28)');
        [[300, 48, 5, 1], [905, 96, 6, -1], [150, 140, 5, 1]].forEach(a => crack(...a));
        [200, 600, 1000].forEach(x => { c.save(); c.translate(x, 70); c.scale(1, 0.28); blot(0, 0, 130, 'rgba(254,249,225,0.16)'); c.restore(); });
        for (let x = 628; x < 772; x += 18) rect(x, 30, 11, 4, 'rgba(202,166,55,0.8)');
        rect(0, 0, CP_WIDTH, 16, grad(0, 0, 0, 16, 'rgba(15,23,42,0.4)', 'rgba(15,23,42,0)'));
        // Затемнение по краям и внизу
        rect(0, -CP_UP, 90, CP_UP + CP_DOWN, grad(0, 0, 90, 0, 'rgba(15,23,42,0.28)', 'rgba(15,23,42,0)'));
        rect(CP_WIDTH - 90, -CP_UP, 90, CP_UP + CP_DOWN, grad(CP_WIDTH - 90, 0, CP_WIDTH, 0, 'rgba(15,23,42,0)', 'rgba(15,23,42,0.28)'));
        rect(0, 60, CP_WIDTH, CP_DOWN - 60, grad(0, 60, 0, CP_DOWN, 'rgba(15,23,42,0)', 'rgba(15,23,42,0.3)'));
        return canvas2;
      }

      function cpLamp(x, y) {
        cpBox(x - 62, y - 9, 124, 10, cpSteel(x - 62, 124), 2);
        ctx.save(); ctx.shadowColor = 'rgba(254,249,195,0.9)'; ctx.shadowBlur = 14;
        cpBox(x - 55, y, 110, 9, '#fefce8', 3); ctx.restore();
        cpBox(x - 52, y + 2, 104, 2, '#ffffff'); cpBox(x - 61, y - 1, 7, 12, '#64748b', 2); cpBox(x + 54, y - 1, 7, 12, '#64748b', 2);
        [-18, 18].forEach(d => cpBox(x + d, y, 2, 9, 'rgba(148,163,184,0.6)'));
      }

      // Дверь проходной (размеры и место те же)
      function cpDoor(x, groundY, label) {
        const y = groundY - 134;
        cpBox(x - 49, y - 4, 98, 138, '#475569', 2);
        cpBox(x - 46, y, 92, 134, cpSteel(x - 46, 92)); cpBox(x - 43, y + 3, 86, 131, '#e8edf2');
        [[y + 10, 72], [y + 92, 32]].forEach(([gy, h]) => {
          cpBox(x - 38, gy - 2, 76, h + 4, '#334155', 2);
          const g = ctx.createLinearGradient(x - 36, gy, x + 36, gy + h);
          g.addColorStop(0, '#b8d6ec'); g.addColorStop(0.5, '#7ba7c9'); g.addColorStop(1, '#4f7596');
          cpBox(x - 36, gy, 72, h, g);
          ctx.save(); ctx.beginPath(); ctx.rect(x - 36, gy, 72, h); ctx.clip();
          [[-22, 16], [2, 6]].forEach(([dx, w]) => {
            ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath();
            ctx.moveTo(x + dx, gy + h); ctx.lineTo(x + dx + 34, gy); ctx.lineTo(x + dx + 34 + w, gy); ctx.lineTo(x + dx + w, gy + h); ctx.fill();
          });
          ctx.restore();
        });
        rainPane(x - 36, y + 10, 72, 72);
        cpBox(x - 43, y + 122 + 4, 86, 7, cpSteel(x - 43, 86));
        [18, 66, 112].forEach(d => cpBox(x - 47, y + d, 5, 11, '#64748b', 1));
        cpBox(x + 27, y + 68, 9, 24, cpSteel(x + 27, 9), 2); // накладка замка
        cpBox(x + 17, y + 75, 18, 5, '#1f2937', 2); cpBox(x + 19, y + 75.5, 14, 1.5, '#cbd5e1');
        ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.arc(x + 31.5, y + 86, 2, 0, Math.PI * 2); ctx.fill();
        cpBox(x + 2, y - 1, 24, 6, '#475569', 2); cpLine([x + 24, y + 2, x + 40, y - 3], '#475569', 2); // доводчик
        const ly = groundY - 164;
        cpBox(x - 48, ly + 3, 96, 22, 'rgba(15,23,42,0.35)', 3);
        const lg = ctx.createLinearGradient(0, ly, 0, ly + 22); lg.addColorStop(0, '#1f7a46'); lg.addColorStop(1, '#14532d');
        cpBox(x - 48, ly, 96, 22, lg, 3);
        ctx.strokeStyle = '#d1fae5'; ctx.lineWidth = 1; ctx.strokeRect(x - 46, ly + 2, 92, 18);
        cpText(label, x, ly + 15, 10, '#ffffff', 86);
      }

      function cpBooth(groundY) {
        const bx = 260, bw = 180, wy = groundY - 138, deskY = groundY - 54;
        cpBox(bx - 3, groundY - 169, bw + 6, 7, cpSteel(bx - 3, bw + 6), 2);
        cpBox(bx, groundY - 165, bw, 165, '#dfe5ec'); cpBox(bx, groundY - 165, 6, 165, '#f8fafc'); cpBox(bx + bw - 6, groundY - 165, 6, 165, '#a9b4c2');

        // Внутри поста
        ctx.save(); ctx.beginPath(); ctx.rect(bx + 10, wy, bw - 20, 84); ctx.clip();
        const bg = ctx.createLinearGradient(0, wy, 0, deskY); bg.addColorStop(0, '#3d5874'); bg.addColorStop(1, '#263b52');
        cpBox(bx + 10, wy, bw - 20, 84, bg);
        cpBox(bx + 16, wy + 26, 40, 3, '#94a3b8'); // полка с папками
        [['#7f1d1d', 0], ['#1e3a8a', 7], ['#14532d', 14], ['#475569', 21]].forEach(([color, d]) => {
          cpBox(bx + 18 + d, wy + 8, 6, 18, color, 1); cpBox(bx + 19 + d, wy + 12, 4, 5, '#e2e8f0');
        });
        cpBox(bx + 94, wy + 8, 28, 20, '#8b6b47', 1); // ключница
        for (let i = 0; i < 6; i++) {
          const kx = bx + 99 + (i % 3) * 9, ky = wy + 13 + Math.floor(i / 3) * 8;
          cpBox(kx, ky, 2, 5, '#facc15'); cpBox(kx - 1, ky - 1, 4, 2, '#e2e8f0');
        }
        cpBox(bx + 128, wy + 6, 34, 18, '#f1f5f9', 1); cpText('ГРАФИК', bx + 145, wy + 13, 5, '#1e293b');
        [16, 20].forEach(d => cpLine([bx + 131, wy + d, bx + 159, wy + d], '#94a3b8'));
        drawGuard(bx + 70, groundY - 22, 1);

        // Монитор с видеонаблюдением: 4 камеры
        cpBox(bx + 126, deskY - 10, 12, 6, '#1f2937'); cpBox(bx + 118, deskY - 5, 28, 3, '#111827', 1);
        cpBox(bx + 108, deskY - 40, 48, 32, '#0b1220', 2);
        for (let i = 0; i < 4; i++) {
          const mx = bx + 111 + (i % 2) * 22, my = deskY - 37 + Math.floor(i / 2) * 13;
          cpBox(mx, my, 20, 12, i % 3 ? '#35617a' : '#3f7590');
          cpBox(mx, my + 8, 20, 4, '#4b5b6b'); cpBox(mx + 4 + i * 3, my + 4, 2, 6, '#0f172a');
          cpText('CAM' + (i + 1), mx + 7, my + 4, 3.5, '#e2e8f0');
        }
        const scan = deskY - 37 + (Date.now() / 90) % 25;
        cpBox(bx + 111, scan, 42, 1, 'rgba(186,230,253,0.35)');
        cpBox(bx + 155, deskY - 10, 1.5, 1.5, '#22c55e');
        // Стол: клавиатура, мышь, телефон, рация, лампа
        cpBox(bx + 10, deskY - 4, bw - 20, 4, '#6b4f36');
        cpBox(bx + 96, deskY - 8, 30, 4, '#111827', 1);
        for (let i = 0; i < 9; i++) cpBox(bx + 98 + i * 3, deskY - 7, 2, 1.5, '#94a3b8');
        cpBox(bx + 160, deskY - 7, 6, 3, '#111827', 2);
        cpBox(bx + 16, deskY - 10, 18, 6, '#7f1d1d', 2); cpLine([bx + 17, deskY - 11, bx + 33, deskY - 12], '#111827', 3);
        cpBox(bx + 38, deskY - 17, 6, 13, '#111827', 1); cpLine([bx + 40, deskY - 17, bx + 40, deskY - 24], '#111827', 1.5);
        cpBox(bx + 39, deskY - 14, 4, 3, '#22c55e');
        cpLine([bx + 92, deskY - 4, bx + 92, deskY - 26, bx + 101, deskY - 31], '#cbd5e1', 2);
        cpBox(bx + 98, deskY - 35, 11, 6, '#14532d', 2);
        // Стекло с отражениями
        cpBox(bx + 10, wy, bw - 20, 84, 'rgba(186,230,253,0.09)');
        [[24, 16], [48, 5], [122, 10]].forEach(([d, w]) => {
          ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.beginPath();
          ctx.moveTo(bx + d, deskY); ctx.lineTo(bx + d + 34, wy); ctx.lineTo(bx + d + 34 + w, wy); ctx.lineTo(bx + d + w, deskY); ctx.fill();
        });
        ctx.restore();

        ctx.strokeStyle = '#f1f5f9'; ctx.lineWidth = 5; ctx.strokeRect(bx + 10, wy, bw - 20, 84);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1; ctx.strokeRect(bx + 13, wy + 3, bw - 26, 78);
        cpBox(bx + bw / 2 - 3, wy, 6, 84, cpSteel(bx + bw / 2 - 3, 6));
        for (let i = 0; i < 9; i++) { // переговорная решётка
          ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(bx + 70 + (i % 3) * 4, wy + 44 + Math.floor(i / 3) * 4, 1.2, 0, Math.PI * 2); ctx.fill();
        }

        // Стойка: столешница, журнал, документы
        cpBox(bx - 6, deskY, bw + 12, 4, '#cbd5e1', 1); cpBox(bx - 6, deskY + 4, bw + 12, 5, '#64748b', 1);
        cpBox(bx - 5, deskY + 0.5, bw + 10, 1, '#ffffff'); cpBox(bx, deskY + 9, bw, 4, 'rgba(15,23,42,0.25)');
        cpBox(bx + 14, deskY - 4, 17, 4, '#f8fafc'); cpBox(bx + 31, deskY - 4, 17, 4, '#e2e8f0'); // раскрытый журнал
        cpBox(bx + 12, deskY - 1, 38, 2, '#1e3a8a'); cpLine([bx + 17, deskY - 2.5, bx + 28, deskY - 2.5], '#64748b');
        cpLine([bx + 40, deskY - 2, bx + 55, deskY - 6], '#1d4ed8', 1.5);
        cpBox(bx + 138, deskY - 3, 30, 3, '#475569'); cpBox(bx + 140, deskY - 6, 26, 3, '#f8fafc'); cpBox(bx + 141, deskY - 8, 25, 2, '#fde68a');
        cpBox(bx + 14, deskY + 16, bw - 28, 30, '#c9d2dd', 2);
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.5; ctx.strokeRect(bx + 14, deskY + 16, bw - 28, 30);
        [70, 110].forEach(d => { cpLine([bx + d, deskY + 17, bx + d, deskY + 45], '#94a3b8'); });
        cpBox(bx + 20, deskY + 21, 44, 11, '#1e293b', 1); cpText('ПОСТ №1', bx + 42, deskY + 29, 7, '#e2e8f0');
        cpBox(bx + 126, deskY + 22, 28, 3, '#475569', 1); cpText('ПРОПУСКА', bx + 140, deskY + 35, 5, '#334155');
        cpBox(bx, groundY - 7, bw, 7, cpSteel(bx, bw));

        const sg = ctx.createLinearGradient(0, groundY - 162, 0, groundY - 144); sg.addColorStop(0, '#2b56b8'); sg.addColorStop(1, '#1e3a8a');
        cpBox(bx + 40, groundY - 162, 100, 18, sg, 3); cpScrews(bx + 40, groundY - 162, 100, 18);
        cpText('ОХРАНА', bx + 90, groundY - 149, 11, '#ffffff');
      }

      // Настенные таблички и мелочи
      function cpSigns(groundY) {
        const g = groundY;
        cpBox(220, g - 122, 22, 22, '#b91c1c', 2); // знак огнетушителя
        cpBox(226, g - 114, 7, 11, '#ffffff', 2); cpBox(228, g - 118, 3, 4, '#ffffff'); cpLine([231, g - 117, 237, g - 113, 236, g - 107], '#ffffff', 1.5);
        cpBox(212, g - 34, 38, 3, '#475569'); cpBox(218, g - 72, 26, 4, '#475569'); // кронштейн
        cpBox(178, g - 222, 52, 18, '#15803d', 2); cpText('← ВЫХОД', 204, g - 210, 8, '#ffffff'); // эвакуация
        cpBox(318, g - 213, 66, 30, '#f1f5f9', 2); cpScrews(318, g - 213, 66, 30);
        cpText('ВЕДЁТСЯ', 351, g - 201, 7, '#1e293b'); cpText('ВИДЕОНАБЛЮДЕНИЕ', 351, g - 191, 6, '#1e293b', 58);
        cpBox(620, g - 140, 46, 56, '#e2e8f0', 2); cpScrews(620, g - 140, 46, 56); // стенд с правилами
        cpBox(624, g - 136, 38, 10, '#1e3a8a'); cpText('ПРАВИЛА', 643, g - 128, 6, '#ffffff');
        for (let i = 0; i < 7; i++) cpBox(625, g - 120 + i * 5, i % 3 === 2 ? 24 : 36, 1.5, '#64748b');
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(770, g - 136); ctx.lineTo(790, g - 102); ctx.lineTo(750, g - 102); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 2; ctx.stroke(); cpText('!', 770, g - 107, 18, '#111827');
        cpBox(844, g - 132, 20, 28, '#64748b', 2); // кнопка аварийного открытия
        ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.arc(854, g - 118, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f87171'; ctx.beginPath(); ctx.arc(852, g - 120, 2, 0, Math.PI * 2); ctx.fill();

        cpBox(900, g - 140, 110, 62, cpSteel(900, 110), 3); cpBox(904, g - 136, 102, 54, '#f7efc4', 1); cpScrews(900, g - 140, 110, 62);
        cpBox(908, g - 132, 94, 4, '#b91c1c'); cpBox(908, g - 90, 94, 4, '#b91c1c');
        cpText('ПРЕДЪЯВИ', 955, g - 111, 12, '#7f1d1d'); cpText('ПРОПУСК!', 955, g - 96, 12, '#7f1d1d');
      }

      function drawCamera(x, y, dir, t) {
        ctx.save(); ctx.translate(x, y);
        cpBox(-8, -17, 16, 5, '#94a3b8', 1); cpBox(-3, -13, 6, 12, cpSteel(-3, 6));
        cpLine([-2, -15, -10 * dir, -8, -4 * dir, 3], '#1f2937', 1.5);
        ctx.scale(dir, 1); ctx.rotate(0.3 + Math.sin(t * 0.7) * 0.15);
        const g = ctx.createLinearGradient(0, -6, 0, 8); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#94a3b8');
        cpBox(-6, -6, 34, 14, g, 3); cpBox(-4, -9, 38, 4, '#e2e8f0', 2); // козырёк
        cpBox(4, -5, 1, 12, '#94a3b8'); cpBox(-8, -3, 3, 8, '#475569');
        cpBox(27, -5, 7, 12, '#111827', 2);
        ctx.fillStyle = '#1e3a5f'; ctx.beginPath(); ctx.arc(32, 1, 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#bae6fd'; ctx.beginPath(); ctx.arc(33, -0.5, 1.1, 0, Math.PI * 2); ctx.fill();
        [-3, 5].forEach(d => cpBox(28, d, 1.5, 1.5, '#7f1d1d'));
        ctx.fillStyle = Math.floor(t * 2) % 2 ? '#ef4444' : '#7f1d1d';
        ctx.beginPath(); ctx.arc(20, 1, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(1, 0, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      function cpClock(x, y) {
        const circle = (r, fill, cx = x, cy = y) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); };
        circle(25, 'rgba(15,23,42,0.3)', x + 4, y + 5); circle(24, cpSteel(x - 24, 48)); circle(20.5, '#f8fafc');
        for (let i = 0; i < 12; i++) {
          const a = i * Math.PI / 6, r = i % 3 ? 17.5 : 15.5;
          cpLine([x + Math.sin(a) * r, y - Math.cos(a) * r, x + Math.sin(a) * 19, y - Math.cos(a) * 19], '#334155', i % 3 ? 1 : 2);
        }
        const d = new Date(), ha = (d.getHours() % 12 + d.getMinutes() / 60) * Math.PI / 6, ma = d.getMinutes() * Math.PI / 30, sa = d.getSeconds() * Math.PI / 30;
        cpLine([x, y, x + Math.sin(ha) * 10, y - Math.cos(ha) * 10], '#111827', 3);
        cpLine([x, y, x + Math.sin(ma) * 16, y - Math.cos(ma) * 16], '#111827', 2);
        cpLine([x, y, x + Math.sin(sa) * 17, y - Math.cos(sa) * 17], '#b91c1c', 1);
        circle(2, '#111827');
      }

      function drawTurnstile(x, baseY, open) {
        cpShadow(x + 2, baseY, 30, 0.45);
        cpBox(x - 17, baseY - 3, 34, 5, '#475569', 1);
        [-13, 13].forEach(d => cpBox(x + d - 1, baseY - 2, 2, 2, '#e2e8f0'));
        cpBox(x - 13, baseY - 56, 26, 55, cpSteel(x - 13, 26));
        cpBox(x - 13, baseY - 18, 26, 1, '#475569'); cpBox(x - 9, baseY - 14, 18, 9, 'rgba(51,65,85,0.25)', 1);
        cpBox(x - 16, baseY - 66, 32, 12, '#2b3645', 4); cpBox(x - 14, baseY - 65, 28, 2, '#64748b', 1);
        cpBox(x - 10, baseY - 62, 11, 6, '#0ea5e9', 1); cpText('CARD', x - 4.5, baseY - 57.5, 3.5, '#ffffff'); // считыватель
        cpText(open ? '➜' : '✖', x + 8, baseY - 56.5, 8, open ? '#4ade80' : '#f87171');
        ctx.save(); ctx.shadowColor = open ? '#22c55e' : '#ef4444'; ctx.shadowBlur = 9;
        ctx.fillStyle = open ? '#22c55e' : '#ef4444';
        ctx.beginPath(); ctx.arc(x, baseY - 42, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, baseY - 42, 6, 0, Math.PI * 2); ctx.stroke();
        const ex = open ? x + 5 : x + 36, ey = open ? baseY - 4 : baseY - 32;
        ctx.lineCap = 'round';
        cpLine([x, baseY - 32, ex, ey], '#64748b', 5.5); cpLine([x, baseY - 33, ex, ey - 1], '#f1f5f9', 2.5);
        ctx.lineCap = 'butt';
        ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.arc(x, baseY - 32, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(x, baseY - 32, 1.8, 0, Math.PI * 2); ctx.fill();
      }

      function drawCheckpoint(groundY) {
        const t = Date.now() * 0.001, open = isTurnstileLit();
        if (!cpBackdrop) cpBackdrop = buildCpBackdrop();
        ctx.drawImage(cpBackdrop, 0, groundY - CP_UP, CP_WIDTH, CP_UP + CP_DOWN);
        [200, 600, 1000].forEach(x => cpLamp(x, groundY - 256));

        cpDoor(110, groundY, 'ВЫХОД В ГОРОД');
        cpDoor(1090, groundY, 'НА ТЕРРИТОРИЮ');
        cpDoor(PASS_DOOR_X, groundY, 'ПРОПУСКА');
        cpSigns(groundY);
        cpShadow(350, groundY + 2, 120, 0.4);
        cpBooth(groundY);

        drawCamera(480, groundY - 198, 1, t); drawCamera(940, groundY - 198, -1, t + 2);
        cpClock(700, groundY - 198);

        // Тени под людьми
        ['L', 'R'].forEach(side => cpShadow(guardX(side), groundY - 7, 22));
        insideWorkers.forEach(n => cpShadow(n.x, groundY + 1, 22));
        cpShadow(gameState.playerX, groundY + 1, 24);

        // Охранники по разные стороны турникетов и дальний турникет
        drawCpGuard('L', groundY);
        drawCpGuard('R', groundY);
        drawTurnstile(CP_TURNSTILE_X - 16, groundY - 14, open);

        insideWorkers.forEach(n => drawWorker(n, groundY));
        const near = (!activeDialogue && !isTransitioning) ? getNearbyInteractable() : null;
        const tags = {
          to_checkpoint_street: [110, 'Выход к табличке', '[E] Выйти'],
          to_pass: [PASS_DOOR_X, 'Отдел пропусков', '[E] Войти'],
          cp_booth: [350, 'Кабинка охраны', '[E] Обратиться'],
          cp_guard_left: [580, 'Охранник Сергей', '[E] Поговорить'],
          cp_turnstile: [CP_TURNSTILE_X, open ? 'Проходите!' : 'Турникет', '[E] Приложить пропуск'],
          cp_guard_right: [830, 'Охранник Андрей', '[E] Поговорить'],
          to_yard_from_cp: [1090, 'На территорию завода', '[E] Пройти']
        };
        if (near && tags[near.id]) drawNameTag(tags[near.id][0], groundY - 172, tags[near.id][1], true, tags[near.id][2]);
      }

      // Ближний турникет рисуется поверх персонажа
      function drawCheckpointFront(groundY) {
        drawTurnstile(CP_TURNSTILE_X + 6, groundY + 22, isTurnstileLit());
      }

      // --- ОТРИСОВКА ЛОКАЦИЙ ---
      function drawWorkshop(groundY) {
        ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, WORKSHOP_WIDTH, groundY);
        ctx.fillStyle = '#334155'; ctx.fillRect(0, groundY, WORKSHOP_WIDTH, 180);
        const baseArt = ZHDC_PEACE_ART, infected = isZhdcInfected(); // baseArt — детали цеха, общие для обоих состояний
        if (baseArt) drawZhdcPeaceWall(groundY);
        drawFactoryWindows(groundY);
        if (baseArt) drawZhdcPeaceWindows(groundY);
        const bgRailY = groundY - 46;
        ctx.fillStyle = '#252c38'; ctx.fillRect(0, bgRailY - 4, WORKSHOP_WIDTH, 50);
        ctx.fillStyle = '#64748b'; ctx.fillRect(1100, bgRailY, 1150, 4);
        if (baseArt) drawZhdcPeaceFloor(groundY);
        ctx.save(); ctx.translate(1120, bgRailY); ctx.scale(0.95, 0.95);
        drawLocomotive(0, 0); drawWagon(270, 0); drawWagon(495, 0); drawWagon(720, 0); drawWagon(945, 0);
        ctx.restore();
        if (baseArt) drawZhdcPeaceTrain(groundY);
        if (infected) drawZhdcInfectedBack(groundY);
        if (smokingAreaGroup.length === 0 && !infected) {
          ctx.save(); ctx.translate(1300, bgRailY + 2); ctx.scale(0.78, 0.78);
          if (!(powerFix && powerFix.who === 'worker')) drawCharacter(0, 0, { facing: 1, isCrouched: true, tool: 'wrench' });
          drawCharacter(375, 0, { facing: -1, isCrouched: true, tool: 'welder' });
          drawCharacter(720, 0, { facing: 1, tool: 'wrench' });
          ctx.restore();
          for (const s of sparks) { ctx.fillStyle = Math.random() < 0.5 ? '#fde047' : '#fb923c'; ctx.fillRect(s.x, s.y, 3, 3); }
        }
        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;
        drawAnnex(groundY, nearbyId);
        drawFoodAnnex(groundY, nearbyId);
        drawSlingStand(765, groundY, nearbyId === 'sling_stand');
        drawWorkbench(1920, groundY);
        drawWorkbench(2070, groundY);
        drawBarrel(2165, groundY, '#1d4ed8'); drawBarrel(2203, groundY, '#b91c1c'); drawBarrel(2241, groundY, '#15803d');
        drawBarrel(MAZUT_X, groundY, '#ca8a04');
        if (nearbyId === 'mazut_barrel') drawNameTag(MAZUT_X, groundY - 74, 'Бочка с мазутом', true, '[E] Набрать');
        if (baseArt) drawZhdcPeaceGear(groundY);
        if (!infected) drawBreaker(groundY);
        if (infected) {
          drawZhdcInfectedDecor(groundY); drawZhdcInfectedLamps(groundY); drawZhdcInfectedLight(groundY); drawZhdcInfectedTags(groundY, nearbyId);
        } else {
          drawLamps(groundY);
          if (baseArt) drawZhdcPeaceLight(groundY);
        }
        if (workshopChat && !infected) {
          ctx.save(); ctx.globalAlpha = workshopChat.leaveAlpha;
          const nod = workshopChat.leaving ? 0 : Math.sin(workshopChat.nodPhase) * 2;
          const fix = powerFix && powerFix.who === 'sanya' ? powerFix : null;
          react(workshopChat.w1, workshopChat.x1, () => drawCharacter(workshopChat.x1, groundY + nod * 0.2, { facing: fix ? fix.facing : 1, walkPhase: fix ? fix.phase : workshopChat.walkPhase, ...workshopChat.w1 }));
          react(workshopChat.w2, workshopChat.x2, () => drawCharacter(workshopChat.x2, groundY - nod * 0.2, { facing: workshopChat.leaving ? 1 : -1, walkPhase: workshopChat.walkPhase, ...workshopChat.w2 }));
          ctx.restore();
          if (workshopChat.started && !workshopChat.finished && !workshopChat.leaving && !lightsOff()) {
            const line = workshopChat.lines[workshopChat.lineIdx];
            if (line) drawSpeechBubble(line.speaker === 0 ? workshopChat.x1 : workshopChat.x2, groundY - 110, line.text);
          }
        }
        ctx.fillStyle = '#0f172a'; ctx.fillRect(WORKSHOP_WIDTH - 120, groundY - 120, 80, 120);
        ctx.strokeStyle = nearbyId === 'to_yard' ? '#fbbf24' : '#94a3b8';
        ctx.lineWidth = nearbyId === 'to_yard' ? 4 : 3;
        ctx.strokeRect(WORKSHOP_WIDTH - 120, groundY - 120, 80, 120);
        if (nearbyId === 'to_yard') drawNameTag(WORKSHOP_WIDTH - 80, groundY - 140, 'Выход на территорию ▸', true, '[E] Выйти');
      }

      function drawYard(groundY, viewW, viewTop, viewBottom) {
        const timeSec = Date.now() * 0.001;
        const skyTop = Math.min(0, viewTop);
        const sky = ctx.createLinearGradient(0, skyTop, 0, groundY);
        sky.addColorStop(0, '#0284c7'); sky.addColorStop(0.65, '#7dd3fc'); sky.addColorStop(1, '#bae6fd');
        ctx.fillStyle = sky; ctx.fillRect(-viewW, skyTop - 2, YARD_WIDTH + viewW * 2, groundY - skyTop + 3);
        drawYardCloud(260 + Math.sin(timeSec * 0.12) * 14, 78, 0.9);
        drawYardCloud(640 + Math.sin(timeSec * 0.09 + 1) * 18, 56, 1.05);
        drawYardCloud(1020 + Math.sin(timeSec * 0.1 + 2) * 12, 84, 0.85);
        drawYardCloud(1360 + Math.sin(timeSec * 0.11 + 3) * 14, 72, 0.9);
        drawYardCloud(1820 + Math.sin(timeSec * 0.1 + 4) * 16, 66, 0.95);
        const horizonY = groundY - 155;
        ctx.fillStyle = '#5c6b57'; ctx.fillRect(-viewW, horizonY + 12, YARD_WIDTH + viewW * 2, groundY - (horizonY + 12) - 12);
        const roadTop = groundY - 12, roadHeight = 148;
        ctx.fillStyle = '#3f444c'; ctx.fillRect(-viewW, roadTop, YARD_WIDTH + viewW * 2, roadHeight);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(-viewW, roadTop - 5, YARD_WIDTH + viewW * 2, 6);
        ctx.fillStyle = '#64748b'; ctx.fillRect(-viewW, roadTop + roadHeight - 2, YARD_WIDTH + viewW * 2, 7);
        ctx.fillStyle = 'rgba(248,250,252,0.78)';
        for (let rx = 30; rx < YARD_WIDTH - 30; rx += 64) ctx.fillRect(rx, roadTop + 62, 34, 5);
        ctx.fillStyle = '#334155'; ctx.fillRect(-viewW, roadTop + roadHeight + 5, YARD_WIDTH + viewW * 2, Math.max(160, viewBottom - roadTop - roadHeight));
        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;
        drawSmokingArea(groundY, timeSec, nearbyId);
        ctx.save(); ctx.translate(YARD_OFFSET_X, 0);
        drawSmokeStack(360, horizonY + 12, 165, 16, 30, timeSec);
        drawSmokeStack(560, horizonY + 12, 135, 14, 26, timeSec + 1.7);
        drawSmokeStack(955, horizonY + 12, 155, 15, 28, timeSec + 3.1);
        ctx.fillStyle = '#475569'; ctx.fillRect(210, horizonY - 42, 230, 54);
        ctx.fillStyle = '#526071'; ctx.fillRect(820, horizonY - 48, 250, 60);
        drawRailCrossing(460, groundY); drawRailCrossing(760, groundY); drawRailTrafficLight(400, groundY - 2, timeSec);
        const jdcW = 250, jdcH = 240, jdcTop = groundY - jdcH;
        ctx.fillStyle = '#475569'; ctx.fillRect(0, jdcTop, jdcW, jdcH);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(0, jdcTop - 10, jdcW + 8, 12);
        for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) { ctx.fillStyle = '#bae6fd'; ctx.fillRect(18 + col * 72, jdcTop + 26 + row * 50, 50, 30); }
        ctx.fillStyle = '#0f172a'; ctx.fillRect(62, groundY - 156, 126, 26);
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.strokeRect(62, groundY - 156, 126, 26);
        ctx.fillStyle = '#fde68a'; ctx.font = 'bold 14px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ЦЕХ ЖДЦ', 125, groundY - 138);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(85, groundY - 106, 80, 106);
        ctx.strokeStyle = nearbyId === 'to_workshop' ? '#fbbf24' : '#94a3b8'; ctx.lineWidth = nearbyId === 'to_workshop' ? 4 : 2; ctx.strokeRect(85, groundY - 106, 80, 106);
        ctx.fillStyle = '#334155'; ctx.fillRect(60, groundY - 118, 130, 12);
        if (nearbyId === 'to_workshop') drawNameTag(125, groundY - 170, '◂ Цех ЖДЦ', true, '[E] Войти');
        const offW = 260, offH = 280, offX = WORLD_WIDTH - offW, offTop = groundY - offH, doorX = WORLD_WIDTH - 130;
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(offX, offTop, offW, offH);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(offX - 6, offTop - 10, offW + 6, 12);
        for (let floor = 0; floor < 2; floor++) for (let col = 0; col < 4; col++) { ctx.fillStyle = '#0284c7'; ctx.fillRect(offX + 20 + col * 58, offTop + 26 + floor * 62, 40, 42); }
        drawRedRoofSign(doorX, offTop - 9, 34);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(offX + 22, groundY - 152, 216, 26);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.strokeRect(offX + 22, groundY - 152, 216, 26);
        ctx.fillStyle = '#e0f2fe'; ctx.font = 'bold 13px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ЗАВОДОУПРАВЛЕНИЕ', doorX, groundY - 134);
        ctx.fillStyle = '#78350f'; ctx.fillRect(doorX - 42, groundY - 108, 84, 94);
        ctx.strokeStyle = nearbyId === 'to_office' ? '#fbbf24' : '#451a03'; ctx.lineWidth = nearbyId === 'to_office' ? 4 : 2; ctx.strokeRect(doorX - 42, groundY - 108, 84, 94);
        ctx.fillStyle = '#1e3a8a'; ctx.fillRect(doorX - 62, groundY - 118, 124, 12);
        if (nearbyId === 'to_office') drawNameTag(doorX, groundY - 166, 'Заводоуправление ▸', true, '[E] Войти');
        ctx.restore();

        // калитка к проходной
        ctx.fillStyle = '#64748b'; ctx.fillRect(YARD_CP_X - 56, groundY - 128, 112, 128);
        ctx.fillStyle = nearbyId === 'to_cp_from_yard' ? '#fbbf24' : '#94a3b8'; ctx.fillRect(YARD_CP_X - 36, groundY - 96, 72, 96);
        ctx.fillStyle = '#334155'; ctx.fillRect(YARD_CP_X - 32, groundY - 92, 64, 92);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(YARD_CP_X - 50, groundY - 122, 100, 20);
        ctx.fillStyle = '#fde68a'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ПРОХОДНАЯ', YARD_CP_X, groundY - 108);
        if (nearbyId === 'to_cp_from_yard') drawNameTag(YARD_CP_X, groundY - 150, '◂ Проходная', true, '[E] Войти');

        // СБО (БАНЯ)
        const sboW = 260, sboH = 260, sboTop = groundY - sboH;
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(SBO_BUILDING_X, sboTop, sboW, sboH);
        ctx.fillStyle = '#64748b'; ctx.fillRect(SBO_BUILDING_X - 6, sboTop - 10, sboW + 12, 12);
        ctx.fillStyle = '#0ea5e9'; ctx.fillRect(SBO_BUILDING_X, sboTop + 118, sboW, 8);
        for (let floor = 0; floor < 2; floor++) for (let col = 0; col < 4; col++) {
          const wx = SBO_BUILDING_X + 20 + col * 58, wy = sboTop + 26 + floor * 62;
          ctx.fillStyle = floor === 0 ? '#bae6fd' : '#7dd3fc'; ctx.fillRect(wx, wy, 40, 38);
          ctx.strokeStyle = '#475569'; ctx.lineWidth = 2; ctx.strokeRect(wx, wy, 40, 38);
          ctx.beginPath(); ctx.moveTo(wx + 20, wy); ctx.lineTo(wx + 20, wy + 38); ctx.stroke();
        }
        ctx.fillStyle = '#0f172a'; ctx.fillRect(SBO_BUILDING_X + 42, groundY - 152, 176, 28);
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.strokeRect(SBO_BUILDING_X + 42, groundY - 152, 176, 28);
        ctx.fillStyle = '#fde68a'; ctx.font = 'bold 14px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('СБО (БАНЯ)', SBO_DOOR_X, groundY - 133);
        ctx.fillStyle = '#334155'; ctx.fillRect(SBO_DOOR_X - 42, groundY - 108, 84, 108);
        ctx.strokeStyle = nearbyId === 'to_sbo' ? '#fbbf24' : '#94a3b8'; ctx.lineWidth = nearbyId === 'to_sbo' ? 4 : 2; ctx.strokeRect(SBO_DOOR_X - 42, groundY - 108, 84, 108);
        ctx.fillStyle = '#0284c7'; ctx.fillRect(SBO_DOOR_X - 62, groundY - 118, 124, 12);
        if (nearbyId === 'to_sbo') drawNameTag(SBO_DOOR_X, groundY - 166, 'СБО (баня)', true, '[E] Войти');

        drawCanteenBuilding(groundY, nearbyId);

        // Кофеаппарат у заводоуправления (с очередью)
        drawVendingMachine(VENDING_MACHINE_X, groundY);
        vendingQueue.forEach((npc, idx) => {
          react(npc, npc.x, () => drawCharacter(npc.x, groundY, { facing: 1, walkPhase: npc.walkPhase, ...npc }));
          if (idx === 0 && Math.abs(npc.x - npc.targetX) <= 2) {
            const pct = Math.min(1, npc.buyTimer / npc.buyDuration);
            ctx.fillStyle = 'rgba(15,23,42,0.88)'; ctx.fillRect(npc.x - 24, groundY - 112, 48, 10);
            ctx.fillStyle = '#fbbf24'; ctx.fillRect(npc.x - 22, groundY - 110, 44 * pct, 6);
          }
        });
        leavingQueueNPCs.forEach(npc => {
          ctx.save(); ctx.globalAlpha = npc.alpha;
          react(npc, npc.x, () => drawCharacter(npc.x, groundY, { facing: npc.dir, walkPhase: npc.walkPhase, drinksCount: 1, ...npc }));
          ctx.restore();
        });
        if (nearbyId === 'vending_machine') drawNameTag(VENDING_MACHINE_X, groundY - 134, vendingQueue.length > 0 ? 'Очередь: ' + vendingQueue.length + ' чел.' : 'Кофеаппарат', true, vendingQueue.length > 0 ? '[E] Подождать' : '[E] Выбрать напиток');
      }

      // --- ЗАВОДОУПРАВЛЕНИЕ: неподвижная графика коридоров ---
      // Рисуется один раз на этаж (кусками, чтобы холст не был слишком широким для телефона).
      const OFFICE_ART = { tile: 1100, top: 300, bottom: 180, scale: 2 };
      const officeArtCache = {};

      function officeWindow(x) {
        cpBox(x - 50, -180, 100, 104, '#8b8a80', 2); cpBox(x - 46, -176, 92, 96, '#f1efe6');
        const sky = ctx.createLinearGradient(0, -172, 0, -84);
        sky.addColorStop(0, '#9cc4e0'); sky.addColorStop(1, '#e8eef0');
        ctx.fillStyle = sky; ctx.fillRect(x - 41, -171, 82, 86);
        // за окном: цеха и трубы комбината
        cpBox(x - 41, -108, 34, 23, '#8d98a3'); cpBox(x - 9, -100, 26, 15, '#a1abb4'); cpBox(x + 15, -114, 26, 29, '#7f8a96');
        for (let k = -36; k < 36; k += 10) cpBox(x + k, -96, 4, 4, '#cfd8de');
        for (const [dx, top] of [[-28, -150], [22, -158]]) {
          cpBox(x + dx, top, 7, -top - 100, '#8b929b'); cpBox(x + dx, top + 4, 7, 6, '#b4544a'); cpBox(x + dx, top + 16, 7, 6, '#b4544a');
          for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(245,247,248,0.75)'; ctx.beginPath(); ctx.arc(x + dx + 5 + i * 7, top - 4 - i * 3, 5 + i * 1.5, 0, Math.PI * 2); ctx.fill(); }
        }
        cpBox(x - 2, -171, 4, 86, '#f1efe6'); cpBox(x - 41, -146, 82, 3, '#f1efe6');
        cpLine([x - 34, -92, x - 10, -166], 'rgba(255,255,255,0.45)', 6);
        cpBox(x - 54, -80, 108, 6, '#d9d5c6', 1); cpBox(x - 54, -74, 108, 3, 'rgba(0,0,0,0.22)');
        // радиатор
        for (let k = -36; k < 36; k += 9) { cpBox(x + k, -56, 7, 42, '#d5d6ca', 3); cpBox(x + k + 1, -53, 2, 36, '#eef0e6', 1); }
        cpBox(x - 38, -49, 74, 3, '#b3b6a8'); cpBox(x - 38, -23, 74, 3, '#b3b6a8');
      }

      function officeBoard(x, title, color, photos) {
        cpBox(x - 41, -176, 88, 88, 'rgba(0,0,0,0.2)', 3);
        cpBox(x - 45, -180, 90, 88, '#7a5332', 3); cpBox(x - 41, -176, 82, 80, color);
        cpText(title, x, -165, 8, '#f8f3e2', 78);
        for (let i = 0; i < 6; i++) {
          const px = x - 37 + (i % 3) * 26, py = -158 + Math.floor(i / 3) * 31;
          cpBox(px, py, 22, 27, '#f4f1e6');
          if (photos) { // портреты передовиков
            cpBox(px + 3, py + 3, 16, 17, '#a9bccb');
            ctx.fillStyle = '#6a5446'; ctx.beginPath(); ctx.arc(px + 11, py + 10, 4.5, 0, Math.PI * 2); ctx.fill();
            cpBox(px + 5, py + 15, 12, 5, i % 2 ? '#4a5a70' : '#7a4a52', 2);
            cpBox(px + 5, py + 22, 12, 1.5, '#8a8678');
          } else {
            for (let l = 5; l < 24; l += 4) cpBox(px + 3, py + l, 16 - (l * 3) % 7, 1.2, '#8a8f94');
            ctx.fillStyle = '#b23b30'; ctx.beginPath(); ctx.arc(px + 11, py + 2, 1.7, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      function officePlant(x) {
        cpBox(x - 18, -3, 36, 6, 'rgba(0,0,0,0.2)', 3);
        ctx.fillStyle = '#9a5b3c'; ctx.beginPath(); ctx.moveTo(x - 13, -24); ctx.lineTo(x + 13, -24); ctx.lineTo(x + 9, 0); ctx.lineTo(x - 9, 0); ctx.fill();
        cpBox(x - 15, -27, 30, 5, '#b06c48', 2);
        for (let i = 0; i < 17; i++) {
          ctx.fillStyle = ['#3f6b45', '#568256', '#6f9a66'][i % 3];
          ctx.beginPath(); ctx.ellipse(x + Math.sin(i * 2.4) * 15, -34 - (i * 29) % 34, 9, 4.5, i * 0.9, 0, Math.PI * 2); ctx.fill();
        }
      }

      function officeDoor(d) {
        const x = d.x, wood = d.isQuest ? '#8a5526' : '#7a4a28';
        cpBox(x - 43, -124, 86, 124, '#d8d3c2', 2); cpBox(x - 40, -121, 80, 121, '#8f8a7a');
        cpBox(x - 36, -118, 72, 118, wood);
        for (let i = 0; i < 16; i++) cpLine([x - 33 + i * 4.4, -116, x - 33 + i * 4.4 + Math.sin(i * 7) * 2, -2], i % 3 ? 'rgba(40,20,8,0.18)' : 'rgba(255,210,160,0.14)');
        for (const [y, h] of [[-110, 44], [-58, 46]]) {
          cpBox(x - 27, y, 54, h, 'rgba(0,0,0,0.16)', 2);
          cpLine([x - 27, y + h, x - 27, y, x + 27, y], 'rgba(30,14,4,0.6)', 1.5);
          cpLine([x + 27, y, x + 27, y + h, x - 27, y + h], 'rgba(255,215,170,0.3)', 1.5);
        }
        cpBox(x - 36, -10, 72, 10, '#8b929b'); cpBox(x - 36, -10, 72, 2, '#d0d6dc');
        for (const y of [-106, -62, -20]) cpBox(x - 38, y, 4, 10, '#b7a46a', 1);
        cpBox(x + 17, -64, 9, 18, '#b99a4a', 2); cpBox(x + 9, -59, 15, 4, '#f0d27c', 2); // ручка и замок
        cpBox(x + 20.5, -51, 2, 3, '#3a2a14');
        cpBox(x - 44, -1, 88, 5, '#6d675a');
      }

      function officeBuildTile(is2F, x0) {
        const A = OFFICE_ART, canvas = document.createElement('canvas');
        canvas.width = A.tile * A.scale; canvas.height = (A.top + A.bottom) * A.scale;
        const main = ctx, rnd = passRandom(is2F ? 9091 : 1913), W = OFFICE_WIDTH;
        ctx = canvas.getContext('2d');
        ctx.scale(A.scale, A.scale); ctx.translate(-x0, A.top);

        // стены: окраска сверху, масляная панель снизу
        const wall = ctx.createLinearGradient(0, -210, 0, -76);
        wall.addColorStop(0, is2F ? '#cfd0c2' : '#d6d1bc'); wall.addColorStop(1, is2F ? '#e3e4d8' : '#e9e4d0');
        ctx.fillStyle = wall; ctx.fillRect(0, -210, W, 134);
        cpBox(0, -76, W, 76, is2F ? '#7b8f98' : '#7e9483');
        for (let i = 0; i < 5200; i++) {
          ctx.fillStyle = rnd() < 0.5 ? 'rgba(70,62,40,0.07)' : 'rgba(255,255,245,0.14)';
          ctx.fillRect(rnd() * W, -rnd() * 208, 1 + rnd() * 2.5, 1 + rnd() * 1.5);
        }
        cpBox(0, -79, W, 4, '#53675c'); cpLine([0, -79, W, -79], '#c3cdbb');
        cpBox(0, -8, W, 8, '#4e4a40'); cpLine([0, -8, W, -8], '#8d8674');

        // перекрытие и подвесной потолок
        cpBox(0, -A.top, W, A.top - 232, is2F ? '#aeb4b4' : '#b9b5a4'); // этаж выше / чердак
        cpBox(0, -232, W, 12, '#77756c'); cpBox(0, -232, W, 2, '#a4a196');
        cpBox(0, -220, W, 10, '#e8e7df');
        for (let x = 0; x < W; x += 55) cpBox(x, -220, 1, 10, '#b4b3aa');
        cpBox(0, -210, W, 3, '#9b988a');
        const ceilShade = ctx.createLinearGradient(0, -207, 0, -182);
        ceilShade.addColorStop(0, 'rgba(50,44,28,0.28)'); ceilShade.addColorStop(1, 'rgba(50,44,28,0)');
        ctx.fillStyle = ceilShade; ctx.fillRect(0, -207, W, 25);

        // пол: паркет на 1 этаже, линолеум с дорожкой на 2-м
        for (let y = 0, row = 0, h = 10; y < A.bottom; y += h, h += 4, row++) {
          const step = 58 + row * 10;
          for (let x = -(row % 3) * step / 3, i = 0; x < W; x += step, i++) {
            cpBox(x, y, step, h, is2F ? ['#7d8486', '#868c8c'][(i + row) % 2] : ['#9a6f45', '#8c6340', '#a3794d'][(i * 2 + row) % 3]);
            cpBox(x, y, 1, h, 'rgba(45,28,14,0.4)');
            cpBox(x + rnd() * step * 0.6, y + rnd() * (h - 1), 6 + rnd() * 20, 1, rnd() < 0.5 ? 'rgba(40,25,10,0.2)' : 'rgba(255,235,200,0.18)');
          }
          cpBox(0, y, W, 1, 'rgba(45,28,14,0.35)');
        }
        cpBox(0, 16, W, 34, is2F ? '#4f6b5c' : '#8d3b34'); // ковровая дорожка
        cpBox(0, 19, W, 2, '#d3b86a'); cpBox(0, 45, W, 2, '#d3b86a');
        const floorShade = ctx.createLinearGradient(0, 0, 0, 16);
        floorShade.addColorStop(0, 'rgba(0,0,0,0.35)'); floorShade.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = floorShade; ctx.fillRect(0, 0, W, 16);

        // окна, стенды и обстановка между дверями
        const windows = is2F ? [225, 700, 1650] : [330, 770, 1650];
        for (const x of windows) {
          officeWindow(x);
          ctx.fillStyle = 'rgba(255,246,205,0.16)';
          ctx.beginPath(); ctx.moveTo(x - 42, 0); ctx.lineTo(x + 42, 0); ctx.lineTo(x + 92, 62); ctx.lineTo(x + 2, 62); ctx.fill();
        }
        if (is2F) {
          officeBoard(460, 'ОХРАНА ТРУДА', '#3f6650', false);
          officeBoard(1430, 'ДОСКА ПОЧЁТА', '#8e2f2a', true);
          officePlant(1870); officePlant(887);
        } else {
          officeBoard(550, 'ДОСКА ПОЧЁТА', '#8e2f2a', true);
          officeBoard(990, 'ОБЪЯВЛЕНИЯ', '#355a75', false);
          officePlant(476 + 74);
          cpBox(1442, -94, 40, 50, '#b23b30', 2); cpBox(1446, -90, 32, 42, '#c9493c'); cpText('ПК-1', 1462, -74, 9, '#fff'); cpBox(1470, -66, 4, 10, '#e8e4d8'); // пожарный кран
        }
        // план эвакуации и часы
        const plan = is2F ? 2095 : 122;
        cpBox(plan - 30, -152, 60, 46, '#2f7a4f', 2); cpBox(plan - 27, -149, 54, 40, '#f2f4ec');
        cpText('ПЛАН ЭВАКУАЦИИ', plan, -141, 5, '#1f4a32', 50);
        cpLine([plan - 22, -134, plan + 22, -134, plan + 22, -115, plan - 22, -115, plan - 22, -134], '#59625c');
        for (const k of [-8, 8]) cpLine([plan + k, -134, plan + k, -124], '#59625c');
        cpLine([plan - 14, -120, plan + 16, -120, plan + 16, -126], '#2f9e5a', 2); cpBox(plan - 17, -123, 5, 5, '#c0392b');
        if (!is2F) {
          ctx.fillStyle = '#f5f3ea'; ctx.strokeStyle = '#4a4438'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(1872, -178, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          cpLine([1872, -187, 1872, -178, 1879, -175], '#2b2b2b', 1.5);
        }

        // двери
        for (const d of (is2F ? OFFICE_2F_DOORS : OFFICE_1F_DOORS)) officeDoor(d);

        // главный вход: двустворчатая остеклённая дверь
        if (!is2F) {
          const x = W / 2;
          cpBox(x - 56, -132, 112, 132, '#cfcabb', 2); cpBox(x - 48, -126, 96, 126, '#4f3522');
          for (const k of [-44, 3]) {
            const glass = ctx.createLinearGradient(x + k, -118, x + k + 41, -30);
            glass.addColorStop(0, '#bfdcea'); glass.addColorStop(1, '#7fa8bf');
            ctx.fillStyle = glass; ctx.fillRect(x + k, -119, 41, 86);
            cpLine([x + k + 6, -40, x + k + 30, -112], 'rgba(255,255,255,0.45)', 5);
            cpBox(x + k + 4, -26, 33, 18, 'rgba(0,0,0,0.2)', 2);
          }
          cpBox(x - 1, -124, 2, 124, '#2e1f14');
          for (const k of [-12, 7]) cpBox(x + k, -76, 5, 32, cpSteel(x + k, 5), 2);
          cpBox(x - 26, -149, 52, 14, '#1f7a46', 2); cpText('ВЫХОД', x, -139, 9, '#f2fbf4');
        }

        // потолочные светильники
        for (let x = 110; x < W; x += 220) {
          const glow = ctx.createRadialGradient(x, -208, 4, x, -190, 120);
          glow.addColorStop(0, 'rgba(255,250,222,0.42)'); glow.addColorStop(1, 'rgba(255,250,222,0)');
          ctx.fillStyle = glow; ctx.fillRect(x - 120, -207, 240, 140);
          cpBox(x - 34, -213, 68, 8, '#8f918a', 2); cpBox(x - 31, -209, 62, 4, '#fffdf0', 2);
        }
        for (const [x, dir] of [[0, 1], [W, -1]]) {
          const corner = ctx.createLinearGradient(x, 0, x + dir * 60, 0);
          corner.addColorStop(0, 'rgba(0,0,0,0.3)'); corner.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = corner; ctx.fillRect(Math.min(x, x + dir * 60), -207, 60, 207);
        }
        ctx = main;
        return canvas;
      }

      function drawOfficeBackground(groundY, is2F) {
        const A = OFFICE_ART, key = (is2F ? 2 : 1) + (document.fonts ? document.fonts.status : '');
        if (!officeArtCache[key]) officeArtCache[key] = [0, 1].map(i => officeBuildTile(is2F, i * A.tile));
        ctx.fillStyle = '#8f8c80'; ctx.fillRect(-900, -900, OFFICE_WIDTH + 1800, groundY + 900);
        ctx.fillStyle = '#4a4238'; ctx.fillRect(-900, groundY, OFFICE_WIDTH + 1800, 700);
        officeArtCache[key].forEach((tile, i) => ctx.drawImage(tile, i * A.tile, groundY - A.top, A.tile, A.top + A.bottom));
      }

      // Лестничный пролёт: снизу видна площадка 2 этажа, сверху — спуск в проём пола
      function drawOfficeStair(x, g, isUp, isNear) {
        ctx.save(); ctx.translate(x, g);
        cpBox(-60, -210, 120, 210, '#d9d4c2');
        const inner = ctx.createLinearGradient(0, -207, 0, 0);
        inner.addColorStop(0, isUp ? '#c9c8b8' : '#8d9288'); inner.addColorStop(1, isUp ? '#6f7368' : '#3f433d');
        cpBox(-54, -207, 108, 207, inner);
        const rail = (x1, y1, x2, y2) => { cpLine([x1, y1, x2, y2], '#3d2a1a', 6); cpLine([x1, y1 - 1.5, x2, y2 - 1.5], '#b58457', 2); };
        if (isUp) {
          // площадка второго этажа
          cpBox(-24, -206, 34, 28, '#7a4a28'); cpBox(-20, -202, 26, 24, '#8c5a34');
          cpBox(20, -202, 26, 18, '#a9cde0'); cpBox(32, -202, 2, 18, '#f1efe6');
          for (let k = -50; k <= 50; k += 10) cpBox(k, -192, 2, 14, '#44484c');
          rail(-54, -192, 54, -192);
          cpBox(-54, -178, 108, 8, '#e4e0d0'); cpBox(-54, -170, 108, 4, 'rgba(0,0,0,0.3)');
          // марш вверх
          for (let i = 0; i < 9; i++) {
            const sx = -54 + i * 12, top = -(i + 1) * 15;
            cpBox(sx, top, 108 - i * 12, 15, i % 2 ? '#a9a595' : '#b5b1a1');
            cpBox(sx, top, 108 - i * 12, 3, '#e2ded0'); cpBox(sx, top + 3, 108 - i * 12, 2, 'rgba(0,0,0,0.25)');
          }
          for (let i = 0; i < 8; i++) cpBox(-49 + i * 12, -(i + 1) * 15 - 30, 2.5, 30, '#44484c');
          rail(-54, -40, 46, -165);
        } else {
          officeWindow(0);
          cpBox(-54, -76, 108, 76, '#5d665f');
          for (let k = -52; k <= 52; k += 13) cpBox(k, -46, 3, 46, '#44484c');
          rail(-56, -46, 56, -46);
        }
        if (isNear) { ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4; ctx.strokeRect(-54, -135, 108, 135); }
        cpBox(-52, -166, 104, 23, '#245a7d', 5);
        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 1.5; ctx.strokeRect(-49, -163, 98, 17);
        cpText(isUp ? '▲ 2 ЭТАЖ' : '▼ 1 ЭТАЖ', 0, -151, 10, '#fff');
        ctx.restore();
      }

      function drawOffice(groundY) {
        const is2F = gameState.scene === 'office_2f', timeSec = Date.now() * 0.001;
        drawOfficeBackground(groundY, is2F);
        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;
        const doors = is2F ? OFFICE_2F_DOORS : OFFICE_1F_DOORS;
        for (const d of doors) {
          const isNear = nearbyId === d.id, isQuest = Boolean(d.isQuest && (gameState.questStage === 3 || paperStep === 1));
          if (isNear || isQuest) {
            ctx.strokeStyle = isNear ? '#fbbf24' : '#f59e0b'; ctx.lineWidth = isNear ? 4 : 2.5;
            ctx.strokeRect(d.x - 36, groundY - 118, 72, 118);
          }
          drawDoorPlate(d.x, groundY - 126, d.num, d.shortName, isQuest || isNear);
          // сотрудница бухгалтерии вышла к двери и ждёт документы
          if (d.isQuest && paperStep === 1) drawCharacter(d.x + 66, groundY - 4, { jacketColor: '#0f766e', accentColor: '#f1f5f9', pantsColor: '#1f2937', helmetColor: null, longHair: '#6b3f1d', isOffice: true, facing: -1 });
          if (isNear) drawNameTag(d.x, groundY - 166, d.fullName, true, '[E] Постучать / Открыть');
        }
        if (!is2F) {
          if (nearbyId === 'to_yard_from_office') {
            ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4; ctx.strokeRect(OFFICE_WIDTH / 2 - 48, groundY - 126, 96, 126);
          }
          drawYuzhkoksSign(TREE_X + 135, groundY - 138, timeSec);
          drawTreeBase(TREE_X, groundY);
          sceneProps.set('office:tree', { scene: 'office', x: TREE_X, half: 40, wood: true, tree: true });
          if (!tree.fallAt || tree.restored) {
            const hurt = !tree.fallAt && propHp.get('office:tree') < 100 && (isFiring() || swing);
            drawChristmasTree(TREE_X + (hurt ? Math.random() * 3 - 1.5 : 0), groundY, timeSec);
            if (!tree.fallAt && treeInReach()) drawNameTag(TREE_X, groundY - 210, 'Ёлка', true, weapon === 'grinder' ? '[E] Пилить ёлку' : '[E] Ударить по ёлке');
          }
          if (nearbyId === 'to_yard_from_office') drawNameTag(OFFICE_WIDTH / 2, groundY - 148, 'Выход на территорию', true, '[E] Выйти');
          drawOfficeStair(OFFICE_WIDTH - 120, groundY, true, nearbyId === 'to_office_2f');
          if (nearbyId === 'to_office_2f') drawNameTag(OFFICE_WIDTH - 120, groundY - 180, 'Лестница на 2 этаж', true, '[E] Подняться');
        } else {
          drawOfficeStair(OFFICE_WIDTH / 2, groundY, false, nearbyId === 'to_office_1f');
          if (nearbyId === 'to_office_1f') drawNameTag(OFFICE_WIDTH / 2, groundY - 180, 'Лестница на 1 этаж', true, '[E] Спуститься');
        }
        if (!is2F) drawCopyStation(groundY);
        drawCourier(groundY, is2F ? 2 : 1);
        drawKickScene(groundY);
        if (!is2F && zhenyaHere && tree.pinned) {
          ctx.save(); ctx.translate(ZHENYA_X + 45, groundY - 12); ctx.rotate(-Math.PI / 2);
          drawCharacter(0, 0, {
            facing: 1, workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc', pantsColor: '#3f444c',
            longHair: '#4a3426', glasses: true, mustache: true
          });
          ctx.restore();
        } else if (!is2F && zhenyaHere) {
          react(fixedTarget('zhenya', 0).key, zhenyaX, () => drawCharacter(zhenyaX, groundY, {
            facing: courier.mode === 'copy' ? 1 : gameState.playerX >= zhenyaX ? 1 : -1, workRobe: true,
            jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc', pantsColor: '#3f444c',
            longHair: '#4a3426', glasses: true, mustache: true
          }));
          if (nearbyId === 'zhenya') drawNameTag(zhenyaX, groundY - 108, 'Женя', true, gameState.heldDrinks.length > 0 ? '[E] Угостить' : '[E] Поговорить');
          const phrase = Date.now() < zhenyaPhraseUntil ? zhenyaPhrase : courier.mode === 'wait' ? courier.waitText : '';
          if (!activeDialogue && phrase) drawSpeechBubble(zhenyaX, groundY - (courier.mode === 'copy' ? 188 : 154), phrase);
          if (courier.mode === 'copy') {
            const sec = Math.ceil(courier.left);
            drawProgressBar(zhenyaX, groundY - 168, 1 - courier.left / COPY_SEC, 'Ксерит… ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'));
          }
        }
        if (!is2F && tree.fallAt && !tree.restored) {
          const p = Math.min(1, (Date.now() - tree.fallAt) / TREE_FALL_MS);
          const lift = tree.helper && tree.helper.phase === 'tree' ? tree.helper.time / LIFT_SEC : 0;
          const k = p * p * p * (1 - lift);
          ctx.save();
          // основание отъезжает, крона поворачивается вокруг него
          ctx.translate(TREE_X + tree.dir * 45 * k, groundY - 26 * k);
          ctx.rotate(tree.dir * Math.PI / 2 * k);
          drawChristmasTree(0, 0, timeSec);
          ctx.restore();
          if (tree.pinned) drawSpeechBubble(ZHENYA_X - 60, groundY - 92, tree.cry);
          if (tree.walker) {
            ctx.save(); ctx.globalAlpha = Math.max(0, tree.walker.alpha);
            drawCharacter(tree.walker.x, groundY, {
              facing: -1, walkPhase: tree.walker.phase, workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc',
              pantsColor: '#3f444c', longHair: '#4a3426', glasses: true, mustache: true
            });
            ctx.restore();
          }
        }
        if (!is2F && tree.walker && tree.restored) {
          ctx.save(); ctx.globalAlpha = Math.max(0, tree.walker.alpha);
          drawCharacter(tree.walker.x, groundY, { facing: -1, walkPhase: tree.walker.phase, workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc', pantsColor: '#3f444c', longHair: '#4a3426', glasses: true, mustache: true });
          ctx.restore();
        }
        const npcList = is2F ? officeNPCs2F : officeNPCs1F;
        for (const npc of npcList) {
          if (npc.alpha <= 0.01) continue;
          ctx.save(); ctx.globalAlpha = npc.alpha;
          bendHelper(npc, npc.x, groundY, npc.facing, () => react(npc, npc.x, () => drawCharacter(npc.x, groundY, { facing: npc.facing, walkPhase: npc.walkPhase, jacketColor: npc.jacketColor, accentColor: npc.accentColor, pantsColor: npc.pantsColor, isOffice: true, folderColor: npc.folderColor })));
          ctx.restore();
        }
      }

