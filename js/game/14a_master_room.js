      // --- КАБИНЕТ МАСТЕРА УЧАСТКА (ЖДЦ): интерьер и выключатель света ---
      const MR_SWITCH_X = 182, MR_LAMPS = [235, 420, 760];
      let masterLight = true, mrArt = null;
      const masterDark = () => !masterLight || lightsOff();

      function toggleMasterLight() {
        masterLight = !masterLight;
        gameState.facing = gameState.playerX <= MR_SWITCH_X ? 1 : -1;
        loadSfx(); ensureAudio();
        kickTone('square', masterLight ? 2100 : 1500, 500, 0.03, 0.22);
        kickTone('triangle', masterLight ? 420 : 300, 140, 0.05, 0.2, 0.02);
      }
      // щелчок мышью или касание по самой клавише
      canvas.addEventListener('pointerdown', e => {
        if (gameState.scene !== 'room_master' || activeDialogue || gameState.modalOpen || isTransitioning || seat || watching) return;
        const cw = window.innerWidth, ch = window.innerHeight, zoom = sceneZoom('room_master', cw, ch), ground = Math.floor(ch * 0.72);
        const x = cameraX + e.clientX / zoom, dy = (e.clientY - ground) / zoom;
        if (Math.abs(x - MR_SWITCH_X) > 18 || dy < -122 || dy > -72) return;
        if (Math.abs(gameState.playerX - MR_SWITCH_X) > 95) { showToast('Подойдите ближе к выключателю'); return; }
        toggleMasterLight();
      });

      // неподвижная часть комнаты рисуется один раз; y = 0 — пол
      function mrPaintStatic() {
        const W = ROOM_WIDTHS.room_master, TOP = 260, BOTTOM = 180, S = 2;
        const cv = document.createElement('canvas'); cv.width = W * S; cv.height = (TOP + BOTTOM) * S;
        const main = ctx; ctx = cv.getContext('2d'); ctx.scale(S, S); ctx.translate(0, TOP);
        const r = (x, y, w, h, c, rad) => { ctx.fillStyle = c; if (rad) { ctx.beginPath(); ctx.roundRect(x, y, w, h, rad); ctx.fill(); } else ctx.fillRect(x, y, w, h); };
        const line = (c, w, pts) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); };
        const text = (t, x, y, size, c, max) => { ctx.fillStyle = c; ctx.font = 'bold ' + size + 'px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(t, x, y, max); };
        const shadow = (x, rx, a) => { ctx.fillStyle = 'rgba(20,12,6,' + (a || 0.3) + ')'; ctx.beginPath(); ctx.ellipse(x, 1, rx, 4.5, 0, 0, Math.PI * 2); ctx.fill(); };
        let seed = 7;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

        // потолок и верхняя стена со штукатуркой
        r(0, -TOP, W, TOP - 240, '#1e293b');
        r(0, -240, W, 194, '#e7e2d6'); r(0, -240, W, 5, '#cfc8b8');
        for (let i = 0; i < 1500; i++) r(rnd() * W, -235 + rnd() * 186, 1 + rnd(), 1, rnd() > 0.5 ? 'rgba(120,105,80,0.13)' : 'rgba(255,255,255,0.35)');
        for (let i = 0; i < 16; i++) { ctx.fillStyle = 'rgba(130,115,90,0.07)'; ctx.beginPath(); ctx.ellipse(rnd() * W, -220 + rnd() * 160, 10 + rnd() * 30, 4 + rnd() * 10, rnd() * 3, 0, Math.PI * 2); ctx.fill(); }
        // нижняя панель, молдинг, плинтус
        r(0, -46, W, 46, '#8d9db1'); r(0, -46, W, 46, 'rgba(30,41,59,0.06)');
        for (let i = 0; i < 160; i++) r(rnd() * W, -42 + rnd() * 34, 2 + rnd() * 5, 1, 'rgba(30,41,59,0.18)');
        r(0, -50, W, 5, '#f1ede2'); r(0, -45, W, 2, 'rgba(30,41,59,0.35)');
        r(0, -8, W, 8, '#4b3a2a'); r(0, -8, W, 1.5, '#8a6d4d');
        // пол: доски линолеума, швы, потёртости
        r(0, 0, W, BOTTOM, '#7d5a36');
        for (let y = 0, row = 0; y < BOTTOM; row++) {
          const h = 10 + row * 1.6;
          r(0, y, W, h, row % 2 ? 'rgba(255,225,180,0.06)' : 'rgba(40,20,5,0.07)'); r(0, y, W, 1, 'rgba(40,22,8,0.45)');
          for (let x = (row % 3) * 47; x < W; x += 140) r(x, y, 1.2, h, 'rgba(40,22,8,0.4)');
          y += h;
        }
        for (let i = 0; i < 130; i++) r(rnd() * W, 3 + rnd() * 110, 4 + rnd() * 16, 1, rnd() > 0.4 ? 'rgba(255,235,200,0.16)' : 'rgba(30,15,5,0.22)');
        const worn = ctx.createRadialGradient(110, 8, 4, 110, 8, 80);
        worn.addColorStop(0, 'rgba(230,200,160,0.22)'); worn.addColorStop(1, 'rgba(230,200,160,0)');
        r(30, 0, 160, 60, worn);
        r(0, 0, W, 4, 'rgba(0,0,0,0.22)');

        // кабель-канал, розетки и провода
        r(150, -33, 650, 5, '#f4f1ea'); r(150, -29, 650, 1.5, '#b8b2a4');
        const socket = x => { r(x - 8, -38, 16, 13, '#f8fafc', 2); r(x - 8, -38, 16, 13, 'rgba(0,0,0,0.04)'); [-3, 3].forEach(d => r(x + d - 1, -33, 2, 3, '#334155', 1)); };
        [252, 470, 650, 794].forEach(socket);
        const cord = (x1, y1, x2, y2) => { ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.bezierCurveTo(x1, -10, x2 - 6, -12, x2, y2); ctx.stroke(); };
        cord(290, -48, 252, -31); cord(262, -20, 252, -31); cord(420, -48, 470, -31); cord(690, -48, 650, -31); cord(668, -20, 650, -31); cord(820, -52, 794, -31);

        // дверь: коробка, наличники, ручка, скважина, порог, табличка
        const dx = ROOM_EXIT_X;
        r(dx - 48, -132, 96, 132, '#c9b08a'); r(dx - 48, -132, 96, 3, '#e3cfae'); r(dx - 42, -126, 84, 126, '#3b2008');
        r(dx - 38, -122, 76, 122, '#6b3d14');
        [[-116, 40], [-68, 56]].forEach(([y, h]) => { r(dx - 29, y, 58, h, '#5a3210'); r(dx - 29, y, 58, 2, '#3b2008'); r(dx - 29, y + h - 2, 58, 2, '#8a5524'); });
        for (let i = 0; i < 16; i++) r(dx - 36 + rnd() * 70, -120 + rnd() * 100, 1, 8 + rnd() * 18, 'rgba(30,12,0,0.25)');
        r(dx - 33, -100, 66, 17, '#e5e7eb', 2); r(dx - 33, -100, 66, 2, '#f8fafc'); text('Мастер участка', dx, -89, 7.5, '#0f172a', 62);
        r(dx + 19, -66, 7, 20, '#9ca3af', 2); r(dx + 9, -62, 14, 4.5, '#e5e7eb', 2);
        ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(dx + 22.5, -52, 1.8, 0, Math.PI * 2); ctx.fill(); r(dx + 21.8, -52, 1.4, 4, '#111827');
        [-108, -24].forEach(y => r(dx - 38, y, 4, 12, '#9ca3af'));
        r(dx - 46, -2, 92, 6, '#8b929d'); r(dx - 46, -2, 92, 1.5, '#d1d5db');

        // графики и чертежи в рамках
        const frame = (x, y, w, h, paper) => { r(x - 3, y + 1, w + 12, h + 8, 'rgba(0,0,0,0.18)', 2); r(x - 5, y - 5, w + 10, h + 10, '#4a2a10', 2); r(x - 3, y - 3, w + 6, h + 6, '#a9743c'); r(x, y, w, h, paper); };
        frame(196, -192, 108, 74, '#f8fafc'); text('ПРОИЗВОДИТЕЛЬНОСТЬ', 250, -182, 8, '#0f172a', 100);
        for (let k = 0; k < 4; k++) { r(210, -130 - k * 12, 88, 0.6, '#cbd5e1'); text(String(k * 25), 204, -128 - k * 12, 5, '#64748b'); }
        line('#334155', 1, [[210, -175], [210, -130], [298, -130]]);
        [24, 32, 28, 38, 43].forEach((v, i) => { r(214 + i * 17, -130 - v, 11, v, i === 4 ? '#16a34a' : '#2563eb'); text(['Пн', 'Вт', 'Ср', 'Чт', 'Пт'][i], 219.5 + i * 17, -122, 5.5, '#475569'); });
        line('#dc2626', 1.2, [[219, -158], [236, -166], [253, -162], [270, -172], [287, -176]]);
        frame(624, -192, 116, 74, '#1d4ed8');
        for (let x = 634; x < 740; x += 12) r(x, -192, 0.5, 74, 'rgba(219,234,254,0.18)');
        for (let y = -182; y < -118; y += 12) r(624, y, 116, 0.5, 'rgba(219,234,254,0.18)');
        text('ЧЕРТЁЖ: ТЕЛЕЖКА', 682, -182, 8, '#dbeafe', 108);
        ctx.strokeStyle = '#dbeafe'; ctx.lineWidth = 1.1;
        ctx.strokeRect(646, -162, 72, 12); ctx.strokeRect(668, -167, 28, 5);
        [658, 706].forEach(x => { [11, 7, 2.5].forEach(rr => { ctx.beginPath(); ctx.arc(x, -141, rr, 0, Math.PI * 2); ctx.stroke(); }); });
        line('#dbeafe', 1.1, [[669, -141], [695, -141]]);
        line('#dbeafe', 0.7, [[647, -127], [717, -127]]); line('#dbeafe', 0.7, [[647, -131], [647, -123]]); line('#dbeafe', 0.7, [[717, -131], [717, -123]]);
        text('1850', 682, -120, 6, '#dbeafe');

        // архивный шкаф с папками
        const cx = 492, cw2 = 108, H = 178;
        shadow(cx + cw2 / 2, 66, 0.35);
        r(cx + 4, -H + 4, cw2 + 3, H - 4, 'rgba(0,0,0,0.18)');
        r(cx, -H, cw2, H, '#7a5230'); r(cx + 5, -H + 5, cw2 - 10, H - 13, '#3b2815');
        r(cx - 3, -H - 4, cw2 + 6, 6, '#93683f'); r(cx, -7, cw2, 7, '#4a2f18');
        const colors = ['#1e3a5f', '#2f5d43', '#6b2433', '#5b6470', '#b29c74'];
        const names = ['Отчёты', 'Заказы', 'Чертежи', 'Списания', 'Наряды', 'Табель', 'Акты'];
        const shelf = (H - 13) / 4;
        for (let s = 0; s < 4; s++) {
          const base = -H + 5 + (s + 1) * shelf;
          let x = cx + 6;
          for (let i = 0; x < cx + cw2 - 18; i++) {
            const w = 12 + Math.floor(rnd() * 2), h = shelf - 8 + rnd() * 4, name = names[(i + s * 2) % names.length];
            ctx.save(); ctx.translate(x, base - 2);
            if (rnd() > 0.86) { ctx.translate(2, 0); ctx.rotate(0.07); }
            r(0, -h, w - 0.8, h, colors[(i * 2 + s * 3) % colors.length], 1); r(0.8, -h, 1.2, h, 'rgba(255,255,255,0.18)');
            r(2, -h + 3, w - 5, h - 11, '#f8fafc');
            ctx.save(); ctx.translate(w / 2 - 0.4, -h + 3 + (h - 11) / 2); ctx.rotate(-Math.PI / 2); text(name, 0, 2.2, 6, '#111827', h - 12); ctx.restore();
            ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(w / 2 - 0.4, -4, 2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            x += w;
          }
          r(cx + 5, base - 2, cw2 - 10, 4, '#93683f'); r(cx + 5, base + 2, cw2 - 10, 2, 'rgba(0,0,0,0.35)');
        }
        // коробка с архивом и рулоны чертежей наверху
        r(cx + 6, -H - 25, 46, 21, '#b98a54', 1); r(cx + 4, -H - 28, 50, 6, '#c99a62', 1); r(cx + 18, -H - 19, 22, 10, '#f1ead9'); text('АРХИВ', cx + 29, -H - 11.5, 6.5, '#3b2815');
        [[cx + 58, -H - 11, 46], [cx + 63, -H - 18, 38]].forEach(([x, y, w]) => {
          r(x, y, w, 7, '#e8eef7', 3.5); r(x + w * 0.45, y, 4, 7, '#b91c1c');
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x + w - 3.5, y + 3.5, 2, 0, 5); ctx.stroke();
        });

        // тени под мебелью
        shadow(290, 52); shadow(420, 52); shadow(690, 52); shadow(828, 36); shadow(905, 30);
        ctx = main;
        return { cv, W, TOP, H: TOP + BOTTOM };
      }

      // системный блок и ведро под столом
      function mrTower(x, y) {
        ctx.fillStyle = '#1f2937'; ctx.fillRect(x - 7, y - 30, 14, 29);
        ctx.fillStyle = '#4b5563'; ctx.fillRect(x - 5, y - 27, 10, 3); ctx.fillRect(x - 5, y - 22, 10, 2);
        ctx.fillStyle = '#4ade80'; ctx.fillRect(x - 4, y - 16, 2.5, 2.5);
      }
      function mrBin(x, y) {
        ctx.fillStyle = '#e5e7eb'; ctx.beginPath(); ctx.arc(x - 3, y - 17, 3.5, 0, Math.PI * 2); ctx.arc(x + 3, y - 18, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.moveTo(x - 9, y - 17); ctx.lineTo(x + 9, y - 17); ctx.lineTo(x + 6, y); ctx.lineTo(x - 6, y); ctx.fill();
        ctx.fillStyle = '#64748b'; ctx.fillRect(x - 10, y - 18, 20, 2); for (let k = -5; k <= 5; k += 5) ctx.fillRect(x + k - 0.5, y - 14, 1, 12);
      }
      // вещи на столах (рисуются вместе со столом, поэтому исчезают, если стол сломать)
      function mrDeskItems(x, y) {
        const b = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + dx, y + dy, w, h); };
        const papers = (dx, n) => { for (let i = 0; i < n; i++) b(dx + (i % 2), -50 - i * 2, 14, 2, i % 2 ? '#e2e8f0' : '#ffffff'); };
        if (x === 420) { papers(-44, 4); papers(28, 6); return; } // стол с принтером
        const side = x === 290 ? 1 : -1; // лампа у дальнего от стула края
        b(-15, -52, 30, 4, '#cbd5e1'); for (let k = -13; k < 14; k += 4) b(k, -52, 2.5, 1.5, '#475569'); // клавиатура
        ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.ellipse(x + 21, y - 49.5, 4, 2.8, 0, Math.PI, 0); ctx.fill(); // мышь
        b(27, -59, 8, 11, '#2563eb'); b(28, -66, 1.5, 8, '#facc15'); b(31, -68, 1.5, 10, '#dc2626'); b(33, -64, 1.5, 6, '#111827'); // ручки
        papers(side === 1 ? -46 : -29, 3);
        const lx = x + (side === 1 ? 42 : -43), dir = side === 1 ? -1 : 1; // настольная лампа
        b(lx - x - 5, -51, 10, 3, '#14532d');
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lx, y - 50); ctx.lineTo(lx - dir * 3, y - 68); ctx.lineTo(lx + dir * 6, y - 80); ctx.stroke();
        ctx.fillStyle = '#166534'; ctx.beginPath(); ctx.moveTo(lx + dir * 3, y - 85); ctx.lineTo(lx + dir * 14, y - 79); ctx.lineTo(lx + dir * 4, y - 73); ctx.fill();
        if (!masterDark()) { ctx.fillStyle = 'rgba(254,240,138,0.22)'; ctx.beginPath(); ctx.moveTo(lx + dir * 9, y - 77); ctx.lineTo(lx + dir * 24, y - 49); ctx.lineTo(lx + dir * 2, y - 49); ctx.fill(); }
      }

      function mrSwitch(g) {
        const x = MR_SWITCH_X;
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x - 8, g - 107, 20, 28);
        ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(x - 10, g - 110, 20, 28, 3); ctx.fill(); ctx.stroke();
        // клавиша: верх нажат — включено, низ — выключено
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x - 6, g - 106, 12, 20);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(x - 6, masterLight ? g - 106 : g - 96, 12, 10);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 6, masterLight ? g - 96 : g - 106, 12, 3);
        ctx.fillStyle = masterLight ? '#22c55e' : '#f97316'; ctx.fillRect(x - 1.5, g - 84.5, 3, 2);
      }
      function mrExitSign(g) {
        ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.roundRect(ROOM_EXIT_X - 24, g - 151, 48, 15, 3); ctx.fill();
        ctx.strokeStyle = '#bbf7d0'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#f0fdf4'; ctx.font = 'bold 9px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ВЫХОД', ROOM_EXIT_X, g - 140);
      }
      // часы с настоящим временем и отрывной календарь
      function mrClock(g) {
        const x = 384, y = g - 166, now = new Date();
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.arc(x + 3, y + 3, 20, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 1; ctx.beginPath();
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.moveTo(x + Math.sin(a) * 14, y - Math.cos(a) * 14); ctx.lineTo(x + Math.sin(a) * 16.5, y - Math.cos(a) * 16.5); }
        ctx.stroke();
        const hand = (turn, len, w, c) => { const a = turn * Math.PI * 2; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len); ctx.stroke(); };
        const min = now.getMinutes() + now.getSeconds() / 60;
        hand((now.getHours() % 12 + min / 60) / 12, 9, 2.4, '#111827'); hand(min / 60, 14, 1.6, '#111827'); hand(now.getSeconds() / 60, 15, 0.7, '#dc2626');
        const kx = 434, ky = g - 188;
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(kx, ky, 34, 44);
        ctx.fillStyle = '#b91c1c'; ctx.fillRect(kx, ky, 34, 12);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 6.5px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(['ЯНВАРЬ', 'ФЕВРАЛЬ', 'МАРТ', 'АПРЕЛЬ', 'МАЙ', 'ИЮНЬ', 'ИЮЛЬ', 'АВГУСТ', 'СЕНТЯБРЬ', 'ОКТЯБРЬ', 'НОЯБРЬ', 'ДЕКАБРЬ'][now.getMonth()], kx + 17, ky + 8.5, 32);
        ctx.fillStyle = '#111827'; ctx.font = 'bold 19px Inter, sans-serif'; ctx.fillText(String(now.getDate()), kx + 17, ky + 32);
        ctx.fillStyle = '#64748b'; ctx.fillRect(kx + 5, ky + 37, 24, 1.5); ctx.fillStyle = '#334155'; ctx.fillRect(kx + 15, ky - 4, 4, 5);
      }
      function mrLamps(g) {
        const lit = !masterDark();
        for (const x of MR_LAMPS) {
          if (lit) {
            const glow = ctx.createLinearGradient(0, g - 204, 0, g);
            glow.addColorStop(0, 'rgba(255,250,220,0.30)'); glow.addColorStop(1, 'rgba(255,250,220,0.02)');
            ctx.fillStyle = glow; ctx.beginPath(); ctx.moveTo(x - 34, g - 204); ctx.lineTo(x + 34, g - 204); ctx.lineTo(x + 82, g); ctx.lineTo(x - 82, g); ctx.fill();
          }
          ctx.fillStyle = '#475569'; ctx.fillRect(x - 26, g - 240, 2, 28); ctx.fillRect(x + 24, g - 240, 2, 28);
          ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.roundRect(x - 40, g - 213, 80, 7, 2); ctx.fill();
          ctx.fillStyle = lit ? '#fffde7' : '#9ca3af'; ctx.beginPath(); ctx.roundRect(x - 36, g - 207, 72, 4.5, 2); ctx.fill();
        }
      }
      // сахарница и пачка чая у чайника
      function mrTeaThings(g) {
        const x = KETTLE_X;
        ctx.fillStyle = '#b91c1c'; ctx.fillRect(x - 28, g - 67, 11, 15);
        ctx.fillStyle = '#fde68a'; ctx.fillRect(x - 26, g - 63, 7, 6);
        ctx.fillStyle = '#14532d'; ctx.font = 'bold 4.5px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ЧАЙ', x - 22.5, g - 58.5);
        ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.roundRect(x + 15, g - 62, 12, 10, [2, 2, 5, 5]); ctx.fill();
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(x + 14, g - 64, 14, 3); ctx.fillRect(x + 19, g - 67, 4, 3);
        ctx.fillStyle = '#2563eb'; ctx.fillRect(x + 15, g - 58, 12, 1.5);
      }

      function drawMasterRoom(groundY, nearbyId) {
        if (!mrArt) mrArt = mrPaintStatic();
        ctx.drawImage(mrArt.cv, 0, groundY - mrArt.TOP, mrArt.W, mrArt.H);
        if (nearbyId === 'exit_room') { ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4; ctx.strokeRect(ROOM_EXIT_X - 38, groundY - 122, 76, 122); }
        mrExitSign(groundY);
        mrClock(groundY);
        mrLamps(groundY);
        mrSwitch(groundY);
        mrTower(262, groundY); mrBin(312, groundY); mrTower(668, groundY); mrBin(775, groundY);
        // контактные тени под ногами
        ctx.fillStyle = 'rgba(20,12,6,0.3)';
        for (const x of [seat ? 330 : gameState.playerX, master.state === 'away' ? null : master.x]) {
          if (x === null) continue;
          ctx.beginPath(); ctx.ellipse(x, groundY + 1, 18, 4, 0, 0, Math.PI * 2); ctx.fill();
        }
        if (seat) drawSitter(330, groundY, -1, { pantsColor: '#3f444c', longHair: '#c2410c', workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc' });
        else drawChair(334, groundY, -1);
        drawDesk(290, groundY, true);
        if (mug.where === 'desk') drawSmallMug(256, groundY - 48, mug.fill, mug.steam);
        drawDesk(420, groundY, false);
        drawKettle(groundY, false);
        mrTeaThings(groundY);
        drawWaterBottle(905, groundY);
        drawPrinter(420, groundY - 48);
        react(fixedTarget('master', 690).key, 690, () => drawTeaMan(master, groundY, { workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#f8fafc' }, 690));
        if (nearbyId === 'kettle') drawNameTag(KETTLE_X - 20, groundY - 128, 'Электрочайник', true, mug.where === 'hand' ? '[E] Налить' : kettle.state === 'idle' ? '[E] Включить' : '[E] Осмотреть');
        if (nearbyId === 'exit_room') drawNameTag(ROOM_EXIT_X, groundY - 156, '◂ В цех', true, '[E] Выйти');
        if (nearbyId === 'pc') drawNameTag(290, groundY - 102, 'Стол Иванны', true, '[E] Сесть');
        if (nearbyId === 'printer') drawNameTag(420, groundY - 128, 'Принтер LP01', true, '[E] Проверить');
        if (nearbyId === 'master' && master.state !== 'away') drawNameTag(724, groundY - 108, 'Мастер участка', true, '[E] Поговорить');
      }

      // полумрак поверх комнаты и людей; светятся экраны, индикатор принтера и «ВЫХОД»
      function drawMasterDark(groundY, left, top, w, h, nearbyId) {
        if (masterDark()) {
          ctx.fillStyle = 'rgba(7,16,46,0.66)'; ctx.fillRect(left, top, w, h);
          const power = !lightsOff(); // при выключенном рубильнике тока нет — горит только аварийный «ВЫХОД»
          ctx.save();
          const halo = (x, y, rad, c) => {
            const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
            g.addColorStop(0, 'rgba(' + c + ',0.4)'); g.addColorStop(1, 'rgba(' + c + ',0)');
            ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
          };
          mrExitSign(groundY); halo(ROOM_EXIT_X, groundY - 143, 46, '74,222,128');
          if (power) {
            for (const x of [290, 690]) {
              if (broken.has('room_master:' + x)) continue;
              ctx.fillStyle = '#38bdf8'; ctx.fillRect(x - 19, groundY - 79, 38, 24);
              ctx.fillStyle = 'rgba(240,249,255,0.75)'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 15, groundY - 75 + i * 5, 14 + (i * 7) % 16, 1.5);
              halo(x, groundY - 67, 48, '56,189,248');
            }
            ctx.fillStyle = '#4ade80'; ctx.fillRect(434, groundY - 80, 3, 3); halo(435.5, groundY - 78.5, 12, '74,222,128');
          }
          ctx.restore();
        }
        if (nearbyId === 'room_switch') drawNameTag(MR_SWITCH_X, groundY - 118, 'Выключатель', true, masterLight ? '[E] Выключить свет' : '[E] Включить свет');
      }
