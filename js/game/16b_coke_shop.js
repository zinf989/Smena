      // --- КОКСОВЫЙ ЦЕХ. ДСМ — двересъёмная машина (рисунок: drawDSM, управление: toggleDSM) ---
      const COKE_STEP = 130, COKE_FIRST = 960, COKE_DOORS = 45, COKE_TOP_NUM = 49;
      const COKE_WIDTH = COKE_FIRST + COKE_DOORS * COKE_STEP + 300;
      const COKE_WARN = 0.8, COKE_FIRE = 0.7, COKE_COOL = 1.5; // мигание, огонь, пауза двери после огня
      const COKE_HALF = COKE_STEP / 2; // огонь: своя дверь + половина промежутка с каждой стороны
      const DSM_START = 700, DSM_SPEED = 90; // DSM_START — передний край ДСМ
      const COKE_DROP = 230, DSM_SCALE = 1.13; // рельсы ДСМ ниже рампы на COKE_DROP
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

      function cokeReset() {
        // fire — только сейчас активные двери
        coke = { fire: new Map(), next: 1, dsm: DSM_START, moving: false, hit: 0, crush: 0, burn: 0, lives: 3, time: 0, cool: new Map() };
        gameState.playerX = 880; gameState.facing = 1; cameraX = 0;
      }

      // открывает 1, 2 или 3 соседние двери в кадре; long — долгое мигание, можно успеть пробежать
      function cokeOpenDoors() {
        const viewW = innerWidth * 820 / innerHeight, count = 1 + Math.floor(Math.random() * 3), starts = [];
        const free = i => {
          const x = COKE_FIRST + i * COKE_STEP;
          return i >= 0 && i < COKE_DOORS && x > cameraX + 30 && x < cameraX + viewW - 30 && !coke.fire.has(i) && !(coke.cool.get(i) > coke.time);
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
        dsmButton.style.display = here && !mmOpen ? 'block' : 'none';
        if (!here) { coke = null; return; }
        if (!coke) cokeReset();
        inspectorGrace = Math.max(inspectorGrace, 3);
        const label = coke.moving ? '1 · ДСМ: стоп' : '1 · ДСМ: поехали';
        if (dsmButton.textContent !== label) dsmButton.textContent = label;
        if (isTransitioning || gameState.modalOpen || activeDialogue) return;
        coke.time += dt; coke.hit -= dt; coke.crush -= dt; coke.burn -= dt;
        if (coke.moving) {
          coke.dsm = Math.min(COKE_WIDTH - 200, coke.dsm + DSM_SPEED * dt);
          if (coke.dsm >= COKE_WIDTH - 200) coke.moving = false;
          if (gameState.playerX < coke.dsm + 20) { cokeReset(); coke.crush = 2; return; }
        }
        gameState.playerX = Math.max(gameState.playerX, coke.dsm + 30); // сквозь ДСМ не пройти
        const x = gameState.playerX;
        coke.next -= dt;
        if (coke.next <= 0) { coke.next = 0.7 + Math.random() * 0.8; cokeOpenDoors(); }
        let burned = false;
        coke.fire.forEach((d, i) => {
          d.t += dt;
          const on = d.t >= d.warn && d.t < d.warn + COKE_FIRE;
          if (on && Math.abs(x - (COKE_FIRST + i * COKE_STEP)) <= COKE_HALF) burned = true;
          if (d.t >= d.warn + COKE_FIRE) { coke.fire.delete(i); coke.cool.set(i, coke.time + COKE_COOL); }
        });
        if (burned && coke.hit <= 0) {
          coke.hit = 1.3;
          if (--coke.lives <= 0) { cokeReset(); coke.burn = 2; }
        }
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
        for (let i = -8; i <= COKE_DOORS + 3; i++) {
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
        cokeRect(left, g - 500, w, 62, '#2b2624'); cokeRect(left, g - 500, w, 8, '#514a45'); // верх батареи
        cokeRect(left, g - 486, w, 24, '#4b4f54'); cokeRect(left, g - 484, w, 6, '#777d83'); // газопровод
        cokeRail(Math.floor(left / 36) * 36, g - 500, Math.ceil(w / 36) * 36 + 36);
        cokeRect(left, g - 30, w, 30, '#6d655d'); cokeRect(left, g - 30, w, 5, '#9a9086'); // уступ под дверями
        // верхний уровень: рампа обслуживания дверей
        cokeRect(left, g, w, 16, '#8b847b'); cokeRect(left, g, w, 4, '#b7b0a5');
        cokeRect(left, g + 16, w, COKE_DROP, '#6f665d'); cokeRect(left, g + 16, w, 12, '#3f3934'); // подпорная стена
        for (let x = Math.floor(left / 130) * 130; x < right; x += 130) {
          cokeRect(x, g + 28, 16, COKE_DROP - 28, '#59514a');
          cokeRect(x + 45, g + 80, 50, 36, '#342f2b');
        }
        cokeRect(left, g + 140, w, 7, '#b9932a'); cokeRect(left, g + 156, w, 5, '#4b4f54'); // трубы
        // нижний уровень: пол, шпалы и рельс ДСМ
        const f = g + COKE_DROP;
        cokeRect(left, f, w, 600, '#4a4540');
        for (let x = Math.floor(left / 44) * 44; x < right; x += 44) cokeRect(x, f + 10, 22, 16, '#2f251f');
        cokeRect(left, f, w, 10, '#9ca3af'); cokeRect(left, f, w, 3, '#e5e7eb');
      }

      // ДСМ: px — передний край, колёса стоят на рельсе g
      function drawDSM(px, g, t, moving) {
        const x = px - 520;
        [x + 60, x + 360].forEach(bx => { // ходовые тележки
          cokeBox(bx, g - 62, 120, 30, '#4b4743', '#6b665f', '#2e2b28', 18);
          [bx + 28, bx + 92].forEach(wx => {
            ctx.fillStyle = '#1c1a19'; ctx.beginPath(); ctx.arc(wx, g - 25, 25, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#8a8580'; ctx.beginPath(); ctx.arc(wx, g - 25, 10, 0, Math.PI * 2); ctx.fill();
            const a = moving ? t * 4 : 0;
            cokeLine('#8a8580', 4, wx - Math.cos(a) * 20, g - 25 - Math.sin(a) * 20, wx + Math.cos(a) * 20, g - 25 + Math.sin(a) * 20);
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
        for (let x = from; x < to; x += 60) cokeRect(x, g - 26, 4, 32, '#eab308');
        cokeRect(from, g - 28, to - from, 4, '#facc15');
        // ДСМ стоит колёсами на нижних рельсах, палуба — на уровне рампы
        const f = g + COKE_DROP;
        ctx.save(); ctx.translate(coke.dsm, f); ctx.scale(DSM_SCALE, DSM_SCALE); ctx.translate(-coke.dsm, -f);
        drawDSM(coke.dsm, f, coke.time, coke.moving);
        ctx.restore();
      }

      function drawCokeHud(cw, ch) {
        if (!coke) return;
        if (coke.hit > 0.9) cokeRect(0, 0, cw, ch, 'rgba(255,60,0,.25)');
        const msg = coke.crush > 0 ? 'ДСМ задавила!' : coke.burn > 0 ? 'Сгорела! Сначала' : coke.hit > 0.3 ? 'Горячо!' : '';
        ctx.save(); ctx.textAlign = 'center'; ctx.font = 'bold 18px Inter, sans-serif';
        ctx.fillText('❤️'.repeat(coke.lives), cw / 2, msg ? 78 : 36);
        if (!msg) { ctx.restore(); return; }
        cokeRect(cw / 2 - 110, 14, 220, 40, 'rgba(0,0,0,.75)');
        ctx.fillStyle = '#fde047'; ctx.fillText(msg, cw / 2, 40); ctx.restore();
      }
