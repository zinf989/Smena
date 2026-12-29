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

      // Табличка на стене рядом с ёлкой
      function drawTreeSign(x, y) {
        ctx.save();
        ctx.fillStyle = '#991b1b'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(x - 48, y - 24, 96, 46, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef3c7'; ctx.font = 'bold 12px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('С Новым', x, y - 5); ctx.fillText('годом!', x, y + 12);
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

      // ёлка после огня или взрыва
      function drawRuinedTree(x, groundY, timeSec) {
        const age = Date.now() - tree.ruinAt;
        if (tree.ruined === 'blown') {
          ctx.save(); ctx.translate(x, groundY);
          ctx.fillStyle = 'rgba(12,10,9,0.55)'; ctx.beginPath(); ctx.ellipse(0, 1, 70, 9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#4a2f18'; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-8, -22); ctx.lineTo(-3, -16); ctx.lineTo(1, -28); ctx.lineTo(5, -18); ctx.lineTo(9, -24); ctx.lineTo(9, 0); ctx.fill();
          for (let i = 0; i < 26; i++) { // обломки веток и игрушки вокруг
            const px = ((i * 73) % 180) - 90, py = -((i * 29) % 7);
            ctx.save(); ctx.translate(px, py); ctx.rotate(((i * 47) % 60 - 30) / 40);
            ctx.fillStyle = i % 3 ? '#14532d' : '#166534'; ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(0, -7); ctx.lineTo(12, 0); ctx.fill();
            ctx.restore();
            if (i % 4 === 0) { ctx.fillStyle = i % 8 ? '#dc2626' : '#e2e8f0'; ctx.beginPath(); ctx.arc(px + 8, -3, 3, 0, Math.PI * 2); ctx.fill(); }
          }
          ctx.fillStyle = '#eab308'; ctx.beginPath(); ctx.arc(58, -4, 5, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          return;
        }
        const k = Math.min(1, age / TREE_BURN_MS);
        ctx.save(); ctx.translate(x, groundY);
        // обугленный остов
        ctx.fillStyle = 'rgba(12,10,9,0.5)'; ctx.beginPath(); ctx.ellipse(0, 1, 50, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#17120f'; ctx.lineCap = 'round';
        ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -170); ctx.stroke();
        ctx.lineWidth = 3;
        [[-20, 40], [-46, 34], [-74, 28], [-102, 23], [-130, 17], [-154, 10]].forEach(([y, w]) => {
          ctx.beginPath(); ctx.moveTo(-w, y + 6); ctx.quadraticCurveTo(-w * 0.4, y - 8, 0, y - 12);
          ctx.quadraticCurveTo(w * 0.4, y - 8, w, y + 3); ctx.stroke();
        });
        ctx.restore();
        if (k >= 1) return;
        ctx.save(); ctx.globalAlpha = 1 - k; drawChristmasTree(x, groundY, timeSec); ctx.restore();
        // пламя и дым
        const art = moloArt(), power = Math.min(1, age / 500) * Math.min(1, (1 - k) * 3);
        ctx.save();
        for (let i = 0; i < 6; i++) {
          const q = (timeSec * 0.7 + i / 6) % 1;
          moloBlob(art.smoke, x + Math.sin(i * 4 + q * 5) * 18, groundY - 130 - q * 110, 30 + q * 50, 30 + q * 50, (1 - q) * 0.8 * power);
        }
        ctx.globalCompositeOperation = 'lighter';
        moloBlob(art.glow, x, groundY - 90, 200, 240, 0.5 * power);
        for (let i = 0; i < 16; i++) {
          const y = groundY - 10 - (i * 53) % 165, spread = 40 * (1 - (groundY - y) / 200);
          const fx = x + Math.sin(i * 2.7) * spread, h = (22 + Math.sin(timeSec * 13 + i * 2) * 9) * power;
          ctx.fillStyle = 'rgba(234,88,12,0.75)'; moloTongue(fx, y, 8 * power, h, Math.sin(timeSec * 8 + i) * 5);
          ctx.fillStyle = 'rgba(253,224,71,0.7)'; moloTongue(fx, y, 4 * power, h * 0.55, Math.sin(timeSec * 11 + i) * 3);
        }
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
        if (ofScene()) { ofPaintDesk(x, y); return; }
        const inMasterRoom = gameState.scene === 'room_master';
        ctx.fillStyle = '#78350f'; ctx.fillRect(x - 45, y - 48, 90, 10);
        ctx.fillStyle = '#451a03'; ctx.fillRect(x - 40, y - 38, 8, 38); ctx.fillRect(x + 32, y - 38, 8, 38);
        if (withPc) {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(x - 22, y - 82, 44, 30);
          ctx.fillStyle = '#38bdf8'; ctx.fillRect(x - 19, y - 79, 38, 24);
          ctx.fillStyle = '#334155'; ctx.fillRect(x - 5, y - 52, 10, 6);
        }
        if (inMasterRoom) mrDeskItems(x, y);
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

      // --- СПЕЦОДЕЖДА И КАСКИ (общие для всех работников) ---
      const WW = { base: '#3f444c', dark: '#2a2e35', light: '#525963', red: '#dc2626', refl: '#e5e7eb', black: '#111827' };
      const wwRect = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
      // какая каска: 'red' | 'white' | null (жёлтые, оранжевые и т.д. рисуются по-старому)
      const hardHatKind = color => color === '#dc2626' ? 'red' : color === '#f8fafc' || color === '#e2e8f0' ? 'white' : null;

      // Брюки, наколенники, светоотражатели, ботинки
      function drawWorkLegs(swing, c) {
        ctx.fillStyle = 'rgba(2,6,23,0.25)';
        ctx.beginPath(); ctx.ellipse(0, 0, 14 + Math.abs(swing) * 0.6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
        [-10 - swing * 0.4, 2 + swing * 0.4].forEach(x => {
          wwRect(x, -30 + c, 8, 26 - c, WW.base);
          wwRect(x, -30 + c, 2, 26 - c, WW.dark);
          wwRect(x, -23 + c * 0.5, 8, Math.max(2.5, 8 - c * 0.3), WW.black);
          wwRect(x, -11, 8, 3, WW.refl);
          ctx.fillStyle = WW.black; ctx.beginPath(); ctx.roundRect(x - 1, -5.5, 11, 5.5, [2, 3, 1, 1]); ctx.fill();
          wwRect(x - 1, -1.2, 11, 1.2, '#020617');
        });
      }

      // --- ХОДЬБА: ноги с коленями и руки с локтями ---
      function drawGaitLimb(color, w, ...p) {
        ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p[0], p[1]);
        for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
        ctx.stroke();
      }
      const gaitBetween = (ax, ay, bx, by, k) => [ax + (bx - ax) * k, ay + (by - ay) * k];

      // o: color, boot (цвет ботинка или null — босая), skin, uniform, far (дальняя нога)
      function drawGaitLeg(ph, bob, o) {
        const a = Math.sin(ph) * 0.45, b = a - 0.08 - Math.max(0, Math.cos(ph)) * 0.9;
        const hx = o.far ? -1.5 : 1.5, hy = -31 - bob;
        const kx = hx + Math.sin(a) * 14, ky = hy + Math.cos(a) * 14, fx = kx + Math.sin(b) * 14, fy = ky + Math.cos(b) * 14;
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        drawGaitLimb(o.color, 7.5, hx, hy, kx, ky, fx, fy);
        if (o.uniform) {
          drawGaitLimb(WW.black, 7.8, ...gaitBetween(hx, hy, kx, ky, 0.75), kx, ky, ...gaitBetween(kx, ky, fx, fy, 0.25));
          ctx.lineCap = 'butt';
          drawGaitLimb(WW.refl, 7.8, ...gaitBetween(kx, ky, fx, fy, 0.6), ...gaitBetween(kx, ky, fx, fy, 0.8));
        }
        if (o.far) drawGaitLimb('rgba(2,6,23,0.22)', 7.5, hx, hy, kx, ky, fx, fy);
        if (o.denim) drawGaitLimb('rgba(191,219,254,0.3)', 1.2, hx + 1, hy, kx + 1.5, ky, fx + 1, fy - 2);
        if (o.sneaker) drawSneaker(ctx, fx - 4, fy - 2);
        else { ctx.fillStyle = o.boot || o.color; ctx.beginPath(); ctx.roundRect(fx - 4, fy - 1.5, 11, o.boot ? 5 : 4, 2); ctx.fill(); }
        ctx.restore();
      }

      // o: color, uniform, far, hold (рука держит предмет), skin
      function drawGaitArm(ph, sy, o) {
        const a = o.hold ? 0.35 : -Math.sin(ph) * 0.55;
        const b = o.hold ? 1.55 : a + 0.3 + Math.max(0, -Math.sin(ph)) * 0.35;
        const sx = o.far ? -2 : 0, ex = sx + Math.sin(a) * 13, ey = sy + Math.cos(a) * 13;
        const hx = ex + Math.sin(b) * 11, hy = ey + Math.cos(b) * 11;
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        drawGaitLimb(o.uniform ? WW.dark : o.color === '#f8d5b8' ? '#e2b08d' : 'rgba(2,6,23,0.45)', 7.5, sx, sy, ex, ey, hx, hy); // контур
        drawGaitLimb(o.color, 6, sx, sy, ex, ey, hx, hy);
        if (o.rim) {                                                             // блик на рукаве и манжета
          drawGaitLimb('#4b5563', 1, sx + 1.5, sy, ex + 1.5, ey, hx, hy);
          drawGaitLimb('#14161b', 7, ...gaitBetween(ex, ey, hx, hy, 0.65), ...gaitBetween(ex, ey, hx, hy, 0.75));
        }
        if (o.uniform) {
          drawGaitLimb(WW.red, 2.2, ...gaitBetween(sx, sy, ex, ey, 0.15), ...gaitBetween(sx, sy, ex, ey, 0.6));
          ctx.lineCap = 'butt';
          drawGaitLimb(WW.refl, 6.2, ...gaitBetween(sx, sy, ex, ey, 0.7), ex, ey, ...gaitBetween(ex, ey, hx, hy, 0.2));
        }
        if (o.far) drawGaitLimb('rgba(2,6,23,0.25)', 6, sx, sy, ex, ey, hx, hy);
        ctx.fillStyle = o.skin || '#f8d5b8'; ctx.beginPath(); ctx.arc(hx, hy, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // --- ГЕРОИНЯ В ГРАЖДАНСКОМ: волосы, рюкзак, кеды, худи, джинсы ---
      const HERO = { hair: '#d98e45', hairDark: '#9c5524', hairMid: '#bf7233', hairLite: '#f7c77e', hoodie: '#23262d', jeans: '#41699b', jeansDark: '#2b4a73' };
      // path: [начало, затем четвёрки/шестёрки кривых Безье]
      function heroShape(c, color, p) {
        c.fillStyle = color; c.beginPath(); c.moveTo(p[0], p[1]);
        for (let i = 2; i < p.length; i += 6) c.bezierCurveTo(...p.slice(i, i + 6));
        c.closePath(); c.fill();
      }
      function heroStroke(c, color, w, x1, y1, cx1, cy1, cx2, cy2, x2, y2) {
        c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1);
        c.bezierCurveTo(cx1, cy1, cx2, cy2, x2, y2); c.stroke();
      }
      function drawSneaker(c, x, y) {
        heroShape(c, '#1c1f26', [x, y + 4, x, y, x + 1, y - 1, x + 4, y, x + 6, y + 2, x + 11, y + 1, x + 11, y + 4, x + 8, y + 4, x + 3, y + 4, x, y + 4]);
        c.fillStyle = '#f8fafc'; c.fillRect(x, y + 3.6, 11.4, 1.7);                     // подошва
        c.beginPath(); c.ellipse(x + 9.4, y + 3, 2, 1.6, 0, 0, Math.PI * 2); c.fill(); // белый носок
        heroStroke(c, '#f8fafc', 0.7, x + 3.5, y + 0.6, x + 5, y + 1.6, x + 5, y + 0.6, x + 7, y + 2);
      }
      // волосы за спиной (dy — смещение, sway — покачивание)
      function drawHeroHairBack(c, dy, sway) {
        const shift = p => p.map((v, i) => i % 2 ? v + dy : v);
        heroShape(c, HERO.hairDark, shift([2, -86, -12, -92, -17, -76, -13, -68, -20 - sway, -60, -12 - sway, -56, -17 - sway, -47, -10 - sway, -52, -8, -44, -3, -50, -7, -56, 2, -62, 2, -70]));
        heroShape(c, HERO.hair, shift([0, -85, -11, -89, -14, -76, -11, -69, -17 - sway, -61, -9 - sway, -58, -13 - sway, -50, -7, -54, -3, -60, -5, -65, -2, -70, 0, -78, 0, -85]));
        heroStroke(c, HERO.hairLite, 1.3, -9, -76 + dy, -13, -68 + dy, -6 - sway, -63 + dy, -11 - sway, -55 + dy);
        heroStroke(c, HERO.hairMid, 1.2, -5, -72 + dy, -9, -65 + dy, -2, -59 + dy, -7 - sway, -49 + dy);
      }
      // волосы сверху и прядь спереди (глаза не закрывают)
      function drawHeroHairFront(c, dy) {
        const shift = p => p.map((v, i) => i % 2 ? v + dy : v);
        heroShape(c, HERO.hair, shift([-10, -68, -16, -82, -9, -90, 1, -89, 9, -89, 13, -83, 11.5, -77, 9, -81, 6, -84, 3, -85, 1, -81, -4, -80, -6, -78, -8, -74, -5, -70, -10, -68]));
        heroShape(c, HERO.hair, shift([8, -84, 14, -80, 10, -72, 13, -66, 16, -60, 9, -58, 12, -51, 7, -54, 8, -60, 10, -64, 6, -70, 11, -75, 8, -84]));
        heroStroke(c, HERO.hairLite, 1.3, -8, -81 + dy, -5, -88 + dy, 2, -88 + dy, 7, -85 + dy);
        heroStroke(c, HERO.hairLite, 1, 10, -79 + dy, 9, -71 + dy, 14, -66 + dy, 10, -58 + dy);
        heroStroke(c, HERO.hairMid, 0.9, 3, -87 + dy, 0, -83 + dy, -8, -83 + dy, -9, -73 + dy);
      }
      function drawHeroBackpack(c, dy) {
        const box = (x, y, w, h, color, r) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y + dy, w, h, r); c.fill(); };
        c.strokeStyle = '#111318'; c.lineWidth = 2; c.beginPath(); c.arc(-15, -61 + dy, 4, Math.PI, 0); c.stroke(); // ручка
        box(-24, -61, 17, 31, '#171a21', [8, 4, 4, 6]);
        box(-23, -59, 4, 26, '#2c313c', 3);                                              // объём
        box(-22, -45, 11, 13, '#252a34', 3);                                             // карман
        heroStroke(c, '#94a3b8', 0.8, -21, -42 + dy, -18, -44 + dy, -15, -44 + dy, -12, -42 + dy);
        heroStroke(c, '#64748b', 0.8, -22, -52 + dy, -18, -57 + dy, -13, -57 + dy, -9, -53 + dy);
        heroStroke(c, '#07090d', 1, -22, -48 + dy, -17, -46 + dy, -14, -50 + dy, -10, -49 + dy);
      }

      function drawPlayer(ctx, x, y, direction, isWalking, frame, o = {}) {
        const { c = 0, lean = 0, drink = null } = o;
        const bob = isWalking ? Math.abs(Math.cos(frame)) * 2 : 0, d = c - bob;
        const sway = isWalking ? Math.sin(frame) * 1.5 : 0;
        const holding = drink !== null;
        const sleeve = { color: HERO.hoodie, rim: true };
        ctx.save(); ctx.translate(x, y); ctx.scale(direction, 1); ctx.lineCap = 'round';
        ctx.fillStyle = 'rgba(2,6,23,0.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 2.3, 0, 0, Math.PI * 2); ctx.fill();

        ctx.save(); torsoTwist(lean);
        drawHeroHairBack(ctx, d, sway);
        drawHeroBackpack(ctx, d);
        if (isWalking) drawGaitArm(frame + Math.PI, -57 + d, { ...sleeve, far: true });
        ctx.restore();

        if (isWalking) {
          [frame + Math.PI, frame].forEach((p, i) => drawGaitLeg(p, bob, { color: i ? HERO.jeans : HERO.jeansDark, far: !i, denim: true, sneaker: true }));
        } else {
          const g = ctx.createLinearGradient(-9, 0, 10, 0);
          g.addColorStop(0, HERO.jeansDark); g.addColorStop(0.35, '#5580b3'); g.addColorStop(0.5, HERO.jeansDark); g.addColorStop(0.8, '#5580b3'); g.addColorStop(1, HERO.jeans);
          const h = 26 - c, top = -31 + c;
          [[-9, -1], [0.8, 1]].forEach(([lx, s]) => {
            heroShape(ctx, g, [lx, top, lx + 3, top - 1, lx + 6, top - 1, lx + 8.5, top,
              lx + 9, top + h * 0.3, lx + 6.8, top + h * 0.45, lx + 7.2 + s * 0.5, top + h * 0.55,
              lx + 7.5, top + h * 0.7, lx + 6.5, top + h * 0.85, lx + 6.8, -5,
              lx + 5, -5, lx + 3, -5, lx + 1.8, -5,
              lx + 2, top + h * 0.8, lx + 0.8, top + h * 0.6, lx + 1.3, top + h * 0.5,
              lx, top + h * 0.3, lx - 0.3, top + h * 0.15, lx, top]);
            heroStroke(ctx, 'rgba(191,219,254,0.35)', 1.6, lx + 4, top + 4, lx + 4.5, top + h * 0.25, lx + 4.5, top + h * 0.3, lx + 4, top + h * 0.4);
            heroStroke(ctx, 'rgba(15,23,42,0.45)', 0.6, lx + 2, -8, lx + 4, -6.5, lx + 5, -8.5, lx + 6.8, -7.5);
            drawSneaker(ctx, lx + 0.2, -5.4);
          });
        }

        torsoTwist(lean);
        ctx.fillStyle = '#f8d5b8'; ctx.fillRect(-3.5, -68 + d, 7, 7);                   // шея
        const s = p => p.map((v, i) => i % 2 ? v + d : v);
        const grad = ctx.createLinearGradient(-12, 0, 12, 0);
        grad.addColorStop(0, '#15171c'); grad.addColorStop(0.55, '#2b2f38'); grad.addColorStop(1, '#3a404c');
        heroShape(ctx, '#2f343e', s([-10, -61, -15, -68, -6, -68, -3, -65, -1, -61, -6, -57, -10, -61])); // капюшон
        heroShape(ctx, grad, s([-5, -65, -9, -64, -12, -62, -12, -56, -11, -48, -9, -44, -11, -30, -4, -28, 4, -28, 11, -30,
          9, -44, 11, -48, 12, -56, 12, -62, 9, -64, 5, -65, 3, -61, -2, -61, -5, -65]));
        heroStroke(ctx, '#cbd5e1', 1.2, -4, -64.5 + d, -1, -60 + d, 2, -60 + d, 5, -64.5 + d); // подкладка капюшона
        ctx.fillStyle = '#14161b'; ctx.beginPath(); ctx.roundRect(-11, -32 + d, 22, 4.2, 2); ctx.fill(); // резинка
        heroStroke(ctx, '#64748b', 0.9, 2.5, -60 + d, 3, -50 + d, 2.5, -42 + d, 2.8, -32 + d);    // молния
        heroStroke(ctx, '#4b5563', 0.9, -8, -33 + d, -7, -40 + d, -5, -43 + d, -1, -43 + d);      // карман
        heroStroke(ctx, '#4b5563', 0.9, 4.5, -43 + d, 8, -42 + d, 8, -39 + d, 9, -34 + d);
        heroStroke(ctx, '#0b0d11', 1.2, -7, -48 + d, -3, -45 + d, 0, -48 + d, 1, -46 + d);        // складки
        heroStroke(ctx, '#111318', 2.6, -9, -63 + d, -7, -56 + d, -8, -50 + d, -10, -44 + d);     // лямка
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(-9.6, -50 + d, 2.4, 1.6);

        const arm = pts => {                                                                        // рукав стоя
          heroStroke(ctx, '#0f1115', 6.4, ...s(pts)); heroStroke(ctx, HERO.hoodie, 5, ...s(pts));
          heroStroke(ctx, '#4b5563', 0.8, ...s(pts.map((v, i) => i % 2 ? v : v + 1.2)));
        };
        const hand = (hx, hy) => { ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(hx, hy + d, 2.6, 0, Math.PI * 2); ctx.fill(); };
        if (!isWalking) {
          arm([-9.5, -59, -15, -52, -13, -45, -13.5, -37]);
          ctx.fillStyle = '#14161b'; ctx.fillRect(-16.5, -38 + d, 6, 2.8); hand(-13.5, -33);
          if (!holding) { arm([9, -59, 16, -50, 14, -42, 7, -39]); ctx.fillStyle = '#14161b'; ctx.fillRect(5.5, -41.5 + d, 2.8, 5); }
        }

        ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(0, -76 + d, 11, 0, Math.PI * 2); ctx.fill(); // лицо как раньше
        ctx.fillStyle = '#1e293b'; ctx.fillRect(3, -78 + d, 2.5, 2.5);
        drawHeroHairFront(ctx, d);
        if (holding) drawGaitArm(0, -57 + d, { ...sleeve, hold: true });
        else if (isWalking) drawGaitArm(frame, -57 + d, sleeve);
        ctx.restore();
      }

      // --- ПОЛОТЕНЦА И ПЕРСОНАЖ В БАНЕ / ДУШЕ ---
      // gender: 'female' | 'male'; o: facing, walkPhase, hairColor, c (присед), head(bob) — своя голова
      function drawBathCharacter(ctx, x, y, gender, towelColor, o = {}) {
        const { facing = 1, walkPhase = 0, hairColor = '#3b2f2f', c = 0, head } = o;
        const woman = gender === 'female', walking = walkPhase !== 0 && !c;
        const bob = walking ? Math.abs(Math.cos(walkPhase)) * 2 : 0, d = c - bob;
        const skin = '#f8d5b8', skinDark = '#e2b08d', shade = 'rgba(60,20,50,0.2)', lite = 'rgba(255,255,255,0.45)';
        const path = (fill, build) => { ctx.fillStyle = fill; ctx.beginPath(); build(); ctx.fill(); };
        const line = (color, w, x1, y1, cx, cy, x2, y2) => {
          ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1 + d); ctx.quadraticCurveTo(cx, cy + d, x2, y2 + d); ctx.stroke();
        };
        ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1); ctx.lineCap = 'round';
        path('rgba(2,6,23,0.18)', () => ctx.ellipse(0, 0, 14, 2.2, 0, 0, Math.PI * 2));

        const arm = (ph, far) => drawGaitArm(ph, -57 + d, { color: skin, skin, far });
        if (walking) {
          arm(walkPhase + Math.PI, true);
          drawGaitLeg(walkPhase + Math.PI, bob, { color: '#f1c2a0', far: true });
          drawGaitLeg(walkPhase, bob, { color: '#f1c2a0' });
        } else {
          [-5.5, 5.5].forEach(px => {
            drawGaitLimb('#f1c2a0', 6.5, px, -28 + c, px, -4);
            path(skinDark, () => ctx.ellipse(px + 1.5, -1.8, 5, 2, 0, 0, Math.PI * 2));
          });
        }
        // шея и торс с плечами
        const w = walking ? 8 : woman ? 10 : 11;
        ctx.fillStyle = skin; ctx.fillRect(-3.5, -68 + d, 7, 8);
        path(skin, () => {
          ctx.moveTo(-4, -64 + d); ctx.quadraticCurveTo(-w - 2, -63 + d, -w - 1, -55 + d);
          ctx.quadraticCurveTo(-w + 2, -40 + d, -w + 1, -26 + d); ctx.lineTo(w - 1, -26 + d);
          ctx.quadraticCurveTo(w - 2, -40 + d, w + 1, -55 + d); ctx.quadraticCurveTo(w + 2, -63 + d, 4, -64 + d);
        });
        if (!woman) { line(skinDark, 0.8, -7, -52, -4, -50, -1, -52); line(skinDark, 0.8, 1, -52, 4, -50, 7, -52); }

        // полотенце: мягкий силуэт с расширением книзу и округлым подолом
        const top = woman ? -54 : -41, hem = woman ? -19 : -15, tw = w + (woman ? 0.5 : -0.5), hw = w + 3;
        const towel = () => {
          ctx.moveTo(-tw, top + d);
          ctx.quadraticCurveTo(0, top + 2.5 + d, tw, top - 0.5 + d);
          ctx.bezierCurveTo(tw + 1, top + 12 + d, hw - 2, hem - 10 + d, hw, hem - 1 + d);
          ctx.quadraticCurveTo(hw * 0.5, hem + 2.5 + d, 0, hem + 0.5 + d);
          ctx.quadraticCurveTo(-hw * 0.5, hem + 2.5 + d, -hw, hem - 1 + d);
          ctx.bezierCurveTo(-hw + 2, hem - 10 + d, -tw - 1, top + 12 + d, -tw, top + d);
          ctx.closePath();
        };
        path(towelColor, towel);
        ctx.save(); ctx.beginPath(); towel(); ctx.clip();
        ctx.fillStyle = shade; ctx.fillRect(-hw - 1, top + d, 4.5, hem - top + 4);          // боковая тень
        [-0.55, -0.15, 0.6].forEach((k, i) => {                                             // вертикальные складки
          line(shade, 2.2, tw * k, top + 6 + i * 2, hw * k - 1.5, (top + hem) / 2, hw * k, hem + 2);
          line(lite, 1.1, tw * k + 2, top + 7 + i * 2, hw * k + 0.8, (top + hem) / 2, hw * k + 2.2, hem + 2);
        });
        for (let i = 0; i < 60; i++) {                                                      // махровая ткань
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.5)' : 'rgba(60,20,50,0.14)';
          ctx.fillRect(-hw + (i * 7.31) % (hw * 2), top + d + (i * 5.47) % (hem - top), 0.8, 0.8);
        }
        line(shade, 1, -hw, hem - 4, 0, hem - 1, hw, hem - 4);                              // кайма
        line(lite, 1.2, -hw, hem - 2.6, 0, hem + 0.4, hw, hem - 2.6);
        ctx.restore();
        ctx.strokeStyle = 'rgba(60,20,50,0.35)'; ctx.lineWidth = 0.8; ctx.beginPath(); towel(); ctx.stroke();
        for (let px = -hw + 2; px < hw - 1; px += 2.6) line(towelColor, 0.9, px, hem, px, hem + 1, px, hem + 2.6); // бахрома
        line(shade, 1.3, 4, top + 2, 6.5, (top + hem) / 2, 3, hem + 1);                     // линия запаха

        // верхний подворот, узел и свободный край
        line(shade, 2, -tw, top + 3.8, 0, top + 6.3, tw, top + 3.3);
        line(towelColor, 3.4, -tw + 1, top + 1.2, 0, top + 3.8, tw - 1, top + 0.7);
        line(lite, 1, -tw + 1.5, top + 0.4, 0, top + 2.8, tw - 1.5, top);
        const kx = woman ? 2.5 : 4, drop = woman ? 8 : 11;
        const flap = (dx, dy) => () => {
          ctx.moveTo(kx - 2 + dx, top + 1 + d + dy);
          ctx.quadraticCurveTo(kx - 2.5 + dx, top + drop * 0.7 + d + dy, kx + 0.5 + dx, top + drop + d + dy);
          ctx.quadraticCurveTo(kx + 5 + dx, top + drop * 0.6 + d + dy, kx + 3 + dx, top + 1 + d + dy);
        };
        path(shade, flap(0.8, 1.2)); path(towelColor, flap(0, 0));
        line(lite, 0.8, kx, top + 3, kx - 0.5, top + drop * 0.6, kx + 0.8, top + drop - 1.5);
        path(shade, () => ctx.ellipse(kx + 0.5, top + 3 + d, 4.2, 2.6, -0.25, 0, Math.PI * 2));
        path(towelColor, () => ctx.ellipse(kx, top + 1.8 + d, 4, 2.7, -0.25, 0, Math.PI * 2));
        line(shade, 0.9, kx - 2.5, top + 2.5, kx, top - 0.2, kx + 2.5, top + 2);            // скрутка
        line(lite, 0.9, kx - 2.5, top + 0.8, kx - 0.5, top - 0.6, kx + 1.5, top + 0.2);

        if (walking) arm(walkPhase, false);
        else [-1, 1].forEach(s => {                                                         // опущенные руки
          drawGaitLimb(skinDark, 5.6, s * (w - 0.5), -58 + d, s * (w + 3), -47 + d, s * (w + 3), -35 + d);
          drawGaitLimb(skin, 4.6, s * (w - 0.5), -58 + d, s * (w + 3), -47 + d, s * (w + 3), -35 + d);
          path(skin, () => ctx.arc(s * (w + 3), -34 + d, 2.6, 0, Math.PI * 2));
        });

        if (head) head(bob);
        else {
          if (woman) path(hairColor, () => ctx.ellipse(-4, -73 - bob, 8, 12, -0.15, 0, Math.PI * 2));
          path(skin, () => ctx.arc(0, -75 - bob, 10.5, 0, Math.PI * 2));
          path(hairColor, () => ctx.arc(0, -79 - bob, 10.5, Math.PI, 0));
          ctx.fillStyle = '#1e293b'; ctx.fillRect(3, -77 - bob, 2.3, 2.3);
        }
        ctx.restore();
      }

      // --- ГРАЖДАНСКАЯ ОДЕЖДА. kind: 'hoodie' | 'jacket' | 'sweater' | 'coat' ---
      function drawCasualTop(kind, dy, side, color, accent) {
        const r = (x, y, w, h, c) => wwRect(x, y + dy, w, h, c);
        const dark = 'rgba(2,6,23,0.3)', light = 'rgba(255,255,255,0.13)';
        const shape = (c, pts) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y + dy) : ctx.moveTo(x, y + dy)); ctx.fill(); };
        const hem = kind === 'coat' ? -21 : -28;
        ctx.fillStyle = color; ctx.beginPath();
        ctx.roundRect(-14, -64 + dy, 28, 64 + hem, [6, 6, 2, 2]); ctx.fill();
        r(-14, -60, 4, hem + 58, dark); r(8, -61, 3, hem + 57, light);          // объём
        if (kind === 'hoodie') {
          shape(dark, [[-10, -64], [10, -64], [6, -57], [0, -54], [-6, -57]]);  // капюшон
          r(-4, -56, 1, 9, accent); r(3, -56, 1, 9, accent);                    // шнурки
          shape(light, [[-8, -40], [8, -40], [10, -32], [-10, -32]]);           // карман-кенгуру
          r(-8, -40, 16, 1, dark); r(-14, -31, 28, 3, dark);
        } else if (kind === 'sweater') {
          shape(accent, [[-6, -64], [6, -64], [0, -57]]);                       // ворот рубашки
          [-52, -47].forEach(y => { r(-14, y, 28, 2.4, accent); r(-14, y + 2.4, 28, 0.8, dark); });
          r(-14, -31.5, 28, 3.5, dark);
          for (let x = -12; x < 13; x += 3) r(x, -31.5, 0.8, 3.5, light);       // резинка
        } else {                                                               // куртка и пальто
          shape('#f1f5f9', [[-5, -64], [5, -64], [0, -50]]);                    // рубашка в вырезе
          shape(accent, [[-8, -64], [-4, -64], [0, -50], [-6, -55]]);           // лацканы
          shape(accent, [[8, -64], [4, -64], [0, -50], [6, -55]]);
          r(-0.6, -50, 1.2, hem + 50, dark);
          [-46, -40, -34].forEach(y => r(1.4, y, 1.6, 1.6, '#e2e8f0'));
          [-10, 5].forEach(x => r(x, -37, 5, 1.3, dark));                       // карманы
          if (kind === 'coat') { r(-14, -42, 28, 3, dark); r(-2, -42.5, 4, 4, accent); } // пояс
        }
        if (!side) [-1, 1].forEach(s => {                                       // рукава и кисти
          const x = s < 0 ? -14 : 9.5;
          r(x, -59, 4.5, 24, color); r(x, -59, 4.5, 24, light); r(s < 0 ? -9.8 : 9, -57, 0.8, 22, dark);
          r(x, -37, 4.5, 2.5, kind === 'sweater' ? accent : dark);
          ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(x + 2.25, -32.5 + dy, 2.4, 0, Math.PI * 2); ctx.fill();
        });
      }

      // Джинсы / брюки и кроссовки (когда стоит)
      function drawCasualLegs(c, pants) {
        ctx.fillStyle = 'rgba(2,6,23,0.22)'; ctx.beginPath(); ctx.ellipse(0, 0, 14, 2.2, 0, 0, Math.PI * 2); ctx.fill();
        [-10, 2].forEach(x => {
          wwRect(x, -30 + c, 8, 26 - c, pants);
          wwRect(x, -30 + c, 2, 26 - c, 'rgba(2,6,23,0.25)');
          wwRect(x + 4, -26 + c, 0.8, 20 - c, 'rgba(255,255,255,0.2)');   // стрелка / шов
          wwRect(x, -7, 8, 2, 'rgba(255,255,255,0.18)');                  // подворот
          ctx.fillStyle = '#e5e7eb'; ctx.beginPath(); ctx.roundRect(x - 1, -5.5, 11, 5.5, [2, 3, 1, 1]); ctx.fill();
          wwRect(x - 1, -1.6, 11, 1.6, '#64748b'); wwRect(x + 3, -4.5, 4, 0.9, '#64748b');
        });
      }

      // Куртка. side = true — вид в профиль (при ходьбе): видна красная спина
      function drawWorkJacket(dy, side) {
        const r = (x, y, w, h, color) => wwRect(x, y + dy, w, h, color);
        r(-14, -64, 28, 36, WW.base);
        r(-14, -31, 28, 3, WW.dark);                                    // пояс
        if (side) {
          r(-14, -61, 8, 30, WW.red); r(-14, -58, 8, 4, WW.refl);       // спина и полоса на ней
          r(10.5, -62, 1.2, 31, WW.dark);                               // планка с кнопками
          [-57, -50, -43, -36].forEach(y => r(10.5, y, 1.2, 1.2, '#cbd5e1'));
          r(5, -56.5, 8, 0.8, WW.refl);                                 // кант на груди
          [[-53, 5], [-40, 7]].forEach(([y, h]) => { r(5, y, 4.5, h, WW.light); r(5, y, 4.5, 1.8, WW.dark); });
        } else {
          r(-8, -57, 16, 0.8, WW.refl);                                 // кант на груди
          [[-55, 6], [-42, 9]].forEach(([y, h]) => [-8, 2.5].forEach(x => { // накладные карманы с клапанами
            r(x, y, 5.5, h, WW.light); r(x, y, 5.5, 2, WW.dark);
          }));
          r(-1.5, -62, 3, 31, WW.dark);                                 // планка с кнопками
          [-59, -52, -45, -38].forEach(y => r(-0.6, y, 1.2, 1.2, '#cbd5e1'));
          [-1, 1].forEach(s => {                                        // рукава (s: -1 левый, 1 правый)
            const x = s < 0 ? -14 : 9;
            r(x, -62, 5, 28, WW.light); r(s < 0 ? -9.8 : 8, -61, 1.8, 26, WW.red);
            r(x, -49, 5, 3.5, WW.refl); r(x, -36, 5, 2, WW.black);
          });
          r(10, -58, 3, 4.5, WW.red);                                   // нашивка
          r(2.5, -61, 6, 1.8, '#0057b7'); r(2.5, -59.2, 6, 1.8, '#ffd700'); // флажок
        }
        r(-9, -67, 18, 5, WW.dark); r(-3, -66, 10, 3.5, WW.red);        // воротник-стойка
      }

      // Каска. kind: 'red' | 'white'; dy — смещение (присед/шаг); emblem — эмблема компании
      function drawHardHat(kind, dy = 0, side = false, emblem = false) {
        const red = kind === 'red';
        const body = red ? '#dc2626' : '#f8fafc', shade = red ? '#991b1b' : '#cbd5e1';
        const y = -82 + dy, front = side ? 29 : 28;
        wwRect(-8, y + 2.6, 18, 1.2, 'rgba(120,53,15,0.2)');            // тень на лбу (выше глаз)
        wwRect(-11, y + 2.4, 2.2, 3.6, WW.black);                       // ремень внутри
        ctx.fillStyle = body; ctx.beginPath(); ctx.arc(0, y, 12.5, Math.PI, 0); ctx.fill();
        ctx.fillStyle = shade; ctx.beginPath(); ctx.arc(0, y, 12.5, Math.PI, Math.PI * 1.4); ctx.quadraticCurveTo(-9, y - 8, -8, y); ctx.fill();
        ctx.strokeStyle = shade; ctx.lineWidth = 0.9;
        ctx.beginPath();                                                // рёбра жёсткости
        if (side) { ctx.moveTo(-10, y - 5); ctx.quadraticCurveTo(0, y - 16, 10, y - 5); }
        else [-4.5, 4.5].forEach(x => { ctx.moveTo(x * 1.4, y - 2); ctx.quadraticCurveTo(x * 1.3, y - 11, x * 0.4, y - 12.4); });
        ctx.stroke();
        if (red) [-5.5, -1.5, 2.5].forEach(x => wwRect(x, y - 11, 2.8, 1.3, '#374151')); // вентиляция
        ctx.fillStyle = 'rgba(255,255,255,' + (red ? 0.55 : 1) + ')';
        ctx.beginPath(); ctx.ellipse(6.5, y - 7.5, 2.8, 1.2, 0.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = body; ctx.beginPath(); ctx.roundRect(-13, y - 1.2, front, 3, 1.4); ctx.fill(); // поля и козырёк
        wwRect(-13, y - 1.4, 26, 0.7, shade);
        wwRect(-12, y + 1.8, front - 3, 0.8, red ? '#450a0a' : '#475569');   // тёмная кромка
        if (emblem) drawMetinvestEmblem(ctx, 5, y - 7, 4.2);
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
          drawBathCharacter(ctx, 0, 0, 'female', '#f472b6', { walkPhase, c, head: b => {
            const y = c - b;
            ctx.fillStyle = '#c2410c';
            ctx.beginPath(); ctx.ellipse(-6, -74 + y, 9, 14, -0.15, 0, Math.PI * 2); ctx.fill();
            ctx.fillRect(-14, -74 + y, 10, 22);
            ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(0, -76 + y, 11, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#1e293b'; ctx.fillRect(3, -78 + y, 2.5, 2.5);
          } });
          drawWet(playerWet, c, bob);
          ctx.restore();
          return;
        }

        // Режим ГРАЖДАНСКОГО (чёрное худи, джинсы, кеды, чёрный рюкзак)
        if (isPlayer && playerOutfit === 'civilian') {
          drawPlayer(ctx, 0, 0, 1, walkPhase !== 0 && !isCrouched, walkPhase,
            { c, lean: throwPose().lean, drink: drinksCount > 0 ? drinkingOffset : null });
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
        const hat = hardHatKind(helmetColor);
        const uniform = robe || (!isOffice && !!hat);
        const side = walkPhase !== 0 && !isCrouched;
        const sleeve = uniform ? WW.light : jacketColor;
        const casual = !uniform && opts.casual;
        const holding = !!(tool || folderColor || drinksCount > 0);
        if (side) {
          ctx.fillStyle = 'rgba(2,6,23,0.22)'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 2.2, 0, 0, Math.PI * 2); ctx.fill();
          drawGaitArm(walkPhase + Math.PI, -57 - bob, { color: sleeve, uniform, far: true });
          [walkPhase + Math.PI, walkPhase].forEach((p, i) => drawGaitLeg(p, bob, { color: uniform ? WW.base : pantsColor, boot: casual ? '#e5e7eb' : WW.black, uniform, far: !i }));
        } else if (uniform) drawWorkLegs(0, c);
        else if (casual) drawCasualLegs(c, pantsColor);
        else {
          ctx.fillStyle = pantsColor;
          ctx.fillRect(-10 - swing * 0.4, -30 + c, 8, 26 - c);
          ctx.fillRect(2 + swing * 0.4, -30 + c, 8, 26 - c);
          ctx.fillStyle = '#111827';
          ctx.fillRect(-11 - swing * 0.4, -5, 11, 5);
          ctx.fillRect(1 + swing * 0.4, -5, 11, 5);
        }
        if (isPlayer) torsoTwist(throwPose().lean); // замах и бросок: корпус выше пояса поворачивается
        ctx.save(); if (side) ctx.scale(0.75, 1); // в профиль корпус уже
        if (uniform) drawWorkJacket(c - bob, side);
        else if (casual) drawCasualTop(casual, c - bob, side, jacketColor, accentColor);
        else {
          ctx.fillStyle = jacketColor;
          ctx.fillRect(-14, -64 + c - bob, 28, 36);
          ctx.fillStyle = accentColor;
          ctx.fillRect(-14, -64 + c - bob, 6, 18); ctx.fillRect(8, -64 + c - bob, 6, 18);
        }
        ctx.restore();
        if (side) drawGaitArm(walkPhase, -57 - bob, { color: sleeve, uniform, hold: holding });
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
        if (opts.shortHair) { // короткая стрижка, когда без каски
          const hy = -76 + c - bob;
          ctx.fillStyle = opts.shortHair; ctx.beginPath(); ctx.arc(0, hy, 11.6, Math.PI * 0.8, Math.PI * 1.85); ctx.lineTo(-2, hy - 3); ctx.fill();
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
        if (!isOffice && hat) drawHardHat(hat, c - bob, side, robe);
        else if (!isOffice && helmetColor) {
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
          drawBathCharacter(ctx, npc.x, groundY, npc.isWomen ? 'female' : 'male', npc.towelColor,
            { facing: npc.facing, walkPhase: npc.walkPhase, hairColor: npc.hairColor });
        } else if (npc.outfit === 'home') {
          drawCharacter(npc.x, groundY, {
            facing: npc.facing, walkPhase: npc.walkPhase,
            jacketColor: npc.homeJacket, accentColor: npc.homeAccent, pantsColor: npc.homePants, isOffice: true,
            casual: (npc.isWomen ? ['coat', 'sweater', 'hoodie'] : ['jacket', 'hoodie', 'sweater'])[npc.lockerIdx % 3]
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

