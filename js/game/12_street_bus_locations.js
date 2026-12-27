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

      // Остановка: серый навес с дугой, стенка из профлиста, лавка
      function drawBusStop(cx, baseY) {
        const l = cx - 115, w = 230;
        ctx.save();
        ctx.fillStyle = '#8d96a3'; ctx.fillRect(l + 6, baseY - 122, w - 12, 104);
        ctx.fillStyle = '#7b8492';
        for (let x = l + 14; x < l + w - 10; x += 14) ctx.fillRect(x, baseY - 122, 5, 104);
        ctx.fillStyle = '#6b7280';
        [l, l + w / 2 - 3, l + w - 6].forEach(px => ctx.fillRect(px, baseY - 142, 6, 142));
        ctx.fillStyle = 'rgba(226,232,240,0.85)';
        ctx.beginPath(); ctx.moveTo(l - 20, baseY - 138); ctx.quadraticCurveTo(cx, baseY - 188, l + w + 20, baseY - 138); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 5; ctx.stroke();
        ctx.fillStyle = '#9ca3af'; ctx.fillRect(l + 14, baseY - 36, w - 28, 8);
        ctx.fillStyle = '#6b7280'; [l + 30, cx - 3, l + w - 36].forEach(px => ctx.fillRect(px, baseY - 28, 6, 28));
        ctx.fillStyle = '#1d4ed8'; ctx.fillRect(cx - 58, baseY - 116, 116, 24);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('ОСТАНОВКА', cx, baseY - 100);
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

      function drawCheckpointStreet(groundY, cw) {
        const t = Date.now() * 0.001;
        const left = -cw, full = CP_STREET_WIDTH + cw * 2;
        const sky = ctx.createLinearGradient(0, 0, 0, groundY);
        sky.addColorStop(0, '#0369a1'); sky.addColorStop(1, '#dbeafe');
        ctx.fillStyle = sky; ctx.fillRect(left, 0, full, groundY);
        ctx.fillStyle = '#0369a1'; ctx.fillRect(left, -1500, full, 1501);
        drawYardCloud(150 + Math.sin(t * 0.1) * 14, 90, 1.1);
        drawYardCloud(700 + Math.sin(t * 0.08 + 2) * 18, 60, 0.9);
        drawYardCloud(1300 + Math.sin(t * 0.09 + 1) * 16, 80, 1);
        drawYardCloud(1800 + Math.sin(t * 0.11 + 3) * 14, 64, 0.85);
        // Дорога для автобуса
        ctx.fillStyle = '#4b5563'; ctx.fillRect(left, groundY - 20, -left + STOP_SPACE + 20, 20);
        drawBus(bus.x, groundY - 2);
        drawBusStop(170, groundY - 4);
        const S = STOP_SPACE;
        drawSpruce(S + 70, groundY - 6, 230); drawSpruce(S + 170, groundY - 6, 165);
        drawSpruce(S + 720, groundY - 6, 320);

        // Здание проходной: серая крупная плитка
        const bx = S + 820, bw = 400, bh = 230, top = groundY - bh;
        ctx.fillStyle = '#9ca3af'; ctx.fillRect(bx, top, bw, bh);
        ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 2;
        for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) ctx.strokeRect(bx + c * bw / 6, top + r * bh / 4, bw / 6, bh / 4);
        ctx.fillStyle = '#4b5563'; ctx.fillRect(bx - 8, top - 12, bw + 16, 14);
        [bx + 26, bx + bw - 106].forEach(wx => {
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(wx, groundY - 130, 80, 68);
          ctx.fillStyle = '#7dd3fc'; ctx.fillRect(wx + 5, groundY - 125, 33, 58); ctx.fillRect(wx + 42, groundY - 125, 33, 58);
        });
        const dx = CP_STREET_DOOR_X;
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(dx - 44, groundY - 122, 88, 122);
        ctx.fillStyle = '#7dd3fc'; ctx.fillRect(dx - 34, groundY - 112, 68, 66);
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(dx - 34, groundY - 38, 68, 30);
        ctx.fillStyle = '#64748b'; ctx.fillRect(dx + 26, groundY - 58, 6, 20);
        ctx.fillStyle = '#334155'; ctx.fillRect(dx - 66, groundY - 134, 132, 12);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(dx - 78, groundY - 172, 156, 28);
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 15px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('ПРОХОДНАЯ', dx, groundY - 153);

        drawPratSign(S + 420, groundY - 4);
        // Зелень у таблички
        for (let k = 0; k < 9; k++) drawBush(S + 230 + k * 50, groundY - 12, 20 + (k % 3) * 4, k % 2 ? '#2f6b2f' : '#3f7f34', k === 2 || k === 6);
        drawBush(S + 770, groundY - 10, 18, '#3f7f34', true);

        // Газон, тротуар, дорожка к проходной
        ctx.fillStyle = '#4d8b31'; ctx.fillRect(left, groundY, full, 500);
        ctx.fillStyle = '#9ca3af'; ctx.fillRect(left, groundY - 4, full, 28);
        ctx.fillStyle = '#b8a99a';
        ctx.beginPath(); ctx.moveTo(dx - 50, groundY); ctx.lineTo(dx + 50, groundY); ctx.lineTo(dx + 150, groundY + 500); ctx.lineTo(dx - 190, groundY + 500); ctx.fill();
        ctx.strokeStyle = '#8f8174'; ctx.lineWidth = 1.5;
        for (let y = 36; y < 300; y += 28) {
          ctx.beginPath(); ctx.moveTo(dx - 50 - y * 0.28, groundY + y); ctx.lineTo(dx + 50 + y * 0.2, groundY + y); ctx.stroke();
        }
        for (let cx = left; cx < CP_STREET_WIDTH + cw; cx += 28) {
          if (cx > dx - 90 && cx < dx + 50) continue;
          ctx.fillStyle = Math.floor((cx - left) / 28) % 2 ? '#111827' : '#f8fafc';
          ctx.fillRect(cx, groundY + 24, 28, 8);
        }
        streetWorkers.forEach(n => drawWorker(n, groundY));
        const near = (!activeDialogue && !isTransitioning) ? getNearbyInteractable() : null;
        if (near && near.id === 'to_checkpoint') drawNameTag(dx, groundY - 182, 'Проходная ▸', true, '[E] Войти');
        if (near && near.id === 'bench_stop' && !gameState.isSitting) drawNameTag(170, groundY - 46, 'Лавочка', true, gameState.isSitting ? '[E] Встать' : '[E] Сесть');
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

      function drawCamera(x, y, dir, t) {
        ctx.save(); ctx.translate(x, y);
        ctx.fillStyle = '#e5e7eb'; ctx.fillRect(-4, -14, 8, 14);
        ctx.scale(dir, 1); ctx.rotate(0.3 + Math.sin(t * 0.7) * 0.15);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(-6, -6, 34, 14);
        ctx.fillStyle = '#111827'; ctx.fillRect(28, -4, 6, 10);
        ctx.fillStyle = Math.floor(t * 2) % 2 ? '#ef4444' : '#7f1d1d';
        ctx.beginPath(); ctx.arc(20, 1, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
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

      function drawTurnstile(x, baseY, open) {
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(x - 13, baseY - 56, 26, 56);
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x - 13, baseY - 56, 8, 56);
        ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.roundRect(x - 16, baseY - 66, 32, 12, 4); ctx.fill();
        ctx.fillStyle = open ? '#22c55e' : '#ef4444';
        ctx.beginPath(); ctx.arc(x, baseY - 42, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f1f5f9'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, baseY - 32);
        if (open) ctx.lineTo(x + 5, baseY - 4); else ctx.lineTo(x + 36, baseY - 32);
        ctx.stroke(); ctx.lineCap = 'butt';
      }

      function drawCheckpoint(groundY) {
        const t = Date.now() * 0.001, open = isTurnstileLit();
        // Стены и пол: серая крупная плитка
        ctx.fillStyle = '#9ca3af'; ctx.fillRect(0, 0, CP_WIDTH, groundY);
        for (let x = 0; x < CP_WIDTH; x += 120) for (let y = groundY, r = 0; y > 0; y -= 90, r++) {
          ctx.fillStyle = (x / 120 + r) % 2 ? '#a3aab5' : '#969da9'; ctx.fillRect(x, y - 90, 120, 90);
          ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 2; ctx.strokeRect(x, y - 90, 120, 90);
        }
        for (let x = 0; x < CP_WIDTH; x += 100) for (let y = 0; y < 200; y += 44) {
          ctx.fillStyle = (x / 100 + y / 44) % 2 ? '#6b7280' : '#737a86'; ctx.fillRect(x, groundY + y, 100, 44);
          ctx.strokeStyle = '#4b5563'; ctx.strokeRect(x, groundY + y, 100, 44);
        }
        [200, 600, 1000].forEach(x => {
          ctx.fillStyle = 'rgba(254,249,195,0.18)'; ctx.fillRect(x - 70, groundY - 262, 140, 22);
          ctx.fillStyle = '#fefce8'; ctx.fillRect(x - 55, groundY - 256, 110, 9);
        });

        drawPvcDoor(110, groundY, 'ВЫХОД В ГОРОД');
        drawPvcDoor(1090, groundY, 'НА ТЕРРИТОРИЮ');
        drawPvcDoor(PASS_DOOR_X, groundY, 'ПРОПУСКА');

        // Кабинка охраны из металлопластика с охранником внутри
        const bx = 260, bw = 180;
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(bx, groundY - 165, bw, 165);
        ctx.fillStyle = '#1e3a5f'; ctx.fillRect(bx + 10, groundY - 138, bw - 20, 84);
        ctx.save(); ctx.beginPath(); ctx.rect(bx + 10, groundY - 138, bw - 20, 84); ctx.clip();
        drawGuard(bx + 70, groundY - 22, 1);
        ctx.fillStyle = '#111827'; ctx.fillRect(bx + 112, groundY - 90, 40, 28);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(bx + 115, groundY - 87, 34, 22);
        ctx.fillStyle = 'rgba(186,230,253,0.18)'; ctx.fillRect(bx + 10, groundY - 138, bw - 20, 84);
        ctx.restore();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 5; ctx.strokeRect(bx + 10, groundY - 138, bw - 20, 84);
        ctx.beginPath(); ctx.moveTo(bx + bw / 2, groundY - 138); ctx.lineTo(bx + bw / 2, groundY - 54); ctx.stroke();
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(bx - 4, groundY - 54, bw + 8, 7);
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.strokeRect(bx + 14, groundY - 40, bw - 28, 32);
        ctx.fillStyle = '#1d4ed8'; ctx.fillRect(bx + 40, groundY - 162, 100, 18);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('ОХРАНА', bx + 90, groundY - 149);

        // Камеры, часы, стенд, огнетушитель
        drawCamera(480, groundY - 198, 1, t); drawCamera(940, groundY - 198, -1, t + 2);
        ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(700, groundY - 198, 24, 0, Math.PI * 2); ctx.fill();
        const d = new Date(), ha = (d.getHours() % 12 + d.getMinutes() / 60) * Math.PI / 6, ma = d.getMinutes() * Math.PI / 30;
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(700, groundY - 198); ctx.lineTo(700 + Math.sin(ha) * 12, groundY - 198 - Math.cos(ha) * 12);
        ctx.moveTo(700, groundY - 198); ctx.lineTo(700 + Math.sin(ma) * 19, groundY - 198 - Math.cos(ma) * 19); ctx.stroke();
        ctx.fillStyle = '#fef9c3'; ctx.fillRect(900, groundY - 140, 110, 62);
        ctx.strokeStyle = '#a16207'; ctx.lineWidth = 3; ctx.strokeRect(900, groundY - 140, 110, 62);
        ctx.fillStyle = '#7f1d1d'; ctx.font = 'bold 11px Inter, sans-serif';
        ctx.fillText('ПРЕДЪЯВИ', 955, groundY - 114); ctx.fillText('ПРОПУСК!', 955, groundY - 97);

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
          drawCharacter(0, 0, { facing: 1, isCrouched: true, tool: 'wrench' });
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
          react(workshopChat.w1, workshopChat.x1, () => drawCharacter(workshopChat.x1, groundY + nod * 0.2, { facing: 1, walkPhase: workshopChat.walkPhase, ...workshopChat.w1 }));
          react(workshopChat.w2, workshopChat.x2, () => drawCharacter(workshopChat.x2, groundY - nod * 0.2, { facing: workshopChat.leaving ? 1 : -1, walkPhase: workshopChat.walkPhase, ...workshopChat.w2 }));
          ctx.restore();
          if (workshopChat.started && !workshopChat.finished && !workshopChat.leaving) {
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

      function drawOffice(groundY) {
        const is2F = gameState.scene === 'office_2f', timeSec = Date.now() * 0.001;
        ctx.fillStyle = is2F ? '#2f3d52' : '#334155'; ctx.fillRect(0, 0, OFFICE_WIDTH, groundY);
        ctx.fillStyle = is2F ? '#1e293b' : '#263244'; ctx.fillRect(0, 0, OFFICE_WIDTH, groundY - 210);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(0, groundY - 12, OFFICE_WIDTH, 12);
        const floorGrad = ctx.createLinearGradient(0, groundY, 0, groundY + 180);
        floorGrad.addColorStop(0, '#475569'); floorGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = floorGrad; ctx.fillRect(0, groundY, OFFICE_WIDTH, 180);
        const nearby = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        const nearbyId = nearby ? nearby.id : null;
        const doors = is2F ? OFFICE_2F_DOORS : OFFICE_1F_DOORS;
        for (const d of doors) {
          const isNear = nearbyId === d.id, isQuest = Boolean(d.isQuest && (gameState.questStage === 3 || paperStep === 1));
          ctx.fillStyle = d.isQuest ? '#5a3210' : '#4a2c14'; ctx.fillRect(d.x - 36, groundY - 118, 72, 118);
          ctx.strokeStyle = isNear ? '#fbbf24' : (isQuest ? '#f59e0b' : '#7c4a21'); ctx.lineWidth = isNear ? 4 : 2.5;
          ctx.strokeRect(d.x - 36, groundY - 118, 72, 118);
          ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(d.x + 22, groundY - 56, 3.5, 0, Math.PI * 2); ctx.fill();
          drawDoorPlate(d.x, groundY - 126, d.num, d.shortName, isQuest || isNear);
          // сотрудница бухгалтерии вышла к двери и ждёт документы
          if (d.isQuest && paperStep === 1) drawCharacter(d.x + 66, groundY - 4, { jacketColor: '#0f766e', accentColor: '#f1f5f9', pantsColor: '#1f2937', helmetColor: null, longHair: '#6b3f1d', isOffice: true, facing: -1 });
          if (isNear) drawNameTag(d.x, groundY - 166, d.fullName, true, '[E] Постучать / Открыть');
        }
        if (!is2F) {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(OFFICE_WIDTH / 2 - 48, groundY - 126, 96, 126);
          ctx.strokeStyle = nearbyId === 'to_yard_from_office' ? '#fbbf24' : '#38bdf8';
          ctx.lineWidth = nearbyId === 'to_yard_from_office' ? 4 : 2.5;
          ctx.strokeRect(OFFICE_WIDTH / 2 - 48, groundY - 126, 96, 126);
          drawTreeSign(TREE_X + 110, groundY - 128);
          drawTreeBase(TREE_X, groundY);
          sceneProps.set('office:tree', { scene: 'office', x: TREE_X, half: 40, wood: true, tree: true });
          if (!tree.fallAt || tree.restored) {
            const hurt = !tree.fallAt && propHp.get('office:tree') < 100 && (isFiring() || swing);
            drawChristmasTree(TREE_X + (hurt ? Math.random() * 3 - 1.5 : 0), groundY, timeSec);
            if (!tree.fallAt && treeInReach()) drawNameTag(TREE_X, groundY - 210, 'Ёлка', true, weapon === 'grinder' ? '[E] Пилить ёлку' : '[E] Ударить по ёлке');
          }
          if (nearbyId === 'to_yard_from_office') drawNameTag(OFFICE_WIDTH / 2, groundY - 148, 'Выход на территорию', true, '[E] Выйти');
          drawStaircase(OFFICE_WIDTH - 120, groundY, true, nearbyId === 'to_office_2f');
          if (nearbyId === 'to_office_2f') drawNameTag(OFFICE_WIDTH - 120, groundY - 180, 'Лестница на 2 этаж', true, '[E] Подняться');
        } else {
          drawStaircase(OFFICE_WIDTH / 2, groundY, false, nearbyId === 'to_office_1f');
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

