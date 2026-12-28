      // --- ВНЕШНИЙ ВИД ЗОМБИ: только отрисовка (цех, ЖДЦ, коксовая батарея, крыша) ---
      const ZA_SKIN = ['#86a873', '#b9bfa6', '#8d9db3', '#9aab7e'];
      const ZA_JACKET = ['#474b52', '#46566a', '#5a4638', '#4d5b45'];
      const ZA_PANTS = ['#33363d', '#313c4a', '#3d322a', '#2f3326'];
      const ZA_HELMET = ['#7f2a22', '#b0662f', '#a8912f', '#cfcdc2'];

      function zaLook(z) { // постоянная внешность по случайному «зерну»
        if (z.art) return z.art;
        const seed = Math.random() * 1000;
        const r = n => { const v = Math.sin(seed + n * 12.9898) * 43758.5453; return v - Math.floor(v); };
        const pick = (list, n) => list[Math.floor(r(n) * list.length)];
        const hat = r(5); // <.18 без каски, <.4 сдвинута набок
        return z.art = {
          skin: pick(ZA_SKIN, 1), jacket: pick(ZA_JACKET, 2), pants: pick(ZA_PANTS, 3), helmet: pick(ZA_HELMET, 4),
          bare: hat < 0.18, tilt: hat < 0.4 ? (r(6) < 0.5 ? -0.38 : 0.3) : 0, crack: r(7) < 0.3,
          size: 0.9 + r(8) * 0.2, stoop: 0.04 + r(9) * 0.28, speed: 0.8 + r(10) * 0.4, off: r(11) * 6.28,
          limp: 0.2 + r(12) * 0.5, oneArm: r(13) < 0.55, pupils: r(14) < 0.65, blood: r(15) < 0.7,
          tool: r(16) < 0.25 ? Math.floor(r(17) * 3) + 1 : 0, hair: r(18) < 0.5 ? '#2b2118' : '#4a3b2a', dirt: r(19)
        };
      }
      function zaLine(color, w, pts) {
        ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
        ctx.stroke();
      }
      function zaDot(color, x, y, rx, ry = rx, rot = 0) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); }
      function zaBox(color, x, y, w, h) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

      function zaArm(L, jacket, sx, sy, hx, hy, tool, dark) {
        const ex = (sx + hx) / 2 - 2, ey = (sy + hy) / 2 + 5; // локоть
        zaLine(jacket, 7.5, [sx, sy, ex, ey]);
        zaLine(jacket, 6, [ex, ey, hx - (hx - ex) * 0.18, hy - (hy - ey) * 0.18]);
        if (dark) zaLine('rgba(0,0,0,.3)', 6, [sx, sy, ex, ey]);
        if (tool === 1) zaLine('#78716c', 4, [hx - 3, hy + 5, hx + 14, hy - 15]);                          // обломок трубы
        else if (tool === 2) { zaLine('#94a3b8', 3.5, [hx - 2, hy + 3, hx + 12, hy - 11]); zaLine('#94a3b8', 3, [hx + 9, hy - 15, hx + 12, hy - 11, hx + 17, hy - 12]); } // ключ
        else if (tool === 3) zaLine('#8a4b2a', 2.5, [hx - 4, hy + 7, hx + 8, hy - 6, hx + 12, hy - 20]);    // арматура
        zaDot(L.skin, hx, hy, 3.8);
        zaLine(L.skin, 1.6, [hx + 1, hy, hx + 6, hy + 2]);
      }

      function zaHead(L, woman, open) { // центр головы в (0,0)
        if (woman) { zaDot('#1c1917', -5, 4, 9, 14, 0.15); }
        zaDot(L.skin, 0, 0, 10, 11);
        zaDot('rgba(0,0,0,.18)', -4, 3, 5, 7);
        zaDot('#161a14', 2.5, -2, 2.8, 2.5); zaDot('#161a14', 8, -2, 2, 2.3);
        if (L.pupils) { zaBox('#c9d67a', 2.5, -2.5, 1.6, 1.6); zaBox('#c9d67a', 7.6, -2.5, 1.4, 1.4); }
        zaDot('#1f0d0d', 6, 5.5, 3, 1.6 + open * 2.2, 0.15);
        zaBox('#d6d3c4', 5, 4.2 - open, 1.4, 1.4);
        if (L.blood) { zaDot('#5f1212', 5, 9, 3, 1.8); zaBox('#5f1212', 7, 9, 1.4, 4); zaBox('rgba(95,18,18,.8)', 1, 7, 2, 2); }
        if (L.bare) { // растрёпанные волосы
          zaDot(L.hair, -2, -7, 10, 6, -0.15);
          for (let i = 0; i < 5; i++) zaLine(L.hair, 2, [-8 + i * 3.6, -9, -11 + i * 4.3, -15 - (i % 2) * 3]);
          return;
        }
        ctx.save(); ctx.translate(0, -5); ctx.rotate(L.tilt);
        ctx.fillStyle = L.helmet; ctx.beginPath(); ctx.arc(0, 0, 12, Math.PI, 0); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.arc(0, 0, 12, Math.PI, Math.PI * 1.35); ctx.lineTo(0, 0); ctx.fill();
        zaBox(L.helmet, -13, -1.5, 27, 3); zaBox(L.helmet, 10, -0.5, 8, 2.5);       // поля и козырёк
        zaBox('rgba(0,0,0,.35)', -13, 1.5, 27, 1.2);
        zaLine('rgba(255,255,255,.35)', 2, [2, -9.5, 7, -7]);                       // блик
        zaBox('rgba(30,20,10,.4)', -7, -6, 4, 3);
        if (L.crack) zaLine('#1c1917', 1.2, [-1, -12, 2, -8, -1, -5, 2, -1]);
        ctx.restore();
      }

      // o: dir, phase, moving, chase, hit, alpha, dead, air, atk {type, t, rec}, eat (время грызни)
      function zaDraw(z, x, y, o) {
        const L = moloSoot(z), now = Date.now() / 1000 + L.off, air = o.air || 0;
        const eat = o.eat !== undefined, ph = o.phase * L.speed + L.off;
        ctx.save(); ctx.translate(x, y);
        if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
        const ms = performance.now();
        if (ms < z.blinkUntil && Math.floor(ms / 70) % 2 === 0) ctx.globalAlpha *= 0.25; // получил урон
        zaDot('rgba(0,0,0,.33)', 0, 0, (eat ? 26 : 19) * L.size, 4.5);
        ctx.translate(0, -air); ctx.scale(o.dir, 1);
        if (o.dead) ctx.rotate(-Math.min(1, o.dead * 3) * 1.55);
        ctx.scale(L.size, L.size);

        const jacket = o.hit && !z.charred && !o.dead ? '#fecaca' : L.jacket;
        let hipX = 0, hipY = -32, lean = L.stoop + (o.moving ? Math.sin(ph) * 0.07 : Math.sin(now * 1.3) * 0.04);
        // руки в координатах корпуса (плечо в 0,-30)
        const j = o.moving ? 1.8 : 0.6;
        let front = [o.chase ? 27 : 17, (o.chase ? -29 : -14) + Math.sin(ph * 1.3) * j * 2 + Math.sin(now * 17) * 0.6];
        let back = L.oneArm || !o.chase ? [3 + Math.sin(ph) * 4, -3] : [22, -23 - Math.sin(ph * 1.3) * j * 2];
        let headX = 2, headY = -44, headR = 0.08 + Math.sin(ph * 0.5) * 0.08, open = 0.4, bite = 0;
        const twitch = Math.sin(now * 2.3) * Math.sin(now * 3.7);
        if (twitch > 0.72) { headR += Math.sin(now * 45) * 0.22; front[1] += Math.sin(now * 38) * 2; }

        if (eat) {
          const t = o.eat * L.speed + L.off;
          bite = Math.pow(Math.max(0, Math.sin(t * 7.3) * Math.sin(t * 2.9 + 1) + Math.sin(t * 13) * 0.3), 1.5);
          hipX = -6; hipY = -19;
          lean = 0.95 + L.stoop * 0.6 + Math.sin(t * 1.7) * 0.13 + bite * 0.14;
          const local = (wx, wy) => { // точка на земле -> координаты корпуса
            const dx = wx - hipX, dy = wy - hipY, c = Math.cos(lean), s = Math.sin(lean);
            return [dx * c + dy * s, -dx * s + dy * c];
          };
          front = local(31 + Math.sin(t * 4.1) * 7, -9 - Math.max(0, Math.sin(t * 5.3)) * 9);
          back = local(21 + Math.sin(t * 3.3 + 2) * 7, -6 - Math.max(0, Math.sin(t * 4.4 + 3)) * 7);
          headX = 4 + bite * 6; headY = -40 - bite * 2; headR = 0.15 - lean * 0.45 + bite * 0.5 + Math.sin(t * 23) * 0.06 * bite;
          open = 1 - Math.min(1, bite);
        } else if (o.atk) {
          const a = o.atk, strike = a.rec > 0 ? a.rec : Math.max(0, (a.t - 0.7) / 0.3), wind = a.rec > 0 ? 0 : Math.min(1, a.t / 0.7) * (1 - strike);
          const mix = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
          open = 1;
          if (a.type === 0) {        // двумя руками сверху вниз
            front = mix(mix(front, [-4, -58], wind), [33, -10], strike); back = mix(mix(back, [-10, -54], wind), [27, -6], strike);
            lean += -0.3 * wind + 0.45 * strike; hipX = -4 * wind + 9 * strike;
          } else if (a.type === 1) { // хватающий выпад одной рукой
            front = mix(mix(front, [-8, -24], wind), [43, -29], strike); back = mix(back, [-9, -14], strike);
            lean += -0.14 * wind + 0.26 * strike; hipX = -3 * wind + 11 * strike;
          } else {                   // удар плечом и головой
            front = mix(front, [-6, -10], Math.max(wind, strike)); back = mix(back, [-12, -12], Math.max(wind, strike));
            lean += -0.32 * wind + 0.7 * strike; hipX = -7 * wind + 17 * strike; headX += 6 * strike; headR += 0.3 * strike;
          }
          if (a.rec > 0) hipX += Math.sin(now * 95) * 3.5 * a.rec; // отдача удара
        }

        // ноги: одна хромает и волочится
        const sw = o.moving ? Math.sin(ph) * 9 : 0, lift = o.moving ? Math.max(0, Math.cos(ph)) * 4 : 0;
        const bob = o.moving && !eat ? Math.abs(Math.cos(ph)) * 1.6 + Math.max(0, -Math.sin(ph)) * L.limp * 4 : 0;
        hipY += bob;
        const legs = eat ? [[-2, -3, -20, -4], [14, -3, -4, -3]]
          : [[-5 - sw * L.limp * 0.5, -17, -6 - sw * L.limp, -3], [5 + sw * 0.6, -18 - lift * 0.5, 6 + sw, -3 - lift]];
        legs.forEach(([kx, ky, fx, fy], i) => {
          if (i && z.lost && z.lost.leg) { zaLine(L.pants, 9, [hipX, hipY, hipX * 0.4 + kx * 0.6, hipY * 0.7]); zaDot('#6b1414', hipX * 0.4 + kx * 0.6, hipY * 0.7, 4.5, 4); return; }
          zaLine(L.pants, 9, [hipX, hipY, hipX * 0.4 + kx, ky, fx, fy]);
          if (!i) zaLine('rgba(0,0,0,.3)', 9, [hipX, hipY, hipX * 0.4 + kx, ky, fx, fy]);
          zaBox('#15171c', fx - 4, fy - 1, 12, 4.5);
        });

        ctx.save(); ctx.translate(hipX, hipY); ctx.rotate(lean);
        zaArm(L, jacket, -5, -29, back[0], back[1], 0, true);
        // куртка с рваным низом
        ctx.fillStyle = jacket; ctx.beginPath();
        [[-12, -33], [-7, -36], [9, -36], [14, -30], [12, 2], [8, -2], [5, 5], [1, 0], [-3, 4], [-7, -1], [-10, 3], [-12, -2]].forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
        ctx.fill();
        zaBox('rgba(0,0,0,.24)', -12, -32, 8, 30);
        zaLine('rgba(0,0,0,.45)', 1.2, [3, -33, 3, -3]);
        zaLine('#23262c', 3.5, [-7, -35, 2, -30, 10, -36]);                                  // воротник
        ctx.save(); ctx.globalAlpha *= 1 - (z.burnLevel || 0) * 0.85;                      // полосы коптятся
        zaBox('rgba(208,214,160,.8)', -12, -17, 9, 3); zaBox('rgba(208,214,160,.55)', -1, -17, 6, 3); zaBox('rgba(208,214,160,.8)', 7, -17, 6, 3); // светоотражатель
        zaBox('rgba(208,214,160,.45)', -11, -10, 23, 1.6);
        ctx.restore();
        if (z.charred) { zaLine('#4b4643', 1.6, [-9, -31, -11, -6]); zaLine('#3f3a37', 1.4, [8, -33, 11, -12]); } // серые блики
        zaDot('rgba(12,10,8,.55)', -5 + L.dirt * 9, -25 + L.dirt * 6, 4.5, 3.5);              // сажа
        zaDot('rgba(140,70,25,.6)', 6 - L.dirt * 10, -7, 4, 2.6, 0.5);                        // ржавчина
        if (L.blood) zaDot('rgba(95,18,18,.75)', 6, -28, 2.5, 4);
        ctx.save(); ctx.translate(headX, headY); ctx.rotate(headR); zaHead(L, z.woman, open); ctx.restore();
        if (z.lost && z.lost.arm) { zaLine(jacket, 7, [6, -30, 11, -24]); zaDot('#6b1414', 12, -23, 4, 4); } // оторвана взрывом
        else zaArm(L, jacket, 6, -30, front[0], front[1], eat ? 0 : L.tool, false);
        ctx.restore();
        ctx.restore();
        moloZombieFx(z, x, y, o);
      }

      // атака: выбор приёма на каждый новый удар (wind: 0.45 -> 0, потом короткая отдача)
      function zaAttack(z, wind, total, cd, cdFull) {
        const L = zaLook(z);
        if (wind > 0 && !(wind <= z.lastWind)) z.atkType = L.stoop > 0.2 && Math.random() < 0.5 ? 2 : Math.floor(Math.random() * (L.stoop > 0.2 ? 3 : 2));
        z.lastWind = wind > 0 ? wind : 0;
        if (wind > 0) return { type: z.atkType, t: 1 - wind / total, rec: 0 };
        if (z.atkType !== undefined && cd > cdFull - 0.3) return { type: z.atkType, t: 1, rec: (cd - cdFull + 0.3) / 0.3 };
      }
