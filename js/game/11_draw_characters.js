      // --- ВСПОМОГАТЕЛЬНАЯ ОТРИСОВКА ---
      function drawNameTag(x, y, text, highlight, hint) {
        ctx.save();
        ctx.font = 'bold 12px Inter, sans-serif';
        const bw = Math.max(ctx.measureText(text).width, hint ? ctx.measureText(hint).width : 0) + 18;
        const bh = hint ? 38 : 24;
        ctx.fillStyle = highlight ? 'rgba(15,23,42,0.92)' : 'rgba(15,23,42,0.72)';
        ctx.strokeStyle = highlight ? '#fbbf24' : '#64748b';
        ctx.lineWidth = highlight ? 2 : 1;
        ctx.beginPath(); ctx.roundRect(x - bw / 2, y - bh, bw, bh, 8); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = highlight ? '#fde68a' : '#f8fafc';
        ctx.fillText(text, x, y - bh + 16);
        if (hint) {
          ctx.font = '600 10px Inter, sans-serif';
          ctx.fillStyle = '#38bdf8';
          ctx.fillText(hint, x, y - bh + 31);
        }
        ctx.restore();
      }

      function drawDoorPlate(x, y, num, label, isHighlight = false) {
        ctx.save();
        ctx.font = 'bold 10px Inter, sans-serif';
        const textW = Math.max(ctx.measureText('КАБ. ' + num).width, ctx.measureText(label).width);
        const w = Math.max(82, textW + 16), h = 30;
        ctx.fillStyle = isHighlight ? '#422006' : '#0f172a';
        ctx.strokeStyle = isHighlight ? '#fbbf24' : '#475569';
        ctx.lineWidth = isHighlight ? 2 : 1.5;
        ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, 5); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = isHighlight ? '#fde047' : '#38bdf8';
        ctx.fillText('КАБ. ' + num, x, y - h + 12);
        ctx.fillStyle = '#f8fafc'; ctx.font = '600 10px Inter, sans-serif';
        ctx.fillText(label, x, y - h + 24);
        ctx.restore();
      }

      function drawStaircase(x, groundY, isUp, isNear, topLabel = null) {
        ctx.save();
        ctx.fillStyle = '#0f172a'; ctx.fillRect(x - 54, groundY - 135, 108, 135);
        ctx.strokeStyle = isNear ? '#fbbf24' : '#38bdf8';
        ctx.lineWidth = isNear ? 4 : 2.5;
        ctx.strokeRect(x - 54, groundY - 135, 108, 135);
        for (let i = 0; i < 6; i++) {
          const sy = groundY - 16 - i * 16, sw = 88 - i * 6;
          ctx.fillStyle = i % 2 === 0 ? '#64748b' : '#475569';
          ctx.fillRect(x - sw / 2, sy, sw, 10);
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(x - sw / 2, sy, sw, 2);
        }
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 42, groundY - 2); ctx.lineTo(x - 24, groundY - 102);
        ctx.moveTo(x + 42, groundY - 2); ctx.lineTo(x + 24, groundY - 102);
        ctx.stroke();
        const label = topLabel || (isUp ? '▲ 2 ЭТАЖ' : '▼ 1 ЭТАЖ');
        ctx.fillStyle = '#0284c7'; ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(x - 54, groundY - 168, 108, 26, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 10px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(label, x, groundY - 151);
        ctx.restore();
      }

      // Светящаяся вывеска «ЮЖКОКС — Створений бути кращим» в холле заводоуправления
      function drawYuzhkoksSign(x, y, timeSec) {
        ctx.save();
        ctx.translate(x, y);
        const pulse = 0.72 + 0.28 * Math.sin(timeSec * 2.4);
        const w = 168, h = 82;

        // Крепёжные кронштейны к стене
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-w / 2 + 18, -h / 2 - 8, 8, 8);
        ctx.fillRect(w / 2 - 26, -h / 2 - 8, 8, 8);

        // Светлый щит с прежней пульсирующей янтарной подсветкой
        const bg = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
        bg.addColorStop(0, '#cbd5e1'); bg.addColorStop(0.5, '#a9b4c4'); bg.addColorStop(1, '#7f8da3');
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 16 * pulse;
        ctx.fillStyle = bg;
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.68 + 0.32 * pulse})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 6); ctx.fill(); ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        // Белое название с красным ореолом
        ctx.font = '900 27px Inter, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#e11d48';
        ctx.shadowBlur = 8 + 8 * pulse;
        ctx.fillText('ЮЖКОКС', 0, -18);
        ctx.fillText('ЮЖКОКС', 0, -18);
        // Слоган курсивом с тёплым свечением
        ctx.font = 'italic bold 16px Georgia, "Times New Roman", serif';
        ctx.fillStyle = '#fffbe8';
        ctx.shadowColor = '#92611a';
        ctx.shadowBlur = 5 * pulse + 2;
        ctx.fillText('Створений', 0, 8);
        ctx.fillText('бути кращим', 0, 27);
        ctx.restore();
      }

      function drawTreeBase(x, groundY) {
        ctx.save(); ctx.translate(x, groundY);
        ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(0, 2, 56, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#facc15'; ctx.fillRect(-52, -16, 18, 16);
        ctx.fillStyle = '#dc2626'; ctx.fillRect(-44, -16, 3, 16); ctx.fillRect(-52, -9, 18, 3);
        ctx.fillStyle = '#e7e5e4'; ctx.fillRect(-46, -34, 16, 18);
        ctx.fillStyle = '#b91c1c'; ctx.fillRect(-39, -34, 2, 18); ctx.fillRect(-46, -26, 16, 2);
        ctx.fillStyle = '#1e3a8a'; ctx.fillRect(34, -18, 18, 18);
        ctx.fillStyle = '#fbbf24'; ctx.fillRect(42, -18, 3, 18);
        ctx.restore();
      }

      function drawChristmasTree(x, groundY, timeSec) {
        ctx.save(); ctx.translate(x, groundY);
        ctx.fillStyle = '#f1f5f9'; ctx.beginPath(); ctx.ellipse(0, -4, 42, 10, 0, 0, Math.PI * 2); ctx.fill();
        const tiers = [
          { y: -12, w: 46, h: 48, col: '#14532d' }, { y: -42, w: 40, h: 46, col: '#166534' },
          { y: -72, w: 34, h: 44, col: '#14532d' }, { y: -102, w: 28, h: 42, col: '#15803d' },
          { y: -130, w: 22, h: 38, col: '#166534' }, { y: -156, w: 14, h: 32, col: '#14532d' }
        ];
        for (const t of tiers) {
          ctx.fillStyle = t.col; ctx.beginPath();
          ctx.moveTo(0, t.y - t.h); ctx.lineTo(-t.w, t.y);
          ctx.quadraticCurveTo(0, t.y + 8, t.w, t.y); ctx.closePath(); ctx.fill();
        }
        const ornaments = [
          { x: -4, y: -158, r: 3.5, c: '#dc2626' }, { x: 6, y: -144, r: 4, c: '#e2e8f0' },
          { x: -10, y: -112, r: 4.5, c: '#dc2626' }, { x: 14, y: -118, r: 3.8, c: '#cbd5e1' },
          { x: -2, y: -88, r: 4.8, c: '#b91c1c' }, { x: -22, y: -82, r: 4, c: '#e2e8f0' },
          { x: 20, y: -74, r: 4.5, c: '#dc2626' }, { x: -6, y: -50, r: 5, c: '#dc2626' },
          { x: 24, y: -46, r: 4.2, c: '#cbd5e1' }, { x: -28, y: -32, r: 4.8, c: '#b91c1c' },
          { x: 6, y: -22, r: 4.5, c: '#e2e8f0' }, { x: -18, y: -18, r: 4.2, c: '#dc2626' }
        ];
        for (const o of ornaments) { ctx.fillStyle = o.c; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill(); }

        // Переливающаяся гирлянда: тёмно-зелёные изогнутые провода по ярусам ёлки
        const garlandSwags = [
          { y1: -146, x1: -14, y2: -136, x2: 14, cy: -132 },
          { y1: -116, x1: -24, y2: -102, x2: 24, cy: -98 },
          { y1: -84, x1: -32, y2: -68, x2: 32, cy: -64 },
          { y1: -50, x1: -40, y2: -34, x2: 40, cy: -28 }
        ];
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 1.6;
        for (const g of garlandSwags) {
          ctx.beginPath();
          ctx.moveTo(g.x1, g.y1);
          ctx.quadraticCurveTo((g.x1 + g.x2) * 0.5, g.cy, g.x2, g.y2);
          ctx.stroke();
        }

        // Разноцветные мерцающие огоньки вдоль проводов гирлянды
        const lightColors = ['#ff3b30', '#ffd60a', '#38bdf8', '#4ade80', '#f472b6', '#fb923c'];
        let lightIdx = 0;
        for (const g of garlandSwags) {
          const bulbs = 6;
          for (let b = 0; b <= bulbs; b++) {
            const t = b / bulbs;
            const mt = 1 - t;
            const lx = mt * mt * g.x1 + 2 * mt * t * ((g.x1 + g.x2) * 0.5) + t * t * g.x2;
            const ly = mt * mt * g.y1 + 2 * mt * t * g.cy + t * t * g.y2;
            const col = lightColors[lightIdx % lightColors.length];
            const twinkle = 0.45 + 0.55 * Math.sin(timeSec * 3.8 + lightIdx * 1.15);
            ctx.save();
            ctx.globalAlpha = twinkle;
            ctx.shadowColor = col;
            ctx.shadowBlur = 10 + 6 * twinkle;
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(lx, ly + 1, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(lx - 0.6, ly + 0.4, 1.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            lightIdx++;
          }
        }

        // Светящаяся золотая пятиконечная звезда на макушке ёлки
        const starPulse = 0.85 + 0.15 * Math.sin(timeSec * 3.0);
        ctx.save();
        ctx.translate(0, -188);
        ctx.scale(starPulse, starPulse);
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 16 * starPulse;
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const angle = -Math.PI / 2 + (i * Math.PI) / 5;
          const r = i % 2 === 0 ? 11 : 4.8;
          const sx = Math.cos(angle) * r;
          const sy = Math.sin(angle) * r;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.restore();
      }

      function drawSpeechBubble(x, y, text) {
        ctx.save(); ctx.font = '600 11px Inter, sans-serif';
        const maxW = 230, words = text.split(' '), lines = []; let cur = '';
        for (const w of words) {
          const test = cur ? cur + ' ' + w : w;
          if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
        }
        if (cur) lines.push(cur);
        const bw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 20, bh = lines.length * 14 + 14;
        ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(x - bw / 2, y - bh, bw, bh, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center';
        lines.forEach((l, i) => ctx.fillText(l, x, y - bh + 16 + i * 14));
        ctx.restore();
      }

      function drawYardCloud(x, y, s) {
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.arc(22, -8, 26, 0, Math.PI * 2); ctx.arc(48, 0, 20, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      function drawSmokeStack(x, baseY, h, topW, botW, t) {
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.moveTo(x - botW / 2, baseY); ctx.lineTo(x + botW / 2, baseY);
        ctx.lineTo(x + topW / 2, baseY - h); ctx.lineTo(x - topW / 2, baseY - h); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#dc2626';
        for (let i = 1; i <= 3; i++) {
          const sy = baseY - h + i * 26, sw = topW + (botW - topW) * (i * 26 / h);
          ctx.fillRect(x - sw / 2, sy, sw, 11);
        }
        ctx.fillStyle = '#1e293b'; ctx.fillRect(x - topW / 2 - 2, baseY - h - 4, topW + 4, 6);
        for (let p = 0; p < 5; p++) {
          const age = (t * 0.45 + p * 0.35) % 1.8;
          ctx.fillStyle = 'rgba(226,232,240,' + Math.max(0, 0.45 - age * 0.25) + ')';
          ctx.beginPath(); ctx.arc(x + age * 28, baseY - h - 10 - age * 36, 9 + age * 14, 0, Math.PI * 2); ctx.fill();
        }
      }

      function drawRailCrossing(x, groundY) {
        const topY = groundY - 155, botY = groundY + 145;
        ctx.fillStyle = '#64748b';
        ctx.beginPath(); ctx.moveTo(x - 36, topY); ctx.lineTo(x + 36, topY);
        ctx.lineTo(x + 88, botY); ctx.lineTo(x - 88, botY); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#451a03';
        for (let i = 0; i < 18; i++) {
          const frac = i / 17, y = topY + frac * (botY - topY), halfW = 28 + frac * 42;
          ctx.fillRect(x - halfW, y, halfW * 2, 3 + frac * 5);
        }
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x - 16, topY); ctx.lineTo(x - 42, botY); ctx.moveTo(x + 16, topY); ctx.lineTo(x + 42, botY); ctx.stroke();
      }

      function drawRailTrafficLight(x, groundY, timeSec) {
        ctx.fillStyle = '#334155'; ctx.fillRect(x - 10, groundY - 6, 20, 6);
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#0f172a';
          ctx.fillRect(x - 4, groundY - 6 - (i + 1) * 16, 8, 16);
        }
        ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(x - 16, groundY - 196, 32, 72, 10); ctx.fill();
        const phase = Math.floor(timeSec / 3) % 3;
        [{ cy: groundY - 180, a: '#ef4444', d: '#450a0a', on: phase === 0 },
         { cy: groundY - 160, a: '#facc15', d: '#422006', on: phase === 1 },
         { cy: groundY - 140, a: '#22c55e', d: '#052e16', on: phase === 2 }].forEach(c => {
          ctx.beginPath(); ctx.arc(x, c.cy, 8, 0, Math.PI * 2); ctx.fillStyle = c.on ? c.a : c.d; ctx.fill();
        });
      }

      function drawSmokingArea(groundY, timeSec, nearbyId) {
        const sx = 54, sw = 132;
        ctx.fillStyle = '#334155'; ctx.fillRect(sx, groundY - 96, 5, 96); ctx.fillRect(sx + sw - 5, groundY - 96, 5, 96);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(sx - 6, groundY - 102, sw + 12, 10);
        ctx.fillStyle = '#0ea5e9'; ctx.fillRect(sx - 6, groundY - 104, sw + 12, 3);
        prop(116, groundY, 44, true, '#78350f', () => { ctx.fillStyle = '#78350f'; ctx.fillRect(sx + 18, groundY - 22, sw - 44, 6); });
        ctx.fillStyle = '#475569'; ctx.fillRect(sx + sw - 22, groundY - 26, 14, 26);
        const signX = sx + sw / 2, signY = groundY - 126;
        ctx.fillStyle = '#64748b'; ctx.fillRect(signX - 2, signY + 12, 4, 24);
        ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.roundRect(signX - 18, signY - 12, 36, 26, 5); ctx.fill();
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🚬', signX, signY + 5);
        if (smokingAreaGroup.length > 0) {
          smokingAreaGroup.forEach(npc => {
            const nod = Math.sin(timeSec * 3.5 + npc.nodPhase) * 2;
            react(npc, npc.x, () => drawCharacter(npc.x, groundY + nod * 0.25, {
              facing: npc.facing, jacketColor: npc.jacketColor, accentColor: npc.accentColor,
              helmetColor: npc.helmetColor, pantsColor: npc.pantsColor, smoking: true, timeSec
            }));
          });
          if (smokingChatState.started && !smokingChatState.finished) {
            const speaker = smokingAreaGroup[smokingChatState.lineIdx];
            if (speaker) drawSpeechBubble(speaker.x, groundY - 110, speaker.text);
          }
        }
        if (nearbyId === 'bench_smoking') {
          drawNameTag(116, groundY - 46, 'Скамейка', true, gameState.isSitting ? '[E] Встать' : '[E] Сесть');
        }
      }

      function drawLocomotive(x, y) {
        ctx.fillStyle = '#15803d'; ctx.fillRect(x, y - 92, 235, 68);
        ctx.fillStyle = '#166534'; ctx.fillRect(x + 150, y - 122, 72, 34);
        ctx.fillStyle = '#facc15'; ctx.fillRect(x, y - 34, 235, 6);
        ctx.fillStyle = '#bae6fd'; ctx.fillRect(x + 162, y - 114, 24, 20); ctx.fillRect(x + 192, y - 114, 22, 20);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(x + 14, y - 24, 206, 16);
        for (const wx of [34, 72, 152, 190]) {
          ctx.beginPath(); ctx.arc(x + wx, y - 10, 12, 0, Math.PI * 2);
          ctx.fillStyle = '#1e293b'; ctx.fill(); ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.stroke();
        }
      }

      function drawWagon(x, y) {
        ctx.fillStyle = '#7c2d12'; ctx.fillRect(x, y - 82, 208, 58);
        ctx.strokeStyle = '#431407'; ctx.lineWidth = 2; ctx.strokeRect(x, y - 82, 208, 58);
        for (let rx = 24; rx < 200; rx += 32) { ctx.fillStyle = '#9a3412'; ctx.fillRect(x + rx, y - 80, 6, 54); }
        ctx.fillStyle = '#0f172a'; ctx.fillRect(x + 6, y - 24, 196, 14);
        for (const wx of [32, 62, 146, 176]) {
          ctx.beginPath(); ctx.arc(x + wx, y - 10, 11, 0, Math.PI * 2);
          ctx.fillStyle = '#1e293b'; ctx.fill(); ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.stroke();
        }
      }

      function drawDesk(x, y, withPc) {
        prop(x, y, 45, true, '#78350f', () => paintDesk(x, y, withPc));
      }
      function paintDesk(x, y, withPc) {
        ctx.fillStyle = '#78350f'; ctx.fillRect(x - 45, y - 48, 90, 10);
        ctx.fillStyle = '#451a03'; ctx.fillRect(x - 40, y - 38, 8, 38); ctx.fillRect(x + 32, y - 38, 8, 38);
        if (withPc) {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(x - 22, y - 82, 44, 30);
          ctx.fillStyle = '#38bdf8'; ctx.fillRect(x - 19, y - 79, 38, 24);
          ctx.fillStyle = '#334155'; ctx.fillRect(x - 5, y - 52, 10, 6);
        }
      }

      function drawPrinter(x, y) {
        ctx.fillStyle = '#475569'; ctx.fillRect(x - 24, y - 40, 48, 40);
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x - 20, y - 60, 40, 22);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(x - 12, y - 52, 24, 5);
        ctx.fillStyle = gameState.questStage === 2 ? '#fef08a' : '#ffffff'; ctx.fillRect(x - 10, y - 68, 20, 10);
      }

      function drawVendingMachine(x, y) {
        // Корпус
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(x - 28, y - 118, 56, 118);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4; ctx.strokeRect(x - 28, y - 118, 56, 118);
        // Верхняя панель с кнопками
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x - 22, y - 110, 44, 54);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(x - 2, y - 110, 4, 54);
        // Ниша выдачи
        ctx.fillStyle = '#1e293b'; ctx.fillRect(x - 18, y - 48, 36, 36);

        // Внешний рисунок кофейного зерна на передней части кофеаппарата
        ctx.save();
        ctx.translate(x - 11, y - 83);
        ctx.rotate(-0.35);
        // Основной овал зерна
        ctx.fillStyle = '#5c3317';
        ctx.beginPath();
        ctx.ellipse(0, 0, 9.5, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b1f14';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        // Светлый блик
        ctx.fillStyle = 'rgba(217, 155, 102, 0.38)';
        ctx.beginPath();
        ctx.ellipse(-3.5, -3.5, 2.8, 5.5, 0.25, 0, Math.PI * 2);
        ctx.fill();
        // Изогнутая S-образная бороздка по центру зерна
        ctx.strokeStyle = '#29150b';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -11.5);
        ctx.bezierCurveTo(-4.5, -4, 4.5, 4, 0, 11.5);
        ctx.stroke();
        ctx.restore();

        // Небольшое декоративное второе зёрнышко справа от синей полосы
        ctx.save();
        ctx.translate(x + 12, y - 83);
        ctx.rotate(0.32);
        ctx.fillStyle = '#6b3e26';
        ctx.beginPath();
        ctx.ellipse(0, 0, 7.5, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b1f14';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.strokeStyle = '#29150b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.bezierCurveTo(-3.5, -3, 3.5, 3, 0, 9);
        ctx.stroke();
        ctx.restore();
      }

      // --- ОТРИСОВКА ПЕРСОНАЖА (Иванна: work / civilian / towel) ---
      function drawCharacter(x, y, opts = {}) {
        if (reactionWalk) opts = { ...opts, walkPhase: reactionWalk };
        const {
          facing = 1, isPlayer = false, isBoss = false, isCrouched = false, walkPhase = 0,
          tool = null, drinksCount = 0, drinkingOffset = 0, smoking = false, timeSec = 0,
          jacketColor = '#4b5563', accentColor = '#dc2626', helmetColor = '#f8fafc', pantsColor = '#3f444c',
          isOffice = false, folderColor = null, playerOutfit = 'work',
          longHair = null, glasses = false, mustache = false
        } = opts;
        ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
        const swing = (isPlayer || walkPhase !== 0) ? Math.sin(walkPhase) * 6 : 0;
        const bob = (isPlayer || walkPhase !== 0) ? Math.abs(Math.cos(walkPhase)) * 2 : 0;
        const c = isCrouched ? 12 : 0;

        // Режим ПОЛОТЕНЦА (длинное розовое полотенце для душа)
        if (isPlayer && playerOutfit === 'towel') {
          ctx.fillStyle = '#f1c2a0';
          ctx.fillRect(-9 - swing * 0.4, -26 + c, 7, 24 - c);
          ctx.fillRect(2 + swing * 0.4, -26 + c, 7, 24 - c);
          ctx.fillStyle = '#e2b08d';
          ctx.fillRect(-10 - swing * 0.4, -3, 9, 3);
          ctx.fillRect(1 + swing * 0.4, -3, 9, 3);
          // Тело (кожа)
          ctx.fillStyle = '#f8d5b8';
          ctx.fillRect(-12, -64 + c - bob, 24, 40 - c * 0.25);
          // Длинное розовое полотенце
          ctx.fillStyle = '#f472b6';
          ctx.fillRect(-14, -58 + c - bob, 28, 44 - c * 0.35);
          ctx.strokeStyle = '#be185d'; ctx.lineWidth = 1.2;
          ctx.strokeRect(-14, -58 + c - bob, 28, 44 - c * 0.35);
          // Белая полоска внизу полотенца
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.fillRect(-13, -22 + c * 0.65 - bob, 26, 3);
          // Рыжие волосы
          ctx.fillStyle = '#c2410c';
          ctx.beginPath(); ctx.ellipse(-6, -74 + c - bob, 9, 14, -0.15, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(-14, -74 + c - bob, 10, 22);
          ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(0, -76 + c - bob, 11, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1e293b'; ctx.fillRect(3, -78 + c - bob, 2.5, 2.5);
          drawWet(playerWet, c, bob);
          ctx.restore();
          return;
        }

        // Режим ГРАЖДАНСКОГО (кремовая куртка, чёрная шапка с ушками, чёрный рюкзак)
        if (isPlayer && playerOutfit === 'civilian') {
          // Чёрный рюкзак за плечами
          ctx.fillStyle = '#111827';
          ctx.strokeStyle = '#374151'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.roundRect(-22, -60 + c - bob, 11, 28, 4); ctx.fill(); ctx.stroke();
          // Ноги / ботинки
          ctx.fillStyle = '#334155';
          ctx.fillRect(-10 - swing * 0.4, -30 + c, 8, 26 - c);
          ctx.fillRect(2 + swing * 0.4, -30 + c, 8, 26 - c);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(-11 - swing * 0.4, -5, 11, 5);
          ctx.fillRect(1 + swing * 0.4, -5, 11, 5);
          // Кремовая куртка
          ctx.fillStyle = '#f5ead6';
          ctx.fillRect(-14, -64 + c - bob, 28, 36);
          ctx.strokeStyle = '#a89271'; ctx.lineWidth = 1; ctx.strokeRect(-14, -64 + c - bob, 28, 36);
          // Меховая опушка капюшона
          ctx.fillStyle = '#d6c3a5';
          ctx.fillRect(-15, -67 + c - bob, 30, 6);
          // Рыжие волосы
          ctx.fillStyle = '#c2410c';
          ctx.beginPath(); ctx.ellipse(-6, -74 + c - bob, 9, 14, -0.15, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(-14, -74 + c - bob, 10, 22);
          // Лицо
          ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(0, -76 + c - bob, 11, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1e293b'; ctx.fillRect(3, -78 + c - bob, 2.5, 2.5);
          // Чёрная вязаная шапка с ушками/помпонами
          ctx.fillStyle = '#1e293b';
          ctx.beginPath(); ctx.arc(0, -82 + c - bob, 12, Math.PI, 0); ctx.fill();
          ctx.fillRect(-12, -83 + c - bob, 24, 5);
          ctx.beginPath(); ctx.arc(-9, -91 + c - bob, 4.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(9, -91 + c - bob, 4.2, 0, Math.PI * 2); ctx.fill();
          if (drinksCount > 0) {
            ctx.fillStyle = '#f8fafc'; ctx.fillRect(12 - drinkingOffset * 6, -54 + c - bob - drinkingOffset * 20, 9, 12);
            ctx.fillStyle = '#78350f'; ctx.fillRect(12 - drinkingOffset * 6, -50 + c - bob - drinkingOffset * 20, 9, 4);
          }
          drawWet(playerWet, c, bob);
          ctx.restore();
          return;
        }

        // Обычный режим / РАБОЧАЯ РОБА (стилизована под фото для Иванны)
        const robe = isPlayer || opts.workRobe;
        ctx.fillStyle = pantsColor;
        ctx.fillRect(-10 - swing * 0.4, -30 + c, 8, 26 - c);
        ctx.fillRect(2 + swing * 0.4, -30 + c, 8, 26 - c);
        if (robe) {
          // Чёрные наколенники и белые светоотражающие полосы на штанинах
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-10 - swing * 0.4, -22 + c * 0.5, 8, Math.max(2, 6 - c * 0.25));
          ctx.fillRect(2 + swing * 0.4, -22 + c * 0.5, 8, Math.max(2, 6 - c * 0.25));
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(-10 - swing * 0.4, -12, 8, 3);
          ctx.fillRect(2 + swing * 0.4, -12, 8, 3);
        }
        ctx.fillStyle = '#111827';
        ctx.fillRect(-11 - swing * 0.4, -5, 11, 5);
        ctx.fillRect(1 + swing * 0.4, -5, 11, 5);
        ctx.fillStyle = jacketColor;
        ctx.fillRect(-14, -64 + c - bob, 28, 36);
        ctx.fillStyle = accentColor;
        ctx.fillRect(-14, -64 + c - bob, 6, 18); ctx.fillRect(8, -64 + c - bob, 6, 18);
        if (robe) {
          // Красный воротник, белая СОП на рукаве и флажок Украины
          ctx.fillStyle = '#dc2626'; ctx.fillRect(-12, -66 + c - bob, 24, 4);
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(-14, -46 + c - bob, 28, 3.5);
          ctx.fillStyle = '#0057b7'; ctx.fillRect(-2, -58 + c - bob, 8, 3);
          ctx.fillStyle = '#ffd700'; ctx.fillRect(-2, -55 + c - bob, 8, 3);
        }
        if (tool === 'wrench') {
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(10, -48 + c); ctx.lineTo(24, -42 + c); ctx.stroke();
        } else if (tool === 'welder') {
          ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(10, -48 + c); ctx.lineTo(26, -38 + c); ctx.stroke();
        }
        if (longHair) {
          ctx.fillStyle = longHair;
          ctx.beginPath(); ctx.ellipse(-4, -73 + c - bob, 10, 13, -0.1, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(-13, -74 + c - bob, 8, 17);
        }
        if (isPlayer) {
          ctx.fillStyle = '#c2410c';
          ctx.beginPath(); ctx.ellipse(-6, -74 + c - bob, 9, 14, -0.15, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(-14, -74 + c - bob, 10, 22);
        }
        ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(0, -76 + c - bob, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1e293b'; ctx.fillRect(3, -78 + c - bob, 2.5, 2.5);
        if (glasses) {
          ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.2;
          ctx.strokeRect(1, -80 + c - bob, 7, 5);
          ctx.beginPath(); ctx.moveTo(1, -78 + c - bob); ctx.lineTo(-6, -77 + c - bob); ctx.stroke();
        }
        if (mustache) { ctx.fillStyle = '#6b4f3a'; ctx.fillRect(4, -72 + c - bob, 6, 1.6); }
        if (smoking) {
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(8, -73 + c - bob, 8, 2.5);
          ctx.fillStyle = '#f97316'; ctx.fillRect(15, -73 + c - bob, 2, 2.5);
          const puff = (timeSec * 1.4 + x * 0.03) % 1;
          ctx.fillStyle = 'rgba(226,232,240,' + Math.max(0, 0.55 - puff * 0.5) + ')';
          ctx.beginPath(); ctx.arc(17 + puff * 6, -76 + c - bob - puff * 18, 2.5 + puff * 3.5, 0, Math.PI * 2); ctx.fill();
        }
        if (isBoss) { ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5; ctx.strokeRect(1, -80 + c - bob, 8, 5); }
        if (!isOffice && helmetColor) {
          ctx.fillStyle = helmetColor;
          ctx.beginPath(); ctx.arc(0, -82 + c - bob, 12.5, Math.PI, 0); ctx.fill();
          ctx.fillRect(-13, -83 + c - bob, 28, 3.5);
          if (robe) drawMetinvestEmblem(ctx, 5, -89 + c - bob, 4.2);
        }
        if (drinksCount > 0) {
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(12 - drinkingOffset * 6, -54 + c - bob - drinkingOffset * 20, 9, 12);
          ctx.fillStyle = '#78350f'; ctx.fillRect(12 - drinkingOffset * 6, -50 + c - bob - drinkingOffset * 20, 9, 4);
        }
        if (folderColor) {
          ctx.fillStyle = folderColor; ctx.fillRect(10, -54 + c - bob, 11, 15);
          ctx.strokeStyle = '#334155'; ctx.lineWidth = 1; ctx.strokeRect(10, -54 + c - bob, 11, 15);
        }
        drawWet(isPlayer ? playerWet : (raining() && isOutdoor(gameState.scene) && !smoking ? 0.8 : 0), c, bob);
        ctx.restore();
      }

      function drawSboCharacter(npc, groundY) {
        if (npc.alpha <= 0.02) return;
        ctx.save(); ctx.globalAlpha = npc.alpha;
        if (npc.outfit === 'towel') {
          ctx.translate(npc.x, groundY); ctx.scale(npc.facing, 1);
          const swing = npc.walkPhase !== 0 ? Math.sin(npc.walkPhase) * 5.5 : 0;
          const bob = npc.walkPhase !== 0 ? Math.abs(Math.cos(npc.walkPhase)) * 1.8 : 0;
          ctx.fillStyle = '#f1c2a0'; ctx.fillRect(-9 - swing * 0.4, -26, 7, 24); ctx.fillRect(2 + swing * 0.4, -26, 7, 24);
          ctx.fillStyle = '#e2b08d'; ctx.fillRect(-10 - swing * 0.4, -3, 9, 3); ctx.fillRect(1 + swing * 0.4, -3, 9, 3);
          ctx.fillStyle = '#f8d5b8'; ctx.fillRect(-12, -62 - bob, 24, 38);
          ctx.fillStyle = npc.towelColor;
          if (npc.isWomen) {
            ctx.fillRect(-13, -58 - bob, 26, 36);
            ctx.strokeStyle = 'rgba(15,23,42,0.18)'; ctx.lineWidth = 1; ctx.strokeRect(-13, -58 - bob, 26, 36);
          } else {
            ctx.fillRect(-13, -40 - bob, 26, 18);
            ctx.strokeStyle = 'rgba(15,23,42,0.18)'; ctx.lineWidth = 1; ctx.strokeRect(-13, -40 - bob, 26, 18);
          }
          if (npc.isWomen) {
            ctx.fillStyle = npc.hairColor;
            ctx.beginPath(); ctx.ellipse(-4, -73 - bob, 8, 12, -0.15, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(0, -75 - bob, 10.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = npc.hairColor; ctx.beginPath(); ctx.arc(0, -79 - bob, 10.5, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#1e293b'; ctx.fillRect(3, -77 - bob, 2.3, 2.3);
        } else if (npc.outfit === 'home') {
          drawCharacter(npc.x, groundY, {
            facing: npc.facing, walkPhase: npc.walkPhase,
            jacketColor: npc.homeJacket, accentColor: npc.homeAccent, pantsColor: npc.homePants, isOffice: true
          });
        } else {
          drawCharacter(npc.x, groundY, {
            facing: npc.facing, walkPhase: npc.walkPhase,
            jacketColor: npc.workJacket, accentColor: npc.workAccent, pantsColor: npc.workPants, helmetColor: npc.helmetColor, isOffice: false
          });
        }
        ctx.restore();
        if (npc.state === 'undressing') drawProgressBar(npc.x, groundY - 108, npc.progress, 'Раздевается...');
        else if (npc.state === 'dressing') drawProgressBar(npc.x, groundY - 108, npc.progress, 'Одевается...');
        else if (npc.state === 'showering') drawProgressBar(npc.x, groundY - 104, npc.progress, 'Купается...');
      }

