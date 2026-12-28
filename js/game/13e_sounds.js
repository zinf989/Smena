      // --- ПРОЦЕДУРНЫЕ ЗВУКИ МОЛОТОВА И ЗОМБИ (Web Audio, без файлов) ---
      // Общий мастер-гейн и mute — в ensureAudio (05_queue_weather_sounds.js).
      const ZS_MAX_VOICES = 4, ZS_MAX_IDLE = 2;
      const ZS_COOLDOWN = { hurt: 150, attack: 600, idle: 2500, break: 90, bounce: 70, boom: 120, gore: 350 }; // мс
      let zsBus = null, zsNoise = null, zsFireNodes = null, zsVoices = [], zsIdleIn = 3, zsDuckUntil = 0, zsCrackleIn = 0;
      const zsLast = {};
      const zsRand = (a, b) => a + Math.random() * (b - a);
      const zsDuck = () => performance.now() < zsDuckUntil ? 0.18 : 1; // приглушение фона при гибели

      function zsReady() {
        if (!audioCtx || audioCtx.state !== 'running') return false;
        if (!zsBus) {
          const comp = audioCtx.createDynamicsCompressor();
          comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 8; comp.attack.value = 0.004; comp.release.value = 0.2;
          zsBus = audioCtx.createGain(); zsBus.connect(comp); comp.connect(audioCtx.destination);
          zsNoise = noiseBuffer(2);
        }
        return true;
      }
      const zsPan = x => x === undefined ? 0 : Math.max(-0.7, Math.min(0.7, (x - gameState.playerX) / 500));
      function zsOut(pan) {
        if (!audioCtx.createStereoPanner) return zsBus;
        const p = audioCtx.createStereoPanner(); p.pan.value = pan; p.connect(zsBus);
        return p;
      }
      function zsEnv(out, at, dur, vol, attack = 0.008) {
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        g.connect(out);
        return g;
      }
      // отрезок отфильтрованного шума
      function zsHiss(out, at, dur, type, freq, vol, q = 1, to) {
        const src = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter();
        src.buffer = zsNoise; src.loop = true;
        f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, at);
        if (to) f.frequency.exponentialRampToValueAtTime(to, at + dur);
        src.connect(f); f.connect(zsEnv(out, at, dur, vol));
        src.start(at, Math.random() * 1.5); src.stop(at + dur + 0.05);
      }
      // голосовой тон: пила с хрипотой через фильтр
      function zsTone(out, at, dur, from, to, vol, cutoff, type = 'sawtooth', rough = 0) {
        const o = audioCtx.createOscillator(), f = audioCtx.createBiquadFilter();
        o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + dur);
        f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 3;
        if (rough) {
          const l = audioCtx.createOscillator(), lg = audioCtx.createGain();
          l.frequency.value = rough; lg.gain.value = from * 0.18; l.connect(lg); lg.connect(o.frequency); l.start(at); l.stop(at + dur);
        }
        o.connect(f); f.connect(zsEnv(out, at, dur, vol, 0.03));
        o.start(at); o.stop(at + dur + 0.05);
      }
      // пропускает не чаще кулдауна и не больше лимита голосов; возвращает множитель громкости или 0
      function zsTake(kind, dur) {
        const now = performance.now();
        if (now - (zsLast[kind] || 0) < ZS_COOLDOWN[kind]) return 0;
        zsVoices = zsVoices.filter(v => v.end > now);
        if (kind !== 'break' && kind !== 'boom') { // взрыв не должен пропадать из-за занятых голосов
          if (zsVoices.length >= ZS_MAX_VOICES) return 0;
          if (kind === 'idle' && zsVoices.filter(v => v.kind === 'idle').length >= ZS_MAX_IDLE) return 0;
          zsVoices.push({ kind, end: now + dur * 1000 });
        }
        zsLast[kind] = now;
        return 1 / Math.sqrt(Math.max(1, zsVoices.length));
      }

      function sfxMolotovBreak(x) {
        if (!zsReady()) return;
        const k = zsTake('break', 0.8); if (!k) return;
        const out = zsOut(zsPan(x)), t = audioCtx.currentTime;
        zsHiss(out, t, 0.16, 'lowpass', 700, 0.9);                        // удар
        zsTone(out, t, 0.18, 150, 50, 0.5, 600, 'sine');
        for (let i = 0; i < 7; i++) zsHiss(out, t + 0.02 + Math.random() * 0.25, zsRand(0.03, 0.09), 'bandpass', zsRand(3500, 8500), zsRand(0.25, 0.55), 6); // стекло
        zsHiss(out, t + 0.05, 0.7, 'highpass', 2500, 0.28, 0.7, 6000);    // вспышка пламени
      }
      // щелчок гранаты об асфальт: n — номер отскока, второй тише
      function sfxGrenadeBounce(x, n = 1) {
        if (!zsReady()) return;
        const k = zsTake('bounce', 0.12); if (!k) return;
        const out = zsOut(zsPan(x)), t = audioCtx.currentTime, v = n > 1 ? 0.45 : 1;
        zsHiss(out, t, 0.035, 'bandpass', 2400, 0.55 * v * k, 5);
        zsTone(out, t, 0.09, 1250, 900, 0.09 * v * k, 3000, 'triangle'); // металл
        zsTone(out, t, 0.07, 190, 90, 0.25 * v * k, 700, 'sine');        // камень
      }
      function sfxGrenadeBoom(x) {
        if (!zsReady()) return;
        if (!zsTake('boom', 1.4)) return;
        zsDuckUntil = Math.max(zsDuckUntil, performance.now() + 700);
        const out = zsOut(zsPan(x)), t = audioCtx.currentTime;
        zsTone(out, t, 0.75, 130, 28, 1.1, 500, 'sine');              // бум с падением тона
        zsHiss(out, t, 0.09, 'highpass', 1800, 0.5);                  // разрыв
        zsHiss(out, t, 0.55, 'lowpass', 2600, 0.95, 0.8, 220);        // плотный шум
        for (let i = 0; i < 6; i++) zsHiss(out, t + 0.12 + Math.random() * 0.5, zsRand(0.02, 0.06), 'bandpass', zsRand(1200, 4200), zsRand(0.08, 0.2), 6); // щебень
        [0.17, 0.34, 0.55].forEach((d, i) => zsHiss(zsOut(i % 2 ? 0.45 : -0.45), t + d, 0.75, 'lowpass', 520 - i * 120, 0.3 - i * 0.075, 0.7)); // эхо
      }
      function sfxGore(x) {
        if (!zsReady()) return;
        const k = zsTake('gore', 0.35); if (!k) return;
        const out = zsOut(zsPan(x)), t = audioCtx.currentTime + 0.05;
        zsHiss(out, t, 0.14, 'lowpass', 1400, 0.45 * k, 4, 260);      // шлепок
        zsHiss(out, t + 0.04, 0.05, 'bandpass', 1900, 0.2 * k, 5);    // хруст
        zsHiss(out, t + 0.32, 0.1, 'lowpass', 700, 0.22 * k, 3, 220); // упало
      }
      function sfxZombieIdle(x) {
        if (!zsReady()) return;
        const k = zsTake('idle', 1.1); if (!k) return;
        const out = zsOut(zsPan(x)), t = audioCtx.currentTime, p = zsRand(0.9, 1.1);
        zsTone(out, t, 1, 85 * p, 62 * p, 0.2 * k, 420, 'sawtooth', 23);
        zsHiss(out, t + 0.1, 0.8, 'bandpass', 480 * p, 0.12 * k, 3);
      }
      function sfxZombieAttack(x) {
        if (!zsReady()) return;
        const k = zsTake('attack', 0.45); if (!k) return;
        const out = zsOut(zsPan(x)), t = audioCtx.currentTime, p = zsRand(0.92, 1.08);
        zsTone(out, t, 0.34, 170 * p, 80 * p, 0.34 * k, 900, 'sawtooth', 38);
        zsHiss(out, t, 0.14, 'lowpass', 900, 0.4 * k);
      }
      function sfxZombieHurt(x) {
        if (!zsReady()) return;
        const k = zsTake('hurt', 0.3); if (!k) return;
        const out = zsOut(zsPan(x)), t = audioCtx.currentTime, p = zsRand(0.88, 1.12);
        zsHiss(out, t, 0.24, 'bandpass', 2600 * p, 0.2 * k, 2, 1300);
        zsTone(out, t, 0.2, 210 * p, 120 * p, 0.17 * k, 800, 'sawtooth', 47);
      }
      function sfxPlayerDeath() {
        if (!zsReady()) return;
        zsDuckUntil = performance.now() + 5500;
        const t = audioCtx.currentTime;
        zsTone(zsOut(0), t, 1.1, 75, 28, 0.9, 200, 'sine');               // глухой удар
        zsHiss(zsOut(0), t, 0.3, 'lowpass', 220, 0.7);
        [0.3, 0.72, 0.95, 1.6, 2.15, 2.9, 3.6].forEach((d, i) => {
          const out = zsOut(zsRand(-0.6, 0.6)), at = t + d + zsRand(-0.08, 0.08), v = 1 - i * 0.11;
          zsHiss(out, at, 0.13, 'lowpass', zsRand(700, 1300), 0.55 * v, 5, 250);      // влажный укус
          zsHiss(out, at + 0.07, 0.09, 'bandpass', zsRand(1500, 2400), 0.22 * v, 4);
          if (i % 2 === 0) zsTone(out, at + 0.05, zsRand(0.4, 0.8), zsRand(95, 140), zsRand(60, 80), 0.22 * v, 600, 'sawtooth', zsRand(25, 45));
        });
      }

      // зацикленное горение: гул + шипение
      function zsMakeFire() {
        const src = audioCtx.createBufferSource(), out = audioCtx.createGain(), lfo = audioCtx.createOscillator(), depth = audioCtx.createGain();
        src.buffer = zsNoise; src.loop = true; out.gain.value = 0; out.connect(zsBus);
        const branch = (type, freq, vol) => {
          const f = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
          f.type = type; f.frequency.value = freq; f.Q.value = 0.8; g.gain.value = vol;
          src.connect(f); f.connect(g); g.connect(out);
          return { f, g };
        };
        const roar = branch('lowpass', 420, 0.9), hiss = branch('bandpass', 3200, 0.12);
        lfo.frequency.value = 6.5; depth.gain.value = 0.3; lfo.connect(depth); depth.connect(roar.g.gain);
        src.start(); lfo.start();
        return { out, roar, hiss };
      }
      // level 0..1 — сила огня в сцене, kind — погода
      function zsFire(level, kind) {
        if (!zsReady() || (!level && !zsFireNodes)) return;
        const n = zsFireNodes || (zsFireNodes = zsMakeFire()), t = audioCtx.currentTime, storm = kind === 'storm', rain = kind === 'rain';
        const vol = level * zsDuck() * (storm ? 0.3 : rain ? 0.26 : 0.34);
        n.out.gain.setTargetAtTime(vol, t, 0.2);
        n.roar.f.frequency.setTargetAtTime(storm ? 260 : rain ? 340 : 440, t, 0.3);
        n.hiss.g.gain.setTargetAtTime(storm ? 0.55 : rain ? 0.18 : 0.1, t, 0.3);
        n.hiss.f.frequency.setTargetAtTime(storm ? 5200 : 3200, t, 0.3);
      }
      document.addEventListener('visibilitychange', () => { if (document.hidden && zsFireNodes) zsFireNodes.out.gain.setTargetAtTime(0, audioCtx.currentTime, 0.1); });

      // живые зомби текущей сцены
      const zsLiving = () => (gameState.scene === 'coke' ? (!coke || coke.dead ? [] : coke.down ? coke.zs : coke.boss.out >= 0 ? [coke.boss] : [])
        : zombies.filter(z => z.scene === gameState.scene)).filter(z => z.hp > 0 && Math.abs(z.x - gameState.playerX) < 600);

      function zsTick(dt, paused) {
        let level = 0;
        if (!paused) for (const o of throws) {
          if (o.scene !== gameState.scene) continue;
          if (o.state === 'fire') level = Math.max(level, Math.min(1, 0.3 + (o.dur - o.t)));
          else if (o.state === 'smolder') level = Math.max(level, 0.3 * (1 - o.t / MOLO_SMOLDER));
        }
        zsFire(level, moloKind(gameState.scene));
        if (paused || !zsReady()) return;
        zsCrackleIn -= dt;
        if (level > 0.15 && zsCrackleIn <= 0) { // треск
          const wet = moloKind(gameState.scene) === 'storm';
          zsCrackleIn = zsRand(0.04, wet ? 0.3 : 0.16);
          zsHiss(zsBus, audioCtx.currentTime, zsRand(0.008, 0.03), 'bandpass', wet ? zsRand(900, 1800) : zsRand(1500, 4200), level * zsDuck() * (wet ? 0.15 : 0.35), 4);
        }
        zsIdleIn -= dt;
        if (zsIdleIn <= 0) {
          zsIdleIn = zsRand(3.5, 8);
          const list = zsLiving();
          if (list.length) sfxZombieIdle(list[Math.floor(Math.random() * list.length)].x);
        }
      }

      // ---------- ТЕСТОВАЯ ПАНЕЛЬ (потом уберём). Из консоли: molotovTest.stress() ----------
      function zsStress() {
        const coked = gameState.scene === 'coke';
        if (coked && !(coke && coke.down)) { showToast('В коксовом цехе тест только внизу'); return; }
        for (let i = 0; i < 15; i++) {
          let z;
          const x = gameState.playerX + (i % 2 ? 1 : -1) * (70 + i * 16);
          if (coked) coke.zs.push(z = czZombie(x, coke.side + (i % 3 - 1), false));
          else { spawnZombies(); zombies.splice(-4); z = zombies[zombies.length - 1]; z.x = arenaX(z, x); }
          z.burn = 9; z.burnDps = 8 + Math.random() * 10;
        }
        [-170, 0, 170].forEach(d => zsTestFire(d));
      }
      function zsTestFire(dx) {
        const inCoke = gameState.scene === 'coke' && coke, y = inCoke ? (coke.down ? COKE_DROP + coke.side * 3 : cokeG(0)) : 0;
        const o = { kind: 'molotov', scene: gameState.scene, x0: gameState.playerX, y0: y, x1: gameState.playerX + dx, y1: y, s: inCoke ? coke.side : 0, t: 0, state: 'fly' };
        throws.push(o); moloIgnite(o);
      }
      const molotovTest = {
        break: () => sfxMolotovBreak(), fire: () => zsTestFire(gameState.facing * 120), idle: () => sfxZombieIdle(),
        attack: () => sfxZombieAttack(), hurt: () => sfxZombieHurt(), death: () => sfxPlayerDeath(), stress: zsStress,
        weather: () => { const k = Object.keys(WEATHER); setWeather(k[(k.indexOf(gameState.weather) + 1) % k.length]); },
        mute: () => toggleSound()
      };
      window.molotovTest = molotovTest;
      Object.assign(molotovTest, { // граната: из консоли grenadeTest.boom(), .bounce(), .gore(), .blast()
        bounce: () => { sfxGrenadeBounce(undefined, 1); setTimeout(() => sfxGrenadeBounce(undefined, 2), 300); },
        boom: () => sfxGrenadeBoom(), gore: () => sfxGore(),
        blast: () => { // взрыв перед героиней без урона
          const y = gameState.scene === 'coke' && coke ? (coke.down ? COKE_DROP + coke.side * 3 : cokeG(0)) : 0;
          grenadeBlast({ scene: gameState.scene, x1: gameState.playerX + gameState.facing * 140, y1: y, s: coke ? coke.side : 0 }, []);
        }
      });
      window.grenadeTest = molotovTest;

      const zsPanel = document.createElement('div');
      zsPanel.style.cssText = 'position:fixed;right:8px;top:60px;z-index:55;display:none;grid-template-columns:1fr 1fr;gap:5px;width:250px;padding:8px;border-radius:12px;background:rgba(15,23,42,.92);border:1px solid #38bdf8';
      zsPanel.innerHTML = [['break', '🍾 Разбитие'], ['fire', '🔥 Огонь'], ['idle', 'Зомби: хрип'], ['attack', 'Зомби: атака'], ['hurt', 'Зомби: урон'],
        ['death', 'Добивание'], ['bounce', '💣 Отскок'], ['boom', '💥 Взрыв'], ['gore', 'Обломки'], ['blast', 'Взрыв на сцене'], ['stress', '15 зомби в огне'], ['weather', '🌧 Погода'], ['mute', '🔊 Звук вкл/выкл'], ['close', '✕ Закрыть']]
        .map(([id, name]) => `<button type="button" data-zs="${id}" style="background:#334155;color:#fff;border-radius:8px;padding:8px 4px;font:700 12px Inter,sans-serif">${name}</button>`).join('');
      document.body.appendChild(zsPanel);
      zsPanel.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        b.blur(); loadSfx(); ensureAudio();
        if (b.dataset.zs === 'close') zsPanel.style.display = 'none';
        else setTimeout(molotovTest[b.dataset.zs], 40); // даём звуку проснуться после первого нажатия
      });
      const openSoundTest = () => { zsPanel.style.display = 'grid'; };
