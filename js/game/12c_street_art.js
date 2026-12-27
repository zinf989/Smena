      // --- УЛИЦА ПЕРЕД ПРОХОДНОЙ: графика, въездные ворота, камера за автобусом ---
      const GATE_X = 2330;          // въездные ворота (правее проходной)
      const STREET_VIEW_W = 2760;   // до этого места дорисована улица (видно, пока камера следит за автобусом)
      let gateOpen = 0, gateClock = 0, busCamDone = false, gateShutAt = 0;

      function updateGate() {
        const now = performance.now(), dt = Math.min(0.05, (now - gateClock) / 1000);
        gateClock = now;
        if (bus.phase === 'wait') { gateOpen = 0; busCamDone = false; gateShutAt = 0; return; }
        const want = bus.phase === 'leave' && bus.x + BUS_LENGTH > GATE_X - 520 && bus.x < GATE_X + 90 ? 1 : 0;
        gateOpen += Math.max(-dt / 1.2, Math.min(dt / 1.2, want - gateOpen));
      }

      // Куда смотрит камера, пока автобус уезжает (null — обычная камера за Иванной)
      function busCameraX() {
        updateGate();
        if (busCamDone || bus.phase === 'wait' || bus.phase === 'arrive' || bus.phase === 'unload') return null;
        // После закрытия ворот ещё секунду показываем их, потом возвращаемся
        const shut = bus.phase === 'gone' || (bus.x > GATE_X + 90 && gateOpen === 0);
        if (shut && !gateShutAt) gateShutAt = performance.now();
        const passed = shut && performance.now() - gateShutAt > 1100;
        // Движение, диалог или уход из локации сразу возвращают обычную камеру
        if (passed || gameState.scene !== 'checkpoint_street' || gameState.isMovingLeft || gameState.isMovingRight || activeDialogue || gameState.modalOpen) {
          busCamDone = true; return null;
        }
        return Math.min(GATE_X - 40, Math.max(bus.x + BUS_LENGTH / 2, gameState.playerX));
      }

      const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
      const disc = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
      const poly = (pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); };
      const seg = (x1, y1, x2, y2, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
      const label = (text, x, y, size, c, weight) => { ctx.fillStyle = c; ctx.font = (weight || 'bold') + ' ' + size + 'px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(text, x, y); };
      const shade = (x, y, rx, ry) => { ctx.fillStyle = 'rgba(15,23,42,0.22)'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };

      function drawFirTree(x, base, h) {
        shade(x + 6, base, h * 0.2, 5);
        box(x - 6, base - 30, 12, 30, '#5b3a1e'); box(x - 6, base - 30, 4, 30, '#7a5230');
        const tiers = 8;
        for (let i = 0; i < tiers; i++) {
          const y = base - 18 - i * (h - 36) / tiers;
          const w = h * 0.25 * (1 - i / (tiers + 1.2)), th = h / 4.4;
          const jag = [[x, y - th], [x + w * 0.45, y - th * 0.45], [x + w * 0.32, y - th * 0.42], [x + w, y + 2], [x + w * 0.6, y - 2], [x + w * 0.4, y + 9], [x + w * 0.1, y], [x - w * 0.2, y + 10], [x - w * 0.5, y], [x - w * 0.72, y + 5], [x - w, y + 2], [x - w * 0.32, y - th * 0.42], [x - w * 0.45, y - th * 0.45]];
          poly(jag, i % 2 ? '#1d5642' : '#174636');
          poly([[x, y - th], [x - w * 0.45, y - th * 0.45], [x - w * 0.32, y - th * 0.42], [x - w * 0.9, y], [x - w * 0.3, y - 5]], i % 2 ? '#2e7456' : '#276049');
          seg(x, y - th * 0.45, x + w * 0.62, y - 4, '#103428', 1.5);
        }
      }

      function drawLeafTree(x, base, s) {
        shade(x, base, 30 * s, 5);
        box(x - 5 * s, base - 60 * s, 10 * s, 60 * s, '#6b4a2f');
        seg(x, base - 48 * s, x - 24 * s, base - 82 * s, '#6b4a2f', 5 * s);
        seg(x, base - 56 * s, x + 22 * s, base - 90 * s, '#6b4a2f', 4 * s);
        [[-28, -84, 26, '#2f6b2f'], [26, -88, 27, '#2f6b2f'], [0, -106, 34, '#3f7f34'], [-16, -76, 22, '#3f7f34'], [18, -70, 20, '#35722f'], [-10, -116, 20, '#569a42'], [-32, -94, 14, '#569a42'], [20, -106, 15, '#4b8f3c']]
          .forEach(([dx, dy, r, c]) => disc(x + dx * s, base + dy * s, r * s, c));
        for (let k = 0; k < 14; k++) disc(x + Math.sin(k * 2.4) * 36 * s, base - (92 + Math.cos(k * 1.7) * 28) * s, 2.5 * s, '#77b554');
      }

      function drawFlowers(x, y, w, color) {
        for (let k = 0; k * 9 < w; k++) {
          const px = x + k * 9, py = y - (k * 7 % 3) * 3;
          disc(px, py + 3, 5, '#2f6b2f'); disc(px, py - 1, 3, color); disc(px, py - 1, 1.1, '#fef08a');
        }
      }

      function drawFlowerBed(x, y, w) {
        shade(x + w / 2, y + 17, w / 2 + 6, 6);
        ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.roundRect(x, y, w, 18, 8); ctx.fill();
        ctx.fillStyle = '#6b4a2f'; ctx.beginPath(); ctx.roundRect(x + 4, y + 3, w - 8, 10, 5); ctx.fill();
        drawFlowers(x + 11, y + 5, w - 20, '#e11d48'); drawFlowers(x + 16, y + 10, w - 30, '#facc15');
      }

      function drawStreetLamp(x, base) {
        shade(x, base, 12, 3);
        box(x - 4, base - 12, 8, 12, '#475569'); box(x - 2.5, base - 195, 5, 185, '#64748b'); box(x - 2.5, base - 195, 2, 185, '#94a3b8');
        seg(x, base - 193, x + 26, base - 200, '#64748b', 4);
        poly([[x + 16, base - 204], [x + 38, base - 206], [x + 40, base - 196], [x + 18, base - 195]], '#334155');
        box(x + 20, base - 196, 18, 4, '#fef9c3');
      }

      function drawUrn(x, base) {
        shade(x, base, 13, 3);
        poly([[x - 9, base - 28], [x + 9, base - 28], [x + 7, base], [x - 7, base]], '#3f4b5b');
        for (let k = -5; k <= 5; k += 5) box(x + k - 1, base - 25, 2, 22, '#64748b');
        box(x - 11, base - 32, 22, 5, '#94a3b8');
      }

      // Заводской забор из секций
      function drawFence(x1, x2, base) {
        for (let x = x1; x < x2; x += 60) {
          box(x, base - 66, 6, 66, '#64748b'); box(x, base - 68, 6, 4, '#cbd5e1');
          box(x + 6, base - 56, 54, 4, '#8b95a3'); box(x + 6, base - 18, 54, 4, '#8b95a3');
          for (let px = x + 10; px < x + 58; px += 9) box(px, base - 62, 3, 56, '#94a3b8');
        }
      }

      // Дальние трубы и корпуса в дымке
      function drawFarPlant(x, base) {
        ctx.save(); ctx.globalAlpha = 0.45;
        box(x, base - 120, 170, 120, '#64748b'); box(x + 150, base - 85, 120, 85, '#7b8798');
        [[30, 250], [75, 210], [215, 185]].forEach(([dx, h]) => {
          box(x + dx, base - h, 18, h, '#64748b'); box(x + dx - 2, base - h, 22, 8, '#b91c1c'); box(x + dx, base - h + 26, 18, 6, '#e2e8f0');
          const t = Date.now() * 0.0004 + dx;
          for (let k = 0; k < 3; k++) { const p = (t + k / 3) % 1; ctx.globalAlpha = 0.4 * (1 - p); disc(x + dx + 9 + p * 46, base - h - 10 - p * 40, 8 + p * 14, '#f1f5f9'); ctx.globalAlpha = 0.45; }
        });
        ctx.restore();
      }

      // Административное здание за вывеской
      function drawAdminBuilding(base) {
        const S = STOP_SPACE;
        const block = (x, w, h, wall, edge) => {
          box(x, base - h, w, h, wall); box(x + w - 8, base - h, 8, h, edge); box(x - 4, base - h - 7, w + 8, 8, '#475569'); box(x - 4, base - h - 7, w + 8, 3, '#e2e8f0');
        };
        const windows = (x, y, cols, step, w, h) => {
          for (let c = 0; c < cols; c++) {
            const wx = x + c * step;
            box(wx - 2, y - 2, w + 4, h + 4, '#f8fafc'); box(wx, y, w, h, '#3b82c4'); box(wx, y, w, h * 0.35, '#93c5fd'); box(wx + w / 2 - 1, y, 2, h, '#f8fafc');
          }
        };
        block(S + 90, 140, 200, '#b9d0e6', '#8fadc9');
        [186, 134, 82].forEach(dy => windows(S + 104, base - dy, 4, 31, 20, 30));
        block(S + 440, 270, 222, '#c6dcf0', '#8fadc9');
        [206, 154, 102, 50].forEach(dy => windows(S + 458, base - dy, 7, 36, 24, 30));
        block(S + 215, 235, 290, '#7f9cbc', '#5f7d9e');
        for (let c = 0; c < 5; c++) {
          const x = S + 228 + c * 45;
          box(x, base - 278, 28, 168, '#d7e8f7'); box(x + 4, base - 278, 20, 168, '#3b6ea8');
          for (let y = base - 250; y < base - 120; y += 34) box(x, y, 28, 5, '#d7e8f7');
          seg(x + 8, base - 270, x + 20, base - 210, 'rgba(255,255,255,0.35)', 3);
        }
        box(S + 215, base - 112, 235, 112, '#5b7699');
        for (let x = S + 262; x < S + 450; x += 47) box(x, base - 112, 2, 112, '#6d89ac');
        box(S + 215, base - 114, 235, 5, '#d7e8f7');
        drawRedRoofSign(S + 575, base - 228, 38);
      }

      // Въездные ворота: дальняя часть рисуется за автобусом, ближняя — перед ним
      function drawGate(g, near) {
        const px = near ? GATE_X - 46 : GATE_X + 46, py = near ? g + 14 : g - 24, ph = near ? 205 : 196;
        const fx = (GATE_X) + (px + 82 - GATE_X) * gateOpen, fy = (g - 5) + (py - g + 5) * gateOpen;
        const at = (k, up) => [px + (fx - px) * k, py + (fy - py) * k - up];
        for (let i = 1; i <= 7; i++) { const [x, y] = at(i / 7, 12); seg(x, y, x, y - 100, near ? '#334155' : '#475569', 3.5); poly([[x - 4, y - 100], [x, y - 110], [x + 4, y - 100]], '#475569'); }
        [18, 62, 104].forEach(up => { const a = at(0, up), b = at(1, up); seg(a[0], a[1], b[0], b[1], near ? '#1e3a8a' : '#2c4a96', 6); });
        const a = at(0, 20), b = at(1, 102); seg(a[0], a[1], b[0], b[1], '#2c4a96', 3);
        shade(px, py, 17, 5);
        box(px - 9, py - ph, 18, ph, '#94a3b8'); box(px - 9, py - ph, 6, ph, '#cbd5e1'); box(px + 5, py - ph, 4, ph, '#64748b');
        box(px - 12, py - ph - 7, 24, 8, '#475569');
        for (let k = 0; k < 4; k++) box(px - 9, py - 38 + k * 9, 18, 5, k % 2 ? '#111827' : '#facc15');
        const lit = gateOpen > 0.02 && gateOpen < 0.98 && Math.floor(Date.now() / 300) % 2;
        disc(px, py - ph - 12, 6, lit ? '#fbbf24' : '#92400e');
        if (lit) disc(px, py - ph - 12, 13, 'rgba(251,191,36,0.3)');
        if (!near) { box(px - 34, py - ph + 14, 68, 20, '#1d4ed8'); label('ВЪЕЗД', px, py - ph + 29, 13, '#ffffff'); }
      }

      function drawGateBooth(x, base) {
        shade(x + 50, base, 62, 5);
        box(x, base - 118, 100, 118, '#e2e8f0'); box(x + 86, base - 118, 14, 118, '#b6c2d0'); box(x - 8, base - 130, 116, 14, '#1e3a8a');
        box(x + 10, base - 96, 64, 46, '#f8fafc'); box(x + 14, base - 92, 56, 38, '#60a5fa'); box(x + 40, base - 92, 3, 38, '#f8fafc');
        box(x + 30, base - 42, 26, 16, '#1d4ed8'); label('КПП', x + 43, base - 30, 11, '#ffffff');
      }

      // Остановка с объёмной крышей, расписанием и лавкой
      function drawBusStop(cx, base) {
        const l = cx - 115, w = 230;
        ctx.save();
        shade(cx + 8, base, 140, 8);
        [l + 16, l + w + 8].forEach(x => { box(x, base - 150, 6, 138, '#4b5563'); });
        // задняя стенка из профлиста и боковое стекло
        box(l + 8, base - 132, w - 16, 116, '#97a1af');
        for (let x = l + 12; x < l + w - 14; x += 12) { box(x, base - 132, 4, 116, '#7b8595'); box(x + 4, base - 132, 2, 116, '#b7c0cc'); }
        box(l + 8, base - 132, w - 16, 9, 'rgba(15,23,42,0.28)');
        poly([[l + w - 8, base - 134], [l + w + 12, base - 145], [l + w + 12, base - 22], [l + w - 8, base - 12]], 'rgba(186,230,253,0.55)');
        seg(l + w - 4, base - 118, l + w + 8, base - 70, '#ffffff', 2);
        // название
        box(l + 30, base - 129, 170, 21, '#1d4ed8'); box(l + 30, base - 129, 170, 3, '#3b82f6');
        label('ОСТАНОВКА «ЮЖКОКС»', cx, base - 114, 12, '#ffffff');
        // расписание
        box(l + 14, base - 104, 96, 64, '#475569'); box(l + 17, base - 101, 90, 58, '#f8fafc'); box(l + 17, base - 101, 90, 13, '#facc15');
        label('РАСПИСАНИЕ', l + 62, base - 91, 10, '#111827', '900');
        label('УТРО', l + 62, base - 79, 9, '#1d4ed8', '900'); label('06:40   07:10', l + 62, base - 69, 10, '#111827');
        label('ВЕЧЕР', l + 62, base - 58, 9, '#1d4ed8', '900'); label('18:40   19:10', l + 62, base - 48, 10, '#111827');
        // информационная табличка
        box(l + 132, base - 101, 80, 52, '#f8fafc'); box(l + 132, base - 101, 80, 13, '#c8102e');
        label('ВНИМАНИЕ', l + 172, base - 91, 9, '#ffffff', '900');
        label('Вход на завод', l + 172, base - 74, 9, '#111827'); label('по пропускам', l + 172, base - 61, 9, '#111827');
        // опоры
        [l, l + w / 2 - 3, l + w - 6].forEach((x, i) => {
          if (i === 1) return;
          box(x, base - 140, 7, 140, '#5b6472'); box(x, base - 140, 2, 140, '#cbd5e1'); box(x - 3, base - 5, 13, 5, '#374151');
          seg(x + 3, base - 122, x + (i ? -15 : 21), base - 141, '#5b6472', 3);
        });
        // лавка из брусьев
        [l + 26, cx - 3, l + w - 32].forEach(x => { box(x, base - 30, 6, 30, '#374151'); box(x - 4, base - 3, 14, 3, '#374151'); });
        [0, 4].forEach(i => { box(l + 14, base - 37 + i, w - 28, 3.5, '#b7793f'); box(l + 14, base - 37 + i, w - 28, 1, '#e0a96a'); });
        box(l + 14, base - 29, w - 28, 4, '#8a5a2e');
        // крыша
        const roof = (lift) => { ctx.beginPath(); ctx.moveTo(l - 20, base - 138 - lift); ctx.quadraticCurveTo(cx, base - 186 - lift, l + w + 20, base - 138 - lift); };
        roof(0); ctx.quadraticCurveTo(cx, base - 156, l - 20, base - 138); ctx.fillStyle = '#e2e8f0'; ctx.fill();
        ctx.lineWidth = 6; ctx.strokeStyle = '#5b6472'; roof(0); ctx.stroke();
        ctx.lineWidth = 2; ctx.strokeStyle = '#f8fafc'; roof(3); ctx.stroke();
        for (let k = 1; k < 8; k++) { const t = k / 8, x = l - 20 + (w + 40) * t; seg(x, base - 138 - 96 * t * (1 - t), x, base - 138 - 38 * t * (1 - t), '#a9b4c2', 2); }
        box(l - 20, base - 141, w + 40, 7, '#4b5563'); box(l - 20, base - 141, w + 40, 2, '#94a3b8');
        ctx.restore();
      }

      function drawStopSign(x, base) {
        box(x - 2, base - 125, 4, 125, '#64748b');
        ctx.fillStyle = '#1d4ed8'; ctx.beginPath(); ctx.roundRect(x - 17, base - 158, 34, 36, 4); ctx.fill();
        box(x - 13, base - 154, 26, 28, '#ffffff'); box(x - 10, base - 149, 20, 16, '#111827'); box(x - 8, base - 147, 16, 7, '#ffffff');
        disc(x - 5, base - 132, 3, '#111827'); disc(x + 5, base - 132, 3, '#111827');
      }

      function drawCheckpointStreet(groundY, cw) {
        const t = Date.now() * 0.001;
        const left = -cw, right = STREET_VIEW_W + cw, full = right - left;
        const S = STOP_SPACE, g = groundY;
        const sky = ctx.createLinearGradient(0, 0, 0, g);
        sky.addColorStop(0, '#0369a1'); sky.addColorStop(1, '#dbeafe');
        box(left, 0, full, g, sky); box(left, -1500, full, 1501, '#0369a1');
        [[150, 90, 1.1], [700, 60, 0.9], [1300, 80, 1], [1800, 64, 0.85], [2450, 76, 1]].forEach(([x, y, s], i) => drawYardCloud(x + Math.sin(t * 0.1 + i) * 16, y, s));

        // Дальний план: завод, деревья, забор, административное здание
        drawFarPlant(420, g - 24); drawFarPlant(2440, g - 24);
        [[-60, 1], [30, 0.8], [330, 0.95], [420, 0.75], [700, 1.05], [790, 0.8], [1640, 0.9], [2100, 1.1], [2180, 0.8], [2680, 1]].forEach(([x, s]) => drawLeafTree(x, g - 24, s));
        drawFence(left, S + 90, g - 23);
        drawFence(2040, GATE_X + 40, g - 23); drawFence(GATE_X + 280, right, g - 23);
        drawAdminBuilding(g - 24);
        drawGateBooth(GATE_X + 170, g - 24);
        for (let x = 320; x < 900; x += 34) drawBush(x, g - 30, 11 + (x % 5), x % 3 ? '#356f31' : '#4b8f3c', x % 7 === 0);

        // Дорога к воротам
        box(left, g - 24, full, 22, '#4b5563'); box(left, g - 26, full, 3, '#d1d5db'); box(left, g - 21, full, 2, '#374151');
        for (let x = left; x < right; x += 64) box(x, g - 14, 30, 3, '#e5e7eb');
        box(GATE_X - 130, g - 23, 7, 20, '#f8fafc');
        drawGate(g, false);
        drawBus(bus.x, g - 2);

        // Средний план
        drawStreetLamp(330, g - 4); drawStreetLamp(850, g - 4); drawStreetLamp(2105, g - 4); drawStreetLamp(2640, g - 4);
        drawStopSign(16, g - 4);
        drawBusStop(170, g - 4);
        drawUrn(312, g - 4);
        drawFirTree(S + 70, g - 6, 230); drawFirTree(S + 170, g - 6, 165);
        drawFirTree(S + 720, g - 6, 320);

        // Здание проходной: серая крупная плитка
        const bx = S + 820, bw = 400, bh = 230, top = g - bh;
        box(bx, top, bw, bh, '#9ca3af');
        ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 2;
        for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) ctx.strokeRect(bx + c * bw / 6, top + r * bh / 4, bw / 6, bh / 4);
        box(bx - 8, top - 12, bw + 16, 14, '#4b5563');
        [bx + 26, bx + bw - 106].forEach(wx => {
          box(wx, g - 130, 80, 68, '#f8fafc');
          box(wx + 5, g - 125, 33, 58, '#7dd3fc'); box(wx + 42, g - 125, 33, 58, '#7dd3fc');
        });
        const dx = CP_STREET_DOOR_X;
        box(dx - 44, g - 122, 88, 122, '#f8fafc');
        box(dx - 34, g - 112, 68, 66, '#7dd3fc');
        box(dx - 34, g - 38, 68, 30, '#e2e8f0');
        box(dx + 26, g - 58, 6, 20, '#64748b');
        box(dx - 66, g - 134, 132, 12, '#334155');
        box(dx - 78, g - 172, 156, 28, '#0f172a');
        label('ПРОХОДНАЯ', dx, g - 153, 15, '#f8fafc');

        drawPratSign(S + 420, g - 4);
        // Клумбы у вывески и у проходной
        for (let k = 0; k < 9; k++) drawBush(S + 230 + k * 50, g - 12, 20 + (k % 3) * 4, k % 2 ? '#2f6b2f' : '#3f7f34', k === 2 || k === 6);
        for (let k = 0; k < 8; k++) drawBush(S + 255 + k * 52, g - 8, 9, k % 2 ? '#6aa84f' : '#558b3d');
        drawFlowers(S + 225, g - 9, 180, '#f472b6'); drawFlowers(S + 430, g - 9, 210, '#fbbf24');
        drawBush(S + 770, g - 10, 18, '#3f7f34', true);
        drawBush(S + 800, g - 7, 10, '#6aa84f'); drawBush(bx + bw + 22, g - 10, 17, '#3f7f34', true); drawBush(bx + bw - 14, g - 8, 11, '#6aa84f');
        drawUrn(S + 852, g - 2);

        // Газон, тротуарная плитка, бордюр, дорожка к проходной
        box(left, g, full, 500, '#4d8b31');
        for (let x = left, i = 0; x < right; x += 73, i++) {
          const y = g + 40 + (i * 37 % 90);
          ctx.fillStyle = i % 2 ? 'rgba(132,190,83,0.35)' : 'rgba(42,100,32,0.35)'; ctx.beginPath(); ctx.ellipse(x, y, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
          seg(x + 20, y + 8, x + 17, y, '#6fae45', 2); seg(x + 22, y + 8, x + 24, y - 2, '#6fae45', 2);
        }
        box(left, g - 4, full, 28, '#a7adb7'); box(left, g - 4, full, 3, '#d1d5db'); box(left, g + 10, full, 1.5, '#8b929d');
        for (let x = left, i = 0; x < right; x += 34, i++) { box(x, g - 1, 1.5, 11, '#8b929d'); box(x + 17, g + 11, 1.5, 13, '#8b929d'); if (i % 4 === 1) box(x + 2, g, 31, 10, '#9aa1ad'); }
        poly([[dx - 50, g], [dx + 50, g], [dx + 150, g + 500], [dx - 190, g + 500]], '#b8a99a');
        ctx.strokeStyle = '#8f8174'; ctx.lineWidth = 1.5;
        for (let y = 36; y < 300; y += 28) {
          ctx.beginPath(); ctx.moveTo(dx - 50 - y * 0.28, g + y); ctx.lineTo(dx + 50 + y * 0.2, g + y); ctx.stroke();
        }
        for (let cx = left; cx < right; cx += 28) {
          if (cx > dx - 90 && cx < dx + 50) continue;
          box(cx, g + 24, 28, 8, Math.floor((cx - left) / 28) % 2 ? '#111827' : '#f8fafc');
        }
        box(left, g + 32, dx - 62 - left, 4, 'rgba(15,23,42,0.22)'); box(dx + 58, g + 32, right - dx - 58, 4, 'rgba(15,23,42,0.22)');
        [[210, 110], [470, 150], [760, 110], [1060, 170], [1380, 140], [2060, 120], [2500, 150]].forEach(([x, w]) => drawFlowerBed(x, g + 54, w));
        [[120, 12], [405, 9], [660, 11], [960, 13], [1290, 10], [1575, 12], [2250, 11]].forEach(([x, r]) => drawBush(x, g + 68, r, '#2f6b2f', x % 2 === 0));

        drawGate(g, true);
        streetWorkers.forEach(n => drawWorker(n, g));
        const near = (!activeDialogue && !isTransitioning) ? getNearbyInteractable() : null;
        if (near && near.id === 'to_checkpoint') drawNameTag(dx, g - 182, 'Проходная ▸', true, '[E] Войти');
        if (near && near.id === 'bench_stop' && !gameState.isSitting) drawNameTag(170, g - 196, 'Лавочка', true, '[E] Сесть');
      }
