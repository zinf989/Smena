      // --- ЛУЖИ И ОТРАЖЕНИЯ (улица и проходная, дождь и ливень) ---
      let splashes = [], splashLast = 0, splashWait = 0;
      const puddleRnd = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
      function puddleShape(p) {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
        ctx.ellipse(p.x + p.rx * 0.55, p.y + p.ry * 0.25, p.rx * 0.6, p.ry * 0.75, 0, 0, Math.PI * 2);
      }
      function drawPuddles(groundY, viewW, showPlayer) {
        const scene = gameState.scene;
        if (!raining() || (scene !== 'yard' && scene !== 'checkpoint_street')) { splashes = []; return; }
        const storm = gameState.weather === 'storm', now = Date.now() * 0.001, STEP = storm ? 210 : 290;
        const dt = Math.min(0.05, now - splashLast); splashLast = now;
        const list = [];
        for (let i = Math.floor((cameraX - 200) / STEP); i * STEP < cameraX + viewW + 200; i++) {
          const rx = (storm ? 80 : 34) + puddleRnd(i) * (storm ? 45 : 22);
          list.push({ i, rx, ry: storm ? 15 : 8, x: i * STEP + puddleRnd(i + 9) * 90, y: groundY + (storm ? 17 : 14) + puddleRnd(i + 5) * 8 });
        }
        const zs = zombies.filter(z => z.scene === scene && z.hp > 0)
          .sort((a, b) => Math.abs(a.x - gameState.playerX) - Math.abs(b.x - gameState.playerX)).slice(0, 3);
        const fires = throws.filter(o => o.scene === scene && o.state === 'fire');
        for (const p of list) {
          const near = x => Math.abs(x - p.x) < p.rx * 1.6 + 30;
          ctx.save(); puddleShape(p); ctx.clip();
          // 1) фигуры вверх ногами, потом слой воды поверх: от них остаётся бледное отражение
          ctx.save(); ctx.translate(0, groundY); ctx.scale(1, -0.4); ctx.translate(0, -groundY);
          if (showPlayer && near(gameState.playerX)) drawCharacter(gameState.playerX, groundY, {
            facing: gameState.facing * spinFacing(), isPlayer: true, walkPhase: gameState.walkPhase,
            playerOutfit: gameState.playerOutfit, isCrouched: gameState.isSitting });
          zs.forEach(z => { if (near(z.x)) zaDraw(z, z.x, groundY, { dir: z.dir, phase: z.phase, moving: true, chase: true }); });
          throws.forEach(o => { if (o.kind === 'molotov' && o.state === 'fly' && o.scene === scene && near(o.x1)) moloFlight(o, groundY); });
          ctx.restore();
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
          const top = p.y - p.ry, h = p.ry * 2.2, left = p.x - p.rx, w = p.rx * 2.3;
          ctx.fillStyle = storm ? 'rgba(36,48,68,0.76)' : 'rgba(58,76,100,0.72)'; ctx.fillRect(left, top, w, h);
          // 2) здания и трубы
          ctx.fillStyle = 'rgba(8,14,28,0.35)';
          for (let k = 0; k < 4; k++) {
            const bx = left + k * w / 4 + puddleRnd(p.i * 7 + k) * 14;
            ctx.fillRect(bx, top, w / 7, h * (0.3 + puddleRnd(p.i + k * 3) * 0.5));
            if (k % 2) ctx.fillRect(bx + 3, top, 4, h);
          }
          // 3) тёплые блики фонарей и огня
          const glow = (x, a) => {
            ctx.fillStyle = 'rgba(255,176,70,' + a + ')';
            for (let k = 0; k < 4; k++) ctx.fillRect(x - 9 + k + Math.sin(now * 3 + k * 2) * 2, top + 2 + k * h / 5, 18 - k * 3, 2);
          };
          if (puddleRnd(p.i + 31) > 0.45) glow(p.x - p.rx * 0.35, 0.3);
          fires.forEach(o => { if (near(o.x1)) glow(Math.max(left + 10, Math.min(left + w - 10, o.x1)), 0.7); });
          // 4) рябь от капель
          ctx.strokeStyle = '#dbeafe'; ctx.lineWidth = 1;
          for (let k = 0; k < (storm ? 6 : 2); k++) {
            const t = now * (storm ? 1.9 : 1.1) + puddleRnd(p.i * 13 + k), c = Math.floor(t), q = t - c;
            ctx.globalAlpha = (1 - q) * 0.55; ctx.beginPath();
            ctx.ellipse(left + puddleRnd(c + k * 5 + p.i) * w, top + puddleRnd(c + k * 11) * h, 1 + q * 11, 0.5 + q * 3.5, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
          ctx.strokeStyle = 'rgba(190,215,245,0.22)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0.1, Math.PI - 0.1); ctx.stroke();
        }
        // брызги при ходьбе по луже
        splashWait -= dt;
        const walking = (gameState.isMovingLeft || gameState.isMovingRight) && !gameState.modalOpen;
        if (walking && splashWait <= 0 && list.some(p => Math.abs(gameState.playerX - p.x) < p.rx)) {
          splashWait = 0.14;
          for (let k = 0; k < (storm ? 6 : 4); k++) splashes.push({ x: gameState.playerX + (Math.random() - 0.5) * 14, y: groundY + 4,
            vx: (Math.random() - 0.5) * 70, vy: -40 - Math.random() * 60, t: 0.3 });
        }
        ctx.fillStyle = 'rgba(205,228,255,0.75)';
        splashes = splashes.filter(s => (s.t -= dt) > 0);
        splashes.forEach(s => { s.vy += 420 * dt; s.x += s.vx * dt; s.y += s.vy * dt; ctx.fillRect(s.x, s.y, 2, 2); });
      }
