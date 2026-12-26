      // --- КОКСОВЫЙ ЦЕХ. ДСМ — двересъёмная машина (рисунок: drawDSM, управление: toggleDSM) ---
      const COKE_STEP = 130, COKE_FIRST = 300, COKE_DOORS = 73, COKE_TOP_NUM = 77; // двери №77…№5
      const cokeDoorX = num => COKE_FIRST + (COKE_TOP_NUM - num) * COKE_STEP;
      const COKE_WIDTH = cokeDoorX(5) + 700;   // за дверью №5 — лестницы наверх
      const COKE_END = cokeDoorX(7) + 20;      // ДСМ встаёт у двери №7: впереди остаются №6 и №5
      const DSM_TRIGGER = cokeDoorX(50) + COKE_STEP / 2, DSM_APPEAR = 350; // прошла дверь №50 — ДСМ в 7 м позади
      const COKE_WARN = 0.8, COKE_FIRE = 0.7, COKE_COOL = 1.5; // мигание, огонь, пауза двери после огня
      const COKE_HALF = COKE_STEP / 2; // огонь: своя дверь + половина промежутка с каждой стороны
      const DSM_START = 600, DSM_SPEED = 200; // DSM_START — передний край ДСМ
      const COKE_DROP = 230, DSM_SCALE = 1.13; // рельсы ДСМ ниже рампы на COKE_DROP
      const RUN_SPEED = 260, JUMP_TIME = 0.7, JUMP_HIGH = 100;
      const PIT_W = 100, PIT_Y = 150; // ширина провала и глубина, на которой лежит героиня
      const FALL_DOWN = 0.35, FALL_LIE = 1, FALL_CLIMB = 2;
      const FALL_LIE3 = 2, HOP_TIME = 0.55; // 3D: лежит дольше и выбирается двумя прыжками
      const PIT_EYE = [-1.6, -0.4, 1.7];       // высота глаз: дно ямы, выступ, рампа
      const CRUMBLE_TIME = 0.8;             // сколько трескается кирпич под ногами
      // провалы вдоль рампы через равные промежутки; shaky — кирпичи трясутся и падают под ногами
      const COKE_PITS = [[4670], [5400, true], [6130], [6865, true], [7600], [8330, true], [9060]];
      let coke = null;

      // ДСМ стоит, пока не нажата клавиша 1 (или кнопка на экране); повторное нажатие — стоп
      const dsmButton = document.createElement('button');
      dsmButton.type = 'button';
      dsmButton.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:20;display:none;padding:12px 18px;border-radius:14px;border:2px solid #facc15;background:#1e293b;color:#fde047;font-weight:800';
      document.body.appendChild(dsmButton);
      function toggleDSM() {
        if (!coke || gameState.scene !== 'coke' || gameState.modalOpen || activeDialogue || isTransitioning) return;
        coke.moving = !coke.moving;
      }
      dsmButton.addEventListener('click', () => { dsmButton.blur(); toggleDSM(); });
      addEventListener('keydown', e => { if (!e.repeat && (e.code === 'Digit1' || e.code === 'Numpad1')) toggleDSM(); });

      const autoButton = document.createElement('button');
      autoButton.type = 'button';
      autoButton.style.cssText = dsmButton.style.cssText;
      autoButton.style.transform = 'translateX(4px)';
      autoButton.style.touchAction = 'none';
      dsmButton.style.transform = 'translateX(calc(-100% - 4px))';
      document.body.appendChild(autoButton);
      const cokeBusy = () => !coke || gameState.scene !== 'coke' || gameState.modalOpen || activeDialogue || isTransitioning;
      function toggleAuto() { if (!cokeBusy()) coke.auto = !coke.auto; }
      autoButton.addEventListener('pointerdown', e => { e.preventDefault(); toggleAuto(); });
      addEventListener('keydown', e => { if (!e.repeat && (e.code === 'Digit2' || e.code === 'Numpad2')) toggleAuto(); });

      function cokeReset() {
        // fire — только сейчас активные двери
        coke = { fire: new Map(), next: 1, dsm: DSM_START, moving: false, hit: 0, crush: 0, burn: 0, lives: 3, time: 0, cool: new Map(),
          auto: false, jump: -1, fall: null, run: 0, moved: false, px: CZ_START_X, side: CZ_START_SIDE,
          down: true, top: false, climb: null, triggered: false, drop: null, dead: null, speed: DSM_SPEED, spot: null, downTime: 0, wave: 0, lent: false,
          pits: COKE_PITS.map(([x, shaky]) => ({ x, shaky: !!shaky, t: -1, open: !shaky })) };
        czSpawnAll(); czHide();
        gameState.playerX = CZ_START_X; gameState.depth = 0; gameState.facing = 1; cameraX = 0;
      }

      // открывает 1, 2 или 3 соседние двери в кадре; long — долгое мигание, можно успеть пробежать
      function cokeOpenDoors() {
        const viewW = innerWidth * 820 / innerHeight / czZoom(), count = 1 + Math.floor(Math.random() * 3), starts = [];
        const free = i => {
          const x = COKE_FIRST + i * COKE_STEP;
          return i >= CZ_FIRST_DOOR && i < COKE_DOORS && x > cameraX + 30 && x < cameraX + viewW - 30 && !coke.fire.has(i) && !(coke.cool.get(i) > coke.time);
        };
        for (let i = 0; i < COKE_DOORS; i++) // соседние группы не слипаются в стену больше трёх
          if (!coke.fire.has(i - 1) && !coke.fire.has(i + count) && [...Array(count).keys()].every(k => free(i + k))) starts.push(i);
        if (!starts.length) return;
        const first = starts[Math.floor(Math.random() * starts.length)];
        const long = Math.random() < 0.5, warn = long ? COKE_WARN + 0.5 * count : COKE_WARN;
        for (let k = 0; k < count; k++) coke.fire.set(first + k, { t: 0, warn, long });
      }

      function updateCoke(dt) {
        const here = gameState.scene === 'coke';
        dsmButton.style.display = here && !mmOpen && !(coke && coke.dead) ? 'block' : 'none';
        autoButton.style.display = dsmButton.style.display;
        if (!here) { coke = null; czHide(); climbHide(); return; }
        if (!coke) cokeReset();
        inspectorGrace = Math.max(inspectorGrace, 3);
        const label = coke.moving ? '1 · ДСМ: стоп' : '1 · ДСМ: поехали';
        if (dsmButton.textContent !== label) dsmButton.textContent = label;
        const autoLabel = coke.auto ? '2 · Автобег: стоп' : '2 · Автобег';
        if (autoButton.textContent !== autoLabel) autoButton.textContent = autoLabel;
        if (isTransitioning || gameState.modalOpen || activeDialogue) return;
        coke.time += dt;
        if (czUpdate(dt)) { coke.hit -= dt; return; } coke.hit -= dt; coke.crush -= dt; coke.burn -= dt;
        if (coke.moving && !coke.drop) { // во время прыжка-катсцены ДСМ ждёт
          coke.speed += (dsmSpeed() - coke.speed) * Math.min(1, dt * 2);
          coke.dsm = Math.min(COKE_END, coke.dsm + coke.speed * dt);
          if (coke.dsm >= COKE_END) coke.moving = false;
          if (!cheats.god && !coke.drop && !cokeAbove() && gameState.playerX < coke.dsm + 34 && (!coke.down || coke.side < CZ_DSM_SIDE)) {
            czDie('crush'); return;
          }
        }
        if (!coke.drop) cokeMove(dt);
        if (!coke.triggered && gameState.playerX > DSM_TRIGGER) { // прошла дверь №50
          coke.triggered = true; coke.moving = true;
          coke.dsm = Math.min(COKE_END, gameState.playerX - DSM_APPEAR); coke.speed = dsmSpeed();
          showToast('ДСМ сзади! Беги!');
        }
        czUpdateZombies(dt);
        if (coke.dead) return;
        const x = gameState.playerX;
        coke.next -= dt;
        if (coke.next <= 0) { coke.next = 0.7 + Math.random() * 0.8; cokeOpenDoors(); }
        let burned = false;
        coke.fire.forEach((d, i) => {
          d.t += dt;
          const on = d.t >= d.warn && d.t < d.warn + COKE_FIRE;
          if (on && !coke.fall && !coke.down && !coke.drop && Math.abs(x - (COKE_FIRST + i * COKE_STEP)) <= COKE_HALF && !coke.top && !coke.climb) burned = true;
          if (d.t >= d.warn + COKE_FIRE) { coke.fire.delete(i); coke.cool.set(i, coke.time + COKE_COOL); }
        });
        if (burned && coke.hit <= 0 && !cheats.god) {
          coke.hit = 1.3;
          if (--coke.lives <= 0) czDie('fire');
        }
      }

      // скорость ДСМ по отрыву (метры → пикселей в секунду): близко — притормаживает, далеко — догоняет
      const DSM_CURVE = [[3, 110], [7, 170], [10, 210], [16, 290], [25, 420]];
      function dsmSpeed() {
        if (coke.down && !coke.triggered) return DSM_SPEED;
        const gap = (gameState.playerX - coke.dsm) / 50;
        let v = DSM_CURVE[0][1];
        for (let i = 1; i < DSM_CURVE.length; i++) {
          const [a, va] = DSM_CURVE[i - 1], [b, vb] = DSM_CURVE[i];
          if (gap > a) v = va + (vb - va) * Math.min(1, (gap - a) / (b - a));
        }
        return coke.fall ? Math.min(v, 80) : v;
      }

      // автобег, прыжок и провалы
      function cokeMove(dt) {
        if (coke.climb) { climbStep(dt); return; } // на лестнице
        coke.pits.forEach(h => {
          if (!h.shaky) return;
          if (h.t < 0) { if (!coke.down && !coke.top && !coke.fall && coke.jump < 0 && Math.abs(gameState.playerX - h.x) < PIT_W / 2) h.t = 0; return; }
          h.t += dt;
          if (h.t >= CRUMBLE_TIME) h.open = true;
        });
        if (coke.jump >= 0) { coke.jump += dt; if (coke.jump >= JUMP_TIME) coke.jump = -1; }
        const f = coke.fall;
        if (f) { // упала
          f.t += dt;
          // поднявшись, отступает на шаг назад, чтобы видеть ступеньку
          const stand = coke3On ? f.x - 30 * Math.max(0, Math.min(1, (f.t - FALL_DOWN - FALL_LIE3) / 0.4)) : f.x;
          const at = [stand, f.x + 32, f.x + PIT_W / 2 + 26]; // дно, ступенька, рампа впереди
          if (coke3On) { // выбирается сама прыжками (кнопка «Прыжок»)
            if (f.hop >= 0) {
              f.hop += dt;
              const p = Math.min(1, f.hop / HOP_TIME);
              gameState.playerX = at[f.stage] + (at[f.stage + 1] - at[f.stage]) * p;
              if (p >= 1) { f.hop = -1; if (++f.stage === 2) coke.fall = null; }
            } else gameState.playerX = at[f.stage];
          } else { // в 2D поднимается вперёд
            gameState.facing = 1;
            const p = Math.max(0, Math.min(1, (f.t - FALL_DOWN - FALL_LIE) / FALL_CLIMB));
            gameState.playerX = f.x + p * (PIT_W / 2 + 26);
            if (p >= 1) coke.fall = null;
          }
          coke.px = gameState.playerX;
          return;
        }
        const oldSide = coke.side;
        if (coke3On) cokeMove3(dt); else {
          if (coke.auto && gameState.isMovingLeft) coke.auto = false;
          if (coke.auto) {
            gameState.facing = 1;
            if (!gameState.isMovingRight) gameState.playerX += RUN_SPEED * dt;
            if (gameState.playerX >= COKE_WIDTH - 46) { gameState.playerX = COKE_WIDTH - 46; coke.auto = false; }
          }
        }
        cokeDebrisStop();
        coke.moved = Math.abs(gameState.playerX - coke.px) > 1 || Math.abs(coke.side - oldSide) > 0.02;
        if (coke.moved) coke.run += dt * 13;
        if (!cheats.god && coke.triggered && !coke.moving && !coke.top && (!coke.down || coke.side < CZ_DSM_SIDE)) gameState.playerX = Math.max(gameState.playerX, coke.dsm + 36); // сквозь стоящую ДСМ не пройти
        coke.px = gameState.playerX;
        if (coke.jump >= 0 || coke.down || coke.top || coke.drop) return;
        const pit = coke.pits.find(h => h.open && Math.abs(gameState.playerX - h.x) < PIT_W / 2 - 6);
        if (pit) { coke.fall = { x: pit.x, t: 0, stage: 0, hop: -1 }; gameState.playerX = coke.px = pit.x; }
      }

      function drawCokePits(g) {
        coke.pits.forEach(h => {
          const l = h.x - PIT_W / 2;
          if (h.open) {
            cokePoly('#120e0c', l, g, l + PIT_W, g, l + PIT_W - 6, g + 34, l + PIT_W, g + 90, l + PIT_W - 4, g + 176, l + 5, g + 176, l, g + 85, l + 7, g + 28);
            cokeRect(l - 12, g, 14, 8, '#a4522f'); cokeRect(l + PIT_W - 2, g, 14, 8, '#a4522f');
            cokeRect(l + 8, g + 168, 22, 8, '#6b3a26'); cokeRect(l + 62, g + 170, 26, 6, '#6b3a26');
            const d = h.t - CRUMBLE_TIME;
            if (h.shaky && d < 0.5) for (let k = 0; k < 4; k++) cokeRect(l + 6 + k * 24, g + d * d * (260 + k * 60), 20, 10, '#a4522f');
            return;
          }
          const a = h.t >= 0 ? 3 : 0;
          for (let k = 0; k < 5; k++) {
            const dy = a * Math.sin(h.t * 55 + k * 2);
            cokeRect(l + k * 20 + 1, g + dy, 18, 16, k % 2 ? '#a4522f' : '#8f4426');
          }
          const q = h.t < 0 ? 0 : h.t / CRUMBLE_TIME; // трещины растут, пока по кирпичу бегут
          cokeLine('#2b1a12', 2, l + 30, g, l + 44, g + 15); cokeLine('#2b1a12', 2, l + 70, g + 2, l + 58, g + 16);
          for (let k = 0; k < Math.ceil(q * 6); k++) {
            const cx = l + 8 + (k * 37) % 84;
            cokeLine('#120e0c', 3, cx, g, cx + 7, g + 8); cokeLine('#120e0c', 3, cx + 7, g + 8, cx + 1, g + 17);
          }
        });
      }

      // героиня: прыжок, падение, подъём и бег
      function drawCokeHero(g, drink) {
        if (coke.dead) { czDrawBody2(g); return; }
        if (coke.drop) return; // прыжок рисуется поверх перил
        g = cokeG(g);
        const x = gameState.playerX, f = coke.fall;
        const opts = { facing: gameState.facing, isPlayer: true, walkPhase: 0, drinksCount: gameState.heldDrinks.length, drinkingOffset: drink, playerOutfit: gameState.playerOutfit };
        if (f) {
          if (f.t < FALL_DOWN + FALL_LIE) {
            const p = Math.min(1, f.t / FALL_DOWN);
            ctx.save(); ctx.translate(x + 45 * p, g + PIT_Y * p * p); ctx.rotate(-p * Math.PI / 2);
            drawCharacter(0, 0, opts);
            ctx.restore();
          } else {
            const p = Math.min(1, (f.t - FALL_DOWN - FALL_LIE) / FALL_CLIMB);
            drawCokeRunner(x, g + PIT_Y * Math.max(0, 1 - p * 1.4), 1, f.t * 7);
          }
          return;
        }
        const j = coke.jump < 0 ? 0 : coke.jump / JUMP_TIME, y = g - 4 * JUMP_HIGH * j * (1 - j);
        if (coke.jump >= 0) drawCokeRunner(x, y, gameState.facing, 1.2);
        else if (coke.moved) drawCokeRunner(x, y, gameState.facing, coke.run);
        else drawCharacter(x, y, opts);
      }

      function drawCokeRunner(x, y, facing, ph) {
        const outfit = gameState.playerOutfit, towel = outfit === 'towel', civil = outfit === 'civilian';
        const jacket = towel ? '#f472b6' : civil ? '#f5ead6' : '#4b5563', skin = '#f8d5b8';
        const pants = towel ? '#f1c2a0' : civil ? '#334155' : '#3f444c';
        const limb = (color, w, ...p) => {
          ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p[0], p[1]);
          ctx.lineTo(p[2], p[3]); ctx.lineTo(p[4], p[5]); ctx.stroke();
        };
        const leg = s => {
          const a = Math.sin(s) * 0.8, b = a - 0.25 - Math.max(0, Math.cos(s)) * 1.3;
          const kx = Math.sin(a) * 16, ky = -32 + Math.cos(a) * 16, fx = kx + Math.sin(b) * 15, fy = ky + Math.cos(b) * 15;
          limb(pants, 8, 0, -32, kx, ky, fx, fy);
          cokeRect(fx - 4, fy - 3, 11, 5, towel ? '#e2b08d' : civil ? '#64748b' : '#111827');
        };
        const arm = s => {
          const a = -Math.sin(s) * 1.1, ex = Math.sin(a) * 13, ey = -56 + Math.cos(a) * 13;
          const hx = ex + Math.sin(a + 1.5) * 12, hy = ey + Math.cos(a + 1.5) * 12;
          limb(towel ? skin : jacket, 6.5, 0, -56, ex, ey, hx, hy);
          cokeRect(hx - 3, hy - 3, 6, 6, skin);
        };
        ctx.save(); ctx.translate(x, y - Math.abs(Math.cos(ph)) * 3); ctx.scale(facing, 1);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        leg(ph + Math.PI);
        ctx.save(); ctx.translate(0, -32); ctx.rotate(0.22); ctx.translate(0, 32);
        arm(ph + Math.PI);
        ctx.restore();
        leg(ph);
        ctx.translate(0, -32); ctx.rotate(0.22); ctx.translate(0, 32); // наклон вперёд
        if (civil) cokeRect(-21, -60, 11, 28, '#111827');
        cokeRect(-12, -64, 24, 36, jacket);
        if (!civil && !towel) {
          cokeRect(-12, -64, 5, 18, '#dc2626'); cokeRect(7, -64, 5, 18, '#dc2626');
          cokeRect(-12, -46, 24, 3.5, '#f8fafc'); cokeRect(-2, -58, 8, 3, '#0057b7'); cokeRect(-2, -55, 8, 3, '#ffd700');
        }
        // волосы развеваются назад
        const w1 = Math.sin(ph * 2) * 4, w2 = Math.sin(ph * 2 + 1.7) * 5;
        ctx.fillStyle = '#c2410c'; ctx.beginPath(); ctx.moveTo(-2, -86);
        ctx.quadraticCurveTo(-22, -88 + w1, -36, -74 + w2);
        ctx.quadraticCurveTo(-24, -76 + w1, -22, -70);
        ctx.quadraticCurveTo(-28, -64 + w1, -34, -60 + w1);
        ctx.quadraticCurveTo(-16, -60 + w2, -5, -68); ctx.fill();
        ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -76, 11, 0, Math.PI * 2); ctx.fill();
        cokeRect(3, -78, 2.5, 2.5, '#1e293b');
        if (!towel) {
          ctx.fillStyle = civil ? '#1e293b' : '#f8fafc'; ctx.beginPath(); ctx.arc(0, -82, 12.5, Math.PI, 0); ctx.fill();
          cokeRect(-13, -83, civil ? 26 : 28, 4, ctx.fillStyle);
          if (civil) [-9, 9].forEach(px => { ctx.beginPath(); ctx.arc(px, -91, 4.2, 0, Math.PI * 2); ctx.fill(); });
          else drawMetinvestEmblem(ctx, 5, -89, 4.2);
        }
        drawWet(playerWet, 0, 0);
        arm(ph);
        ctx.restore();
      }

      function cokeRect(x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
      function cokePoly(color, ...p) {
        ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(p[0], p[1]);
        for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
        ctx.closePath(); ctx.fill();
      }
      function cokeLine(color, w, x1, y1, x2, y2) {
        ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
      // объёмный блок: лицевая, верхняя и боковая грани
      function cokeBox(x, y, w, h, front, top, side, d = 26) {
        const e = d * 0.65;
        cokePoly(top, x, y, x + d, y - e, x + w + d, y - e, x + w, y);
        cokePoly(side, x + w, y, x + w + d, y - e, x + w + d, y + h - e, x + w, y + h);
        cokeRect(x, y, w, h, front);
      }
      function cokeRail(x, y, w) { // жёлтое ограждение
        for (let k = 0; k <= w; k += 36) cokeRect(x + k, y - 34, 4, 34, '#eab308');
        cokeRect(x, y - 35, w + 4, 5, '#facc15'); cokeRect(x, y - 18, w + 4, 3, '#ca8a04');
      }
      function cokeStairs(x1, y1, x2, y2) {
        cokeLine('#565b60', 12, x1 + 22, y1 - 14, x2 + 22, y2 - 14);
        for (let k = 0; k <= 10; k++) {
          const x = x1 + (x2 - x1) * k / 10, y = y1 + (y2 - y1) * k / 10;
          cokeLine('#8b9095', 4, x, y, x + 22, y - 14);
          cokeRect(x, y - 36, 3, 36, '#eab308');
        }
        cokeLine('#a8adb2', 10, x1, y1, x2, y2); cokeLine('#facc15', 5, x1, y1 - 36, x2, y2 - 36);
      }

      function drawCoke(groundY, viewW) {
        const left = cameraX - 20, right = cameraX + viewW + 20, g = groundY, w = right - left;
        cokeRect(left, g - 900, w, 900, '#8fb4d0'); // небо
        for (let i = 0; i <= COKE_DOORS + 6; i++) {
          const x = COKE_FIRST + i * COKE_STEP;
          if (x < left - COKE_STEP || x > right + COKE_STEP) continue;
          cokeRect(x - 65, g - 440, COKE_STEP, 440, '#201b19');
          const d = coke && coke.fire.get(i);
          const warn = d && d.t < d.warn, open = d && d.t >= d.warn;
          if (warn) { // телеграф
            ctx.save(); ctx.shadowColor = '#ff5a1f'; ctx.shadowBlur = 35;
            cokeRect(x - 34, g - 404, 68, 370, d.long ? (Math.floor(d.t * 4) % 2 ? '#ffd21f' : '#ff9a1f') : (Math.floor(d.t * 10) % 2 ? '#ff1f0a' : '#8f1206'));
            ctx.restore();
          }
          cokeRect(x - 28, g - 398, 56, 360, open ? '#ffb020' : '#35302d');
          if (open) cokeRect(x - 12, g - 390, 24, 345, '#ffe77a');
          else {
            cokeRect(x - 16, g - 378, 32, 320, warn ? '#a5421c' : '#4a423d');
            cokeRect(x - 16, g - 378, 5, 320, '#6a5f57');
            [-390, -300, -160, -64].forEach(h => { cokeRect(x - 24, g + h, 48, 16, '#171311'); cokeRect(x - 8, g + h + 3, 16, 10, '#7a6e64'); });
          }
          cokeBox(x + 44, g - 440, 24, 420, '#3f3733', '#5a4f48', '#282220', 10); // стойка
          if (i >= 0 && i < COKE_DOORS) {
            ctx.fillStyle = '#f1ece0'; ctx.font = 'bold 24px Inter, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(COKE_TOP_NUM - i, x, g - 412);
          }
        }
        cokeEndWall(g);
        cokeRect(left, g - 500, w, 62, '#2b2624'); cokeRect(left, g - 500, w, 8, '#514a45'); // верх батареи
        cokeRect(left, g - 486, w, 24, '#4b4f54'); cokeRect(left, g - 484, w, 6, '#777d83'); // газопровод
        cokeRail(Math.floor(left / 36) * 36, g - 500, Math.ceil(w / 36) * 36 + 36);
        czDrawRoof2(g);
        cokeRect(left, g - 30, w, 30, '#6d655d'); cokeRect(left, g - 30, w, 5, '#9a9086'); // уступ под дверями
        // верхний уровень: рампа обслуживания дверей
        cokeRect(left, g, w, 16, '#8b847b'); cokeRect(left, g, w, 4, '#b7b0a5');
        cokeRect(left, g + 16, w, COKE_DROP, '#6f665d'); cokeRect(left, g + 16, w, 12, '#3f3934'); // подпорная стена
        for (let x = Math.floor(left / 130) * 130; x < right; x += 130) {
          cokeRect(x, g + 28, 16, COKE_DROP - 28, '#59514a');
          cokeRect(x + 45, g + 80, 50, 36, '#342f2b');
        }
        cokeRect(left, g + 140, w, 7, '#b9932a'); cokeRect(left, g + 156, w, 5, '#4b4f54'); // трубы
        if (coke && !coke.down) drawCokePits(g);
        // нижний уровень: пол, шпалы и рельс ДСМ
        const f = g + COKE_DROP;
        cokeRect(left, f, w, 600, '#4a4540');
        for (let x = Math.floor(left / 44) * 44; x < right; x += 44) cokeRect(x, f + 10, 22, 16, '#2f251f');
        cokeRect(left, f, w, 10, '#9ca3af'); cokeRect(left, f, w, 3, '#e5e7eb');
        drawDebris2(g);
        czDraw2(g, false);
        drawLadders2(g);
      }

      // ДСМ: px — передний край, колёса стоят на рельсе g
      function drawDSM(px, g, t, moving) {
        const x = px - 520;
        [x + 60, x + 360].forEach(bx => { // ходовые тележки
          cokeBox(bx, g - 62, 120, 30, '#4b4743', '#6b665f', '#2e2b28', 18);
          [bx + 28, bx + 92].forEach(wx => { // колесо как у вагона: реборда, обод, спицы
            const disc = (color, r) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(wx, g - 27, r, 0, Math.PI * 2); ctx.fill(); };
            disc('#55595d', 29); disc('#c9ced3', 25); disc('#3a3d40', 22); disc('#1c1a19', 16);
            const a = px / 27;
            for (let k = 0; k < 4; k++) {
              const u = a + k * Math.PI / 4;
              cokeLine('#8d9094', 3, wx - Math.cos(u) * 17, g - 27 - Math.sin(u) * 17, wx + Math.cos(u) * 17, g - 27 + Math.sin(u) * 17);
            }
            disc('#c9ced3', 6); disc('#1c1a19', 2);
          });
        });
        cokeBox(x + 20, g - 190, 470, 128, '#8d9094', '#b4b8bc', '#5d6064', 34); // главная рама
        [x + 55, x + 215].forEach(ox => { // окна в раме
          ctx.fillStyle = '#26282b'; ctx.beginPath(); ctx.roundRect(ox, g - 174, 120, 90, 30); ctx.fill();
          cokeLine('#54585c', 8, ox + 10, g - 90, ox + 110, g - 168);
        });
        const tank = ctx.createLinearGradient(0, g - 165, 0, g - 80); // ресивер
        tank.addColorStop(0, '#d5dde0'); tank.addColorStop(1, '#5f6a70');
        ctx.fillStyle = tank; ctx.beginPath(); ctx.roundRect(x + 360, g - 165, 120, 84, 40); ctx.fill();
        [x + 40, x + 180, x + 320, x + 430].forEach(cx => cokeBox(cx, g - 560, 20, 370, '#73777b', '#999da1', '#4c4f53', 16)); // колонны
        [x + 60, x + 200].forEach(cx => { cokeLine('#5d6166', 8, cx, g - 195, cx + 120, g - 305); cokeLine('#5d6166', 8, cx, g - 305, cx + 120, g - 195); });
        cokeRail(x + 36, g - 204, 450);
        cokeBox(x, g - 204, 490, 18, '#6c7075', '#a3a7ab', '#494c50', 34); // палуба 1
        cokeBox(x + 200, g - 300, 120, 96, '#c9a227', '#e6c24a', '#8c701a'); // кабина
        cokeRect(x + 214, g - 286, 42, 40, '#bfe3f5'); cokeRect(x + 266, g - 286, 42, 40, '#bfe3f5');
        cokeBox(x + 30, g - 318, 430, 18, '#6c7075', '#a3a7ab', '#494c50', 30); // палуба 2
        cokeRail(x + 34, g - 320, 420);
        cokeBox(x + 90, g - 392, 190, 72, '#77736c', '#9d988f', '#4f4c47'); // машинное отделение
        for (let k = 0; k < 6; k++) cokeRect(x + 110 + k * 26, g - 378, 12, 44, '#3c3935');
        cokeBox(x + 30, g - 462, 430, 18, '#6c7075', '#a3a7ab', '#494c50', 30); // палуба 3
        cokeRail(x + 34, g - 464, 420);
        cokeStairs(x + 60, g - 318, x + 170, g - 462);
        cokeBox(x + 250, g - 534, 160, 72, '#77736c', '#9d988f', '#4f4c47');
        cokeBox(x + 20, g - 578, 450, 26, '#5f6367', '#8f9397', '#3f4246'); // верхняя балка
        cokeBox(x + 476, g - 560, 30, 500, '#565a5f', '#888c90', '#34373a', 14); // штанга съёма двери
        [g - 500, g - 370, g - 250, g - 130].forEach(y => {
          cokeBox(x + 506, y, 14, 30, '#2b2d30', '#666', '#1a1b1d', 8);
          for (let k = 0; k < 4; k++) cokeRect(x + 478, y + 40 + k * 8, 26, 5, k % 2 ? '#111' : '#facc15');
        });
        cokeStairs(x - 70, g - 4, x + 80, g - 204);
        cokeStairs(x + 130, g - 204, x + 30, g - 318);
        cokeRail(x, g - 186, 190);
        cokeRect(x + 190, g - 142, 130, 36, '#e5e7eb');
        ctx.fillStyle = '#111827'; ctx.font = 'bold 30px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ДСМ', x + 255, g - 114);
        ctx.fillStyle = moving && Math.floor(t * 4) % 2 ? '#ff2d1a' : '#7f1d1d';
        ctx.beginPath(); ctx.arc(x + 460, g - 596, 14, 0, Math.PI * 2); ctx.fill();
      }

      // клуб пламени рисуется один раз и дальше только копируется (без лагов)
      const cokePuffs = ['220,38,38', '249,115,22', '253,224,71'].map(rgb => {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const p = c.getContext('2d'), grad = p.createRadialGradient(32, 32, 4, 32, 32, 32);
        grad.addColorStop(0, 'rgba(' + rgb + ',1)'); grad.addColorStop(0.55, 'rgba(' + rgb + ',0.8)'); grad.addColorStop(1, 'rgba(' + rgb + ',0)');
        p.fillStyle = grad; p.fillRect(0, 0, 64, 64);
        return c;
      });

      // струя из щели двери по всей высоте: расширяется на выходе и уходит вправо-вниз, на зрителя
      function drawCokeFlame(x, g, t, grow) {
        const top = g - 392, h = 350, reach = COKE_HALF * grow;
        cokePoly('rgba(234,88,12,0.55)', x - 10, top, x + reach, top + 44, x + reach, g + 8, x - reach, g + 8, x - 16, top + h - 20);
        cokePuffs.forEach((puff, layer) => {
          const len = [1, 0.75, 0.45][layer];
          for (let row = 0; row <= 8; row++) for (let k = 0; k < 4; k++) {
            const s = (k / 4 + t * 1.8 + row * 0.13) % 1; // 0 у двери, 1 на выходе
            const r = (15 + s * 30) * [1, 0.72, 0.46][layer] * grow;
            const px = x + s * len * 34 * grow + Math.sin(row * 2.3 + k * 1.7 + t * 9) * s * len * (reach - 34);
            const py = top + row * h / 8 + s * len * 42 + Math.sin(t * 13 + row + k) * 5;
            ctx.globalAlpha = 1 - s * 0.35;
            ctx.drawImage(puff, px - r, py - r, r * 2, r * 2);
          }
        });
        ctx.globalAlpha = 1;
      }

      function drawCokeFront(groundY) { // огонь и ДСМ поверх героини
        if (!coke) return;
        const g = groundY;
        coke.fire.forEach((d, i) => {
          if (d.t >= d.warn) drawCokeFlame(COKE_FIRST + i * COKE_STEP, g, coke.time + i * 0.37, Math.min(1, 0.4 + (d.t - d.warn) * 6));
        });
        // ограждение по краю рампы (перед героиней)
        const from = Math.floor(cameraX / 60) * 60 - 60, to = cameraX + innerWidth * 2.5;
        cokeFrontRail(g, from, to);
        // ДСМ стоит колёсами на нижних рельсах, палуба — на уровне рампы
        const f = g + COKE_DROP;
        ctx.save(); ctx.translate(coke.dsm, f); ctx.scale(DSM_SCALE, DSM_SCALE); ctx.translate(-coke.dsm, -f);
        drawDSM(coke.dsm, f, coke.time, coke.moving);
        ctx.restore();
        czDrawDrop2(g);
        czDraw2(g, true);
      }

      function drawCokeHud(cw, ch) {
        if (!coke) return;
        if (coke.hit > 0.9) cokeRect(0, 0, cw, ch, 'rgba(255,60,0,.25)');
        const msg = coke.dead ? (coke.dead.kind === 'crush' ? 'ДСМ задавила!' : '') : coke.fall && coke3On && coke.fall.t > FALL_DOWN + FALL_LIE3 ? 'Выбирайся: жми «Прыжок»' : coke.hit > 0.3 ? (coke.down ? (coke.downTime > 0.4 ? 'Укусили!' : '') : 'Горячо!') : '';
        ctx.save(); ctx.textAlign = 'center'; ctx.font = 'bold 18px Inter, sans-serif';
        ctx.fillText('❤️'.repeat(coke.lives), cw / 2, msg ? 78 : 36);
        if (!msg && !coke.down && !coke.top && !coke.climb && !coke.dead && coke.time > 2 && gameState.playerX < cokeDoorX(66)) {
          ctx.fillStyle = '#fde047'; ctx.fillText(touch3 ? 'Спрыгнуть с рампы: свайп вниз' : 'Спрыгнуть с рампы: ↓ или S', cw / 2, 100);
        }
        if (!msg) { ctx.restore(); return; }
        cokeRect(cw / 2 - 110, 14, 220, 40, 'rgba(0,0,0,.75)');
        ctx.fillStyle = '#fde047'; ctx.fillText(msg, cw / 2, 40); ctx.restore();
      }

      // --- 3D-ВИД ОТ ПЕРВОГО ЛИЦА (кнопка 4). Игра та же, что и в 2D: здесь только картинка ---
      let coke3 = null, coke3On = false, coke3Fail = false;
      const look3 = { yaw: 0, pitch: 0, id: null, x: 0, y: 0 };
      const keys3 = new Set(), stick3 = { x: 0, y: 0, id: null }, touch3 = matchMedia('(pointer: coarse)').matches;
      addEventListener('keydown', e => keys3.add(e.code));
      addEventListener('keyup', e => keys3.delete(e.code));
      addEventListener('blur', () => keys3.clear());
      // фиксированный стик для телефона
      const stickBase = document.createElement('div'), stickKnob = document.createElement('div');
      stickBase.style.cssText = 'position:fixed;left:max(18px,env(safe-area-inset-left));bottom:16px;width:132px;height:132px;border-radius:50%;z-index:20;display:none;touch-action:none;background:rgba(15,23,42,.55);border:2px solid rgba(250,204,21,.7)';
      stickKnob.style.cssText = 'position:absolute;left:38px;top:38px;width:52px;height:52px;border-radius:50%;background:#facc15;pointer-events:none';
      stickBase.appendChild(stickKnob); document.body.appendChild(stickBase);
      function moveStick(x, y) {
        const d = Math.max(1, Math.hypot(x, y));
        stick3.x = x / d; stick3.y = y / d;
        stickKnob.style.transform = 'translate(' + stick3.x * 40 + 'px,' + stick3.y * 40 + 'px)';
      }
      const stickAt = e => { const r = stickBase.getBoundingClientRect(); moveStick((e.clientX - r.left - r.width / 2) / 40, (e.clientY - r.top - r.height / 2) / 40); };
      stickBase.addEventListener('pointerdown', e => { e.preventDefault(); stick3.id = e.pointerId; stickBase.setPointerCapture(e.pointerId); stickAt(e); });
      stickBase.addEventListener('pointermove', e => { if (e.pointerId === stick3.id) stickAt(e); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => stickBase.addEventListener(n, e => { if (e.pointerId === stick3.id) { stick3.id = null; moveStick(0, 0); } }));
      stickBase.addEventListener('contextmenu', e => e.preventDefault());

      // ходьба в 3D: вперёд — туда, куда смотришь; можно ходить и по ширине рампы
      function cokeMove3(dt) {
        gameState.playerX = coke.px; // стрелки 2D здесь не действуют
        const key = (a, b) => keys3.has(a) || keys3.has(b) ? 1 : 0;
        let fwd = key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown') - stick3.y;
        let side = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') + stick3.x;
        const d = Math.max(1, Math.hypot(fwd, side)); fwd /= d; side /= d;
        if (coke.auto && fwd < -0.5) coke.auto = false;
        const c = Math.cos(look3.yaw), n = Math.sin(look3.yaw), step = RUN_SPEED * dt;
        const along = coke.auto ? 1 : c * fwd + n * side, across = coke.auto ? c * side : c * side - n * fwd;
        if (climbTry3(fwd, along, across)) return; // лестница: заходим просто шагом
        gameState.playerX = Math.max(46, Math.min(COKE_WIDTH - 46, gameState.playerX + along * step));
        const lo = coke.top ? -2.45 : coke.down ? CZ_SIDE_MIN : -1.4, hi = coke.top ? -1.55 : coke.down ? CZ_SIDE_MAX : 1.35;
        coke.side = Math.max(lo, Math.min(hi, coke.side + across * step / 50));
        // прыжок у правых перил в сторону дороги — перелезла и спрыгнула
        if (!coke.down && !coke.top && coke.jump > 0.08 && coke.side >= 1.3 && across > 0.3) czDrop();
        if (Math.abs(along) > 0.1) gameState.facing = along < 0 ? -1 : 1;
        if (gameState.playerX >= COKE_WIDTH - 46) coke.auto = false;
      }
      const view3Button = document.createElement('button');
      view3Button.type = 'button';
      view3Button.style.cssText = dsmButton.style.cssText;
      Object.assign(view3Button.style, { left: 'auto', right: '12px', bottom: 'auto', top: '64px', transform: 'none', padding: '8px 14px' });
      document.body.appendChild(view3Button);
      const hud3 = document.createElement('div');
      hud3.style.cssText = 'position:fixed;left:50%;top:58px;transform:translateX(-50%);z-index:20;display:none;pointer-events:none;text-align:center;font:700 16px Inter,sans-serif;color:#fde047;text-shadow:0 1px 3px #000;white-space:pre';
      document.body.appendChild(hud3);
      function toggleView3() {
        if (cokeBusy() || coke3Fail) return;
        coke3On = !coke3On; keys3.clear(); moveStick(0, 0);
        gameState.isMovingLeft = gameState.isMovingRight = false;
        look3.yaw = gameState.facing < 0 ? Math.PI : 0; look3.pitch = 0;
        if (coke3On && !touch3) { // ПК: сразу захватываем мышь, курсор пропадает
          try {
            if (!coke3) coke3 = buildCoke3();
            coke3.el.style.display = 'block';
            coke3.el.requestPointerLock()?.catch(() => {});
          } catch (e) { console.warn(e); }
        } else if (!coke3On && document.pointerLockElement) document.exitPointerLock();
      }
      view3Button.addEventListener('pointerdown', e => { e.preventDefault(); toggleView3(); });
      addEventListener('keydown', e => { if (!e.repeat && (e.code === 'Digit4' || e.code === 'Numpad4')) toggleView3(); });
      const clamp3 = (v, m) => Math.max(-m, Math.min(m, v));

      function buildCoke3() {
        const T = THREE, r = new T.WebGLRenderer({ antialias: true }), el = r.domElement;
        el.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:none;touch-action:none';
        document.getElementById('gameCanvas').after(el);
        r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
        // телефон: ведём пальцем; ПК: клик захватывает мышь (Esc — отпустить)
        el.addEventListener('pointerdown', e => {
          if (e.pointerType === 'mouse') {
            if (document.pointerLockElement === el) { if (coke && coke.down) cokeAction(); }
            else try { el.requestPointerLock()?.catch(() => {}); } catch (err) {}
            return;
          }
          look3.id = e.pointerId; look3.x = e.clientX; look3.y = e.clientY;
        });
        el.addEventListener('pointerup', () => { sprayHeldDown = false; });
        el.addEventListener('pointermove', e => {
          if (e.pointerType === 'mouse') {
            if (document.pointerLockElement !== el && !e.buttons) return;
            if (coke && coke.fall) return;
            look3.yaw -= e.movementX * 0.003; look3.pitch = clamp3(look3.pitch - e.movementY * 0.003, 1.2);
          } else if (e.pointerId === look3.id && !(coke && coke.fall)) {
            look3.yaw -= (e.clientX - look3.x) * 0.008;
            look3.pitch = clamp3(look3.pitch - (e.clientY - look3.y) * 0.005, 1.2);
            look3.x = e.clientX; look3.y = e.clientY;
          }
        });
        const scene = new T.Scene(), cam = new T.PerspectiveCamera(70, 1, 0.1, 90);
        scene.background = new T.Color(); scene.fog = new T.Fog(0, 18, 70);
        const hemi = new T.HemisphereLight(0xfff0d8, 0x443c36, 2); scene.add(hemi);
        const sun = new T.DirectionalLight(0xffdfae, 1.5); sun.position.set(6, 9, 4); scene.add(sun);
        const cube = new T.BoxGeometry(1, 1, 1), mats = {};
        const mat = c => mats[c] || (mats[c] = new T.MeshLambertMaterial({ color: c }));
        const box = (c, x, y, z, w, h, d, p = scene) => {
          const m = new T.Mesh(cube, typeof c === 'string' ? mat(c) : c); m.position.set(x, y, z); m.scale.set(w, h, d); p.add(m); return m;
        };
        const label = (text, w, h, bg, color) => {
          const c = document.createElement('canvas'); c.width = 128; c.height = 64;
          const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 128, 64);
          g.fillStyle = color; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 34);
          return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c) }));
        };
        const end = COKE_WIDTH / 50, mid = -end / 2, len = end + 20;

        // рампа из кусков: на местах провалов — дыры
        let from = -10;
        [...COKE_PITS.map(p => [(p[0] - PIT_W / 2) / 50, (p[0] + PIT_W / 2) / 50]), [end + 10, 0]].forEach(([a, b]) => {
          box('#8b847b', 0, -0.2, -(from + a) / 2, 3.4, 0.4, a - from); from = b;
        });
        const holes = [], covers = []; // ямы и «заплатки», которые показываются, когда героиня внизу
        const bricks = COKE_PITS.map(([x, shaky]) => {
          const z = -x / 50, l = PIT_W / 50, hole = new T.Group(); scene.add(hole); holes.push(hole);
          covers.push(box('#8b847b', 0, -0.2, z, 3.4, 0.4, l));
          box('#140f0c', 0, -3.4, z, 3.4, 0.2, l, hole);
          [-1.75, 1.75].forEach(x => box('#6b3a26', x, -1.9, z, 0.1, 3, l, hole));          // стенки ямы
          [-1, 1].forEach(s => box('#7a3f2a', 0, -1.9, z + s * (l / 2 + 0.05), 3.4, 3, 0.1, hole));
          box('#a4522f', 0, -2.25, z - l / 2 + 0.3, 3.4, 0.3, 0.6, hole);                   // ступенька, чтобы выбраться
          box('#facc15', 0, -2.11, z - l / 2 + 0.58, 3.4, 0.06, 0.06, hole);                // жёлтый край, чтобы было видно
          [-1.2, -0.4, 0.4, 1.2].forEach(x => box('#8f4426', x, -2.25, z - l / 2 + 0.31, 0.04, 0.32, 0.61, hole));
          [-1, 1].forEach(s => box('#a4522f', 0, -0.05, z + s * (l / 2 + 0.1), 3.4, 0.12, 0.2, hole)); // край из кирпича
          if (!shaky) return null;
          const g = new T.Group(); g.position.z = z; hole.add(g);
          for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) box((i + k) % 2 ? '#a4522f' : '#8f4426', -1.4 + i * 0.56, -0.1, -0.75 + k * 0.5, 0.52, 0.2, 0.46, g);
          return g;
        });

        // нижний путь, рельсы, ограждение, батарея
        box('#4a4540', 3, -4.8, mid, 14, 0.2, len);
        [-1.6, 1.6, 4.8].forEach(x => box('#9ca3af', x, -4.6, mid, 0.15, 0.2, len));
        box('#6f665d', -1.9, -2.5, mid, 0.4, 4.6, len);
        cokeRail3(box, end);
        buildLadders3(box);
        buildDebris3(box);
        box('#6f665d', -2, 3.3, -(COKE_FIRST - 110) / 50, 1.2, 7.2, 1.2); // торец: начало печи
        box('#201b19', -2.4, 3, mid, 0.4, 6.4, len);
        box('#2b2624', -2, 6.6, mid, 1.2, 1, len);
        box('#4b4f54', -1.5, 5.8, mid, 0.4, 0.4, len);
        const doors = [];
        for (let i = 0; i < COKE_DOORS; i++) {
          const z = -(COKE_FIRST + i * COKE_STEP) / 50;
          const m = new T.MeshLambertMaterial({ color: '#4a423d' });
          box(m, -2.1, 2.3, z, 0.2, 4.4, 1.2);
          [0.6, 1.9, 3.4].forEach(y => box('#171311', -1.98, y, z, 0.1, 0.25, 1.4));
          box('#3f3733', -2, 2.5, z - COKE_STEP / 100, 0.5, 5.4, 0.45);
          const n = label(COKE_TOP_NUM - i, 1, 0.5, '#f1ece0', '#111');
          n.position.set(-1.95, 4.9, z); n.rotation.y = Math.PI / 2; scene.add(n);
          doors.push({ m, z, fire: null });
        }

        // ДСМ: передняя грань в z = 0 группы
        const dsm = new T.Group(); scene.add(dsm);
        [-1.6, 1.6, 4.8].forEach(x => [0.3, 5, 9].forEach(z => box('#73777b', x, 0.6, z, 0.35, 10.6, 0.35, dsm)));
        [0, 2.8, 5.8].forEach(y => box('#8d9094', 1.6, y - 0.3, 4.6, 6.8, 0.35, 9.4, dsm));
        box('#5f6367', 1.6, 5.9, 0.3, 7, 0.6, 0.6, dsm);
        box('#c9a227', 3.6, 1.2, 1.4, 1.8, 2.2, 1.8, dsm);
        box('#bfe3f5', 3.6, 1.7, 0.45, 1.4, 0.8, 0.1, dsm);
        for (let k = 0; k < 8; k++) box(k % 2 ? '#111111' : '#facc15', -1.5 + k * 0.45, 0.6, 0, 0.45, 0.6, 0.4, dsm);
        // железнодорожные колёса под каждой стойкой: обод, реборда, ступица, спицы
        const disc = new T.CylinderGeometry(1, 1, 1, 20), wheels = [];
        const round = (color, r, width, x, p) => {
          const m = new T.Mesh(disc, mat(color)); m.rotation.z = Math.PI / 2; m.position.x = x; m.scale.set(r, width, r); p.add(m);
        };
        [-1.6, 1.6, 4.8].forEach(x => [0.3, 5, 9].forEach(z => {
          const w = new T.Group(); w.position.set(x, -4.05, z); dsm.add(w); wheels.push(w);
          round('#3a3d40', 0.45, 0.24, 0, w);
          round('#8d9094', 0.55, 0.07, -0.14, w);
          [-0.19, 0.13].forEach(o => {
            round('#1c1a19', 0.3, 0.02, o, w); round('#c9ced3', 0.11, 0.08, o, w);
            box('#c9ced3', o, 0, 0, 0.04, 0.74, 0.09, w); box('#c9ced3', o, 0, 0, 0.04, 0.09, 0.74, w);
          });
          box('#4b4743', x, -3.45, z, 0.62, 0.3, 0.8, dsm); // букса
        }));
        const sign = label('ДСМ', 2.4, 1.2, '#e5e7eb', '#111827');
        sign.position.set(0, 2, -0.25); sign.rotation.y = Math.PI; dsm.add(sign);
        const lamp = box(new T.MeshBasicMaterial(), 0, 3.3, -0.1, 0.45, 0.45, 0.45, dsm);

        const flames = cokePuffs.map(c => new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: 0.7, depthWrite: false }));
        const drops = new Float32Array(600 * 6), geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(drops, 3));
        const rain = new T.LineSegments(geo, new T.LineBasicMaterial({ color: '#cfe0f5', transparent: true, opacity: 0.55 }));
        rain.frustumCulled = false; scene.add(rain);
        return { T, r, el, scene, cam, hemi, doors, bricks, holes, covers, wheels, dsm, lamp, flames, rain, drops, w: 0, h: 0 };
      }

      function drawCoke3(v) {
        const { T, r, el, scene, cam, doors } = v, t = Date.now() * 0.001;
        if (v.w !== el.clientWidth || v.h !== el.clientHeight) {
          v.w = el.clientWidth; v.h = el.clientHeight;
          r.setSize(v.w, v.h, false); cam.aspect = v.w / v.h; cam.updateProjectionMatrix();
        }
        // глаза героини: бег, прыжок, падение и подъём
        let y = 1.7, tilt = 0;
        const f = coke.fall;
        if (f) {
          const down = Math.min(1, f.t / FALL_DOWN), up = Math.max(0, Math.min(1, (f.t - FALL_DOWN - FALL_LIE3) / 0.4));
          if (f.hop >= 0) { const p = Math.min(1, f.hop / HOP_TIME); y = PIT_EYE[f.stage] + (PIT_EYE[f.stage + 1] - PIT_EYE[f.stage]) * p + Math.sin(Math.PI * p) * 0.6; }
          else if (f.stage) y = PIT_EYE[f.stage];
          else { y = 1.7 - 4.6 * down * down + 1.3 * up; tilt = 1.1 * down * (1 - up); }
        } else if (coke.jump >= 0) { const j = coke.jump / JUMP_TIME; y += 6.2 * j * (1 - j); }
        else if (coke.moved) y += Math.abs(Math.sin(coke.run)) * 0.1;
        y += coke.climb ? coke.climb.y3 : coke.top ? ROOF_Y : CZ_FLOOR * czLevel() + 1.2 * czArc();
        if (f) { // в яме камера сама смотрит на ступеньку, крутить нельзя
          const up = f.t > FALL_DOWN + FALL_LIE3, want = !up ? 0 : f.hop >= 0 || f.stage ? 0.45 : -0.5;
          look3.yaw = Math.atan2(Math.sin(look3.yaw), Math.cos(look3.yaw)) * 0.8;
          look3.pitch += (want - look3.pitch) * 0.15;
        }
        cam.position.set(coke.side, y, -gameState.playerX / 50);
        cam.rotation.set(clamp3(look3.pitch + tilt, 1.4), look3.yaw, 0, 'YXZ');

        doors.forEach((d, i) => {
          const s = coke.fire.get(i), warn = s && s.t < s.warn, on = s && s.t >= s.warn;
          d.m.color.set(on ? '#ffb020' : warn ? (Math.floor(s.t * (s.long ? 4 : 10)) % 2 ? '#ffd21f' : '#8f1206') : '#4a423d');
          d.m.emissive.set(on ? '#c25a00' : warn ? '#551000' : '#000000');
          if (on && !d.fire) {
            d.fire = new T.Group(); scene.add(d.fire);
            for (let k = 0; k < 30; k++) d.fire.add(new T.Sprite(v.flames[k % 3]));
          }
          if (!d.fire) return;
          d.fire.visible = !!on;
          if (on) d.fire.children.forEach((p, k) => {
            const q = (k * 0.137 + coke.time * 1.8) % 1, size = 0.3 + q * 0.55;
            p.position.set(-1.9 + q * 2.8, 0.3 + (k % 6) * 0.65 - q * 0.5, d.z + Math.sin(k * 2.3 + coke.time * 9) * q * 1.1);
            p.scale.set(size, size, 1);
          });
        });
        v.holes.forEach((h, i) => { h.visible = !coke.down; v.covers[i].visible = coke.down; });
        coke.pits.forEach((h, i) => {
          const g = v.bricks[i];
          if (!g) return;
          const fallen = Math.max(0, h.t - CRUMBLE_TIME);
          g.visible = fallen < 0.6;
          g.position.y = -9 * fallen * fallen;
          const q = h.t < 0 ? 0 : Math.min(1, h.t / CRUMBLE_TIME);
          g.children.forEach((b, k) => {
            b.position.y = -0.1 + (q ? Math.sin(h.t * 55 + k * 2) * 0.05 - q * q * (k * 7 % 5) * 0.06 : 0);
            b.rotation.z = q * q * Math.sin(k * 3) * 0.3;
          });
        });
        v.dsm.position.z = -coke.dsm / 50;
        v.wheels.forEach(w => { w.rotation.x = -coke.dsm / 50 / 0.45; });
        v.lamp.material.color.set(coke.moving && Math.floor(t * 4) % 2 ? '#ff2d1a' : '#7f1d1d');

        const w = WEATHER[gameState.weather], n = Math.min(600, w.drops), sky = scene.background;
        sky.set(gameState.weather === 'sun' ? '#8fb4d0' : gameState.weather === 'rain' ? '#6b7686' : '#353d4c');
        if (boltFlash > 0.1) sky.lerp(new T.Color('#e1ebff'), boltFlash);
        scene.fog.color.copy(sky); v.hemi.intensity = 2 - w.dim + boltFlash * 2;
        for (let i = 0; i < n; i++) {
          const x = (i * 7.31) % 14 - 7, z = cam.position.z + (i * 3.77) % 24 - 12;
          const h = 7 - (i * 1.93 + t * (gameState.weather === 'storm' ? 14 : 9)) % 9;
          v.drops.set([x, h, z, x + 0.05, h + 0.45, z], i * 6);
        }
        v.rain.geometry.attributes.position.needsUpdate = true; v.rain.geometry.setDrawRange(0, n * 2);
        czDraw3(v);
        el.style.cursor = touch3 || coke.dead ? '' : 'none';
        r.render(scene, cam);

        const gap = Math.max(0, Math.round((gameState.playerX - coke.dsm) / 50));
        const msg = coke.dead ? (coke.dead.kind === 'crush' ? 'ДСМ задавила!' : '') : coke.climb ? (touch3 ? 'Стик вперёд / назад' : 'W — дальше · S — назад') : coke.fall && coke3On && coke.fall.t > FALL_DOWN + FALL_LIE3 ? 'Выбирайся: жми «Прыжок»' : coke.hit > 0.3 ? (coke.down ? (coke.downTime > 0.4 ? 'Укусили!' : '') : 'Горячо!') : '';
        const text = '❤️'.repeat(coke.lives) + (coke.triggered || coke.moving ? '\nДСМ сзади: ' + gap + ' м' : '') + (msg ? '\n' + msg : '');
        if (hud3.textContent !== text) hud3.textContent = text;
        hud3.style.color = coke.moving && gap < 6 ? '#ff5340' : '#fde047';
        el.style.filter = coke.hit > 0.9 ? 'sepia(1) saturate(5) hue-rotate(-30deg)' : '';
      }

      function coke3Frame() {
        requestAnimationFrame(coke3Frame);
        const here = gameState.scene === 'coke' && !!coke && !mmOpen;
        view3Button.style.display = here && !coke3Fail ? 'block' : 'none';
        const label = coke3On ? '4 · Вид 2D' : '4 · Вид 3D';
        if (view3Button.textContent !== label) view3Button.textContent = label;
        let show = here && coke3On && !document.hidden;
        if (show) {
          try {
            if (!coke3) coke3 = buildCoke3();
            coke3.el.style.display = 'block';
            drawCoke3(coke3);
          } catch (e) { console.warn(e); coke3Fail = true; coke3On = show = false; showToast('3D не запустилось на этом устройстве'); }
        }
        if (coke3 && !show) coke3.el.style.display = 'none';
        if (document.pointerLockElement && coke3 && document.pointerLockElement === coke3.el && (!show || gameState.modalOpen || activeDialogue)) document.exitPointerLock();
        if (show !== coke3Frame.shown) { // в 3D вместо стрелок — стик
          coke3Frame.shown = show;
          ui.btnLeft.style.visibility = ui.btnRight.style.visibility = show ? 'hidden' : '';
          if (!show) moveStick(0, 0);
        }
        stickBase.style.display = show && touch3 && !coke.dead && !gameState.modalOpen && !activeDialogue ? 'block' : 'none';
        hud3.style.display = show ? 'block' : 'none';
      }
      requestAnimationFrame(coke3Frame);
