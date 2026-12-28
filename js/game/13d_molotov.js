      // --- КОКТЕЙЛЬ МОЛОТОВА: бутылка, огонь, дым, пар, гарь (физика броска — в 13_workshop_shop.js) ---
      // time — горение относительно FIRE_SEC, dmg — урон, h — высота пламени, wind — сила ветра
      const MOLO_WEATHER = {
        sun:   { time: 1,    dmg: 1,    h: 1,    wind: 10, smoke: 7, steam: 0,  sparks: 16, drops: 0,  scorch: 30 },
        rain:  { time: 0.82, dmg: 0.95, h: 0.85, wind: 17, smoke: 5, steam: 3,  sparks: 11, drops: 0,  scorch: 28 },
        storm: { time: 0.62, dmg: 0.85, h: 0.58, wind: 38, smoke: 4, steam: 11, sparks: 8,  drops: 10, scorch: 20 }
      };
      const MOLO_SMOLDER = 2;                                   // сколько тлеет после пламени, с
      const MOLO_MAX = { smoke: 18, steam: 20, spark: 24, drop: 8 }; // предел частиц на один костёр
      const moloKind = scene => isOutdoor(scene) ? gameState.weather : 'sun'; // в помещении дождя нет
      const moloW = scene => MOLO_WEATHER[moloKind(scene)] || MOLO_WEATHER.sun;
      let moloTime = 0, scorches = [];

      const moloWind = (scene, t) => moloW(scene).wind * (Math.sin(t * 0.8) * 0.7 + Math.sin(t * 2.3 + 1) * 0.3
        + (moloKind(scene) === 'storm' ? Math.max(0, Math.sin(t * 5.1)) * Math.sin(t * 0.55) : 0));

      // мягкие круги рисуются один раз и потом только копируются (быстро даже на телефоне)
      function moloSprite(stops) {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        stops.forEach(([p, col]) => gr.addColorStop(p, col));
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
        return c;
      }
      let moloArtCache = null;
      const moloArt = () => moloArtCache || (moloArtCache = {
        glow:  moloSprite([[0, 'rgba(255,150,40,.85)'], [0.45, 'rgba(255,100,20,.32)'], [1, 'rgba(255,70,0,0)']]),
        core:  moloSprite([[0, 'rgba(255,255,235,1)'], [0.4, 'rgba(255,220,90,.75)'], [1, 'rgba(255,150,0,0)']]),
        smoke: moloSprite([[0, 'rgba(28,25,23,.8)'], [0.55, 'rgba(45,42,40,.45)'], [1, 'rgba(60,57,55,0)']]),
        steam: moloSprite([[0, 'rgba(241,245,249,.75)'], [0.55, 'rgba(203,213,225,.4)'], [1, 'rgba(203,213,225,0)']])
      });
      function moloBlob(img, x, y, w, h, alpha) {
        if (alpha <= 0) return;
        const before = ctx.globalAlpha;
        ctx.globalAlpha = before * Math.min(1, alpha);
        ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
        ctx.globalAlpha = before;
      }
      // один язык пламени: основание (x, y), ширина, высота, наклон вершины
      function moloTongue(x, y, w, h, lean) {
        ctx.beginPath(); ctx.moveTo(x - w, y);
        ctx.bezierCurveTo(x - w * 1.1, y - h * 0.35, x + lean * 0.3 - w * 0.2, y - h * 0.6, x + lean, y - h);
        ctx.bezierCurveTo(x + lean * 0.35 + w * 0.55, y - h * 0.6, x + w * 1.2, y - h * 0.3, x + w, y);
        ctx.fill();
      }

      // ---------- бутылка ----------
      function drawBottle() { // центр в (0,0), горлышко вверх
        const t = Date.now() / 1000, sway = Math.sin(t * 9) * 1.6 + Math.sin(t * 4.3);
        ctx.save();
        const body = () => {
          ctx.beginPath(); ctx.moveTo(-5.5, 9);
          ctx.lineTo(-5.5, -1); ctx.quadraticCurveTo(-5.5, -5, -2, -7);
          ctx.quadraticCurveTo(-1.6, -9.5, -1.5, -12.5); ctx.lineTo(2.5, -12.5);
          ctx.quadraticCurveTo(1.8, -9.5, 2.4, -7); ctx.quadraticCurveTo(5.5, -5, 5.5, -1);
          ctx.lineTo(5.5, 9); ctx.quadraticCurveTo(5.5, 11, 3, 11); ctx.lineTo(-3, 11);
          ctx.quadraticCurveTo(-5.5, 11, -5.5, 9); ctx.closePath();
        };
        body(); ctx.fillStyle = 'rgba(40,92,48,.82)'; ctx.fill();
        ctx.fillStyle = 'rgba(217,119,6,.85)';               // горючее внутри, уровень покачивается
        ctx.beginPath(); ctx.moveTo(-4.4, 1 + sway * 0.4); ctx.quadraticCurveTo(0, 0, 4.4, 1 - sway * 0.4);
        ctx.lineTo(4.4, 9); ctx.lineTo(-4.4, 9); ctx.fill();
        body(); ctx.strokeStyle = '#14361c'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-3.8, -2, 1.4, 11); ctx.fillRect(-0.7, -11, 0.9, 3);
        ctx.fillStyle = '#1f4d2a'; ctx.fillRect(-2.3, -13.5, 5.3, 1.8);
        // тряпка
        ctx.lineCap = 'round'; ctx.strokeStyle = '#d6d3c1'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(0.5, -12.5); ctx.quadraticCurveTo(1, -17, 3 + sway, -18); ctx.stroke();
        ctx.strokeStyle = '#a8a29e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(1, -13); ctx.quadraticCurveTo(-4, -12, -4.5 + sway * 0.5, -8); ctx.stroke();
        // дымок и пламя
        const fx = 3 + sway, fy = -19, art = moloArt();
        for (let i = 0; i < 3; i++) {
          const q = (t * 1.1 + i / 3) % 1;
          moloBlob(art.smoke, fx + Math.sin(q * 6 + i) * 3 - q * 4, fy - 8 - q * 16, 5 + q * 8, 5 + q * 8, 0.55 * (1 - q));
        }
        ctx.globalCompositeOperation = 'lighter';
        moloBlob(art.glow, fx, fy - 2, 30, 30, 0.6 + Math.sin(t * 23) * 0.12);
        ctx.fillStyle = '#f97316'; moloTongue(fx, fy + 2, 3.5, 10 + Math.sin(t * 19) * 2, Math.sin(t * 11) * 2.5);
        ctx.fillStyle = '#fde68a'; moloTongue(fx, fy + 2, 1.8, 5.5 + Math.sin(t * 27), Math.sin(t * 13));
        ctx.restore();
      }

      // бутылка в полёте: шлейф считается по пройденной траектории
      function moloFlight(o, groundY) {
        const at = k => [o.x0 + (o.x1 - o.x0) * k, groundY + (o.y0 - 88) + (o.y1 - o.y0 + 82) * k - Math.sin(k * Math.PI) * 55];
        const k = Math.min(1, o.t / THROW_SEC), art = moloArt();
        ctx.save();
        for (let i = 7; i >= 1; i--) {
          const q = k - i * 0.045;
          if (q < 0) continue;
          const [x, y] = at(q);
          moloBlob(art.smoke, x, y - 8 - i * 2.5, 8 + i * 2.6, 8 + i * 2.6, 0.6 * (1 - i / 8));
          ctx.globalCompositeOperation = 'lighter';
          moloBlob(art.glow, x, y - 6, 24 - i * 2.2, 24 - i * 2.2, 0.9 * (1 - i / 8));
          ctx.fillStyle = '#fcd34d'; ctx.fillRect(x + Math.sin(i * 7 + o.t * 40) * 6, y - 6 + Math.cos(i * 5 + o.t * 31) * 6, 1.6, 1.6);
          ctx.globalCompositeOperation = 'source-over';
        }
        const [x, y] = at(k);
        ctx.translate(x, y); ctx.rotate(k * 9 * (o.x1 >= o.x0 ? 1 : -1)); drawBottle();
        ctx.restore();
      }

      // ---------- разбитие и горение ----------
      function moloIgnite(o) {
        const r = WEAPONS.molotov.radius, rnd = (a, b) => a + Math.random() * (b - a);
        o.state = 'fire'; o.t = 0; o.dur = FIRE_SEC * moloW(o.scene).time;
        o.parts = { smoke: [], steam: [], spark: [], drop: [] }; o.acc = { smoke: 0, steam: 0, spark: 0, drop: 0 };
        o.shards = Array.from({ length: 6 + Math.floor(Math.random() * 5) }, () =>
          ({ x: 0, y: -4, vx: rnd(-170, 170), vy: rnd(-260, -80), a: rnd(0, 6), s: rnd(2, 4.5) }));
        o.splash = Array.from({ length: 12 }, () => ({ x: 0, y: -4, vx: rnd(-200, 200), vy: rnd(-220, -40) }));
        scorches.push({ scene: o.scene, x: o.x1, y: o.y1, r: r * 0.95, age: 0, life: 1,
          edge: Array.from({ length: 22 }, () => rnd(0.7, 1.12)), soot: Array.from({ length: 16 }, () => [rnd(-1.15, 1.15), rnd(-1, 1), rnd(1, 3.5)]) });
        if (scorches.length > 12) scorches.shift();
        sfxMolotovBreak(o.x1);
      }

      function moloStep(o, dt) { // состояния 'fire' и 'smolder'
        const w = moloW(o.scene), r = WEAPONS.molotov.radius, wind = moloWind(o.scene, moloTime);
        const burning = o.state === 'fire', fade = burning ? 1 : Math.max(0, 1 - o.t / MOLO_SMOLDER);
        const wet = moloKind(o.scene) !== 'sun', rx = () => o.x1 + (Math.random() - 0.5) * r * 1.6;
        const rates = {
          smoke: w.smoke * (burning ? 1 : 0.6 * fade),
          steam: burning ? w.steam : wet ? 14 * fade : 0,
          spark: burning ? w.sparks : 2 * fade,
          drop: burning ? w.drops : 0
        };
        const make = {
          smoke: () => ({ x: rx(), y: -30 * w.h - Math.random() * 20, vx: 0, vy: -28 - Math.random() * 20, t: 0, life: 1.6 + Math.random() * 0.8, s: 14 + Math.random() * 10 }),
          steam: () => ({ x: rx(), y: -10 - Math.random() * 30, vx: 0, vy: -45 - Math.random() * 30, t: 0, life: 0.9 + Math.random() * 0.6, s: 12 + Math.random() * 10 }),
          spark: () => ({ x: rx(), y: -12, vx: (Math.random() - 0.5) * 40, vy: -70 - Math.random() * 80, t: 0, life: (wet ? 0.4 : 0.9) + Math.random() * 0.5 }),
          drop:  () => ({ x: rx(), y: -Math.random() * 14, vx: 0, vy: 0, t: 0, life: 0.14 })
        };
        for (const key in o.parts) {
          o.acc[key] += rates[key] * dt;
          while (o.acc[key] >= 1) { o.acc[key]--; if (o.parts[key].length < MOLO_MAX[key]) o.parts[key].push(make[key]()); }
          o.parts[key] = o.parts[key].filter(p => {
            p.t += dt;
            if (key !== 'drop') { p.vx += (wind * 1.6 - p.vx) * Math.min(1, dt * 2); p.x += p.vx * dt; p.y += p.vy * dt; }
            return p.t < p.life;
          });
        }
        for (const list of [o.shards, o.splash]) for (const b of list) {
          b.vy += 800 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.a !== undefined) b.a += b.vx * dt * 0.1;
          if (b.y > 0) { b.y = 0; b.vy *= -0.3; b.vx *= 0.55; }
        }
      }

      function moloScorchStep(dt) {
        for (const s of scorches) {
          s.age += dt;
          s.life -= dt / moloW(s.scene).scorch;
        }
        scorches = scorches.filter(s => s.life > 0);
      }

      // слой под персонажами: гарь и горящая лужа
      function drawFireGround(groundY) {
        drawCraters(groundY);
        for (const s of scorches) {
          if (s.scene !== gameState.scene) continue;
          const y = groundY + s.y, grow = Math.min(1, s.age * 4), a = Math.min(1, s.life * 3);
          const oval = (k, color) => {
            ctx.fillStyle = color; ctx.beginPath();
            s.edge.forEach((e, i) => {
              const q = i / s.edge.length * Math.PI * 2, x = s.x + Math.cos(q) * s.r * e * k * grow, yy = y + 2 + Math.sin(q) * 10 * e * k * grow;
              if (i) ctx.lineTo(x, yy); else ctx.moveTo(x, yy);
            });
            ctx.closePath(); ctx.fill();
          };
          oval(1, 'rgba(12,10,9,' + 0.55 * a + ')'); oval(0.62, 'rgba(0,0,0,' + 0.6 * a + ')');
          ctx.fillStyle = 'rgba(10,8,7,' + 0.6 * a + ')';
          s.soot.forEach(([dx, dy, size]) => ctx.fillRect(s.x + dx * s.r, y + 2 + dy * 9, size * 1.6, size * 0.7));
        }
        for (const o of throws) {
          if (o.scene !== gameState.scene || (o.state !== 'fire' && o.state !== 'smolder')) continue;
          const y = groundY + o.y1, r = WEAPONS.molotov.radius * Math.min(1, (o.state === 'fire' ? o.t : 1) * 7 + 0.25);
          const a = o.state === 'fire' ? 1 : Math.max(0, 1 - o.t / MOLO_SMOLDER);
          ctx.fillStyle = 'rgba(20,14,8,' + 0.7 * a + ')';
          ctx.beginPath(); ctx.ellipse(o.x1, y + 2, r, 9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(251,146,60,' + 0.5 * a + ')'; ctx.lineWidth = 1.5;   // маслянистый отблеск
          for (let i = 0; i < 3; i++) {
            ctx.beginPath(); ctx.ellipse(o.x1 + Math.sin(moloTime * 2 + i * 2.1) * r * 0.4, y + 2 + (i - 1) * 4, r * 0.35, 2, 0, 0.3, 2.6); ctx.stroke();
          }
        }
      }

      function moloEmbers(o, y, alpha) {
        const r = WEAPONS.molotov.radius;
        for (let i = 0; i < 12; i++) {
          ctx.fillStyle = Math.sin(moloTime * 7 + i * 2.7) > 0 ? '#fb923c' : '#b91c1c';
          ctx.globalAlpha = alpha;
          ctx.fillRect(o.x1 + ((i * 47) % 100 / 50 - 1) * r * 0.85, y - 1 + (i * 13) % 7 - 3, 3, 2);
        }
        ctx.globalAlpha = 1;
      }

      function drawFire(o, groundY) { // пламя, свечение, частицы — поверх персонажей
        const y = groundY + o.y1, w = moloW(o.scene), art = moloArt(), r = WEAPONS.molotov.radius;
        const burning = o.state === 'fire', wind = moloWind(o.scene, moloTime);
        // сила пламени: быстрый разгорается, в конце плавно садится
        const power = burning ? Math.min(1, o.t * 8 + 0.3) * Math.min(1, 0.25 + (o.dur - o.t) * 0.9) : 0;
        const tail = burning ? 1 : Math.max(0, 1 - o.t / MOLO_SMOLDER);
        ctx.save();
        const flicker = 0.85 + Math.sin(moloTime * 17) * 0.08 + Math.sin(moloTime * 29) * 0.07;
        ctx.globalCompositeOperation = 'lighter';
        moloBlob(art.glow, o.x1, y - 28, r * 4.2, r * 2.7, (power || tail * 0.2) * 0.55 * flicker);
        moloBlob(art.glow, o.x1, y + 4, r * 3.2, 46, (power || tail * 0.2) * 0.6 * flicker); // отсвет на мокром асфальте
        ctx.globalCompositeOperation = 'source-over';
        o.parts.smoke.forEach(p => {
          const q = p.t / p.life, s = p.s * (1 + q * 2.2);
          moloBlob(art.smoke, p.x, y + p.y, s, s, Math.min(1, q * 5) * (1 - q) * 0.85);
        });
        if (burning) {
          const maxH = 78 * w.h * power, grad = ctx.createLinearGradient(0, y, 0, y - maxH - 6);
          grad.addColorStop(0, '#fde047'); grad.addColorStop(0.35, '#f97316'); grad.addColorStop(0.75, 'rgba(220,38,38,.75)'); grad.addColorStop(1, 'rgba(127,29,29,0)');
          const n = 11, storm = moloKind(o.scene) === 'storm';
          const layer = (size, width, shift) => {
            for (let i = 0; i < n; i++) {
              const x = o.x1 + ((i + 0.5 + shift) / n * 2 - 1) * r * 0.95, edge = 1 - Math.abs(x - o.x1) / r * 0.55;
              const wave = 0.65 + 0.25 * Math.sin(moloTime * (7 + i % 4) + i * 2.3 + shift * 9) + 0.15 * Math.sin(moloTime * 13 + i * 5.1);
              const torn = storm ? Math.sin(moloTime * 19 + i * 3.3) * 9 : 0;
              moloTongue(x, y + 3, width, maxH * edge * wave * size, wind * (storm ? 0.9 : 0.6) * size + Math.sin(moloTime * 6 + i) * 6 + torn);
            }
          };
          ctx.fillStyle = grad; ctx.globalAlpha = 0.85; layer(1, r / 8, 0);
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; layer(0.62, r / 11, 0.45);
          ctx.fillStyle = '#fef3c7'; ctx.globalAlpha = 0.45; layer(0.25, r / 16, 0.2);
          ctx.globalAlpha = 1;
          for (let i = 0; i < 6; i++) moloBlob(art.core, o.x1 + (i / 5 - 0.5) * r * 1.4, y, 46, 20, power * (0.6 + 0.3 * Math.sin(moloTime * 21 + i * 4)));
          ctx.globalCompositeOperation = 'source-over';
        }
        moloEmbers(o, y, burning ? 0.8 : tail);
        ctx.globalCompositeOperation = 'lighter';
        o.parts.spark.forEach(p => {
          ctx.globalAlpha = 1 - p.t / p.life; ctx.fillStyle = '#fde68a'; ctx.fillRect(p.x, y + p.y, 1.8, 1.8);
        });
        ctx.globalAlpha = 1;
        o.parts.drop.forEach(p => { // капля ударила в горящую лужу
          const q = p.t / p.life;
          moloBlob(art.core, p.x, y + p.y, 8 + q * 14, 6 + q * 8, 1 - q);
        });
        ctx.globalCompositeOperation = 'source-over';
        o.parts.steam.forEach(p => {
          const q = p.t / p.life, s = p.s * (1 + q * 2);
          moloBlob(art.steam, p.x, y + p.y, s, s, Math.min(1, q * 4) * (1 - q) * 0.8);
        });
        if (burning && o.t < 1.3) { // осколки и горящие брызги
          ctx.globalAlpha = Math.min(1, (1.3 - o.t) * 3);
          o.shards.forEach(b => {
            ctx.save(); ctx.translate(o.x1 + b.x, y + b.y); ctx.rotate(b.a);
            ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.moveTo(-b.s, 1); ctx.lineTo(0, -b.s); ctx.lineTo(b.s, b.s * 0.6); ctx.fill();
            ctx.restore();
          });
          ctx.globalCompositeOperation = 'lighter';
          o.splash.forEach(b => moloBlob(art.core, o.x1 + b.x, y + b.y, 11, 11, 1));
          ctx.globalAlpha = 1;
          if (o.t < 0.05) moloBlob(art.core, o.x1, y - 18, r * 3.4, r * 2.4, 1); // вспышка
        }
        ctx.restore();
      }

      // ---------- зомби в огне и обугливание ----------
      function moloMix(hex, to, k) {
        const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
        return '#' + [16, 8, 0].map(s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k).toString(16).padStart(2, '0')).join('');
      }
      function moloSoot(z) { // внешность с копотью; пересчитывается только при смене ступени
        const L = zaLook(z), step = z.charred ? 9 : Math.round((z.burnLevel || 0) * 8);
        if (!step) return L;
        if (z.sootStep === step && z.sootLook) return z.sootLook;
        const k = step === 9 ? 1 : step / 8 * 0.75;
        z.sootStep = step;
        return z.sootLook = Object.assign({}, L, {
          skin: moloMix(L.skin, '#24201d', k), jacket: moloMix(L.jacket, '#141211', k), pants: moloMix(L.pants, '#0e0d0c', k),
          helmet: moloMix(L.helmet, '#2e2b29', k), hair: moloMix(L.hair, '#0c0a09', k),
          pupils: step < 7 && L.pupils, blood: step < 7 && L.blood
        });
      }
      const zombieGone = z => z.charred ? 3 : 1.5; // обугленный лежит дольше

      function burnZombie(z, dt) {
        z.burn -= dt;
        damageZombie(z, z.burnDps * moloW(z.scene || gameState.scene).dmg * dt, true);
      }

      // огонь, дым и угольки на теле (x, y — ноги зомби)
      function moloZombieFx(z, x, y, o) {
        const alive = z.hp > 0, onFire = alive && z.burn > 0, smoulder = !alive && z.charred && z.dead < 2.4;
        if (!onFire && !smoulder) return;
        const art = moloArt(), t = Date.now() / 1000 + zaLook(z).off, scene = z.scene || gameState.scene;
        const wet = moloKind(scene) !== 'sun', lean = moloWind(scene, moloTime) * 0.25;
        const base = y - (o.air || 0), fall = alive ? 0 : Math.min(1, z.dead * 3);
        const spot = i => alive ? [x + ((i * 17) % 22 - 11), base - 16 - (i * 23) % 62]
          : [x - o.dir * fall * (8 + i * 12), base - 7 - (i * 5) % 10];
        ctx.save();
        for (let i = 0; i < 3; i++) {
          const q = (t * 0.8 + i / 3) % 1, [sx, sy] = spot(i + 2);
          moloBlob(wet && i % 2 ? art.steam : art.smoke, sx + lean * q * 3, sy - q * 46, 10 + q * 22, 10 + q * 22, 0.7 * (1 - q) * (alive ? 1 : Math.min(1, 2.4 - z.dead)));
        }
        ctx.globalCompositeOperation = 'lighter';
        if (onFire) {
          moloBlob(art.glow, x, base - 40, 74, 100, 0.45);
          for (let i = 0; i < 5; i++) {
            const [fx, fy] = spot(i), h = (13 + Math.sin(t * 14 + i * 2) * 5) * moloW(scene).h;
            ctx.fillStyle = 'rgba(234,88,12,.8)'; moloTongue(fx, fy + 4, 5, h, lean + Math.sin(t * 9 + i) * 3);
            ctx.fillStyle = 'rgba(253,224,71,.75)'; moloTongue(fx, fy + 4, 2.4, h * 0.55, lean * 0.5);
          }
        } else {
          ctx.fillStyle = '#f97316';
          for (let i = 0; i < 5; i++) {
            const [ex, ey] = spot(i);
            ctx.globalAlpha = Math.max(0, Math.min(1, 2.4 - z.dead)) * (0.5 + 0.5 * Math.sin(t * 9 + i * 3));
            ctx.fillRect(ex, ey, 2, 2);
          }
        }
        ctx.restore();
      }

      // --- БРОСОК (общий для гранаты и коктейля) ---
      const THROW_ANIM = 0.6, THROW_AT = 0.55; // длительность движения и момент, когда предмет уходит из руки
      let throwAnim = null;                    // { kind, scene, t, released }
      // кадры: [доля времени, рука x, рука y, наклон корпуса] (минус — назад, за спину)
      const THROW_KEYS = [[0, 13, -43, 0], [0.35, -25, -82, -0.24], [0.46, -10, -98, -0.1], [0.55, 22, -88, 0.16], [0.65, 32, -60, 0.3], [1, 13, -43, 0]];
      function throwPose() {
        if (!throwAnim) return { hx: 13, hy: -43, lean: 0, p: 0 };
        const p = Math.min(1, throwAnim.t / THROW_ANIM);
        let i = 1; while (i < THROW_KEYS.length - 1 && THROW_KEYS[i][0] < p) i++;
        const a = THROW_KEYS[i - 1], b = THROW_KEYS[i];
        let q = Math.max(0, Math.min(1, (p - a[0]) / (b[0] - a[0])));
        if (i !== 3 && i !== 4) q = q * q * (3 - 2 * q); // замах и возврат плавные, сам бросок резкий
        const v = j => a[j] + (b[j] - a[j]) * q;
        return { hx: v(1), hy: v(2), lean: v(3), p };
      }
      // поворот корпуса вокруг пояса (плечи чуть сжимаются — разворот)
      function torsoTwist(lean) {
        if (!lean) return;
        ctx.translate(0, -30); ctx.rotate(lean); ctx.scale(1 - Math.abs(lean) * 0.45, 1); ctx.translate(0, 30);
      }
      const throwArmBehind = () => !!throwAnim && throwAnim.t / THROW_ANIM > 0.12 && throwAnim.t / THROW_ANIM < 0.44;

      // --- ГРАНАТА: спрайт и физика ---
      const NADE_G = 1500, NADE_STEP = 1 / 120;
      function drawGrenade() { // центр в (0,0), запал вверх
        ctx.save();
        const g = ctx.createRadialGradient(-2, -2, 1, 0, 1, 8);
        g.addColorStop(0, '#8aa63a'); g.addColorStop(0.55, '#4d6422'); g.addColorStop(1, '#1f2a0e');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 1, 6, 7.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#141b09'; ctx.lineWidth = 1; ctx.stroke();
        ctx.beginPath(); // насечки-рёбра
        ctx.moveTo(-5.8, -1.5); ctx.quadraticCurveTo(0, 0.2, 5.8, -1.5); ctx.moveTo(-5.8, 3.5); ctx.quadraticCurveTo(0, 5.4, 5.8, 3.5);
        ctx.moveTo(-2.3, -6); ctx.quadraticCurveTo(-3.4, 1, -2.3, 8); ctx.moveTo(2.3, -6); ctx.quadraticCurveTo(3.4, 1, 2.3, 8); ctx.stroke();
        ctx.fillStyle = '#64748b'; ctx.fillRect(-3, -9.5, 6, 3.6);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-2, -11, 4, 1.8); ctx.fillRect(-3, -9.5, 6, 1);
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(1, -10.5); ctx.lineTo(6, -8); ctx.lineTo(6.8, 2); ctx.stroke(); // скоба
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(-4.2, -10.5, 2.4, 0, Math.PI * 2); ctx.stroke(); // кольцо
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-2.8, -2, 1, 2.4, 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      // общий шаг для гранаты, камней и обломков; h — высота относительно пола (вверх — минус)
      function bodyStep(b, dt, rest, maxBounce, onHit) {
        b.vy += NADE_G * dt; b.vx *= Math.exp(-0.25 * dt);
        b.x += b.vx * dt; b.h += b.vy * dt; b.a += b.spin * dt;
        if (b.h < 0) return;
        b.h = 0;
        if (b.vy > 70 && b.bounces < maxBounce) {
          b.bounces++; if (onHit) onHit(b);
          b.vy = -b.vy * rest; b.vx *= 0.62; b.spin *= 0.5;
        } else { // катится и останавливается
          b.vy = 0; b.vx *= Math.exp(-7 * dt); b.spin = b.vx / 6;
        }
      }
      function grenadeLaunch(o) { // скорости подбираются так, чтобы к взрыву граната докатилась ровно до цели
        const H = 88 + (o.y1 - o.y0), T = H > 150 ? 0.6 : 0.5;
        const n = { x: 0, h: -H, vx: 1, vy: (H - NADE_G * T * T / 2) / T, a: 0, spin: 14, bounces: 0 };
        const probe = { ...n };
        for (let i = Math.round((THROW_SEC + FUSE_SEC) / NADE_STEP); i > 0; i--) bodyStep(probe, NADE_STEP, 0.38, 2);
        n.vx = (o.x1 - o.x0) / probe.x; n.spin = (n.vx >= 0 ? 1 : -1) * 16; n.acc = 0; n.age = 0;
        o.n = n;
      }
      function grenadeStep(o, dt) {
        const n = o.n; n.acc += dt; n.age += dt;
        while (n.acc >= NADE_STEP) { n.acc -= NADE_STEP; bodyStep(n, NADE_STEP, 0.38, 2, b => sfxGrenadeBounce(o.x0 + b.x, b.bounces)); }
      }
      function grenadeDraw(o, groundY) {
        const n = o.n, x = o.x0 + n.x, floor = groundY + o.y1, high = Math.min(1, -n.h / 200);
        ctx.fillStyle = 'rgba(0,0,0,' + 0.35 * (1 - high) + ')';
        ctx.beginPath(); ctx.ellipse(x, floor + 1, 7 - high * 3, 2.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.translate(x, floor + n.h - 7); ctx.rotate(n.a); drawGrenade();
        const left = THROW_SEC + FUSE_SEC - n.age; // искра у запала мигает всё чаще
        if (Math.sin(n.age * (24 + (1 - left) * 45)) > -0.2) {
          ctx.globalCompositeOperation = 'lighter';
          moloBlob(moloArt().glow, 0, -11, 18, 18, 0.95); moloBlob(moloArt().core, 0, -11, 7, 7, 1);
        }
        ctx.restore();
      }

      // --- ВЗРЫВ, ВОРОНКА, КАМНИ, ОБЛОМКИ ---
      let blasts = [], craters = [], rubble = [], gibs = [], shake = { t: 0, amp: 0 };
      const RUBBLE_MAX = 60, GIB_MAX = 24, CRATER_MAX = 8;
      const CRATER_LIFE = { sun: 45, rain: 28, storm: 18 };
      const frand = (a, b) => a + Math.random() * (b - a);

      function craterArt(r) { // рисуется один раз, потом только копируется
        const cv = document.createElement('canvas'); cv.width = 240; cv.height = 72;
        const c = cv.getContext('2d'); c.translate(120, 36);
        const K = Math.min(1.15, r / 95);
        c.scale(K, K);
        // гарь с неровными краями
        c.save(); c.scale(1, 0.26);
        const soot = c.createRadialGradient(0, 0, 8, 0, 0, 100);
        soot.addColorStop(0, 'rgba(0,0,0,.9)'); soot.addColorStop(0.55, 'rgba(12,9,8,.65)'); soot.addColorStop(1, 'rgba(12,9,8,0)');
        c.fillStyle = soot; c.beginPath(); c.arc(0, 0, 100, 0, Math.PI * 2); c.fill();
        c.restore();
        c.fillStyle = 'rgba(10,8,7,.55)';
        for (let i = 0; i < 40; i++) { const a = frand(0, 6.28), d = frand(40, 98); c.fillRect(Math.cos(a) * d, Math.sin(a) * d * 0.25, frand(2, 7), frand(1, 2.5)); }
        // трещины
        c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = 1.3;
        for (let i = 0; i < 9; i++) {
          const a = i / 9 * 6.28 + frand(-0.3, 0.3);
          c.beginPath(); c.moveTo(Math.cos(a) * 30, Math.sin(a) * 8);
          for (let d = 48; d < frand(70, 112); d += 18) c.lineTo(Math.cos(a) * d + frand(-6, 6), Math.sin(a) * d * 0.26 + frand(-3, 3));
          c.stroke();
        }
        const ring = (rx, ry, jag) => Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.28, k = frand(1 - jag, 1 + jag); return [Math.cos(a) * rx * k, Math.sin(a) * ry * k]; });
        const poly = (pts, color) => { c.fillStyle = color; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
        poly(ring(44, 12, 0.22), '#6b6560');                    // сколотый край
        poly(ring(36, 9.5, 0.2), '#2b2420');                    // стенки воронки
        poly(ring(25, 6, 0.18).map(([x, y]) => [x, y + 1.5]), '#070505'); // дно
        // приподнятые куски покрытия по краю
        for (let i = 0; i < 9; i++) {
          const a = i / 9 * 6.28 + frand(-0.25, 0.25), x = Math.cos(a) * 43, y = Math.sin(a) * 11.5, w = frand(7, 14), up = frand(3, 8);
          poly([[x - w / 2, y + 2], [x - w * 0.3, y - up], [x + w * 0.45, y - up * 0.6], [x + w / 2, y + 2]], '#474b52');
          poly([[x - w * 0.3, y - up], [x + w * 0.45, y - up * 0.6], [x + w * 0.3, y - up * 0.6 + 2], [x - w * 0.25, y - up + 2]], '#8b919a');
        }
        return cv;
      }

      // gore — убитые взрывом вплотную, им отрывает конечности
      function grenadeBlast(o, gore) {
        const r = WEAPONS.grenade.radius;
        blasts.push({ scene: o.scene, x: o.x1, y: o.y1, r, t: 0,
          fire: Array.from({ length: 11 }, () => ({ dx: frand(-0.5, 0.5), dy: frand(-0.75, 0), s: frand(0.6, 1.15), d: frand(0, 0.08) })),
          smoke: Array.from({ length: 12 }, () => ({ dx: frand(-0.55, 0.55), dy: frand(-0.5, 0), vy: frand(35, 90), s: frand(0.55, 1), d: frand(0.05, 0.3) })) });
        if (blasts.length > 4) blasts.shift();
        craters.push({ scene: o.scene, x: o.x1, y: o.y1, life: 1, art: craterArt(r) });
        if (craters.length > CRATER_MAX) craters.shift();
        const count = 14 + Math.floor(Math.random() * 6);
        for (let i = 0; i < count; i++) {
          const s = i < 4 ? frand(4.5, 7) : frand(1.8, 4);
          rubble.push({ scene: o.scene, floor: o.y1 + frand(-2, 8), x: o.x1 + frand(-20, 20), h: -2, vx: frand(-300, 300), vy: frand(-620, -200), a: frand(0, 6), spin: frand(-14, 14), bounces: 0, t: 0, s,
            color: ['#3f434a', '#585d66', '#2a2c30', '#77716a'][i % 4], shape: Array.from({ length: 5 }, (_, k) => frand(0.6, 1.2)) });
        }
        rubble.splice(0, Math.max(0, rubble.length - RUBBLE_MAX));
        gore.forEach(z => {
          const L = zaLook(z), dir = z.x >= o.x1 ? 1 : -1, legToo = Math.random() < 0.6;
          z.lost = { arm: true, leg: legToo };
          const floor = o.y1 + (o.scene === 'coke' && z.s !== undefined ? (z.s - o.s) * 3 : 0);
          const parts = [Math.random() < 0.5 ? 'arm' : 'forearm', 'rag'];
          if (legToo) parts.push('leg');
          parts.forEach(type => gibs.push({ scene: o.scene, floor, type, x: z.x, h: type === 'leg' ? -20 : -55, vx: dir * frand(70, 260), vy: frand(-520, -260), a: frand(0, 6), spin: frand(-11, 11), bounces: 0, t: 0,
            cloth: type === 'leg' ? L.pants : L.jacket, skin: L.skin, marks: [] }));
        });
        gibs.splice(0, Math.max(0, gibs.length - GIB_MAX));
        const dist = Math.abs(o.x1 - gameState.playerX);
        shake = { t: 0.45, amp: 11 * Math.max(0.25, 1 - dist / 800) };
        sfxGrenadeBoom(o.x1);
        if (gore.length) sfxGore(o.x1);
      }

      function blastStep(dt) {
        shake.t = Math.max(0, shake.t - dt);
        blasts.forEach(b => { b.t += dt; });
        blasts = blasts.filter(b => b.t < 2.4);
        craters.forEach(c => { c.life -= dt / CRATER_LIFE[moloKind(c.scene)]; });
        craters = craters.filter(c => c.life > 0);
        const move = (p, rest, max, onHit) => { p.t += dt; if (p.h < 0 || p.vy || Math.abs(p.vx) > 3) bodyStep(p, dt, rest, max, onHit); };
        rubble.forEach(p => move(p, 0.4, 3));
        rubble = rubble.filter(p => p.t < 7);
        gibs.forEach(p => move(p, 0.3, 2, b => { if (b.marks.length < 3) b.marks.push({ x: b.x, w: frand(5, 10) }); }));
        gibs = gibs.filter(p => p.t < 6);
      }
      function blastShake() {
        if (!shake.t) return [0, 0];
        const k = shake.amp * shake.t / 0.45, t = performance.now() / 1000;
        return [Math.sin(t * 91) * k, Math.sin(t * 117 + 1) * k];
      }

      function drawCraters(groundY) {
        for (const c of craters) {
          if (c.scene !== gameState.scene) continue;
          ctx.globalAlpha = Math.min(1, c.life * 2.5);
          ctx.drawImage(c.art, c.x - 120, groundY + c.y + 4 - 36);
          ctx.globalAlpha = 1;
        }
      }
      function drawGib(p) {
        const line = (color, w, pts) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); };
        const dot = (color, x, y, r) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
        if (p.type === 'arm' || p.type === 'forearm') {
          if (p.type === 'arm') line(p.cloth, 7, [[-13, -3], [0, 1], [8, -1]]); else line(p.cloth, 6, [[-3, 0], [7, -1]]);
          line(p.skin, 4, [[9, -1], [14, -1]]); line(p.skin, 1.5, [[14, -1], [18, -4]]); line(p.skin, 1.5, [[14, 0], [18, 2]]);
          dot('#6b1414', p.type === 'arm' ? -14 : -4, p.type === 'arm' ? -3 : 0, 3.4);
        } else if (p.type === 'leg') {
          line(p.cloth, 9, [[-13, -2], [0, 0], [12, -1]]);
          ctx.fillStyle = '#15171c'; ctx.fillRect(11, -7, 6, 11);
          dot('#6b1414', -14, -2, 4.4); dot('#d6c7b0', -15, -2, 1.5);
        } else { // клок робы со светоотражающей полосой
          ctx.fillStyle = p.cloth; ctx.beginPath(); ctx.moveTo(-9, -5); ctx.lineTo(2, -7); ctx.lineTo(10, -2); ctx.lineTo(4, 1); ctx.lineTo(7, 6); ctx.lineTo(-3, 3); ctx.lineTo(-8, 6); ctx.fill();
          line('rgba(208,214,160,.75)', 2.5, [[-7, 0], [5, -2]]);
        }
      }
      function drawBlasts(groundY) {
        const art = moloArt();
        ctx.save();
        for (const p of gibs) {
          if (p.scene !== gameState.scene) continue;
          const floor = groundY + p.floor;
          ctx.globalAlpha = Math.max(0, Math.min(1, 6 - p.t));
          ctx.fillStyle = 'rgba(110,18,18,.6)'; // следы там, где ударился
          p.marks.forEach(m => { ctx.beginPath(); ctx.ellipse(m.x, floor + 2, m.w, 2.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(m.x + m.w + 2, floor + 1, 2, 1.5); });
          ctx.save(); ctx.translate(p.x, floor + p.h - 3); ctx.rotate(p.a); drawGib(p); ctx.restore();
          if (p.h < -8 && p.t < 0.8) { ctx.fillStyle = '#7f1d1d'; for (let i = 1; i <= 3; i++) ctx.fillRect(p.x - p.vx * i * 0.016, floor + p.h - p.vy * i * 0.016, 2.5, 2.5); }
        }
        for (const p of rubble) {
          if (p.scene !== gameState.scene) continue;
          ctx.globalAlpha = Math.max(0, Math.min(1, 7 - p.t));
          ctx.save(); ctx.translate(p.x, groundY + p.floor + p.h - p.s * 0.5); ctx.rotate(p.a); ctx.fillStyle = p.color; ctx.beginPath();
          p.shape.forEach((k, i) => { const a = i * 1.2566, x = Math.cos(a) * p.s * k, y = Math.sin(a) * p.s * k; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
          ctx.fill(); ctx.restore();
        }
        ctx.globalAlpha = 1;
        for (const b of blasts) {
          if (b.scene !== gameState.scene) continue;
          const y = groundY + b.y, r = b.r, t = b.t;
          ctx.globalCompositeOperation = 'source-over';
          for (const s of b.smoke) { // тёмное облако поднимается вверх
            const q = (t - s.d) / (2.3 - s.d);
            if (q <= 0 || q >= 1) continue;
            const size = r * s.s * (0.55 + q * 1.3);
            moloBlob(art.smoke, b.x + s.dx * r * (1 + q), y - 14 + s.dy * r - s.vy * (t - s.d), size, size, Math.min(1, q * 7) * (1 - q) * 1.1);
          }
          ctx.globalCompositeOperation = 'lighter';
          if (t < 0.4) moloBlob(art.glow, b.x, y - 30, r * 7, r * 4.5, (1 - t / 0.4) * 0.75); // подсветка окружения
          if (t < 0.6) {
            for (const f of b.fire) {
              const q = (t - f.d) / 0.5;
              if (q <= 0 || q >= 1) continue;
              const grow = 1 - Math.pow(1 - q, 3), size = r * f.s * (0.35 + grow * 0.8);
              const x = b.x + f.dx * r * 1.7 * grow, fy = y - 16 + f.dy * r * grow - q * 22;
              moloBlob(art.glow, x, fy, size * 1.5, size * 1.5, 1 - q);
              moloBlob(art.core, x, fy, size * 0.8, size * 0.8, 1 - q * 1.6);
              ctx.fillStyle = 'rgba(249,115,22,' + 0.6 * (1 - q) + ')';
              moloTongue(x, fy + size * 0.2, size * 0.16, size * (0.75 - q * 0.3), f.dx * 40);
            }
          }
          if (t < 0.07) moloBlob(art.core, b.x, y - 24, r * 4, r * 3, 1); // вспышка
          if (t < 0.3) { // ударная волна
            const q = t / 0.3, R = r * (0.2 + 1.25 * q);
            ctx.strokeStyle = 'rgba(255,240,215,' + (1 - q) * 0.8 + ')'; ctx.lineWidth = 7 * (1 - q) + 1;
            ctx.beginPath(); ctx.arc(b.x, y - 20, R, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(b.x, y + 2, R * 1.15, R * 0.17, 0, 0, Math.PI * 2); ctx.stroke();
          }
          if (t < 0.9) { // искры
            ctx.fillStyle = '#fde68a'; ctx.globalAlpha = 1 - t / 0.9;
            for (let i = 0; i < 18; i++) {
              const a = Math.PI + (i + 0.5) / 18 * Math.PI, v = 170 + (i * 67) % 230;
              ctx.fillRect(b.x + Math.cos(a) * v * t, y - 12 + Math.sin(a) * v * t + 420 * t * t, 2.4, 2.4);
            }
            ctx.globalAlpha = 1;
          }
        }
        ctx.restore();
      }
