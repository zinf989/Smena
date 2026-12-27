      // --- ОГНЕТУШИТЕЛИ ---
      const EXT_PLACES = [
        ['workshop', 52, 2375], ['office', 52, 2160], ['office_2f', 52, 2160],
        ['sbo_hall', 90, 1070], ['sbo_women', 50, 1478]
      ];
      let extinguishers, foamDrops, foamPuddles, foamOnNpc, ringFly;
      let heldExt = null, spraying = false, spraySound = null, sprayMin = 0;
      // отложенные замечания и охранник, идущий за огнетушителем
      const pendingWarn = new Set();
      let warnTimer = 2, guardTrip = null;
      const GUARD_HOME = { L: 580, R: 830 };
      const guardX = side => guardTrip && guardTrip.side === side ? guardTrip.x : GUARD_HOME[side];

      function resetExtinguishers() {
        extinguishers = [];
        EXT_PLACES.forEach(([scene, leftX, rightX]) => {
          [[leftX, 'ОВП-4', 6], [rightX, 'ОВП-8', 11]].forEach(([x, type, seconds]) => {
            extinguishers.push({ id: 'ext_' + extinguishers.length, scene, x, type, seconds, charge: 1, pin: true, onFloor: false, homeScene: scene, homeX: x });
          });
        });
        extinguishers.push({ id: 'ext_cp', scene: 'checkpoint', x: 231, type: 'ОВП-4', seconds: 6, charge: 1, pin: true, onFloor: false, homeScene: 'checkpoint', homeX: 231 });
        pendingWarn.clear(); guardTrip = null;
        foamDrops = []; foamPuddles = []; foamOnNpc = new Map(); ringFly = null;
        heldExt = null; stopSpray();
      }

      function extInteractables() {
        return extinguishers.filter(e => e !== heldExt && e.scene === gameState.scene).map(e => ({ id: e.id, x: e.x, range: 42 }));
      }

      function takeExtinguisher(id) {
                if (heldExt) { startDialogue([{ speaker: 'Иванна', text: 'У меня уже есть огнетушитель в руках.' }]); return; }
        if (mug.where === 'hand') { startDialogue([{ speaker: 'Иванна', text: 'Сначала поставлю кружку на стол.' }]); return; }
        if (gameState.heldDrinks.length) { startDialogue([{ speaker: 'Иванна', text: 'Сначала освободите руки!' }]); return; }
        heldExt = extinguishers.find(e => e.id === id);
        weapon = null;
        updateExtUI();
      }

      function dropExtinguisher() {
        if (!heldExt || isTransitioning) return;
        stopSpray();
        heldExt.scene = gameState.scene; heldExt.x = gameState.playerX + gameState.facing * 24; heldExt.onFloor = true;
        heldExt = null;
        updateExtUI();
      }

      function playRingSound() {
        ensureAudio();
        if (!audioCtx) return;
        [[2600, 0], [3400, 0.07], [2900, 0.16]].forEach(([freq, delay]) => {
          const osc = audioCtx.createOscillator(), gain = audioCtx.createGain(), at = audioCtx.currentTime + delay;
          osc.type = 'triangle'; osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.12, at); gain.gain.exponentialRampToValueAtTime(0.001, at + 0.14);
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.start(at); osc.stop(at + 0.15);
        });
      }

      function pullPin() {
        if (!heldExt || !heldExt.pin) return;
        heldExt.pin = false;
        playRingSound();
        ringFly = { t: 0 };
        updateExtUI();
      }

      function startSpray() {
        if (!heldExt || heldExt.pin || spraying || heldExt.charge <= 0) return;
        if (activeDialogue || gameState.modalOpen || isTransitioning || gameState.isPlayerShowering) return;
        spraying = true; sprayMin = 0.35; burstId++;
        gameState.isSitting = false;
        spraySound = loopSfx('spray', 0.9);
      }

      function stopSpray() {
        spraying = false;
        if (spraySound) { spraySound(); spraySound = null; }
      }

      let sprayHeldDown = false;
      function updateExtUI() {
        const box = document.getElementById('ext-panel');
        box.classList.toggle('hidden', !heldExt);
        if (!heldExt) return;
        document.getElementById('ext-name').textContent = 'Огнетушитель ' + heldExt.type;
        document.getElementById('ext-pin').style.display = heldExt.pin ? '' : 'none';
        const hint = document.getElementById('ext-hint');
        hint.style.display = heldExt.pin ? 'none' : '';
        hint.textContent = heldExt.charge > 0 ? 'Удерживайте «Поливать»' : 'Пустой';
        updateExtBar();
      }

      function updateExtBar() {
        if (!heldExt) return;
        const pct = Math.round(heldExt.charge * 100);
        document.getElementById('ext-fill').style.width = pct + '%';
        document.getElementById('ext-pct').textContent = 'Заряд: ' + pct + '%';
      }

      // Кого можно залить пеной в текущей локации: { key, x, a }
      const staticTargets = {};
      function fixedTarget(name, x) {
        staticTargets[name] = staticTargets[name] || { name };
        return { key: staticTargets[name], x, a: 1 };
      }
      function foamTargets() {
        const list = [];
        const add = (arr, alphaKey = 'alpha') => arr.forEach(n => list.push({ key: n, x: n.x, a: n[alphaKey] === undefined ? 1 : n[alphaKey] }));
        switch (gameState.scene) {
          case 'checkpoint_street': add(streetWorkers); break;
          case 'checkpoint': add(insideWorkers); list.push(fixedTarget('guardL', guardX('L')), fixedTarget('guardR', guardX('R'))); break;
          case 'yard': add(vendingQueue); add(leavingQueueNPCs); add(smokingAreaGroup); break;
          case 'office':
            add(officeNPCs1F);
            if (zhenyaHere && !tree.pinned) list.push(fixedTarget('zhenya', zhenyaX));
            break;
          case 'office_2f': add(officeNPCs2F); break;
          case 'workshop':
            if (workshopChat && !isZhdcInfected()) list.push({ key: workshopChat.w1, x: workshopChat.x1, a: workshopChat.leaveAlpha }, { key: workshopChat.w2, x: workshopChat.x2, a: workshopChat.leaveAlpha });
            break;
          case 'room_master': list.push(fixedTarget('master', 690)); break;
          case 'room_econ': list.push(fixedTarget('economist', 394), fixedTarget('storekeeper', 650)); break;
          case 'room_chief': list.push(fixedTarget('boss', tea.out ? -9999 : chief.x)); break;
          case 'sbo_men': add(sboMenNPCs.filter(n => n.room === 'locker')); break;
          case 'sbo_women': add(sboWomenNPCs.filter(n => n.room === 'locker')); break;
          case 'sbo_men_shower': add(sboMenNPCs.filter(n => n.room === 'shower')); break;
          case 'sbo_women_shower': add(sboWomenNPCs.filter(n => n.room === 'shower')); break;
        }
        zombies.forEach(z => { if (z.scene === gameState.scene && z.hp > 0) list.push({ key: z, x: z.x, a: 1 }); });
        return list;
      }

      const FOAM_SHOUTS = ['Эй! Ты что творишь?!', 'Я не горю!', 'Иванна, ну хватит!', 'Ой! Вся роба в пене!', 'Это же не игрушка!'];

      function updateExtinguishers(dt, groundY) {
        if (spraying) {
          sprayMin -= dt;
          const blocked = activeDialogue || gameState.modalOpen || isTransitioning || !heldExt;
          if (blocked || heldExt.charge <= 0 || (!sprayHeldDown && sprayMin <= 0)) stopSpray();
        }
        if (spraying) {
          heldExt.charge = Math.max(0, heldExt.charge - dt / heldExt.seconds);
          const dir = gameState.facing;
          for (let i = 0; i < 6; i++) {
            foamDrops.push({
              scene: gameState.scene, x: gameState.playerX + dir * 40, y: groundY - 46,
              vx: dir * (200 + Math.random() * 170), vy: -70 + Math.random() * 90, r: 3 + Math.random() * 4, life: 0.8
            });
          }
          foamTargets().forEach(t => {
            const old = foamOnNpc.get(t.key);
            const dist = (t.x + (old ? old.push : 0) - gameState.playerX) * dir;
            if (t.a < 0.2 || dist < 10 || dist > 200) return;
            // Женю струя берёт два раза за смену, начальника — один
            const hit = shiftFlags.hits[t.key.name];
            if (hit) {
              if (hit.burst !== burstId) { hit.burst = burstId; hit.n++; }
              if (hit.n > (t.key.name === 'zhenya' ? 2 : 1)) return;
            }
            let f = foamOnNpc.get(t.key);
            if (!f) {
              const special = t.key.name === 'boss' || t.key.name === 'guardL' || t.key.name === 'guardR';
              const kind = t.key.zombie ? 'shake' : special ? t.key.name.replace(/[LR]$/, '') : REACTIONS[Math.floor(Math.random() * REACTIONS.length)];
              f = { amount: 0, kind, age: 0, dir, step: 0, x: t.x, shout: t.key.zombie ? 'Ыыы…' : REACTION_SHOUTS[kind], shoutTime: 2.5, burst: 0, push: 0, vx: 0 };
              foamOnNpc.set(t.key, f);
            }
            if (f.burst !== burstId) { f.burst = burstId; f.vx += dir * 300; } // первый удар струи
            f.vx += dir * 900 * dt; // давление струи
            const name = t.key.name;
            if (gameState.scene === 'checkpoint' && !t.key.zombie) pendingWarn.add('guard');
            else if (name === 'boss' || name === 'zhenya') pendingWarn.add(name);
            f.x = t.x;
            f.amount = Math.min(1, f.amount + dt * 1.2);
            f.time = 12;
          });
          updateExtBar();
          if (heldExt && heldExt.charge <= 0) { stopSpray(); updateExtUI(); }
        }
        for (let i = foamDrops.length - 1; i >= 0; i--) {
          const d = foamDrops[i];
          d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 260 * dt; d.vx *= 1 - 1.4 * dt; d.r += 6 * dt; d.life -= dt;
          if (d.y >= groundY || d.life <= 0) {
            if (Math.random() < 0.3) foamPuddles.push({ scene: d.scene, x: d.x, r: d.r * 1.6, life: 12 });
            foamDrops.splice(i, 1);
          }
        }
        if (foamPuddles.length > 250) foamPuddles.splice(0, foamPuddles.length - 250);
        foamPuddles.forEach(p => { p.life -= dt; });
        foamPuddles = foamPuddles.filter(p => p.life > 0);
        foamOnNpc.forEach((f, key) => {
          f.time -= dt; f.shoutTime -= dt; f.age += dt; f.step -= dt;
          f.push = Math.max(-160, Math.min(160, f.push + f.vx * dt));
          f.push = Math.max(30 - f.x, Math.min(sceneWidth(gameState.scene) - 30 - f.x, f.push));
          f.vx *= Math.exp(-6 * dt);
          if (f.time < 10) f.push *= Math.exp(-1.5 * dt); // встают на своё место
          const moving = f.kind === 'run' && (f.age < 1.2 || (f.age > 3.2 && f.age < 5.2));
          if (moving && f.step <= 0) {
            f.step = 0.12;
            foamPuddles.push({ scene: gameState.scene, x: f.x + reactionPose(f).dx, r: 5, life: 8 });
          }
          if (f.kind === 'shake' && f.age < 1.8 && f.step <= 0) {
            f.step = 0.06;
            const side = Math.random() < 0.5 ? -1 : 1;
            foamDrops.push({ scene: gameState.scene, x: f.x, y: groundY - 30 - Math.random() * 50, vx: side * (60 + Math.random() * 90), vy: -60, r: 2, life: 0.5 });
            f.amount = Math.max(0.3, f.amount - 0.03);
          }
          if (f.time <= 0) foamOnNpc.delete(key);
        });
        if (ringFly) { ringFly.t += dt; if (ringFly.t > 0.8) ringFly = null; }
        updatePendingWarn(dt);
        updateGuardTrip(dt);
      }

      function drawExtinguisherBody(x, bottom, ext) {
        ctx.fillStyle = '#d61f26'; ctx.beginPath(); ctx.roundRect(x - 14, bottom - 50, 28, 50, [9, 9, 3, 3]); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(x - 10, bottom - 44, 4, 40);
        ctx.fillStyle = '#111827'; ctx.fillRect(x - 5, bottom - 57, 10, 8); ctx.fillRect(x - 9, bottom - 61, 20, 4);
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x + 5, bottom - 55); ctx.quadraticCurveTo(x + 20, bottom - 50, x + 15, bottom - 22); ctx.stroke();
        if (ext.pin) { ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x - 8, bottom - 56, 4, 0, Math.PI * 2); ctx.stroke(); }
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 14, bottom - 32, 28, 13);
        ctx.fillStyle = '#111827'; ctx.font = 'bold 8px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(ext.type, x, bottom - 22.5, 26);
        if (gameState.scene === 'checkpoint') { // объём, манометр и блик на проходной
          const g = ctx.createLinearGradient(x - 14, 0, x + 14, 0);
          g.addColorStop(0, 'rgba(0,0,0,0.3)'); g.addColorStop(0.3, 'rgba(255,255,255,0.25)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.4)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x - 14, bottom - 50, 28, 50, [9, 9, 3, 3]); ctx.fill();
          ctx.fillStyle = '#374151'; ctx.fillRect(x - 13, bottom - 5, 26, 4);
          ctx.fillStyle = '#e5e7eb'; ctx.beginPath(); ctx.arc(x, bottom - 40, 3.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, bottom - 40); ctx.lineTo(x + 2, bottom - 42); ctx.stroke();
        }
      }

      // Всё, что рисуется между локацией и персонажем
      function drawExtinguisherScene(groundY) {
        ctx.save();
        const scene = gameState.scene;
        EXT_PLACES.forEach(([placeScene, leftX, rightX]) => {
          if (placeScene !== scene) return;
          [leftX, rightX].forEach(x => {
            ctx.fillStyle = '#b91c1c'; ctx.fillRect(x - 11, groundY - 122, 22, 22);
            ctx.fillStyle = '#ffffff'; ctx.font = '14px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🧯', x, groundY - 106);
            ctx.fillStyle = '#334155'; ctx.fillRect(x - 17, groundY - 24, 34, 5);
          });
        });
        extinguishers.forEach(e => {
          if (e === heldExt || e.scene !== scene) return;
          if (e.onFloor) { drawExtinguisherBody(e.x, groundY + 2, e); return; }
          ctx.save(); ctx.translate(e.x, groundY - 24); ctx.scale(0.85, 0.85); // на стойке чуть меньше
          drawExtinguisherBody(0, 0, e); ctx.restore();
        });
        foamPuddles.forEach(p => {
          if (p.scene !== scene) return;
          ctx.fillStyle = 'rgba(248,250,252,' + Math.min(0.9, p.life / 4) + ')';
          ctx.beginPath(); ctx.ellipse(p.x, groundY, p.r, p.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
      }

      // Пена на людях, струя и предмет в руках
      function drawExtinguisherFront(groundY) {
        ctx.save();
        foamTargets().forEach(t => {
          const f = foamOnNpc.get(t.key);
          if (!f || t.a < 0.05) return;
          const pose = reactionPose(f), x = t.x + pose.dx, y = groundY + pose.dy;
          ctx.globalAlpha = Math.min(1, t.a) * Math.min(1, f.time / 3);
          ctx.fillStyle = '#f8fafc';
          const blobs = [[0, -92, 9], [-8, -84, 6], [9, -80, 6], [-9, -60, 8], [6, -56, 9], [-2, -46, 8], [10, -40, 6], [-10, -30, 6], [4, -20, 7], [-6, -8, 6]];
          const count = f.kind === 'snow' ? blobs.length : Math.ceil(blobs.length * f.amount);
          for (let i = 0; i < count; i++) {
            ctx.beginPath(); ctx.arc(x + blobs[i][0], y + blobs[i][1], blobs[i][2], 0, Math.PI * 2); ctx.fill();
          }
          if (f.kind === 'snow') {
            [[0, -66, 14], [0, -46, 17], [0, -24, 19], [0, -78, 12]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill(); });
            ctx.fillStyle = '#111827';
            [-4, 4].forEach(dx => { ctx.beginPath(); ctx.arc(x + dx, y - 79, 1.8, 0, Math.PI * 2); ctx.fill(); });
          }
          ctx.globalAlpha = 1;
          if (f.shoutTime > 0) drawSpeechBubble(x, y - 114, f.shout);
        });
        ctx.globalAlpha = 1;
        if (heldExt) {
          const dir = gameState.facing, px = gameState.playerX, hx = px + dir * 24;
          ctx.save(); ctx.translate(hx, groundY - 18); ctx.scale(dir * 0.75, 0.75);
          drawExtinguisherBody(0, 0, { type: '', pin: heldExt.pin });
          ctx.restore();
          ctx.fillStyle = '#111827'; ctx.font = 'bold 6.5px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(heldExt.type, hx, groundY - 35, 20);
          if (ringFly) {
            const k = ringFly.t;
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5; ctx.globalAlpha = Math.max(0, 1 - k / 0.8);
            ctx.beginPath(); ctx.arc(hx - dir * (8 + 80 * k), groundY - 72 - 140 * k + 220 * k * k, 5, 0, Math.PI * 2); ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
        foamDrops.forEach(d => {
          if (d.scene !== gameState.scene) return;
          ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
      }

      // --- РЕАКЦИИ НА ПЕНУ ---
      const REACTIONS = ['jump', 'run', 'wipe', 'shake', 'snow'];
      const REACTION_SHOUTS = {
        jump: 'Эй! Ты что творишь?!', run: 'Спасайся, кто может!', wipe: 'Мои глаза!',
        shake: 'Фу-у, всю одежду залила!', snow: '…', boss: 'Иванна!!!', guard: '📢 ФЬЮ-ИТЬ!'
      };
      let reactionWalk = 0;
      let burstId = 0;

      // Смещение персонажа во время реакции
      function reactionPose(f) {
        const t = f.age;
        let dx = 0, dy = 0, flip = false, walk = 0;
        if (f.kind === 'jump' && t < 3) {
          dx = f.dir * 45 * Math.min(1, t / 0.45) * (t > 2 ? 3 - t : 1);
          dy = t < 0.6 ? -Math.sin(t / 0.6 * Math.PI) * 30 : 0;
        } else if (f.kind === 'run' && t < 5.2) {
          const k = t < 1.2 ? t / 1.2 : t < 3.2 ? 1 : 1 - (t - 3.2) / 2;
          dx = f.dir * 190 * k;
          if (t < 1.2 || t > 3.2) walk = t * 22;
        } else if (f.kind === 'wipe' && t < 3) {
          flip = Math.floor(t * 4) % 2 === 1;
          walk = t * 9;
        } else if (f.kind === 'shake' && t < 1.8) {
          dx = Math.sin(t * 55) * 4;
        } else if (f.kind === 'boss' && t < 1.8) {
          dy = -Math.abs(Math.sin(t * Math.PI / 0.6)) * 22;
        }
        return { dx: dx + (f.push || 0), dy, flip, walk };
      }

      function react(key, x, draw) {
        const f = foamOnNpc.get(key);
        if (!f) { draw(); return; }
        const pose = reactionPose(f);
        ctx.save(); ctx.translate(pose.dx, pose.dy);
        if (pose.flip) { ctx.translate(x, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); }
        reactionWalk = pose.walk;
        draw();
        reactionWalk = 0;
        ctx.restore();
      }

      // --- РАСПОЛОЖЕНИЕ ---
      const DISP_BASE = { boss: 50, zhenya: 70 };
      const ZHENYA_STEP = 2; // цена одного хорошего или плохого поступка
      const DISP_NAMES = { boss: 'Начальник цеха', zhenya: 'Женя' };
      const DISP_LEVELS = ['Враждебное', 'Холодное', 'Нейтральное', 'Хорошее', 'Отличное'];
      const disposition = { ...DISP_BASE };
      let shiftFlags, shiftEarned = 0;

      function resetShiftFlags() {
        shiftFlags = { coffee: {}, talk: {}, towel: {}, foam: { boss: 0, zhenya: 0 }, hits: { boss: { burst: 0, n: 0 }, zhenya: { burst: 0, n: 0 } }, robe: false };
        shiftEarned = 0;
      }
      resetShiftFlags();

      function dispLevel(who) {
        const v = disposition[who];
        return v < 20 ? 0 : v < 40 ? 1 : v < 60 ? 2 : v < 80 ? 3 : 4;
      }

      let toastTimer = null;
      function showToast(text) {
        const el = document.getElementById('toast');
        el.textContent = text; el.style.display = 'block';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { el.style.display = 'none'; }, 3200);
      }

      function changeDisp(who, delta) {
        disposition[who] = Math.max(0, Math.min(100, disposition[who] + delta));
        showToast('Расположение · ' + DISP_NAMES[who] + ': ' + (delta > 0 ? '+' : '−') + Math.abs(delta) + ' (' + disposition[who] + '%)');
      }

      function giveOnce(kind, who, delta) {
        if (shiftFlags[kind][who]) return;
        shiftFlags[kind][who] = true;
        changeDisp(who, delta);
      }

      function bossPremium(base) {
        return Math.round(base * [0, 0.7, 1, 1.2, 1.5][dispLevel('boss')]);
      }

      function takeCoins(amount) {
        const taken = Math.max(0, Math.min(gameState.coins, amount));
        gameState.coins -= taken;
        updateCoinsUI();
        if (taken > 0) bankNotify('debit', taken);
        return taken;
      }

      function confiscateExtinguisher() {
        if (!heldExt) return;
        stopSpray();
        heldExt.scene = heldExt.homeScene; heldExt.x = heldExt.homeX; heldExt.onFloor = false;
        heldExt = null;
        updateExtUI();
      }

      const bossSay = (text, mood = 'angry') => ({ speaker: 'Евгений Викторович', mood, ivanna: 'scared', text });

      // Замечание звучит через 2 секунды после того, как кнопку отпустили
      function updatePendingWarn(dt) {
        if (!pendingWarn.size || spraying || sprayHeldDown) { warnTimer = 2; return; }
        if (activeDialogue || gameState.modalOpen || isTransitioning || escort || watching) return;
        warnTimer -= dt;
        if (warnTimer > 0) return;
        if (pendingWarn.has('guard')) { guardCatch(); return; }
        const name = pendingWarn.values().next().value;
        pendingWarn.delete(name);
        onSpecialFoamed(name);
      }

      function returnCarriedExt() {
        const e = guardTrip && guardTrip.ext;
        if (e) { e.scene = e.homeScene; e.x = e.homeX; e.onFloor = false; }
        guardTrip = null;
      }

      function guardCatch() {
        pendingWarn.clear();
        returnCarriedExt();
        confiscateExtinguisher();
        inspector = null;
        gameState.isSitting = false;
        const who = 'Охранник Сергей';
        startDialogue([
          { speaker: who, text: 'ФЬЮ-ИТЬ! Стоять! Устроила тут пенную проходную!' },
          { speaker: 'Иванна', mood: 'scared', text: 'Ой… Оно само!' },
          { speaker: who, text: 'Начальнику цеха расскажешь. Пройдёмте.' }
        ], () => { escort = { name: who, guard: true, what: 'поливала людей из огнетушителя на проходной' }; });
      }

      // Охранник заметил огнетушитель с проходной: забирает и вешает на место
      function updateGuardTrip(dt) {
        if (gameState.scene !== 'checkpoint') { returnCarriedExt(); return; }
        if (activeDialogue || gameState.modalOpen || isTransitioning || spraying || pendingWarn.has('guard')) return;
        const ext = extinguishers.find(e => e.id === 'ext_cp');
        if (!guardTrip) {
          if (heldExt !== ext) return;
          const side = Math.abs(gameState.playerX - 580) <= Math.abs(gameState.playerX - 830) ? 'L' : 'R';
          if (Math.abs(gameState.playerX - GUARD_HOME[side]) > 230) return; // не видит
          guardTrip = { side, x: GUARD_HOME[side], wait: 0.8, ext: null, dir: -1, walk: 0 };
        }
        const g = guardTrip;
        if (g.wait > 0) { g.wait -= dt; return; }
        const onFloor = ext.scene === 'checkpoint' && ext.onFloor && heldExt !== ext;
        const target = g.ext ? ext.homeX : heldExt === ext ? gameState.playerX : onFloor ? ext.x : GUARD_HOME[g.side];
        const d = target - g.x;
        if (Math.abs(d) > (heldExt === ext ? 34 : 4)) {
          g.dir = Math.sign(d); g.x += g.dir * Math.min(Math.abs(d), 130 * dt); g.walk += dt * 9;
          return;
        }
        if (g.ext) { ext.scene = ext.homeScene; ext.x = ext.homeX; ext.onFloor = false; g.ext = null; }
        else if (heldExt === ext || onFloor) {
          if (heldExt === ext) { heldExt = null; updateExtUI(); }
          g.ext = ext; ext.scene = 'carried';
          startDialogue([{ speaker: g.side === 'L' ? 'Охранник Сергей' : 'Охранник Андрей', text: 'Это тебе не игрушка. Давай сюда, повешу на место.' }]);
        } else guardTrip = null;
      }

      function drawCpGuard(side, groundY) {
        const g = guardTrip && guardTrip.side === side ? guardTrip : null;
        const x = guardX(side), facing = g ? g.dir : side === 'L' ? 1 : -1;
        react(fixedTarget('guard' + side, x).key, x, () => {
          drawGuard(x, groundY - 8, facing);
          if (g && g.ext) {
            ctx.save(); ctx.translate(x + facing * 20, groundY - 24); ctx.scale(0.75, 0.75);
            drawExtinguisherBody(0, 0, { type: '', pin: g.ext.pin });
            ctx.restore();
          }
          if (g && g.wait > 0) drawSpeechBubble(x, groundY - 122, 'Эй! Положи на место!');
        });
      }

      function onSpecialFoamed(name) {
        if (name !== 'boss' && name !== 'zhenya') return;
        const n = ++shiftFlags.foam[name];
        const forgiven = disposition[name] >= 80;
        stopSpray();
        if (name === 'boss') {
          if (n > 1) return;
          if (forgiven) startDialogue([bossSay('Иванна, ну и шуточки! Ладно, на первый раз прощаю.', 'laugh')]);
          else { changeDisp('boss', -8); startDialogue([bossSay('Иванна! Это что за пенная вечеринка?!')]); }
        } else if (n === 1) {
          if (forgiven) startDialogue([{ speaker: 'Женя', text: 'Ха-ха, Иванна, ну ты даёшь! Ладно, прощаю.' }]);
          else {
            changeDisp('zhenya', -ZHENYA_STEP);
            startDialogue([{ speaker: 'Женя', text: 'Иванна, ты чего?! Я только переоделся!' }]);
          }
        } else if (n === 2) {
          startDialogue([{ speaker: 'Женя', text: 'Опять? Это уже не смешно.' }]);
        }
      }

