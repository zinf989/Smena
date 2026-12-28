      // --- ИКОНКИ ОРУЖИЯ, РЮКЗАК И 3D-ОСМОТР ---
      const BACKPACK_SLOTS = 12; // временно для теста; вернуть 6

      function weaponIcon(id) {
        const art = {
          hammer: '<path d="M14 40 30 18" stroke="#b7791f" stroke-width="5"/><path d="M22 9l18 13-5 7-18-13z" fill="#cbd5e1"/>',
          wrench: '<path d="M12 40 31 19" stroke="#cbd5e1" stroke-width="7"/><path d="M27 17a10 10 0 0 1 12-12l-6 7 4 5 8-4a10 10 0 0 1-12 12z" fill="#cbd5e1"/><circle cx="13" cy="39" r="2" fill="#0f172a"/>',
          grinder: '<circle cx="24" cy="31" r="13" fill="#cbd5e1" stroke="#64748b" stroke-width="3" stroke-dasharray="3 2"/><circle cx="24" cy="31" r="3" fill="#0f172a"/><path d="M11 30V20q13-12 26 0v5H24z" fill="#dc2626"/><path d="M24 17 36 6h8" stroke="#94a3b8" stroke-width="4" fill="none"/>',
          sledge: '<path d="M10 43 30 17" stroke="#b7791f" stroke-width="5"/><path d="M22 4l23 17-8 11-23-17z" fill="#64748b" stroke="#cbd5e1" stroke-width="2"/>',
          grenade: '<ellipse cx="23" cy="29" rx="12" ry="14" fill="#4d7c0f"/><path d="M12 25h22M12 34h22M23 16v27" stroke="#1a2e05" stroke-width="2"/><path d="M18 10h10v7H18z" fill="#94a3b8"/><path d="M28 12q9 0 9 16" stroke="#cbd5e1" stroke-width="3" fill="none"/><circle cx="14" cy="11" r="4" fill="none" stroke="#fbbf24" stroke-width="2"/>',
          molotov: '<path d="M20 14h8v8l6 7v15H14V29l6-7z" fill="#3f9d6a"/><path d="M15 33h18v10H15z" fill="#d97706"/><path d="M21 10h6v6h-6z" fill="#e7e5e4"/><path d="M24 11q-9-5 1-11-1 5 5 6 0 5-6 5z" fill="#fb923c"/>',
          shotgun: '<path d="M18 25 44 9M20 29 46 13" stroke="#94a3b8" stroke-width="3.5"/><path d="M3 38 17 24l8 6-6 5-4-1-7 10z" fill="#92501f"/><path d="M20 30q0 7-6 4" stroke="#cbd5e1" stroke-width="2" fill="none"/>'
        };
        return '<svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">' + (art[id] || '') + '</svg>';
      }

      // кнопка «Осмотреть» есть только у предметов, для которых лежит pictures/models/<id>.glb
      const modelUrl = id => 'pictures/models/' + id + '.glb';
      const modelKnown = {};
      const hasModel = id => modelKnown[id] ||= fetch(modelUrl(id), { method: 'HEAD', cache: 'no-cache' }).then(r => r.ok).catch(() => false);
      const inspectBtn = document.createElement('button');
      inspectBtn.type = 'button'; inspectBtn.textContent = 'Осмотреть';
      inspectBtn.style.cssText = 'width:100%;min-height:44px;margin-top:10px;border-radius:9px;background:#38bdf8;color:#08223a;font-weight:800';
      let inspectPick = null;
      function pickForInspect(item) { // item = { id, name, icon } или null
        inspectPick = item; inspectBtn.remove();
        inventoryDialog.querySelectorAll('[data-item]').forEach(s => { s.style.borderColor = item && s.dataset.item === item.id ? '#fbbf24' : ''; });
        if (item) hasModel(item.id).then(ok => { if (ok && inspectPick === item) inventoryDialog.querySelector('.inventory-panel').appendChild(inspectBtn); });
      }
      inspectBtn.addEventListener('click', e => { e.stopPropagation(); openInspect(inspectPick); });

      function renderJobItems() {
        phoneSlot.style.visibility = inDrawer('phone') ? 'hidden' : '';
        const gridEl = inventoryDialog.querySelector('.inventory-grid');
        gridEl.style.gridTemplateColumns = 'repeat(' + (BACKPACK_SLOTS > 6 ? 4 : 3) + ',minmax(0,1fr))';
        gridEl.querySelectorAll('span.inventory-slot').forEach(s => s.remove());
        const weapons = [...(hammerFrom !== null || cheats.arsenal ? ['hammer'] : []), ...owned];
        const items = [
          ...canteenItems().map(i => ({ name: i[1], icon: i[0] })),
          ...ownedItems().filter(i => i[0] !== 'phone' && !inDrawer(i[0])).map(i => ({ id: i[0], name: i[2], icon: i[1] })),
          ...weapons.map(id => ({ id, name: WEAPONS[id].name, icon: weaponIcon(id), svg: true }))];
        for (let i = 0; i < BACKPACK_SLOTS - 1; i++) {
          const item = items[i], slot = document.createElement('span');
          slot.className = 'inventory-slot'; slot.setAttribute('aria-label', item ? item.name : 'Пустой слот');
          if (item) {
            slot.innerHTML = '<span style="width:70%;height:62%;margin-bottom:12px;display:grid;place-items:center;font-size:22px">' + item.icon + '</span><span class="inventory-slot-label">' + item.name + '</span>';
            if (item.id) {
              slot.dataset.item = item.id; slot.tabIndex = 0; slot.style.cursor = 'pointer';
              slot.onclick = () => { selectPhone(false); pickForInspect(item); };
              slot.onkeydown = e => { if (e.key === 'Enter') slot.onclick(); };
            }
          }
          gridEl.appendChild(slot);
        }
        pickForInspect(null);
      }

      let gltfReady = null;
      const loadGltf = () => gltfReady ||= new Promise((ok, fail) => {
        const s = document.createElement('script'); s.src = 'js/GLTFLoader.js';
        s.onload = ok; s.onerror = () => { gltfReady = null; s.remove(); fail(); };
        document.head.appendChild(s);
      });

      function openInspect(item) {
        if (!item) return;
        const box = document.createElement('dialog');
        box.style.cssText = 'width:min(560px,94vw);height:min(420px,92dvh);margin:auto;padding:0;border:2px solid #38bdf8;border-radius:14px;background:#101b2d;color:#f8fafc;overflow:hidden';
        box.innerHTML = '<div data-stage style="position:absolute;inset:0;display:grid;place-items:center;touch-action:none;cursor:grab;font-size:80px"><div style="width:40%">' + item.icon + '</div></div>' +
          '<b style="position:absolute;left:14px;top:14px;pointer-events:none">' + item.name + '</b>' +
          '<button type="button" style="position:absolute;right:8px;top:8px;width:44px;height:44px;border-radius:10px;background:#334155">✕</button>';
        document.body.appendChild(box); box.showModal();
        const stage = box.querySelector('[data-stage]');
        let renderer = null, closed = false;
        box.querySelector('button').onclick = () => box.close();
        box.addEventListener('close', () => {
          closed = true;
          if (renderer) { renderer.dispose(); renderer.forceContextLoss(); }
          box.remove();
        });
        loadGltf().then(() => new window.GLTFLoader().load(modelUrl(item.id), gltf => {
          if (closed) return;
          const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, box.clientWidth / box.clientHeight, 0.01, 100);
          const pivot = new THREE.Group(), model = gltf.scene;
          const bounds = new THREE.Box3().setFromObject(model), size = bounds.getSize(new THREE.Vector3()).length() || 1;
          model.position.sub(bounds.getCenter(new THREE.Vector3()));
          pivot.add(model); pivot.scale.setScalar(2 / size); scene.add(pivot);
          const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(2, 3, 4);
          scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 2), sun);
          cam.position.z = 4;
          renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
          renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(box.clientWidth, box.clientHeight);
          stage.replaceChildren(renderer.domElement);
          const draw = () => renderer.render(scene, cam);
          let last = null;
          stage.onpointerdown = e => { last = [e.clientX, e.clientY]; stage.setPointerCapture(e.pointerId); };
          stage.onpointerup = stage.onpointercancel = () => { last = null; };
          stage.onpointermove = e => {
            if (!last) return;
            pivot.rotation.y += (e.clientX - last[0]) * 0.012;
            pivot.rotation.x = Math.max(-1.3, Math.min(1.3, pivot.rotation.x + (e.clientY - last[1]) * 0.012));
            last = [e.clientX, e.clientY]; draw();
          };
          stage.onwheel = e => { e.preventDefault(); cam.position.z = Math.max(2, Math.min(7, cam.position.z + Math.sign(e.deltaY) * 0.3)); draw(); };
          draw();
        }, undefined, () => {})).catch(() => {}); // не загрузилось — остаётся 2D-иконка
      }
