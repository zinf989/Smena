      // --- ЗВУКИ: шаги и фоны локаций (выключаются общей кнопкой звука) ---
      // грузятся вместе с остальными звуками по первому касанию
      for (const k of ['steps', 'shop_amb', 'hum', 'wind', 'birds', 'crowd', 'keys_get', 'key_open', 'keyboard']) SFX_DATA[k] = 'sound/' + k + '.mp3';

      // громкости: меняйте здесь
      const VOL = { step: 0.2, npcStep: 0.22, shop: 0.4, shopRoom: 0.16, shopDoor: 0.3, hum: 0.55, wind: 0.45, birds: 0.3, crowd: 0.45, keys: 0.55 };
      const HEAR_DIST = 420; // дальше этого шаги НПС не слышны
      const audioLive = () => audioCtx && audioCtx.state === 'running' && !soundMuted && !mmOpen && !document.hidden;

      let lastStepNo = 0;
      function playStep(volume, muffled) {
        const buf = sfxBuffers.steps;
        if (!buf || !audioLive()) return;
        const n = (lastStepNo + 1 + Math.floor(Math.random() * 5)) % 6; // не тот же, что в прошлый раз
        lastStepNo = n;
        const src = audioCtx.createBufferSource(), gain = audioCtx.createGain();
        src.buffer = buf; src.playbackRate.value = 0.94 + Math.random() * 0.12;
        gain.gain.value = volume * (0.85 + Math.random() * 0.3);
        let out = src;
        if (muffled) { const f = audioCtx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1300; src.connect(f); out = f; }
        out.connect(gain); gain.connect(audioCtx.destination);
        src.start(0, n * 0.35, 0.3);
      }

      // Иванна: шаг на каждые пол-оборота фазы ходьбы, поэтому чем быстрее движение, тем чаще шаги
      let heroHalf = -1, heroX = 0;
      function heroSteps() {
        const coking = gameState.scene === 'coke';
        const phase = coking ? (coke.moved && coke.jump < 0 && !coke.fall ? coke.run : 0) : gameState.walkPhase;
        const moved = Math.abs(gameState.playerX - heroX) > 0.3;
        heroX = gameState.playerX;
        if (!phase) { heroHalf = -1; return; }
        const half = Math.floor(phase / Math.PI);
        if (half !== heroHalf && (moved || coking)) { heroHalf = half; playStep(VOL.step); }
      }

      // НПС: следим за идущими фигурами рядом; не больше двух и не чаще 4 шагов в секунду
      let walkers = [], seenNow = [], lastNpcStep = 0;
      const baseDrawCharacter = drawCharacter;
      drawCharacter = function (x, y, o = {}) {
        const phase = reactionWalk || o.walkPhase;
        if (!o.isPlayer && phase && Math.abs(x - gameState.playerX) < HEAR_DIST) seenNow.push({ x, y, phase });
        return baseDrawCharacter(x, y, o);
      };
      function npcSteps() {
        const prev = walkers, now = performance.now();
        const dist = w => Math.abs(w.x - gameState.playerX);
        walkers = seenNow.map(w => {
          const old = prev.find(p => Math.abs(p.x - w.x) < 12 && Math.abs(p.y - w.y) < 30);
          return { ...w, half: Math.floor(w.phase / Math.PI), old, moving: !!old && Math.abs(old.x - w.x) > 0.2 };
        });
        seenNow = [];
        walkers.filter(w => w.moving).sort((a, b) => dist(a) - dist(b)).slice(0, 2).forEach(w => {
          if (w.half === w.old.half || now - lastNpcStep < 240) return;
          lastNpcStep = now;
          playStep(VOL.npcStep * (1 - dist(w) / HEAR_DIST), true);
        });
      }

      // кусок звука с плавным входом и выходом, со случайного места файла
      function playPiece(name, len, fade, out) {
        const buf = sfxBuffers[name];
        const src = audioCtx.createBufferSource(), gain = audioCtx.createGain(), at = audioCtx.currentTime;
        len = Math.min(len, buf.duration - 0.2);
        src.buffer = buf;
        gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(1, at + fade);
        gain.gain.setValueAtTime(1, at + len - fade); gain.gain.linearRampToValueAtTime(0, at + len);
        src.connect(gain); gain.connect(out);
        src.start(at, 0.1 + Math.random() * Math.max(0, buf.duration - 0.2 - len), len);
      }

      // фон из случайных кусков внахлёст — повтор не угадывается
      const beds = {};
      function bed(name, volume) {
        if (!sfxBuffers[name]) return;
        let b = beds[name];
        const t = audioCtx.currentTime;
        if (!b) {
          if (!volume) return;
          b = beds[name] = { gain: audioCtx.createGain(), next: 0 };
          b.gain.gain.value = 0;
          b.filter = audioCtx.createBiquadFilter(); b.filter.type = 'lowpass'; b.filter.frequency.value = 20000;
          b.gain.connect(b.filter); b.filter.connect(audioCtx.destination);
        }
        b.gain.gain.setTargetAtTime(volume, t, name === 'shop_amb' ? 0.15 : 0.4);
        if (volume && t >= b.next) {
          const len = name === 'hum' ? 4 : 7 + Math.random() * 4;
          playPiece(name, len, 1.2, b.gain);
          b.next = t + Math.min(len, sfxBuffers[name].duration - 0.2) - 1.2;
        }
      }

      // стук клавиатуры: чем ближе к тому, кто сидит за ПК, тем громче
      function typists() {
        const s = gameState.scene;
        if (/^room_(master|econ|chief)$/.test(s) && (lightsOff() || isZhdcInfected())) return [];
        if (s === 'room_master') return [master.state === 'sit' && master.x, seat && 330];
        if (s === 'room_econ') return [400, 690]; // экономист и кладовщик
        if (s === 'room_chief') return [!tea.out && chief.state === 'sit' && chief.x];
        if (s === 'room_ot') return [otStep >= 4 && 728]; // до инструктажа инженер ждёт Иванну
        if (s === 'room_pass') return [!passIssuing && PASS_WINDOW_X];
        return [];
      }
      let keysGain = null;
      function keyboardSound() {
        const near = Math.min(...typists().filter(x => typeof x === 'number').map(x => Math.abs(gameState.playerX - x)));
        const volume = near === Infinity ? 0 : VOL.keys * Math.max(0.12, 1 - near / 600);
        if (!keysGain) {
          if (!volume || !sfxBuffers.keyboard) return;
          const src = audioCtx.createBufferSource(); src.buffer = sfxBuffers.keyboard; src.loop = true;
          keysGain = audioCtx.createGain(); keysGain.gain.value = 0;
          src.connect(keysGain); keysGain.connect(audioCtx.destination); src.start();
        }
        keysGain.gain.setTargetAtTime(volume, audioCtx.currentTime, 0.12);
      }

      let birdsAt = 0, birdsGain = null;
      function ambience() {
        const s = gameState.scene, street = s === 'checkpoint_street', outside = street || s === 'yard';
        const toBreaker = Math.abs(gameState.playerX - BREAKER_X);
        keyboardSound();
        // в кабинетах ЖДЦ цех слышен приглушённо; у начальника при открытой двери — громче
        const inRoom = /^room_(master|econ|chief|food)$/.test(s), doorOpen = s === 'room_chief' && chief.doorT > 0;
        bed('shop_amb', s === 'workshop' ? VOL.shop : doorOpen ? VOL.shopDoor : inRoom ? VOL.shopRoom : 0);
        if (beds.shop_amb) beds.shop_amb.filter.frequency.setTargetAtTime(doorOpen ? 3500 : inRoom ? 700 : 20000, audioCtx.currentTime, 0.15);
        bed('wind', outside ? VOL.wind : 0);
        bed('hum', s === 'workshop' && workshopLightsOn && !isZhdcInfected() && toBreaker < 230 ? VOL.hum * Math.min(1, (230 - toBreaker) / 150) : 0);
        // гул толпы на остановке: только когда собралось хотя бы 4 человека, чем дальше — тем тише
        const people = street ? eveningGathered() : 0;
        const far = Math.max(0, Math.abs(gameState.playerX - 650) - 500);
        bed('crowd', people >= 4 ? VOL.crowd * Math.min(1, people / 12) * Math.max(0.2, 1 - far / 900) : 0);
        if (!birdsGain) { birdsGain = audioCtx.createGain(); birdsGain.connect(audioCtx.destination); }
        birdsGain.gain.setTargetAtTime(outside ? VOL.birds : 0, audioCtx.currentTime, 0.3);
        if (!outside) { birdsAt = 0; return; }
        const t = audioCtx.currentTime, pause = () => street ? 2 + Math.random() * 4 : 10 + Math.random() * 14;
        if (!birdsAt) birdsAt = t + (street ? 1 : 5);
        if (t >= birdsAt && sfxBuffers.birds) {
          const len = 3 + Math.random() * 4;
          playPiece('birds', len, 0.8, birdsGain);
          birdsAt = t + len + pause();
        }
      }

      let ambAt = 0;
      (function audioTick(now) {
        requestAnimationFrame(audioTick);
        heroSteps(); npcSteps();
        if (!audioCtx || now - ambAt < 100) return;
        ambAt = now;
        if (audioLive()) ambience();
        else for (const g of [...Object.values(beds).map(b => b.gain), birdsGain, keysGain]) if (g) g.gain.setTargetAtTime(0, audioCtx.currentTime, 0.1);
      })(0);
