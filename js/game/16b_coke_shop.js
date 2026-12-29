      // --- КОКСОВЫЙ ЦЕХ. ДСМ — двересъёмная машина (рисунок: drawDSM, управление: toggleDSM) ---
      const COKE_STEP = 130, COKE_FIRST = 300, COKE_DOORS = 73, COKE_TOP_NUM = 77; // двери №77…№5
      const cokeDoorX = num => COKE_FIRST + (COKE_TOP_NUM - num) * COKE_STEP;
      const COKE_WIDTH = cokeDoorX(5) + 700;   // за дверью №5 — лестницы наверх
      const COKE_END = cokeDoorX(7) + 20;      // ДСМ встаёт у двери №7: впереди остаются №6 и №5
      const DSM_TRIGGER = cokeDoorX(50) + COKE_STEP / 2, DSM_APPEAR = 350; // прошла дверь №50 — ДСМ въезжает из-за края кадра и догоняет до 7 м
      const DSM_ENTER = 390; // скорость, пока догоняет (героиня бежит 260)
      const COKE_WARN = 0.8, COKE_FIRE = 0.7, COKE_COOL = 2; // мигание, огонь, сколько дверь стоит открытой после огня
      const COKE_HALF = COKE_STEP / 2; // огонь: своя дверь + половина промежутка с каждой стороны
      const DSM_START = 600, DSM_SPEED = 200; // DSM_START — передний край ДСМ
      const COKE_DROP = 230, DSM_SCALE = 1.13; // рельсы ДСМ ниже рампы на COKE_DROP
      const JUMP_TIME = 0.7, JUMP_HIGH = 100;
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

      const cokeBusy = () => !coke || gameState.scene !== 'coke' || gameState.modalOpen || activeDialogue || isTransitioning;
      function cokeReset() {
        // fire — только сейчас активные двери
        coke = { fire: new Map(), next: 1, dsm: DSM_START, moving: false, hit: 0, crush: 0, burn: 0, lives: 3, time: 0, cool: new Map(),
          jump: -1, fall: null, run: 0, moved: false, px: CZ_START_X, side: CZ_START_SIDE,
          down: true, top: false, climb: null, triggered: false, drop: null, dead: null, speed: DSM_SPEED, downTime: 0, wave: 0, ended: false, breath: -1, puffs: 0, rested: false, heart: true,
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
        if (!here) { coke = null; czHide(); climbHide(); return; }
        if (!coke) cokeReset();
        inspectorGrace = Math.max(inspectorGrace, 3);
        const label = coke.moving ? '1 · ДСМ: стоп' : '1 · ДСМ: поехали';
        if (dsmButton.textContent !== label) dsmButton.textContent = label;
        if (isTransitioning || gameState.modalOpen || activeDialogue) return;
        coke.time += dt;
        if (czUpdate(dt)) { coke.hit -= dt; return; } coke.hit -= dt; coke.crush -= dt; coke.burn -= dt;
        if (coke.moving && !coke.drop) { // во время прыжка-катсцены ДСМ ждёт
          if (coke.intro && gameState.playerX - coke.dsm <= DSM_APPEAR) coke.intro = false;
          coke.speed += ((coke.intro && !coke.fall ? Math.max(dsmSpeed(), DSM_ENTER) : dsmSpeed()) - coke.speed) * Math.min(1, dt * 2);
          coke.dsm = Math.min(COKE_END, coke.dsm + coke.speed * dt);
          if (coke.dsm >= COKE_END) coke.moving = false;
          if (!cheats.god && !coke.drop && !cokeAbove() && gameState.playerX < coke.dsm + 34 && (!coke.down || coke.side < CZ_DSM_SIDE)) {
            czDie('crush'); return;
          }
        }
        if (!coke.drop) cokeMove(dt);
        if (!coke.triggered && gameState.playerX > DSM_TRIGGER) { // прошла дверь №50
          coke.triggered = true; coke.moving = true;
          coke.dsm = Math.min(COKE_END, Math.max(coke.dsm, cameraX - 90)); // сразу за левым краем кадра
          coke.speed = 300; coke.intro = true;
          showToast('ДСМ сзади! Беги!');
        }
        czUpdateRest(dt);
        czUpdateHeart();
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
          coke.hit = 1.3; coke.bitten = false; hurtPlayer();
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
        if (cokeBreathing()) { drawCokeRunner(x, g, gameState.facing, coke.run * 0.6, coke.breath); return; }
        const j = coke.jump < 0 ? 0 : coke.jump / JUMP_TIME, y = g - 4 * JUMP_HIGH * j * (1 - j);
        if (coke.jump >= 0) drawCokeRunner(x, y, gameState.facing, 1.2);
        else if (coke.moved) drawCokeRunner(x, y, gameState.facing, coke.run);
        else drawCharacter(x, y, opts);
      }

      // в беге, прыжке и при отдышке оружие рисует сама фигурка (или оно не видно)
      function cokeOwnsWeapon() { return gameState.scene === 'coke' && !!coke && (coke.jump >= 0 || coke.moved || !!coke.drop || cokeBreathing()); }

      // tired — секунды отдышки: согнулась, тяжело дышит
      function drawCokeRunner(x, y, facing, ph, tired) {
        const rest = tired !== undefined, amp = !rest ? 1 : coke.moved ? 0.35 : 0;
        const heave = rest ? Math.sin(tired * Math.PI * 2 / BREATH_CYCLE) : 0;
        const lean = rest ? 0.6 + heave * 0.09 : 0.22;
        const armed = !!weapon && !heldExt && !coke.fall;
        const outfit = gameState.playerOutfit, towel = outfit === 'towel', civil = outfit === 'civilian';
        const jacket = towel ? '#f472b6' : civil ? '#f5ead6' : '#4b5563', skin = '#f8d5b8';
        const pants = towel ? '#f1c2a0' : civil ? '#334155' : '#3f444c';
        const uniform = !towel && !civil;
        const limb = (color, w, ...p) => {
          ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p[0], p[1]);
          ctx.lineTo(p[2], p[3]); ctx.lineTo(p[4], p[5]); ctx.stroke();
        };
        const leg = s => {
          const a = Math.sin(s) * 0.8 * amp + (rest ? 0.2 : 0), b = a - (0.25 + Math.max(0, Math.cos(s)) * 1.3) * amp - (rest ? 0.35 : 0);
          const kx = Math.sin(a) * 16, ky = -32 + Math.cos(a) * 16, fx = kx + Math.sin(b) * 15, fy = ky + Math.cos(b) * 15;
          limb(pants, 8, 0, -32, kx, ky, fx, fy);
          if (uniform) { // наколенник и светоотражатель
            limb(WW.black, 8.4, kx * 0.8, -32 + (ky + 32) * 0.8, kx, ky, kx + (fx - kx) * 0.25, ky + (fy - ky) * 0.25);
            const at = k => [kx + (fx - kx) * k, ky + (fy - ky) * k];
            ctx.lineCap = 'butt'; limb(WW.refl, 8.4, ...at(0.6), ...at(0.7), ...at(0.8)); ctx.lineCap = 'round';
          }
          cokeRect(fx - 4, fy - 3, 11, 5, towel ? '#e2b08d' : civil ? '#64748b' : '#111827');
        };
        const arm = s => {
          if (rest) { // ладонь упирается в колено
            limb(towel ? skin : jacket, 6.5, 0, -56, 0, -39, 11, -24); cokeRect(8, -27, 6, 6, skin); return;
          }
          const a = -Math.sin(s) * 1.1, ex = Math.sin(a) * 13, ey = -56 + Math.cos(a) * 13;
          const hx = ex + Math.sin(a + 1.5) * 12, hy = ey + Math.cos(a + 1.5) * 12;
          limb(towel ? skin : jacket, 6.5, 0, -56, ex, ey, hx, hy);
          if (uniform) { // красная вставка и светоотражатель на рукаве
            limb(WW.red, 2.5, 0, -56, ex * 0.4, -56 + (ey + 56) * 0.4, ex * 0.7, -56 + (ey + 56) * 0.7);
            ctx.lineCap = 'butt'; limb(WW.refl, 6.8, ex * 0.75, -56 + (ey + 56) * 0.75, ex, ey, ex + (hx - ex) * 0.2, ey + (hy - ey) * 0.2); ctx.lineCap = 'round';
          }
          cokeRect(hx - 3, hy - 3, 6, 6, skin);
        };
        ctx.save(); ctx.translate(x, y - Math.abs(Math.cos(ph)) * 3 * amp); ctx.scale(facing, 1);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        leg(ph + Math.PI);
        ctx.save(); ctx.translate(0, -32); ctx.rotate(lean); ctx.translate(0, 32);
        arm(ph + Math.PI);
        ctx.restore();
        leg(ph);
        ctx.translate(0, -32); ctx.rotate(lean); ctx.translate(0, 32); // наклон вперёд
        if (civil) cokeRect(-21, -60, 11, 28, '#111827');
        if (uniform) { ctx.save(); ctx.scale(12 / 14, 1); drawWorkJacket(0, true); ctx.restore(); }
        else cokeRect(-12, -64, 24, 36, jacket);
        // волосы развеваются назад
        const w1 = Math.sin(ph * 2) * 4, w2 = Math.sin(ph * 2 + 1.7) * 5;
        ctx.fillStyle = '#c2410c'; ctx.beginPath(); ctx.moveTo(-2, -86);
        ctx.quadraticCurveTo(-22, -88 + w1, -36, -74 + w2);
        ctx.quadraticCurveTo(-24, -76 + w1, -22, -70);
        ctx.quadraticCurveTo(-28, -64 + w1, -34, -60 + w1);
        ctx.quadraticCurveTo(-16, -60 + w2, -5, -68); ctx.fill();
        ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -76, 11, 0, Math.PI * 2); ctx.fill();
        cokeRect(3, -78, 2.5, 2.5, '#1e293b');
        if (civil) { // шапка с помпонами — без изменений
          ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(0, -82, 12.5, Math.PI, 0); ctx.fill();
          cokeRect(-13, -83, 26, 4, ctx.fillStyle);
          [-9, 9].forEach(px => { ctx.beginPath(); ctx.arc(px, -91, 4.2, 0, Math.PI * 2); ctx.fill(); });
        } else if (uniform) drawHardHat('white', 0, true, true);
        drawWet(playerWet, 0, 0);
        if (rest) { // открытый рот и пар на выдохе
          cokeRect(5, -72, 4, 3 + Math.max(0, -heave) * 2, '#7f1d1d');
          const q = (tired / BREATH_CYCLE + 0.5) % 1;
          if (q < 0.6) { ctx.fillStyle = 'rgba(226,232,240,' + 0.6 * (1 - q / 0.6) + ')'; ctx.beginPath(); ctx.arc(14 + q * 26, -71 + q * 6, 2 + q * 8, 0, Math.PI * 2); ctx.fill(); }
        }
        if (armed) { // та же рука, что машет при беге, держит оружие
          ctx.translate(5, -55);
          ctx.rotate(rest ? 0.5 : swing || isFiring() || coke.jump >= 0 ? 0 : Math.sin(ph) * 0.18);
          ctx.translate(-3, 57);
          drawWeaponArm();
        } else arm(ph);
        ctx.restore();
      }

      function cokeRect(x, y, w, h, color, c = ctx) { c.fillStyle = color; c.fillRect(x, y, w, h); }
      function cokePolyOn(c, color, p) {
        c.fillStyle = color; c.beginPath(); c.moveTo(p[0], p[1]);
        for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
        c.closePath(); c.fill();
      }
      function cokePoly(color, ...p) { cokePolyOn(ctx, color, p); }
      function cokeLine(color, w, x1, y1, x2, y2, c = ctx) {
        c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      }
      // объёмный блок: лицевая, верхняя и боковая грани
      function cokeBox(x, y, w, h, front, top, side, d = 26, c = ctx) {
        const e = d * 0.65;
        cokePolyOn(c, top, [x, y, x + d, y - e, x + w + d, y - e, x + w, y]);
        cokePolyOn(c, side, [x + w, y, x + w + d, y - e, x + w + d, y + h - e, x + w, y + h]);
        cokeRect(x, y, w, h, front, c);
      }
      function cokeRail(x, y, w, c = ctx) { // двойные жёлтые перила с отбортовкой
        for (let k = 0; k <= w; k += 36) { cokeRect(x + k + 3, y - 33, 3, 33, 'rgba(0,0,0,.3)', c); cokeRect(x + k, y - 36, 4, 36, '#d9a514', c); }
        [-37, -20].forEach((dy, i) => {
          cokeRect(x, y + dy + 3, w + 4, 3, 'rgba(0,0,0,.3)', c);
          cokeRect(x, y + dy, w + 4, i ? 3 : 5, '#f2c218', c); cokeRect(x, y + dy, w + 4, 1, '#ffe98a', c);
        });
        cokeRect(x, y - 5, w + 4, 5, '#a97f10', c);
      }
      function cokeStairs(x1, y1, x2, y2, c = ctx) { // наклонная лестница: косоуры, ступени, двойные перила
        cokeLine('#3f4347', 10, x1 + 22, y1 - 14, x2 + 22, y2 - 14, c);
        cokeLine('#8a6a12', 3, x1 + 22, y1 - 50, x2 + 22, y2 - 50, c);
        const n = Math.max(6, Math.round(Math.abs(y2 - y1) / 16));
        for (let k = 0; k <= n; k++) {
          const x = x1 + (x2 - x1) * k / n, y = y1 + (y2 - y1) * k / n;
          cokeLine('#4a4e52', 5, x, y + 3, x + 22, y - 11, c); cokeLine('#a4a9ae', 3, x, y, x + 22, y - 14, c);
          if (k % 3 === 0) cokeRect(x - 1, y - 38, 3, 38, '#d9a514', c);
        }
        cokeLine('#6b7075', 10, x1, y1 + 2, x2, y2 + 2, c); cokeLine('#c2c6ca', 2, x1, y1 - 3, x2, y2 - 3, c);
        cokeLine('#f2c218', 4, x1, y1 - 37, x2, y2 - 37, c); cokeLine('#d9a514', 2, x1, y1 - 20, x2, y2 - 20, c);
      }

      // --- ГРАФИКА БАТАРЕИ: всё неподвижное рисуется один раз в отдельные холсты ---
      const COKE_SS = 1.4; // запас чёткости заготовок
      function cokeSprite(w, h, paint, ss = COKE_SS) {
        const cv = document.createElement('canvas');
        cv.width = Math.ceil(w * ss); cv.height = Math.ceil(h * ss);
        const c = cv.getContext('2d'); c.scale(ss, ss); paint(c, w, h);
        return { cv, w, h };
      }
      const cokePut = (s, x, y) => ctx.drawImage(s.cv, x, y, s.w, s.h);
      function cokeRand(seed) { // одинаковый «шум» при каждом запуске
        let s = seed * 2654435761 % 2147483647 || 1;
        return () => (s = s * 16807 % 2147483647) / 2147483647;
      }
      function cokeGrad(c, x1, y1, x2, y2, ...stops) {
        const g = c.createLinearGradient(x1, y1, x2, y2);
        stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col));
        return g;
      }
      function cokeNoise(c, r, x, y, w, h, n, colors, size = 2.5) {
        for (let i = 0; i < n; i++) cokeRect(x + r() * w, y + r() * h, 1 + r() * size, 1 + r() * size, colors[i % colors.length], c);
      }
      function cokeBolt(c, x, y, r = 2.6) {
        c.fillStyle = '#141210'; c.beginPath(); c.arc(x + 0.8, y + 0.8, r, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#7d766e'; c.beginPath(); c.arc(x, y, r * 0.8, 0, Math.PI * 2); c.fill();
        cokeRect(x - r * 0.45, y - r * 0.45, r * 0.6, r * 0.6, '#c3bcb2', c);
      }
      function cokeHazard(c, x, y, w, h) { // жёлто-чёрная штриховка
        c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
        cokeRect(x, y, w, h, '#f2c218', c);
        for (let k = -h; k < w + h; k += 18) cokePolyOn(c, '#17150f', [x + k, y + h, x + k + h, y, x + k + h + 9, y, x + k + 9, y + h]);
        c.restore();
      }
      function cokeSoft(rgb, size = 64, mid = 0.5) { // мягкое круглое пятно
        return cokeSprite(size, size, c => {
          const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
          g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(0.5, 'rgba(' + rgb + ',' + mid + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
          c.fillStyle = g; c.fillRect(0, 0, size, size);
        }, 1);
      }

      // дверь с нишей: 130×410, верх — g-440
      function cokePaintDoor(c, seed) {
        const r = cokeRand(seed);
        cokeRect(0, 0, 130, 410, '#2a2624', c);
        for (let y = 8; y < 410; y += 14) for (let x = (y / 14 % 2) * 12 - 12; x < 130; x += 24) // закопчённая кладка
          cokeRect(x + 1, y, 22, 12, r() < 0.5 ? '#35302c' : '#302b28', c);
        cokeRect(20, 30, 90, 380, cokeGrad(c, 20, 0, 110, 0, '#070606', '#2c2724', '#2c2724', '#070606'), c); // ниша
        cokeRect(27, 36, 76, 372, '#4b443e', c); cokeRect(27, 36, 76, 3, '#7b7169', c); // рама
        cokeRect(27, 36, 3, 372, '#6b625a', c); cokeRect(100, 36, 3, 372, '#1d1a18', c);
        for (let y = 50; y < 400; y += 32) { cokeBolt(c, 33, y); cokeBolt(c, 97, y); }
        cokeRect(37, 42, 56, 360, cokeGrad(c, 37, 0, 93, 0, '#3b3430', '#645a52', '#4e4640', '#2a2522'), c); // полотно
        cokeRect(47, 54, 36, 336, 'rgba(0,0,0,.22)', c);
        for (let y = 62; y < 385; y += 27) { cokeRect(47, y, 36, 3, '#2a2421', c); cokeRect(47, y + 3, 36, 1.5, '#7a6f66', c); }
        for (let i = 0; i < 11; i++) { // потёки ржавчины
          const x = 30 + r() * 68, y = 40 + r() * 230, h = 40 + r() * 140, w = 2 + r() * 5;
          cokeRect(x, y, w, h, cokeGrad(c, 0, y, 0, y + h, 'rgba(168,78,28,.75)', 'rgba(120,52,20,.3)', 'rgba(120,52,20,0)'), c);
        }
        cokeNoise(c, r, 37, 42, 56, 360, 260, ['rgba(150,75,30,.5)', 'rgba(0,0,0,.4)', 'rgba(210,190,170,.18)']);
        [66, 154, 268, 356].forEach(y => { // ригели с замками
          cokeRect(28, y + 14, 74, 6, 'rgba(0,0,0,.45)', c);
          cokeRect(28, y, 74, 15, cokeGrad(c, 0, y, 0, y + 15, '#8a8178', '#423c37', '#211e1b'), c);
          [33, 97].forEach(x => cokeBolt(c, x, y + 7, 3.4));
          cokeRect(55, y - 6, 20, 27, '#1c1917', c); cokeRect(57, y - 4, 16, 23, '#564e47', c); cokeBolt(c, 65, y + 7, 4);
        });
        cokeRect(78, 58, 4, 330, 'rgba(0,0,0,.5)', c); // вертикальная тяга
        cokeRect(75, 56, 5, 330, cokeGrad(c, 75, 0, 80, 0, '#3a3531', '#a59b90', '#3a3531'), c);
        for (let y = 100; y < 380; y += 70) { cokeRect(72, y, 11, 8, '#221f1c', c); cokeRect(73, y + 1, 9, 2, '#80766d', c); }
        for (let i = 0; i < 46; i++) { // копоть по краям
          const x = r() < 0.5 ? 26 + r() * 14 : 90 + r() * 14, y = r() < 0.3 ? 30 + r() * 30 : r() * 400;
          c.fillStyle = 'rgba(5,4,4,' + (0.12 + r() * 0.2) + ')'; c.beginPath(); c.ellipse(x, y, 3 + r() * 8, 6 + r() * 20, 0, 0, Math.PI * 2); c.fill();
        }
        cokeRect(20, 30, 90, 50, cokeGrad(c, 0, 30, 0, 80, 'rgba(0,0,0,.75)', 'rgba(0,0,0,0)'), c); // тень в нише
        cokeRect(0, 0, 130, 60, cokeGrad(c, 0, 0, 0, 60, 'rgba(0,0,0,.8)', 'rgba(0,0,0,0)'), c); // тень козырька
      }

      // анкерная колонна: 34×420
      function cokePaintColumn(c) {
        const r = cokeRand(7);
        cokeRect(26, 6, 8, 414, 'rgba(0,0,0,.45)', c);
        cokeRect(2, 0, 26, 420, cokeGrad(c, 2, 0, 28, 0, '#57504a', '#3a3530', '#1d1a18'), c);
        cokeRect(2, 0, 5, 420, '#6e665e', c); cokeRect(3, 0, 1.5, 420, '#b5aca1', c); // блик
        cokeRect(22, 0, 6, 420, '#4a433d', c); cokeRect(12, 0, 6, 420, '#262220', c);
        for (let y = 20; y < 420; y += 18) { cokeBolt(c, 7, y, 2); cokeBolt(c, 24, y + 9, 2); }
        for (let y = 56; y < 400; y += 84) { // рёбра жёсткости и тяжи
          cokeRect(0, y, 32, 11, '#5d554e', c); cokeRect(0, y, 32, 2, '#968c82', c); cokeRect(0, y + 11, 32, 4, 'rgba(0,0,0,.5)', c);
          cokePolyOn(c, '#38332f', [7, y + 11, 15, y + 11, 7, y + 24]);
          cokeBolt(c, 4, y + 5, 2.4); cokeBolt(c, 28, y + 5, 2.4);
        }
        cokeNoise(c, r, 2, 0, 26, 420, 220, ['rgba(160,80,30,.5)', 'rgba(0,0,0,.45)']);
        cokeRect(0, 402, 34, 18, '#2b2724', c); cokeRect(0, 402, 34, 3, '#7a7169', c);
      }

      // козырёк-галерея над дверями: 520×92, верх — g-500 (это пол рабочей площадки)
      function cokePaintGallery(c) {
        const r = cokeRand(11);
        cokeRect(0, 58, 520, 34, cokeGrad(c, 0, 58, 0, 92, 'rgba(0,0,0,.7)', 'rgba(0,0,0,0)'), c);
        cokeRect(0, 0, 520, 50, cokeGrad(c, 0, 0, 0, 50, '#5a544f', '#35302d', '#1b1816'), c);
        cokeRect(0, 0, 520, 6, '#8a837b', c); cokeRect(0, 6, 520, 2, '#1b1816', c);
        for (let x = 0; x < 520; x += 6) cokeRect(x, 1, 3, 4, '#3f3a36', c); // решётчатый настил
        for (let x = 0; x < 520; x += 65) {
          cokeRect(x + 26, 8, 8, 42, '#4a433e', c); cokeRect(x + 26, 8, 2, 42, '#80776e', c);
          cokeLine('#3b3531', 4, x + 30, 10, x + 62, 46, c);
          cokePolyOn(c, '#26221f', [x + 18, 50, x + 42, 50, x + 30, 68]);
          [12, 24, 36].forEach(y => cokeBolt(c, x + 30, y, 2));
        }
        cokeRect(0, 40, 520, 8, '#484340', c); cokeRect(0, 40, 520, 1.5, '#8d857d', c);
        cokeRect(0, 52, 520, 17, cokeGrad(c, 0, 52, 0, 69, '#8b9096', '#585d62', '#25282b'), c); // газосборник
        cokeRect(0, 55, 520, 2, 'rgba(255,255,255,.3)', c);
        for (let x = 40; x < 520; x += 130) { cokeRect(x, 49, 10, 23, '#2c2f32', c); cokeRect(x + 1, 49, 2, 23, '#858a8f', c); }
        cokeNoise(c, r, 0, 8, 520, 60, 420, ['rgba(150,75,30,.4)', 'rgba(0,0,0,.4)']);
      }

      // решётчатые перила площадки: 180×44
      function cokePaintGrate(c) {
        for (let x = 4; x < 180; x += 12) cokeRect(x, 14, 1.5, 28, '#55524e', c);
        cokeRect(0, 27, 180, 1.5, '#55524e', c);
        cokeRail(0, 44, 180, c);
      }

      // уступ под дверями и рампа: 520×46, верх — g-30
      function cokePaintRamp(c) {
        const r = cokeRand(23);
        cokeRect(0, 0, 520, 30, cokeGrad(c, 0, 0, 0, 30, '#7b746c', '#514b46'), c); cokeRect(0, 0, 520, 3, '#a39a90', c);
        for (let x = 0; x < 520; x += 130) cokeRect(x, 0, 2, 30, '#3a3530', c);
        cokeRect(0, 30, 520, 16, '#8d877f', c); cokeRect(0, 30, 520, 3.5, '#bdb6ab', c); cokeRect(0, 43, 520, 3, '#5c564f', c);
        cokeNoise(c, r, 0, 0, 520, 45, 900, ['rgba(0,0,0,.25)', 'rgba(255,245,230,.18)', 'rgba(60,40,25,.35)']);
        for (let i = 0; i < 26; i++) { // сажа и грязь
          c.fillStyle = 'rgba(20,17,14,' + (0.12 + r() * 0.22) + ')'; c.beginPath(); c.ellipse(20 + r() * 480, 6 + r() * 36, 6 + r() * 18, 2 + r() * 5, 0, 0, Math.PI * 2); c.fill();
        }
        for (let i = 0; i < 12; i++) { // трещины
          let x = 10 + r() * 490, y = r() < 0.6 ? 31 : 2;
          for (let k = 0; k < 4; k++) { const nx = x + (r() - 0.5) * 16, ny = y + 2 + r() * 4; cokeLine('rgba(30,24,20,.75)', 1.2, x, y, nx, ny, c); x = nx; y = ny; }
        }
        for (let i = 0; i < 9; i++) { const x = 8 + r() * 500; cokePolyOn(c, '#4f4a44', [x, 30, x + 5 + r() * 6, 30, x + 4, 34 + r() * 3]); } // сколы
        for (let x = 0; x < 520; x += 60) cokePolyOn(c, 'rgba(0,0,0,.28)', [x, 43, x + 5, 43, x + 19, 33, x + 14, 33]); // тень перил
      }

      // цоколь под рампой: 520×214, верх — g+16
      function cokePaintBase(c) {
        const r = cokeRand(31);
        cokeRect(0, 0, 520, 214, cokeGrad(c, 0, 0, 0, 214, '#6d665e', '#827a70', '#554e47'), c);
        cokeNoise(c, r, 0, 0, 520, 214, 2200, ['rgba(0,0,0,.16)', 'rgba(255,245,230,.12)']);
        cokeRect(0, 0, 520, 14, '#35302b', c); cokeRect(0, 14, 520, 14, cokeGrad(c, 0, 14, 0, 28, 'rgba(0,0,0,.55)', 'rgba(0,0,0,0)'), c);
        for (let x = 0; x < 520; x += 130) {
          cokeRect(x, 14, 18, 200, '#645d55', c); cokeRect(x, 14, 3, 200, '#90877c', c); cokeRect(x + 18, 14, 6, 200, 'rgba(0,0,0,.35)', c);
          cokeRect(x + 40, 58, 66, 52, '#8b8277', c); cokeRect(x + 45, 63, 56, 42, '#171411', c); // вентиляционное окно
          for (let y = 68; y < 104; y += 8) { cokeRect(x + 45, y, 56, 3, '#4d4742', c); cokeRect(x + 45, y, 56, 1, '#8d857b', c); }
          cokeRect(x + 72, 63, 3, 42, '#3a3531', c);
          cokeRect(x + 36, 110, 74, 5, '#a39a8e', c);
          cokeRect(x + 45, 115, 56, 16, cokeGrad(c, 0, 115, 0, 131, 'rgba(20,16,12,.6)', 'rgba(20,16,12,0)'), c);
        }
        [[34, 10, '#b89422'], [128, 14, '#3f7a4a'], [150, 11, '#8a9096'], [176, 16, '#a14a32']].forEach(([y, h, color]) => { // трубы
          cokeRect(0, y + h - 1, 520, 6, 'rgba(0,0,0,.35)', c);
          cokeRect(0, y, 520, h, color, c);
          cokeRect(0, y, 520, h, cokeGrad(c, 0, y, 0, y + h, 'rgba(255,255,255,.35)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.6)'), c);
          for (let x = 26; x < 520; x += 104) { cokeRect(x, y - 3, 8, h + 6, '#2d2a27', c); cokeRect(x + 1, y - 3, 2, h + 6, '#8b847c', c); cokeBolt(c, x + 4, y - 3, 2); }
        });
        for (let i = 0; i < 30; i++) {
          const x = r() * 514, y = 14 + r() * 100, h = 30 + r() * 80;
          cokeRect(x, y, 2 + r() * 5, h, cokeGrad(c, 0, y, 0, y + h, r() < 0.5 ? 'rgba(40,28,18,.55)' : 'rgba(150,72,26,.45)', 'rgba(0,0,0,0)'), c);
        }
        cokeRect(0, 200, 520, 14, 'rgba(20,16,12,.45)', c);
      }

      // нижний путь: 520×600, верх — уровень колёс ДСМ
      function cokePaintGround(c) {
        const r = cokeRand(47), stones = ['#6a625a', '#3b3530', '#847b71', '#2b2622'];
        cokeRect(0, 0, 520, 600, '#4b4540', c);
        cokeNoise(c, r, 0, 0, 514, 80, 1700, stones, 4); // гравий у путей
        cokeNoise(c, r, 0, 80, 514, 514, 2600, stones, 3);
        const track = y => {
          for (let x = 4; x < 520; x += 40) { // шпалы
            cokeRect(x, y + 5, 24, 17, '#2e241d', c); cokeRect(x, y + 5, 24, 3, '#6a5645', c); cokeRect(x + 4, y + 12, 16, 1, '#17120e', c);
            cokeRect(x + 3, y + 7, 4, 4, '#8f969d', c); cokeRect(x + 17, y + 7, 4, 4, '#8f969d', c);
          }
          cokeRect(0, y + 8, 520, 4, 'rgba(0,0,0,.45)', c);
          cokeRect(0, y, 520, 9, cokeGrad(c, 0, y, 0, y + 9, '#eef1f4', '#8b9299', '#4a4f55'), c);
        };
        track(0); track(36);
      }

      // фон в торце батареи и над ней: эстакады, фермы, трубы в дыму
      function cokePaintFar(c, w, h) {
        const r = cokeRand(53), col = '#62676c';
        const truss = (x, y, len, ht) => {
          cokeRect(x, y, len, 4, col, c); cokeRect(x, y + ht, len, 4, col, c);
          for (let k = 0; k < len; k += ht) { cokeLine(col, 2.5, x + k, y, x + k + ht, y + ht, c); cokeLine(col, 2.5, x + k, y + ht, x + k + ht, y, c); cokeRect(x + k, y, 3, ht, col, c); }
        };
        const tower = (x, top, bw) => {
          for (let y = top; y < h; y += bw) { cokeLine(col, 2.5, x, y, x + bw, y + bw, c); cokeLine(col, 2.5, x + bw, y, x, y + bw, c); cokeRect(x, y, bw, 3, col, c); }
          cokeRect(x, top, 4, h - top, col, c); cokeRect(x + bw, top, 4, h - top, col, c);
        };
        [[90, 30, 26], [430, 70, 20]].forEach(([x, top, tw]) => { // дымовые трубы
          cokePolyOn(c, '#7a7d80', [x, h, x + 5, top, x + tw - 5, top, x + tw, h]);
          for (let y = top + 8; y < top + 70; y += 22) cokeRect(x + 3, y, tw - 6, 9, '#8d7570', c);
        });
        tower(30, 190, 44); tower(280, 150, 50); tower(470, 260, 36);
        cokePolyOn(c, col, [0, 215, w, 128, w, 160, 0, 247]); // наклонная конвейерная галерея
        for (let x = 6; x < w; x += 26) cokeRect(x, 225 - x * 0.167, 12, 8, '#9a9fa3', c);
        truss(0, 300, w, 34); truss(0, 420, w, 26);
        cokeRect(150, 250, 90, 50, col, c); cokePolyOn(c, col, [150, 250, 195, 222, 240, 250]);
        cokeNoise(c, r, 0, 200, w, h - 200, 300, ['rgba(120,100,85,.35)']);
      }

      let cokeArtCache = null;
      function cokeArt() {
        if (cokeArtCache) return cokeArtCache;
        return cokeArtCache = {
          doors: [1, 2, 3, 4].map(s => cokeSprite(130, 410, c => cokePaintDoor(c, s))),
          column: cokeSprite(34, 420, cokePaintColumn),
          gallery: cokeSprite(520, 92, cokePaintGallery),
          grate: cokeSprite(180, 44, cokePaintGrate),
          ramp: cokeSprite(520, 46, cokePaintRamp),
          base: cokeSprite(520, 214, cokePaintBase),
          ground: cokeSprite(520, 600, cokePaintGround, 1),
          far: cokeSprite(560, 520, cokePaintFar, 1),
          sky: cokeSprite(4, 900, c => cokeRect(0, 0, 4, 900, cokeGrad(c, 0, 0, 0, 900, '#6f767d', '#979b9d', '#b7aea0'), c), 1),
          haze: cokeSoft('200,196,190'), smoke: cokeSoft('38,33,31', 64, 0.6), glow: cokeSoft('255,130,30', 128, 0.35),
          shade: cokeSoft('0,0,0', 64, 0.6),
          dsm: cokeSprite(680, 660, cokePaintDSM),
          numbers: new Map()
        };
      }

      function cokePlate(art, num) { // крашеный трафарет на тёмной табличке
        let s = art.numbers.get(num);
        if (!s) art.numbers.set(num, s = cokeSprite(52, 30, c => {
          cokeRect(0, 0, 52, 30, '#8c857c', c); cokeRect(2, 2, 48, 26, '#141210', c);
          c.fillStyle = '#f6f1e2'; c.font = 'bold 23px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(num, 26, 16);
          cokeRect(25, 3, 2, 6, '#141210', c); cokeRect(25, 24, 2, 4, '#141210', c); // перемычки трафарета
          [5, 47].forEach(x => cokeBolt(c, x, 15, 1.8));
        }, 2));
        return s;
      }

      function drawCoke(groundY, viewW) {
        const art = cokeArt(), left = cameraX - 20, right = cameraX + viewW + 20, g = groundY, w = right - left;
        const t = coke ? coke.time : 0;
        const tiles = (s, y) => { for (let x = Math.floor(left / s.w) * s.w; x < right; x += s.w) cokePut(s, x, y); };
        ctx.drawImage(art.sky.cv, left, g - 1100, w, 900);
        cokeRect(left, g - 200, w, 200, '#aaa397');
        for (let x = Math.floor(left / 560) * 560; x < right; x += 560) cokePut(art.far, x, g - 790); // дальний план над батареей
        for (let i = 0; i <= COKE_DOORS + 6; i++) {
          const x = COKE_FIRST + i * COKE_STEP;
          if (x < left - COKE_STEP || x > right + COKE_STEP) continue;
          cokePut(art.doors[(i * 7 + 3) % 4], x - 65, g - 440);
          const d = coke && coke.fire.get(i), open = coke && !d ? (coke.cool.get(i) || 0) - coke.time : 0;
          if (open > 0) { // огонь вышел, дверь ещё открыта: внутри красный жар
            cokeRect(x - 30, g - 400, 60, 362, '#140503'); cokeRect(x - 25, g - 396, 50, 356, '#5c1206');
            cokeRect(x - 17, g - 370, 34, 330, '#96200a'); cokeRect(x - 9, g - 300, 18, 260, '#cc3b0e');
            for (let k = 0; k < 9; k++) cokeRect(x - 23 + (k * 17) % 38, g - 380 + k * 37, 10, 8, k % 2 ? '#e8591a' : '#3a0b04');
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = Math.min(1, open) * (0.45 + 0.07 * Math.sin(coke.time * 9 + i));
            ctx.drawImage(art.glow.cv, x - 70, g - 440, 140, 450);
            ctx.restore();
          }
          if (d && d.t < d.warn) { // телеграф: мигающий контур двери
            const color = d.long ? (Math.floor(d.t * 4) % 2 ? '#ffd21f' : '#ff9a1f') : (Math.floor(d.t * 10) % 2 ? '#ff1f0a' : '#8f1206');
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.75;
            ctx.drawImage(art.glow.cv, x - 75, g - 450, 150, 470);
            ctx.restore();
            ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.strokeRect(x - 31, g - 401, 62, 364);
            ctx.globalAlpha = 0.4; cokeRect(x - 28, g - 398, 56, 358, color); ctx.globalAlpha = 1;
          } else if (d) { // дверь открыта: раскалённый кокс
            cokeRect(x - 30, g - 400, 60, 362, '#2a0d05'); cokeRect(x - 25, g - 396, 50, 356, '#d9480f');
            cokeRect(x - 16, g - 392, 32, 350, '#ffb020'); cokeRect(x - 7, g - 390, 14, 346, '#fff0a8');
            for (let k = 0; k < 9; k++) cokeRect(x - 23 + (k * 17) % 38, g - 380 + k * 37, 10, 8, '#8f2a0a');
          }
          if (i >= 0 && i < COKE_DOORS) cokePut(cokePlate(art, COKE_TOP_NUM - i), x - 26, g - 432);
          cokePut(art.column, x + 49, g - 440);
        }
        cokeEndWall(g);
        tiles(art.gallery, g - 500);
        tiles(art.grate, g - 544);
        czDrawRoof2(g);
        tiles(art.ramp, g - 30);
        tiles(art.base, g + 16);
        if (coke && !coke.down) drawCokePits(g);
        const f = g + COKE_DROP;
        tiles(art.ground, f);
        // пар у печей: тонкие струйки
        for (let i = Math.max(1, Math.floor((left - COKE_FIRST) / COKE_STEP)); COKE_FIRST + i * COKE_STEP < right; i++) {
          if (i % 3 !== 1) continue;
          const x = COKE_FIRST + i * COKE_STEP + 40;
          for (let k = 0; k < 4; k++) {
            const q = (t * 0.22 + k / 4 + i * 0.31) % 1, s = 14 + q * 46;
            ctx.globalAlpha = 0.3 * Math.sin(q * Math.PI);
            ctx.drawImage(art.haze.cv, x + Math.sin(q * 5 + i) * 12 - s / 2, (i % 2 ? g - 40 : g - 430) - q * 120 - s / 2, s, s);
          }
        }
        ctx.globalAlpha = 1;
        drawDebris2(g);
        drawFireGround(g);
        czDraw2(g, false);
        drawLadders2(g);
        czDrawHeart(g);
      }

      // ДСМ: неподвижная часть. Начало координат — px - 520 (x), рельс g (y); холст от (-90, -630)
      function cokePaintDSM(c) {
        const x = 90, g = 630, r = cokeRand(61);
        c.lineCap = 'butt';
        const beam = (bx, y, w, h) => {
          cokeRect(bx, y + h, w, 6, 'rgba(0,0,0,.35)', c);
          cokeRect(bx, y, w, h, cokeGrad(c, 0, y, 0, y + h, '#9aa0a5', '#666c72', '#3c4045'), c);
          cokeRect(bx, y, w, 3, '#c6cacd', c);
          for (let k = bx + 14; k < bx + w - 6; k += 30) { cokeRect(k, y + 3, 3, h - 3, '#4c5156', c); cokeBolt(c, k + 9, y + h / 2, 2); }
        };
        const post = (px, top, bottom, w = 14) => {
          cokeRect(px, top, w, bottom - top, cokeGrad(c, px, 0, px + w, 0, '#aab0b4', '#6e7479', '#3f4347'), c);
          cokeRect(px + 2, top, 2, bottom - top, '#d6dadd', c);
        };
        const xbrace = (x1, y1, x2, y2) => {
          cokeLine('#545a5f', 6, x1, y1, x2, y2, c); cokeLine('#545a5f', 6, x1, y2, x2, y1, c);
          cokeLine('#a9afb3', 1.5, x1, y1 - 2, x2, y2 - 2, c);
          cokeRect((x1 + x2) / 2 - 7, (y1 + y2) / 2 - 7, 14, 14, '#60666b', c); cokeBolt(c, (x1 + x2) / 2, (y1 + y2) / 2);
        };
        // дальние стойки и связи
        [x + 110, x + 250, x + 390].forEach(px => cokeRect(px, g - 570, 9, 370, '#4a4f54', c));
        cokeLine('#4a4f54', 4, x + 114, g - 318, x + 254, g - 460, c); cokeLine('#4a4f54', 4, x + 254, g - 318, x + 394, g - 460, c);
        // портальные опоры и рама между тележками
        [x + 80, x + 350].forEach(bx => {
          cokePolyOn(c, '#575d63', [bx, g - 66, bx + 30, g - 186, bx + 72, g - 186, bx + 104, g - 66, bx + 74, g - 66, bx + 52, g - 140, bx + 30, g - 66]);
          cokeLine('#9ca2a7', 3, bx + 1, g - 68, bx + 31, g - 185, c);
          [0, 1, 2].forEach(k => { cokeBolt(c, bx + 40 + k * 11, g - 165); cokeBolt(c, bx + 40 + k * 11, g - 148); });
        });
        xbrace(x + 190, g - 176, x + 345, g - 80); beam(x + 150, g - 90, 240, 14);
        // ходовые тележки с буферами
        [x + 60, x + 340].forEach(bx => {
          cokeBox(bx, g - 68, 140, 30, '#44413d', '#6b665f', '#2a2724', 18, c);
          cokeHazard(c, bx, g - 68, 140, 11);
          [bx - 12, bx + 140].forEach(px => { cokeRect(px, g - 58, 12, 14, '#22201e', c); cokeRect(px + (px < bx ? -4 : 12), g - 62, 5, 22, '#8d9094', c); });
        });
        // главная балка (палуба 1)
        beam(x, g - 204, 494, 34);
        cokeBox(x, g - 208, 494, 7, '#7a8085', '#aeb3b7', '#494d51', 34, c);
        cokeHazard(c, x, g - 182, 70, 14); cokeHazard(c, x + 424, g - 182, 70, 14);
        // стойки и фермы этажей
        [x + 30, x + 180, x + 330, x + 446].forEach(px => post(px, g - 576, g - 204));
        xbrace(x + 190, g - 310, x + 328, g - 214); xbrace(x + 44, g - 452, x + 178, g - 328);
        xbrace(x + 344, g - 452, x + 444, g - 328); xbrace(x + 44, g - 566, x + 178, g - 482); xbrace(x + 344, g - 566, x + 444, g - 482);
        // голубой ресивер
        [x + 66, x + 178].forEach(px => cokePolyOn(c, '#3c4045', [px, g - 208, px + 8, g - 238, px + 26, g - 238, px + 34, g - 208]));
        c.fillStyle = cokeGrad(c, 0, g - 300, 0, g - 222, '#c4ecfb', '#57b0da', '#2a7ba8', '#174a68');
        c.beginPath(); c.roundRect(x + 40, g - 300, 200, 78, 36); c.fill();
        [x + 80, x + 140, x + 196].forEach(px => { cokeRect(px, g - 301, 7, 80, 'rgba(15,45,65,.55)', c); cokeRect(px, g - 301, 2, 80, 'rgba(255,255,255,.35)', c); });
        cokeRect(x + 66, g - 289, 140, 5, 'rgba(255,255,255,.55)', c);
        cokeLine('#2b2f33', 5, x + 110, g - 300, x + 110, g - 314, c); cokeLine('#2b2f33', 5, x + 110, g - 312, x + 262, g - 312, c);
        cokeLine('#2b2f33', 5, x + 262, g - 314, x + 262, g - 226, c); cokeLine('#c0392b', 4, x + 254, g - 270, x + 272, g - 270, c);
        c.fillStyle = '#eef0ee'; c.beginPath(); c.arc(x + 165, g - 311, 8, 0, Math.PI * 2); c.fill(); cokeLine('#222', 1.5, x + 165, g - 311, x + 170, g - 315, c);
        // кабина машиниста
        cokeBox(x + 330, g - 304, 130, 96, '#c9a227', '#e6c24a', '#8c701a', 26, c);
        cokeRect(x + 340, g - 292, 110, 56, '#1b1d20', c);
        cokeRect(x + 344, g - 288, 102, 48, cokeGrad(c, x + 344, g - 288, x + 446, g - 240, '#1d3440', '#4c7483', '#132129'), c);
        cokeRect(x + 356, g - 262, 76, 22, 'rgba(255,190,90,.35)', c); // свет внутри
        cokePolyOn(c, 'rgba(255,255,255,.22)', [x + 354, g - 288, x + 376, g - 288, x + 352, g - 240, x + 344, g - 240, x + 344, g - 264]);
        cokeRect(x + 394, g - 292, 4, 56, '#1b1d20', c);
        cokeLine('#0c0d0e', 3, x + 440, g - 242, x + 412, g - 272, c); cokeLine('#0c0d0e', 5, x + 404, g - 265, x + 422, g - 282, c); // дворник
        cokePolyOn(c, '#4b4f54', [x + 322, g - 304, x + 470, g - 304, x + 484, g - 292, x + 336, g - 294]); // козырёк
        cokeRect(x + 340, g - 228, 110, 4, '#8c701a', c); cokeHazard(c, x + 330, g - 218, 130, 10);
        cokeRail(x + 8, g - 208, 72, c); cokeRail(x + 252, g - 208, 72, c);
        // палуба 2: электрошкаф и машинное отделение
        beam(x + 24, g - 326, 446, 18);
        cokeBox(x + 60, g - 404, 74, 78, '#8b939a', '#b9c0c5', '#5b6268', 18, c);
        cokeRect(x + 96, g - 400, 2, 70, '#4a5056', c); cokeRect(x + 88, g - 368, 5, 12, '#2a2e32', c); cokeRect(x + 102, g - 368, 5, 12, '#2a2e32', c);
        cokePolyOn(c, '#f2c218', [x + 76, g - 394, x + 68, g - 378, x + 84, g - 378]); cokeRect(x + 75, g - 389, 2, 7, '#111', c);
        cokeBox(x + 200, g - 408, 126, 82, '#6f716d', '#9d9f98', '#474945', 24, c);
        for (let k = 0; k < 6; k++) { cokeRect(x + 212 + k * 18, g - 394, 9, 52, '#33342f', c); cokeRect(x + 212 + k * 18, g - 394, 2, 52, '#a2a49d', c); }
        cokeRail(x + 28, g - 326, 432, c);
        // палуба 3 и верхний короб
        beam(x + 24, g - 480, 446, 18);
        cokeBox(x + 240, g - 560, 170, 80, '#a9b0ae', '#cfd4d2', '#767d7b', 28, c);
        for (let k = 1; k < 4; k++) cokeRect(x + 240 + k * 42, g - 556, 2, 72, '#767d7b', c);
        for (let k = 0; k < 7; k++) { cokeBolt(c, x + 248 + k * 26, g - 552, 2); cokeBolt(c, x + 248 + k * 26, g - 488, 2); }
        cokeRail(x + 28, g - 480, 204, c); cokeRail(x + 416, g - 480, 48, c);
        cokeStairs(x + 54, g - 326, x + 176, g - 480, c);
        // верхняя ферма
        beam(x + 16, g - 604, 462, 10); beam(x + 16, g - 576, 462, 14);
        for (let k = 0; k < 8; k++) { const px = x + 20 + k * 56; cokeLine('#636a70', 4, px, g - 576, px + 28, g - 598, c); cokeLine('#636a70', 4, px + 28, g - 598, px + 56, g - 576, c); }
        // штанга съёма двери
        cokeBox(x + 476, g - 566, 30, 506, '#565a5f', '#888c90', '#34373a', 14, c);
        cokeRect(x + 480, g - 562, 4, 498, '#9a9fa4', c);
        [g - 500, g - 370, g - 250, g - 130].forEach(y => {
          cokeBox(x + 506, y, 14, 30, '#2b2d30', '#666a6e', '#1a1b1d', 8, c);
          cokeHazard(c, x + 478, y + 40, 26, 30); cokeBolt(c, x + 491, y + 8, 4);
        });
        cokeStairs(x - 70, g - 4, x + 80, g - 204, c);
        cokeStairs(x + 136, g - 210, x + 36, g - 326, c);
        // кабели
        c.strokeStyle = '#141414'; c.lineWidth = 3;
        [[x + 134, g - 396, x + 170, g - 340, x + 200, g - 388], [x + 326, g - 390, x + 356, g - 330, x + 336, g - 300], [x + 40, g - 570, x + 120, g - 520, x + 240, g - 550], [x + 120, g - 168, x + 220, g - 110, x + 356, g - 168]].forEach(p => {
          c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[2], p[3], p[4], p[5]); c.stroke();
        });
        // табличка
        cokeRect(x + 188, g - 164, 130, 40, '#2a2d30', c); cokeRect(x + 191, g - 161, 124, 34, '#e9ebe6', c);
        c.fillStyle = '#10233d'; c.font = 'bold 30px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ДСМ', x + 253, g - 143);
        [[196, 156], [310, 156], [196, 132], [310, 132]].forEach(([dx, dy]) => cokeBolt(c, x + dx, g - dy));
        cokeRect(x + 196, g - 172, 6, 8, '#3c4045', c); cokeRect(x + 304, g - 172, 6, 8, '#3c4045', c);
        // прожектор (сам луч рисуется отдельно)
        cokeRect(x + 462, g - 468, 8, 14, '#222', c); cokeBox(x + 456, g - 458, 26, 18, '#34373a', '#5a5e62', '#1c1e20', 8, c);
        cokeRect(x + 462, g - 442, 16, 5, '#fff6c8', c);
        // ржавчина и копоть только по нарисованному
        c.save(); c.globalCompositeOperation = 'source-atop';
        cokeNoise(c, r, 0, 0, 680, 660, 3200, ['rgba(130,66,24,.35)', 'rgba(0,0,0,.25)']);
        for (let i = 0; i < 70; i++) {
          const px = r() * 670, y = 30 + r() * 560, h = 12 + r() * 40;
          cokeRect(px, y, 2 + r() * 2, h, cokeGrad(c, 0, y, 0, y + h, 'rgba(150,72,24,.55)', 'rgba(150,72,24,0)'), c);
        }
        c.restore();
      }

      // ДСМ: px — передний край, колёса стоят на рельсе g
      function drawDSM(px, g, t, moving) {
        const art = cokeArt(), x = px - 520;
        ctx.globalAlpha = 0.6; ctx.drawImage(art.shade.cv, x - 40, g - 34, 600, 76); ctx.globalAlpha = 1; // тень под машиной
        cokePut(art.dsm, x - 90, g - 630);
        [x + 60, x + 340].forEach(bx => {
          [bx + 34, bx + 106].forEach(wx => { // колесо как у вагона: реборда, обод, спицы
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
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; // луч прожектора и свет в кабине
        const beam = ctx.createLinearGradient(0, g - 437, 0, g - 210);
        beam.addColorStop(0, 'rgba(255,235,170,.32)'); beam.addColorStop(1, 'rgba(255,235,170,0)');
        cokePoly(beam, x + 462, g - 437, x + 478, g - 437, x + 580, g - 210, x + 470, g - 210);
        ctx.globalAlpha = 0.22 + 0.03 * Math.sin(t * 3); ctx.drawImage(art.glow.cv, x + 335, g - 300, 120, 80);
        ctx.restore();
        const lit = moving && Math.floor(t * 4) % 2;
        cokeRect(x + 454, g - 610, 12, 8, '#222');
        ctx.fillStyle = lit ? '#ff2d1a' : '#7f1d1d'; ctx.beginPath(); ctx.arc(x + 460, g - 618, 12, 0, Math.PI * 2); ctx.fill();
        if (lit) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(art.glow.cv, x + 420, g - 658, 80, 80); ctx.restore(); }
      }

      // клубы и языки пламени рисуются один раз и дальше только копируются (без лагов)
      const cokePuffs = ['220,38,38', '249,115,22', '253,224,71'].map(rgb => cokeSoft(rgb, 64, 0.75).cv);
      const cokeTongues = [['#c2260c', 'rgba(220,60,10,0)'], ['#ff7a12', 'rgba(255,120,20,0)'], ['#ffd94a', 'rgba(255,220,80,0)']].map(([a, b]) => cokeSprite(48, 120, c => {
        c.fillStyle = cokeGrad(c, 0, 120, 0, 0, a, a, b);
        c.beginPath(); c.moveTo(24, 120);
        c.bezierCurveTo(-6, 112, 2, 76, 16, 58); c.bezierCurveTo(24, 44, 14, 28, 28, 2);
        c.bezierCurveTo(30, 30, 46, 40, 40, 66); c.bezierCurveTo(54, 92, 50, 116, 24, 120); c.fill();
      }).cv);

      // огонь из двери: занимает всю опасную зону ±COKE_HALF, языки и искры уходят вверх, выше — дым
      function drawCokeFlame(x, g, t, grow) {
        const art = cokeArt(), reach = COKE_HALF * grow;
        for (let k = 0; k < 7; k++) { // дым
          const q = (t * 0.55 + k / 7) % 1, s = 50 + q * 90;
          ctx.globalAlpha = 0.8 * grow * Math.sin(q * Math.PI);
          ctx.drawImage(art.smoke.cv, x + Math.sin(k * 2.3 + q * 4) * 30 + q * 24 - s / 2, g - 350 - q * 230 - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
        cokePoly('rgba(234,88,12,.42)', x - 12, g - 392, x + 22, g - 390, x + reach * 0.7, g - 190, x + reach, g - 60, x + reach, g + 8, x - reach, g + 8, x - reach, g - 60, x - reach * 0.6, g - 200);
        const tongue = (layer, cx, base, w, h, lean) => {
          ctx.save(); ctx.translate(cx, base); ctx.transform(1, 0, lean, 1, 0, 0);
          ctx.drawImage(cokeTongues[layer], -w / 2, -h, w, h); ctx.restore();
        };
        for (let layer = 0; layer < 3; layer++) { // языки по всей высоте щели
          const n = [9, 7, 5][layer];
          for (let k = 0; k < n; k++) {
            const q = (t * (1.3 + layer * 0.3) + k * 0.618) % 1, side = k % 2 ? 1 : -1;
            ctx.globalAlpha = (1 - q * q) * (layer ? 0.9 : 0.75);
            tongue(layer, x + side * q * (reach - 22) * [1, 0.65, 0.3][layer], g - 40 - (k % 4) * 80 - q * 60,
              (46 - layer * 10) * grow, (150 - layer * 28 - q * 40) * grow, -side * 0.25 + Math.sin(t * 9 + k) * 0.18);
          }
          for (let k = 0; k < n; k++) { // стена пламени у пола
            const cx = x + (k / (n - 1) * 2 - 1) * (reach - 14) * [1, 0.75, 0.45][layer];
            ctx.globalAlpha = 0.85;
            tongue(layer, cx, g + 10, (44 - layer * 8) * grow, (120 - layer * 26 + Math.sin(t * 11 + k * 2.1 + layer) * 26) * grow, Math.sin(t * 7 + k) * 0.22);
          }
        }
        ctx.globalAlpha = 1;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; // раскалённое ядро у щели
        for (let k = 0; k < 8; k++) {
          const s = (34 + Math.sin(t * 17 + k * 1.9) * 7) * grow;
          ctx.drawImage(cokePuffs[2], x - s / 2, g - 380 + k * 46 - s * 0.7, s, s * 1.8);
        }
        for (let k = 0; k < 12; k++) { const cw = (3 + Math.sin(t * 23 + k * 2.6) * 2) * grow; cokeRect(x - cw / 2 + Math.sin(t * 15 + k) * 2, g - 390 + k * 29, cw, 30, 'rgba(255,250,220,.6)'); }
        ctx.restore();
        for (let k = 0; k < 14; k++) { // искры и угольки
          const q = (t * (0.7 + (k % 4) * 0.18) + k * 0.381) % 1;
          ctx.globalAlpha = 1 - q;
          cokeRect(x + Math.sin(k * 4.7) * (8 + q * reach) + Math.sin(t * 5 + k) * 6, g - 30 - (k * 67) % 300 - q * 150, k % 3 ? 2.5 : 4, k % 3 ? 4 : 4, k % 3 ? '#ffd45a' : '#ff6a14');
        }
        ctx.globalAlpha = 1;
      }

      // тёплый отсвет на соседних дверях, колоннах и полу
      function drawCokeGlow(x, g, t, grow) {
        const art = cokeArt(), flick = 0.9 + Math.sin(t * 19) * 0.06 + Math.sin(t * 31) * 0.04;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.55 * grow * flick;
        ctx.drawImage(art.glow.cv, x - 250, g - 500, 500, 620);
        ctx.globalAlpha = 0.5 * grow * flick;
        ctx.drawImage(art.glow.cv, x - 190, g - 45, 380, 100);
        ctx.restore();
      }

      function drawCokeFront(groundY) { // огонь и ДСМ поверх героини
        if (!coke) return;
        const g = groundY;
        coke.fire.forEach((d, i) => {
          if (d.t < d.warn) return;
          const x = COKE_FIRST + i * COKE_STEP, grow = Math.min(1, 0.4 + (d.t - d.warn) * 6);
          if (x < cameraX - 300 || x > cameraX + innerWidth * 3) return;
          drawCokeGlow(x, g, coke.time + i, grow);
          drawCokeFlame(x, g, coke.time + i * 0.37, grow);
        });
        // ограждение по краю рампы (перед героиней)
        const from = Math.floor(cameraX / 60) * 60 - 60, to = cameraX + innerWidth * 2.5;
        cokeFrontRail(g, from, to);
        // ДСМ стоит колёсами на нижних рельсах, палуба — на уровне рампы
        const f = g + COKE_DROP;
        ctx.save(); ctx.translate(coke.dsm, f); ctx.scale(DSM_SCALE, DSM_SCALE); ctx.translate(-coke.dsm, -f);
        drawDSM(coke.dsm, f, coke.time, coke.moving);
        czDrawDriver(coke.dsm, f);
        ctx.restore();
        czDrawDrop2(g);
        czDraw2(g, true);
      }

function drawCokeHud(cw, ch) {
        if (!coke) return;
        if (coke.hit > 0.9) cokeRect(0, 0, cw, ch, 'rgba(255,60,0,.25)');
        const msg = coke.dead ? (coke.dead.kind === 'crush' ? 'ДСМ задавила!' : '') : coke.fall && coke3On && coke.fall.t > FALL_DOWN + FALL_LIE3 ? 'Выбирайся: жми «Прыжок»' : coke.hit > 0.3 ? (coke.down ? (coke.downTime > 0.4 ? 'Укусили!' : '') : coke.bitten ? 'Укусили!' : 'Горячо!') : '';
        ctx.save(); ctx.textAlign = 'center'; ctx.font = 'bold 18px Inter, sans-serif';
        ctx.fillText('❤️'.repeat(coke.lives), cw / 2, msg ? 78 : 36);
        if (!msg && !coke.down && !coke.top && !coke.climb && !coke.dead && coke.time > 2 && gameState.playerX < cokeDoorX(66)) {
          ctx.fillStyle = '#fde047'; ctx.fillText(touch3 ? 'Спрыгнуть с рампы: свайп вниз' : 'Спрыгнуть с рампы: ↓ или S', cw / 2, 100);
        }
        if (!msg) { ctx.restore(); return; }
        cokeRect(cw / 2 - 110, 14, 220, 40, 'rgba(0,0,0,.75)');
        ctx.fillStyle = '#fde047'; ctx.fillText(msg, cw / 2, 40); ctx.restore();
      }

      const coke3On = false;
      const touch3 = matchMedia('(pointer: coarse)').matches; // телефон: другие подсказки // 3D-вид убран; старые проверки всегда идут по 2D-ветке
