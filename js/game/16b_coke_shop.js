      // --- КОКСОВЫЙ ЦЕХ: бег по рампе от вагонотолкателя ---
      const COKE_STEP = 150, COKE_FIRST = 560, COKE_DOORS = 45, COKE_TOP_NUM = 49;
      const COKE_FINISH = COKE_FIRST + COKE_DOORS * COKE_STEP;
      const COKE_WIDTH = COKE_FINISH + 500;
      const COKE_WARN = 0.8, COKE_FIRE = 0.7;
      let coke = null;

      function cokeReset() {
        const fire = new Map(); // номер двери по порядку -> состояние
        for (let i = 3; i < COKE_DOORS - 1; i += 2 + Math.floor(Math.random() * 3)) fire.set(i, { t: -1, at: 150 + Math.random() * 100 });
        coke = { fire, time: 0, lives: 3, safe: 0, px: -1000, end: null, endTime: 0 };
        gameState.playerX = 300; gameState.facing = 1; cameraX = 0;
      }

      function updateCoke(dt) {
        if (gameState.scene !== 'coke') { coke = null; return; }
        if (!coke) cokeReset();
        inspectorGrace = Math.max(inspectorGrace, 3);
        if (isTransitioning || gameState.modalOpen || activeDialogue) { gameState.walkPhase = 0; return; }
        if (coke.end) {
          gameState.walkPhase = 0; coke.endTime += dt;
          if (coke.endTime > 2.5) { if (coke.end === 'win') switchScene('yard', 1850); else cokeReset(); }
          return;
        }
        coke.time += dt; coke.safe -= dt;
        // ▶ рывок, ◀ притормозить, без кнопок — обычный бег
        const speed = gameState.isMovingLeft ? 50 : gameState.isMovingRight ? 280 : 190;
        gameState.facing = 1;
        gameState.playerX += speed * dt;
        gameState.walkPhase += dt * (4 + speed / 30);
        const x = gameState.playerX;
        coke.fire.forEach((d, i) => {
          const dx = COKE_FIRST + i * COKE_STEP;
          if (d.t < 0 && dx - x < d.at && dx > x) d.t = 0;
          if (d.t < 0) return;
          d.t += dt;
          if (d.t >= COKE_WARN && d.t < COKE_WARN + COKE_FIRE && Math.abs(x - dx) < 38 && coke.safe <= 0) {
            coke.lives--; coke.safe = 1.3;
            if (!coke.lives) coke.end = 'burn';
          }
        });
        if (coke.time > 1.2) {
          if (coke.px < -500) coke.px = x - 560; // выезжает из-за края экрана
          const gap = x - coke.px;
          coke.px += (gap > 340 ? 290 : 160 + 30 * Math.min(1, x / COKE_FINISH)) * dt;
          if (x - coke.px < 30) coke.end = 'crush';
        }
        if (x >= COKE_FINISH && !coke.end) coke.end = 'win';
      }

      function cokeRect(x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

      function drawCoke(groundY, viewW) {
        const left = cameraX - 20, right = cameraX + viewW + 20, g = groundY;
        cokeRect(left, g - 900, right - left, 900, '#1b1512');
        for (let i = -3; i <= COKE_DOORS + 3; i++) {
          const x = COKE_FIRST + i * COKE_STEP;
          if (x < left - COKE_STEP || x > right + COKE_STEP) continue;
          cokeRect(x + 58, g - 250, 34, 250, '#2d2320'); // простенок
          cokeRect(x + 66, g - 250, 4, 250, '#43342d');
          const d = coke && coke.fire.get(i);
          const warn = d && d.t >= 0 && d.t < COKE_WARN, open = d && d.t >= COKE_WARN && d.t < COKE_WARN + COKE_FIRE;
          if (warn) { // телеграф: дверь мигает красно-оранжевым
            ctx.save(); ctx.shadowColor = '#ff5a1f'; ctx.shadowBlur = 30;
            cokeRect(x - 34, g - 176, 68, 170, Math.floor(d.t * 10) % 2 ? '#ff3b12' : '#ff9a1f');
            ctx.restore();
          }
          cokeRect(x - 30, g - 172, 60, 162, open ? '#ffd84a' : warn ? '#7a2c17' : '#3d302a');
          if (!open) {
            cokeRect(x - 15, g - 156, 30, 130, warn ? '#a5421c' : '#54413a');
            cokeRect(x - 22, g - 164, 44, 12, '#1f1815'); cokeRect(x - 22, g - 30, 44, 12, '#1f1815');
          }
          const num = COKE_TOP_NUM - i;
          if (i >= 0 && i < COKE_DOORS) {
            ctx.fillStyle = '#e8e2d6'; ctx.font = 'bold 18px Inter, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(num, x, g - 188);
          }
        }
        // рампа и рельсы
        cokeRect(left, g, right - left, 14, '#6b6158');
        cokeRect(left, g + 14, right - left, 600, '#8a5a3c');
        cokeRect(left, g + 34, right - left, 6, '#3a3f46');
        for (let x = Math.floor(left / 90) * 90; x < right; x += 90) { cokeRect(x, g + 14, 8, 600, '#5d4a3c'); cokeRect(x, g - 30, 4, 30, '#b9932a'); }
        cokeRect(left, g - 30, right - left, 3, '#b9932a');
        cokeRect(COKE_FINISH, g - 190, 10, 190, '#22c55e');
        ctx.fillStyle = '#86efac'; ctx.font = 'bold 20px Inter, sans-serif'; ctx.fillText('ВЫХОД', COKE_FINISH + 5, g - 200);
      }

      function drawCokeFront(groundY) { // огонь и машина поверх героини
        if (!coke) return;
        const g = groundY, now = Date.now() / 60;
        coke.fire.forEach((d, i) => {
          if (d.t < COKE_WARN || d.t >= COKE_WARN + COKE_FIRE) return;
          const x = COKE_FIRST + i * COKE_STEP;
          [['#dc2626', 42], ['#f97316', 31], ['#fde047', 17]].forEach(([color, w], k) => {
            ctx.fillStyle = color; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(x - w, g + 8);
            for (let j = 0; j <= 6; j++) ctx.lineTo(x - w + j * w / 3, g - 190 + k * 35 + (j % 2 ? 34 : 0) + Math.sin(now + j + i) * 9);
            ctx.lineTo(x + w, g + 8); ctx.fill();
          });
          ctx.globalAlpha = 1;
        });
        if (coke.px < -500) return;
        const x = coke.px, shake = coke.end ? 0 : Math.sin(now) * 1.5, y = g + shake;
        cokeRect(x - 330, y - 200, 250, 176, '#4a4641'); // корпус
        cokeRect(x - 310, y - 185, 80, 55, '#15181c'); cokeRect(x - 302, y - 178, 64, 41, '#f7c948'); // кабина
        cokeRect(x - 80, y - 170, 40, 146, '#38342f');
        cokeRect(x - 40, y - 130, 40, 100, '#6b6660'); // толкающий щит
        for (let k = 0; k < 5; k++) cokeRect(x - 12, y - 128 + k * 20, 12, 10, k % 2 ? '#111' : '#facc15');
        cokeRect(x - 340, y - 206, 310, 8, '#eab308'); // перила
        for (let k = 0; k <= 6; k++) cokeRect(x - 340 + k * 50, y - 232, 5, 28, '#eab308');
        cokeRect(x - 340, y - 232, 310, 4, '#eab308');
        ctx.strokeStyle = '#2b2825'; ctx.lineWidth = 7; ctx.beginPath();
        ctx.moveTo(x - 220, y - 120); ctx.lineTo(x - 90, y - 30); ctx.moveTo(x - 90, y - 120); ctx.lineTo(x - 220, y - 30); ctx.stroke();
        cokeRect(x - 330, y - 30, 320, 20, '#2b2825');
        [x - 295, x - 220, x - 115, x - 45].forEach(wx => {
          ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(wx, g - 2, 16, 0, Math.PI * 2); ctx.fill();
          cokeRect(wx - 3, g - 5, 6, 6, '#9ca3af');
        });
        ctx.fillStyle = Math.floor(now / 5) % 2 ? '#ef4444' : '#7f1d1d'; ctx.beginPath(); ctx.arc(x - 55, y - 182, 9, 0, Math.PI * 2); ctx.fill();
      }

      function drawCokeHud(cw, ch) {
        if (!coke) return;
        ctx.save(); ctx.textAlign = 'center';
        if (coke.safe > 0.9) cokeRect(0, 0, cw, ch, 'rgba(255,60,0,.25)');
        const left = Math.max(0, Math.ceil((COKE_FINISH - gameState.playerX) / 10));
        ctx.font = 'bold 16px Inter, sans-serif'; ctx.fillStyle = '#fff';
        ctx.fillText('❤️'.repeat(coke.lives) + '   до выхода ' + left + ' м', cw / 2, 70);
        const msg = coke.end === 'win' ? 'Спаслась!' : coke.end === 'crush' ? 'Задавил вагонотолкатель!' : coke.end === 'burn' ? 'Обожглась!'
          : coke.time < 3 ? '◀ притормозить   ▶ рывок' : '';
        if (msg) {
          cokeRect(cw / 2 - 160, ch * 0.34, 320, 44, 'rgba(0,0,0,.75)');
          ctx.fillStyle = '#fde047'; ctx.font = 'bold 18px Inter, sans-serif'; ctx.fillText(msg, cw / 2, ch * 0.34 + 28);
        }
        ctx.restore();
      }
