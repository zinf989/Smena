      // --- КОКСОВЫЙ ЦЕХ: зомби на нижней дороге, прыжок через перила, смерть героини ---
      const CZ_START_X = 660, CZ_START_SIDE = 2.3; // старт героини: внизу, у лестницы в начале печи
      const CZ_FIRST_DOOR = 8;                 // двери у стартовой лестницы (№77–70) не загораются
      const CZ_ZOMBIE_X = cokeDoorX(50);       // зомби на дороге только начиная с двери №50
      const CZ_FLOOR = -4.7;                   // высота дороги в 3D, метры
      const CZ_SIDE_MIN = -1.2, CZ_SIDE_MAX = 12; // ширина дороги (вбок), метры
      const CZ_DSM_SIDE = 5.2;                 // правый край ДСМ: правее неё не давит
      const CZ_DROP_TIME = 1.7;            // прыжок через перила — короткая катсцена
      const CZ_ROOF_X = cokeDoorX(60);         // Максим Громов на крыше у двери №60
      const VIKTOR_NAME = 'Максим Громов', VIKTOR_HP = 2; // выстрелов на одного зомби крыши
      const CZ_MAX_DRAWN = 30;                 // сколько зомби максимум рисуется в 3D (для телефона)

      // оружие в коксовом цеху внизу: кого достаём
      function cokeAhead() {
        if (!coke || coke.dead || !weapon) return [];
        const w = WEAPONS[weapon], range = Math.max(w.range, 90) / 50;
        if (!coke.down) { // на рампе бить можно только машиниста
          const b = coke.boss, d = (b.x - gameState.playerX) * gameState.facing;
          return cokeOnRamp() && b.out >= BOSS_EXIT && b.hp > 0 && d > -15 && d <= range * 50 ? [b] : [];
        }
        const c = 1, n = 0;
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
        if (cokeBusy() || coke.dead || coke.drop || cokeBreathing()) return;
        if (coke.down) { if (!weapon) czArm(); if (weapon) attack(); else showToast('Возьмите оружие'); return; }
        const f = coke.fall;
        if (coke.climb) return;
        if (f) { if (coke3On && f.hop < 0 && f.t > FALL_DOWN + FALL_LIE3 + 0.3) f.hop = 0; return; }
        if (coke.ended) { if (weapon) attack(); else showToast('Нет оружия'); return; } // ДСМ встала: прыжка больше нет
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
        coke.boss = Object.assign(czZombie(0, 0, true), { out: -1, waitX: 0 }); // машинист ДСМ; out < 0 — сидит в кабине
      }

      function czDrop() {
        if (!coke || coke.down || coke.top || coke.climb || coke.drop || coke.dead || coke.fall || cokeBreathing()) return;
        let spot = gameState.playerX;
        coke.pits.forEach(h => { if (Math.abs(spot - h.x) < PIT_W / 2 + 15) spot = h.x - PIT_W / 2 - 20; });
        if (spot > DEBRIS_A - 20 && spot < DEBRIS_B + 20) spot = gameState.playerX = coke.px = DEBRIS_B + 25; // не в завал
        coke.jump = -1;
        coke.drop = { t: 0, from: coke.side, to: Math.max(2.8, coke.side) };
      }
      function czLand() {
        coke.drop = null; coke.down = true; coke.jumped = true; coke.downTime = 0; coke.wave = 2; coke.hit = 1;
        czArm();
      }
      function czArm() { // внизу в руки берётся своё оружие, если оно есть
        if (!weapon) weapon = hammerFrom !== null ? 'hammer' : [...owned][0] || null;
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
        const d = coke.dead, cx = d.x - gameState.facing * 45; // середина лежащего тела
        const near = (coke.down ? coke.zs : [coke.boss]).filter(z => z.hp > 0).sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx));
        const eaters = near.slice(0, 3).sort((a, b) => a.x - b.x);
        // слева, позади, справа
        const places = eaters.length > 2 ? [[-74, 0], [8, -1.2], [74, 0]] : eaters.length > 1 ? [[-74, 0], [74, 0]] : [[eaters[0] && eaters[0].x < cx ? -74 : 74, 0]];
        eaters.forEach((z, i) => {
          const [dx, ds] = places[i];
          z.spot = { x: cx + dx, s: coke.side + ds, cx: ds ? cx - 30 : cx, eat: true, back: !!ds, wait: 0.2 + i * 0.18, v: Math.max(160, Math.abs(cx + dx - z.x) / 1.2) };
        });
        const count = [0, 0];
        near.slice(3, 17).forEach((z, i) => {
          const side = z.x < cx ? 0 : 1, k = count[side]++;
          z.spot = { x: cx + (side ? 1 : -1) * (156 + k * 40), s: coke.side - 1.5 - (i % 3) * 0.6, cx, eat: false, wait: 0.6 + i * 0.08, v: 90 };
        });
        near.forEach(z => { z.chase = true; z.wind = 0; z.cd = 0; z.atkType = undefined; });
      }

      function czUpdateZombies(dt) {
        const px = gameState.playerX, down = coke.down && !coke.dead;
        if (down && !weapon) czArm();
        if (down && px > CZ_ZOMBIE_X - 200) { // волны только в зоне зомби, погоня — по всей дороге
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
          if (z.burn > 0) burnZombie(z, dt);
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
            const ex = t.x - z.x, es = t.s - z.s, e = Math.hypot(ex, es * 50);
            if (e > 4) {
              const k = Math.min(1, t.v * dt / e);
              z.x += ex * k; z.s += es * k; z.hx = Math.sign(ex) || z.hx; z.phase += dt * 11; z.eat = false;
            } else { z.hx = t.cx < z.x ? -1 : 1; z.eat = t.eat; t.done = true; z.phase += dt * 2; }
            return;
          }
          if (z.chase && down) {
            z.hx = dx / dist; z.hs = ds / dist;
            z.cd = Math.max(0, z.cd - dt);
            if (z.wind > 0) {
              z.wind -= dt;
              if (z.wind <= 0) {
                z.cd = 1.2;
                if (dist < 1.3 && coke.hit <= 0 && !cheats.god) { coke.hit = 1.3; hurtPlayer(); if (--coke.lives <= 0) czDie('zombie'); }
              }
              return;
            }
            if (dist < 1.05 && !z.cd && !z.hit) { z.wind = 0.45; sfxZombieAttack(z.x); return; }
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
        czUpdateBoss(dt);
        if (!coke.dead) czSeparate();
        coke.zs = coke.zs.filter(z => !z.gone && z.dead < zombieGone(z));
        coke.bits = coke.bits.filter(b => {
          b.t += dt; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
          if (b.y < b.floor + b.size / 2) { b.y = b.floor + b.size / 2; b.vx *= 0.8; b.vz *= 0.8; b.vy = 0; }
          return b.t < 6;
        });
      }

      // --- ОТДЫШКА после погони: ДСМ встала в конце батареи ---
      const BREATH_TIME = 5, BREATH_CYCLE = 0.9;
      function cokeBreathing() { return gameState.scene === 'coke' && !!coke && !coke.dead && coke.breath >= 0 && !coke.rested; }
      function czUpdateRest(dt) {
        if (coke.rested) return;
        if (coke.triggered && coke.dsm >= COKE_END) coke.ended = true;
        if (!coke.ended) return;
        if (coke.breath < 0) { // сначала долезть или приземлиться
          if (coke.climb || coke.fall || coke.drop || coke.jump >= 0) return;
          coke.breath = 0; sprayHeldDown = false; firing = 0; swing = null; reload = null; sawSound(false);
        }
        if (coke.breath >= coke.puffs * BREATH_CYCLE) { coke.puffs++; czBreathSound(); }
        coke.breath += dt;
        if (coke.breath >= BREATH_TIME) coke.rested = true;
      }
      function czBreathSound() { // вдох и выдох из шума
        ensureAudio(); if (!audioCtx) return;
        [[0, 0.32, 1500, 0.16], [0.42, 0.42, 750, 0.3]].forEach(([at, dur, freq, vol]) => {
          const t = audioCtx.currentTime + at, src = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
          src.buffer = noiseBuffer(dur); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
          g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
          src.connect(f); f.connect(g); g.connect(audioCtx.destination); src.start(t);
        });
      }

      // --- СЕРДЕЧКО в пузыре у последней лестницы: +1 жизнь ---
      const HEART_X = cokeDoorX(5) + 405;
      function czUpdateHeart() {
        if (!coke.heart || coke.lives >= 3 || !cokeOnRamp() || Math.abs(gameState.playerX - HEART_X) > 30) return;
        coke.heart = false; coke.lives++; showToast('+1 ❤️');
      }
      function czDrawHeart(g) {
        if (!coke || !coke.heart) return;
        const t = coke.time, y = g - 65 + Math.sin(t * 2.2) * 6, r = 22 + Math.sin(t * 4.4);
        ctx.save(); ctx.translate(HEART_X, y);
        ctx.fillStyle = 'rgba(186,230,253,.25)'; ctx.strokeStyle = 'rgba(224,242,254,.9)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(0, 12);
        ctx.bezierCurveTo(-20, -2, -12, -18, 0, -6); ctx.bezierCurveTo(12, -18, 20, -2, 0, 12); ctx.fill();
        zaDot('rgba(255,255,255,.85)', -r * 0.45, -r * 0.5, 5, 3, -0.7);
        ctx.restore();
      }

      // --- МАШИНИСТ ДСМ: сидит в кабине, после отдышки героини выходит на рампу ---
      const BOSS_EXIT = 0.8, BOSS_SPEED = 135;
      const cokeOnRamp = () => !coke.down && !coke.top && !coke.climb && !coke.drop && !coke.fall;
      function czUpdateBoss(dt) {
        const z = coke.boss, px = gameState.playerX;
        if (z.out < 0) {
          if (!coke.dead && coke.rested) { z.out = 0; z.x = z.waitX = COKE_END - 140; }
          return;
        }
        if (z.hp <= 0) { z.dead += dt; return; }
        z.hit = Math.max(0, z.hit - dt);
        if (z.burn > 0) burnZombie(z, dt);
        z.x += z.vx * dt; z.vx *= Math.exp(-7 * dt);
        z.air = Math.max(0, z.air + z.vz * dt);
        z.vz = z.air > 0 ? z.vz - 900 * dt : Math.max(0, z.vz);
        z.moving = false;
        if (z.out < BOSS_EXIT) { z.out += dt; z.hx = px < z.x ? -1 : 1; return; }
        if (z.air > 0 || Math.abs(z.vx) > 40) return;
        if (z.stun > 0) { z.stun -= dt; return; }
        if (coke.dead) { // добивает на рампе
          const t = z.spot;
          if (!t || coke.dead.t < t.wait) return;
          const ex = t.x - z.x;
          if (Math.abs(ex) > 4) { z.x += ex * Math.min(1, t.v * dt / Math.abs(ex)); z.hx = Math.sign(ex); z.phase += dt * 11; z.moving = true; z.eat = false; }
          else { z.hx = t.cx < z.x ? -1 : 1; z.eat = t.eat; t.done = true; z.phase += dt * 2; }
          return;
        }
        const ramp = cokeOnRamp();
        if (ramp) z.waitX = px; // с рампы не сходит: ждёт там, где героиня её покинула
        const dx = Math.max(COKE_END - 140, Math.min(COKE_WIDTH - 50, z.waitX)) - z.x, dist = Math.abs(px - z.x) / 50;
        z.hx = px < z.x ? -1 : 1;
        z.cd = Math.max(0, z.cd - dt);
        if (!ramp) { z.wind = 0; z.cd = Math.max(z.cd, 0.4); }
        if (z.wind > 0) {
          z.wind -= dt;
          if (z.wind <= 0) {
            z.cd = 1.2;
            if (dist < 1.3 && coke.hit <= 0 && !cheats.god) { coke.hit = 1.3; coke.bitten = true; hurtPlayer(); if (--coke.lives <= 0) czDie('zombie'); }
          }
          return;
        }
        if (ramp && dist < 1.05) { if (!z.cd && !z.hit) { z.wind = 0.45; sfxZombieAttack(z.x); } return; }
        if (Math.abs(dx) > 4) {
          z.phase += dt * 8; z.moving = true;
          z.x += Math.sign(dx) * Math.min(Math.abs(dx), BOSS_SPEED * (0.5 + 0.5 * Math.abs(Math.sin(z.phase))) * dt);
          if (!ramp) z.hx = Math.sign(dx);
        } else z.phase += dt * 1.5;
      }
      function czDrawBoss(g) {
        const z = coke.boss, d = coke.dead;
        if (z.out < 0 || z.dead >= zombieGone(z) || czEater(z)) return;
        zaDraw(z, z.x, g, { dir: z.hx < 0 ? -1 : 1, phase: z.phase, moving: z.moving, chase: z.moving || z.wind > 0,
          hit: z.hit > 0, air: z.air, dead: z.hp > 0 ? 0 : z.dead,
          alpha: Math.max(0, Math.min(1, z.out * 2.5, (zombieGone(z) - z.dead) * 2)), atk: d ? undefined : zaAttack(z, z.wind, 0.45, z.cd, 1.2) });
        if (z.x > coke.dsm) cokeFrontRail(g, Math.floor((z.x - 40) / 60) * 60, z.x + 40); // перила перед ним
      }
      // в кабине: px — передний край ДСМ, f — рельс (рисуется в том же масштабе, что и ДСМ)
      function czDrawDriver(px, f) {
        const z = coke.boss;
        if (!coke.triggered || z.out >= 0) return;
        const L = zaLook(z), t = coke.time, q = t % 3.2, press = q < 0.9, pull = q > 1.8 && q < 2.4 ? Math.sin((q - 1.8) / 0.6 * Math.PI) : 0;
        const x = px - 152, y = f - 240; // середина туловища и низ окна
        ctx.save(); ctx.beginPath(); ctx.rect(px - 176, f - 288, 102, 48); ctx.clip();
        cokePoly(L.jacket, x - 13, y, x - 10, y - 20, x - 2, y - 24, x + 9, y - 22, x + 13, y);
        zaBox('rgba(208,214,160,.8)', x - 10, y - 9, 20, 2.5);
        const lx = x + 27 - pull * 8, ly = y - 24 + pull * 4; // рукоятка рычага
        zaArm(L, L.jacket, x - 4, y - 18, lx, ly, 0, true);
        ctx.save(); ctx.translate(x + 2, y - 29 + (press ? 1 : 0)); ctx.rotate(press ? 0.2 : Math.sin(t * 1.3) * 0.07);
        ctx.scale(0.9, 0.9); zaHead(L, false, 0.25);
        ctx.restore();
        zaBox('#2b2f33', px - 134, y - 9, 60, 9); zaBox('#5b6268', px - 134, y - 10, 60, 2); // пульт
        const tap = press ? Math.floor(q / 0.3) : -1; // три нажатия подряд
        [0, 1, 2].forEach(k => zaDot(tap === k ? ['#f87171', '#4ade80', '#fde047'][k] : '#4b5563', px - 110 + k * 11, y - 5, 2.6));
        zaLine('#9ca3af', 3, [x + 34, y - 7, lx, ly]); zaDot('#dc2626', lx, ly - 1, 3.5);
        const hx = press ? px - 110 + tap * 11 : x + 16, hy = press ? y - 9 - Math.abs(Math.sin(q / 0.3 * Math.PI)) * 7 : y - 9;
        zaArm(L, L.jacket, x + 6, y - 19, hx, hy, 0, false);
        cokePoly('rgba(160,210,230,.12)', px - 176, f - 288, px - 74, f - 288, px - 74, f - 240, px - 176, f - 240); // стекло
        cokePoly('rgba(255,255,255,.2)', px - 166, f - 288, px - 154, f - 288, px - 176, f - 256, px - 176, f - 272);
        zaBox('#1b1d20', px - 126, f - 292, 4, 33); // стойка окна
        ctx.restore();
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
        const fx = 0, fz = -gameState.facing;
        const p = CZ_POSE.map(([r, y, f]) => {
          const x = coke.side - fz * r + fx * f, z = -gameState.playerX / 50 + fx * r + fz * f, py = gy + y;
          return { x, y: py, z, ox: x, oy: py, oz: z };
        });
        const sticks = CZ_BONES.concat([[0, 2], [3, 5], [7, 9]]).map(([a, b]) => [a, b, Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y, p[a].z - p[b].z)]);
        // толчок: грудь назад, колени вперёд — тело складывается и падает
        [0, 1].forEach(i => { p[i].ox += fx * 0.035; p[i].oz += fz * 0.035; });
        [7, 9].forEach(i => { p[i].ox -= fx * 0.03 + 0.008; p[i].oz -= fz * 0.03; });
        coke.dead = { kind, t: 0, p, sticks, gy, fx, fz, x: gameState.playerX };
        if (kind === 'zombie') { czSpots(); sfxPlayerDeath(); }
        coke.moving = false; // ДСМ останавливается, сцену ничто не прерывает
        coke.lives = 0; coke.jump = -1; coke.drop = null; coke.fall = null;
        coke.fire.clear(); sprayHeldDown = false; firing = 0; swing = null; sawSound(false);
        if (kind === 'crush') { // тело расплющено, кровь; ДСМ встала в паре метров
          p.forEach(q => { q.y = gy + 0.12 + (q.y - gy) * 0.12; q.oy = q.y; q.x += (Math.random() - 0.5) * 0.5; q.ox = q.x; q.z += (Math.random() - 0.5) * 0.7; q.oz = q.z; });
          czSplat({ x: gameState.playerX, s: coke.side }, gy);
          coke.dsm = gameState.playerX - 110;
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
      // весь «особый» ход: прыжок вниз, зомби, смерть. true — обычное обновление не нужно
      function czUpdate(dt) {
        gameState.depth = 0;
        czUpdateRoof(dt);
        czUi();
        if (coke.dead) {
          gameState.playerX = coke.px = coke.dead.x;
          czDeathStep(dt); czUpdateZombies(dt);
          if (coke.dead.kind === 'zombie' && coke.dead.t > 6.5) cokeReset();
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
        cokeReset();
      });
      function czUi() {
        const d = coke && gameState.scene === 'coke' && !mmOpen ? coke.dead : null;
        const show = !!d && (d.kind === 'zombie' || d.t > (d.kind === 'fire' ? 2.8 : 1.5));
        const label = '↩ В начало уровня';
        if (czButton.textContent !== label) czButton.textContent = label;
        if (show && czButton.style.display === 'none' && document.pointerLockElement) document.exitPointerLock();
        czButton.style.display = show ? 'block' : 'none';
        czShade.style.display = d && d.kind === 'zombie' ? 'block' : 'none';
        if (d && d.kind === 'zombie') {
          const k = Math.min(1, d.t / 0.3), end = Math.max(0, Math.min(1, (d.t - 5.7) / 0.8)) * 0.92;
          czShade.style.background = 'linear-gradient(rgba(10,0,0,' + end + '), rgba(10,0,0,' + end + ')), ' +
            'radial-gradient(ellipse at center, rgba(90,0,0,0) 45%, rgba(75,0,0,' + (0.45 * k) + ') 72%, rgba(20,0,0,' + (0.85 * k) + ') 100%)';
        }
        climbUi();
        czCross.style.display = coke && coke.down && !coke.dead && coke3On && gameState.scene === 'coke' && !mmOpen ? 'block' : 'none';
      }
      function czHide() { czButton.style.display = czShade.style.display = czCross.style.display = 'none'; }

      // --- 2D ---
      let czViewNow = 0.67; // где на экране линия рампы: ниже неё — дорога и ямы, поэтому кадр плавно поднимается
      let czNear = 1; // приближение к нижней дороге после прыжка с рампы (только низкий сенсорный экран)
      function czView() {
        const close = touch3 && innerHeight <= 540 && coke && !coke.top && !coke.climb && (coke.drop || (coke.down && coke.jumped));
        czNear += ((close ? 1.6 : 1) - czNear) * 0.08;
        const want = !coke ? 0.67 : !coke.dead && (coke.climb || coke.top) ? 0.67 + 0.37 * Math.max(-0.45, Math.min(1, (coke.climb ? coke.climb.h2 : ROOF_H) / ROOF_H)) :
          coke.dead && coke.dead.kind === 'zombie' && coke.down ? 0.68 - (COKE_DROP + coke.side * 3) * sceneZoom('coke', innerWidth, innerHeight) * czZoom() / innerHeight :
          coke.dead && coke.down ? 0.44 : (coke.down && coke.jumped) || coke.drop ? 0.5 + (0.77 - COKE_DROP * czNear / 820 - 0.5) * Math.min(1, (czNear - 1) / 0.6) * (coke.drop ? czLevel() : 1) : coke.down ? 0.5 : coke.fall ? 0.52 : 0.67;
        czViewNow += (want - czViewNow) * 0.12;
        return czViewNow;
      }
      const czEater = z => !!(coke.dead && coke.dead.kind === 'zombie' && z.spot && z.spot.eat && z.hp > 0);
      function czZombie2(z, y) {
        const d = coke.dead, arrived = d && z.spot && z.spot.done;
        const dir = (z.hx || (z.look && gameState.playerX < z.x ? -1 : z.way)) < 0 ? -1 : 1;
        zaDraw(z, z.x, y, { dir, phase: z.phase, moving: d ? !!z.spot && !arrived && d.t >= z.spot.wait : z.walk || z.chase,
          chase: z.chase, hit: z.hit > 0, air: z.air, dead: z.hp > 0 ? 0 : z.dead, alpha: Math.max(0, Math.min(1, (zombieGone(z) - z.dead) * 2)),
          atk: d ? undefined : zaAttack(z, z.wind, 0.45, z.cd, 1.2), eat: z.eat && arrived ? d.t : undefined });
      }

      // добивание: дальний зомби → тело → ближние зомби → брызги
      function czFinisher2(groundY) {
        const d = coke.dead, t = d.t, f = gameState.facing, level = groundY + (coke.down ? COKE_DROP + coke.side * 3 : 0);
        const cx = d.x - f * 45, eaters = [...coke.zs, coke.boss].filter(czEater);
        const k = Math.min(1, t / 0.55), fall = k * k;
        const pool = Math.max(0, Math.min(1, (t - 1.2) / 4));
        if (pool) { zaDot('rgba(90,8,8,.75)', cx - f * 12, level + 1, 18 + pool * 38, 3 + pool * 5); zaDot('rgba(120,12,12,.6)', cx + f * 14, level + 3, 8 + pool * 20, 2 + pool * 3); }
        eaters.filter(z => z.spot.back).forEach(z => czZombie2(z, level - 13));
        zaDot('rgba(0,0,0,.35)', d.x - f * 45 * fall, level, 14 + 36 * fall, 5);
        ctx.save(); ctx.translate(d.x, level - 12 * fall - Math.max(0, Math.sin((t - 0.55) * 18)) * 4 * Math.max(0, 1 - (t - 0.55) * 4) * (t > 0.55));
        const jolt = eaters.some(z => z.spot.done) ? Math.sin(t * 31) * Math.sin(t * 7) * 0.035 : 0;
        ctx.rotate(-f * (Math.PI / 2 * fall + jolt));
        drawCharacter(0, 0, { facing: f, isPlayer: true, walkPhase: 0, playerOutfit: gameState.playerOutfit, helmetColor: '' });
        ctx.restore();
        // каска и инструмент отлетают
        const flyT = Math.min(t, 0.9), hop = q => q < 0.6 ? Math.sin(q / 0.6 * Math.PI) : q < 0.9 ? Math.sin((q - 0.6) / 0.3 * Math.PI) * 0.25 : 0;
        if (gameState.playerOutfit !== 'towel' && gameState.playerOutfit !== 'civilian') {
          ctx.save(); ctx.translate(d.x - f * (70 + flyT * 75), level - 8 - (1 - Math.min(1, flyT / 0.6)) * 70 - hop(flyT) * 30);
          ctx.rotate(-f * (flyT * 9 + 0.3));
          ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(0, 2, 12, Math.PI, 0); ctx.fill(); zaBox('#cbd5e1', -13, 1, 27, 3);
          ctx.restore();
        }
        if (weapon) {
          ctx.save(); ctx.translate(d.x + f * (12 + flyT * 55), level - 4 - (1 - Math.min(1, flyT / 0.6)) * 45 - hop(flyT) * 40);
          ctx.rotate(f * (flyT < 0.9 ? flyT * 11 : 9.45));
          zaLine('#7c5a3a', 4, [-12, 0, 10, 0]); zaBox('#64748b', 8, -6, 7, 12);
          ctx.restore();
        }
        eaters.filter(z => !z.spot.back).sort((a, b) => a.s - b.s).forEach(z => czZombie2(z, level + 5));
        // брызги
        if (eaters.some(z => z.spot.done)) for (let i = 0; i < 34; i++) {
          const q = (t * (1.3 + (i % 5) * 0.17) + i * 0.618) % 1, side = i % 2 ? 1 : -1;
          const px = cx + ((i * 37) % 70 - 35) + side * q * (10 + (i * 13) % 34);
          const py = level - 16 - Math.sin(q * Math.PI * 0.85) * (16 + (i * 23) % 34) + q * q * 14;
          const s = i % 7 ? 3.5 : 5;
          zaBox(i % 3 ? 'rgba(127,10,10,.95)' : 'rgba(165,22,22,.9)', px, py, s, s);
        }
      }

      function czDraw2(g, front) {
        if (!coke) return;
        const floor = g + COKE_DROP, viewW = innerWidth * 820 / innerHeight / czZoom();
        const seen = x => x > cameraX - 80 && x < cameraX + viewW + 80; // рисуем только то, что в кадре
        if (!front) coke.stains.forEach(s => {
          if (!seen(s.x)) return;
          ctx.fillStyle = 'rgba(127,10,10,.8)'; ctx.beginPath(); ctx.ellipse(s.x, floor + s.s * 3, s.r * 45, s.r * 9, 0, 0, Math.PI * 2); ctx.fill();
        });
        coke.zs.filter(z => (z.s > CZ_DSM_SIDE) === front && seen(z.x) && !czEater(z)).sort((a, b) => a.s - b.s)
          .forEach(z => czZombie2(z, floor + z.s * 3 - (coke.dead && z.spot ? 14 * Math.min(1, coke.dead.t / 1.5) : 0)));
        if (front) czDrawBoss(g);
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
        if (coke.dead.kind === 'zombie') { czFinisher2(groundY); return; }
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
        if (coke && coke.dead && coke.dead.kind === 'zombie') return Math.max(czNear, 1 + 0.7 * Math.min(1, coke.dead.t / 0.9)); // наезд камеры на добивание
        if (!coke || coke.down || coke.top || coke.climb || coke.drop || coke.dead) return czNear;
        const near = Math.max(0, Math.min(1, (700 - Math.abs(gameState.playerX - CZ_ROOF_X)) / 300));
        return (1 - 0.18 * near) * czNear;
      }
      function czDrawRoof2(g) {
        const r = coke && coke.roof;
        if (!r) return;
        const y = g - 500, who = { helmetColor: '#f8fafc', jacketColor: '#4b5563', accentColor: '#dc2626', pantsColor: '#3f444c', mustache: false };
        r.zs.forEach(z => {
          const blink = !z.dead && z.hurt > 0 && Math.floor(z.hurt * 12) % 2 === 1;
          zaDraw(z, z.x, y, { dir: -1, phase: z.phase, moving: true, chase: true, dead: z.dead,
            alpha: blink ? 0.2 : Math.max(0, Math.min(1, (1.2 - z.dead) * 2)) });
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
        if (!coke || coke.dead || coke.drop || coke.fall || coke.climb || coke.jump >= 0 || cokeBreathing()) return out;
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
        coke.down = coke.top = false; coke.ladder = null;
      }
      function climbStep(dt) {
        const c = coke.climb, a = c.pts[c.seg], b = c.pts[c.seg + 1];
        const len = Math.max(30, Math.hypot(b.x - a.x, b.h - a.h), Math.abs(b.side - a.side) * 50);
        const v = 1;
        c.t += CLIMB_SPEED * dt * v / len;
        const q = Math.max(0, Math.min(1, c.t)), mix = k => a[k] + (b[k] - a[k]) * q;
        gameState.playerX = coke.px = mix('x'); coke.side = mix('side'); c.h2 = mix('h'); c.y3 = mix('y');
        if (Math.abs(b.x - a.x) > 5) gameState.facing = b.x > a.x ? 1 : -1;
        coke.moved = Math.abs(v) > 0.1; if (coke.moved) coke.run += dt * 9;
        if (c.t >= 1) {
          if (c.seg < c.pts.length - 2) { c.seg++; c.t = 0; }
          else climbEnd(c.to, c.dir);
        } else if (c.t < 0) {
          if (c.seg > 0) { c.seg--; c.t = 1; }
          else climbEnd(c.from, null);
        }
      }
      function climbEnd(to, dir) {
        coke.climb = null; coke.jumped = false; coke.down = to.level === 'road'; coke.top = to.level === 'roof';
        if (coke.down) { coke.downTime = 0; coke.wave = 2; }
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
      function cokeFrontRail(g, from, to) { // двойное ограждение края рампы с проходами к лестницам
        const gaps = [[ST_X2 - 40, ST_X2 + 70], [LAD_X - 34, LAD_X + 34]];
        const run = (a, b) => {
          cokeRect(a, g - 25, b - a, 3, 'rgba(0,0,0,.35)'); cokeRect(a, g - 28, b - a, 4, '#f2c218'); cokeRect(a, g - 28, b - a, 1, '#ffe98a');
          cokeRect(a, g - 13, b - a, 3, '#d9a514'); cokeRect(a, g + 3, b - a, 3, '#a97f10');
        };
        for (let x = from; x < to; x += 60) if (!gaps.some(([a, b]) => x > a && x < b)) {
          cokePoly('rgba(0,0,0,.25)', x, g + 6, x + 4, g + 6, x + 18, g + 1, x + 14, g + 1);
          cokeRect(x + 3, g - 24, 3, 30, 'rgba(0,0,0,.35)'); cokeRect(x, g - 26, 4, 32, '#e3ae15'); cokeRect(x, g - 26, 1, 32, '#ffe98a');
          cokeRect(x - 2, g + 4, 8, 3, '#3f3a33');
        }
        let x = from;
        gaps.forEach(([a, b]) => { if (a >= to) return; if (a > x) run(x, a); x = Math.max(x, b); });
        if (to > x) run(x, to);
      }
      function cokeEndWall(g) { // торец батареи в самом начале: открытый двор с эстакадами
        const x = COKE_FIRST - 65;
        if (cameraX - 20 > x) return;
        const art = cokeArt(), left = cameraX - 20;
        ctx.save(); ctx.beginPath(); ctx.rect(left, g - 900, x - left, 900); ctx.clip();
        cokeRect(left, g - 440, x - left, 440, '#aaa397');
        ctx.drawImage(art.sky.cv, left, g - 900, x - left, 900);
        cokePut(art.far, x - 400, g - 520);
        cokeRect(left, g - 40, x - left, 40, '#66615b');
        ctx.restore();
        cokePut(art.column, x - 20, g - 440); // торцевая колонна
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
          gameState.playerX = x;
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