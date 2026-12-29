      // --- КАБИНЕТ МАСТЕРА УЧАСТКА (ЖДЦ): интерьер и выключатель света ---
      const MR_SWITCH_X = 182, MR_LAMPS = [235, 420, 760];
      const MR_LEFT = 100; // запас комнаты слева от нуля: место для шкафчика Иванны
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
        const cv = document.createElement('canvas'); cv.width = (W + MR_LEFT) * S; cv.height = (TOP + BOTTOM) * S;
        const main = ctx; ctx = cv.getContext('2d'); ctx.scale(S, S); ctx.translate(MR_LEFT, TOP);
        const r = (x, y, w, h, c, rad) => { if (x === 0 && w === W) { x = -MR_LEFT; w = W + MR_LEFT; } ctx.fillStyle = c; if (rad) { ctx.beginPath(); ctx.roundRect(x, y, w, h, rad); ctx.fill(); } else ctx.fillRect(x, y, w, h); };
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
          for (let x = (row % 3) * 47 - 140; x < W; x += 140) r(x, y, 1.2, h, 'rgba(40,22,8,0.4)');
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
        return { cv, W: W + MR_LEFT, TOP, H: TOP + BOTTOM };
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

      // личный шкафчик Иванны: глухая литая дверь, внутри тот же сейф, что и в столе
      function drawIvannaLocker(groundY, near) {
        const x = SAFE_LOCKER_X, y = groundY - 132;
        const r = (c, a, b, w, h, rad = 2) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x + a, y + b, w, h, rad); ctx.fill(); };
        r('rgba(20,12,6,0.3)', -24, 129, 48, 6, 3);
        r('#334155', -22, 0, 44, 132, 3); r('#1f2937', -20, 128, 6, 4); r('#1f2937', 14, 128, 6, 4);
        const steel = ctx.createLinearGradient(x - 18, 0, x + 18, 0);
        steel.addColorStop(0, '#94a3b8'); steel.addColorStop(0.45, '#718096'); steel.addColorStop(1, '#55647a');
        r(steel, -18, 4, 36, 122); r('#cbd5e1', -18, 4, 36, 1.5); r('#334155', -18, 124.5, 36, 1.5);
        r('#1f2937', -20, 18, 4, 12); r('#1f2937', -20, 100, 4, 12);              // петли
        r('#e2e8f0', -13, 20, 28, 12, 1);                                          // табличка
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 7px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ИВАННА', x + 1, y + 28.5, 26);
        r('#1f2937', 9, 62, 5, 20); r('#e2e8f0', 10, 63, 2, 18, 1);                // ручка
        ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(x + 11.5, y + 90, 2, 0, Math.PI * 2); ctx.fill(); r('#111827', 10.8, 90, 1.4, 4, 0);
        if (near) { ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3; ctx.strokeRect(x - 22, y, 44, 132); }
      }

      function drawMasterRoom(groundY, nearbyId) {
        if (!mrArt) mrArt = mrPaintStatic();
        ctx.drawImage(mrArt.cv, -MR_LEFT, groundY - mrArt.TOP, mrArt.W, mrArt.H);
        if (nearbyId === 'exit_room') { ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4; ctx.strokeRect(ROOM_EXIT_X - 38, groundY - 122, 76, 122); }
        drawIvannaLocker(groundY, nearbyId === 'ivanna_locker');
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
        if (nearbyId === 'ivanna_locker') drawNameTag(SAFE_LOCKER_X, groundY - 150, 'Шкафчик Иванны', true, '[E] Открыть');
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

      // ====== КАБИНЕТЫ ЭКОНОМИСТА/КЛАДОВЩИКА И НАЧАЛЬНИКА: интерьер и свет ======
      const OF_SWITCH_X = MR_SWITCH_X, OF_LAMPS = { room_econ: [220, 500, 790], room_chief: [200, 470, 740] };
      const ofLight = { room_econ: true, room_chief: true }, ofArt = {};
      let ofOnAt = -9999, ofHover = false;
      const ofScene = () => gameState.scene === 'room_econ' || gameState.scene === 'room_chief';

      // яркость 0..1; при включении лампы мигают
      function ofLevel() {
        if (!ofLight[gameState.scene] || lightsOff()) return 0;
        const t = performance.now() - ofOnAt;
        if (t > 900) return 1;
        return t < 90 ? 0.8 : t < 190 ? 0.1 : t < 320 ? 0.9 : t < 430 ? 0.35 : t < 600 ? 1 : t < 660 ? 0.6 : 1;
      }
      function toggleOfficeLight() {
        const on = ofLight[gameState.scene] = !ofLight[gameState.scene];
        if (on) ofOnAt = performance.now();
        gameState.facing = gameState.playerX <= OF_SWITCH_X ? 1 : -1;
        loadSfx(); ensureAudio();
        kickTone('square', on ? 2100 : 1500, 500, 0.03, 0.22);
        kickTone('triangle', on ? 420 : 300, 140, 0.05, 0.2, 0.02);
      }

      // мышь и касание по выключателю
      function ofOnSwitch(e) {
        if (!ofScene() || activeDialogue || gameState.modalOpen || isTransitioning || seat || watching) return false;
        const cw = window.innerWidth, ch = window.innerHeight, zoom = sceneZoom(gameState.scene, cw, ch), ground = Math.floor(ch * 0.72);
        const x = cameraX + e.clientX / zoom, dy = (e.clientY - ground) / zoom;
        return Math.abs(x - OF_SWITCH_X) <= 18 && dy >= -122 && dy <= -70;
      }
      canvas.addEventListener('pointermove', e => {
        ofHover = ofOnSwitch(e);
        canvas.style.cursor = ofHover || foodHover ? 'pointer' : '';
      });
      canvas.addEventListener('pointerdown', e => {
        if (!ofOnSwitch(e)) return;
        if (Math.abs(gameState.playerX - OF_SWITCH_X) > 95) { showToast('Подойдите ближе к выключателю'); return; }
        toggleOfficeLight();
      });

      // --- примитивы ---
      function ofR(x, y, w, h, c, rad) { ctx.fillStyle = c; if (rad) { ctx.beginPath(); ctx.roundRect(x, y, w, h, rad); ctx.fill(); } else ctx.fillRect(x, y, w, h); }
      function ofText(t, x, y, size, c, max) { ctx.fillStyle = c; ctx.font = 'bold ' + size + 'px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(t, x, y, max); }
      function ofLine(c, w, pts) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
      function ofCircle(x, y, rad, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill(); }
      function ofGrad(x1, y1, x2, y2, a, b) { const g = ctx.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
      function ofShadow(x, rx, a) { ctx.fillStyle = 'rgba(20,12,6,' + (a || 0.3) + ')'; ctx.beginPath(); ctx.ellipse(x, 1, rx, 4.5, 0, 0, Math.PI * 2); ctx.fill(); }
      // коробка с объёмом: боковая и верхняя грани
      function ofBox(x, y, w, h, front, top, side, d = 5) {
        ofR(x, y, w, h, front);
        ctx.fillStyle = top; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + d, y - d); ctx.lineTo(x + w + d, y - d); ctx.lineTo(x + w, y); ctx.fill();
        ctx.fillStyle = side; ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + d, y - d); ctx.lineTo(x + w + d, y + h - d); ctx.lineTo(x + w, y + h); ctx.fill();
        ctx.strokeStyle = 'rgba(15,23,42,0.5)'; ctx.lineWidth = 0.8; ctx.strokeRect(x, y, w, h);
      }

      // --- предметы интерьера (рисуются один раз в кеш) ---
      function ofFrame(x, y, w, h, title, paper) {
        ofR(x - 2, y + 2, w + 12, h + 8, 'rgba(0,0,0,0.2)', 3);
        ofR(x - 5, y - 5, w + 10, h + 10, '#3f2208', 2); ofR(x - 3, y - 3, w + 6, h + 6, ofGrad(x, y, x + w, y + h, '#c08a4c', '#6b3f16')); ofR(x, y, w, h, paper);
        ofText(title, x + w / 2, y + 11, 8.5, paper === '#1d4ed8' ? '#dbeafe' : '#0f172a', w - 6);
      }
      function ofGlass(x, y, w, h) {
        ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.moveTo(x + w * 0.62, y); ctx.lineTo(x + w * 0.8, y); ctx.lineTo(x + w * 0.45, y + h); ctx.lineTo(x + w * 0.27, y + h); ctx.fill();
      }
      function ofReport(x, y) {
        ofFrame(x, y, 110, 78, 'ПРОИЗВОДИТЕЛЬНОСТЬ', '#f8fafc');
        for (let k = 0; k < 4; k++) ofR(x + 10, y + 70 - k * 13, 94, 0.6, '#cbd5e1');
        ofLine('#334155', 1, [[x + 10, y + 18], [x + 10, y + 70], [x + 104, y + 70]]);
        [24, 34, 30, 41, 48].forEach((v, i) => { ofR(x + 15 + i * 18, y + 70 - v, 11, v, i === 4 ? '#16a34a' : '#2563eb'); ofR(x + 15 + i * 18, y + 70 - v, 3, v, 'rgba(255,255,255,0.3)'); ofText(['Пн', 'Вт', 'Ср', 'Чт', 'Пт'][i], x + 20.5 + i * 18, y + 76.5, 5.5, '#475569'); });
        ofLine('#dc2626', 1.2, [[x + 20, y + 42], [x + 38, y + 32], [x + 56, y + 37], [x + 74, y + 24], [x + 92, y + 17]]);
        ofGlass(x, y, 110, 78);
      }
      function ofWagonFrame(x, y) {
        ofFrame(x, y, 120, 78, 'ПОЛУВАГОН 12-132', '#bae6fd');
        ofR(x, y + 14, 120, 52, ofGrad(0, y + 14, 0, y + 66, '#bae6fd', '#e0f2fe'));
        ofR(x, y + 66, 120, 12, '#64748b'); ofR(x, y + 70, 120, 1.5, '#cbd5e1');
        for (let k = 4; k < 120; k += 10) ofR(x + k, y + 72, 5, 4, '#3f2d1d');
        ctx.save(); ctx.translate(x + 8, y + 70); ctx.scale(0.5, 0.5); drawWagon(0, 0); ctx.restore();
        ofGlass(x, y, 120, 78);
      }
      function ofBlueFrame(x, y) {
        ofFrame(x, y, 120, 78, 'ЧЕРТЁЖ: ТЕЛЕЖКА', '#1d4ed8');
        for (let k = 10; k < 120; k += 12) ofR(x + k, y + 14, 0.5, 64, 'rgba(219,234,254,0.2)');
        for (let k = 22; k < 78; k += 12) ofR(x, y + k, 120, 0.5, 'rgba(219,234,254,0.2)');
        ctx.strokeStyle = '#dbeafe'; ctx.lineWidth = 1.1; ctx.strokeRect(x + 22, y + 34, 76, 14); ctx.strokeRect(x + 46, y + 28, 28, 6);
        [34, 86].forEach(cx => [11, 7, 2.5].forEach(rr => { ctx.beginPath(); ctx.arc(x + cx, y + 56, rr, 0, Math.PI * 2); ctx.stroke(); }));
        ofLine('#dbeafe', 1.1, [[x + 45, y + 56], [x + 75, y + 56]]);
        ofLine('#dbeafe', 0.7, [[x + 22, y + 22], [x + 98, y + 22]]); ofLine('#dbeafe', 0.7, [[x + 22, y + 18], [x + 22, y + 26]]); ofLine('#dbeafe', 0.7, [[x + 98, y + 18], [x + 98, y + 26]]);
        ofText('1850', x + 60, y + 74, 6, '#dbeafe');
        ofGlass(x, y, 120, 78);
      }
      function ofPoster(x, y, title, lines) {
        ofR(x + 2, y + 3, 56, 52, 'rgba(0,0,0,0.18)');
        ofR(x, y, 56, 52, '#fef9c3'); ofR(x, y, 56, 13, '#b91c1c'); ofText(title, x + 28, y + 9, 6.5, '#ffffff', 52);
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(x + 13, y + 18); ctx.lineTo(x + 23, y + 35); ctx.lineTo(x + 3, y + 35); ctx.fill();
        ofText('!', x + 13, y + 33, 10, '#111827');
        lines.forEach((t, i) => ofText(t, x + 39, y + 23 + i * 8, 5.5, '#111827', 30));
        ofR(x + 5, y + 41, 46, 2, '#94a3b8'); ofR(x + 5, y + 46, 34, 2, '#94a3b8');
        [[x + 3, y + 2], [x + 53, y + 2]].forEach(([a, b]) => ofCircle(a, b, 1.5, '#e5e7eb'));
      }
      function ofCoatRack(x) {
        ofShadow(x, 20);
        ofR(x - 2, -112, 4, 110, ofGrad(x - 2, 0, x + 2, 0, '#a16207', '#451a03'));
        ofLine('#451a03', 3, [[x - 14, -2], [x, -12], [x + 14, -2]]);
        ofLine('#78350f', 3, [[x - 13, -108], [x, -100], [x + 13, -108]]);
        ofCircle(x, -114, 3.5, '#a16207');
        ofR(x - 18, -102, 17, 44, '#f97316', [7, 7, 3, 3]); ofR(x - 18, -82, 17, 4, '#e5e7eb'); ofR(x - 10, -100, 1.2, 40, '#7c2d12'); // сигнальный жилет
        ofR(x + 4, -116, 18, 10, '#f8fafc', [9, 9, 1, 1]); ofR(x + 2, -107, 22, 2.5, '#cbd5e1'); // каска
      }
      function ofExtinguisher(x, y) {
        ofR(x - 10, y - 3, 20, 52, 'rgba(0,0,0,0.14)', 4); ofR(x - 10, y - 22, 20, 13, '#b91c1c', 2); ofText('01', x, y - 12, 8, '#ffffff');
        ofR(x - 8, y + 4, 16, 40, ofGrad(x - 8, 0, x + 8, 0, '#f87171', '#991b1b'), [7, 7, 3, 3]);
        ofR(x - 3, y - 3, 6, 7, '#1f2937'); ofR(x - 7, y - 5, 12, 3, '#111827');
        ofLine('#111827', 2, [[x + 3, y], [x + 11, y + 6], [x + 8, y + 26]]); ofR(x - 6, y + 17, 12, 13, '#f8fafc'); ofText('ОП', x, y + 26, 6, '#111827');
        ofR(x - 10, y + 33, 20, 3, '#475569');
      }
      // шкаф с папками: x — левый край, h — высота
      function ofCabinet(x, w, h, rows) {
        ofShadow(x + w / 2, w / 2 + 10, 0.35);
        ofBox(x, -h, w, h, '#8a5a32', '#b07d4b', '#5c3a1c');
        const sh = (h - 10) / rows, cols = ['#1e3a5f', '#2f5d43', '#6b2433', '#5b6470', '#b29c74'];
        for (let s = 0; s < rows; s++) {
          const top = -h + 5 + s * sh;
          ofR(x + 4, top, w - 8, sh - 3, '#2f2010');
          for (let i = 0, px = x + 6; px + 8 < x + w - 4; i++, px += 9) {
            const ph = sh - 8 - (i * 5 + s * 3) % 4;
            ofR(px, top + sh - 3 - ph, 8, ph, cols[(i * 2 + s * 3) % cols.length], 1); ofR(px + 1.5, top + sh - ph, 5, 7, '#f8fafc');
          }
        }
      }
      function ofRack() {
        ofShadow(812, 62, 0.35);
        const post = x => { ofR(x, -150, 7, 150, ofGrad(x, 0, x + 7, 0, '#cbd5e1', '#475569')); for (let y = -144; y < -6; y += 9) ofR(x + 2.5, y, 2, 3, '#1f2937'); ofR(x - 2, -3, 11, 3, '#1f2937'); };
        ofLine('rgba(71,85,105,0.55)', 2, [[764, -140], [858, -14]]); ofLine('rgba(71,85,105,0.55)', 2, [[858, -140], [764, -14]]);
        post(760); post(853);
        const carton = (x, base, w, h, tag) => {
          ofBox(x, base - h, w, h, '#c08446', '#dcaa6c', '#8d5a28', 4);
          ofR(x + w / 2 - 4, base - h, 8, h, 'rgba(250,230,180,0.55)'); ofR(x + 2, base - h + 9, w - 4, 10, '#f8fafc'); ofText(tag, x + w / 2, base - h + 16.5, 6, '#111827', w - 6);
        };
        [[140, 'МЕТИЗЫ', 'СИЗ'], [95, 'РОБЫ', 'ЗИП'], [50, 'КАСКИ', 'ВЕТОШЬ']].forEach(([sh, a, b], i) => {
          carton(770, -sh, 36, 30 - i * 2, a); carton(813, -sh, 36, 22 + i * 3, b);
          ofR(758, -sh, 104, 6, ofGrad(0, -sh, 0, -sh + 6, '#e2e8f0', '#475569')); ofR(793, -sh + 1, 34, 5, '#fde047'); ofText('Яч. ' + (i + 1), 810, -sh + 5.3, 5, '#111827');
        });
      }

      // неподвижная часть комнаты; y = 0 — пол
      function ofPaintStatic(scene) {
        const boss = scene === 'room_chief', W = ROOM_WIDTHS[scene] || ROOM_WIDTH, TOP = 260, BOTTOM = 180, S = 2;
        const cv = document.createElement('canvas'); cv.width = W * S; cv.height = (TOP + BOTTOM) * S;
        const main = ctx; ctx = cv.getContext('2d'); ctx.scale(S, S); ctx.translate(0, TOP);
        let seed = boss ? 23 : 11;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

        // потолок с бетонными плитами
        ofR(0, -TOP, W, TOP - 228, ofGrad(0, -TOP, 0, -228, '#111827', '#334155'));
        for (let x = 0; x < W; x += 120) ofLine('rgba(0,0,0,0.35)', 1, [[x, -TOP], [x + (x - W / 2) * -0.08, -228]]);
        ofR(0, -231, W, 4, '#64748b');
        // штукатурка
        ofR(0, -227, W, 179, ofGrad(0, -227, 0, -48, boss ? '#cdbfa6' : '#d8d6c8', boss ? '#eee4d0' : '#eeece0'));
        for (let i = 0; i < 2200; i++) ofR(rnd() * W, -225 + rnd() * 175, 1 + rnd(), 1, rnd() > 0.5 ? 'rgba(110,95,70,0.15)' : 'rgba(255,255,255,0.4)');
        for (let i = 0; i < 18; i++) { ctx.fillStyle = 'rgba(120,105,80,0.07)'; ctx.beginPath(); ctx.ellipse(rnd() * W, -210 + rnd() * 150, 10 + rnd() * 30, 4 + rnd() * 10, rnd() * 3, 0, Math.PI * 2); ctx.fill(); }
        // цоколь с потёртостями
        ofR(0, -48, W, 48, ofGrad(0, -48, 0, 0, boss ? '#8a5f3c' : '#7f9a94', boss ? '#5e3d25' : '#5c7671'));
        if (boss) for (let x = 0; x < W; x += 46) { ofR(x, -44, 1, 36, 'rgba(0,0,0,0.3)'); ofR(x + 1, -44, 1, 36, 'rgba(255,255,255,0.12)'); }
        for (let i = 0; i < 260; i++) ofR(rnd() * W, -40 + rnd() * 36, 2 + rnd() * 8, 1, rnd() > 0.45 ? 'rgba(30,20,10,0.28)' : 'rgba(255,245,225,0.22)');
        ofR(0, -52, W, 5, '#f1ede2'); ofR(0, -47, W, 2, 'rgba(30,41,59,0.35)'); ofR(0, -7, W, 7, '#3b2d20'); ofR(0, -7, W, 1.5, '#8a6d4d');
        // пол в перспективе: паркет у начальника, плитка у экономиста
        ofR(0, 0, W, BOTTOM, boss ? '#8a5a30' : '#8d8a80');
        const px = (x, y) => W / 2 + (x - W / 2) * (1 + y / 240), step = boss ? 34 : 56;
        for (let y = 0, row = 0; y < BOTTOM; row++) {
          const h = (boss ? 9 : 13) + row * (boss ? 1.8 : 4);
          for (let x = -step * 2, i = 0; x < W + step * 2; x += step, i++) {
            const odd = (i + row) % 2, k = rnd();
            ctx.fillStyle = k < 0.5 ? 'rgba(255,240,210,' + (odd ? 0.12 : 0.02) + ')' : 'rgba(30,15,5,' + (odd ? 0.14 : 0.04) + ')';
            ctx.beginPath(); ctx.moveTo(px(x, y), y); ctx.lineTo(px(x + step, y), y); ctx.lineTo(px(x + step, y + h), y + h); ctx.lineTo(px(x, y + h), y + h); ctx.fill();
            ofLine('rgba(35,22,10,0.4)', 0.8, [[px(x, y), y], [px(x, y + h), y + h]]);
          }
          ofR(0, y, W, 1, 'rgba(35,22,10,0.45)');
          y += h;
        }
        for (let i = 0; i < 170; i++) ofR(rnd() * W, 3 + rnd() * 120, 3 + rnd() * 16, 1, rnd() > 0.5 ? 'rgba(255,235,200,0.18)' : 'rgba(30,15,5,0.22)');
        ofR(0, 0, W, 14, ofGrad(0, 0, 0, 14, 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0)'));
        if (boss) { ofR(560, 6, 190, 36, 'rgba(127,29,29,0.75)', 3); ctx.strokeStyle = '#d4a84f'; ctx.lineWidth = 1.5; ctx.strokeRect(566, 10, 178, 28); }

        // кабель-канал, розетки, провода
        ofR(230, -34, W - 280, 4, '#f4f1ea');
        (boss ? [450, 700, 866] : [300, 560, 730]).forEach(x => { ofR(x - 8, -38, 16, 12, '#f8fafc', 2); [-3, 3].forEach(d => ofR(x + d - 1, -34, 2, 3, '#334155')); });
        const cord = (x1, y1, x2) => { ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.bezierCurveTo(x1, -6, x2, -6, x2, -30); ctx.stroke(); };
        if (boss) { cord(636, -44, 700); cord(842, -54, 866); } else { cord(372, -44, 300); cord(628, -44, 560); cord(668, -44, 730); }

        // дверь
        const dx = ROOM_EXIT_X;
        ofR(dx - 46, -130, 92, 130, '#c9b08a'); ofR(dx - 46, -130, 92, 3, '#e3cfae'); ofR(dx - 38, -122, 76, 122, ofGrad(dx - 38, 0, dx + 38, 0, '#7c4a1a', '#54300f'));
        [[-114, 40], [-66, 56]].forEach(([y, h]) => { ofR(dx - 29, y, 58, h, '#5a3210'); ofR(dx - 29, y, 58, 2, '#3b2008'); ofR(dx - 29, y + h - 2, 58, 2, '#9a6230'); });
        for (let i = 0; i < 18; i++) ofR(dx - 36 + rnd() * 70, -120 + rnd() * 100, 1, 8 + rnd() * 18, 'rgba(30,12,0,0.25)');
        ofR(dx + 19, -66, 7, 20, '#9ca3af', 2); ofR(dx + 9, -62, 14, 4.5, '#e5e7eb', 2);
        ofR(dx - 46, -2, 92, 5, '#8b929d');
        ofCoatRack(boss ? 224 : 222);

        if (!boss) {
          ofReport(330, -196); ofWagonFrame(590, -196);
          ofCabinet(250, 54, 80, 2);
          ofR(258, -92, 26, 8, '#e2e8f0', 1); ofR(260, -97, 24, 5, '#fef3c7'); ofR(289, -96, 10, 12, '#94a3b8', 2);
          ofPoster(250, -176, 'ОХРАНА ТРУДА', ['Носи', 'каску!']);
          ofCabinet(478, 74, 118, 3);
          [[486, '#1d4ed8'], [506, '#b91c1c'], [526, '#15803d']].forEach(([x, c]) => { ofBox(x, -141, 15, 18, c, '#e2e8f0', '#1f2937', 3); ofR(x + 3, -136, 9, 7, '#f8fafc'); });
          ofExtinguisher(734, -104);
          ofPoster(150, -206, 'ПОРЯДОК', ['На своё', 'место!']);
          ofRack();
          [360, 650].forEach(x => { ofShadow(x, 54, 0.32); ofShadow(x + 40, 26, 0.3); });
        } else {
          ofReport(230, -196); ofWagonFrame(390, -196); ofBlueFrame(560, -196); ofReport(730, -196);
          ofCabinet(262, 60, 104, 3);
          ofBox(268, -122, 26, 13, '#374151', '#6b7280', '#111827', 4); ofR(271, -119, 9, 6, '#86efac'); ofLine('#111827', 2, [[290, -124], [293, -140]]); // рация
          ofBox(300, -117, 16, 8, '#fef3c7', '#fde68a', '#d97706', 3);
          ofCabinet(430, 76, 62, 1);
          ofBox(440, -76, 30, 9, '#b91c1c', '#ef4444', '#7f1d1d', 4); ofBox(442, -86, 27, 8, '#1d4ed8', '#3b82f6', '#1e3a8a', 4);
          ofR(486, -84, 12, 18, '#166534', [2, 2, 5, 5]); [[482, -88], [492, -96], [500, -86]].forEach(([x, y]) => ofCircle(x, y, 6, '#22c55e'));
          ofExtinguisher(538, -100);
          ofPoster(884, -196, 'ТБ НА ПУТЯХ', ['Берегись', 'вагона']);
          ofShadow(630, 54, 0.32); ofShadow(678, 32, 0.35); ofShadow(SAFE_X, 30, 0.4); ofShadow(KETTLE_X, 34, 0.32); ofShadow(905, 28, 0.35);
        }
        // затенение углов
        ofR(0, -227, 60, 227, ofGrad(0, 0, 60, 0, 'rgba(30,20,10,0.28)', 'rgba(30,20,10,0)'));
        ofR(W - 60, -227, 60, 227, ofGrad(W - 60, 0, W, 0, 'rgba(30,20,10,0)', 'rgba(30,20,10,0.28)'));
        ctx = main;
        return { cv, W, TOP, H: TOP + BOTTOM };
      }

      // --- мебель, которая рисуется вместе с людьми ---
      // экран монитора (геометрия как раньше: 38×24)
      function ofScreen(x, y) {
        const t = Date.now() / 1000;
        ofR(x - 19, y - 79, 38, 24, ofGrad(x - 19, y - 79, x + 19, y - 55, '#7dd3fc', '#1d4ed8'));
        ofR(x - 19, y - 79, 38, 4, '#e2e8f0'); ofCircle(x + 16, y - 77, 1, '#ef4444'); ofCircle(x + 13, y - 77, 1, '#22c55e');
        ofR(x - 17, y - 73, 20, 16, '#f8fafc'); for (let i = 0; i < 4; i++) ofR(x - 15, y - 70 + i * 3.5, 9 + (i * 7) % 8, 1, '#64748b');
        [6, 10, 8, 13].forEach((h, i) => ofR(x + 5 + i * 3.2, y - 57 - h, 2.2, h, '#fde047'));
        if (t % 1 < 0.5) ofR(x - 5, y - 59.5, 1, 3, '#0f172a');
      }
      function ofPaintDesk(x, y) {
        const econ = gameState.scene === 'room_econ', first = econ && x === 360;
        // тумба, ножка и столешница с фаской
        ofR(x - 41, y - 40, 7, 40, ofGrad(x - 41, 0, x - 34, 0, '#8a4b1d', '#4a2408'));
        ofBox(x + 16, y - 39, 24, 37, '#7c3f14', '#9a5520', '#4a2408', 3);
        for (let i = 0; i < 3; i++) { ofR(x + 18, y - 36 + i * 12, 20, 10, 'rgba(255,220,180,0.1)'); ofR(x + 24, y - 33 + i * 12, 8, 2, '#d4a84f'); }
        ofR(x - 34, y - 39, 50, 14, '#5c2e0d');
        ofBox(x - 45, y - 48, 90, 9, ofGrad(0, y - 48, 0, y - 39, '#a35a22', '#6b320c'), '#c27a3a', '#4a2408', 4);
        ofR(x - 43, y - 47, 86, 1.2, 'rgba(255,225,180,0.55)');
        // монитор
        ofR(x - 10, y - 53, 20, 4, '#1f2937', 2); ofR(x - 3, y - 58, 6, 7, '#475569');
        ofR(x - 22, y - 82, 44, 29, '#0f172a', 3); ofScreen(x, y);
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.moveTo(x + 6, y - 79); ctx.lineTo(x + 14, y - 79); ctx.lineTo(x - 1, y - 55); ctx.lineTo(x - 9, y - 55); ctx.fill();
        ofR(x - 14, y - 52, 26, 3.5, '#cbd5e1', 1); for (let k = -12; k < 10; k += 3.5) ofR(x + k, y - 51, 2.2, 1.2, '#475569');
        const papers = (dx, n) => { for (let i = 0; i < n; i++) ofR(x + dx + i % 2, y - 50 - i * 2.2, 14, 2, i % 3 === 2 ? '#fde68a' : i % 2 ? '#dbe2ea' : '#ffffff'); };
        if (!econ) { // стол начальника: слева остаётся место под кружку
          papers(24, 5); ofR(x + 26, y - 63, 13, 2, '#b91c1c');
          ofBox(x - 29, y - 55, 4, 6, '#d4a84f', '#fde68a', '#92620f', 2); ofR(x - 29, y - 62, 1.5, 8, '#111827');
          ofBox(x - 8, y - 45, 30, 6, '#d4a84f', '#f3d58a', '#92620f', 2); ofText('НАЧ. ЦЕХА', x + 7, y - 40.5, 4.2, '#1c1210', 28);
          ofBox(x + 34, y - 56, 10, 7, '#1f2937', '#4b5563', '#111827', 2); ofCircle(x + 37, y - 53, 1.2, '#4ade80'); // селектор
          ctx.strokeStyle = '#111827'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 36, y - 56); ctx.bezierCurveTo(x + 30, y - 68, x + 24, y - 48, x + 20, y - 51); ctx.stroke();
          return;
        }
        papers(first ? 24 : -42, 5); papers(first ? -34 : 26, 2);
        // калькулятор
        const kx = x + (first ? 14 : -28);
        ofBox(kx, y - 56, 9, 7, '#374151', '#6b7280', '#111827', 2); ofR(kx + 1, y - 55, 7, 2, '#86efac');
        // кружка
        const mx = x + (first ? 28 : -18);
        ofR(mx, y - 58, 8, 9, first ? '#a855f7' : '#f8fafc', [1, 1, 3, 3]); ofLine(first ? '#a855f7' : '#f8fafc', 1.5, [[mx + 8, y - 56], [mx + 11, y - 54], [mx + 8, y - 51]]);
        // настольная лампа
        const lx = x + (first ? -39 : 41), d = first ? 1 : -1;
        ofR(lx - 5, y - 51, 10, 3, '#14532d', 1); ofLine('#334155', 2, [[lx, y - 50], [lx - d * 4, y - 66], [lx + d * 3, y - 77]]);
        ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.moveTo(lx, y - 82); ctx.lineTo(lx + d * 12, y - 76); ctx.lineTo(lx + d * 1, y - 71); ctx.fill();
        if (!lightsOff()) ofCircle(lx + d * 5, y - 74, 2.2, '#fef08a');
      }
      function ofChair(x, g, facing) {
        ofShadowAt(x, g, 20);
        ofR(x - facing * 17 - 5, g - 66, 10, 36, '#1f2937', 5); ofR(x - facing * 17 - 3, g - 63, 6, 30, '#475569', 3);
        ofR(x - facing * 17 - 1, g - 32, 2, 10, '#94a3b8');
        ofR(x - 18, g - 27, 36, 8, '#1f2937', 4); ofR(x - 16, g - 26, 32, 2.5, '#475569', 1);
        ofR(x - 3, g - 20, 6, 14, '#cbd5e1'); ofR(x - 17, g - 8, 34, 4, '#64748b', 2);
        for (const d of [-14, 0, 14]) ofCircle(x + d, g - 2.5, 3, '#0f172a');
      }
      function ofShadowAt(x, g, rx) { ctx.fillStyle = 'rgba(20,12,6,0.28)'; ctx.beginPath(); ctx.ellipse(x, g + 1, rx, 4, 0, 0, Math.PI * 2); ctx.fill(); }

      // --- то, что меняется каждый кадр ---
      function ofClock(x, y) {
        const now = new Date(), min = now.getMinutes() + now.getSeconds() / 60;
        ofCircle(x + 3, y + 3, 18, 'rgba(0,0,0,0.18)'); ofCircle(x, y, 18, '#1f2937'); ofCircle(x, y, 15.5, '#f8fafc');
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ofLine('#475569', 1, [[x + Math.sin(a) * 11.5, y - Math.cos(a) * 11.5], [x + Math.sin(a) * 14, y - Math.cos(a) * 14]]); }
        const hand = (turn, len, w, c) => { const a = turn * Math.PI * 2; ofLine(c, w, [[x, y], [x + Math.sin(a) * len, y - Math.cos(a) * len]]); };
        hand((now.getHours() % 12 + min / 60) / 12, 7, 2.2, '#111827'); hand(min / 60, 11, 1.5, '#111827'); hand(now.getSeconds() / 60, 12, 0.7, '#dc2626');
      }
      function ofCalendar(x, y) {
        const now = new Date();
        ofR(x + 2, y + 3, 34, 40, 'rgba(0,0,0,0.18)'); ofR(x, y, 34, 40, '#f8fafc'); ofR(x, y, 34, 11, '#b91c1c');
        ofText(['ЯНВАРЬ', 'ФЕВРАЛЬ', 'МАРТ', 'АПРЕЛЬ', 'МАЙ', 'ИЮНЬ', 'ИЮЛЬ', 'АВГУСТ', 'СЕНТЯБРЬ', 'ОКТЯБРЬ', 'НОЯБРЬ', 'ДЕКАБРЬ'][now.getMonth()], x + 17, y + 8, 6, '#ffffff', 32);
        ofText(String(now.getDate()), x + 17, y + 31, 18, '#111827'); ofR(x + 15, y - 4, 4, 5, '#334155');
      }
      function ofSwitch(g) {
        const x = OF_SWITCH_X, on = ofLight[gameState.scene];
        ofR(x - 8, g - 107, 20, 30, 'rgba(0,0,0,0.18)', 3);
        ofR(x - 10, g - 111, 20, 31, '#f8fafc', 3); ctx.strokeStyle = ofHover ? '#fbbf24' : '#64748b'; ctx.lineWidth = ofHover ? 2.5 : 1; ctx.stroke();
        ofR(x - 6, g - 107, 12, 19, '#e2e8f0'); ofR(x - 6, on ? g - 107 : g - 97, 12, 9, '#94a3b8'); ofR(x - 6, on ? g - 98 : g - 107, 12, 2, '#ffffff');
        ofCircle(x, g - 83.5, 2, on ? '#22c55e' : '#f97316');
        ofText(on ? 'ON' : 'OFF', x, g - 115, 7, on ? '#15803d' : '#c2410c');
      }
      function ofLamps(g, lv) {
        for (const x of OF_LAMPS[gameState.scene]) {
          if (lv > 0) {
            ctx.fillStyle = ofGrad(0, g - 210, 0, g, 'rgba(255,248,214,' + 0.3 * lv + ')', 'rgba(255,248,214,0.01)');
            ctx.beginPath(); ctx.moveTo(x - 36, g - 210); ctx.lineTo(x + 36, g - 210); ctx.lineTo(x + 88, g); ctx.lineTo(x - 88, g); ctx.fill();
            ctx.fillStyle = 'rgba(255,240,200,' + 0.13 * lv + ')'; ctx.beginPath(); ctx.ellipse(x, g + 14, 90, 14, 0, 0, Math.PI * 2); ctx.fill();
          }
          ofR(x - 26, g - 231, 1.5, 13, '#475569'); ofR(x + 25, g - 231, 1.5, 13, '#475569');
          ofR(x - 42, g - 219, 84, 7, '#64748b', 2); ofR(x - 42, g - 219, 84, 1.5, '#cbd5e1');
          ofR(x - 38, g - 213, 76, 4.5, lv > 0.5 ? '#fffde7' : '#9ca3af', 2);
        }
      }
      function drawOfficeRoom(groundY, nearbyId) {
        const scene = gameState.scene, W = ROOM_WIDTHS[scene] || ROOM_WIDTH;
        if (!ofArt[scene]) ofArt[scene] = ofPaintStatic(scene);
        const art = ofArt[scene];
        ofR(0, 0, W, groundY - 250, '#111827'); ofR(0, groundY + 170, W, 180, scene === 'room_chief' ? '#8a5a30' : '#8d8a80');
        ctx.drawImage(art.cv, 0, groundY - art.TOP, art.W, art.H);
        if (nearbyId === 'exit_room') { ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4; ctx.strokeRect(ROOM_EXIT_X - 38, groundY - 122, 76, 122); }
        if (scene === 'room_chief' && chief.doorT > 0) { // начальник открыл дверь
          ofR(ROOM_EXIT_X - 35, groundY - 119, 70, 119, '#111827');
          ctx.fillStyle = '#7c4a1e'; ctx.beginPath(); ctx.moveTo(ROOM_EXIT_X - 35, groundY - 119); ctx.lineTo(ROOM_EXIT_X - 57, groundY - 111);
          ctx.lineTo(ROOM_EXIT_X - 57, groundY + 8); ctx.lineTo(ROOM_EXIT_X - 35, groundY); ctx.fill();
        }
        mrExitSign(groundY);
        if (scene === 'room_econ') ofClock(515, groundY - 180);
        else { ofClock(165, groundY - 176); ofCalendar(348, groundY - 188); }
        ofLamps(groundY, ofLevel());
        ofSwitch(groundY);
        ofShadowAt(gameState.playerX, groundY, 18);
      }

      // блики металла на сейфе, чайнике и бутыли: гаснут вместе со светом
      function ofBossGlints(g) {
        const a = 0.15 + 0.4 * ofLevel(), c = 'rgba(255,255,255,' + a + ')';
        ofR(SAFE_X - 13, g - 100, 4, 84, 'rgba(255,255,255,' + a * 0.45 + ')', 2);
        ofR(KETTLE_X - 7, g - 78, 3, 18, c, 1.5);
        ofR(905 - 12, g - 56, 3, 46, c, 1.5); ofR(905 + 13, g - 50, 2, 34, c, 1);
      }

      // подписи — поверх полумрака, чтобы читались
      function ofTags(g, id) {
        if (id === 'exit_room') drawNameTag(ROOM_EXIT_X, g - 156, '◂ В цех', true, '[E] Выйти');
        if (id === 'office_switch' || ofHover) drawNameTag(OF_SWITCH_X, g - 128, 'Выключатель', true, lightsOff() ? 'Нет питания' : ofLight[gameState.scene] ? '[E] Выключить свет' : '[E] Включить свет');
        if (gameState.scene === 'room_econ') {
          if (id === 'economist') drawNameTag(394, g - 108, 'Экономист', true, '[E] Поговорить');
          if (id === 'storekeeper') drawNameTag(684, g - 108, 'Кладовщик', true, otStep === 5 && introStep === 0 ? '[E] Поговорить' : '[E] Склад');
          return;
        }
        if (id === 'boss') {
          const hint = (gameState.playerOutfit === 'work' && gameState.heldDrinks.length > 0 && (gameState.questStage !== 0 || !SAP_QUEST_ENABLED) && !(gameState.questStage === 2 && !gameState.hasBossSignature)) ? '[E] Угостить' : '[E] Поговорить';
          drawNameTag(chief.x, g - 122, 'Евгений Викторович', true, hint);
        }
        if (id === 'boss_kettle') drawNameTag(KETTLE_X - 20, g - 128, 'Чайник начальника', true, tea.held || mug.where === 'hand' ? '[E] Налить' : '[E] Включить');
        if (id === 'boss_safe') drawNameTag(SAFE_X, g - 130, 'Сейф', true, '[E] Открыть');
        if (id === 'boss_mug') drawNameTag(590, g - 96, 'Кружка начальника', true, tea.held ? '[E] Поставить' : '[E] Взять');
        if (tea.req && !activeDialogue && bKettle.state === 'idle') drawNameTag(670, g - 140, 'Ждёт чай: ' + Math.ceil(tea.req.t) + ' с', false);
        if (tea.out) drawNameTag(670, g - 130, 'Начальник вышел в цех', false);
      }

      // полумрак поверх комнаты и людей; светятся экраны, лампы и индикаторы
      function drawOfficeDark(g, left, top, w, h, nearbyId) {
        const lv = ofLevel(), scene = gameState.scene;
        if (lv < 1) {
          ofR(left, top, w, h, 'rgba(7,14,40,' + 0.66 * (1 - lv) + ')');
          ctx.save(); ctx.globalAlpha = 1 - lv;
          const halo = (x, y, rad, c) => {
            const gr = ctx.createRadialGradient(x, y, 2, x, y, rad);
            gr.addColorStop(0, 'rgba(' + c + ',0.42)'); gr.addColorStop(1, 'rgba(' + c + ',0)');
            ctx.fillStyle = gr; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
          };
          mrExitSign(g); halo(ROOM_EXIT_X, g - 143, 46, '74,222,128');
          ofCircle(OF_SWITCH_X, g - 83.5, 2.2, ofLight[scene] ? '#22c55e' : '#fb923c'); halo(OF_SWITCH_X, g - 83.5, 14, ofLight[scene] ? '34,197,94' : '251,146,60');
          if (!lightsOff()) {
            for (const x of scene === 'room_econ' ? [360, 650] : [630]) {
              if (broken.has(scene + ':' + x)) continue;
              if (Math.abs(gameState.playerX - x) > 34) ofScreen(x, g);
              halo(x, g - 67, 52, '56,189,248');
              if (scene === 'room_econ') halo(x === 360 ? x - 34 : x + 36, g - 66, 40, '254,240,138');
            }
            if (scene === 'room_chief') { halo(664 + 3, g - 53, 8, '74,222,128'); if (bKettle.state === 'heating') halo(KETTLE_X, g - 62, 18, '34,197,94'); }
          }
          ctx.restore();
        }
        ofTags(g, nearbyId);
      }
