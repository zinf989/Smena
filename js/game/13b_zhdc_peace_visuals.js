      // ===== ЖДЦ ДО ЗАРАЖЕНИЯ: дополнительная графика =====
      // Только картинка поверх старой отрисовки. Координаты, двери и механики не меняются.
      // false — вернуть старый вид мирного цеха
      const ZHDC_PEACE_ART = true;
      const zhdcPeaceOn = () => ZHDC_PEACE_ART && !isZhdcInfected();

      // «случайное» число, одинаковое в каждом кадре
      const zhdcRnd = n => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };

      // видимая часть цеха: за экраном ничего не рисуем (экономия на телефоне)
      function zhdcSpan(step, from, to, fn) {
        const m = ctx.getTransform(), left = -m.e / m.a - 200, right = (ctx.canvas.width - m.e) / m.a + 200;
        for (let i = Math.max(0, Math.floor((left - from) / step)); from + i * step < Math.min(to, right); i++) fn(from + i * step, i);
      }

      function zhdcDot(x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
      function zhdcOval(x, y, rx, ry, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
      function zhdcBox(x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

      // --- СТЕНЫ (до окон) ---
      function drawZhdcPeaceWall(groundY) {
        const g = ctx.createLinearGradient(0, groundY - 340, 0, groundY);
        g.addColorStop(0, '#1b2638'); g.addColorStop(0.55, '#2b394e'); g.addColorStop(1, '#222d3f');
        zhdcBox(0, 0, WORKSHOP_WIDTH, groundY, g);
        // металлические панели: два оттенка, стыки и болты
        zhdcSpan(145, 0, WORKSHOP_WIDTH, (x, i) => {
          if (zhdcRnd(i) > 0.5) zhdcBox(x, 0, 145, groundY - 138, 'rgba(148,163,184,0.06)');
          zhdcBox(x, 0, 2, groundY - 50, '#172033'); zhdcBox(x + 2, 0, 1, groundY - 50, 'rgba(203,213,225,0.12)');
          for (let y = groundY - 240; y < groundY - 50; y += 48) zhdcDot(x + 8, y, 1.6, '#64748b');
        });
        // нижняя часть — профлист
        zhdcBox(0, groundY - 136, WORKSHOP_WIDTH, 86, '#33465a');
        zhdcSpan(16, 0, WORKSHOP_WIDTH, x => {
          zhdcBox(x, groundY - 136, 6, 86, 'rgba(203,213,225,0.09)'); zhdcBox(x + 10, groundY - 136, 4, 86, 'rgba(15,23,42,0.22)');
        });
        // балка, кабельный лоток и труба
        zhdcBox(0, groundY - 140, WORKSHOP_WIDTH, 4, '#64748b');
        zhdcBox(0, groundY - 130, WORKSHOP_WIDTH, 2, '#0f172a'); zhdcBox(0, groundY - 127, WORKSHOP_WIDTH, 2, '#b45309');
        zhdcBox(0, groundY - 123, WORKSHOP_WIDTH, 2, '#1e293b');
        zhdcBox(0, groundY - 62, WORKSHOP_WIDTH, 6, '#4b7a6a'); zhdcBox(0, groundY - 62, WORKSHOP_WIDTH, 1.5, '#8fbcaa');
        zhdcSpan(120, 40, WORKSHOP_WIDTH, x => { zhdcBox(x, groundY - 133, 3, 13, '#94a3b8'); zhdcBox(x + 30, groundY - 65, 5, 12, '#94a3b8'); });
        // электрощиты на свободных участках
        for (const x of [668, 1090, 2275]) {
          zhdcBox(x, groundY - 118, 28, 40, '#94a3b8'); zhdcBox(x + 3, groundY - 115, 22, 34, '#64748b');
          zhdcBox(x + 20, groundY - 101, 3, 8, '#1e293b'); zhdcBox(x + 9, groundY - 110, 8, 6, '#facc15');
          zhdcBox(x + 12, groundY - 128, 3, 10, '#0f172a');
        }
      }

      // --- ОКНА (после старых стёкол): те же места и размеры, что в drawFactoryWindows ---
      function drawZhdcPeaceWindows(groundY) {
        const viewTop = groundY - groundY / sceneZoom('workshop', innerWidth, innerHeight);
        const y = Math.max(groundY - 330, viewTop + 14), h = Math.min(100, groundY - 142 - y), w = 180;
        if (h < 30) return;
        const dry = !raining();
        zhdcSpan(290, 80, WORKSHOP_WIDTH - 200, (x, i) => {
          if (dry) {
            // дальний план за стеклом: корпуса и трубы завода
            ctx.fillStyle = 'rgba(71,100,139,0.55)';
            for (let k = 0; k < 6; k++) { const bh = h * (0.15 + zhdcRnd(i * 7 + k) * 0.3); ctx.fillRect(x + k * 30, y + h - bh, 30, bh); }
            const tx = x + 30 + zhdcRnd(i + 3) * 110;
            zhdcBox(tx, y + h * 0.28, 7, h * 0.72, 'rgba(71,100,139,0.75)'); zhdcBox(tx, y + h * 0.28, 7, 4, 'rgba(185,28,28,0.6)');
          }
          // блики на стекле
          ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath();
          ctx.moveTo(x + 22, y); ctx.lineTo(x + 58, y); ctx.lineTo(x + 22, y + h); ctx.lineTo(x - 0, y + h); ctx.lineTo(x, y + h * 0.6); ctx.closePath(); ctx.fill();
          zhdcBox(x, y, w, 5, 'rgba(15,23,42,0.28)');
          // рама и подоконник
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.strokeRect(x - 5, y - 5, w + 10, h + 10);
          zhdcBox(x + 88, y, 4, h, '#475569');
          zhdcBox(x - 10, y + h + 5, w + 20, 5, '#94a3b8'); zhdcBox(x - 10, y + h + 10, w + 20, 3, 'rgba(15,23,42,0.45)');
          for (const bx of [x - 3, x + w + 3]) for (const by of [y - 3, y + h + 3]) zhdcDot(bx, by, 1.8, '#cbd5e1');
        });
        // несущие колонны между окнами
        zhdcSpan(290, 304, WORKSHOP_WIDTH - 200, x => {
          zhdcBox(x, 0, 22, groundY - 50, '#3d4d63'); zhdcBox(x, 0, 4, groundY - 50, '#64748b'); zhdcBox(x + 18, 0, 4, groundY - 50, '#1e293b');
          zhdcBox(x - 5, groundY - 58, 32, 8, '#475569');
          for (let by = groundY - 220; by < groundY - 60; by += 40) zhdcDot(x + 11, by, 2, '#94a3b8');
        });
      }

      // --- ПОЛ И ПУТИ (под поездом) ---
      let zhdcFloorPattern = null;
      function zhdcFloorTexture() { // крошка и потёртости бетона: рисуется один раз
        if (zhdcFloorPattern) return zhdcFloorPattern;
        const c = document.createElement('canvas'); c.width = 256; c.height = 128;
        const g = c.getContext('2d');
        for (let i = 0; i < 420; i++) {
          g.fillStyle = i % 2 ? 'rgba(203,213,225,0.10)' : 'rgba(15,23,42,0.22)';
          const s = 1 + zhdcRnd(i + 2) * 2.5; g.fillRect(zhdcRnd(i) * 253, zhdcRnd(i + 500) * 125, s, s * 0.6);
        }
        return (zhdcFloorPattern = ctx.createPattern(c, 'repeat'));
      }
      function drawZhdcPeaceFloor(groundY) {
        const railY = groundY - 46;
        // бетон и стыки плит
        zhdcBox(0, groundY, WORKSHOP_WIDTH, 180, '#3a475a');
        zhdcBox(0, groundY, WORKSHOP_WIDTH, 180, zhdcFloorTexture());
        zhdcSpan(190, 60, WORKSHOP_WIDTH, x => {
          ctx.strokeStyle = '#27313f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, groundY); ctx.lineTo(x - 30, groundY + 180); ctx.stroke();
        });
        zhdcBox(0, groundY + 52, WORKSHOP_WIDTH, 2, '#27313f');
        // пятна масла и следы тележек
        zhdcSpan(230, 110, WORKSHOP_WIDTH, (x, i) => {
          const sx = x + zhdcRnd(i + 9) * 90, sy = groundY + 18 + zhdcRnd(i + 4) * 55;
          zhdcOval(sx, sy, 16 + zhdcRnd(i) * 18, 5, 'rgba(10,14,22,0.28)'); zhdcOval(sx + 14, sy + 4, 6, 2.5, 'rgba(10,14,22,0.22)');
        });
        zhdcBox(0, groundY + 36, WORKSHOP_WIDTH, 2, 'rgba(15,23,42,0.18)'); zhdcBox(0, groundY + 44, WORKSHOP_WIDTH, 2, 'rgba(15,23,42,0.18)');
        // край пола и жёлтая разметка прохода
        zhdcBox(0, groundY, WORKSHOP_WIDTH, 3, '#64748b');
        zhdcSpan(64, 0, WORKSHOP_WIDTH, x => zhdcBox(x, groundY + 9, 44, 3, 'rgba(234,179,8,0.65)'));

        // железнодорожный путь: балласт, шпалы, два рельса, крепления
        const x1 = 1100, x2 = 2250;
        zhdcSpan(9, x1, x2, (x, i) => zhdcBox(x + zhdcRnd(i) * 5, railY + 5 + zhdcRnd(i + 77) * 13, 3, 2, i % 2 ? '#64748b' : '#3f4a5c'));
        zhdcSpan(24, x1, x2, x => {
          ctx.fillStyle = '#5b4330'; ctx.beginPath(); ctx.moveTo(x + 3, railY + 2); ctx.lineTo(x + 12, railY + 2); ctx.lineTo(x + 10, railY + 17); ctx.lineTo(x - 1, railY + 17); ctx.closePath(); ctx.fill();
          zhdcBox(x + 3, railY + 2, 9, 1.5, '#8a6a4a');
        });
        for (const [y, h] of [[railY, 4], [railY + 11, 5]]) {
          zhdcBox(x1, y + h, x2 - x1, 2, '#111827'); zhdcBox(x1, y, x2 - x1, h, '#64748b'); zhdcBox(x1, y, x2 - x1, 1.5, '#dbe4ee');
        }
        zhdcSpan(24, x1, x2, x => { zhdcDot(x + 4, railY + 17, 1.5, '#cbd5e1'); zhdcDot(x + 10, railY + 17, 1.5, '#cbd5e1'); });
      }

      // --- ДЕТАЛИ ТЕПЛОВОЗА И ВАГОНОВ: те же сдвиг и масштаб, что в drawWorkshop ---
      function drawZhdcPeaceTrain(groundY) {
        ctx.save(); ctx.translate(1120, groundY - 46); ctx.scale(0.95, 0.95);
        zhdcOval(590, 2, 590, 5, 'rgba(0,0,0,0.28)');
        // сцепки
        for (const [x, w] of [[235, 35], [478, 17], [703, 17], [928, 17]]) {
          zhdcBox(x, -30, w, 6, '#1f2937'); zhdcBox(x + w / 2 - 4, -33, 8, 12, '#64748b');
        }
        // тепловоз: крыша, жалюзи, двери, поручень
        zhdcBox(0, -92, 235, 3, '#4ade80'); zhdcBox(6, -99, 130, 7, '#334155');
        for (const x of [20, 62, 104]) { zhdcBox(x, -104, 28, 5, '#475569'); zhdcBox(x + 4, -102, 20, 1.5, '#94a3b8'); }
        for (let y = -82; y < -40; y += 6) { zhdcBox(182, y, 40, 2.5, '#0f5c2c'); }
        ctx.strokeStyle = '#0f5c2c'; ctx.lineWidth = 2; ctx.strokeRect(160, -84, 18, 48);
        zhdcBox(2, -40, 231, 2, '#cbd5e1');
        for (let x = 4; x < 235; x += 33) zhdcBox(x, -40, 2, 6, '#cbd5e1');
        for (let x = 6; x < 235; x += 16) zhdcDot(x, -31, 1.3, '#713f12');
        zhdcDot(229, -46, 4, '#fef9c3'); zhdcDot(4, -46, 3, '#f87171');
        // полувагоны: верхний борт, заклёпки, нижняя рама, номер
        [270, 495, 720, 945].forEach((x, i) => {
          zhdcBox(x, -86, 208, 5, '#b45309'); zhdcBox(x, -82, 208, 1.5, '#fdba74');
          zhdcBox(x, -31, 208, 5, '#4a1d0c');
          for (let k = 8; k < 208; k += 16) zhdcDot(x + k, -28.5, 1.2, '#d6a58a');
          for (let k = 27; k < 200; k += 32) { zhdcDot(x + k, -76, 1.3, '#fdba74'); zhdcDot(x + k, -37, 1.3, '#fdba74'); zhdcBox(x + k + 3, -80, 2, 48, 'rgba(0,0,0,0.25)'); }
          ctx.fillStyle = '#f1f5f9'; ctx.font = 'bold 9px Inter, sans-serif'; ctx.textAlign = 'left';
          ctx.fillText(['5241 8806', '6103 4472', '5512 0937', '6678 2154'][i], x + 58, -48);
        });
        // ступицы колёс
        for (const x of [34, 72, 152, 190]) zhdcDot(x, -10, 3.5, '#94a3b8');
        for (const x of [270, 495, 720, 945]) for (const k of [32, 62, 146, 176]) zhdcDot(x + k, -10, 3, '#94a3b8');
        ctx.restore();
      }

      // --- ТЕНИ И МЕЛОЧИ У ОБОРУДОВАНИЯ ---
      function drawZhdcPeaceGear(groundY) {
        // мягкие тени на полу
        for (const [x, rx] of [[340, 310], [970, 118], [765, 82], [1920, 66], [2070, 66], [666, 22], [2165, 22], [2203, 22], [2241, 22]])
          zhdcOval(x, groundY + 3, rx, 4, 'rgba(8,12,20,0.35)');
        // цоколи пристроек (вне дверей)
        for (const [a, b] of [[40, 104], [176, 304], [376, 504], [576, 640], [860, 934], [1006, 1080]]) zhdcBox(a, groundY - 9, b - a, 9, '#94a3b8');
        // крепления верстаков и обручи бочек (сломанные не трогаем)
        for (const x of [1920, 2070]) if (!broken.has('workshop:' + (x + 30))) {
          zhdcBox(x - 62, groundY - 48, 124, 2, '#d97706');
          for (const dx of [-55, -20, 20, 55]) zhdcDot(x + dx, groundY - 43, 1.6, '#e2e8f0');
          zhdcBox(x - 52, groundY - 26, 104, 3, '#475569');
        }
        for (const x of [666, 2165, 2203, 2241]) if (!broken.has('workshop:' + x)) {
          zhdcOval(x, groundY - 51, 15, 3, 'rgba(255,255,255,0.3)'); zhdcDot(x + 7, groundY - 51, 2, '#1e293b');
          zhdcBox(x - 8, groundY - 34, 16, 12, '#f1f5f9'); zhdcBox(x - 5, groundY - 30, 10, 2, '#334155');
        }
        // кабели от щитов к рабочим местам
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 2.5; ctx.beginPath();
        ctx.moveTo(1104, groundY - 78); ctx.quadraticCurveTo(1110, groundY + 4, 1165, groundY - 3);
        ctx.moveTo(2289, groundY - 78); ctx.quadraticCurveTo(2285, groundY + 6, 2130, groundY + 2);
        ctx.stroke();
      }

      // --- СВЕТ ОТ ЛАМП: те же x, что в drawLamps ---
      function drawZhdcPeaceLight(groundY) {
        zhdcSpan(290, 225, WORKSHOP_WIDTH - 100, x => {
          for (const [rx, ry, a] of [[110, 20, 0.05], [78, 14, 0.07], [46, 9, 0.09]]) zhdcOval(x, groundY + 14, rx, ry, 'rgba(254,240,170,' + a + ')');
          zhdcOval(x, groundY - 232, 34, 12, 'rgba(254,240,170,0.14)');
        });
      }
