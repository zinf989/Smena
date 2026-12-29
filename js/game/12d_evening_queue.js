      // --- ВЕЧЕРНЯЯ ОЧЕРЕДЬ НА АВТОБУС ---
      // lane — сдвиг по глубине; sit — сидит на лавке остановки
      function makeEveningCrowd() {
        const worker = (jacketColor, helmetColor, extra) => ({ jacketColor, accentColor: '#cbd5e1', pantsColor: '#27303f', helmetColor, ...extra });
        const civil = (jacketColor, longHair) => worker(jacketColor, null, { isOffice: true, longHair });
        // [куда встать, lane, внешность, имя, сидит]
        const list = [
          [350, -4, { isBoss: true }, 'Евгений Викторович'],
          [92, 0, { jacketColor: '#7e22ce', accentColor: '#e9d5ff', pantsColor: '#1e293b', helmetColor: null, isOffice: true, longHair: '#4a2c14', glasses: true }, 'Экономист', true],
          [405, 9, worker('#365314', '#facc15')],
          [128, 0, worker('#7c2d12', '#475569'), null, true],
          [468, -6, { ...ZHENYA_LOOK }, 'Женя'],
          [535, 6, worker('#334155', '#fb923c')],
          [218, 0, civil('#0f766e', '#6b3f1d'), null, true],
          [610, -3, { jacketColor: '#166534', accentColor: '#fde047', pantsColor: '#1f2937', helmetColor: null, isOffice: true, mustache: true }, 'Кладовщик'],
          [680, 10, worker('#1e3a8a', '#b45309')],
          [252, 0, worker('#4b5563', '#1d4ed8'), null, true],
          [755, -5, { jacketColor: '#1d4ed8', accentColor: '#f59e0b', helmetColor: '#facc15', pantsColor: '#1e293b' }, 'Слесарь Саня'],
          [815, 3, { jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: '#fb923c', pantsColor: '#374151' }, 'Сварщик Олег'],
          [895, -6, worker('#581c87', '#f8fafc')],
          [965, 8, civil('#9f1239', '#1f2937')],
          [1050, -2, worker('#0f766e', '#facc15')],
          [1125, 7, civil('#475569', '#4a2c14')]
        ];
        // выходят из проходной по одному примерно каждые 2,4 с: за минуту все успевают собраться
        // домой все едут в гражданском: без касок и спецовок
        const casual = ['jacket', 'hoodie', 'sweater', 'coat'];
        const coats = ['#334155', '#7c2d12', '#14532d', '#1e3a8a', '#6b21a8', '#9f1239', '#475569', '#0f766e'];
        const plain = (look, i) => ({ ...look, workRobe: false, helmetColor: null, isOffice: true, casual: casual[i % 4],
          shortHair: look.longHair ? null : ['#3f2a1d', '#1f2937', '#6b4f3a', '#9ca3af'][i % 4],
          jacketColor: coats[i % 8], accentColor: '#cbd5e1', pantsColor: i % 3 ? '#1f2937' : '#334155' });
        return list.map(([spot, lane, look, name, sit], i) => ({
          spot, lane, look: plain(look, i), name, sit: !!sit, x: CP_STREET_DOOR_X, delay: 0.5 + i * 2.4 + Math.random(),
          speed: 85 + Math.random() * 25, walk: 0, facing: -1, alpha: 0, state: 'go'
        }));
      }

      function updateEveningCrowd(dt) {
        if (!bus.crowd) return;
        const boarding = bus.phase === 'unload';
        let order = 0;
        for (const p of bus.crowd) {
          if (p.state === 'done') continue;
          // автобус подошёл — по очереди идут к двери
          if (boarding && p.state !== 'board') { p.state = 'board'; p.delay = 0.5 + order++ * 0.35; p.sit = false; }
          if (p.delay > 0) { p.delay -= dt; continue; }
          if (p.state === 'wait') continue;
          p.alpha = Math.min(1, p.alpha + dt * 1.6);
          const target = p.state === 'board' ? EVE_DOOR_X : p.spot, d = target - p.x;
          if (Math.abs(d) > 2) {
            p.facing = Math.sign(d);
            const step = (p.state === 'board' ? 130 : p.speed) * dt;
            p.x += Math.sign(d) * Math.min(Math.abs(d), step);
            p.walk += step / 14;
          } else {
            p.walk = 0;
            if (p.state === 'go') { p.state = 'wait'; p.facing = p.spot > 700 ? -1 : 1; }
            else if ((p.alpha = p.alpha - dt * 5) <= 0) p.state = 'done';
          }
        }
      }

      const eveningBoarded = () => !bus.crowd || bus.crowd.every(p => p.state === 'done');
      // сколько людей уже стоит или сидит на остановке (для звука толпы)
      const eveningGathered = () => bus.crowd ? bus.crowd.filter(p => p.state === 'wait' || (p.state === 'board' && p.x < 1200)).length : 0;

      function drawEveningCrowd(g) {
        if (!bus.crowd) return;
        const here = bus.crowd.filter(p => p.alpha > 0 && p.state !== 'done').sort((a, b) => a.lane - b.lane);
        for (const p of here) {
          const sitting = p.sit && p.state === 'wait';
          ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
          drawCharacter(p.x, g + p.lane - (sitting ? 16 : 0), { ...p.look, facing: p.facing, walkPhase: p.walk, isCrouched: sitting });
          ctx.restore();
        }
        if (activeDialogue || isTransitioning || gameState.onBus) return;
        // имя — у ближайшего; с Женей в первый день Иванна ещё не знакома
        const dist = p => Math.abs(p.x - gameState.playerX);
        const near = here.filter(p => p.name && dist(p) < 40 && !(p.name === 'Женя' && workDay === 1)).sort((a, b) => dist(a) - dist(b))[0];
        if (near) drawNameTag(near.x, g + near.lane - 112, near.name, true);
      }
