      // --- ЛУЖИ (улица и проходная, дождь и ливень) ---
      let splashes = [], splashLast = 0, splashWait = 0, puddleGrow = 0;
      const PUDDLE_SEED = Math.floor(Math.random() * 1e6); // новый рисунок луж при каждом запуске
      const puddleCache = {};
      function puddleRandom(seed) { // повторяемый генератор: одно зерно — одни и те же лужи
        return () => {
          seed = (seed + 0x6D2B79F5) | 0;
          let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }
      // где лужи нежелательны: двери, переезд, калитки, вход в проходную
      function puddleZones(scene) {
        if (scene === 'yard') return {
          from: 60, to: YARD_WIDTH - 60,
          avoid: [125 + YARD_OFFSET_X, 460 + YARD_OFFSET_X, 760 + YARD_OFFSET_X, WORLD_WIDTH - 130 + YARD_OFFSET_X, YARD_CP_X, SBO_DOOR_X, CANTEEN_DOOR_X]
        };
        return { from: 40, to: GATE_X + 120, avoid: [CP_STREET_DOOR_X, GATE_X] };
      }
      function makePuddle(rnd, x) {
        const rx = 38 + rnd() * 56, ry = 6 + rnd() * 6, N = 18;
        const a = rnd() * 6.28, b = rnd() * 6.28, c = rnd() * 6.28;
        const bay = Math.floor(rnd() * N); // один заметный «залив»
        const points = Array.from({ length: N }, (_, i) => {
          const q = i / N * Math.PI * 2;
          let k = 1 + 0.16 * Math.sin(2 * q + a) + 0.12 * Math.sin(3 * q + b) + 0.08 * Math.sin(5 * q + c) + (rnd() - 0.5) * 0.18;
          if (i === bay) k *= 0.62;
          return [Math.cos(q) * rx * k, Math.sin(q) * ry * k];
        });
        const half = Math.max(...points.map(p => Math.abs(p[0])));
        return { x, dy: 22 + rnd() * 20, rx, ry, half, points, phase: rnd() * 10 };
      }
      function puddlesFor(scene) {
        const key = scene + ':' + shiftNo;
        if (puddleCache[key]) return puddleCache[key];
        const rnd = puddleRandom(PUDDLE_SEED + shiftNo * 7919 + (scene === 'yard' ? 1 : 2) * 104729);
        const zone = puddleZones(scene), list = [];
        const roll = rnd(), count = roll < 0.25 ? 2 : roll < 0.75 ? 3 : 4;
        for (let tries = 0; list.length < count && tries < 300; tries++) {
          const x = zone.from + rnd() * (zone.to - zone.from);
          if (list.some(p => Math.abs(p.x - x) < 270)) continue;
          const p = makePuddle(rnd, x);
          if (tries < 200 && zone.avoid.some(v => Math.abs(v - x) < 80 + p.half)) continue;
          if (scene === 'checkpoint_street') { // узкий тротуар: лужи площе и ближе к ногам
            p.dy = 9 + rnd() * 6; p.ry *= 0.75; p.points.forEach(pt => { pt[1] *= 0.75; });
          }
          list.push(p);
        }
        return puddleCache[key] = list;
      }
      function puddleShape(p, y, scale) { // плавный замкнутый контур
        const pts = p.points, n = pts.length;
        const at = i => [p.x + pts[(i + n) % n][0] * scale, y + pts[(i + n) % n][1] * scale];
        const mid = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
        ctx.beginPath();
        ctx.moveTo(...mid(at(-1), at(0)));
        for (let i = 0; i < n; i++) ctx.quadraticCurveTo(...at(i), ...mid(at(i), at(i + 1)));
        ctx.closePath();
      }
      function drawPuddles(groundY, viewW, showPlayer) {
        const scene = gameState.scene;
        const now = Date.now() * 0.001, dt = Math.min(0.05, now - splashLast); splashLast = now;
        if (!raining() || (scene !== 'yard' && scene !== 'checkpoint_street')) { splashes = []; puddleGrow = 0; return; }
        const storm = gameState.weather === 'storm';
        puddleGrow += Math.max(-dt / 6, Math.min(dt / 6, (storm ? 1 : 0) - puddleGrow)); // в ливень плавно расширяются
        const scale = 1 + 0.2 * puddleGrow;
        const list = puddlesFor(scene);
        const zs = zombies.filter(z => z.scene === scene && z.hp > 0)
          .sort((a, b) => Math.abs(a.x - gameState.playerX) - Math.abs(b.x - gameState.playerX)).slice(0, 3);
        const fires = throws.filter(o => o.scene === scene && o.state === 'fire');
        for (const p of list) {
          if (p.x + p.rx * 2 < cameraX || p.x - p.rx * 2 > cameraX + viewW) continue;
          const y = groundY + p.dy, top = y - p.ry * scale * 1.5, h = p.ry * scale * 3, left = p.x - p.half * scale, w = p.half * scale * 2;
          const near = x => Math.abs(x - p.x) < p.half * scale + 40;
          // влажный край на асфальте
          puddleShape(p, y, scale * 1.12); ctx.fillStyle = 'rgba(30,41,59,' + (0.16 + 0.06 * puddleGrow) + ')'; ctx.fill();
          ctx.save(); puddleShape(p, y, scale); ctx.clip();
          // вода с мягким отражением неба
          const water = ctx.createLinearGradient(0, top, 0, top + h);
          water.addColorStop(0, 'rgba(71,88,112,' + (0.78 + 0.1 * puddleGrow) + ')');
          water.addColorStop(0.55, 'rgba(112,134,160,' + (0.74 + 0.1 * puddleGrow) + ')');
          water.addColorStop(1, 'rgba(79,98,122,' + (0.72 + 0.1 * puddleGrow) + ')');
          ctx.fillStyle = water; ctx.fillRect(left - 8, top, w + 16, h);
          // бледные отражения фигур
          ctx.save(); ctx.globalAlpha = 0.2; ctx.translate(0, groundY); ctx.scale(1, -0.4); ctx.translate(0, -groundY);
          if (showPlayer && near(gameState.playerX)) drawCharacter(gameState.playerX, groundY - p.dy, {
            facing: gameState.facing * spinFacing(), isPlayer: true, walkPhase: gameState.walkPhase,
            playerOutfit: gameState.playerOutfit, isCrouched: gameState.isSitting });
          zs.forEach(z => { if (near(z.x)) zaDraw(z, z.x, groundY - p.dy, { dir: z.dir, phase: z.phase, moving: true, chase: true }); });
          ctx.restore();
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
          // светлая полоса неба
          ctx.fillStyle = 'rgba(203,220,240,0.16)';
          ctx.beginPath(); ctx.ellipse(p.x - p.rx * 0.2, y - p.ry * 0.25, p.rx * 0.55 * scale, p.ry * 0.28 * scale, 0, 0, Math.PI * 2); ctx.fill();
          // отблеск огня
          fires.forEach(o => {
            if (!near(o.x1)) return;
            ctx.fillStyle = 'rgba(255,160,60,0.45)';
            ctx.beginPath(); ctx.ellipse(o.x1, y, 30, p.ry * scale, 0, 0, Math.PI * 2); ctx.fill();
          });
          // тихая рябь
          ctx.strokeStyle = '#dbeafe'; ctx.lineWidth = 0.8;
          for (let k = 0; k < (storm ? 4 : 2); k++) {
            const t = now * (storm ? 1.6 : 0.9) + p.phase + k * 0.37, c = Math.floor(t), q = t - c;
            const fx = Math.abs(Math.sin(c * 12.9898 + k * 7 + p.phase) * 43758.5453) % 1;
            const fy = Math.abs(Math.sin(c * 78.233 + k * 3 + p.phase) * 43758.5453) % 1;
            ctx.globalAlpha = (1 - q) * 0.4; ctx.beginPath();
            ctx.ellipse(left + w * (0.15 + fx * 0.7), y + (fy - 0.5) * p.ry * scale, 1 + q * 8, 0.5 + q * 2.5, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
          puddleShape(p, y, scale); ctx.strokeStyle = 'rgba(190,210,236,0.2)'; ctx.lineWidth = 0.8; ctx.stroke();
        }
        // брызги при ходьбе по луже
        splashWait -= dt;
        const walking = (gameState.isMovingLeft || gameState.isMovingRight) && !gameState.modalOpen;
        if (walking && splashWait <= 0 && list.some(p => Math.abs(gameState.playerX - p.x) < p.half * scale)) {
          splashWait = 0.14;
          for (let k = 0; k < (storm ? 6 : 4); k++) splashes.push({ x: gameState.playerX + (Math.random() - 0.5) * 14, y: groundY + 4,
            vx: (Math.random() - 0.5) * 70, vy: -40 - Math.random() * 60, t: 0.3 });
        }
        ctx.fillStyle = 'rgba(205,228,255,0.75)';
        splashes = splashes.filter(s => (s.t -= dt) > 0);
        splashes.forEach(s => { s.vy += 420 * dt; s.x += s.vx * dt; s.y += s.vy * dt; ctx.fillRect(s.x, s.y, 2, 2); });
      }

      // --- ДОЖДЬ И ЗДАНИЯ: крыши и козырьки гасят капли, брызги, подтёки ---
      // x — левый край, w — ширина, top — верх крыши, base — низ (всё по высоте от уровня пола, вверх — минус)
      // canopy — козырёк: только крыша, без боковой стены
      let rainBuildingsCache = null;
      function rainBuildings(scene) {
        if (!rainBuildingsCache) {
          const house = (x, w, top, base) => ({ x, w, top, base: base || 0 });
          const canopy = (x, w, top) => ({ x, w, top, base: 0, canopy: true });
          const off = YARD_OFFSET_X, officeX = WORLD_WIDTH - 260 + off, officeDoor = WORLD_WIDTH - 130 + off;
          const S = STOP_SPACE, hall = S + 820, door = CP_STREET_DOOR_X;
          rainBuildingsCache = {
            yard: [
              house(off, 258, -250), canopy(off + 60, 130, -118),
              house(officeX - 6, 266, -290), canopy(officeDoor - 62, 124, -118),
              canopy(YARD_CP_X - 56, 112, -128),
              house(SBO_BUILDING_X - 6, 272, -270), canopy(SBO_DOOR_X - 62, 124, -118),
              house(CANTEEN_BUILDING_X - 6, 332, -200), canopy(CANTEEN_DOOR_X - 62, 124, -120)
            ],
            checkpoint_street: [
              house(S + 86, 148, -231, -24), house(S + 211, 243, -321, -24), house(S + 436, 278, -253, -24),
              house(hall - 8, 416, -242), canopy(door - 66, 132, -134),
              canopy(170 - 135, 270, -156),
              house(GATE_X + 162, 116, -154, -24)
            ]
          };
        }
        return rainBuildingsCache[scene] || [];
      }
      const DRIP_MAX = 90, STREAK_MAX = 18;
      let drips = [], streaks = [], dripLast = 0;
      // перевод зданий в координаты экрана — один раз за кадр
      function rainBlockers(cw, ground, zoom) {
        const sx = wx => (wx - cameraX) * zoom, sy = dy => ground + dy * zoom;
        return rainBuildings(gameState.scene)
          .map(b => ({ l: sx(b.x), r: sx(b.x + b.w), top: sy(b.top), base: sy(b.base), canopy: b.canopy }))
          .filter(b => b.r > 0 && b.l < cw + 400);
      }
      // капля (x, y)–(x2, y2): где она впервые упёрлась в здание; null — летит свободно
      function rainHit(list, x, y, x2, y2, slant) {
        let hit = null;
        for (const b of list) {
          if (x2 > b.r || y2 <= b.top || y >= b.base) continue;
          const roofX = x - (b.top - y) * slant; // где путь капли пересекает высоту крыши
          if (roofX >= b.l && roofX <= b.r) {
            if (!hit || b.top < hit.y) hit = { x: roofX, y: b.top, wall: false, b };
          } else if (!b.canopy && roofX > b.r) {
            const wallY = y + (x - b.r) / slant;
            if (wallY < b.base && wallY <= y2 && (!hit || wallY < hit.y)) hit = { x: b.r, y: wallY, wall: true, b };
          }
        }
        return hit;
      }
      function rainImpact(hit, storm, slant, ground, zoom) {
        const wx = cameraX + hit.x / zoom, dy = (hit.y - ground) / zoom;
        if (drips.length < DRIP_MAX && Math.random() < 0.6) {
          for (let k = 2 + Math.floor(Math.random() * 3); k > 0 && drips.length < DRIP_MAX; k--)
            drips.push({ x: wx, y: dy, vx: (hit.wall ? 20 + Math.random() * 45 : (Math.random() - 0.5) * 80 - slant * 60), vy: -30 - Math.random() * 60, t: 0.16 + Math.random() * 0.1 });
        }
        if (storm && !hit.b.canopy && streaks.length < STREAK_MAX && Math.random() < 0.02) {
          streaks.push({ x: hit.wall ? wx - 2 - Math.random() * 3 : wx, y: dy + 2, max: Math.min(30 + Math.random() * 60, (hit.b.base - hit.y) / zoom - 6), len: 0, t: 0, life: 2.5 + Math.random() * 2 });
        }
      }
      function drawRainImpacts(ground, zoom) {
        const now = performance.now(), dt = Math.min(0.05, (now - dripLast) / 1000); dripLast = now;
        const sx = wx => (wx - cameraX) * zoom, sy = dy => ground + dy * zoom;
        streaks = streaks.filter(s => (s.t += dt) < s.life);
        ctx.lineWidth = 1.2 * zoom;
        for (const s of streaks) {
          s.len = Math.min(s.max, s.len + 45 * dt);
          ctx.strokeStyle = 'rgba(190,212,240,' + 0.22 * (1 - s.t / s.life) + ')';
          ctx.beginPath(); ctx.moveTo(sx(s.x), sy(s.y)); ctx.lineTo(sx(s.x), sy(s.y + s.len)); ctx.stroke();
        }
        drips = drips.filter(p => (p.t -= dt) > 0);
        ctx.fillStyle = 'rgba(214,232,255,0.7)';
        for (const p of drips) { p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ctx.fillRect(sx(p.x), sy(p.y), 1.6, 1.6); }
      }
