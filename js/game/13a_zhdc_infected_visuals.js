      // ===== ЖДЦ ПОСЛЕ ЗАРАЖЕНИЯ =====
      // Только внешний вид. Механики, двери и координаты берутся из мирной версии.
      // Сюжет включает так: infectFactory(); (заражение сохраняется)

      // --- ТЕСТ: перед релизом поставить false ---
      const ZHDC_TEST_ENABLED = true;
      // Тест работает, только если в адресе есть ?zhdctest
      const zhdcTestOn = ZHDC_TEST_ENABLED && /[?&]zhdctest\b/.test(location.search);
      let zhdcTestView = null; // null — как по сюжету; true/false — принудительно для проверки

      const ZHDC_SAVE_KEY = 'smena.jdcInfected';
      function infectFactory() {
        gameState.jdcInfected = true;
        try { localStorage.setItem(ZHDC_SAVE_KEY, '1'); } catch (e) {}
      }

      // тестовые команды в адресе: ?zhdcinfect — заразить, ?zhdcreset — вернуть мирный завод
      if (ZHDC_TEST_ENABLED) {
        if (/[?&]zhdcinfect\b/.test(location.search)) infectFactory();
        if (/[?&]zhdcreset\b/.test(location.search)) {
          gameState.jdcInfected = false;
          try { localStorage.removeItem(ZHDC_SAVE_KEY); } catch (e) {}
        }
      }

      function isZhdcInfected() {
        return zhdcTestView === null ? gameState.jdcInfected === true : zhdcTestView;
      }

      // --- мелкие помощники (zhdcRnd, zhdcSpan, zhdcBox, zhdcOval, zhdcDot — в 13b) ---
      const ZHDC_LAMPS = ['on', 'off', 'flicker', 'off', 'on', 'off', 'flicker', 'off']; // лампы слева направо
      // красные аварийные отсветы (без самих лампочек): x и высота над полом
      const ZHDC_ALARMS = [[52, 196], [440, 200], [660, 200], [1240, 160], [1690, 160], [2060, 150], [2320, 150]];

      let zhdcGlows = {};
      function zhdcGlow(x, y, rx, ry, rgb, alpha) { // мягкое пятно: картинка создаётся один раз
        let c = zhdcGlows[rgb];
        if (!c) {
          c = zhdcGlows[rgb] = document.createElement('canvas'); c.width = c.height = 128;
          const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
          gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.45, 'rgba(' + rgb + ',0.45)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
          g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
        }
        const old = ctx.globalAlpha; ctx.globalAlpha = old * alpha;
        ctx.drawImage(c, x - rx, y - ry, rx * 2, ry * 2); ctx.globalAlpha = old;
      }
      function zhdcPoly(color, pts) {
        ctx.fillStyle = color; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill();
      }
      function zhdcLine(color, width, pts) {
        ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
      }
      function zhdcTurned(x, y, angle, draw) { ctx.save(); ctx.translate(x, y); ctx.rotate(angle); draw(); ctx.restore(); }

      // мерцание: короткая «осечка» раз в несколько секунд, без частых вспышек
      function zhdcLampPower(i) {
        const kind = ZHDC_LAMPS[i % ZHDC_LAMPS.length];
        if (kind !== 'flicker') return kind === 'on' ? 1 : 0;
        const p = (Date.now() / 1000 + i * 1.7) % 4.5;
        return p < 0.8 ? (Math.floor(p / 0.2) % 2 ? 0.8 : 0.15) : 1;
      }

      // --- СТЕНЫ, ОКНА, ПОЕЗД, ПОЛ (до дверей и предметов) ---
      function drawZhdcInfectedBack(groundY) {
        zhdcBox(0, 0, WORKSHOP_WIDTH, groundY + 180, 'rgba(28,44,66,0.42)');
        // за окнами ночь и зарево, на части стёкол трещины (окна на прежних местах)
        const viewTop = groundY - groundY / sceneZoom('workshop', innerWidth, innerHeight);
        const y = Math.max(groundY - 330, viewTop + 14), h = Math.min(100, groundY - 142 - y);
        if (h >= 30) zhdcSpan(290, 80, WORKSHOP_WIDTH - 200, (x, i) => {
          zhdcBox(x, y, 180, h, 'rgba(8,16,34,0.62)');
          if (i % 3 === 1) zhdcGlow(x + 120, y + h, 80, h * 0.8, '234,88,12', 0.35);
          if (i % 3 === 2) zhdcLine('rgba(203,213,225,0.55)', 1, [[x + 118, y + 22], [x + 140, y + 40], [x + 136, y + h * 0.75], [x + 140, y + 40], [x + 171, y + 34], [x + 140, y + 40], [x + 160, y + 12]]);
        });
        // трещины и вмятины на панелях
        for (const [x, dy] of [[690, 190], [1105, 205], [1560, 150], [2262, 190]]) {
          zhdcLine('#0b1220', 2, [[x, groundY - dy], [x + 9, groundY - dy + 16], [x + 3, groundY - dy + 27], [x + 14, groundY - dy + 44]]);
          zhdcLine('#0b1220', 1, [[x + 9, groundY - dy + 16], [x + 22, groundY - dy + 20]]);
          zhdcOval(x + 30, groundY - dy + 30, 9, 13, 'rgba(8,12,22,0.35)');
        }
        // поезд: брошенный ремонт — открытая дверца тепловоза, царапины, свисающий кабель
        zhdcBox(1264, groundY - 122, 20, 44, '#05080f'); zhdcPoly('#14532d', [[1264, groundY - 122], [1248, groundY - 116], [1248, groundY - 76], [1264, groundY - 78]]);
        for (const x of [1452, 1800, 1995]) for (let k = 0; k < 3; k++) zhdcLine('rgba(226,232,240,0.45)', 1, [[x + k * 7, groundY - 114], [x + k * 7 - 12, groundY - 86]]);
        zhdcLine('#05080f', 2.5, [[1590, groundY - 122], [1600, groundY - 80], [1588, groundY - 50], [1622, groundY - 34]]);
        // сварка осталась у рельсов
        zhdcBox(1500, groundY - 44, 26, 16, '#1d4ed8'); zhdcBox(1503, groundY - 49, 20, 5, '#0f172a');
        zhdcLine('#111827', 2, [[1512, groundY - 34], [1540, groundY - 18], [1566, groundY - 30], [1590, groundY - 28]]);
        zhdcBox(1588, groundY - 31, 14, 5, '#64748b');
        drawZhdcRuinBack(groundY);
      }

      // --- СЛЕДЫ КАТАСТРОФЫ (поверх стен пристроек, под людьми) ---
      function zhdcHand(x, y, angle) {
        zhdcTurned(x, y, angle, () => {
          zhdcOval(0, 0, 5, 6, '#7f1d1d');
          [-5, -1.7, 1.7, 5].forEach((dx, i) => zhdcBox(dx - 1.2, -15 + (i % 3 ? 0 : 3), 2.4, 11, '#7f1d1d'));
          zhdcBox(-1.5, 4, 3, 16, 'rgba(127,29,29,0.55)');
        });
      }
      function zhdcBlood(x, y, r) {
        zhdcOval(x, y, r, r * 0.24, 'rgba(90,10,14,0.92)'); zhdcOval(x + r * 0.55, y + 2, r * 0.5, r * 0.14, 'rgba(90,10,14,0.92)');
        zhdcOval(x - r * 0.2, y - 1, r * 0.45, r * 0.09, 'rgba(160,25,30,0.6)');
        for (let i = 0; i < 6; i++) zhdcDot(x + (zhdcRnd(i + x) - 0.5) * r * 3.2, y + (zhdcRnd(i + x + 9) - 0.5) * 10, 1 + zhdcRnd(i) * 1.6, '#6b0f14');
      }
      function zhdcHelmet(x, y, angle, color) {
        zhdcOval(x, y + 2, 13, 3, 'rgba(0,0,0,0.4)');
        zhdcTurned(x, y - 5, angle, () => {
          ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 2, 10, Math.PI, 0); ctx.fill(); zhdcBox(-13, 1, 26, 3, color);
          zhdcBox(-2, -8, 4, 9, 'rgba(255,255,255,0.35)');
        });
      }
      function zhdcPaper(x, y, angle) {
        zhdcTurned(x, y, angle, () => { zhdcBox(-7, -3, 14, 7, '#cbd5e1'); zhdcBox(-5, -1, 10, 1, '#475569'); zhdcBox(-5, 1.5, 7, 1, '#475569'); });
      }

      function drawZhdcInfectedDecor(groundY) {
        const f = groundY; // уровень пола
        drawZhdcRuin(groundY); // износ и разрушения — под прежними деталями
        // локальные тени в углах и у оборудования
        for (const [x, rx] of [[20, 90], [705, 80], [1075, 90], [1760, 120], [2245, 110]]) zhdcGlow(x, f - 20, rx, 95, '0,0,0', 0.55);

        // кровь: несколько мест, не по всему цеху
        zhdcBlood(1420, f + 22, 30); zhdcBlood(236, f + 14, 15); zhdcBlood(2105, f + 34, 19);
        // след волочения к комнате приёма пищи
        for (let i = 0; i < 13; i++) zhdcOval(1385 - i * 29, f + 22 - i * 1.4, 18 - i * 0.6, 3.2 - i * 0.12, 'rgba(100,14,18,' + (0.8 - i * 0.045) + ')');
        zhdcHand(1027, f - 68, 0.35); zhdcHand(1048, f - 44, 0.8); zhdcHand(218, f - 82, -0.3);
        zhdcLine('rgba(127,29,29,0.85)', 4, [[1018, f - 60], [1009, f - 38], [1012, f - 14]]);

        // отпечатки ботинок: люди бежали к выходу
        for (let i = 0; i < 18; i++) {
          const x = 1780 + i * 29, y = f + 14 + (i % 2) * 9 + Math.sin(i) * 3;
          zhdcOval(x, y, 7, 2.6, 'rgba(8,10,16,0.55)'); zhdcOval(x - 9, y, 3, 2.2, 'rgba(8,10,16,0.55)');
        }
        // грязь
        for (let i = 0; i < 16; i++) zhdcOval(90 + i * 148 + zhdcRnd(i) * 60, f + 8 + zhdcRnd(i + 3) * 55, 12 + zhdcRnd(i + 5) * 22, 4, 'rgba(48,36,24,0.35)');

        // оставленные каски и документы
        zhdcHelmet(300, f + 20, -0.5, '#e2e8f0'); zhdcHelmet(1160, f + 30, 2.7, '#eab308'); zhdcHelmet(1880, f + 8, 0.3, '#ea580c');
        [[420, 16, 0.3], [447, 27, -0.6], [478, 12, 1.1], [520, 31, 0.1], [2150, 18, -0.4], [2185, 30, 0.8], [905, 36, 0.5]].forEach(([x, dy, a]) => zhdcPaper(x, f + dy, a));
        // сумка с термосом и телефон с горящим экраном
        zhdcOval(876, f + 12, 24, 4, 'rgba(0,0,0,0.4)'); zhdcBox(860, f - 8, 30, 19, '#334155'); zhdcLine('#1e293b', 3, [[865, f - 8], [870, f - 18], [881, f - 8]]);
        zhdcTurned(903, f + 8, 1.45, () => { zhdcBox(-5, -13, 10, 24, '#94a3b8'); zhdcBox(-4, -16, 8, 4, '#475569'); });
        zhdcGlow(955, f + 20, 22, 8, '147,197,253', 0.6); zhdcBox(949, f + 17, 12, 6, '#bfdbfe');
        // опрокинутый табурет
        zhdcTurned(665 + 50, f - 4, 1.9, () => { zhdcBox(-12, -16, 24, 5, '#78350f'); zhdcBox(-10, -11, 3, 20, '#475569'); zhdcBox(7, -11, 3, 20, '#475569'); });
        // рассыпанный ящик с инструментом
        zhdcTurned(1735, f + 14, -0.35, () => { zhdcBox(-17, -9, 34, 15, '#991b1b'); zhdcBox(-17, -12, 34, 3, '#450a0a'); });
        zhdcLine('#94a3b8', 3, [[1760, f + 24], [1782, f + 18]]); zhdcDot(1784, f + 17, 4, '#94a3b8');
        zhdcLine('#a16207', 3, [[1696, f + 26], [1716, f + 32]]); zhdcBox(1714, f + 27, 7, 10, '#94a3b8');
        zhdcLine('#cbd5e1', 2, [[1795, f + 30], [1810, f + 34]]);
        // перевёрнутая пустая бочка
        zhdcOval(1340, f + 6, 34, 4, 'rgba(0,0,0,0.45)');
        zhdcBox(1312, f - 26, 52, 32, '#475569'); zhdcOval(1312, f - 10, 6, 16, '#1e293b'); zhdcBox(1326, f - 26, 4, 32, '#1e293b'); zhdcBox(1346, f - 26, 4, 32, '#1e293b');
        // незаконченная работа на верстаках (если верстак цел)
        if (!broken.has('workshop:1950')) { zhdcBox(1872, f - 61, 9, 13, '#e2e8f0'); zhdcPaper(1945, f - 51, 0.15); zhdcLine('#94a3b8', 3, [[1896, f - 51], [1914, f - 53]]); }
        if (!broken.has('workshop:2100')) { zhdcTurned(2040, f - 52, 1.57, () => zhdcBox(-4, -7, 8, 14, '#e2e8f0')); zhdcOval(2056, f - 48, 14, 2, '#3f2a14'); zhdcPaper(2100, f - 51, -0.2); }
      }

      // --- ИЗНОС: СТЕНЫ И ПОЕЗД (тёмные тона, свет не меняется) ---
      function drawZhdcRuinBack(groundY) {
        const g = groundY;
        // грязные потёки и ржавчина на балке и трубе
        zhdcSpan(67, 10, WORKSHOP_WIDTH, (x, i) => {
          zhdcBox(x + zhdcRnd(i + 61) * 40, g - 136, 2 + zhdcRnd(i) * 2, 14 + zhdcRnd(i + 62) * 46, 'rgba(5,8,14,0.34)');
          if (i % 3 === 0) zhdcBox(x, g - 62, 14 + zhdcRnd(i + 63) * 16, 6, 'rgba(124,45,18,0.55)');
          if (i % 4 === 1) zhdcBox(x + 11, g - 56, 2, 8 + zhdcRnd(i + 64) * 14, 'rgba(124,45,18,0.45)');
        });
        // тепловоз и вагоны: те же сдвиг и масштаб, что в drawWorkshop
        ctx.save(); ctx.translate(1120, g - 46); ctx.scale(0.95, 0.95);
        zhdcOval(40, -86, 46, 9, 'rgba(3,5,10,0.45)'); // копоть
        zhdcBox(2, -48, 231, 16, 'rgba(10,8,6,0.34)');
        [270, 495, 720, 945].forEach((x, i) => {
          for (let k = 0; k < 9; k++) {
            const rx = x + 6 + zhdcRnd(i * 13 + k) * 190, ry = -80 + zhdcRnd(i * 7 + k + 2) * 30;
            zhdcOval(rx, ry, 3 + zhdcRnd(k + i) * 6, 2 + zhdcRnd(k + i + 1) * 3, 'rgba(154,66,18,0.45)');
            zhdcBox(rx - 1, ry, 2, 8 + zhdcRnd(k + i + 2) * 18, 'rgba(67,20,7,0.55)');
          }
          zhdcBox(x, -44, 208, 13, 'rgba(10,8,6,0.38)');
          // вмятина и царапины
          const d = x + 40 + zhdcRnd(i + 70) * 110;
          zhdcOval(d, -56, 15, 10, 'rgba(0,0,0,0.3)');
          zhdcLine('rgba(214,165,138,0.45)', 1, [[d - 14, -66], [d + 4, -57], [d + 17, -52]]);
          zhdcLine('rgba(214,165,138,0.3)', 1, [[d - 17, -61], [d + 2, -52]]);
        });
        ctx.restore();
        // след ладони и смазанная полоса на вагоне
        zhdcHand(1668, g - 82, 0.5); zhdcLine('rgba(127,29,29,0.7)', 3, [[1668, g - 74], [1686, g - 66], [1708, g - 63]]);
      }

      // --- МЕЛКИЕ ДЕТАЛИ РАЗРУШЕНИЙ ---
      function zhdcCrack(x, y, k) {
        zhdcLine('#1f2937', 1.5, [[x, y], [x + 7 * k, y + 11], [x + 3 * k, y + 19], [x + 12 * k, y + 33], [x + 9 * k, y + 44]]);
        zhdcLine('#1f2937', 0.8, [[x + 7 * k, y + 11], [x + 19 * k, y + 14]]);
        zhdcLine('#1f2937', 0.8, [[x + 3 * k, y + 19], [x - 8 * k, y + 27]]);
      }
      function zhdcBrokenBricks(x, y) { // выбитые кирпичи и крошка под ними
        zhdcPoly('#4a2c22', [[x, y], [x + 28, y - 2], [x + 30, y + 13], [x + 17, y + 15], [x + 15, y + 27], [x - 3, y + 26], [x - 5, y + 14], [x + 2, y + 12]]);
        for (const [dx, dy] of [[2, 3], [17, 3], [-1, 17]]) zhdcBox(x + dx, y + dy, 11, 7, '#6b3a2a');
        zhdcLine('#94a3b8', 1, [[x - 3, y + 26], [x + 15, y + 27], [x + 17, y + 15], [x + 30, y + 13]]);
      }
      function zhdcRubble(x, y, n) {
        for (let k = 0; k < n; k++) {
          const px = x + (zhdcRnd(x + k) - 0.5) * 44, py = y + zhdcRnd(x + k + 5) * 9, r = 2 + zhdcRnd(x + k + 9) * 4;
          zhdcPoly(k % 3 ? '#64748b' : '#6b3a2a', [[px - r, py], [px - r * 0.3, py - r], [px + r, py - r * 0.4], [px + r * 0.6, py + 1]]);
        }
      }

      // стена пристройки: грязь, трещины, копоть; двери и таблички не перекрываются
      function zhdcRuinWall(x, w, g) {
        const top = g - 180;
        ctx.save(); ctx.beginPath(); ctx.rect(x, top, w, 180);
        for (const d of [...ANNEX_DOORS.map(a => a.x), FOOD_DOOR_X]) {
          ctx.rect(d - 39, g - 121, 78, 121); ctx.rect(d - 81, g - 149, 162, 24);
        }
        ctx.clip('evenodd');
        const grime = ctx.createLinearGradient(0, top, 0, g);
        grime.addColorStop(0, 'rgba(15,23,42,0.18)'); grime.addColorStop(0.25, 'rgba(15,23,42,0)');
        grime.addColorStop(0.65, 'rgba(48,36,24,0)'); grime.addColorStop(1, 'rgba(48,36,24,0.34)');
        zhdcBox(x, top, w, 180, grime);
        for (let i = 0; i < w / 17; i++) {
          const n = x + i;
          zhdcBox(x + zhdcRnd(n) * w, top, 1.5 + zhdcRnd(n + 1) * 4, 20 + zhdcRnd(n + 2) * 75, 'rgba(30,41,59,0.12)');
          zhdcOval(x + zhdcRnd(n + 3) * w, top + zhdcRnd(n + 4) * 180, 5 + zhdcRnd(n + 5) * 16, 3 + zhdcRnd(n + 6) * 9, 'rgba(51,44,36,0.11)');
        }
        ctx.restore();
      }

      function drawZhdcRuin(groundY) {
        const g = groundY;
        zhdcRuinWall(40, 600, g); zhdcRuinWall(FOOD_DOOR_X - 110, 220, g);
        for (const [x, y, k] of [[84, 176, 1], [262, 96, -1], [428, 178, 1], [622, 104, -1], [872, 112, 1], [1064, 178, -1]]) zhdcCrack(x, g - y, k);
        for (const [x, y] of [[196, 82], [420, 58], [868, 44]]) { zhdcBrokenBricks(x, g - y); zhdcRubble(x + 12, g - 2, 9); }
        // двери: царапины, вмятины, грязь; жёлтая рамка «рядом» остаётся видна
        for (const d of [...ANNEX_DOORS.map(a => a.x), FOOD_DOOR_X]) {
          zhdcBox(d - 33, g - 30, 66, 28, 'rgba(10,8,6,0.3)');
          zhdcOval(d - 8, g - 32, 13, 9, 'rgba(0,0,0,0.28)');
        }
        for (const [x, y] of [[126, 96], [534, 92], [958, 78]])
          for (let k = 0; k < 3; k++) zhdcLine('rgba(214,180,140,0.6)', 1.2, [[x + k * 7, g - y], [x + k * 7 + 9, g - y + 30]]);
        zhdcLine('rgba(127,29,29,0.8)', 4, [[560, g - 62], [552, g - 40], [556, g - 8]]);
        // надколотые таблички: только по краям, надписи читаются
        for (const [x, half] of [[140, 74], [340, 74], [540, 74], [FOOD_DOOR_X, 80]]) {
          zhdcPoly('#64748b', [[x + half, g - 148], [x + half - 11, g - 148], [x + half, g - 139]]);
          zhdcLine('rgba(203,213,225,0.5)', 0.8, [[x - half, g - 130], [x - half + 6, g - 137], [x - half + 4, g - 148]]);
        }
        // стенд строповки: треснувшее стекло и грязный угол
        zhdcLine('rgba(30,41,59,0.6)', 1, [[677, g - 146], [700, g - 128], [694, g - 104], [700, g - 128], [724, g - 122], [745, g - 150]]);
        zhdcOval(842, g - 56, 12, 9, 'rgba(48,36,24,0.35)');
        // пол: масло, грязь, дорожки следов эвакуации
        for (const [x, y, rx] of [[330, 40, 34], [860, 56, 26], [1240, 30, 44], [1610, 58, 38], [1990, 16, 30], [2250, 46, 26]]) {
          zhdcOval(x, g + y, rx, rx * 0.18, 'rgba(3,6,12,0.55)'); zhdcOval(x + rx * 0.7, g + y + 4, rx * 0.35, rx * 0.07, 'rgba(3,6,12,0.45)');
          zhdcOval(x - rx * 0.3, g + y - 1, rx * 0.3, 1.2, 'rgba(100,116,139,0.35)');
        }
        zhdcSpan(34, 180, 2300, (x, i) => {
          if (zhdcRnd(i + 90) > 0.45) zhdcOval(x, g + 48 + (i % 2) * 7, 6, 2.2, 'rgba(8,10,16,0.45)');
        });
        for (const x of [640, 1130, 1500, 2030]) zhdcRubble(x, g + 24, 6);
        // осколки стекла
        zhdcSpan(580, 370, WORKSHOP_WIDTH - 200, x => {
          for (let k = 0; k < 7; k++) {
            const px = x + zhdcRnd(x + k) * 60, py = g + 6 + zhdcRnd(x + k + 1) * 14;
            zhdcPoly('rgba(148,163,184,0.55)', [[px, py], [px + 5, py - 2], [px + 3, py + 2]]);
          }
        });
        // брошенное в спешке: перчатки, ботинок, сумка, респиратор
        for (const [x, y, a] of [[465, 40, 0.4], [1215, 14, -0.7], [1840, 44, 1.9]]) zhdcTurned(x, g + y, a, () => {
          zhdcOval(0, 0, 6, 4.5, '#a16207'); for (const k of [-4, -1, 2]) zhdcBox(k, -9, 2.2, 7, '#a16207'); zhdcBox(-5, 3, 10, 4, '#57534e');
        });
        zhdcTurned(600, g + 16, -0.2, () => { zhdcBox(-6, -12, 9, 13, '#1c1917'); zhdcBox(-6, -2, 17, 6, '#1c1917'); zhdcBox(-6, 3, 17, 2, '#57534e'); });
        zhdcTurned(1030, g + 30, 0.15, () => {
          zhdcOval(0, 7, 20, 3, 'rgba(0,0,0,0.4)'); zhdcBox(-15, -8, 30, 15, '#3f4a3a'); zhdcBox(-15, -8, 30, 5, '#2f382c');
          zhdcLine('#1c1917', 2, [[-9, -8], [-4, -15], [8, -13], [11, -8]]); zhdcBox(-3, -5, 6, 4, '#64748b');
        });
        zhdcOval(1590, g + 20, 9, 7, '#475569'); zhdcDot(1590, g + 21, 3.5, '#1e293b'); zhdcLine('#1e293b', 1.5, [[1581, g + 18], [1566, g + 25], [1556, g + 22]]);
        // верстаки: содранный край, свисающая тряпка, рассыпанный крепёж (сломанные не трогаем)
        for (const x of [1920, 2070]) if (!broken.has('workshop:' + (x + 30))) {
          for (let k = 0; k < 6; k++) zhdcBox(x - 58 + k * 21, g - 47 + (k % 3) * 2, 12, 1.5, 'rgba(20,10,4,0.75)');
          zhdcPoly('#57534e', [[x - 34, g - 48], [x - 16, g - 48], [x - 19, g - 24], [x - 25, g - 29], [x - 32, g - 22]]);
          for (let k = 0; k < 9; k++) zhdcDot(x - 50 + zhdcRnd(x + k) * 100, g + 5 + zhdcRnd(x + k + 2) * 12, 1.6, '#64748b');
        }
        // бочки: ржавчина, потёки и лужа у одной из них
        zhdcOval(2196, g + 8, 44, 6, 'rgba(3,6,12,0.6)');
        for (const x of [666, 2165, 2203, 2241]) if (!broken.has('workshop:' + x)) {
          zhdcBox(x - 17, g - 52, 34, 52, 'rgba(10,12,18,0.3)');
          for (let k = 0; k < 9; k++) zhdcDot(x - 12 + zhdcRnd(x + k + 20) * 24, g - 6 - zhdcRnd(x + k + 30) * 40, 1 + zhdcRnd(k + x) * 2.2, 'rgba(124,45,18,0.8)');
          zhdcBox(x - 4, g - 46, 3, 30, 'rgba(3,6,12,0.6)');
          zhdcLine('rgba(203,213,225,0.35)', 1, [[x - 13, g - 30], [x + 2, g - 24], [x + 13, g - 25]]);
        }
        // низкий тёмный дым у пола, медленно плывёт
        const t = Date.now() / 1000;
        zhdcSpan(260, 120, WORKSHOP_WIDTH, (x, i) => zhdcGlow(x + Math.sin(t * 0.2 + i) * 40, g + 2, 150, 26, '71,85,105', 0.2));
      }

      // --- ЛАМПЫ вместо обычных: те же места, часть выключена ---
      function drawZhdcInfectedLamps(groundY) {
        const lampY = groundY - 250;
        zhdcSpan(290, 225, WORKSHOP_WIDTH - 100, (x, i) => {
          zhdcLine('#05080f', 2, [[x, 0], [x, lampY]]);
          zhdcPoly('#334155', [[x - 9, lampY], [x + 9, lampY], [x + 22, lampY + 14], [x - 22, lampY + 14]]);
          zhdcBox(x - 16, lampY + 14, 32, 4, zhdcLampPower(i) > 0.5 ? '#cfe3ff' : '#1e293b');
        });
      }

      // --- ТЕМНОТА, СВЕТ, ДЫМ И ПЫЛЬ ---
      function drawZhdcInfectedLight(groundY) {
        const t = Date.now() / 1000;
        zhdcBox(0, 0, WORKSHOP_WIDTH, groundY + 180, 'rgba(3,8,20,0.46)');
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        // холодный свет уцелевших ламп
        zhdcSpan(290, 225, WORKSHOP_WIDTH - 100, (x, i) => {
          const p = zhdcLampPower(i);
          if (!p) return;
          zhdcGlow(x, groundY - 110, 100, 170, '110,150,200', 0.2 * p); zhdcGlow(x, groundY + 16, 120, 26, '130,170,220', 0.28 * p);
        });
        // красные отсветы: плавная пульсация
        ZHDC_ALARMS.forEach(([x, dy], i) => {
          const a = 0.7 + 0.3 * Math.sin(t * 2.6 + i);
          zhdcGlow(x, groundY - dy, 120, 120, '220,38,38', 0.36 * a); zhdcGlow(x, groundY + 14, 110, 24, '220,38,38', 0.3 * a);
        });
        ctx.restore();
        // дым из открытой дверцы тепловоза и пар из трубы
        for (const [sx, sy, rgb] of [[1274, 112, '100,116,139'], [1690, 58, '203,213,225']])
          for (let i = 0; i < 6; i++) {
            const p = (t * 0.16 + i / 6) % 1;
            zhdcGlow(sx + Math.sin(p * 5 + i) * 9 + p * 26, groundY - sy - p * 100, 9 + p * 28, 9 + p * 28, rgb, 0.4 * (1 - p) * Math.min(1, p * 6));
          }
        // пыль в воздухе
        zhdcSpan(47, 0, WORKSHOP_WIDTH, (x, i) => {
          const px = x + Math.sin(t * 0.35 + i) * 14, py = groundY - 12 - (zhdcRnd(i) * 230 + t * (3 + zhdcRnd(i + 1) * 5)) % 230;
          zhdcBox(px, py, 1.6, 1.6, 'rgba(203,213,225,0.35)');
        });
      }

      // подсказки у дверей и стенда рисуются заново, чтобы темнота их не гасила
      function drawZhdcInfectedTags(groundY, nearbyId) {
        for (const d of ANNEX_DOORS) if (nearbyId === d.id) drawNameTag(d.x, groundY - 186, d.label, true, '[E] Войти');
        if (nearbyId === 'to_food') drawNameTag(FOOD_DOOR_X, groundY - 186, 'Комната приёма пищи', true, '[E] Войти');
        if (nearbyId === 'sling_stand') drawNameTag(765, groundY - 178, 'Стенд строповки', true, '[E] Читать правила');
      }

      // Временная кнопка (для телефона) и клавиша 7
      if (zhdcTestOn) {
        const toggle = () => { zhdcTestView = !isZhdcInfected(); };
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.style.cssText = 'position:fixed;left:12px;top:42%;z-index:24;padding:10px 14px;border-radius:12px;background:#0f172add;border:2px solid #fbbf24;color:#fff;font-weight:bold';
        btn.onclick = () => { btn.blur(); toggle(); };
        document.body.appendChild(btn);
        setInterval(() => {
          btn.style.display = gameState.scene === 'workshop' && !gameState.modalOpen && !activeDialogue ? 'block' : 'none';
          btn.textContent = isZhdcInfected() ? 'Тест: заражён' : 'Тест: мирный';
        }, 200);
        addEventListener('keydown', e => { if (!e.repeat && (e.code === 'Digit7' || e.code === 'Numpad7')) toggle(); });
      }
