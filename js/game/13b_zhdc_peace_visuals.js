      // ===== ЖДЦ ДО ЗАРАЖЕНИЯ: дополнительная графика =====
      // Только картинка поверх старой отрисовки. Координаты, двери и механики не меняются.
      // false — вернуть старый вид мирного цеха
      const ZHDC_PEACE_ART = true;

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
        if (!isZhdcInfected()) drawZhdcPeaceWallDetail(groundY);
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
        if (!isZhdcInfected()) drawZhdcPeaceFloorDetail(groundY);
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
        if (!isZhdcInfected()) drawZhdcPeaceTrainDetail();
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
        if (!isZhdcInfected()) drawZhdcPeaceProps(groundY); // пристройки, двери, верстаки, бочки
        if (lightsOff()) return;
        zhdcSpan(290, 225, WORKSHOP_WIDTH - 100, x => {
          for (const [rx, ry, a] of [[110, 20, 0.05], [78, 14, 0.07], [46, 9, 0.09]]) zhdcOval(x, groundY + 14, rx, ry, 'rgba(254,240,170,' + a + ')');
          zhdcOval(x, groundY - 232, 34, 12, 'rgba(254,240,170,0.14)');
        });
      }

      // =====================================================================
      // ДЕТАЛИ ТОЛЬКО МИРНОГО ЦЕХА. Всё, что выше, видно и в заражённом,
      // поэтому новые мирные детали добавляются только сюда.
      // =====================================================================

      function drawZhdcPeaceWallDetail(groundY) {
        // потёки под балкой
        zhdcSpan(83, 20, WORKSHOP_WIDTH, (x, i) => zhdcBox(x + zhdcRnd(i + 31) * 40, groundY - 136, 2, 16 + zhdcRnd(i + 8) * 40, 'rgba(15,23,42,0.18)'));
        // фланцы и вентили на зелёной трубе
        zhdcSpan(360, 190, WORKSHOP_WIDTH, x => {
          zhdcBox(x, groundY - 65, 5, 12, '#2f5448'); zhdcBox(x + 9, groundY - 65, 5, 12, '#2f5448');
          zhdcBox(x + 6, groundY - 71, 2, 9, '#94a3b8');
          ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x + 7, groundY - 72, 7, 2.5, 0, 0, Math.PI * 2); ctx.stroke();
        });
        // распределительные коробки на кабельной трассе
        zhdcSpan(410, 260, WORKSHOP_WIDTH, x => {
          zhdcBox(x, groundY - 133, 18, 14, '#64748b'); zhdcBox(x, groundY - 133, 18, 2, '#94a3b8');
          zhdcDot(x + 4, groundY - 126, 1.2, '#1e293b'); zhdcDot(x + 14, groundY - 126, 1.2, '#1e293b');
        });
      }

      function drawZhdcPeaceFloorDetail(groundY) {
        // заплатки бетона разного оттенка и трапы слива
        zhdcSpan(410, 30, WORKSHOP_WIDTH, (x, i) => {
          zhdcBox(x + zhdcRnd(i + 2) * 120, groundY + 58 + zhdcRnd(i + 6) * 30, 90, 26, 'rgba(148,163,184,0.07)');
          const gx = x + 250;
          zhdcBox(gx, groundY + 24, 34, 9, '#1f2937');
          for (let k = 3; k < 32; k += 5) zhdcBox(gx + k, groundY + 25, 2, 7, '#64748b');
        });
        // потёртости на жёлтой разметке
        zhdcSpan(97, 15, WORKSHOP_WIDTH, (x, i) => zhdcBox(x + zhdcRnd(i + 12) * 40, groundY + 9, 8 + zhdcRnd(i) * 10, 3, 'rgba(58,71,90,0.6)'));
      }

      // вызывается внутри сдвига и масштаба поезда
      function drawZhdcPeaceTrainDetail() {
        // пыль и мазут по низу, блик по верху кузова
        zhdcBox(2, -44, 231, 4, 'rgba(40,28,16,0.28)'); zhdcBox(2, -90, 156, 2, 'rgba(255,255,255,0.14)');
        for (let k = 0; k < 12; k++) zhdcBox(12 + k * 18 + zhdcRnd(k) * 8, -40, 1.5, 4 + zhdcRnd(k + 4) * 7, 'rgba(15,23,42,0.3)');
        [270, 495, 720, 945].forEach((x, i) => {
          // умеренная ржавчина и подтёки на полувагонах
          for (let k = 0; k < 7; k++) {
            const rx = x + 6 + zhdcRnd(i * 11 + k) * 190, top = -80 + zhdcRnd(i * 5 + k + 3) * 16;
            zhdcBox(rx, top, 2, 8 + zhdcRnd(k + i) * 18, 'rgba(120,53,15,0.4)'); zhdcDot(rx + 1, top, 2, 'rgba(146,64,14,0.55)');
          }
          zhdcBox(x, -40, 208, 9, 'rgba(30,20,12,0.22)');
        });
      }

      // разнотон кирпича: рисуется один раз
      let zhdcBrickTint = null;
      function zhdcBrickTexture() {
        if (zhdcBrickTint) return zhdcBrickTint;
        const c = document.createElement('canvas'); c.width = 600; c.height = 180;
        const g = c.getContext('2d');
        for (let row = 0; row < 12; row++) for (let col = -1; col < 19; col++) {
          const n = row * 23 + col + 2, v = zhdcRnd(n);
          if (v < 0.55) continue;
          g.fillStyle = v > 0.85 ? 'rgba(120,113,108,0.16)' : 'rgba(100,116,139,0.09)';
          g.fillRect(col * 32 + (row % 2 ? 17 : 1), row * 15 + 1, 30, 13);
        }
        return (zhdcBrickTint = c);
      }

      // стена пристройки: разнотон, тень под крышей, пыль у пола, козырёк и водосток
      function zhdcPeaceAnnexWall(x, w, groundY) {
        const top = groundY - 180;
        ctx.save(); ctx.beginPath(); ctx.rect(x, top, w, 171);
        // двери и таблички не перекрываем
        for (const d of [...ANNEX_DOORS.map(a => a.x), FOOD_DOOR_X]) {
          ctx.rect(d - 39, groundY - 121, 78, 121); ctx.rect(d - 81, groundY - 149, 162, 24);
        }
        ctx.clip('evenodd');
        ctx.drawImage(zhdcBrickTexture(), 0, 0, w, 180, x, top, w, 180);
        const shade = ctx.createLinearGradient(0, top, 0, groundY);
        shade.addColorStop(0, 'rgba(30,41,59,0.3)'); shade.addColorStop(0.18, 'rgba(30,41,59,0)');
        shade.addColorStop(0.75, 'rgba(87,70,52,0)'); shade.addColorStop(1, 'rgba(87,70,52,0.28)');
        zhdcBox(x, top, w, 180, shade);
        ctx.restore();
        zhdcBox(x - 8, top - 10, w + 16, 2, '#94a3b8'); zhdcBox(x - 8, top - 2, w + 16, 2, '#334155');
        zhdcBox(x + w - 7, top, 4, 171, '#64748b');
        for (let y = top + 20; y < groundY - 20; y += 45) zhdcBox(x + w - 9, y, 8, 3, '#475569');
      }

      // филёнки, петли, ручка и отбойная пластина; жёлтая рамка «рядом» остаётся видна
      function zhdcPeaceDoor(x, plateW, groundY) {
        for (const [y, h] of [[108, 40], [62, 36]]) {
          zhdcBox(x - 27, groundY - y, 42, h, 'rgba(0,0,0,0.16)');
          zhdcBox(x - 27, groundY - y + h - 2, 42, 2, 'rgba(255,220,180,0.18)'); zhdcBox(x - 27, groundY - y, 42, 2, 'rgba(0,0,0,0.3)');
        }
        zhdcBox(x - 31, groundY - 20, 62, 16, '#78716c'); zhdcBox(x - 31, groundY - 20, 62, 2, '#a8a29e');
        for (const y of [106, 62, 30]) zhdcBox(x - 34, groundY - y, 4, 11, '#a8a29e');
        zhdcBox(x + 17, groundY - 59, 10, 6, '#94a3b8'); zhdcBox(x + 12, groundY - 57, 12, 3, '#cbd5e1');
        zhdcBox(x - 40, groundY - 3, 80, 3, '#475569');
        for (const dx of [-plateW / 2 + 4, plateW / 2 - 4]) zhdcDot(x + dx, groundY - 137, 1.3, '#94a3b8');
      }

      function drawZhdcPeaceProps(groundY) {
        zhdcPeaceAnnexWall(40, 600, groundY);
        zhdcPeaceAnnexWall(FOOD_DOOR_X - 110, 220, groundY);
        for (const d of ANNEX_DOORS) zhdcPeaceDoor(d.x, 148, groundY);
        zhdcPeaceDoor(FOOD_DOOR_X, 160, groundY);
        // мелочи в простенках: пожарный знак, выключатель с кабелем, указатель выхода
        for (const x of [240, 440]) {
          zhdcBox(x - 8, groundY - 108, 16, 16, '#b91c1c'); zhdcBox(x - 3, groundY - 104, 6, 10, '#f8fafc'); zhdcBox(x - 1, groundY - 107, 5, 2, '#f8fafc');
        }
        for (const x of [198, 398, FOOD_DOOR_X + 56]) {
          zhdcBox(x + 3, groundY - 171, 2, 103, '#94a3b8'); zhdcBox(x, groundY - 68, 8, 11, '#e2e8f0'); zhdcBox(x + 2, groundY - 65, 4, 5, '#475569');
        }
        zhdcBox(600, groundY - 110, 28, 14, '#15803d'); zhdcBox(605, groundY - 104, 13, 2, '#f8fafc');
        zhdcPoly('#f8fafc', [[617, groundY - 107], [624, groundY - 103], [617, groundY - 99]]);
        // стенд строповки: крепёж и тень от рамы
        zhdcBox(679, groundY - 44, 172, 3, 'rgba(15,23,42,0.3)');
        for (const x of [682, 848]) for (const y of [165, 49]) zhdcDot(x, groundY - y, 1.8, '#94a3b8');
        // верстаки: волокна, ящик, инструмент (сломанные не трогаем)
        for (const x of [1920, 2070]) if (!broken.has('workshop:' + (x + 30))) {
          for (let k = 0; k < 5; k++) zhdcBox(x - 58 + k * 25, groundY - 45 + (k % 2) * 2, 16, 1, 'rgba(69,26,3,0.6)');
          zhdcBox(x - 30, groundY - 37, 46, 16, '#475569'); zhdcBox(x - 30, groundY - 37, 46, 2, '#94a3b8'); zhdcBox(x - 13, groundY - 30, 12, 2, '#cbd5e1');
          zhdcBox(x - 8, groundY - 58, 34, 2, '#991b1b'); zhdcDot(x + 9, groundY - 54, 2, '#e2e8f0');
          zhdcBox(x - 26, groundY - 51, 15, 3, '#94a3b8'); zhdcDot(x - 26, groundY - 50, 3, '#94a3b8');
        }
        // бочки: крышка, вмятины краски, ржавчина по низу
        for (const x of [666, 2165, 2203, 2241]) if (!broken.has('workshop:' + x)) {
          zhdcBox(x - 15, groundY - 53, 30, 2, '#94a3b8');
          for (let k = 0; k < 5; k++) zhdcDot(x - 11 + zhdcRnd(x + k) * 22, groundY - 6 - zhdcRnd(x + k + 9) * 6, 1 + zhdcRnd(k) * 1.5, 'rgba(120,53,15,0.7)');
          zhdcBox(x + 9, groundY - 48, 5, 44, 'rgba(15,23,42,0.22)');
        }
        // подсказка у двери рисуется заново поверх новых деталей
        const near = (!activeDialogue && !gameState.modalOpen && !isTransitioning) ? getNearbyInteractable() : null;
        if (near) drawZhdcInfectedTags(groundY, near.id);
      }
