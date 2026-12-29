      // --- ОБСТАНОВКА ЦЕХА ---
      const SLING_RULES = [
        'Перед подъёмом проверь стропы, крюки и бирку с грузоподъёмностью. Повреждённые стропы не применять.',
        'Масса груза не должна превышать грузоподъёмность стропа и крана.',
        'Угол между ветвями стропа не более 90°. Под острые кромки клади подкладки.',
        'Сначала приподними груз на 200–300 мм и убедись, что он закреплён надёжно.',
        'Не стой под грузом и не перемещай его над людьми. Сигналы крановщику подаёт один стропальщик.'
      ];
      function drawFactoryWindows(groundY) {
        // верх кадра камеры: на низком экране окна опускаются и сжимаются, чтобы влезть над вагонами
        const viewTop = groundY - groundY / sceneZoom('workshop', innerWidth, innerHeight);
        const y = Math.max(groundY - 330, viewTop + 14), h = Math.min(100, groundY - 142 - y);
        if (h < 30) return;
        for (let x = 80; x < WORKSHOP_WIDTH - 200; x += 290) {
          const w = 180;
          ctx.fillStyle = '#475569'; ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
          ctx.fillStyle = '#93c5fd'; ctx.fillRect(x, y, w, h); rainPane(x, y, w, h);
          ctx.strokeStyle = '#475569'; ctx.lineWidth = 3; ctx.beginPath();
          for (let i = 1; i < 6; i++) { ctx.moveTo(x + i * 30, y); ctx.lineTo(x + i * 30, y + h); }
          for (let i = 1; i < 3; i++) { ctx.moveTo(x, y + i * h / 3); ctx.lineTo(x + w, y + i * h / 3); }
          ctx.stroke();
        }
      }
      // --- ЯЩИК С РУБИЛЬНИКОМ (справа от комнаты приёма пищи) ---
      const BREAKER_X = 1104;
      let breakerOpen = false, workshopLightsOn = true;
      const lightsOff = () => !workshopLightsOn && !isZhdcInfected();

      // сначала открывается дверца, дальше действие двигает рубильник
      function useBreaker() {
        gameState.facing = gameState.playerX <= BREAKER_X ? 1 : -1;
        if (!breakerOpen) { breakerOpen = true; return; }
        workshopLightsOn = !workshopLightsOn;
        playBreakerSound(workshopLightsOn);
      }

      // --- СВЕТ ВЫКЛЮЧИЛИ: замечают, говорят и идут включать ---
      const DARK_SCENES = ['workshop', 'room_master', 'room_econ', 'room_chief', 'room_food'];
      const POWER_NOTICE_SEC = 4, POWER_GO_SEC = 4, POWER_OPEN_SEC = 0.7, POWER_FIX_SEC = 2.2;
      const POWER_LINE = 'Ой, свет пропал. Нужно проверить рубильник.';
      let powerFix = null; // кто идёт к рубильнику и на каком он шаге

      // кто есть в цеху: слесарь, начальник, рабочий у вагонов; если никого — выходит мастер
      function pickPowerFixer() {
        if (workshopChat && !workshopChat.leaving) return { who: 'sanya', x: workshopChat.x1 };
        if (tea.out) return { who: 'boss', x: tea.walkX };
        if (smokingAreaGroup.length === 0) return { who: 'worker', x: 1300 };
        if (master.state === 'sit' && !master.serve) return { who: 'master', x: ANNEX_DOORS[0].x };
        return null;
      }
      function movePowerFixer(f) {
        if (f.who === 'sanya' && workshopChat) workshopChat.x1 = f.x;
        if (f.who === 'boss') tea.walkX = f.x;
      }
      function endPowerFix() {
        if (powerFix.who === 'master') master.state = 'sit';
        if (powerFix.who && powerFix.from !== undefined) { powerFix.x = powerFix.from; movePowerFixer(powerFix); }
        powerFix = null;
      }
      function updatePower(dt) {
        if (isZhdcInfected()) { if (powerFix) endPowerFix(); return; }
        const f = powerFix;
        if (!f) {
          if (!workshopLightsOn) powerFix = { step: 'notice', t: 0, who: null, phase: 0, facing: 1 };
          return;
        }
        if (f.who === 'sanya' && !workshopChat) { powerFix = null; return; } // Саня ушёл — реагирует другой
        if (activeDialogue || gameState.modalOpen) return;
        f.t += dt;
        // свет уже включили без него — возвращается на место
        if (workshopLightsOn && (f.step === 'notice' || f.step === 'go' || f.step === 'fix')) {
          if (!f.who) { powerFix = null; return; }
          f.step = 'back'; f.t = 0;
        }
        const walk = to => {
          const d = to - f.x, s = 110 * dt;
          f.facing = d >= 0 ? 1 : -1; f.phase += dt * 10;
          f.x = Math.abs(d) > s ? f.x + f.facing * s : to;
          movePowerFixer(f);
          return f.x === to;
        };
        if (f.step === 'notice') {
          if (f.t < POWER_NOTICE_SEC + POWER_GO_SEC) return;
          const p = pickPowerFixer();
          if (!p) return;
          Object.assign(f, p, { from: p.x, step: 'go', t: 0 });
          if (f.who === 'master') master.state = 'away';
        } else if (f.step === 'go') {
          if (walk(BREAKER_X - 30)) { f.step = 'fix'; f.t = 0; f.facing = 1; f.phase = 0; }
        } else if (f.step === 'fix') {
          if (f.t >= POWER_OPEN_SEC) breakerOpen = true; // сначала открывает дверцу, потом щёлкает
          if (f.t < POWER_FIX_SEC) return;
          workshopLightsOn = true;
          if (gameState.scene === 'workshop') playBreakerSound(true);
          f.step = 'done'; f.t = 0;
        } else if (f.step === 'done') {
          if (f.t > 2.5) { f.step = 'back'; f.t = 0; breakerOpen = false; } // закрыл за собой
        } else if (walk(f.from)) endPowerFix();
      }
      // реплики: в цеху над тем, кто идёт чинить; в кабинетах — над тем, кто там сидит
      function drawPowerTalk(groundY) {
        const f = powerFix, scene = gameState.scene;
        if (!f) return;
        if (scene === 'workshop' && f.who) {
          if (f.who === 'master' || f.who === 'worker') {
            drawCharacter(f.x, groundY, { workRobe: true, jacketColor: '#4b5563', accentColor: '#dc2626', helmetColor: f.who === 'master' ? '#f8fafc' : '#facc15', facing: f.facing, walkPhase: f.step === 'go' || f.step === 'back' ? f.phase : 0 });
          }
          const text = f.step === 'go' && f.t < 3 ? POWER_LINE : f.step === 'done' ? 'Вот, другое дело.' : '';
          if (text) drawSpeechBubble(f.x, groundY - 122, text);
          return;
        }
        if (lightsOff() && scene === 'workshop' && f.step === 'notice' && f.t > POWER_NOTICE_SEC) {
          const p = pickPowerFixer();
          if (p && p.who !== 'master') drawSpeechBubble(p.x, groundY - 122, POWER_LINE);
          return;
        }
        const spot = { room_master: master.state === 'away' ? null : master.x, room_chief: tea.out ? null : chief.x, room_econ: 684 }[scene];
        if (spot && lightsOff() && f.t > POWER_NOTICE_SEC && !activeDialogue) drawSpeechBubble(spot, groundY - 126, POWER_LINE);
      }

      // щелчок рубильника и гудение ламп: вверх — при включении, вниз — при выключении
      function playBreakerSound(on) {
        try {
          ensureAudio();
          if (!audioCtx) return;
          const t = audioCtx.currentTime;
          const tone = (type, from, to, start, dur, vol) => {
            const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(from, t + start);
            osc.frequency.exponentialRampToValueAtTime(to, t + start + dur);
            gain.gain.setValueAtTime(vol, t + start);
            gain.gain.exponentialRampToValueAtTime(0.001, t + start + dur);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t + start); osc.stop(t + start + dur);
          };
          tone('square', 190, 45, 0, 0.09, 0.3); // удар ножа рубильника
          tone('square', 1400, 300, 0, 0.03, 0.12);
          tone('sawtooth', on ? 55 : 110, on ? 110 : 35, 0.08, 0.6, 0.09);
        } catch (e) {}
      }

      function drawBreaker(groundY) {
        const working = powerFix && (powerFix.step === 'fix' || powerFix.step === 'done'); // дверцу держит работник
        if (!working && Math.abs(gameState.playerX - BREAKER_X) > 130) breakerOpen = false; // отошла — дверца закрылась
        const x = BREAKER_X - 18, y = groundY - 126;
        const box = (bx, by, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(bx, by, w, h); };
        box(x, y, 36, 50, '#94a3b8');
        if (!breakerOpen) {
          box(x + 3, y + 3, 30, 44, '#64748b');
          box(x + 27, y + 21, 3, 10, '#1e293b');
          ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(x + 17, y + 12); ctx.lineTo(x + 27, y + 30); ctx.lineTo(x + 7, y + 30); ctx.fill();
          box(x + 16, y + 18, 2, 7, '#111827'); box(x + 16, y + 27, 2, 2, '#111827');
          return;
        }
        box(x + 3, y + 3, 30, 44, '#1f2937');
        // открытая дверца
        ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.moveTo(x + 36, y); ctx.lineTo(x + 50, y - 6); ctx.lineTo(x + 50, y + 56); ctx.lineTo(x + 36, y + 50); ctx.fill();
        // рубильник: вверху — включён, внизу — выключен
        const knobY = y + (workshopLightsOn ? 9 : 41);
        box(x + 11, y + 21, 14, 8, '#cbd5e1');
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 18, y + 25); ctx.lineTo(x + 18, knobY); ctx.stroke();
        box(x + 10, knobY - 4, 16, 8, '#dc2626');
        box(x + 28, y + 6, 3, 3, workshopLightsOn ? '#22c55e' : '#7f1d1d');
      }

      function drawBreakerTag(groundY) {
        const hint = !breakerOpen ? '[E] Открыть дверцу' : workshopLightsOn ? '[E] Опустить рубильник' : '[E] Поднять рубильник';
        drawNameTag(BREAKER_X, groundY - 138, 'Рубильник освещения', true, hint);
      }

      function drawLamps(groundY) {
        const lampY = groundY - 250;
        for (let x = 225; x < WORKSHOP_WIDTH - 100; x += 290) {
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, lampY); ctx.stroke();
          const glow = ctx.createLinearGradient(0, lampY, 0, groundY);
          glow.addColorStop(0, 'rgba(254,240,138,0.22)'); glow.addColorStop(1, 'rgba(254,240,138,0)');
          ctx.fillStyle = workshopLightsOn ? glow : 'transparent'; ctx.beginPath(); ctx.moveTo(x - 18, lampY + 14); ctx.lineTo(x + 18, lampY + 14); ctx.lineTo(x + 80, groundY); ctx.lineTo(x - 80, groundY); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.moveTo(x - 9, lampY); ctx.lineTo(x + 9, lampY); ctx.lineTo(x + 22, lampY + 14); ctx.lineTo(x - 22, lampY + 14); ctx.closePath(); ctx.fill();
          ctx.fillStyle = workshopLightsOn ? '#fef08a' : '#334155'; ctx.fillRect(x - 16, lampY + 14, 32, 4);
        }
      }
      // --- МОЛОТОК И ЗОМБИ ---
      // type: melee — удар, stream — пока держишь, shot — выстрел
      const WEAPONS = {
        hammer:   { name: 'Молоток', price: 0, kills: 0, type: 'melee', dmg: 25, cd: 0.45, range: 60, desc: 'Быстрый, но слабый. Одна цель. Лежит на столах в цеху.' },
        wrench:   { name: 'Разводной ключ', price: 60, kills: 0, type: 'melee', dmg: 35, cd: 0.55, range: 65, stun: 0.25, desc: 'С шансом 25% оглушает на 1,2 с.' },
        grinder:  { name: 'Торцовочная пила «Секач»', price: 300, kills: 20, type: 'stream', dmg: 60, range: 70, ammo: 12, desc: 'Тяните ручку на себя (держите атаку): диск пилит. Аккумулятора хватает на 12 с.' },
        sledge:   { name: 'Кувалда', price: 350, kills: 20, type: 'melee', dmg: 100, cd: 1.4, range: 95, all: true, push: 40, desc: 'Три тяжёлых удара. Хоккейный замах точно в голову убивает сразу.' },
        grenade:  { name: 'Гранаты', price: 250, kills: 20, type: 'throw', dmg: 150, cd: 1.2, range: 320, radius: 95, all: true, ammo: 5, desc: 'Бросок по дуге. Взрыв убивает всех зомби рядом. В связке 5 штук.' },
        molotov:  { name: 'Коктейль Молотова', price: 150, kills: 10, type: 'throw', dmg: 20, burn: 22, cd: 1.2, range: 270, radius: 80, all: true, ammo: 5, desc: 'Разбивается и оставляет лужу огня на 4 с. В запасе 5 бутылок.' }
      };
      WEAPONS.shotgun = { name: 'ТОЗ-63 «Классика»', price: 100, kills: 0, type: 'gun', dmg: 130, cd: 0.35, range: 420, ammo: 20, desc: 'Два патрона, огромный урон вблизи. [R] перезарядка.' };
      // описания: первая строка — что это, дальше рассказ (склад и «бирка» в рюкзаке)
      WEAPONS.shotgun.lore = `Двуствольное курковое охотничье ружьё, 16-й калибр.
Надёжная, как кувалда, советская «горизонталка» родом из 1960-х. Созданное для промысловой охоты, это ружьё пережило не одного хозяина, пару смен эпох и десятки сырых зим — во многом благодаря хромированным каналам стволов, которые прощают небрежный уход и скверный порох. Внешние курки позволяют держать патроны в патронниках сколько угодно долго, не сажая боевые пружины, и взводить их лишь в последний миг перед выстрелом. Долго перезаряжается и вмещает всего два патрона, но на короткой дистанции превращает почти любую цель в решето.`;
      WEAPONS.grinder.lore = `Контактный электроинструмент, 2 съёмных аккумулятора.
Мощная торцовка, переделанная под работу на весу — без станины, проводов и выхлопа, только голый привод и визг закалённого диска. Главный козырь — бешеная скорость реза: обороты не проседают даже под плотной нагрузкой, а зубья проходят через любой материал, не оставляя времени на реакцию. Два съёмных аккумулятора позволяют не делать долгих пауз: один блок выкладывается до последнего вольта, второй уже ждёт щелчка фиксатора, чтобы снова выдать максимум. Тяжёлый и шумный инструмент, но в ближнем бою ему трудно найти равных.`;
      const ZOMBIE_HP = 100;
      // Свои звуки: впишите сюда путь к файлу или data:-ссылку вместо null
      const SHOTGUN_FILES = { open: null, shell: null, close: null, shot: null };
      let shells = 2, reload = null, flash = 0;
      function gunSound(kind) {
        if (SHOTGUN_FILES[kind]) { new Audio(SHOTGUN_FILES[kind]).play().catch(() => {}); return; }
        ensureAudio(); if (!audioCtx) return;
        const burst = (at, dur, freq, vol, type = 'bandpass') => {
          const n = Math.floor(audioCtx.sampleRate * dur), buf = audioCtx.createBuffer(1, n, audioCtx.sampleRate), d = buf.getChannelData(0);
          for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
          const src = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
          src.buffer = buf; f.type = type; f.frequency.value = freq; g.gain.value = vol;
          src.connect(f); f.connect(g); g.connect(audioCtx.destination); src.start(audioCtx.currentTime + at);
        };
        if (kind === 'boom') { burst(0, .9, 180, 1.6, 'lowpass'); burst(0, .25, 1200, .8); }
        if (kind === 'glass') { burst(0, .12, 5200, .9); burst(.05, .18, 3400, .6); burst(.08, .8, 500, .7, 'lowpass'); }
        if (kind === 'shot') { burst(0, .5, 900, 1.2, 'lowpass'); burst(0, .08, 3000, .7); burst(.03, .7, 220, 1, 'lowpass'); }
        if (kind === 'open') { burst(0, .04, 2500, .8); burst(.13, .09, 900, .7); }
        if (kind === 'shell') { burst(0, .09, 700, .6); burst(.09, .04, 1800, .7); }
        if (kind === 'close') { burst(0, .06, 1200, .9); burst(.05, .05, 3200, .8); }
      }
      function startReload() {
        if (weapon !== 'shotgun' || reload || shells >= Math.min(2, ammo.shotgun)) return;
        reload = { t: .5, closing: false, ins: false }; gunSound('open');
      }
      function updateReload(dt) {
        flash = Math.max(0, flash - dt);
        if (weapon !== 'shotgun') { reload = null; return; }
        shells = Math.min(shells, ammo.shotgun);
        if (!reload || (reload.t -= dt) > 0) return;
        if (reload.closing) reload = null;
        else if (shells < Math.min(2, ammo.shotgun)) { shells++; gunSound('shell'); reload.t = .55; reload.ins = true; }
        else { reload.closing = true; reload.t = .35; gunSound('close'); }
      }
      function shoot() {
        if (reload || hammerWait > 0) return;
        if (!ammo.shotgun) { showToast('Патронов нет. Пополните у кладовщика'); return; }
        if (!shells) { startReload(); return; }
        const z = zombiesAhead()[0];
        shells--; ammo.shotgun--; hammerWait = WEAPONS.shotgun.cd; flash = .09; gunSound('shot');
        if (z) {
          const dist = Math.abs(z.x - gameState.playerX);
          damageZombie(z, WEAPONS.shotgun.dmg * (1 - .6 * dist / 420));
          z.hit = .3; z.vx = (z.x >= gameState.playerX ? 1 : -1) * 260;
        }
        if (!shells && ammo.shotgun) { startReload(); if (reload) reload.t += .35; }
      }
      addEventListener('keydown', e => { if (e.code === 'KeyR' && !e.repeat) startReload(); });
      let hammerFrom = null, weapon = null, hammerWait = 0, zombies = [];
      let zombieKills = 0, boostTime = 0, firing = 0, nailTrace = 0, shopSel = 'wrench';
      const owned = new Set(), ammo = {};
      let swing = null, lastAnim = '', sawPull = 0, sawSpin = 0, sawNode = null, kbTime = 0;
      const sceneProps = new Map(), broken = new Set(), propHp = new Map();
      // кадры: [доля времени, рука x, рука y, угол вверх, длина (минус — за спиной)]
      const ANIMS = {
        hookR: [[0,15,-46,65,1],[0.3,-6,-58,8,-1],[0.6,24,-56,0,1.1],[0.8,14,-52,-10,0.4],[1,15,-46,65,1]],
        hookL: [[0,15,-46,65,1],[0.3,4,-52,15,-0.45],[0.6,27,-50,5,1.1],[0.8,8,-56,20,-1],[1,15,-46,65,1]],
        down:  [[0,15,-46,65,1],[0.4,4,-72,45,1],[0.6,25,-52,0,1],[0.8,24,-50,0,1],[1,15,-46,65,1]],
        slam:  [[0,12,-44,60,1],[0.45,-4,-78,140,1],[0.65,20,-44,-55,1],[0.85,20,-44,-55,1],[1,12,-44,60,1]],
        hockey:[[0,12,-44,60,1],[0.35,-10,-50,215,1],[0.5,10,-38,272,1],[0.65,24,-56,400,1],[0.8,14,-70,460,1],[1,12,-44,420,1]],
        spin:  [[0,12,-48,0,1],[0.25,10,-52,0,0.2],[0.45,14,-52,0,-1],[0.65,24,-54,0,1.1],[0.85,22,-52,0,1],[1,12,-44,60,1]]
      };

      function pose(anim, p) {
        const k = ANIMS[anim];
        let i = 1; while (i < k.length - 1 && k[i][0] < p) i++;
        const a = k[i - 1], b = k[i], t = Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0])));
        return a.map((v, j) => v + (b[j] - v) * t);
      }
      // разворот корпуса во время удара с разворота
      const spinFacing = () => swing && swing.anim === 'spin' && swing.t / swing.dur < 0.55 && Math.cos(swing.t / swing.dur / 0.55 * Math.PI * 2) < 0 ? -1 : 1;

      SFX_DATA.saw = 'sound/saw.mp3';
      SFX_DATA.wood1 = 'sound/wood1.mp3';
      SFX_DATA.wood2 = 'sound/wood2.mp3';
      let woodTurn = 0;
      function playWood() { // два звука по очереди
        const buf = sfxBuffers[woodTurn++ % 2 ? 'wood2' : 'wood1'];
        if (!audioCtx || !buf) return;
        const src = audioCtx.createBufferSource();
        src.buffer = buf; src.connect(audioCtx.destination); src.start();
      }

      function sawSound(on) {
        if (on && !sawNode && audioCtx && sfxBuffers.saw) {
          sawNode = audioCtx.createBufferSource();
          Object.assign(sawNode, { buffer: sfxBuffers.saw, loop: true, loopStart: 0.65, loopEnd: 2.45 });
          sawNode.connect(audioCtx.destination); sawNode.start();
        } else if (!on && sawNode) {
          sawNode.stop(); sawNode = null;
          const tail = audioCtx.createBufferSource(); tail.buffer = sfxBuffers.saw; tail.connect(audioCtx.destination); tail.start(0, 2.75);
        }
      }

      function spawnZombies() {
        const w = sceneWidth(gameState.scene), px = gameState.playerX;
        for (let i = 0; i < 5; i++) {
          const side = i % 2 ? -1 : 1;
          let x = px + side * (220 + Math.random() * 200);
          if (x < 40 || x > w - 40) x = px - side * (220 + Math.random() * 200);
          zombies.push({ scene: gameState.scene, x: Math.max(40, Math.min(w - 40, x)), hp: ZOMBIE_HP, woman: Math.random() < 0.5,
            speed: 78 + Math.random() * 20, vx: 0, vz: 0, air: 0, phase: Math.random() * 6, dir: 1, hit: 0, dead: 0, stun: 0, burn: 0, burnDps: 0, zombie: true });
        }
      }

      function arenaX(z, x) {
        return Math.max(30, Math.min(sceneWidth(z.scene) - 30, x));
      }
      function zombiesAhead() {
        if (gameState.scene === 'coke') return cokeAhead();
        const range = weapon ? WEAPONS[weapon].range : 0;
        const d = z => (z.x - gameState.playerX) * gameState.facing;
        return zombies.filter(z => z.scene === gameState.scene && z.hp > 0 && d(z) > -10 && d(z) <= range).sort((a, b) => d(a) - d(b));
      }
      const zombieInRange = () => zombiesAhead()[0];

      // --- ГРАНАТЫ И КОКТЕЙЛЬ МОЛОТОВА ---
      const THROW_SEC = 0.55, FUSE_SEC = 0.45, FIRE_SEC = 4;
      let throws = []; // летящие предметы, взрывы и лужи огня
      function throwItem() {
        if (hammerWait > 0 || throwAnim) return;
        loadSfx(); ensureAudio();
        hammerWait = WEAPONS[weapon].cd; ammo[weapon]--;
        throwAnim = { kind: weapon, scene: gameState.scene, t: 0, released: false };
      }
      function releaseThrow(kind) { // предмет уходит из руки на середине движения
        const w = WEAPONS[kind], inCoke = gameState.scene === 'coke', z = zombiesAhead()[0];
        let tx = z ? z.x : gameState.playerX + gameState.facing * w.range * 0.75;
        // ёлка впереди в пределах броска — Иванна целится в неё
        if (!z && gameState.scene === 'office' && tree.ruined !== 'blown') {
          const d = (treeCenter() - gameState.playerX) * gameState.facing;
          if (d > 0 && d <= w.range) tx = treeCenter();
        }
        if (!inCoke) tx = Math.max(30, Math.min(sceneWidth(gameState.scene) - 30, tx));
        const s = inCoke && coke.down && z ? z.s : inCoke ? coke.side : 0;
        const y0 = inCoke ? cokeG(0) : 0; // высота относительно пола сцены
        const y1 = inCoke && coke.down ? COKE_DROP + s * 3 : y0;
        const o = { kind, scene: gameState.scene, x0: gameState.playerX + gameState.facing * 22, y0, x1: tx, y1, s, t: 0, state: 'fly' };
        if (kind === 'grenade') grenadeLaunch(o);
        throws.push(o);
      }
      function updateThrowAnim(dt) {
        const a = throwAnim;
        if (!a) return;
        // сменила место или оружие до броска — предмет остаётся в запасе
        if (a.scene !== gameState.scene || a.kind !== weapon || (coke && coke.dead && gameState.scene === 'coke')) {
          if (!a.released) ammo[a.kind]++;
          throwAnim = null; return;
        }
        a.t += dt;
        if (!a.released && a.t >= THROW_ANIM * THROW_AT) { a.released = true; releaseThrow(a.kind); }
        if (a.t >= THROW_ANIM) throwAnim = null;
      }
      function blastTargets(o) {
        let list = zombies.filter(z => z.scene === o.scene);
        if (o.scene === 'coke') list = !coke || coke.dead ? [] : coke.down ? coke.zs : coke.boss.out >= BOSS_EXIT ? [coke.boss] : [];
        const r = WEAPONS[o.kind].radius;
        return list.filter(z => z.hp > 0 && Math.abs(z.x - o.x1) <= r && (o.scene !== 'coke' || !coke.down || Math.abs(z.s - o.s) * 50 <= r));
      }
      function updateThrows(dt) {
        updateThrowAnim(dt);
        blastStep(dt);
        for (const o of throws) {
          if (o.scene !== gameState.scene) { o.state = 'gone'; continue; }
          o.t += dt;
          const w = WEAPONS[o.kind];
          if (o.n && o.state !== 'boom') grenadeStep(o, dt);
          if (o.state === 'fly' && o.t >= THROW_SEC) {
            o.t = 0;
            if (o.kind === 'grenade') o.state = 'fuse';
            else {
              moloIgnite(o);
              treeThrowHit(o, 'burnt');
              blastTargets(o).forEach(z => damageZombie(z, w.dmg * moloW(o.scene).dmg, true));
            }
          } else if (o.state === 'fuse' && o.t >= FUSE_SEC) {
            o.t = 0; o.state = 'boom';
            const gore = [];
            blastTargets(o).forEach(z => {
              damageZombie(z, w.dmg);
              z.hit = 0.3; z.vx = (z.x >= o.x1 ? 1 : -1) * 320; z.vz = z.hp > 0 ? 160 : 240;
              if (z.hp <= 0) {
                z.burnLevel = Math.max(z.burnLevel || 0, 0.55); // копоть на убитых взрывом
                if (Math.abs(z.x - o.x1) <= w.radius * 0.75) gore.push(z);
              }
            });
            grenadeBlast(o, gore);
            treeThrowHit(o, 'blown');
          } else if (o.state === 'fire') {
            blastTargets(o).forEach(z => { z.burn = Math.max(z.burn, 1.5); z.burnDps = w.burn; });
            moloStep(o, dt);
            if (o.t >= o.dur) { o.state = 'smolder'; o.t = 0; }
          } else if (o.state === 'smolder') {
            moloStep(o, dt);
            if (o.t >= MOLO_SMOLDER) o.state = 'gone';
          } else if (o.state === 'boom' && o.t >= 0.4) o.state = 'gone';
        }
        throws = throws.filter(o => o.state !== 'gone');
      }
      function drawThrowable(kind) { // граната или бутылка с центром в 0,0
        if (kind === 'grenade') drawGrenade(); else drawBottle();
      }
      function drawThrows(groundY) {
        for (const o of throws) {
          if (o.scene !== gameState.scene) continue;
          if (o.kind === 'grenade') { if (o.state === 'fly' || o.state === 'fuse') grenadeDraw(o, groundY); }
          else if (o.state === 'fly') moloFlight(o, groundY);
          else if (o.state === 'fire' || o.state === 'smolder') drawFire(o, groundY);
        }
        drawBlasts(groundY);
      }

      // --- МИГАНИЕ ПРИ УРОНЕ ---
      let hurtUntil = 0;
      const hurtPlayer = () => { hurtUntil = performance.now() + 2000; };
      const hurtAlpha = () => performance.now() < hurtUntil && !(coke && coke.dead) && Math.floor(performance.now() / 110) % 2 === 0 ? 0.2 : 1;

      function damageZombie(z, dmg, fire) {
        if (z.hp <= 0) return;
        if (fire) z.burnLevel = Math.min(1, (z.burnLevel || 0) + dmg / ZOMBIE_HP);
        sfxZombieHurt(z.x);
        const now = performance.now(); // короткое мигание; при горении — вспышками, а не сплошь
        if (now > (z.blinkUntil || 0) + 250) z.blinkUntil = now + 350;
        z.hp -= dmg;
        if (z.hp <= 0) { zombieKills++; if (fire || z.burn > 0) { z.charred = true; z.burnLevel = 1; } }
      }

      function canAttack() {
        if (!weapon || heldExt || activeDialogue || gameState.modalOpen || isTransitioning || gameState.isPlayerShowering) return false;
        // у ёлки Иванна сама поворачивается к ней лицом
        if (gameState.scene === 'office' && !tree.fallAt && treeInReach()) gameState.facing = TREE_X >= gameState.playerX ? 1 : -1;
        const near = getNearbyInteractable();
        return !!zombieInRange() || !near || (near.id !== 'storekeeper' && propsAhead().length > 0);
      }

      function attack() {
        loadSfx(); ensureAudio();
        const w = WEAPONS[weapon];
        if (w.scene && w.scene !== gameState.scene) { showToast('Шланг достаёт только по цеху'); return; }
        if (w.ammo && !ammo[weapon]) { showToast('Пусто. Пополните у кладовщика'); return; }
        gameState.isSitting = false;
        if (w.type === 'gun') { shoot(); return; }
        if (w.type === 'throw') { throwItem(); return; }
        if (w.type === 'stream') { loadSfx(); ensureAudio(); sprayHeldDown = true; firing = 0.25; return; }
        if (hammerWait > 0) return;
        hammerWait = w.cd;
        const names = (weapon === 'sledge' ? ['slam', 'hockey', 'spin'] : ['hookR', 'hookL', 'down']).filter(n => n !== lastAnim);
        lastAnim = names[Math.floor(Math.random() * names.length)];
        swing = { anim: lastAnim, id: weapon, t: 0, dur: weapon === 'sledge' ? 1.1 : w.cd * 0.93, done: false };
      }

      function updateSwing(dt) {
        sawPull += ((isFiring() ? 1 : 0) - sawPull) * Math.min(1, dt * 14);
        sawSpin += dt * (isFiring() ? 30 : 0);
        if (!swing) return;
        if (swing.id !== weapon) { swing = null; return; }
        swing.t += dt;
        const w = WEAPONS[weapon];
        if (!swing.done && swing.t / swing.dur >= 0.6) {
          swing.done = true;
          if (weapon === 'sledge') damageProps(w.dmg);
          const list = zombiesAhead();
          (w.all ? list : list.slice(0, 1)).forEach(z => {
            let dmg = w.dmg;
            if (swing.anim === 'hockey') {
              const d = Math.abs(z.x - gameState.playerX);
              if (d >= 50) { dmg = ZOMBIE_HP; showToast('В голову!'); } else dmg = 60;
            }
            damageZombie(z, dmg); z.hit = 0.25; knock(z, { hammer: 200, wrench: 300, sledge: 650 }[weapon]);
            if (w.stun && Math.random() < w.stun) z.stun = 1.2;
          });
        }
        if (swing.t >= swing.dur) swing = null;
      }

      function knock(z, v) {
        z.vx = gameState.facing * v;
        if (v > 100) z.vz = v * 0.4; // подскок, как в Террарии
      }

      function propsAhead() {
        if (weapon !== 'grinder' && weapon !== 'sledge') return [];
        const range = WEAPONS[weapon].range;
        return [...sceneProps.entries()].filter(([key, o]) => {
          const d = (o.x - gameState.playerX) * gameState.facing;
          return o.scene === gameState.scene && !broken.has(key) && (weapon === 'grinder' || o.wood) && d > -o.half && d - o.half <= range;
        });
      }

      function damageProps(dmg) {
        propsAhead().forEach(([key, o]) => {
          const hp = (propHp.has(key) ? propHp.get(key) : 100) - (o.tree && weapon === 'sledge' ? 34 : dmg);
          propHp.set(key, hp);
          // ёлка падает в сторону от Иванны
          if (o.tree) { if (hp <= 0) fellTree(gameState.playerX >= TREE_X ? -1 : 1); return; }
          if (hp <= 0) { broken.add(key); if (o.wood) playWood(); }
        });
      }

      // предмет, который можно сломать: пока цел — рисуется как обычно, потом обломки
      function prop(x, y, half, wood, color, draw) {
        const key = gameState.scene + ':' + Math.round(x);
        sceneProps.set(key, { scene: gameState.scene, x, half, wood });
        if (broken.has(key)) {
          ctx.fillStyle = color;
          [[-0.8, -8, 0.25], [-0.2, -5, -0.15], [0.45, -9, -0.5], [0.1, -13, 0.6]].forEach(([dx, dy, a]) => {
            ctx.save(); ctx.translate(x + dx * half, y + dy); ctx.rotate(a); ctx.fillRect(-half * 0.45, -3, half * 0.9, 7); ctx.restore();
          });
          return;
        }
        const hurt = propHp.has(key) && propHp.get(key) < 100;
        ctx.save();
        if (hurt && (isFiring() || swing)) ctx.translate(Math.random() * 3 - 1.5, 0);
        draw();
        ctx.restore();
      }

      function updateStream(dt) {
        if (!firing) return;
        const w = weapon && WEAPONS[weapon];
        firing -= dt;
        const off = !w || w.type !== 'stream' || heldExt || (w.scene && w.scene !== gameState.scene) || (w.ammo && !ammo[weapon]);
        if (off || (!sprayHeldDown && firing <= 0)) { firing = 0; return; }
        if (w.ammo) ammo[weapon] = Math.max(0, ammo[weapon] - dt);
        const list = zombiesAhead();
        kbTime -= dt;
        const pulse = kbTime <= 0;
        if (pulse) kbTime = 0.25;
        if (weapon === 'grinder') damageProps(w.dmg * dt);
        (w.all ? list : list.slice(0, 1)).forEach(z => {
          if (pulse) knock(z, 70);
          if (w.dmg) { damageZombie(z, w.dmg * dt); z.hit = 0.05; }
          if (w.burn) { z.burn = 4; z.burnDps = w.burn; }
          if (w.push) z.x = Math.min(sceneWidth(z.scene) - 30, Math.max(30, z.x + gameState.facing * w.push * dt));
        });
      }
      const isFiring = () => firing !== 0 && weapon && WEAPONS[weapon].type === 'stream';

      // смена оружия: Q или кнопка на экране
      function cycleWeapon() {
        if (gameState.modalOpen || activeDialogue) return;
        if (heldExt) { showToast('Сначала поставьте огнетушитель'); return; }
        const list = [null, ...weaponList().filter(id => !inDrawer(id))];
        weapon = list[(list.indexOf(weapon) + 1) % list.length];
        firing = 0;
      }

      let arsenalBefore = null; // что было до чита
      function toggleArsenal() {
        cheats.arsenal = !cheats.arsenal;
        if (cheats.arsenal) {
          arsenalBefore = { owned: [...owned], ammo: { ...ammo } };
          for (const k in WEAPONS) if (k !== 'hammer') owned.add(k);
          return;
        }
        owned.clear(); arsenalBefore.owned.forEach(k => owned.add(k));
        for (const k in ammo) delete ammo[k];
        Object.assign(ammo, arsenalBefore.ammo);
        if (weapon && !(weapon === 'hammer' ? hammerFrom !== null : owned.has(weapon))) { weapon = null; firing = 0; swing = null; reload = null; }
      }

      function toggleHammer(bench) {
        if (inDrawer('hammer')) { drawerNote('Молоток'); return; }
        if (hammerFrom !== null) { hammerFrom = null; if (weapon === 'hammer') weapon = null; return; }
        if (heldExt || gameState.heldDrinks.length) { startDialogue([{ speaker: 'Иванна', text: 'Сначала освободите руки!' }]); return; }
        hammerFrom = bench; weapon = 'hammer';
      }

      // --- МАГАЗИН КЛАДОВЩИКА ---
      const shopBox = document.createElement('div');
      shopBox.style.cssText = 'position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(2,6,23,.75);padding:10px;color:#f1f5f9';
      document.body.appendChild(shopBox);
      const weaponBtn = document.createElement('button');
      weaponBtn.style.cssText = 'position:fixed;left:12px;top:142px;z-index:30;padding:8px 10px;border-radius:10px;border:2px solid #f59e0b;background:#0f172a;color:#fff;font-size:12px;display:none';
      weaponBtn.addEventListener('click', () => { weaponBtn.blur(); cycleWeapon(); });
      document.body.appendChild(weaponBtn);

      const TEST_UNLOCK_WEAPONS = true; // ВРЕМЕННО для теста: поставить false, чтобы вернуть замки и цены

      function openShop() { gameState.modalOpen = true; shopBox.style.display = 'flex'; renderShop(); }
      function closeShop() { gameState.modalOpen = false; shopBox.style.display = 'none'; }

      function renderShop() {
        const lockedId = id => !TEST_UNLOCK_WEAPONS && zombieKills < WEAPONS[id].kills;
        const w = WEAPONS[shopSel], locked = lockedId(shopSel), have = owned.has(shopSel);
        const cells = Object.entries(WEAPONS).filter(([id]) => id !== 'hammer').map(([id, x]) => {
          const sel = id === shopSel;
          const state = lockedId(id) ? '🔒 Заблокировано' : sel ? 'Выбрано' : owned.has(id) ? '✅ Куплено' : '';
          return `<button data-id="${id}" aria-label="${x.name}" aria-pressed="${sel}" style="aspect-ratio:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:4px;border-radius:10px;border:2px solid ${sel ? '#fbbf24' : owned.has(id) ? '#16a34a' : '#334155'};background:${sel ? '#3b2a0c' : '#1e293b'};opacity:${lockedId(id) ? 0.5 : 1}">
            <span style="flex:1;min-height:0;width:70%">${weaponIcon(id)}</span>
            <span style="font-size:10px;line-height:1.2;color:#94a3b8">${state || '&nbsp;'}</span>
            <b style="font-size:11px;line-height:1.2">${owned.has(id) ? 'Куплено' : '🪙 ' + x.price}</b></button>`;
        }).join('');
        const rate = w.type === 'stream' ? 'непрерывно' : 'раз в ' + w.cd + ' с';
        const refill = have && w.ammo && ammo[shopSel] < w.ammo;
        const off = locked || (have && !refill);
        const label = locked ? 'Нужно убить зомби: ' + zombieKills + '/' + w.kills
          : !have ? 'Купить' : refill ? 'Пополнить за ' + Math.round(w.price * 0.2) : 'Куплено';
        shopBox.innerHTML = `<div style="width:min(680px,100%);max-height:96vh;display:flex;flex-direction:column;background:#0f172a;border:2px solid #f59e0b;border-radius:14px;padding:10px;font-size:13px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b>Склад ЖДЦ. Монеты: ${gameState.coins}. Убито зомби: ${zombieKills}</b><button data-act="close" style="width:36px;height:36px">✕</button></div>
          <div style="display:flex;gap:10px;min-height:0">
            <div style="width:min(52%,330px);display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;align-content:start;overflow-y:auto">${cells}</div>
            <div style="flex:1;min-width:0;display:flex;flex-direction:column">
              <div style="flex:1;min-height:0;overflow-y:auto"><b style="font-size:16px">${w.name}</b><p style="margin:4px 0">${w.desc}</p>
              <p>Урон: ${w.dmg}${w.type === 'stream' ? ' в секунду' : ''}<br>Скорость: ${rate}<br>Дальность: ${w.range}<br>Цели: ${w.all ? 'все в зоне' : 'одна'}${have && w.ammo ? '<br>Запас: ' + Math.ceil(ammo[shopSel]) + ' из ' + w.ammo : ''}</p>${w.lore ? '<p style="white-space:pre-line;color:#cbd5e1;border-top:1px solid #334155;padding-top:8px">' + w.lore + '</p>' : ''}</div>
              <button data-act="buy" ${off ? 'disabled' : ''} style="margin-top:8px;min-height:42px;border-radius:10px;background:${off ? '#475569' : '#16a34a'};font-weight:bold">${label}</button>
            </div></div></div>`;
      }

      shopBox.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.id) { shopSel = b.dataset.id; renderShop(); return; }
        if (b.dataset.act === 'close') { closeShop(); return; }
        const w = WEAPONS[shopSel], have = owned.has(shopSel);
        if (!TEST_UNLOCK_WEAPONS && zombieKills < w.kills) return;
        const refill = have && w.ammo && ammo[shopSel] < w.ammo;
        if (have && !refill) return;
        const cost = TEST_UNLOCK_WEAPONS ? 0 : refill ? Math.round(w.price * 0.2) : w.price;
        if (gameState.coins < cost) { showToast('Не хватает монет'); return; }
        takeCoins(cost); owned.add(shopSel);
        if (w.ammo) ammo[shopSel] = w.ammo;
        renderShop();
      });

      function updateZombies(dt) {
        weaponBtn.style.display = weaponList().some(id => !inDrawer(id)) ? '' : 'none';
        if (cheats.arsenal) for (const k in WEAPONS) if (WEAPONS[k].ammo) ammo[k] = WEAPONS[k].ammo;
        const label = '🔧 ' + (weapon ? WEAPONS[weapon].name + (WEAPONS[weapon].ammo ? ' · ' + (weapon === 'shotgun' ? shells + '/' + (ammo.shotgun - shells) : Math.ceil(ammo[weapon])) : '') : 'Без оружия') + ' [Q]';
        if (weaponBtn.textContent !== label) weaponBtn.textContent = label;
        const paused = activeDialogue || gameState.modalOpen || isTransitioning;
        zsTick(dt, paused);
        if (paused) { firing = 0; sawSound(false); return; }
        hammerWait = Math.max(0, hammerWait - dt);
        boostTime = Math.max(0, boostTime - dt);
        nailTrace = Math.max(0, nailTrace - dt);
        updateStream(dt);
        updateSwing(dt);
        updateReload(dt);
        moloTime += dt;
        updateThrows(dt);
        moloScorchStep(dt);
        sawSound(isFiring() && weapon === 'grinder');
        zombies.forEach(z => {
          if (z.scene !== gameState.scene) return;
          if (z.hp <= 0) { z.dead += dt; return; }
          z.hit = Math.max(0, z.hit - dt);
          if (z.burn > 0) burnZombie(z, dt);
          z.x = arenaX(z, z.x + z.vx * dt);
          z.vx *= Math.exp(-7 * dt);
          z.air = Math.max(0, z.air + z.vz * dt);
          z.vz = z.air > 0 ? z.vz - 900 * dt : Math.max(0, z.vz);
          if (z.air > 0 || Math.abs(z.vx) > 40) return;
          if (z.stun > 0) { z.stun -= dt; return; }
          if (foamOnNpc.has(z)) { // ослеплён пеной: бредёт наугад
            z.phase += dt * 4;
            z.dir = Math.sin(z.phase * 0.35) > 0 ? 1 : -1;
            z.x = arenaX(z, z.x + z.dir * 14 * dt);
            return;
          }
          const d = gameState.playerX - z.x;
          z.dir = d >= 0 ? 1 : -1;
          const dist = Math.abs(d);
          if (dist > 34 && !z.hit) {
            // рывками, приволакивая ногу
            z.phase += dt * 8;
            const go = z.speed * (0.35 + Math.abs(Math.sin(z.phase))) * dt;
            z.x += d / dist * go;
          }
        });
        zombies = zombies.filter(z => z.dead < zombieGone(z));
      }

      function drawZombies(groundY) {
        zombies.forEach(z => {
          if (z.scene !== gameState.scene) return;
          react(z, z.x, () => {
            // своих ударов у этих зомби нет — замах только для вида, когда дотянулись до героини
            const near = z.hp > 0 && !z.hit && !z.stun && !z.air && !foamOnNpc.has(z) && Math.abs(gameState.playerX - z.x) <= 36;
            const c = near ? (Date.now() / 1000 + zaLook(z).off) % 1.7 : 0;
            if (near && c < 0.55 && !z.swinging) sfxZombieAttack(z.x);
            z.swinging = near && c < 0.55;
            zaDraw(z, z.x, groundY, { dir: z.dir, phase: z.phase, moving: !near, chase: true, hit: z.hit > 0, air: z.air,
              dead: z.hp > 0 ? 0 : z.dead, alpha: Math.max(0, Math.min(1, (zombieGone(z) - z.dead) * 2)),
              atk: near ? zaAttack(z, c < 0.55 ? 0.55 - c : 0, 0.55, c < 0.55 ? 0 : 1.2 - (c - 0.55), 1.2) : undefined });
          });
          if (z.hp > 0 && z.stun > 0) { ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💫', z.x, groundY - 112); }
          if (z.hp > 0 && z.hp < ZOMBIE_HP) {
            ctx.fillStyle = '#111827'; ctx.fillRect(z.x - 18, groundY - 108, 36, 5);
            ctx.fillStyle = '#ef4444'; ctx.fillRect(z.x - 17, groundY - 107, 34 * z.hp / ZOMBIE_HP, 3);
          }
        });
      }

      function drawArm(sx, sy, hx, hy) {
        ctx.lineCap = 'round'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + hx) / 2 - 3, (sy + hy) / 2 + 7, hx, hy); ctx.stroke();
        ctx.strokeStyle = '#4b5563'; ctx.lineWidth = 6; ctx.stroke();
        ctx.fillStyle = '#f8d5b8'; ctx.beginPath(); ctx.arc(hx, hy, 3.5, 0, 7); ctx.fill();
      }

      function drawSaw() {
        const disc = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
        const box = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
        // диск с зубьями, без защитного кожуха
        ctx.save(); ctx.translate(38, -40); ctx.rotate(sawSpin);
        ctx.fillStyle = '#94a3b8'; ctx.beginPath();
        for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = i % 2 ? 16 : 19; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.fill(); disc(0, 0, 14, '#cbd5e1');
        ctx.fillStyle = '#64748b'; ctx.fillRect(-11, -1, 7, 2); ctx.fillRect(4, -1, 7, 2);
        ctx.restore();
        box(10, -38, 18, 17, 5, '#111827');                  // мешок для опилок
        box(9, -51, 25, 15, 7, '#dc2626'); disc(16, -43.5, 6, '#1f2937'); disc(16, -43.5, 2.5, '#475569'); // мотор
        disc(38, -40, 4.5, '#111827');
        // ручка: при атаке тянется на себя
        ctx.save(); ctx.translate(38, -40); ctx.rotate(-0.75 * sawPull);
        ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(4, -20); ctx.stroke();
        box(-6, -28, 18, 9, 4, '#dc2626'); box(-3, -26, 11, 5, 2, '#111827');
        ctx.restore();
        const a = -0.75 * sawPull;
        drawArm(3, -57, 38 + Math.cos(a) * 2 - Math.sin(a) * -24, -40 + Math.sin(a) * 2 + Math.cos(a) * -24);
      }

      function drawHeldHammer(groundY) {
        if (!weapon || heldExt) return;
        const dir = gameState.facing * spinFacing();
        ctx.save();
        ctx.translate(gameState.playerX, groundY + (gameState.isSitting ? 12 : 0));
        ctx.scale(dir, 1);
        drawWeaponArm();
        ctx.restore();
      }
      function drawWeaponArm() { // оружие вместе с рукой, в координатах фигуры
        if (weapon === 'shotgun') {
          ctx.fillStyle = '#7c4a21'; ctx.beginPath(); ctx.moveTo(-8, -50); ctx.lineTo(14, -52); ctx.lineTo(14, -45); ctx.lineTo(-8, -39); ctx.fill();
          ctx.save(); ctx.translate(14, -49); ctx.rotate(reload ? 0.6 : 0); // при перезарядке ствол переломлен
          ctx.fillStyle = '#7c4a21'; ctx.fillRect(2, 0, 13, 4);
          ctx.fillStyle = '#1f2937'; ctx.fillRect(0, -4, 34, 3); ctx.fillRect(0, -1, 34, 2);
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(0, -2, 34, 1);
          if (flash > 0) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.moveTo(34, -2); ctx.lineTo(52, -11); ctx.lineTo(47, -2); ctx.lineTo(54, 6); ctx.fill(); }
          ctx.restore();
          drawArm(3, -57, 13, -45);
        } else if (weapon === 'grinder') {
          if (isFiring()) ctx.translate(Math.random() - 0.5, Math.random() - 0.5);
          drawSaw();
          if (isFiring()) { ctx.fillStyle = '#fbbf24'; for (let i = 0; i < 18; i++) ctx.fillRect(44 + Math.random() * 22, -30 + Math.random() * 24, 3, 1.5); }
        } else if (weapon === 'grenade' || weapon === 'molotov') {
          const { hx, hy, lean } = throwPose();
          ctx.save(); torsoTwist(lean);
          if (throwAnim ? !throwAnim.released : ammo[weapon] > 0) { ctx.save(); ctx.translate(hx + 2, hy - 2); drawThrowable(weapon); ctx.restore(); }
          drawArm(3, -57, hx, hy);
          ctx.restore();
        } else {
          const big = weapon === 'sledge', p = swing ? swing.t / swing.dur : 0;
          const [, hx, hy, deg, len] = swing ? pose(swing.anim, p) : [0, big ? 12 : 15, big ? -44 : -46, big ? 60 : 65, 1];
          const L = big ? 42 : 22;
          if (swing && p > 0.35 && p < 0.72) { // след удара
            for (let i = 1; i <= 5; i++) {
              const q = pose(swing.anim, p - i * 0.035), r = q[3] * Math.PI / 180;
              ctx.fillStyle = 'rgba(226,232,240,' + (0.45 - i * 0.07) + ')';
              ctx.beginPath(); ctx.arc(q[1] + Math.cos(r) * L * q[4], q[2] - Math.sin(r) * L, big ? 8 : 5, 0, 7); ctx.fill();
            }
          }
          if (swing && swing.anim === 'slam' && p > 0.63 && p < 0.9) {
            ctx.fillStyle = 'rgba(161,161,170,.7)';
            for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.arc(46 + i * 9 * (p * 2 - 0.9), -4 - Math.abs(i % 2) * 5, 5, 0, 7); ctx.fill(); }
          }
          const r = deg * Math.PI / 180, ex = hx + Math.cos(r) * L * len, ey = hy - Math.sin(r) * L;
          ctx.lineCap = 'round'; ctx.strokeStyle = weapon === 'wrench' ? '#cbd5e1' : '#a16207'; ctx.lineWidth = big ? 5 : 4;
          ctx.beginPath(); ctx.moveTo(hx - (ex - hx) * 0.2, hy - (ey - hy) * 0.2); ctx.lineTo(ex, ey); ctx.stroke();
          ctx.save(); ctx.translate(ex, ey); ctx.rotate(Math.atan2(ey - hy, ex - hx));
          if (weapon === 'wrench') { ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-2, -7, 10, 5); ctx.fillRect(-2, 2, 10, 5); ctx.fillRect(-5, -7, 6, 14); }
          else { ctx.fillStyle = big ? '#475569' : '#94a3b8'; ctx.fillRect(-(big ? 8 : 4), -(big ? 14 : 8), big ? 16 : 8, big ? 28 : 17); }
          ctx.restore();
          drawArm(3, -57, hx, hy);
        }
      }

      function drawWorkbench(x, groundY) {
        prop(x + 30, groundY, 55, true, '#a16207', () => paintWorkbench(x, groundY));
        const id = x < 2000 ? 'bench_1' : 'bench_2';
        if (broken.has(gameState.scene + ':' + (x + 30)) && hammerFrom !== id) { ctx.fillStyle = '#94a3b8'; ctx.fillRect(x + 50, groundY - 6, 8, 6); ctx.fillStyle = '#a16207'; ctx.fillRect(x + 30, groundY - 4, 20, 4); }
      }
      function paintWorkbench(x, groundY) {
        ctx.fillStyle = '#334155'; ctx.fillRect(x - 56, groundY - 40, 7, 40); ctx.fillRect(x + 49, groundY - 40, 7, 40); ctx.fillRect(x - 52, groundY - 16, 104, 5);
        ctx.fillStyle = '#92400e'; ctx.fillRect(x - 62, groundY - 48, 124, 9);
        // тиски, ящик с инструментом, молоток
        ctx.fillStyle = '#64748b'; ctx.fillRect(x - 48, groundY - 62, 20, 14); ctx.fillRect(x - 41, groundY - 70, 6, 8);
        ctx.fillStyle = '#dc2626'; ctx.fillRect(x - 8, groundY - 64, 34, 16); ctx.fillStyle = '#0f172a'; ctx.fillRect(x + 1, groundY - 68, 16, 4);
        if (hammerFrom !== (x < 2000 ? 'bench_1' : 'bench_2')) {
          ctx.fillStyle = '#a16207'; ctx.fillRect(x + 34, groundY - 53, 20, 4); ctx.fillStyle = '#94a3b8'; ctx.fillRect(x + 50, groundY - 58, 8, 10);
        }
      }
      function drawBarrel(x, groundY, color) {
        prop(x, groundY, 17, false, color, () => paintBarrel(x, groundY, color));
      }
      function paintBarrel(x, groundY, color) {
        ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - 17, groundY - 52, 34, 52, 5); ctx.fill();
        ctx.fillStyle = 'rgba(15,23,42,0.45)'; ctx.fillRect(x - 18, groundY - 40, 36, 4); ctx.fillRect(x - 18, groundY - 16, 36, 4);
        ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x - 11, groundY - 50, 5, 48);
      }
      function drawSlingStand(x, groundY, isNear) {
        const w = 176, top = groundY - 170;
        ctx.fillStyle = '#475569'; ctx.fillRect(x - 70, groundY - 46, 7, 46); ctx.fillRect(x + 63, groundY - 46, 7, 46);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(x - w / 2, top, w, 126);
        ctx.strokeStyle = isNear ? '#fbbf24' : '#1d4ed8'; ctx.lineWidth = 4; ctx.strokeRect(x - w / 2, top, w, 126);
        ctx.fillStyle = '#1d4ed8'; ctx.fillRect(x - w / 2, top, w, 20);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('СХЕМЫ СТРОПОВКИ', x, top + 14);
        // три схемы: крюк, стропы, груз
        [-56, 0, 56].forEach((dx, i) => {
          const cx = x + dx;
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5; ctx.beginPath();
          ctx.arc(cx, top + 30, 3, 0, Math.PI * 1.5);
          const half = [20, 14, 8][i];
          ctx.moveTo(cx, top + 34); ctx.lineTo(cx - half, top + 54); ctx.moveTo(cx, top + 34); ctx.lineTo(cx + half, top + 54); ctx.stroke();
          ctx.fillStyle = '#b45309'; ctx.fillRect(cx - 22, top + 54, 44, 12);
        });
        ctx.fillStyle = '#0f172a'; ctx.font = '600 9px Inter, sans-serif';
        ['• Проверь стропы до подъёма', '• Угол ветвей не более 90°', '• Сигналит один стропальщик'].forEach((t, i) => ctx.fillText(t, x, top + 82 + i * 12, w - 12));
        ctx.fillStyle = '#dc2626'; ctx.font = 'bold 10px Inter, sans-serif';
        ctx.fillText('НЕ СТОЙ ПОД ГРУЗОМ!', x, top + 121);
        if (isNear) drawNameTag(x, top - 8, 'Стенд строповки', true, '[E] Читать правила');
      }

