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

      const LOCO_NAME = '2ТЭ10', emblem = new Image();
      emblem.src = 'data:image/png;base64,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';
      function drawLocomotive(x, y) {
        ctx.fillStyle = '#15803d'; ctx.fillRect(x, y - 92, 235, 68);
        ctx.fillStyle = '#166534'; ctx.fillRect(x + 150, y - 122, 72, 34);
        ctx.fillStyle = '#facc15'; ctx.fillRect(x, y - 34, 235, 6);
        ctx.fillStyle = '#bae6fd'; ctx.fillRect(x + 162, y - 114, 24, 20); ctx.fillRect(x + 192, y - 114, 22, 20);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(x + 14, y - 24, 206, 16);
        ctx.save(); ctx.shadowColor = '#fff'; ctx.shadowBlur = 5;
        if (emblem.complete) ctx.drawImage(emblem, x + 14, y - 86, 46, 46);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 26px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(LOCO_NAME, x + 108, y - 53); ctx.restore();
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
      // --- ГЕРОИНЯ (вид сбоку, «вариант А») ---
      // Координаты взяты с эскиза: 5.2 точки эскиза = 1 точка игры, (1143, 582) — точка под ногами
      const IV_INK = '#1a1d2b';
      function ivShape(d, fill, width = 4) {
        const p = new Path2D(d);
        ctx.fillStyle = fill; ctx.fill(p);
        if (width) { ctx.strokeStyle = IV_INK; ctx.lineWidth = width; ctx.stroke(p); }
        return p;
      }
      function ivLine(d, color, width) {
        ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(new Path2D(d));
      }
      function ivBegin(dy) {
        ctx.save();
        ctx.scale(1 / 5.2, 1 / 5.2); ctx.translate(-1143, -582 + dy * 5.2);
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      }

      // Волосы за спиной (рисуются до тела)
      function ivHairBack() {
        ivShape('M1100 168 C1068 180 1072 215 1076 230 C1058 248 1060 272 1070 290 C1054 318 1056 342 1074 364 C1084 346 1104 352 1112 336 C1132 322 1128 290 1122 275 L1140 170 Z', '#d29a62');
        ivLine('M1086 200 C1072 225 1096 250 1080 275 C1066 300 1090 318 1075 340', '#f2cc8c', 5);
        ivLine('M1108 215 C1094 245 1116 268 1100 295 C1090 312 1100 325 1096 338', '#a9713f', 4);
      }

      // Лицо, волосы спереди
      function ivHead() {
        ivShape('M1142 248 L1140 264 L1160 264 L1160 244 Z', '#eeb996', 0);
        ivShape('M1112 165 L1192 165 C1198 176 1192 190 1196 196 L1203 207 L1193 212 C1196 220 1192 224 1194 228 C1190 242 1176 249 1160 247 C1135 244 1115 225 1112 200 Z', '#fad9c0');
        ctx.fillStyle = 'rgba(240,128,128,0.45)';
        ctx.beginPath(); ctx.ellipse(1165, 215, 9, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6b3f22';
        ctx.beginPath(); ctx.ellipse(1171, 192, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(1171, 186, 4, 4);
        ivLine('M1159 187 Q1170 178 1183 189', IV_INK, 4.5);
        ivLine('M1176 227 Q1184 232 1192 226', '#b4534a', 5);
        ctx.fillStyle = '#7c3a2a'; ctx.beginPath(); ctx.arc(1183, 214, 2.5, 0, Math.PI * 2); ctx.fill();
        // Прядь у щеки и ухо
        ivShape('M1094 170 C1084 200 1090 225 1108 245 C1096 265 1108 280 1122 285 C1112 300 1120 312 1134 314 C1146 295 1132 280 1140 262 C1150 240 1132 215 1134 190 L1150 170 Z', '#d29a62');
        ivLine('M1108 180 C1098 205 1128 228 1120 252 C1112 270 1134 282 1128 300', '#f2cc8c', 5);
        ivShape('M1122 196 C1136 194 1136 218 1122 218 C1108 218 1108 196 1122 196 Z', '#fad9c0', 2.5);
        ivLine('M1124 201 Q1130 207 1122 212', '#e0a58c', 3);
        ivLine('M1130 176 C1135 205 1140 228 1158 246', IV_INK, 3);
      }

      // Белая каска с эмблемой и ремешком
      function ivHelmet() {
        ivShape('M1076 158 C1076 112 1100 92 1140 92 C1184 92 1205 120 1205 160 Z', '#f8fafc');
        ivShape('M1080 154 C1081 118 1097 101 1122 96 C1104 112 1097 132 1096 154 Z', '#d7dee8', 0);
        ivLine('M1125 98 Q1158 96 1183 108', IV_INK, 2.5);
        ivShape('M1073 159 Q1150 150 1223 163 L1221 173 Q1150 168 1074 173 Z', '#f1f5f9');
        ivShape('M1120 160 L1150 160 L1150 175 L1120 175 Z', '#94a3b8', 2.5);
        ctx.fillStyle = IV_INK; ctx.beginPath(); ctx.arc(1135, 168, 4, 0, Math.PI * 2); ctx.fill();
        drawMetinvestEmblem(ctx, 1167, 130, 22);
      }

      // Всё тело в рабочей робе; wet — насколько промокла
      function drawIvannaWork(swing, bob, c, wet) {
        const shade = d => { if (wet >= 0.05) { ctx.fillStyle = 'rgba(8,20,45,' + 0.34 * wet + ')'; ctx.fill(new Path2D(d)); } };
        ivBegin(c - bob); ivHairBack(); ctx.restore();

        // Ноги: при приседе укорачиваются, стопы остаются на земле
        const leg = (dx, back) => {
          ctx.save();
          ctx.translate(dx, 0); ctx.scale(1, (30 - c) / 30); ivBegin(0);
          const pants = 'M1107 420 L1167 420 L1165 545 L1108 545 Z';
          ivShape(pants, back ? '#3b3f48' : '#50545e');
          ivShape('M1109 456 L1166 456 L1165 500 L1109 500 Z', '#22252e', 2);
          ivLine('M1130 478 L1158 478 M1130 490 L1158 490', '#50545e', 3);
          ivShape('M1108 522 L1165 522 L1165 536 L1108 536 Z', '#e2e8f0', 2);
          shade(pants);
          const boot = 'M1106 545 L1163 545 L1168 556 Q1186 560 1186 570 L1186 582 L1105 582 Z';
          ivShape(boot, '#2a2d36');
          ivShape('M1105 572 L1186 572 L1186 582 L1105 582 Z', '#101218', 0);
          ivLine('M1148 553 L1160 558 M1153 563 L1165 567', '#8b909c', 4);
          ctx.restore(); ctx.restore();
        };
        leg(-swing * 0.8, true);
        leg(swing * 0.8 + 0.6, false);

        ivBegin(c - bob);
        const jacket = 'M1095 256 Q1138 240 1180 255 C1192 300 1190 330 1184 355 L1195 435 L1090 435 L1096 355 C1088 320 1090 290 1095 256 Z';
        ivShape(jacket, '#62666f');
        ivShape('M1097 262 L1114 257 L1114 350 L1098 350 Z M1097 376 L1114 376 L1103 425 L1092 425 Z', '#c8142f', 0);
        ivShape('M1158 270 L1180 270 L1180 286 L1158 286 Z', '#f8fafc', 2);
        ivLine('M1163 278 L1175 278', '#c8142f', 4);
        ivShape('M1160 297 L1183 297 L1185 345 L1160 345 Z M1160 385 L1185 385 L1187 424 L1160 424 Z', '#777c86', 2.5);
        ivShape('M1093 347 L1189 347 L1190 360 L1092 360 Z', '#e2e8f0', 2);
        ivLine('M1094 374 L1188 374', '#4a4e57', 7);
        ivShape('M1138 256 L1178 252 L1181 268 L1162 264 Z', '#c8142f', 2.5);
        shade(jacket);
        ivHead();

        // Рука
        ctx.save(); ctx.translate(1145, 280); ctx.rotate(-swing * 0.025); ctx.translate(-1145, -280);
        const sleeve = 'M1126 272 Q1145 256 1164 272 L1162 398 L1128 398 Z';
        ivShape(sleeve, '#62666f');
        ivShape('M1129 280 L1139 272 L1139 342 L1128 342 Z M1129 366 L1139 366 L1137 380 L1129 380 Z', '#c8142f', 0);
        ivShape('M1140 288 L1161 288 L1161 310 L1150 322 L1140 310 Z', '#c8142f', 2);
        ivLine('M1145 300 L1157 300', '#ffffff', 4);
        ivShape('M1127 345 L1163 345 L1162 360 L1128 360 Z', '#e2e8f0', 2);
        ivShape('M1127 380 L1163 380 L1163 397 L1127 397 Z', '#4a4e57', 3);
        ctx.fillStyle = IV_INK; ctx.beginPath(); ctx.arc(1154, 389, 3.5, 0, Math.PI * 2); ctx.fill();
        ivShape('M1133 397 L1157 397 C1162 412 1157 428 1146 429 C1134 429 1130 414 1133 397 Z', '#fad9c0', 3);
        ivLine('M1141 414 L1141 425 M1149 414 L1149 425', '#d9a184', 2.5);
        shade(sleeve);
        ctx.restore();

        ivHelmet();
        if (wet >= 0.05) {
          const t = Date.now() * 0.001;
          ctx.fillStyle = 'rgba(224,242,254,' + 0.75 * wet + ')';
          for (let i = 0; i < 6; i++) {
            const p = (t * 1.3 + i * 0.27) % 1;
            ctx.fillRect([1085, 1200, 1105, 1175, 1130, 1095][i], 200 + i * 45 + p * 90, 8, 14);
          }
        }
        ctx.restore();
      }

      // Голова героини без каски для гражданской одежды и полотенца
      function drawIvannaHead(c, bob) {
        ivBegin(c - bob); ivHairBack(); ivHead();
        ivShape('M1092 195 C1085 135 1110 118 1145 118 C1180 118 1197 140 1192 175 C1165 160 1140 165 1125 180 C1110 190 1100 195 1092 195 Z', '#d29a62');
        ctx.restore();
      }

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
          drawIvannaHead(c, bob);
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
          drawIvannaHead(c, bob);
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

        // РАБОЧАЯ РОБА героини
        if (isPlayer && playerOutfit === 'work') {
          drawIvannaWork(swing, bob, c, playerWet);
          if (drinksCount > 0) {
            ctx.fillStyle = '#f8fafc'; ctx.fillRect(8 - drinkingOffset * 4, -54 + c - bob - drinkingOffset * 20, 9, 12);
            ctx.fillStyle = '#78350f'; ctx.fillRect(8 - drinkingOffset * 4, -50 + c - bob - drinkingOffset * 20, 9, 4);
          }
          ctx.restore();
          return;
        }

        // Обычный режим / РАБОЧАЯ РОБА остальных
        const robe = opts.workRobe;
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
        drawWet((raining() && isOutdoor(gameState.scene) && !smoking ? 0.8 : 0), c, bob);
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

