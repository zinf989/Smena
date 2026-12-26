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
        if (!b3Active || gameState.modalOpen) return;
        drag = { id: e.pointerId, x: e.clientX };
        gameEl.setPointerCapture(e.pointerId);
        if (e.pointerType === 'mouse') {
          if (document.pointerLockElement) { if (weapon) attack(); else triggerAction(); }
          else try { const q = document.body.requestPointerLock(); if (q) q.catch(() => {}); } catch (_) {}
        }
      });
      gameEl.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id && !document.pointerLockElement) { look += (e.clientX - drag.x) * .007; drag.x = e.clientX; } });
      gameEl.addEventListener('pointerup', () => drag = null); gameEl.addEventListener('pointercancel', () => drag = null);
      addEventListener('mousemove', e => { if (b3Active && document.pointerLockElement) { look += e.movementX * .0025; pitch = Math.max(-.6, Math.min(.5, pitch - e.movementY * .0025)); } });
      addEventListener('mousedown', e => { if (b3Active && document.pointerLockElement === document.body && e.target === document.body) { if (weapon) attack(); else triggerAction(); } });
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
        if (!on) { if (b3) { b3.el.style.display = 'none'; b3.camX = null; b3Buttons(false); crosshair(false); b3Hud(false); b3.items.forEach(i => b3.scene.remove(i.g)); b3.items = []; pitch = 0; if (document.pointerLockElement) document.exitPointerLock(); } b3Active = false; lock = null; look = 0; gameState.depth = 0; zombies.forEach(z => z.d = 0); b3Last = 0; return; }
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

