      // --- КОКСОВЫЙ ЦЕХ: зомби на нижней дороге, прыжок через перила, смерть героини ---
      const CZ_START_X = 660, CZ_START_SIDE = 2.3; // старт героини: внизу, у лестницы в начале печи
      const CZ_FIRST_DOOR = 8;                 // двери у стартовой лестницы (№77–70) не загораются
      const CZ_ZOMBIE_X = cokeDoorX(50);       // зомби на дороге только начиная с двери №50
      const CZ_FLOOR = -4.7;                   // высота дороги в 3D, метры
      const CZ_SIDE_MIN = -1.2, CZ_SIDE_MAX = 12; // ширина дороги (вбок), метры
      const CZ_DSM_SIDE = 5.2;                 // правый край ДСМ: правее неё не давит
      const CZ_DROP_TIME = 1.7;            // прыжок через перила — короткая катсцена
      const CZ_ROOF_X = cokeDoorX(60);         // Виктор Ковальчук на крыше у двери №60
      const VIKTOR_NAME = 'Виктор Ковальчук', VIKTOR_HP = 2; // выстрелов на одного зомби крыши
      const CZ_MAX_DRAWN = 30;                 // сколько зомби максимум рисуется в 3D (для телефона)

      // оружие в коксовом цеху внизу: кого достаём
      function cokeAhead() {
        if (!coke || !coke.down || coke.dead || !weapon) return [];
        const w = WEAPONS[weapon], range = Math.max(w.range, 90) / 50;
        const c = Math.cos(look3.yaw), n = Math.sin(look3.yaw);
        const info = z => {
          const dx = (z.x - gameState.playerX) / 50, ds = z.s - coke.side, dist = Math.hypot(dx, ds);
          let ok = dist <= range;
          if (coke3On) ok = ok && (dist < 1 || (c * dx - n * ds) / dist > (w.type === 'gun' ? 0.95 : 0.6));
          else ok = ok && dx * gameState.facing > -0.3 && Math.abs(ds) < 2;
          return { z, dist, ok };
        };
        return coke.zs.filter(z => z.hp > 0).map(info).filter(i => i.ok).sort((a, b) => a.dist - b.dist).map(i => i.z);
      }

      // кнопка действия / пробел / клик: наверху прыжок (второй раз в прыжке — через перила), внизу удар
      function cokeAction() {
        if (cokeBusy() || coke.dead || coke.drop) return;
        if (coke.down) { if (!weapon) czArm(); if (weapon) attack(); else showToast('Возьмите оружие'); return; }
        const f = coke.fall;
        if (coke.climb) return;
        if (f) { if (coke3On && f.hop < 0 && f.t > FALL_DOWN + FALL_LIE3 + 0.3) f.hop = 0; return; }
        if (coke.jump < 0) coke.jump = 0;
        else if (coke.jump > 0.08 && !coke.top) czDrop();
      }

      // 2D: спрыгнуть через перила — клавиша вниз или свайп вниз
      addEventListener('keydown', e => { if (!e.repeat && !coke3On && !cokeBusy() && (e.code === 'ArrowDown' || e.code === 'KeyS') && !climbOptions().down) czDrop(); });
      let czSwipe = null;
      addEventListener('pointerdown', e => { czSwipe = e.target instanceof Element && !e.target.closest('button') ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null; }, true);
      addEventListener('pointerup', e => {
        const s = czSwipe; czSwipe = null;
        if (!s || s.id !== e.pointerId || coke3On || cokeBusy()) return;
        if (e.clientY - s.y > 50 && e.clientY - s.y > Math.abs(e.clientX - s.x) * 1.5) czDrop();
      }, true);

      // высота героини: 0 — на рампе, 1 — на дороге
      const czLevel = () => !coke || coke.top || coke.climb ? 0 : coke.drop ? Math.max(0, Math.min(1, (coke.drop.t / CZ_DROP_TIME - 0.6) / 0.3)) : coke.down ? 1 : 0;
      const czArc = () => 0;
      function cokeG(groundY) { // линия ног героини в 2D
        if (gameState.scene !== 'coke' || !coke) return groundY;
        if (coke.climb) return groundY - coke.climb.h2;
        if (coke.top) return groundY - ROOF_H;
        return groundY + czLevel() * (COKE_DROP + coke.side * 3) - czArc() * 60;
      }

      function czZombie(x, s, chase) {
        const r = Math.random();
        return { x, s, hp: ZOMBIE_HP, walk: r < 0.5, look: Math.random() < 0.35, way: Math.random() < 0.7 ? -1 : 1,
          phase: Math.random() * 6, speed: 30 + Math.random() * 20, hx: 0, hs: 0, chase, zombie: true,
          d: 0, vx: 0, vz: 0, air: 0, hit: 0, dead: 0, stun: 0, burn: 0, burnDps: 0, cd: 0, wind: 0 };
      }
      function czSpawnAll() {
        coke.zs = []; coke.bits = []; coke.stains = [];
        for (let x = CZ_ZOMBIE_X; x < COKE_WIDTH - 150; x += 35 + Math.random() * 50)
          coke.zs.push(czZombie(x, CZ_SIDE_MIN + 0.5 + Math.random() * (CZ_SIDE_MAX - CZ_SIDE_MIN - 1), false));
      }

      function czDrop() {
        if (!coke || coke.down || coke.top || coke.climb || coke.drop || coke.dead || coke.fall) return;
        let spot = gameState.playerX;
        coke.pits.forEach(h => { if (Math.abs(spot - h.x) < PIT_W / 2 + 15) spot = h.x - PIT_W / 2 - 20; });
        if (spot > DEBRIS_A - 20 && spot < DEBRIS_B + 20) spot = gameState.playerX = coke.px = DEBRIS_B + 25; // не в завал
        coke.spot = spot; coke.jump = -1;
        coke.drop = { t: 0, from: coke.side, to: Math.max(2.8, coke.side) };
      }
      function czLand() {
        coke.drop = null; coke.down = true; coke.downTime = 0; coke.wave = 2; coke.hit = 1;
        czArm();
      }
      function czArm() { // внизу в руки берётся оружие (или одолженный молоток)
        if (!weapon) { coke.lent = hammerFrom === null && !owned.size; weapon = hammerFrom !== null || coke.lent ? 'hammer' : [...owned][0]; }
      }

      // раздавливание ДСМ: куски и красное пятно
      function czSplat(z, floor = CZ_FLOOR) {
        coke.stains.push({ x: z.x, s: z.s, y: floor, r: 0.7 + Math.random() * 0.5 });
        if (coke.stains.length > 30) coke.stains.shift();
        const colors = ['#4b5563', '#3f444c', '#86a873', '#dc2626', '#7f1d1d'];
        for (let i = 0; i < 9; i++) coke.bits.push({ x: z.s, y: floor + 0.3 + Math.random(), floor, z: -z.x / 50,
          vx: (Math.random() - 0.5) * 7, vy: 2 + Math.random() * 4, vz: -Math.random() * 6,
          size: i === 0 ? 0.36 : 0.12 + Math.random() * 0.2, color: i === 0 ? '#dc2626' : colors[i % 5], t: 0 });
        if (coke.bits.length > 90) coke.bits.splice(0, coke.bits.length - 90);
      }

      // зомби не проходят друг сквозь друга
      function czSeparate() {
        const near = coke.zs.filter(z => z.hp > 0 && Math.abs(z.x - gameState.playerX) < 1500);
        const depth = coke3On ? 1 : 0.3; // в 2D глубина почти не видна — расходятся вдоль дороги
        for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
          const a = near[i], b = near[j], dx = (b.x - a.x) / 50;
          if (dx > 0.85 || dx < -0.85) continue;
          const ds = (b.s - a.s) * depth, d = Math.hypot(dx, ds);
          if (d >= 0.85) continue;
          const ux = d > 0.01 ? dx / d : 1, us = d > 0.01 ? ds / d : 0, push = (0.85 - d) * 0.5;
          a.x -= ux * push * 50; b.x += ux * push * 50;
          a.s = Math.max(CZ_SIDE_MIN, a.s - us * push); b.s = Math.min(CZ_SIDE_MAX, b.s + us * push);
        }
      }
      // после смерти: 6 ближайших набрасываются по кругу, ещё 12 стоят вторым рядом
      function czSpots() {
        const d = coke.dead, cx = (d.p[1].z + d.p[2].z) * -25, cs = (d.p[1].x + d.p[2].x) / 2;
        const near = coke.zs.filter(z => z.hp > 0).sort((a, b) => Math.hypot(a.x - cx, (a.s - cs) * 50) - Math.hypot(b.x - cx, (b.s - cs) * 50));
        // места по кругу раздаются по порядку углов, чтобы никто не лез напролом через других
        const angle = z => Math.atan2(z.s - cs, (z.x - cx) / 50);
        const order = [...near.slice(0, 6).sort((a, b) => angle(a) - angle(b)), ...near.slice(6, 18).sort((a, b) => angle(a) - angle(b))];
        order.forEach((z, i) => {
          const eat = i < 6, k = eat ? i : i - 6, r = eat ? 1.2 : 2.4;
          const a = angle(order[eat ? 0 : 6]) + k / (eat ? 6 : 12) * Math.PI * 2;
          // в 2D — шеренгой по обе стороны от тела
          const x = coke3On ? cx + Math.cos(a) * r * 50 : cx + (i % 2 ? 1 : -1) * (42 + Math.floor(i / 2) * 44);
          const s = coke3On ? cs + Math.sin(a) * r : coke.side + (i % 3 - 1) * 0.3;
          z.spot = { x, s, cx, cs, eat: coke3On ? eat : i < 2, wait: eat ? 0.4 + k * 0.15 : 1 + k * 0.08 };
          z.chase = true; z.wind = 0;
        });
      }

      function czUpdateZombies(dt) {
        const px = gameState.playerX, down = coke.down && !coke.dead && px > CZ_ZOMBIE_X - 200;
        if (down && !weapon) czArm();
        if (down) {
          coke.downTime += dt; coke.wave -= dt;
          if (coke.wave <= 0) { // волны всё больше и чаще
            coke.wave = Math.max(0.9, 3.5 - coke.downTime * 0.1);
            const alive = coke.zs.filter(z => z.chase && z.hp > 0).length;
            for (let i = 0, k = Math.min(45 - alive, 2 + Math.floor(coke.downTime / 5)); i < k; i++) {
              const a = Math.random() * Math.PI * 2, r = 7 + Math.random() * 4;
              const x = px + Math.cos(a) * r * 50;
              const s = Math.max(CZ_SIDE_MIN, Math.min(CZ_SIDE_MAX, coke.side + Math.sin(a) * r));
              if (x > coke.dsm + 100 && x > CZ_ZOMBIE_X - 100 && x < COKE_WIDTH - 50) coke.zs.push(czZombie(x, s, true));
            }
          }
        }
        coke.zs.forEach(z => {
          if (coke.moving && z.s < CZ_DSM_SIDE && z.x < coke.dsm + 10 && z.x > coke.dsm - 560) { czSplat(z); z.gone = true; return; }
          if (z.hp <= 0) { z.dead += dt; return; }
          z.hit = Math.max(0, z.hit - dt);
          if (z.burn > 0) { z.burn -= dt; damageZombie(z, z.burnDps * dt); }
          z.x += z.vx * dt; z.vx *= Math.exp(-7 * dt);
          z.air = Math.max(0, z.air + z.vz * dt);
          z.vz = z.air > 0 ? z.vz - 900 * dt : Math.max(0, z.vz);
          const dx = (px - z.x) / 50, ds = coke.side - z.s, dist = Math.hypot(dx, ds) || 0.01;
          if (down && dist < 14 + coke.downTime * 2) z.chase = true;
          if (z.air > 0 || Math.abs(z.vx) > 40) return;
          if (z.stun > 0) { z.stun -= dt; return; }
          if (coke.dead) { // сходятся к телу: каждый на своё место
            const t = z.spot;
            if (!t || coke.dead.t < t.wait) { z.phase += dt * 1.5; return; }
            const ex = (t.x - z.x) / 50, es = t.s - z.s, e = Math.hypot(ex, es);
            const cx = (t.cx - z.x) / 50, cs = t.cs - z.s, cl = Math.hypot(cx, cs) || 0.01;
            if (e > 0.15) {
              const v = Math.min(e, (t.eat ? 3.2 : 1.8) * dt);
              z.x += ex / e * v * 50; z.s += es / e * v; z.hx = ex / e; z.hs = es / e; z.phase += dt * 9; z.eat = false;
              if (t.eat && !t.leapt && e < 2) { t.leapt = true; z.vz = 170; } // бросок на добычу
            } else { z.hx = cx / cl; z.hs = cs / cl; z.eat = t.eat; z.phase += dt * (t.eat ? 7 : 2); }
            return;
          }
          if (z.chase && down) {
            z.hx = dx / dist; z.hs = ds / dist;
            z.cd = Math.max(0, z.cd - dt);
            if (z.wind > 0) {
              z.wind -= dt;
              if (z.wind <= 0) {
                z.cd = 1.2;
                if (dist < 1.3 && coke.hit <= 0 && !cheats.god) { coke.hit = 1.3; if (--coke.lives <= 0) czDie('zombie'); }
              }
              return;
            }
            if (dist < 1.05 && !z.cd && !z.hit) { z.wind = 0.45; return; }
            if (dist > 0.9) {
              z.phase += dt * 8;
              const go = Math.min(290, 90 + coke.downTime * 6) * (0.5 + 0.5 * Math.abs(Math.sin(z.phase))) * dt;
              z.x += z.hx * go; z.s += z.hs * go / 50;
            }
            return;
          }
          if (z.walk) { // идёт вперёд, пошатываясь
            z.phase += dt * 4;
            z.x += z.way * z.speed * dt;
            z.s = Math.max(CZ_SIDE_MIN, Math.min(CZ_SIDE_MAX, z.s + Math.sin(z.phase * 0.5) * 0.25 * dt));
            if (z.x < CZ_ZOMBIE_X) z.way = 1; else if (z.x > COKE_WIDTH - 100) z.way = -1;
            z.hx = z.way; z.hs = 0;
          } else { z.phase += dt * 1.5; z.hx = z.way; z.hs = 0; }
        });
        czSeparate();
        coke.zs = coke.zs.filter(z => !z.gone && z.dead < 1.5);
        coke.bits = coke.bits.filter(b => {
          b.t += dt; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
          if (b.y < b.floor + b.size / 2) { b.y = b.floor + b.size / 2; b.vx *= 0.8; b.vz *= 0.8; b.vy = 0; }
          return b.t < 6;
        });
      }

      // --- смерть и регдолл. Точки: голова, грудь, таз, локоть/кисть Л и П, колено/стопа Л и П ---
      const CZ_POSE = [[0, 1.68, 0], [0, 1.35, 0], [0, 0.85, 0],
        [-0.34, 1.08, 0], [-0.4, 0.8, 0.05], [0.34, 1.08, 0], [0.4, 0.8, 0.05],
        [-0.16, 0.45, 0.03], [-0.18, 0.06, 0], [0.16, 0.45, 0.03], [0.18, 0.06, 0]];
      const CZ_BONES = [[0, 1], [1, 2], [1, 3], [3, 4], [1, 5], [5, 6], [2, 7], [7, 8], [2, 9], [9, 10]];
      function czDie(kind) {
        if (coke.dead) return;
        if (coke.climb) { coke.down = coke.climb.h2 < 0; coke.climb = null; } // сбита с лестницы
        const down = coke.down, gy = down ? CZ_FLOOR : 0;
        const fx = coke3On ? -Math.sin(look3.yaw) : 0, fz = coke3On ? -Math.cos(look3.yaw) : -gameState.facing;
        const p = CZ_POSE.map(([r, y, f]) => {
          const x = coke.side - fz * r + fx * f, z = -gameState.playerX / 50 + fx * r + fz * f, py = gy + y;
          return { x, y: py, z, ox: x, oy: py, oz: z };
        });
        const sticks = CZ_BONES.concat([[0, 2], [3, 5], [7, 9]]).map(([a, b]) => [a, b, Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y, p[a].z - p[b].z)]);
        // толчок: грудь назад, колени вперёд — тело складывается и падает
        [0, 1].forEach(i => { p[i].ox += fx * 0.035; p[i].oz += fz * 0.035; });
        [7, 9].forEach(i => { p[i].ox -= fx * 0.03 + 0.008; p[i].oz -= fz * 0.03; });
        coke.dead = { kind, t: 0, p, sticks, gy, fx, fz, x: gameState.playerX };
        if (kind === 'zombie') czSpots();
        coke.moving = kind === 'zombie' && down && coke.moving; // после зомби ДСМ едет дальше и переедет тело
        coke.lives = 0; coke.jump = -1; coke.drop = null; coke.fall = null; coke.auto = false;
        coke.fire.clear(); sprayHeldDown = false; firing = 0; swing = null; sawSound(false);
        look3.pitch = -0.4;
        if (kind === 'crush') { // тело расплющено, кровь; ДСМ встала в паре метров
          p.forEach(q => { q.y = gy + 0.12 + (q.y - gy) * 0.12; q.oy = q.y; q.x += (Math.random() - 0.5) * 0.5; q.ox = q.x; q.z += (Math.random() - 0.5) * 0.7; q.oz = q.z; });
          czSplat({ x: gameState.playerX, s: coke.side }, gy);
          coke.dsm = gameState.playerX - 110; look3.yaw = Math.PI; look3.pitch = -0.7;
        }
      }
      function czDeathStep(dt) {
        const d = coke.dead;
        d.t += dt;
        if (d.t < (d.kind === 'fire' ? 1.3 : d.kind === 'crush' ? 0 : 0.7)) return; // сначала отдаляется камера
        const step = Math.min(dt, 1 / 30);
        d.p.forEach(q => {
          const vx = (q.x - q.ox) * 0.99, vy = (q.y - q.oy) * 0.99, vz = (q.z - q.oz) * 0.99;
          q.ox = q.x; q.oy = q.y; q.oz = q.z;
          q.x += vx; q.y += vy - 9.8 * step * step; q.z += vz;
        });
        for (let k = 0; k < 8; k++) {
          d.sticks.forEach(([a, b, len]) => {
            const A = d.p[a], B = d.p[b], x = B.x - A.x, y = B.y - A.y, z = B.z - A.z, l = Math.hypot(x, y, z) || 0.001, m = (l - len) / l * 0.5;
            A.x += x * m; A.y += y * m; A.z += z * m; B.x -= x * m; B.y -= y * m; B.z -= z * m;
          });
          d.p.forEach(q => { if (q.y < d.gy + 0.1) { q.y = d.gy + 0.1; q.ox += (q.x - q.ox) * 0.3; q.oz += (q.z - q.oz) * 0.3; } });
        }
      }
      function czRespawn() { // после зомби: на рампе, там где спрыгнула
        const spot = coke.spot, dsm = coke.dsm, lent = coke.lent;
        cokeReset();
        if (lent) weapon = null;
        if (spot === null) return; // на рампе ещё не была — сначала
        gameState.playerX = coke.px = spot; coke.down = false; coke.side = 0; coke.spot = spot;
        if (spot > DSM_TRIGGER) { coke.triggered = true; coke.moving = true; coke.dsm = Math.min(dsm, spot - 500); }
      }

      // весь «особый» ход: прыжок вниз, зомби, смерть. true — обычное обновление не нужно
      function czUpdate(dt) {
        gameState.depth = 0;
        czUpdateRoof(dt);
        czUi();
        if (coke.dead) {
          gameState.playerX = coke.px = coke.dead.x;
          czDeathStep(dt); czUpdateZombies(dt);
          if (coke.moving) {
            coke.dsm += DSM_SPEED * dt;
            const hip = coke.dead.p[2], x = -hip.z * 50;
            if (hip.x < CZ_DSM_SIDE && x < coke.dsm + 10) { // наехала на лежащую
              coke.dead = null; coke.side = hip.x; gameState.playerX = coke.px = x; czDie('crush');
              return true;
            }
          }
          if (coke.dead.kind === 'zombie' && coke.dead.t > 6.5) czRespawn();
          return true;
        }
        if (coke.drop) {
          const d = coke.drop;
          d.t += dt;
          coke.side = d.from + (d.to - d.from) * Math.min(1, d.t / CZ_DROP_TIME);
          gameState.playerX = coke.px;
          if (d.t >= CZ_DROP_TIME) czLand();
        }
        return false;
      }

      // --- затемнение, кнопки и прицел ---
      const czShade = document.createElement('div');
      czShade.style.cssText = 'position:fixed;inset:0;z-index:19;pointer-events:none;display:none';
      const czButton = document.createElement('button');
      czButton.type = 'button';
      czButton.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:45;display:none;padding:14px 24px;border-radius:14px;border:2px solid #facc15;background:#1e293b;color:#fde047;font:700 18px Inter,sans-serif';
      const czCross = document.createElement('div');
      czCross.textContent = '+';
      czCross.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:19;display:none;pointer-events:none;color:#fff;font:28px monospace';
      document.body.append(czShade, czButton, czCross);
      czButton.addEventListener('click', () => {
        czButton.blur();
        if (!coke || !coke.dead) return;
        if (coke.down) czRespawn(); else cokeReset();
      });
      function czUi() {
        const d = coke && gameState.scene === 'coke' && !mmOpen ? coke.dead : null;
        const show = !!d && (d.kind === 'zombie' || d.t > (d.kind === 'fire' ? 2.8 : 1.5));
        const label = !d || d.kind === 'zombie' ? 'Пропустить ⏭' : coke.down ? '↩ Назад на рампу' : '↩ В начало уровня';
        if (czButton.textContent !== label) czButton.textContent = label;
        if (show && czButton.style.display === 'none' && document.pointerLockElement) document.exitPointerLock();
        czButton.style.display = show ? 'block' : 'none';
        czShade.style.display = d && d.kind === 'zombie' ? 'block' : 'none';
        if (d && d.kind === 'zombie') {
          const k = Math.max(0, Math.min(1, (d.t - 2.5) / 3)), end = Math.max(0, Math.min(1, (d.t - 5) / 1.5));
          czShade.style.background = 'radial-gradient(circle, rgba(140,0,0,' + (k * 0.55 + end * 0.45) + ') 20%, rgba(60,0,0,' + (k * 0.9 + end * 0.1) + ') 80%)';
        }
        climbUi();
        czCross.style.display = coke && coke.down && !coke.dead && coke3On && gameState.scene === 'coke' && !mmOpen ? 'block' : 'none';
      }
      function czHide() { czButton.style.display = czShade.style.display = czCross.style.display = 'none'; }

      // --- 2D ---
      let czViewNow = 0.67; // где на экране линия рампы: ниже неё — дорога и ямы, поэтому кадр плавно поднимается
      function czView() {
        const want = !coke ? 0.67 : !coke.dead && (coke.climb || coke.top) ? 0.67 + 0.37 * Math.max(-0.45, Math.min(1, (coke.climb ? coke.climb.h2 : ROOF_H) / ROOF_H)) :
          coke.dead && coke.down ? 0.44 : coke.down || coke.drop ? 0.5 : coke.fall ? 0.52 : 0.67;
        czViewNow += (want - czViewNow) * 0.12;
        return czViewNow;
      }
      function czDraw2(g, front) {
        if (!coke) return;
        const floor = g + COKE_DROP, viewW = innerWidth * 820 / innerHeight / czZoom();
        const seen = x => x > cameraX - 80 && x < cameraX + viewW + 80; // рисуем только то, что в кадре
        if (!front) coke.stains.forEach(s => {
          if (!seen(s.x)) return;
          ctx.fillStyle = 'rgba(127,10,10,.8)'; ctx.beginPath(); ctx.ellipse(s.x, floor + s.s * 3, s.r * 45, s.r * 9, 0, 0, Math.PI * 2); ctx.fill();
        });
        coke.zs.filter(z => (z.s > CZ_DSM_SIDE) === front && seen(z.x)).sort((a, b) => a.s - b.s).forEach(z => {
          const dir = (z.hx || (z.look && gameState.playerX < z.x ? -1 : z.way)) < 0 ? -1 : 1;
          const moving = z.walk || z.chase, a = Math.sin(z.phase * 1.3) * (moving ? 3 : 1);
          ctx.save();
          ctx.translate(z.x, floor + z.s * 3 - z.air + (z.eat ? 14 : 0));
          ctx.rotate(dir * (z.hp <= 0 ? -Math.min(1, z.dead * 3) * 1.55 : z.eat ? 0.7 + Math.sin(z.phase) * 0.15 : moving ? 0.13 + Math.sin(z.phase) * 0.08 : Math.sin(z.phase) * 0.03));
          ctx.globalAlpha = Math.max(0, Math.min(1, (1.5 - z.dead) * 2));
          drawCharacter(0, 0, { facing: dir, walkPhase: moving ? z.phase || 0.1 : 0, helmetColor: '#dc2626', jacketColor: z.hit ? '#fecaca' : '#4b5563',
            accentColor: '#dc2626', pantsColor: '#3f444c', mustache: false });
          if (z.chase || z.wind > 0) {
            ctx.fillStyle = '#4b5563'; ctx.fillRect(dir > 0 ? 2 : -24, -58 + a, 22, 6); ctx.fillRect(dir > 0 ? 0 : -20, -50 - a, 20, 6);
            ctx.fillStyle = '#86a873'; ctx.fillRect(dir > 0 ? 24 : -30, -59 + a, 6, 8); ctx.fillRect(dir > 0 ? 20 : -26, -51 - a, 6, 8);
          }
          ctx.fillStyle = '#bef264'; ctx.fillRect(dir * 3 - 1, -80, 3, 3); ctx.fillRect(dir * 8 - 1, -80, 3, 3);
          ctx.restore();
        });
        if (front) coke.bits.forEach(b => {
          const x = -b.z * 50;
          if (seen(x)) cokeRect(x - b.size * 25, floor - (b.y - CZ_FLOOR) * 52 + b.x * 3 - b.size * 25, b.size * 50, b.size * 50, b.color);
        });
      }
      function czBody(d) { // цвета частей тела; после огня — обугленное
        const burnt = d.kind === 'fire', c = (normal, black) => burnt ? black : normal;
        return {
          colors: ['#f8d5b8', '#4b5563', '#4b5563', '#f8d5b8', '#4b5563', '#f8d5b8', '#3f444c', '#111827', '#3f444c', '#111827'].map((v, i) => c(v, i % 2 ? '#171310' : '#221a15')),
          widths: [0.14, 0.36, 0.15, 0.11, 0.15, 0.11, 0.19, 0.15, 0.19, 0.15],
          head: c('#f8d5b8', '#1d1612'), hair: c('#c2410c', '#0f0b09'), helmet: c('#f8fafc', '#2a2724')
        };
      }
      function czDrawBody2(groundY) {
        const d = coke.dead, b = czBody(d), level = groundY + (coke.down ? COKE_DROP + coke.side * 3 : 0);
        const at = i => [-d.p[i].z * 50, level - (d.p[i].y - d.gy) * 52];
        CZ_BONES.forEach(([i, j], k) => { ctx.lineCap = 'round'; cokeLine(b.colors[k], b.widths[k] * 52, ...at(i), ...at(j)); });
        const [x, y] = at(0);
        const circle = (color, cx, cy, r) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); };
        circle(b.hair, x - gameState.facing * 6, y + 2, 10); circle(b.head, x, y, 11); circle(b.helmet, x, y - 7, 10);
        if (d.kind === 'fire') for (let i = 0; i < 8; i++) {
          const q = d.p[i + 1], f = (Date.now() / 700 + i * 0.37) % 1;
          circle('rgba(90,85,80,' + (0.5 * (1 - f)) + ')', -q.z * 50 + Math.sin(i * 5) * 6, level - (q.y - d.gy) * 52 - f * 55, 3 + f * 8);
          if (i % 2) circle('#ea580c', -q.z * 50, level - (q.y - d.gy) * 52, 2);
        }
      }

      // --- 3D ---
      function czBuild3(v) {
        const { T, scene, cam } = v, cube = new T.BoxGeometry(1, 1, 1), sph = new T.SphereGeometry(1, 10, 8), mats = {};
        const mat = c => mats[c] || (mats[c] = new T.MeshLambertMaterial({ color: c }));
        const add = (geo, c, x, y, z, w, h, d, p) => { const m = new T.Mesh(geo, mat(c)); m.position.set(x, y, z); m.scale.set(w, h, d); p.add(m); return m; };
        const box = (c, x, y, z, w, h, d, p = scene) => add(cube, c, x, y, z, w, h, d, p);
        const ball = (c, x, y, z, w, h, d, p = scene) => add(sph, c, x, y, z, w, h, d, p);
        const person = () => {
          const g = new T.Group(), body = new T.Group(); g.add(body); scene.add(g); g.visible = false;
          const shirt = box('#4b5563', 0, 1.1, 0, 0.34, 0.66, 0.56, body);
          box('#f8fafc', 0, 0.98, 0, 0.36, 0.07, 0.58, body);
          [-0.19, 0.19].forEach(z => box('#dc2626', 0, 1.29, z, 0.36, 0.3, 0.14, body));
          const legs = [], arms = [];
          [-1, 1].forEach(s => {
            const leg = new T.Group(); leg.position.set(0, 0.76, s * 0.15); body.add(leg);
            box('#3f444c', 0, -0.33, 0, 0.23, 0.66, 0.22, leg); box('#111827', 0.05, -0.7, 0, 0.34, 0.13, 0.24, leg);
            const arm = new T.Group(); arm.position.set(0, 1.36, s * 0.37); body.add(arm);
            box('#4b5563', 0, -0.25, 0, 0.17, 0.5, 0.15, arm); ball('#86a873', 0, -0.55, 0, 0.08, 0.1, 0.08, arm);
            legs.push(leg); arms.push(arm);
          });
          const head = new T.Group(); head.position.set(0, 1.64, 0); body.add(head);
          ball('#86a873', 0, 0, 0, 0.21, 0.23, 0.2, head);
          ball('#dc2626', 0, 0.17, 0, 0.25, 0.15, 0.25, head); box('#dc2626', 0.05, 0.14, 0, 0.52, 0.05, 0.48, head);
          [-0.08, 0.08].forEach(z => ball('#bef264', 0.2, 0.02, z, 0.03, 0.035, 0.035, head));
          return { g, body, shirt, legs, arms, head, helmet: head.children.slice(1, 3) };
        };
        const pool = Array.from({ length: CZ_MAX_DRAWN }, person);
        // дорога: широкий пол, забор справа, пятна и куски
        box('#4a4540', 9, -4.8, -(COKE_WIDTH / 100), 22, 0.19, COKE_WIDTH / 50 + 20);
        box('#57504a', 13.2, -3.9, -(COKE_WIDTH / 100), 0.3, 1.8, COKE_WIDTH / 50 + 20);
        const disc = new T.CircleGeometry(1, 14), blood = new T.MeshBasicMaterial({ color: '#7f0a0a' });
        const stains = Array.from({ length: 30 }, () => { const m = new T.Mesh(disc, blood); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return m; });
        const bits = Array.from({ length: 90 }, () => { const m = box('#7f1d1d', 0, 0, 0, 0.1, 0.1, 0.1); m.visible = false; return m; });
        // тело героини для смерти
        const limbs = CZ_BONES.map(() => box('#222222', 0, 0, 0, 0.1, 0.1, 0.1));
        const head = [ball('#000000', 0, 0, 0, 0.16, 0.18, 0.16), ball('#000000', 0, 0, 0, 0.17, 0.2, 0.17), ball('#000000', 0, 0, 0, 0.2, 0.12, 0.2)];
        scene.add(cam);
        const hand = new T.Group(); cam.add(hand);
        const palm = ball('#f8d5b8', 0, 0, 0, 0.11, 0.08, 0.13); palm.visible = false;
        return { Sprite: T.Sprite, SpriteMaterial: T.SpriteMaterial, CanvasTexture: T.CanvasTexture, palm, person, pool, stains, bits, limbs, head, hand, held: null, box, ball, mat, frustum: new T.Frustum(), pm: new T.Matrix4(), sphere: new T.Sphere(new T.Vector3(), 1.2), up: new T.Vector3() };
      }
      function czWeaponModel(k, name) { // оружие в руке от первого лица
        const g = k.hand;
        while (g.children.length) g.remove(g.children[0]);
        const b = (c, x, y, z, w, h, d) => k.box(c, x, y, z, w, h, d, g);
        if (name === 'hammer' || name === 'wrench' || name === 'sledge') {
          const long = name === 'sledge' ? 0.65 : 0.45;
          b(name === 'wrench' ? '#9aa4a8' : '#8a5a36', 0, 0, 0, 0.05, long, 0.05);
          b('#9aa4a8', 0, long / 2, 0, name === 'sledge' ? 0.3 : 0.18, name === 'sledge' ? 0.18 : 0.1, 0.1);
        } else if (name === 'shotgun') {
          [-0.035, 0.035].forEach(x => b('#252b30', x, 0.02, -0.25, 0.06, 0.06, 0.7));
          b('#7c4a21', 0, -0.06, 0.15, 0.13, 0.11, 0.35);
        } else if (name) {
          b(name === 'flamer' ? '#b91c1c' : '#d97706', 0, -0.05, 0, 0.18, 0.18, 0.4);
          b('#334155', 0, 0, -0.35, 0.07, 0.07, 0.4);
          if (name === 'grinder') b('#cbd5e1', 0, 0, -0.55, 0.02, 0.3, 0.3);
        }
        b('#f8d5b8', 0, -0.16, 0.05, 0.11, 0.11, 0.14);
      }
      function czDraw3(v) {
        const k = v.cz || (v.cz = czBuild3(v)), { T, cam } = v;
        let d = coke.dead;
        czRoof3(k);
        if (coke.drop) { // катсцена прыжка: рука на перилах → ноги через поручень → приземление
          const q = Math.min(1, coke.drop.t / CZ_DROP_TIME), z0 = -coke.px / 50;
          d = { kind: 'jump', fx: 0, fz: -1, p: czVault(q, coke.drop.from).map(([x, y, z]) => ({ x, y, z: z0 + z })) };
          if (q < 0.3) { cam.position.set(2.35, 1.55, z0 - 0.85); cam.lookAt(1.6, 1.02, z0 - 0.12); } // крупно: рука ложится на поручень
          else if (q < 0.68) { cam.position.set(4.3, 1.25, z0 - 1.9); cam.lookAt(1.75, 0.95, z0); }
          else { cam.position.set(7, -2.2, z0 - 3); cam.lookAt(d.p[2].x, d.p[2].y, z0); }
        } else if (d) { // камера отдаляется, крутится вокруг тела
          const q = Math.min(1, d.t / (d.kind === 'fire' ? 1.2 : 0.7)), e = q * q * (3 - 2 * q);
          const tx = d.p[2].x, ty = d.p[2].y + 0.2, tz = d.p[2].z, dist = 0.2 + e * 3.8;
          const c = Math.cos(look3.pitch), x = tx + Math.sin(look3.yaw) * c * dist, z = tz + Math.cos(look3.yaw) * c * dist;
          cam.position.set(Math.max(-1.5, x), Math.max(d.gy + 0.35, ty - Math.sin(look3.pitch) * dist), z);
          cam.lookAt(tx, ty, tz);
        }
        const b = d && czBody(d);
        k.limbs.forEach((m, i) => {
          m.visible = !!d;
          if (!d) return;
          const [a, c] = CZ_BONES[i], A = d.p[a], B = d.p[c];
          m.material = k.mat(b.colors[i]);
          m.position.set((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
          m.lookAt(B.x, B.y, B.z);
          m.scale.set(b.widths[i], b.widths[i], Math.hypot(B.x - A.x, B.y - A.y, B.z - A.z) + 0.05);
        });
        k.palm.visible = !!coke.drop;
        if (coke.drop) k.palm.position.set(d.p[6].x, d.p[6].y, d.p[6].z); // ладонь на поручне
        k.head.forEach((m, i) => {
          m.visible = !!d;
          if (!d) return;
          const h = d.p[0], n = d.p[1], ux = (h.x - n.x) * 0.45, uy = (h.y - n.y) * 0.45, uz = (h.z - n.z) * 0.45, q = [0, -0.3, 1][i];
          m.material = k.mat([b.head, b.hair, b.helmet][i]);
          m.position.set(h.x + ux * q - (i === 1 ? d.fx * 0.07 : 0), h.y + uy * q, h.z + uz * q - (i === 1 ? d.fz * 0.07 : 0));
        });

        // рисуем только зомби, которых видит камера
        cam.updateMatrixWorld();
        k.frustum.setFromProjectionMatrix(k.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
        const seen = [];
        coke.zs.forEach(z => {
          const dx = z.s - cam.position.x, dz = -z.x / 50 - cam.position.z, dist = dx * dx + dz * dz;
          if (dist > 45 * 45) return;
          // под ямой зомби не рисуем, иначе голова торчит из дна
          if (!coke.down && z.s < 2.3 && COKE_PITS.some(([x]) => Math.abs(z.x - x) < PIT_W)) return;
          k.sphere.center.set(z.s, CZ_FLOOR + 1, -z.x / 50);
          if (k.frustum.intersectsSphere(k.sphere)) seen.push({ z, dist });
        });
        seen.sort((a, b) => a.dist - b.dist);
        k.pool.forEach((m, i) => {
          const z = seen[i] && seen[i].z;
          m.g.visible = !!z;
          if (!z) return;
          const moving = z.walk || z.chase;
          m.g.position.set(z.s, CZ_FLOOR + z.air / 50, -z.x / 50);
          const yaw = Math.atan2(z.hx, z.hs); // (вбок, вперёд) → поворот модели
          m.g.rotation.y = yaw;
          const toHero = Math.atan2(gameState.playerX / 50 - z.x / 50, coke.side - z.s) - yaw;
          m.head.rotation.y = z.look && !z.chase ? Math.max(-1.3, Math.min(1.3, Math.atan2(Math.sin(toHero), Math.cos(toHero)))) : 0;
          m.body.position.y = z.eat ? -0.4 : 0; // присел на колени
          m.body.rotation.z = z.hp <= 0 ? Math.min(1, z.dead * 3) * 1.5 : z.eat ? -0.55 - Math.sin(z.phase * 0.5) * 0.12 : moving ? -0.13 - Math.sin(z.phase) * 0.07 : 0;
          m.body.rotation.x = moving ? Math.sin(z.phase * 0.5) * 0.09 : Math.sin(z.phase) * 0.035;
          const step = moving && !z.eat ? Math.sin(z.phase) * 0.45 : 0;
          m.legs[0].rotation.z = z.eat ? 1.4 : step; m.legs[1].rotation.z = z.eat ? 0.2 : -step * 0.4;
          m.arms.forEach((a, j) => a.rotation.z = z.eat ? 1.1 + Math.sin(z.phase + j * Math.PI) * 0.55 : z.wind > 0 ? 2.6 : z.chase ? 1.5 + Math.sin(z.phase * 1.3 + j * 3) * 0.15 : Math.sin(z.phase + j * 3) * 0.08);
          m.shirt.material = k.mat(z.hit ? '#fecaca' : z.burn > 0 ? '#f97316' : '#4b5563');
        });
        k.stains.forEach((m, i) => {
          const s = coke.stains[i];
          m.visible = !!s;
          if (s) { m.position.set(s.s, s.y + 0.02 + i * 0.0005, -s.x / 50); m.scale.setScalar(s.r); }
        });
        k.bits.forEach((m, i) => {
          const q = coke.bits[i];
          m.visible = !!q;
          if (q) { m.material = k.mat(q.color); m.position.set(q.x, q.y, q.z); m.scale.setScalar(q.size); m.rotation.set(q.y * 3, q.x * 3, 0); }
        });

        const name = coke.down && !coke.dead ? weapon : null;
        if (name !== k.held) { k.held = name; czWeaponModel(k, name); }
        k.hand.visible = !!name;
        const p = swing ? Math.sin(Math.min(1, swing.t / swing.dur) * Math.PI) : 0;
        k.hand.position.set(Math.min(0.38, 0.22 * cam.aspect), -0.28, -0.6 + (flash > 0 ? 0.12 : 0));
        k.hand.rotation.set(-p * 1.5 - (reload ? 0.6 : 0), 0, p * 0.6);
      }

      // --- ПРЫЖОК ЧЕРЕЗ ПЕРИЛА: позы по ключевым кадрам ---
      function czBlend(keys, q) {
        let i = 1; while (i < keys.length - 1 && keys[i][0] < q) i++;
        const [ta, a] = keys[i - 1], [tb, b] = keys[i], u = Math.max(0, Math.min(1, (q - ta) / (tb - ta))), e = u * u * (3 - 2 * u);
        return a.map((point, j) => point.map((v, n) => v + (b[j][n] - v) * e));
      }
      // 3D, точки [вбок, высота, вперёд(-)]: голова, грудь, таз, локоть/кисть Л и П, колено/стопа Л и П
      function czVault(q, from) {
        const stand = x => CZ_POSE.map(([r, y]) => [x + r, y, 0]);
        const hand = [1.65, 1.04, -0.15]; // правая рука на поручне
        const lean = [[1.25, 1.66, -0.05], [1.3, 1.34, 0], [1.15, 0.86, 0.05], [0.95, 1.1, 0.1], [0.85, 0.82, 0],
          [1.55, 1.25, -0.2], hand, [1.05, 0.45, 0.1], [1, 0.06, 0.15], [1.3, 0.45, -0.05], [1.3, 0.06, 0]];
        const over = [[1.05, 1.85, 0.3], [1.25, 1.58, 0.22], [1.65, 1.35, 0.12], [0.9, 1.5, 0.45], [0.65, 1.7, 0.5],
          [1.55, 1.38, -0.05], hand, [2.1, 1.55, -0.1], [2.5, 1.3, -0.3], [2.05, 1.4, 0.3], [2.4, 1.15, 0.35]];
        const clear = [[1.95, 1.8, 0.1], [2.05, 1.5, 0.05], [2.25, 1, 0], [1.75, 1.6, 0.3], [1.6, 1.85, 0.35],
          [1.8, 1.3, -0.15], hand, [2.45, 0.65, -0.15], [2.5, 0.2, -0.25], [2.45, 0.65, 0.15], [2.55, 0.25, 0.15]];
        const at = (x, y) => CZ_POSE.map(([r, h], j) => [x + r, y + h + (j === 4 || j === 6 ? 0.7 : 0), 0]);
        const crouch = [[2.85, -3.45, -0.05], [2.8, -3.75, 0], [2.8, -4.15, 0.1], [2.4, -3.95, -0.1], [2.3, -4.2, -0.2],
          [3.2, -3.95, -0.1], [3.3, -4.2, -0.2], [2.62, -4.3, -0.3], [2.62, -4.64, 0], [2.98, -4.3, -0.3], [2.98, -4.64, 0]];
        return czBlend([[0, stand(from)], [0.24, lean], [0.46, over], [0.6, clear], [0.82, at(2.75, -4.2)], [0.9, crouch], [1, stand(2.8).map(([x, y, z]) => [x, y + CZ_FLOOR, z])]], q);
      }
      // 2D, точки [вперёд, высота от рампы] в пикселях
      function czDrawDrop2(groundY) {
        if (!coke || !coke.drop) return;
        const low = -(COKE_DROP + coke.drop.to * 3);
        const stand = y => [[0, 86], [0, 68], [0, 43], [-12, 55], [-14, 40], [12, 55], [14, 40], [-6, 22], [-8, 2], [6, 22], [8, 2]].map(([x, h]) => [x, h + y]);
        const lean = [[16, 82], [12, 64], [2, 43], [-4, 52], [-6, 36], [20, 46], [22, 30], [-5, 23], [-10, 2], [8, 23], [10, 2]];
        const over = [[-22, 76], [-14, 66], [4, 54], [-30, 70], [-40, 82], [10, 46], [22, 30], [26, 68], [46, 66], [22, 54], [42, 48]];
        const clear = [[6, 72], [8, 54], [16, 30], [-4, 66], [-8, 84], [18, 42], [22, 30], [26, 14], [28, -8], [34, 18], [40, -4]];
        const crouch = [[34, 64], [30, 48], [26, 24], [14, 34], [12, 20], [44, 34], [48, 22], [18, 14], [18, 2], [40, 14], [38, 2]].map(([x, y]) => [x, y + low]);
        const end = stand(low).map(([x, y]) => [x + 28, y]);
        const air = end.map(([x, y], j) => [x, y + 40 + (j === 4 || j === 6 ? 40 : 0)]);
        const pts = czBlend([[0, stand(0)], [0.24, lean], [0.46, over], [0.6, clear], [0.82, air], [0.9, crouch], [1, end]], Math.min(1, coke.drop.t / CZ_DROP_TIME));
        const to = ([x, y]) => [gameState.playerX + x * gameState.facing, groundY - y];
        const b = czBody({ kind: 'jump' });
        ctx.lineCap = 'round';
        CZ_BONES.forEach(([i, j], n) => cokeLine(b.colors[n], b.widths[n] * 52, ...to(pts[i]), ...to(pts[j])));
        const [x, y] = to(pts[0]);
        const circle = (color, cx, cy, r) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); };
        circle(b.hair, x - gameState.facing * 6, y + 2, 10); circle(b.head, x, y, 11); circle(b.helmet, x, y - 7, 10);
        const [hx, hy] = to(pts[6]); circle(b.head, hx, hy, 4.5);
      }

      // --- СТРЕЛОК НА КРЫШЕ БАТАРЕИ: на героиню не влияет, только картинка ---
      function czUpdateRoof(dt) {
        const r = coke.roof || (coke.roof = { zs: [], next: 0.3, cool: 0.5, flash: 0 });
        r.flash -= dt; r.cool -= dt; r.next -= dt;
        if (r.next <= 0 && r.zs.filter(z => !z.dead).length < 2) {
          r.next = 1.2 + Math.random() * 1.5; // range — дальность выстрела по этому зомби, в 3 раза дальше прежней
          r.zs.push({ x: CZ_ROOF_X + 1000 + Math.random() * 150, speed: 55 + Math.random() * 30, range: (130 + Math.random() * 180) * 3, hp: VIKTOR_HP, hurt: 0, dead: 0, phase: Math.random() * 6 });
        }
        r.zs.forEach(z => {
          if (z.dead) { z.dead += dt; return; }
          z.phase += dt * 6; z.hurt -= dt; z.x = Math.max(CZ_ROOF_X + 110, z.x - z.speed * dt);
          if (z.x <= CZ_ROOF_X + z.range && r.cool <= 0) {
            r.cool = 0.7; r.flash = 0.1; czShot();
            if (--z.hp <= 0) z.dead = 0.001; else z.hurt = 0.6; // первое попадание — мигает
          }
        });
        r.zs = r.zs.filter(z => z.dead < 1.2);
      }
      function czShot() { // тихий хлопок пистолета, слышен только у старта
        if (!audioCtx || Math.abs(gameState.playerX - CZ_ROOF_X) > 1100) return;
        const n = Math.floor(audioCtx.sampleRate * 0.14), buf = audioCtx.createBuffer(1, n, audioCtx.sampleRate), data = buf.getChannelData(0);
        for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
        const src = audioCtx.createBufferSource(), gain = audioCtx.createGain();
        src.buffer = buf; gain.gain.value = 0.12; src.connect(gain); gain.connect(audioCtx.destination); src.start();
      }
      // у старта камера чуть дальше, чтобы стрелок помещался в кадр; дальше плавно возвращается
      function czZoom() {
        if (!coke || coke.down || coke.top || coke.climb || coke.drop || coke.dead) return 1;
        const near = Math.max(0, Math.min(1, (700 - Math.abs(gameState.playerX - CZ_ROOF_X)) / 300));
        return 1 - 0.18 * near;
      }
      function czDrawRoof2(g) {
        const r = coke && coke.roof;
        if (!r) return;
        const y = g - 500, who = { helmetColor: '#f8fafc', jacketColor: '#4b5563', accentColor: '#dc2626', pantsColor: '#3f444c', mustache: false };
        r.zs.forEach(z => {
          ctx.save(); ctx.translate(z.x, y);
          const blink = !z.dead && z.hurt > 0 && Math.floor(z.hurt * 12) % 2 === 1;
          ctx.globalAlpha = blink ? 0.2 : Math.max(0, Math.min(1, (1.2 - z.dead) * 2));
          ctx.rotate(z.dead ? Math.min(1, z.dead * 3) * 1.55 : -0.13 - Math.sin(z.phase) * 0.07);
          drawCharacter(0, 0, { ...who, helmetColor: '#dc2626', facing: -1, walkPhase: z.phase });
          ctx.fillStyle = '#86a873'; ctx.fillRect(-30, -58, 8, 7); ctx.fillStyle = '#4b5563'; ctx.fillRect(-23, -57, 22, 6);
          ctx.restore();
        });
        drawCharacter(CZ_ROOF_X, y, { ...who, facing: 1, walkPhase: 0 });
        ctx.font = 'bold 16px Inter, sans-serif'; ctx.textAlign = 'center';
        const tw = ctx.measureText(VIKTOR_NAME).width + 16;
        cokeRect(CZ_ROOF_X - tw / 2, y - 130, tw, 24, 'rgba(15,23,42,.85)');
        ctx.fillStyle = '#f8fafc'; ctx.fillText(VIKTOR_NAME, CZ_ROOF_X, y - 113);
        cokeRect(CZ_ROOF_X + 4, y - 57, 24, 7, '#4b5563'); cokeRect(CZ_ROOF_X + 27, y - 58, 7, 8, '#f8d5b8');
        cokeRect(CZ_ROOF_X + 32, y - 62, 18, 6, '#111827'); cokeRect(CZ_ROOF_X + 33, y - 57, 5, 8, '#111827');
        if (r.flash > 0) cokePoly('#fde047', CZ_ROOF_X + 50, y - 59, CZ_ROOF_X + 68, y - 68, CZ_ROOF_X + 62, y - 59, CZ_ROOF_X + 70, y - 51);
      }
      function czRoof3(k) {
        const r = coke.roof;
        if (!r) return;
        if (!k.roof) {
          const make = helmet => { const m = k.person(); m.helmet.forEach(h => { h.material = k.mat(helmet); }); return m; };
          k.roof = { hero: make('#f8fafc'), zs: [make('#dc2626'), make('#dc2626'), make('#dc2626'), make('#dc2626')] };
          const h = k.roof.hero;
          h.head.children[0].material = k.mat('#f8d5b8'); h.head.children.slice(3).forEach(e => { e.material = k.mat('#1e293b'); });
          h.arms.forEach(a => { a.children[1].material = k.mat('#f8d5b8'); });
          h.arms[1].rotation.z = 1.55;
          k.box('#111827', 0.06, -0.72, 0, 0.1, 0.3, 0.09, h.arms[1]);
          k.roof.flash = k.ball('#fde047', 0, 0, 0, 0.16, 0.12, 0.12);
          const c = document.createElement('canvas'); c.width = 512; c.height = 80;
          const t = c.getContext('2d'); t.fillStyle = 'rgba(15,23,42,.85)'; t.fillRect(0, 0, 512, 80);
          t.fillStyle = '#f8fafc'; t.font = 'bold 48px sans-serif'; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillText(VIKTOR_NAME, 256, 42);
          const tag = new k.Sprite(new k.SpriteMaterial({ map: new k.CanvasTexture(c) }));
          tag.scale.set(2.6, 0.41, 1); tag.position.set(0, 2.35, 0); h.g.add(tag);
        }
        const place = (m, x) => { m.g.visible = true; m.g.position.set(-1.45, 7.1, -x / 50); };
        place(k.roof.hero, CZ_ROOF_X); k.roof.hero.g.rotation.y = Math.PI / 2; // лицом вперёд по крыше
        k.roof.flash.visible = r.flash > 0; k.roof.flash.position.set(-1.08, 8.45, -CZ_ROOF_X / 50 - 0.85);
        k.roof.zs.forEach((m, i) => {
          const z = r.zs[i];
          m.g.visible = !!z;
          if (!z) return;
          place(m, z.x); m.g.rotation.y = -Math.PI / 2;
          if (!z.dead && z.hurt > 0 && Math.floor(z.hurt * 12) % 2 === 1) m.g.visible = false;
          m.body.rotation.z = z.dead ? Math.min(1, z.dead * 3) * 1.5 : -0.13 - Math.sin(z.phase) * 0.07;
          m.legs[0].rotation.z = z.dead ? 0 : Math.sin(z.phase) * 0.45; m.legs[1].rotation.z = -m.legs[0].rotation.z * 0.4;
          m.arms.forEach(a => { a.rotation.z = 1.5; });
        });
      }

      // --- ЛЕСТНИЦЫ: в начале печи (дорога ↔ рампа), в конце (рампа ↔ крыша и вертикальная) ---
      const ROOF_H = 500, ROOF_Y = 7.1, CLIMB_SPEED = 240; // крыша: 2D пиксели и 3D метры
      const ST_X1 = 720, ST_X2 = 1020;                     // стартовая лестница: низ и верх
      const END_X1 = cokeDoorX(5) + 140, END_X2 = END_X1 + 300; // лестницы наверх, как на ДСМ
      const LAD_X = END_X2 + 150;                          // вертикальная лестница с дороги
      const roadH = side => -(COKE_DROP + side * 3);
      // точка пути: x, h — высота в 2D, y — высота в 3D, side — вбок в 3D
      const pt = (x, h, y, side) => ({ x, h, y, side });
      const atRoad = (x, side = 2.3) => ({ level: 'road', ...pt(x, roadH(side), CZ_FLOOR, side) });
      const atRamp = (x, side) => ({ level: 'ramp', ...pt(x, 0, 0, side) });
      const atRoof = x => ({ level: 'roof', ...pt(x, ROOF_H, ROOF_Y, -2) });
      const LINKS = [
        { a: atRoad(ST_X1), b: atRamp(ST_X2 + 40, 0.9), via: [pt(ST_X2, 0, 0, 2.3)] },
        { a: atRamp(END_X1, 0.6), b: atRoof(END_X2 + 30), via: [
          pt(END_X2, ROOF_H / 3, ROOF_Y / 3, 0.6), pt(END_X2, ROOF_H / 3, ROOF_Y / 3, -0.7),
          pt(END_X1, ROOF_H * 2 / 3, ROOF_Y * 2 / 3, -0.7), pt(END_X1, ROOF_H * 2 / 3, ROOF_Y * 2 / 3, 0.6),
          pt(END_X2, ROOF_H, ROOF_Y, 0.6)] },
        { a: atRoad(LAD_X), b: atRamp(LAD_X, 1), via: [pt(LAD_X, roadH(2.3), CZ_FLOOR, 2), pt(LAD_X, 0, 0, 2)] },
        { a: atRamp(LAD_X, 1), b: atRoof(LAD_X), via: [pt(LAD_X, 0, 0, 2), pt(LAD_X, ROOF_H, ROOF_Y, 2)] }
      ];
      const cokeLevel = () => coke.top ? 'roof' : coke.down ? 'road' : 'ramp';
      const cokeAbove = () => coke.top || (!!coke.climb && coke.climb.h2 > 0); // сюда ДСМ не достаёт

      // куда можно подняться или спуститься с того места, где стоит героиня
      function climbOptions() {
        const out = {};
        if (!coke || coke.dead || coke.drop || coke.fall || coke.climb || coke.jump >= 0) return out;
        const level = cokeLevel();
        LINKS.forEach(l => [[l.a, l.b, l.via, 'up'], [l.b, l.a, [...l.via].reverse(), 'down']].forEach(([from, to, via, dir]) => {
          if (from.level !== level || Math.abs(gameState.playerX - from.x) > 70) return;
          if (coke3On && level !== 'roof' && Math.abs(coke.side - from.side) > 2) return;
          out[dir] = { from, to, via };
        }));
        return out;
      }
      function climbStart(dir) {
        if (cokeBusy()) return;
        const o = climbOptions()[dir];
        if (!o) return;
        const level = cokeLevel(), side = coke.side;
        const h = level === 'road' ? roadH(side) : level === 'roof' ? ROOF_H : 0;
        const y = level === 'road' ? CZ_FLOOR : level === 'roof' ? ROOF_Y : 0;
        const end = o.to.level === 'road' ? { ...o.to, h: roadH(o.to.side) } : o.to;
        const from = { level, x: gameState.playerX };
        coke.climb = { pts: [pt(gameState.playerX, h, y, side), ...o.via, end], seg: 0, t: 0, h2: h, y3: y, from, to: end, dir, face: null, turn: 0 };
        coke.down = coke.top = false; coke.auto = false; coke.ladder = null;
        climbFace(coke.climb);
      }
      // в 3D камера доворачивается по ходу пролёта
      function climbFace(c) {
        const a = c.pts[c.seg], b = c.pts[c.seg + 1], along = (b.x - a.x) / 50, across = b.side - a.side;
        if (Math.abs(along) > 2) { c.face = Math.atan2(-across, along); c.turn = 0.6; }
      }
      const pad3 = () => Math.max(-1, Math.min(1, (keys3.has('KeyW') || keys3.has('ArrowUp') ? 1 : 0) - (keys3.has('KeyS') || keys3.has('ArrowDown') ? 1 : 0) - stick3.y));
      // 3D: заходим на лестницу, когда шагаем в её сторону (вниз — ещё и «смотрю вниз + вперёд»)
      function climbTry3(fwd, along, across) {
        if (coke.hold) { if (Math.abs(pad3()) > 0.2) return true; coke.hold = false; } // после схода на рампу отпусти W
        const moving = Math.hypot(along, across);
        if (moving < 0.3) return false;
        const o = climbOptions(), level = cokeLevel();
        // на рампе посреди вертикальной лестницы: следующее нажатие W ведёт дальше в ту же сторону
        if (coke.ladder && Math.abs(gameState.playerX - LAD_X) > 30) coke.ladder = null;
        if (coke.ladder && fwd > 0.5 && o[coke.ladder]) { climbStart(coke.ladder); return true; }
        const order = look3.pitch < -0.35 ? ['down', 'up'] : ['up', 'down'];
        for (const dir of order) {
          if (!o[dir]) continue;
          const w = o[dir].via[0], ladder = w.x === LAD_X;
          if (Math.abs(gameState.playerX - o[dir].from.x) > 45) continue;
          if (level === 'ramp' && !ladder && dir === 'down' && coke.side < 0.9) continue;
          if (level !== 'roof' && Math.abs(coke.side - o[dir].from.side) > (level === 'ramp' && !ladder ? 0.8 : 1.3)) continue;
          const dx = (w.x - gameState.playerX) / 50, ds = w.side - coke.side, d = Math.hypot(dx, ds) || 1;
          const toward = (along * dx + across * ds) / d / moving > (ladder ? 0.65 : 0.5);
          if (toward || (dir === 'down' && look3.pitch < -0.5 && fwd > 0.5)) { climbStart(dir); return true; }
        }
        return false;
      }
      function climbStep(dt) {
        const c = coke.climb, a = c.pts[c.seg], b = c.pts[c.seg + 1];
        const len = Math.max(30, Math.hypot(b.x - a.x, b.h - a.h), Math.abs(b.side - a.side) * 50);
        const v = coke3On ? pad3() : 1; // в 3D идёт только пока жмёшь, в 2D — сама
        c.t += CLIMB_SPEED * dt * v / len;
        const q = Math.max(0, Math.min(1, c.t)), mix = k => a[k] + (b[k] - a[k]) * q;
        gameState.playerX = coke.px = mix('x'); coke.side = mix('side'); c.h2 = mix('h'); c.y3 = mix('y');
        if (Math.abs(b.x - a.x) > 5) gameState.facing = b.x > a.x ? 1 : -1;
        coke.moved = Math.abs(v) > 0.1; if (coke.moved) coke.run += dt * 9;
        if (coke3On && c.turn > 0 && c.face !== null) {
          c.turn -= dt;
          look3.yaw += Math.atan2(Math.sin(c.face - look3.yaw), Math.cos(c.face - look3.yaw)) * Math.min(1, dt * 7);
        }
        if (c.t >= 1) {
          if (c.seg < c.pts.length - 2) { c.seg++; c.t = 0; climbFace(c); }
          else climbEnd(c.to, c.dir);
        } else if (c.t < 0) {
          if (c.seg > 0) { c.seg--; c.t = 1; }
          else climbEnd(c.from, null);
        }
      }
      function climbEnd(to, dir) {
        coke.climb = null; coke.down = to.level === 'road'; coke.top = to.level === 'roof';
        if (coke.down) { coke.downTime = 0; coke.wave = 2; }
        if (to.level === 'ramp') coke.spot = to.x;
        if (coke3On && to.level === 'ramp' && to.x === LAD_X) { coke.ladder = dir; coke.hold = true; }
      }

      // кнопки «Подняться / Спуститься» и клавиши ↑ ↓ — только в 2D (в 3D лезут шагом)
      const climbButtons = ['up', 'down'].map(dir => {
        const b = document.createElement('button');
        b.type = 'button';
        b.style.cssText = czButton.style.cssText;
        Object.assign(b.style, { left: 'auto', right: '18px', transform: 'none', bottom: dir === 'up' ? '150px' : '92px', display: 'none', touchAction: 'none' }); // справа, над кнопкой прыжка
        b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); climbStart(dir); });
        document.body.appendChild(b);
        return b;
      });
      function climbHide() { climbButtons.forEach(b => { b.style.display = 'none'; }); }
      function climbUi() {
        const o = gameState.scene === 'coke' && !coke3On && !mmOpen && !gameState.modalOpen && !activeDialogue ? climbOptions() : {};
        ['up', 'down'].forEach((dir, i) => {
          const b = climbButtons[i], key = touch3 ? '' : dir === 'up' ? '↑ · ' : '↓ · ';
          const label = key + (dir === 'up' ? '⬆ Подняться' : '⬇ Спуститься');
          if (b.textContent !== label) b.textContent = label;
          b.style.display = o[dir] ? 'block' : 'none';
        });
      }
      addEventListener('keydown', e => {
        if (e.repeat || coke3On || cokeBusy()) return;
        if (e.code === 'ArrowUp' || e.code === 'KeyW') climbStart('up');
        if (e.code === 'ArrowDown' || e.code === 'KeyS') climbStart('down');
      });

      // --- лестницы 2D: такие же пролёты, как на ДСМ ---
      function drawLadders2(g) {
        const floor = g + COKE_DROP, seen = (a, b) => b > cameraX - 100 && a < cameraX + innerWidth * 3;
        if (seen(ST_X1, ST_X2)) {
          cokeStairs(ST_X1, floor + 6, ST_X2, g);
          cokeBox(ST_X2 - 6, g, 76, 10, '#6c7075', '#a3a7ab', '#494c50', 20);
        }
        if (!seen(END_X1, LAD_X)) return;
        const y = k => g - ROOF_H * k / 3;
        [END_X1 - 30, END_X2 + 40].forEach(x => cokeBox(x, y(3), 14, ROOF_H, '#73777b', '#999da1', '#4c4f53', 12)); // стойки
        cokeStairs(END_X1, y(0), END_X2, y(1));
        cokeStairs(END_X2, y(1), END_X1, y(2));
        cokeStairs(END_X1, y(2), END_X2, y(3));
        [[END_X2 - 30, 1], [END_X1 - 40, 2], [END_X2 - 30, 3]].forEach(([x, k]) => {
          cokeBox(x, y(k), 90, 12, '#6c7075', '#a3a7ab', '#494c50', 24);
        });
        // вертикальная: с дороги на рампу и крышу
        [-18, 14].forEach(dx => cokeRect(LAD_X + dx, g - ROOF_H - 40, 5, floor - g + ROOF_H + 46, '#facc15'));
        for (let ly = floor - 6; ly > g - ROOF_H - 30; ly -= 22) cokeRect(LAD_X - 18, ly, 36, 4, '#a8adb2');
      }
      function cokeFrontRail(g, from, to) { // ограждение края рампы с проходами к лестницам
        const gaps = [[ST_X2 - 40, ST_X2 + 70], [LAD_X - 34, LAD_X + 34]];
        for (let x = from; x < to; x += 60) if (!gaps.some(([a, b]) => x > a && x < b)) cokeRect(x, g - 26, 4, 32, '#eab308');
        let x = from;
        gaps.forEach(([a, b]) => { if (a > x && a < to) cokeRect(x, g - 28, a - x, 4, '#facc15'); x = Math.max(x, b); });
        if (to > x) cokeRect(x, g - 28, to - x, 4, '#facc15');
      }
      function cokeEndWall(g) { // торец печи в самом начале
        const x = COKE_FIRST - 65;
        if (cameraX - 20 > x) return;
        cokeBox(x - 400, g - 440, 400, 440, '#7a4a35', '#8f5a42', '#4f2f22', 20);
        for (let y = g - 420; y < g; y += 26) cokeRect(x - 400, y, 400, 3, '#5a3526');
      }

      // --- лестницы 3D ---
      function cokeRail3(box, end) {
        const gaps = [[ST_X2 - 40, ST_X2 + 70], [LAD_X - 40, LAD_X + 40]];
        let from = -300;
        [...gaps, [end * 50 + 300, 0]].forEach(([a, b]) => {
          const z = -(from + a) / 100, len = (a - from) / 50;
          box('#facc15', 1.65, 1, z, 0.07, 0.07, len); box('#ca8a04', 1.65, 0.55, z, 0.05, 0.05, len);
          from = b;
        });
        for (let z = 0; z > -end; z -= 1.5) if (!gaps.some(([a, b]) => -z * 50 > a && -z * 50 < b)) box('#eab308', 1.65, 0.5, z, 0.07, 1, 0.07);
      }
      function buildLadders3(box) {
        const flight = (x1, y1, x2, y2, side) => { // пролёт: ступени, косоуры, жёлтые перила
          const n = Math.round(Math.abs(y2 - y1) / 0.24), z1 = -x1 / 50, z2 = -x2 / 50;
          for (let k = 1; k <= n; k++) box('#a8adb2', side, y1 + (y2 - y1) * k / n - 0.05, z1 + (z2 - z1) * (k - 0.5) / n, 1.1, 0.08, Math.abs(z2 - z1) / n + 0.04);
          const len = Math.hypot(y2 - y1, z2 - z1), tilt = Math.atan2(y2 - y1, Math.abs(z2 - z1)) * (z2 < z1 ? 1 : -1);
          [-0.58, 0.58].forEach(o => {
            [['#565b60', -0.18, 0.18], ['#facc15', 1, 0.07]].forEach(([c, up, t]) => {
              box(c, side + o, (y1 + y2) / 2 + up, (z1 + z2) / 2, 0.07, t, len).rotation.x = tilt;
            });
            for (let k = 0; k <= 4; k++) box('#eab308', side + o, y1 + (y2 - y1) * k / 4 + 0.5, z1 + (z2 - z1) * k / 4, 0.06, 1, 0.06);
          });
        };
        const deck = (x, y, s1, s2, w = 1.4) => box('#8d9094', (s1 + s2) / 2, y - 0.09, -x / 50, Math.abs(s2 - s1) + 1.2, 0.16, w);
        flight(ST_X1, CZ_FLOOR, ST_X2, 0, 2.3);
        deck(ST_X2 + 25, 0, 1.9, 2.3);
        const h = ROOF_Y / 3;
        flight(END_X1, 0, END_X2, h, 0.6); flight(END_X2, h, END_X1, h * 2, -0.7); flight(END_X1, h * 2, END_X2, ROOF_Y, 0.6);
        deck(END_X2 + 30, h, -0.7, 0.6); deck(END_X1 - 30, h * 2, -0.7, 0.6); deck(END_X2 + 30, ROOF_Y, -2, 0.6);
        [1.75, 2.25].forEach(s => box('#facc15', s, (CZ_FLOOR + ROOF_Y + 1) / 2, -LAD_X / 50, 0.09, ROOF_Y + 1 - CZ_FLOOR, 0.09));
        for (let y = CZ_FLOOR + 0.3; y < ROOF_Y + 0.6; y += 0.4) box('#a8adb2', 2, y, -LAD_X / 50, 0.5, 0.06, 0.07);
        deck(LAD_X, ROOF_Y, -2, 1.2);
      }

      // --- ЗАВАЛ НА ДОРОГЕ сразу за стартовой лестницей: понизу не пройти, только по рампе ---
      const DEBRIS_A = 1130, DEBRIS_B = 1430; // края завала
      let debrisToast = 0;
      function cokeDebrisStop() {
        if (!coke.down) return;
        const before = coke.px < (DEBRIS_A + DEBRIS_B) / 2;
        const pad = coke3On ? 80 : 0; // в 3D останавливаем чуть раньше, чтобы куча не лезла в камеру
        const x = before ? Math.min(gameState.playerX, DEBRIS_A - pad) : Math.max(gameState.playerX, DEBRIS_B + pad);
        if (x !== gameState.playerX) {
          gameState.playerX = x; coke.auto = false;
          if (coke.time > debrisToast || coke.time < debrisToast - 5) { debrisToast = coke.time + 4; showToast('Завал! Понизу не пройти — лезь на рампу'); }
        }
      }
      function drawDebris2(g) {
        if (DEBRIS_B < cameraX - 100 || DEBRIS_A > cameraX + innerWidth * 3) return;
        const f = g + COKE_DROP + 34, x = DEBRIS_A;
        cokePoly('#3d3630', x, f, x + 35, f - 120, x + 100, f - 205, x + 170, f - 235, x + 235, f - 180, x + 300, f);
        // обломки: сдвиг, высота центра, ширина, высота, цвет
        [[0, 24, 80, 48, '#8d877e'], [72, 20, 90, 40, '#6f685f'], [160, 28, 84, 56, '#9a9086'], [228, 20, 70, 40, '#7a3f2a'],
          [18, 70, 72, 46, '#7a3f2a'], [96, 66, 76, 52, '#9a9086'], [180, 74, 86, 40, '#59514a'], [40, 116, 84, 40, '#59514a'],
          [128, 112, 70, 48, '#8d877e'], [200, 118, 52, 36, '#a4522f'], [76, 158, 60, 44, '#8d877e'], [146, 160, 80, 38, '#6f685f'],
          [110, 200, 54, 36, '#7a3f2a'], [168, 198, 40, 30, '#a4522f']].forEach(([dx, h0, w, h, c]) => cokeBox(x + dx, f - h0 - h / 2, w, h, c, '#b0a89c', '#3a342f', 14));
        cokeLine('#b9932a', 16, x + 4, f - 160, x + 280, f - 60); cokeLine('#4b4f54', 18, x + 30, f - 10, x + 190, f - 262);
        cokeLine('#8b9095', 8, x + 120, f - 200, x + 292, f - 214); cokeLine('#2b1a12', 6, x + 60, f - 60, x + 4, f - 140);
        for (let k = 0; k < 6; k++) { // дым
          const q = (Date.now() / 2600 + k / 6) % 1;
          ctx.fillStyle = 'rgba(70,66,62,' + 0.45 * (1 - q) + ')'; ctx.beginPath(); ctx.arc(x + 150 + Math.sin(k * 2.7) * 70 + q * 30, f - 220 - q * 170, 12 + q * 32, 0, Math.PI * 2); ctx.fill();
        }
      }
      function buildDebris3(box) {
        const z = -(DEBRIS_A + DEBRIS_B) / 100, colors = ['#8d877e', '#6f685f', '#7a3f2a', '#9a9086', '#59514a', '#a4522f'];
        const rnd = i => (Math.sin(i * 127.1) * 43758.5453) % 1;
        for (let i = 0; i < 136; i++) { // куча поперёк всей дороги, ниже уровня рампы
          const x = -1.7 + (i % 17) * 0.9 + rnd(i) * 0.5, level = Math.floor(i / 17), y = CZ_FLOOR + 0.35 + level * 0.37 + rnd(i + 3) * 0.2;
          const m = box(colors[i % 6], x, y, z + rnd(i + 7) * (1.4 - level * 0.11), 0.7 + Math.abs(rnd(i + 1)), 0.45 + Math.abs(rnd(i + 2)) * 0.5, 0.5 + Math.abs(rnd(i + 4)) * 0.5);
          m.rotation.set(rnd(i + 5) * 0.6, rnd(i + 6), rnd(i + 8) * 0.6);
        }
        [[2, -2, 0.5, '#b9932a'], [6, -2.6, -0.4, '#4b4f54'], [10, -2.2, 0.7, '#4b4f54']].forEach(([x, y, tilt, c]) => { box(c, x, y, z, 0.25, 4.6, 0.25).rotation.z = tilt; });
      }
