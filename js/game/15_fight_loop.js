      // --- ГЛАВНЫЙ ЦИКЛ ---
      // ===== ПРОБНЫЙ 3D-БОЙ: только рисует, логика боя остаётся 2D =====
      let b3 = null, b3On = true, b3Fail = !window.THREE;
      addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat) b3On = !b3On; });
      let b3Up = false, b3Down = false, b3Btns = null, b3Last = 0, b3Phase = 0;
      addEventListener('keydown', e => { if (e.code === 'KeyW' || e.code === 'ArrowUp') b3Up = true; if (e.code === 'KeyS' || e.code === 'ArrowDown') b3Down = true; });
      addEventListener('keyup', e => { if (e.code === 'KeyW' || e.code === 'ArrowUp') b3Up = false; if (e.code === 'KeyS' || e.code === 'ArrowDown') b3Down = false; });
      addEventListener('blur', () => { b3Up = b3Down = false; });
      let hp = 100, hurtT = 0, pitch = 0, hud = null, battle = 0, fireBtn = null;
      const touch = matchMedia('(pointer:coarse)').matches;
      function b3Hud(show) {
        if (!hud) {
          hud = document.createElement('div');
          hud.style.cssText = 'position:fixed;inset:0;z-index:25;pointer-events:none';
          hud.innerHTML = '<div style="position:absolute;left:50%;top:76px;transform:translateX(-50%);width:220px;height:22px;background:#2a0d0d;border:2px solid #fff;border-radius:6px;overflow:hidden"><i style="display:block;height:100%;background:#dc2626"></i><b style="position:absolute;inset:0;text-align:center;font:bold 13px/18px system-ui;color:#fff"></b></div>';
          document.body.append(hud);
          if (touch) {
            fireBtn = document.createElement('button'); fireBtn.textContent = '🔥';
            fireBtn.style.cssText = 'position:fixed;right:24px;bottom:100px;z-index:40;width:84px;height:84px;border-radius:50%;background:#b91c1ccc;border:3px solid #fecaca;font-size:36px;touch-action:none';
            let last = null;
            fireBtn.onpointerdown = e => { e.preventDefault(); last = e.clientX; fireBtn.setPointerCapture(e.pointerId); if (weapon) attack(); else showToast('Возьмите оружие'); };
            fireBtn.onpointermove = e => { if (last !== null) { look += (e.clientX - last) * .007; last = e.clientX; } };
            fireBtn.onpointerup = fireBtn.onpointercancel = () => { last = null; sprayHeldDown = false; };
            document.body.append(fireBtn);
          }
        }
        hud.style.display = show ? 'block' : 'none';
        if (fireBtn) { fireBtn.style.display = show ? 'block' : 'none'; ui.btnAction.style.visibility = show ? 'hidden' : ''; }
        if (!show) return;
        hud.querySelector('i').style.width = hp + '%'; hud.querySelector('b').textContent = hp + ' HP';
        hud.style.boxShadow = hurtT > 0 ? 'inset 0 0 90px #dc2626' : 'none';
      }
      function hurt(n) {
        if (cheats.god) return;
        if (hp <= 0) return;
        hp = Math.max(0, hp - n); hurtT = .35;
        if (!hp) { zombies = zombies.filter(z => z.scene !== 'workshop'); switchScene('room_econ', 600); showToast('Иванна без сил. Очнулась у кладовщика'); }
      }
      function b3Items(dt, t) {
        const T = THREE, n = b3.next;
        battle += dt;
        const spawn = kind => {
          const g = new T.Group(), a = Math.random() * 7, r = 3 + Math.random() * 5;
          const x = Math.max(b3.cx - 850, Math.min(b3.cx + 850, gameState.playerX + Math.cos(a) * r * 50));
          const z = Math.max(-850, Math.min(850, (gameState.depth || 0) + Math.sin(a) * r * 50));
          if (kind === 'ammo') for (let i = -1; i <= 1; i++) {
            b3.add(new T.CylinderGeometry(1, 1, 1, 12), 0xb3261e, i * .16, .05, 0, .065, .24, .065, g);
            b3.add(new T.CylinderGeometry(1, 1, 1, 12), 0xd9a441, i * .16, -.1, 0, .072, .07, .072, g);
          } else {
            const h = new T.Shape(); h.moveTo(0, -.3); h.bezierCurveTo(-.55, .05, -.3, .42, 0, .18); h.bezierCurveTo(.3, .42, .55, .05, 0, -.3);
            b3.add(new T.ExtrudeGeometry(h, { depth: .12, bevelEnabled: false }), 0xef2b3d, 0, 0, -.06, 1, 1, 1, g);
          }
          const aura = new T.Mesh(new T.SphereGeometry(.45, 16, 12), new T.MeshBasicMaterial({ color: kind === 'ammo' ? 0x39ff6a : 0xff5a7a, transparent: true, opacity: .25, blending: T.AdditiveBlending, depthWrite: false }));
          g.add(aura); g.position.set(x / 50, .55, z / 50); b3.scene.add(g); b3.items.push({ g, kind, x, z });
        };
        if (battle > n.ammo) { n.ammo = battle + 7 + Math.random() * 6; if (owned.has('shotgun') && b3.items.filter(i => i.kind === 'ammo').length < 3) spawn('ammo'); }
        if (battle > n.hearts[0]) { n.hearts.shift(); spawn('heart'); }
        b3.items = b3.items.filter(i => {
          i.g.rotation.y = t * 2; i.g.position.y = .55 + Math.sin(t * 3) * .1;
          if (Math.hypot(i.x - gameState.playerX, i.z - (gameState.depth || 0)) > 45) return true;
          if (i.kind === 'heart') { if (hp >= 100) return true; hp = Math.min(100, hp + 30); showToast('+30 HP'); }
          else { const k = 4 + Math.floor(Math.random() * 3); ammo.shotgun += k; showToast('+' + k + ' патронов'); }
          b3.scene.remove(i.g); return false;
        });
      }
      let jx = 0, jz = 0, look = 0, lookIdle = 1, drag = null, cross = null;
      const turnKeys = new Set();
      addEventListener('keydown', e => turnKeys.add(e.code));
      addEventListener('keyup', e => turnKeys.delete(e.code));
      addEventListener('blur', () => { turnKeys.clear(); drag = null; });
      const gameEl = document.getElementById('gameCanvas');
      gameEl.addEventListener('pointerdown', e => {
        if (!(b3Active || w3Active) || gameState.modalOpen) return;
        drag = { id: e.pointerId, x: e.clientX };
        gameEl.setPointerCapture(e.pointerId);
        if (e.pointerType === 'mouse') {
          if (document.pointerLockElement) { if (weapon) attack(); else triggerAction(); }
          else try { const q = document.body.requestPointerLock(); if (q) q.catch(() => {}); } catch (_) {}
        }
      });
      gameEl.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id && !document.pointerLockElement) { look += (e.clientX - drag.x) * .007; drag.x = e.clientX; } });
      gameEl.addEventListener('pointerup', () => drag = null); gameEl.addEventListener('pointercancel', () => drag = null);
      addEventListener('mousemove', e => { if ((b3Active || w3Active) && document.pointerLockElement) { look += e.movementX * .0025; pitch = Math.max(-.6, Math.min(.5, pitch - e.movementY * .0025)); } });
      addEventListener('mousedown', e => { if ((b3Active || w3Active) && document.pointerLockElement === document.body && e.target === document.body) { if (weapon) attack(); else triggerAction(); } });
      addEventListener('mouseup', () => { if (b3Active) sprayHeldDown = false; });
      function crosshair(show) {
        if (!cross) {
          cross = document.createElement('div'); cross.textContent = '+';
          cross.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:30;font:28px monospace;pointer-events:none';
          document.body.append(cross);
        }
        cross.style.display = show ? 'block' : 'none';
        cross.style.color = lock || (b3Active && zombiesAhead().length) ? '#ff3b30' : '#fff';
      }
      function b3Buttons(show) {
        if (!matchMedia('(any-pointer:coarse)').matches) return;
        if (!b3Btns) {
          b3Btns = document.createElement('div');
          b3Btns.style.cssText = 'position:fixed;left:16px;bottom:24px;z-index:40;width:130px;height:130px;border-radius:50%;background:#202a2bbb;border:2px solid #ffefd3a0;touch-action:none;display:none';
          const knob = document.createElement('div');
          knob.style.cssText = 'position:absolute;left:41px;top:41px;width:44px;height:44px;border-radius:50%;background:#ffc65a;pointer-events:none';
          const re = document.createElement('button'); re.textContent = '⟳';
          re.style.cssText = 'position:absolute;left:140px;bottom:0;width:52px;height:52px;border-radius:50%;background:#202a2bcc;color:#ffc65a;font-size:24px';
          re.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); startReload(); };
          let id = null;
          const move = e => {
            if (e.pointerId !== id) return;
            const r = b3Btns.getBoundingClientRect(), x = e.clientX - r.left - 65, y = e.clientY - r.top - 65, k = Math.max(45, Math.hypot(x, y));
            jx = x / k; jz = y / k; knob.style.transform = `translate(${jx * 43}px,${jz * 43}px)`;
          };
          const stop = e => { if (e.pointerId !== id) return; id = null; jx = jz = 0; knob.style.transform = ''; };
          b3Btns.onpointerdown = e => { e.preventDefault(); id = e.pointerId; b3Btns.setPointerCapture(id); move(e); };
          b3Btns.onpointermove = move; b3Btns.onpointerup = b3Btns.onpointercancel = b3Btns.onlostpointercapture = stop;
          b3Btns.append(knob, re); document.body.append(b3Btns);
        }
        b3Btns.style.display = show ? 'block' : 'none';
        ui.btnLeft.style.visibility = ui.btnRight.style.visibility = show ? 'hidden' : '';
        if (!show) jx = jz = 0;
      }
      function b3Init() {
        const T = THREE, r = new T.WebGLRenderer({ antialias: true }), el = r.domElement;
        el.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:none;pointer-events:none';
        document.getElementById('gameCanvas').after(el);
        r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
        const scene = new T.Scene(), cam = new T.PerspectiveCamera(46, 1, .1, 90);
        scene.background = new T.Color(0x2b3438); scene.fog = new T.Fog(0x2b3438, 16, 48);
        scene.add(new T.HemisphereLight(0xfff0d8, 0x39424c, 2));
        const sun = new T.DirectionalLight(0xffdfae, 2); sun.position.set(-4, 9, 6); scene.add(sun);
        const mats = {}, cube = new T.BoxGeometry(1, 1, 1), sph = new T.SphereGeometry(1, 12, 9);
        const mat = c => mats[c] || (mats[c] = new T.MeshStandardMaterial({ color: c, roughness: .9 }));
        const add = (geo, c, x, y, z, w, h, d, p) => { const m = new T.Mesh(geo, mat(c)); m.position.set(x, y, z); m.scale.set(w, h, d); p.add(m); return m; };
        const box = (c, x, y, z, w, h, d, p = scene) => add(cube, c, x, y, z, w, h, d, p);
        const ball = (c, x, y, z, w, h, d, p) => add(sph, c, x, y, z, w, h, d, p);
        const len = sceneWidth('workshop') / 50, mid = len / 2;
        box(0x565d5e, mid, -.15, 0, len + 30, .3, 46);
        box(0x87938a, mid, 3.2, -18.3, len + 30, 6.4, .4);
        box(0x314548, mid, .5, -18.07, len + 30, 1, .1);
        for (let x = 0; x <= len; x += 6) {
          box(0x314548, x, 3.2, -17.95, .35, 6.4, .35);
          box(0x9fc4c8, x + 3, 3.9, -18.08, 2.8, 1.3, .06);
          box(0x314548, x + 3, 3.9, -18.03, .08, 1.3, .06);
          box(0x744634, x + 2, .85, -17.6, 1.9, .16, .9);
          for (const s of [-.8, .8]) box(0x222b2d, x + 2 + s, .4, -17.6, .12, .8, .7);
          box(x % 12 ? 0x2f6f5e : 0xa4493a, x + 4.6, .65, -17.6, .8, 1.3, .8);
        }
        const arena = new T.Group(); scene.add(arena);
        for (const v of [-18.2, 18.2]) { box(0xe5ad50, 0, .02, v, 36.5, .03, .18, arena); box(0xe5ad50, v, .02, 0, .18, .03, 36.5, arena); box(0x6f7b74, v * 1.03, 2.5, 0, .4, 5, 38, arena); }
        box(0x6f7b74, 0, 2.5, 18.75, 38, 5, .4, arena);
        const ring = new T.Mesh(new T.RingGeometry(.55, .7, 24), new T.MeshBasicMaterial({ color: 0xff3b30 })); ring.rotation.x = -Math.PI / 2; scene.add(ring);
        const fire = ball(0xffdd66, .95, 0, 0, .3, .18, .18, scene); fire.material = new T.MeshBasicMaterial({ color: 0xffdd66 });
        function person(o) {
          const g = new T.Group(), body = new T.Group(); g.add(body);
          const shirt = box(o.shirt, 0, 1.06, 0, .36, .66, .56, body);
          box(o.accent, 0, .86, 0, .38, .08, .58, body);
          const legs = [], arms = [];
          for (const s of [-1, 1]) {
            const leg = new T.Group(); leg.position.set(0, .72, s * .15); body.add(leg);
            box(o.pants, 0, -.3, 0, .25, .6, .23, leg); box(0x222426, .06, -.65, 0, .36, .14, .25, leg);
            const arm = new T.Group(); arm.position.set(0, 1.33, s * .37); body.add(arm);
            box(o.shirt, 0, -.24, 0, .18, .48, .16, arm); ball(o.skin, 0, -.53, 0, .09, .1, .09, arm);
            legs.push(leg); arms.push(arm);
          }
          ball(o.skin, 0, 1.62, 0, .23, .25, .22, body);
          if (o.hair) ball(o.hair, -.09, 1.55, 0, .2, .27, .25, body);
          ball(o.helmet, 0, 1.82, 0, .27, .16, .27, body); box(o.helmet, .05, 1.79, 0, .56, .05, .5, body);
          for (const s of [-.08, .08]) ball(o.eye, .215, 1.64, s, .03, .035, .035, body);
          scene.add(g);
          return { g, body, shirt, legs, arms };
        }
        const hero = person({ shirt: 0x4b5563, accent: 0xc83730, pants: 0x3f444c, skin: 0xf2b58f, hair: 0xc25126, helmet: 0xf8fafc, eye: 0x222222 });
        const tool = new T.Group(); hero.arms[1].add(tool); tool.position.y = -.53;
        box(0x8a5a36, .3, 0, 0, .7, .07, .07, tool); const head = box(0x9aa4a8, .66, 0, 0, .18, .34, .18, tool);
        const gun = new T.Group(); tool.add(gun);
        for (const z of [-.045, .045]) box(0x252b30, .52, .03, z, .75, .07, .07, gun);
        box(0x7c4a21, .08, -.04, 0, .42, .13, .12, gun);
        const stickMesh = tool.children[0];
        const drops = Array.from({ length: 24 }, () => ball(0xe8f4ff, 0, 0, 0, .07, .07, .07, scene));
        const foes = new Map();
        scene.add(cam); cam.near = .05;
        const view = new T.Group(); cam.add(view);
        const vg = new T.Group(), vm = new T.Group(); view.add(vg, vm);
        const barrels = new T.Group(); barrels.position.set(0, 0, -.2); vg.add(barrels);
        const tube = new T.CylinderGeometry(1, 1, 1, 16);
        const cyl = (c, x, y, z, rad, l, par) => { const m = add(tube, c, x, y, z, rad, l, rad, par); m.rotation.x = Math.PI / 2; return m; };
        const loads = [-.034, .034].map(x => {
          cyl(0x252b30, x, 0, -.37, .032, .74, barrels); cyl(0x07090a, x, 0, .002, .024, .006, barrels);
          const sh = new T.Group(); barrels.add(sh); cyl(0xb3261e, 0, 0, -.04, .022, .09, sh); cyl(0xd9a441, 0, 0, .012, .025, .025, sh);
          sh.position.x = x; return sh;
        });
        const hand = ball(0xf2b58f, 0, -.3, 0, .055, .05, .08, barrels);
        box(0x7c4a21, 0, -.06, -.45, .13, .07, .3, vg); box(0x7c4a21, 0, -.07, -.05, .1, .12, .34, vg);
        ball(0xf2b58f, 0, -.12, -.43, .07, .06, .09, vg); ball(0xf2b58f, .04, -.13, -.08, .07, .07, .09, vg);
        box(0x8a5a36, 0, .08, -.3, .05, .5, .05, vm); box(0x9aa4a8, 0, .34, -.3, .2, .12, .1, vm); ball(0xf2b58f, 0, -.14, -.3, .08, .08, .08, vm);
        return { barrels, loads, hand, items: [], next: {}, add, box, view, vg, vm, gun, stickMesh, arena, ring, fire, cx: 0, r, el, scene, cam, person, hero, tool, head, drops, foes, mat, camX: null };
      }
      function b3Frame() {
        if (b3Fail) return;
        const list = zombies.filter(z => z.scene === gameState.scene);
        const on = b3On && gameState.scene === 'workshop' && !isTransitioning && list.some(z => z.hp > 0 || z.dead < 1.5);
        if (!on) { if (b3) { b3.el.style.display = 'none'; b3.camX = null; b3Buttons(false); crosshair(false); b3Hud(false); b3.items.forEach(i => b3.scene.remove(i.g)); b3.items = []; pitch = 0; if (!w3Active && document.pointerLockElement) document.exitPointerLock(); } b3Active = false; lock = null; if (!w3Active) look = 0; if (!w3Active) gameState.depth = 0; zombies.forEach(z => z.d = 0); b3Last = 0; return; }
        try {
          if (!b3) b3 = b3Init();
          const { r, el, cam, hero, foes, drops } = b3, t = performance.now() / 1000;
          el.style.display = 'block'; b3Buttons(true);
          const now = performance.now(), dt = b3Last ? Math.min(.05, (now - b3Last) / 1000) : 0; b3Last = now;
          if (!b3Active) { b3Active = true; hp = 100; battle = 0; b3.next = { ammo: 4, hearts: [7 + Math.random() * 4, 20 + Math.random() * 8] }; b3.cx = sceneWidth('workshop') / 2; gameState.heading = gameState.facing > 0 ? 0 : Math.PI; }
          const free = !activeDialogue && !gameState.modalOpen;
          if (!free && document.pointerLockElement) document.exitPointerLock();
          const turnKey = free ? turnKeys.has('ArrowRight') - turnKeys.has('ArrowLeft') : 0;
          const turned = free ? look + turnKey * 2.6 * dt : 0; look = 0;
          gameState.heading += turned; lookIdle = turned ? 0 : lookIdle + dt;
          let fwd = free ? b3Up - b3Down - jz : 0, side = free ? turnKeys.has('KeyD') - turnKeys.has('KeyA') + jx : 0;
          const power = Math.hypot(fwd, side), moving = power > .1;
          if (moving) {
            gameState.isSitting = false;
            const sp = 280 * dt / Math.max(1, power), c = Math.cos(gameState.heading), n = Math.sin(gameState.heading);
            gameState.playerX = Math.max(b3.cx - 900, Math.min(b3.cx + 900, gameState.playerX + (c * fwd - n * side) * sp));
            gameState.depth = Math.max(-900, Math.min(900, (gameState.depth || 0) + (n * fwd + c * side) * sp));
          }
          if (lock && (lock.hp <= 0 || !list.includes(lock) || distTo(lock) > 700 || angleGap(angleTo(lock), gameState.heading) > .45)) lock = null;
          if (!touch) lock = null;
          else if (!lock) lock = list.filter(z => z.hp > 0 && distTo(z) <= 600 && angleGap(angleTo(z), gameState.heading) < .18)
            .sort((a, b) => distTo(a) - distTo(b))[0] || null;
          if (lock && lookIdle > .25) { // доводка прицела, пока игрок не крутит камеру
            const g = angleTo(lock) - gameState.heading;
            gameState.heading += Math.atan2(Math.sin(g), Math.cos(g)) * Math.min(1, dt * 8);
          }
          const aim = gameState.heading;
          if (Math.abs(Math.cos(aim)) > .1) gameState.facing = Math.cos(aim) > 0 ? 1 : -1;
          const hx = gameState.playerX / 50, hz = (gameState.depth || 0) / 50;
          b3.arena.position.x = b3.cx / 50;
          b3.ring.visible = !!lock; if (lock) b3.ring.position.set(lock.x / 50, .04, (lock.d || 0) / 50);
          b3.fire.visible = flash > 0; if (b3.fire.parent !== b3.vg) b3.vg.add(b3.fire);
          b3.fire.position.set(0, 0, -1); b3.fire.scale.set(.1, .1, .16);
          hero.g.visible = false;
          if (moving) b3Phase += dt * 10; else b3Phase = 0;
          const step = Math.sin(b3Phase) * .55;
          hero.legs[0].rotation.z = step; hero.legs[1].rotation.z = -step;
          hero.arms[0].rotation.z = -step * .7;
          const k = swing ? Math.min(1, swing.t / swing.dur) : 0;
          hero.arms[1].rotation.z = swing ? (k < .5 ? k * 5.6 : 2.8 - (k - .5) * 4.4) : weapon === 'shotgun' ? (reload ? .5 : 1.45) : weapon ? .5 : step * .7;
          b3.tool.visible = !!weapon; b3.tool.rotation.z = weapon === 'shotgun' ? (reload ? -1.6 : -1.45) : 0; b3.head.visible = b3.stickMesh.visible = weapon !== 'shotgun'; b3.gun.visible = weapon === 'shotgun';
          b3.head.scale.setScalar(weapon === 'sledge' ? .36 : .2);
          const spray = spraying || (isFiring() && weapon && WEAPONS[weapon].type === 'stream');
          drops.forEach((d, i) => {
            d.visible = !!spray;
            const p = (t * 2 + i / drops.length) % 1;
            const q = .6 + p * 4;
            d.position.set(hx + Math.cos(aim) * q, 1.15 - p * p * .7 + Math.sin(i * 7) * p * .25, hz + Math.sin(aim) * q + Math.cos(i * 5) * p * .4);
          });
          for (const [z, m] of foes) if (!list.includes(z)) { b3.scene.remove(m.g); foes.delete(z); }
          list.forEach(z => {
            let m = foes.get(z);
            if (!m) foes.set(z, m = b3.person({ shirt: 0x4d5b45, accent: 0x78350f, pants: 0x2f3326, skin: 0x86a873, hair: z.woman ? 0x1c1917 : null, helmet: 0xdc2626, eye: 0xbef264 }));
            m.g.position.set(z.x / 50, z.air / 50, (z.d || 0) / 50); m.g.rotation.y = Math.atan2(-(gameState.depth - (z.d || 0)), gameState.playerX - z.x);
            m.body.rotation.z = z.hp > 0 ? -.13 - Math.sin(z.phase) * .07 : Math.min(1, z.dead * 3) * 1.5;
            m.legs[0].rotation.z = Math.sin(z.phase) * .5; m.legs[1].rotation.z = -Math.sin(z.phase) * .15;
            m.arms.forEach((a, i) => a.rotation.z = z.wind > 0 ? 2.8 : 1.5 + Math.sin(z.phase * 1.3 + i * 3) * .12);
            m.shirt.material = b3.mat(z.hit ? 0xfecaca : z.burn > 0 ? 0xf97316 : 0x4d5b45);
          });
          if (el.width !== Math.floor(innerWidth * r.getPixelRatio()) || el.height !== Math.floor(innerHeight * r.getPixelRatio())) r.setSize(innerWidth, innerHeight, false);
          cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
          const bob = moving ? Math.sin(b3Phase) * .035 : 0, shotgun = weapon === 'shotgun';
          cam.fov = 70; cam.updateProjectionMatrix();
          cam.position.set(hx, 1.65 + bob, hz); cam.lookAt(hx + Math.cos(aim), 1.65 + bob + Math.tan(pitch), hz + Math.sin(aim));
          const p = swing ? Math.sin(Math.min(1, swing.t / swing.dur) * Math.PI) : 0;
          b3.vg.visible = shotgun; b3.vm.visible = !!weapon && !shotgun;
          const rl = shotgun ? reload : null, open = !rl ? 0 : rl.closing ? Math.max(0, rl.t / .35) : rl.ins ? 1 : Math.min(1, Math.max(0, (.5 - rl.t) / .3));
          b3.view.position.set(Math.min(.24, .18 * cam.aspect) * (1 - open * .7), -.24 + bob * .5 + open * .05, -.15 + (flash > 0 ? .1 : 0) - open * .12);
          b3.view.rotation.set(rl ? open * .3 : flash > 0 ? .14 : -p * 1.4, open * .25, rl ? open * .2 : p * .5);
          b3.barrels.rotation.x = -open * .75;
          const q2 = rl && rl.ins && !rl.closing ? Math.min(1, 1 - rl.t / .55) : 1;
          b3.hand.visible = q2 < 1;
          b3.loads.forEach((sh, i) => {
            sh.visible = open > .1 && i < shells;
            const k2 = i === shells - 1 ? Math.min(1, q2 * 1.4) : 1;
            sh.position.z = .2 * (1 - k2); sh.position.y = -.14 * (1 - k2);
            if (i === shells - 1) b3.hand.position.set(sh.position.x, sh.position.y - .04, sh.position.z + .09);
          });
          crosshair(free); hurtT = Math.max(0, hurtT - dt); if (free) b3Items(dt, t); b3Hud(true);
          r.render(b3.scene, cam);
        } catch (err) { console.error(err); b3Fail = true; if (b3) b3.el.style.display = 'none'; }
      }


      // ===== 3D-ПРОГУЛКА ОТ ПЕРВОГО ЛИЦА: цех ЖДЦ и его комнаты =====
      const W3_SCENES = ['workshop', 'room_master', 'room_econ', 'room_chief', 'room_food'];
      const TRACK_Z = -8, WALL_Z = -2.5;
      let w3Base = null, w3 = null, w3On = false, w3Btn = null, w3Shown = false, w3Items = null, w3Grab = 0, w3Scene = '', w3Last = 0, w3Step = 0;

      // Функции отрисовки, чьи предметы в 3D стоят отдельно: пока w3Items задан, они не рисуются на стене, а запоминаются
      function w3Hook(fn, box) {
        return function self(...a) {
          if (!w3Items) return fn.apply(this, a);
          if (w3Scene === 'room_master' && self !== drawNameTag && self !== drawSpeechBubble) return;
          if (!box) return gameState.scene === 'workshop' ? undefined : fn.apply(this, a);
          const [x, y, half, up] = box(a), m = w3Base.multiply(ctx.getTransform());
          w3Items.push({ fn, a, m, half, up, x: m.a * x + m.e, y: m.d * y + m.f, top: self === drawNameTag || self === drawSpeechBubble, flat: self === drawAnnex || self === drawFoodAnnex });
        };
      }
      drawCharacter = w3Hook(drawCharacter, a => [a[0], a[1], 60, 160]);
      drawSitter = w3Hook(drawSitter, a => [a[0], a[1], 60, 150]);
      drawDesk = w3Hook(drawDesk, a => [a[0], a[1], 80, 120]);
      drawChair = w3Hook(drawChair, a => [a[0], a[1], 40, 100]);
      drawBossChair = w3Hook(drawBossChair, a => [a[0], a[1], 45, 120]);
      drawPrinter = w3Hook(drawPrinter, a => [a[0], a[1], 40, 60]);
      drawWaterBottle = w3Hook(drawWaterBottle, a => [a[0], a[1], 30, 140]);
      drawWorkbench = w3Hook(drawWorkbench, a => [a[0], a[1], 80, 120]);
      drawBarrel = w3Hook(drawBarrel, a => [a[0], a[1], 24, 70]);
      drawSlingStand = w3Hook(drawSlingStand, a => [a[0], a[1], 70, 190]);
      drawExtinguisherBody = w3Hook(drawExtinguisherBody, a => [a[0], a[1], 25, 70]);
      drawNameTag = w3Hook(drawNameTag, a => [a[0], a[1] + 30, 140, 70]);
      drawSpeechBubble = w3Hook(drawSpeechBubble, a => [a[0], a[1] + 30, 170, 130]);
      drawAnnex = w3Hook(drawAnnex, a => [340, a[0], 310, 200]);
      drawFoodAnnex = w3Hook(drawFoodAnnex, a => [FOOD_DOOR_X, a[0], 110, 200]);
      drawLocomotive = w3Hook(drawLocomotive);
      drawTeaMan = w3Hook(drawTeaMan, a => [a[0].x, a[1], 60, 160]);
      drawKettle = w3Hook(drawKettle, a => [KETTLE_X, a[0], 40, 100]);
      drawSmallMug = w3Hook(drawSmallMug, a => [a[0], a[1], 15, 30]);
      drawWagon = w3Hook(drawWagon);

      // в 3D «рядом» значит: близко к предмету и смотришь в его сторону
      const w3Near2d = getNearbyInteractable;
      getNearbyInteractable = function () {
        if (!w3Active) return w3Near2d();
        if (watching) return null;
        const px = gameState.playerX, d = gameState.depth || 0, h = gameState.heading;
        let best = null, bd = Infinity;
        for (const it of getInteractables()) {
          const dx = it.x - px, dz = -100 - d, dist = Math.hypot(dx, dz);
          if (Math.abs(dx) <= it.range && Math.abs(dz) < 140 && Math.cos(h) * dx + Math.sin(h) * dz > 0 && dist < bd) { best = it; bd = dist; }
        }
        return best;
      };

      function w3Canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
      function w3Tex(c) { const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; }
      function w3Plane(c, w, h, parent) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: w3Tex(c), transparent: true, alphaTest: .05, side: THREE.DoubleSide }));
        m.scale.set(w, h, 1); parent.add(m); return m;
      }
      function w3Box(c, x, y, z, w, h, d) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c }));
        m.position.set(x, y, z); w3.world.add(m); return m;
      }
      const w3Solid = (x1, x2, z1, z2) => w3.solids.push([x1 - .35, x2 + .35, z1 - .35, z2 + .35]);
      function w3Wheels(x) { // тележка из двух колёсных пар
        w3Box(0x1e293b, x, .65, TRACK_Z, 2.2, .3, 2);
        for (const dx of [-.7, .7]) for (const dz of [-.95, .95]) {
          const m = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .16, 16), new THREE.MeshLambertMaterial({ color: 0x475569 }));
          m.rotation.x = Math.PI / 2; m.position.set(x + dx, .48, TRACK_Z + dz); w3.world.add(m);
        }
      }
      function w3Train() {
        const Z = TRACK_Z;
        for (const dz of [-.95, .95]) w3Box(0x94a3b8, 24, .03, Z + dz, 48, .08, .1);
        for (let x = .5; x < 48; x += 1) w3Box(0x4b3621, x, .01, Z, .28, .04, 2.6);
        // электровоз: x от 12.7 до 22.7 м
        w3Box(0x15803d, 17.7, 2.15, Z, 10, 2.3, 2.8); w3Box(0xfacc15, 17.7, 1.05, Z, 10.05, .2, 2.85);
        w3Box(0x166534, 21.1, 3.65, Z, 2.8, .7, 2.7); w3Box(0xbae6fd, 21.1, 3.65, Z, 2.2, .45, 2.74); w3Box(0xbae6fd, 22.71, 2.7, Z, .04, .8, 2.2);
        w3Wheels(14.5); w3Wheels(20.9); w3Solid(12.7, 22.7, Z - 1.4, Z + 1.4);
        const sign = w3Canvas(1024, 256), g = sign.getContext('2d');
        const paint = () => {
          g.clearRect(0, 0, 1024, 256); g.shadowColor = '#fff'; g.shadowBlur = 14; g.drawImage(emblem, 40, 20, 216, 216);
          g.fillStyle = '#fff'; g.font = 'bold 170px Inter, sans-serif'; g.textBaseline = 'middle'; g.fillText(LOCO_NAME, 340, 136);
        };
        for (const s of [1, -1]) {
          const p = w3Plane(sign, 7, 1.75, w3.world); p.position.set(17.7, 2.2, Z + s * 1.42); if (s < 0) p.rotation.y = Math.PI;
          if (emblem.complete) { paint(); p.material.map.needsUpdate = true; } else emblem.addEventListener('load', () => { paint(); p.material.map.needsUpdate = true; });
        }
        // четыре полувагона с проходами между ними
        for (let i = 0; i < 4; i++) {
          const x = 26.2 + i * 5.7, c = i % 2 ? 0x7f1d1d : 0x9a3412;
          w3Box(0x334155, x, 1, Z, 4.6, .25, 2.8);
          for (const s of [-1.35, 1.35]) w3Box(c, x, 2.1, Z + s, 4.6, 2, .12);
          for (const s of [-2.25, 2.25]) w3Box(c, x + s, 2.1, Z, .12, 2, 2.8);
          for (let k = -1.8; k <= 1.8; k += 1.2) for (const s of [-1.43, 1.43]) w3Box(0x431407, x + k, 2.1, Z + s, .14, 2, .08);
          w3Wheels(x - 1.2); w3Wheels(x + 1.2); w3Solid(x - 2.3, x + 2.3, Z - 1.4, Z + 1.4);
        }
      }
      function w3Build(scene) {
        const world = new THREE.Group(); w3.scene.add(world);
        Object.assign(w3, { world, solids: [], sprites: [], wall: null, anim: null });
        const shop = scene === 'workshop', len = sceneWidth(scene) / 50;
        const zBack = shop ? -14 : WALL_Z - .05, zFront = shop ? 6 : 4, H = shop ? 7 : 4.8, wall = shop ? 0x334155 : 0xd6d0c2;
        w3.bounds = [.4, len - .4, shop ? zBack + .4 : -1.9, zFront - .4];
        w3Box(shop ? 0x565d5e : 0x78552f, len / 2, -.15, (zBack + zFront) / 2, len, .3, zFront - zBack);
        for (const x of [-.1, len + .1]) w3Box(wall, x, H / 2, (zBack + zFront) / 2, .2, H, zFront - zBack);
        w3Box(wall, len / 2, H / 2, zFront + .1, len, H, .2);
        w3Box(wall, len / 2, H / 2, zBack - .1, len, H, .2);
        if (shop) {
          for (let x = 3; x < len; x += 6) { w3Box(0x93c5fd, x, 4.6, zBack + .02, 3.4, 1.8, .04); w3Box(0x1e293b, x + 3, H / 2, zBack + .2, .35, H, .35); }
          w3Box(0xf1f5f9, 340 / 50, 1.8, -3.55, 12, 3.6, 2); w3Solid(.8, 12.8, -4.55, WALL_Z);
          w3Box(0xf1f5f9, FOOD_DOOR_X / 50, 1.8, -3.55, 4, 3.6, 2); w3Solid(FOOD_DOOR_X / 50 - 2, FOOD_DOOR_X / 50 + 2, -4.55, WALL_Z);
          const dx = (WORKSHOP_WIDTH - 80) / 50; w3Box(0x0f172a, dx, 1.2, WALL_Z - .1, 1.8, 2.4, .15); w3Box(0x22c55e, dx, 2.6, WALL_Z - .1, 1.8, .25, .2);
          w3Train();
        } else {
          w3.wall = w3Plane(w3Canvas(len * 100, 480), len, 4.8, world); w3.wall.position.set(len / 2, 2.4, WALL_Z);
          if (scene === 'room_master') w3MasterRoom();
          if (scene === 'room_food') for (const t of FOOD_TABLES) { w3Box(0x92400e, t / 50, .8, -1.4, 1.8, .1, .9); w3Box(0x451a03, t / 50, .4, -1.4, .15, .8, .15); }
        }
      }
      function w3Capture(groundY) { // рисуем 2D-сцену в холсты и раздаём их объёмным плоскостям
        const scene = gameState.scene, main = ctx, shop = scene === 'workshop';
        w3.anim?.();
        const wall = w3.wall ? w3.wall.material.map.image : w3.junk || (w3.junk = w3Canvas(2, 2));
        const g = wall.getContext('2d');
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, wall.width, wall.height);
        g.setTransform(2, 0, 0, 2, 0, -2 * (groundY - 240));
        w3Base = g.getTransform().inverse(); const list = w3Items = [];
        ctx = g;
        try {
          if (shop) drawWorkshop(groundY); else if (scene === 'room_food') drawFoodRoom(groundY); else drawRoom(groundY);
          drawExtinguisherScene(groundY); drawSafety(groundY);
          if (shop && tea.out) drawCharacter(tea.walkX, groundY, { isBoss: true, facing: tea.dir });
          const n = getNearbyInteractable();
          if (n && shop && /^bench_[12]$/.test(n.id)) drawNameTag(n.x, groundY - 112, 'Молоток', true, hammerFrom !== null ? '[E] Положить' : '[E] Взять');
          if (n && n.id === 'boss' && shop) drawNameTag(tea.walkX, groundY - 126, 'Евгений Викторович', true, '[E] Поговорить');
          if (n && n.id.startsWith('ext_')) drawNameTag(n.x, groundY - 140, 'Огнетушитель', true, '[E] Взять');
          w3Items = null;
          list.forEach((it, i) => {
            const k = Math.abs(it.m.a) || 1, hw = it.half * k, up = it.up * k, cw = Math.ceil(hw * 2 * 1.5), ch = Math.ceil((up + 10) * 1.5);
            let s = w3.sprites[i];
            if (!s || s.cw !== cw || s.ch !== ch) {
              if (s) { w3.world.remove(s.mesh); s.mesh.material.map.dispose(); s.mesh.material.dispose(); }
              const c = w3Canvas(cw, ch); s = w3.sprites[i] = { c, cw, ch, mesh: w3Plane(c, cw / 75, ch / 75, w3.world) };
            }
            const sg = s.c.getContext('2d');
            sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, cw, ch);
            sg.setTransform(1.5, 0, 0, 1.5, (hw - it.x) * 1.5, (up - it.y) * 1.5);
            sg.transform(it.m.a, it.m.b, it.m.c, it.m.d, it.m.e, it.m.f);
            ctx = sg; it.fn(...it.a);
            s.mesh.material.map.needsUpdate = true;
            const far = shop && !it.top && !it.flat && it.y < groundY - 30; // рабочие у вагонов
            const floor = far ? 0 : (groundY - it.y) / 50;
            s.flat = it.flat; s.mesh.visible = true;
            s.mesh.position.set(it.x / 50, floor + (up + 10) / 100 - .2, it.flat ? WALL_Z + .01 : far ? TRACK_Z + 2 : -1.9 + i * .004);
            const sc = it.top ? 160 : 75; s.mesh.scale.set(cw / sc, ch / sc, 1); if (it.top) s.mesh.position.y -= .2;
            s.mesh.material.depthTest = !it.top; s.mesh.renderOrder = it.top ? 10 : 0;
          });
          for (let i = list.length; i < w3.sprites.length; i++) w3.sprites[i].mesh.visible = false;
        } finally { w3Items = null; ctx = main; }
        if (w3.wall) w3.wall.material.map.needsUpdate = true;
      }
      function w3Init() {
        const r = new THREE.WebGLRenderer({ antialias: true }), el = r.domElement;
        el.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:none;pointer-events:none';
        document.getElementById('gameCanvas').after(el);
        r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
        const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1e293b);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x555b66, 1.1));
        const sun = new THREE.DirectionalLight(0xffffff, .5); sun.position.set(3, 9, 6); scene.add(sun);
        return { r, el, scene, cam: new THREE.PerspectiveCamera(70, 1, .1, 90) };
      }
      function w3Toggle() {
        w3On = !w3On;
        if (!w3On && document.pointerLockElement) document.exitPointerLock();
      }
      addEventListener('keydown', e => { if (e.code === 'KeyT' && !e.repeat) w3Toggle(); });
      window.w3Frame = function (groundY) {
        const here = W3_SCENES.includes(gameState.scene) && !b3Active && !b3Fail;
        if (!w3Btn) {
          w3Btn = document.createElement('button');
          w3Btn.style.cssText = 'position:fixed;left:12px;top:42%;z-index:24;padding:10px 16px;border-radius:12px;background:#0f172add;border:2px solid #fbbf24;color:#fff;font-weight:bold';
          w3Btn.onclick = () => { w3Btn.blur(); w3Toggle(); };
          document.body.append(w3Btn);
        }
        w3Btn.style.display = here && !gameState.modalOpen && !activeDialogue ? 'block' : 'none';
        w3Btn.textContent = w3On ? '2D' : '3D';
        const show = here && w3On && !seat && !kick && !watching;
        w3Active = show;
        if (!show) {
          if (w3Shown) { w3Shown = false; w3.el.style.display = 'none'; w3Scene = ''; if (!b3Active) { b3Buttons(false); crosshair(false); gameState.depth = 0; } }
          return;
        }
        try {
          if (!w3) w3 = w3Init();
          const now = performance.now(), dt = w3Last ? Math.min(.05, (now - w3Last) / 1000) : 0; w3Last = now;
          if (w3Scene !== gameState.scene) {
            w3Scene = gameState.scene;
            if (w3.world) {
              w3.scene.remove(w3.world);
              w3.world.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
            }
            w3Build(w3Scene); w3Grab = 0; const shop = w3Scene === 'workshop';
            gameState.depth = shop ? 150 : 125; gameState.heading = -Math.PI / 2; pitch = 0;
          }
          w3Shown = true; w3.el.style.display = 'block'; b3Buttons(true);
          const free = !activeDialogue && !gameState.modalOpen && !isTransitioning && !gameState.isPlayerChanging;
          if (!free && document.pointerLockElement) document.exitPointerLock();
          if (free) gameState.heading = (gameState.heading || 0) + look + (turnKeys.has('ArrowRight') - turnKeys.has('ArrowLeft')) * 2.6 * dt;
          look = 0;
          const h = gameState.heading, fwd = free ? b3Up - b3Down - jz : 0, side = free ? turnKeys.has('KeyD') - turnKeys.has('KeyA') + jx : 0;
          const power = Math.hypot(fwd, side);
          if (power > .1) {
            gameState.isSitting = false; w3Step += dt * 10;
            const sp = 5 * dt / Math.max(1, power), [x1, x2, z1, z2] = w3.bounds;
            const hit = (x, z) => w3.solids.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
            let x = gameState.playerX / 50, z = (gameState.depth || 0) / 50;
            const nx = Math.max(x1, Math.min(x2, x + (Math.cos(h) * fwd - Math.sin(h) * side) * sp));
            const nz = Math.max(z1, Math.min(z2, z + (Math.sin(h) * fwd + Math.cos(h) * side) * sp));
            if (!hit(nx, z)) x = nx;
            if (!hit(x, nz)) z = nz;
            gameState.playerX = x * 50; gameState.depth = z * 50;
          }
          gameState.facing = Math.cos(h) >= 0 ? 1 : -1;
          const { r, el, cam, scene } = w3;
          if (el.width !== Math.floor(innerWidth * r.getPixelRatio()) || el.height !== Math.floor(innerHeight * r.getPixelRatio())) r.setSize(innerWidth, innerHeight, false);
          cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
          const eye = (gameState.isSitting ? 1.15 : 1.65) + (power > .1 ? Math.sin(w3Step) * .035 : 0);
          const cx = gameState.playerX / 50, cz = (gameState.depth || 0) / 50;
          cam.position.set(cx, eye, cz); cam.lookAt(cx + Math.cos(h), eye + Math.tan(pitch), cz + Math.sin(h));
          if (now - w3Grab > 100) { w3Grab = now; w3Capture(groundY); }
          for (const s of w3.sprites) if (!s.flat) s.mesh.rotation.y = Math.atan2(cx - s.mesh.position.x, cz - s.mesh.position.z);
          crosshair(free);
          r.render(scene, cam);
        } catch (err) { console.error(err); w3On = false; }
      };

      // ----- модели кабинета мастера -----
      function w3Mesh(geo, color, x, y, z, parent, extra) {
        const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, emissive: new THREE.Color(color).multiplyScalar(.22), ...extra }));
        m.position.set(x, y, z); parent.add(m); return m;
      }
      const w3B = (p, c, x, y, z, w, h, d) => w3Mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z, p);
      const w3C = (p, c, x, y, z, r, h, r2 = r, extra) => w3Mesh(new THREE.CylinderGeometry(r, r2, h, 20), c, x, y, z, p, extra);
      const w3S = (p, c, x, y, z, r) => w3Mesh(new THREE.SphereGeometry(r, 20, 14), c, x, y, z, p);
      function w3Group(x, y, z, parent = w3.world) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
      function w3Rod(p, c, a, b, r) { // цилиндр между двумя точками: руки, ноги
        const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
        const m = w3C(p, c, 0, 0, 0, r, d.length()); m.position.copy(A).addScaledVector(d, .5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); w3S(p, c, ...b, r);
      }
      function w3Desk(x, pc) {
        const g = w3Group(x, 0, -1.9);
        w3B(g, 0x9a5b25, 0, .77, 0, 1.6, .06, .8);
        w3B(g, 0x5a2d0c, -.75, .37, 0, .06, .74, .72); w3B(g, 0x5a2d0c, .2, .37, 0, .04, .74, .72);
        w3B(g, 0x78350f, .48, .5, 0, .54, .48, .72); w3B(g, 0x5a2d0c, .75, .37, 0, .04, .74, .72);
        for (const y of [.38, .62]) { w3B(g, 0x8a4a1c, .48, y, .365, .48, .2, .02); w3B(g, 0xd1d5db, .48, y, .385, .16, .025, .02); }
        w3Solid(x - .8, x + .8, -2.45, -1.5);
        if (!pc) return;
        const m = w3Group(-.45, .8, -.05, g); m.rotation.y = .9;
        w3B(m, 0x1f2937, 0, .02, 0, .26, .03, .18); w3C(m, 0x374151, 0, .13, -.02, .025, .2);
        w3B(m, 0x111827, 0, .38, 0, .66, .42, .045);
        const c = w3Canvas(256, 160), k = c.getContext('2d');
        k.fillStyle = '#e0f2fe'; k.fillRect(0, 0, 256, 160); k.fillStyle = '#1d4ed8'; k.fillRect(0, 0, 256, 28);
        k.fillStyle = '#fff'; k.font = 'bold 18px sans-serif'; k.fillText('SAP · IW31', 10, 20);
        k.fillStyle = '#64748b'; for (let i = 0; i < 6; i++) { k.fillRect(12, 40 + i * 19, 60, 8); k.fillRect(84, 40 + i * 19, 150 - i * 12, 8); }
        w3Plane(c, .61, .37, m).position.set(0, .38, .025);
        const kb = w3Group(-.05, .81, .12, g); kb.rotation.y = 1.2;
        w3B(kb, 0x374151, 0, 0, 0, .46, .025, .17);
        for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) w3B(kb, 0xe5e7eb, -.2 + i * .044, .018, -.055 + j * .037, .035, .012, .028);
        const mouse = w3S(g, 0x1f2937, .03, .815, -.2, .045); mouse.scale.set(1.2, .5, .8);
        w3B(g, 0x111827, -.55, .24, -.1, .22, .46, .45); w3S(g, 0x22c55e, -.55, .4, .13, .015);
      }
      function w3Chair(x) {
        const g = w3Group(x, 0, -1.9);
        w3B(g, 0x334155, 0, .47, 0, .48, .09, .48); w3B(g, 0x334155, .25, .86, 0, .07, .52, .44);
        w3B(g, 0x1f2937, .25, .57, 0, .05, .2, .08); w3C(g, 0x94a3b8, 0, .27, 0, .035, .34);
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * .4, px = Math.cos(a) * .3, pz = Math.sin(a) * .3;
          w3Rod(g, 0x1f2937, [0, .11, 0], [px, .08, pz], .025); w3S(g, 0x0f172a, px, .05, pz, .05);
        }
      }
      function w3Mug(x, y, z) {
        const g = w3Group(x, y, z);
        w3C(g, 0xf8fafc, 0, .06, 0, .05, .12); w3C(g, 0x6b3f1d, 0, .121, 0, .04, .004);
        w3Mesh(new THREE.TorusGeometry(.035, .01, 8, 16), 0xf8fafc, .06, .06, 0, g);
        return g;
      }
      function w3Printer(x) {
        const g = w3Group(x, .8, -1.95);
        w3B(g, 0x475569, 0, .14, 0, .6, .28, .48); w3B(g, 0xe2e8f0, 0, .32, -.02, .56, .09, .44);
        w3B(g, 0x0f172a, -.06, .2, .245, .34, .035, .01); w3B(g, 0x38bdf8, .2, .375, .1, .1, .015, .08);
        w3S(g, 0x22c55e, .23, .12, .245, .015); w3B(g, 0x334155, -.06, .1, .28, .4, .025, .12);
        const paper = w3B(g, 0xffffff, -.06, .52, -.2, .34, .34, .012); paper.rotation.x = -.25;
        return paper;
      }
      function w3Kettle(x) {
        const g = w3Group(x, 0, -1.9);
        w3B(g, 0x6e3b23, 0, .74, 0, .8, .07, .55);
        for (const a of [-.35, .35]) for (const b of [-.22, .22]) w3B(g, 0x4a2a18, a, .35, b, .06, .7, .06);
        w3C(g, 0x1f2937, 0, .8, 0, .16, .05);
        const steel = [[0, 0], [.15, 0], [.165, .08], [.14, .24], [.1, .31], [0, .32]].map(p => new THREE.Vector2(...p));
        w3Mesh(new THREE.LatheGeometry(steel, 24), 0xcbd5e1, 0, .82, 0, g);
        w3S(g, 0x1f2937, 0, 1.16, 0, .035);
        w3Rod(g, 0xcbd5e1, [-.12, .98, 0], [-.26, 1.13, 0], .03);
        w3Mesh(new THREE.TorusGeometry(.1, .022, 10, 20, Math.PI), 0x1f2937, .14, .99, 0, g).rotation.z = -Math.PI / 2;
        const lamp = w3S(g, 0x475569, 0, .8, .16, .02);
        const steam = [0, 1, 2].map(() => w3Mesh(new THREE.SphereGeometry(.045, 10, 8), 0xffffff, -.28, 1.2, 0, g, { transparent: true, opacity: .4 }));
        w3Solid(x - .4, x + .4, -2.45, -1.6);
        return { lamp, steam };
      }
      function w3Cooler(x) {
        const g = w3Group(x, 0, -1.95), water = { transparent: true, opacity: .6 };
        w3C(g, 0x60a5fa, 0, .5, 0, .34, .96, .34, water);
        w3C(g, 0x60a5fa, 0, 1.06, 0, .11, .18, .34, water);
        for (const y of [.25, .75]) w3Mesh(new THREE.TorusGeometry(.345, .025, 8, 28), 0x3b82f6, 0, y, 0, g).rotation.x = Math.PI / 2;
        w3C(g, 0x3b82f6, 0, 1.2, 0, .14, .1); w3C(g, 0xd1d5db, 0, 1.39, 0, .13, .28); w3C(g, 0x3b82f6, 0, 1.6, 0, .08, .15, .13);
        w3Rod(g, 0x2563eb, [-.1, 1.42, 0], [-.3, 1.42, 0], .025); w3Rod(g, 0x2563eb, [-.3, 1.42, 0], [-.3, 1.32, 0], .025);
        w3B(g, 0xf8fafc, 0, .6, .345, .36, .2, .01);
        w3Solid(x - .35, x + .35, -2.45, -1.6);
      }
      // человек лицом вдоль +x; поза сидя или стоя
      function w3Man(sit) {
        const g = w3Group(0, 0, -1.9), skin = 0xf2c29f, robe = 0x4b5563, pants = 0x374151, hip = sit ? .58 : .9, legs = [];
        for (const z of [-.12, .12]) {
          const l = w3Group(0, hip, z, g), knee = sit ? [.42, 0, 0] : [0, -.42, 0], foot = sit ? [.46, -.48, 0] : [0, -.82, 0];
          w3Rod(l, pants, [0, 0, 0], knee, .095); w3Rod(l, pants, knee, foot, .075);
          w3B(l, 0x111827, foot[0] + .06, foot[1] - .03, 0, .27, .11, .15); legs.push(l);
        }
        const t = w3Group(0, hip, 0, g);
        w3C(t, robe, 0, .34, 0, .22, .6, .18).scale.x = .7;
        w3C(t, 0xdc2626, 0, .46, 0, .222, .07, .215).scale.x = .71;
        w3C(t, pants, 0, .03, 0, .185, .09).scale.x = .72;
        for (const z of [-.27, .27]) {
          const elbow = sit ? [.14, .26, z] : [.02, .24, z], hand = sit ? [.46, .26, z * .7] : [.08, -.04, z];
          w3Rod(t, robe, [0, .57, z * .85], elbow, .07); w3Rod(t, robe, elbow, hand, .058); w3S(t, skin, ...hand, .062);
        }
        w3C(t, skin, 0, .68, 0, .065, .1);
        w3S(t, skin, 0, .86, 0, .17);
        for (const z of [-.065, .065]) { w3S(t, 0xffffff, .148, .9, z, .032); w3S(t, 0x1f2937, .175, .9, z, .017); w3B(t, 0x6b4f3a, .16, .95, z, .02, .018, .07); w3S(t, skin, 0, .86, z * 2.6, .04); }
        w3S(t, 0xe8a988, .175, .84, 0, .032); w3B(t, 0x6b4f3a, .165, .8, 0, .025, .028, .12); w3B(t, 0x9f5f4f, .155, .76, 0, .02, .014, .07);
        w3Mesh(new THREE.SphereGeometry(.19, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0xf8fafc, 0, .94, 0, t);
        w3C(t, 0xf8fafc, .02, .945, 0, .215, .025);
        return { g, legs };
      }
      function w3Door(x) {
        const g = w3Group(x, 0, WALL_Z + .06);
        for (const s of [-.78, .78]) w3B(g, 0x451a03, s, 1.22, 0, .12, 2.44, .14);
        w3B(g, 0x451a03, 0, 2.48, 0, 1.68, .12, .14); w3B(g, 0x8b5a2b, 0, 1.21, 0, 1.44, 2.42, .08);
        for (const y of [.62, 1.75]) { w3B(g, 0x6e4420, 0, y, .045, 1, .8, .02); w3B(g, 0xa06a35, 0, y, .06, .84, .64, .02); }
        w3S(g, 0xfbbf24, .55, 1.15, .14, .055); w3B(g, 0xfbbf24, .45, 1.15, .14, .2, .035, .035);
      }
      function w3MasterRoom() {
        w3.bounds[2] = -.6; // не подходить вплотную: иначе не видно подсказку
        w3Door(ROOM_EXIT_X / 50);
        w3Desk(290 / 50, true); w3Chair(334 / 50 + .25); w3Desk(420 / 50, false); w3Desk(690 / 50, true); w3Chair(734 / 50 + .15);
        const paper = w3Printer(420 / 50), kt = w3Kettle(KETTLE_X / 50);
        w3Cooler(905 / 50);
        const myMug = w3Mug(256 / 50 + .35, .8, -1.65), hisMug = w3Mug(690 / 50 + .15, .8, -1.65), sitting = w3Man(true), standing = w3Man(false);
        w3Solid(734 / 50 - .2, 734 / 50 + .6, -2.45, -1.5);
        w3.anim = () => {
          const t = Date.now() / 1000, sit = master.state === 'sit', man = sit ? sitting : standing;
          sitting.g.visible = sit; standing.g.visible = !sit;
          man.g.position.x = master.x / 50 + (sit ? .15 : 0);
          man.g.rotation.y = master.facing < 0 ? Math.PI : 0;
          man.g.position.z = sit ? -1.9 : -1.6;
          if (!sit) standing.legs.forEach((l, i) => l.rotation.z = master.state === 'pour' ? 0 : Math.sin(t * 9 + i * Math.PI) * .4);
          paper.material.color.set(gameState.questStage === 2 ? 0xfef08a : 0xffffff);
          myMug.visible = mug.where === 'desk'; hisMug.visible = sit;
          const hot = kettle.state === 'heating' || kettle.state === 'done';
          kt.lamp.material.color.set(kettle.state === 'heating' ? 0xf97316 : 0x475569);
          kt.steam.forEach((p, i) => { const k = (t * .6 + i / 3) % 1; p.visible = hot; p.position.y = 1.16 + k * .4; p.scale.setScalar(.5 + k); });
        };
        w3.anim();
      }
