      // --- ПОЛОТЕНЦЕ: РЕАКЦИИ ---
      const TOWEL_TALK = { // с кем можно говорить: id объекта → имя и реплика
        worker_sanya: ['Саня', 'Иванна, ты что, из бани прямо в цех? Переоденься, потом поговорим!'],
        worker_oleg: ['Олег', 'Ничего себе спецодежда! Иди оденься, тут металл кругом.'],
        master: ['Мастер участка', 'Иванна! В таком виде я с тобой работу обсуждать не буду. Марш переодеваться!'],
        economist: ['Экономист', 'Иванна, у нас тут кабинет, а не предбанник. Оденься, пожалуйста.'],
        storekeeper: ['Кладовщик', 'В полотенце на склад не обслуживаю. Сначала оденься!'],
        ot_engineer: ['Инженер', 'Это грубейшее нарушение охраны труда! Немедленно переоденьтесь.'],
        pass_clerk: ['Отдел пропусков', 'Девушка, вы на заводе! Оденьтесь, потом подходите.'],
        canteen_server: ['Повар', 'В столовую в полотенце нельзя, это же санитария! Переоденьтесь.'],
        cp_guard_left: ['Охранник Сергей', 'Стоп! В полотенце через проходную не ходят. Оденьтесь.'],
        cp_guard_right: ['Охранник Андрей', 'Иванна, это что за форма одежды? Переоденьтесь!'],
        cp_booth: ['Дежурный охраны', 'Сначала оденьтесь, потом будут вопросы.'],
        door_204: ['Елена Петровна Ковалёва (бухгалтер)', 'Иванна, что за вид?! Приходи в бухгалтерию одетой.']
      };

      // штраф и минус репутация — один раз за смену
      function bossTowel() {
        const first = !shiftFlags.towel.boss;
        shiftFlags.towel.boss = true;
        const fine = first ? Math.round(shiftEarned * 0.1) : 0;
        startDialogue([bossSay('Ого! Иванна, ты чего в одном полотенце по цеху ходишь?! Быстро в СБО, вытирайся и одевайся в робу!'
          + (fine ? ' И штраф: минус 10% от заработанного за смену (' + fine + ' монет).' : ''))], () => {
          if (!first) return;
          changeDisp('boss', -3);
          if (fine) { shiftEarned -= fine; takeCoins(fine); }
        });
      }

      // разговор в полотенце (в СБО это нормально); true — обычный разговор не начинаем
      function towelTalk(near) {
        if (gameState.playerOutfit !== 'towel' || gameState.scene.startsWith('sbo_')) return false;
        if (near.id === 'boss') { bossTowel(); return true; }
        const who = TOWEL_TALK[near.id];
        if (who) startDialogue([{ speaker: who[0], mood: 'angry', ivanna: 'scared', text: who[1] }]);
        return !!who;
      }

      const ZHENYA_TOWEL = [
        'Иванна, тебе даже полотенце идёт лучше, чем некоторым вечернее платье.',
        'Вот это да! Сегодня в кабинете сразу стало светлее.',
        'Розовый — определённо твой цвет. Выглядишь чудесно!',
        'С такой улыбкой тебе и роба не нужна, чтобы всех сразить. Но ты не простудись!',
        'Свежая, сияющая, красивая… Прямо весна посреди коксохима!'
      ];
      let zhenyaTowelNo = 0;
      function zhenyaTowel() {
        startDialogue([{ speaker: 'Женя', mood: 'towel', ivanna: 'laugh', text: ZHENYA_TOWEL[zhenyaTowelNo++ % ZHENYA_TOWEL.length] }]);
      }

      // начальник сам замечает Иванну: сидя в кабинете или выйдя в цех
      function bossSeesTowel() {
        if (gameState.playerOutfit !== 'towel' || shiftFlags.towel.boss || mmOpen || activeDialogue || gameState.modalOpen || isTransitioning) return;
        if (escort) { shiftFlags.towel.boss = true; return; } // уже наказывает инспектор
        const sees = gameState.scene === 'room_chief' ? !tea.out && chief.state === 'sit'
          : gameState.scene === 'workshop' && tea.out && Math.abs(gameState.playerX - tea.walkX) < 330;
        if (sees) { gameState.isMovingLeft = gameState.isMovingRight = false; bossTowel(); }
      }

      // --- ДОСТИЖЕНИЯ ---
      const ACH_CATS = ['Общие', 'ЖДЦ', 'СБО', 'Проходная', 'Столовая', 'КЦ', 'УПУ', 'РМЦ', 'Пожарная часть', 'ГСС', 'УХПК', 'СПЦ', 'АТЦ', 'Лаборатория', 'Медсанчасть'];
      // свои картинки: впишите путь в img, например 'pictures/achievements/first_day.png'
      const ACHIEVEMENTS = [
        { id: 'first_day', cat: 'Общие', name: 'Отработать первый день', text: 'Выполните квест «Первый рабочий день».', img: '',
          icon: '<circle cx="32" cy="32" r="15" fill="#ffd23f"/><path d="M32 6v7M32 51v7M6 32h7M51 32h7M14 14l5 5M45 45l5 5M50 14l-5 5M19 45l-5 5" stroke="#ffd23f" stroke-width="5"/><path d="M24 32l6 6 11-12" fill="none" stroke="#7c3f00" stroke-width="5"/>',
          done: () => introStep === 3 },
        { id: 'tree_zhenya', cat: 'Общие', name: 'Свалить ёлку на Женю', text: 'Подстройте Жене встречу с ёлкой.', img: '',
          icon: '<g transform="rotate(62 32 36)"><path d="M32 6l13 18h-7l13 18H13l13-18h-7z" fill="#22a852"/><path d="M28 42h8v12h-8z" fill="#8b5a2b"/></g><path d="M10 14l8 6M20 6l4 10" stroke="#ffd23f" stroke-width="4"/>',
          done: () => tree.pinned || tree.hit },
        { id: 'first_weapon', cat: 'ЖДЦ', name: 'Купить первое оружие', text: 'Купите оружие у кладовщика.', img: '',
          icon: '<path d="M12 52l26-26" stroke="#a0662f" stroke-width="8" stroke-linecap="round"/><path d="M28 12l12-6 18 18-6 12-7-3-14-14z" fill="#cbd5e1" stroke="#64748b" stroke-width="3"/>',
          done: () => !cheats.arsenal && owned.size > 0 },
        { id: 'first_pass', cat: 'Проходная', name: 'Получить свой первый пропуск', text: 'Оформите пропуск в отделе пропусков.', img: '',
          icon: '<rect x="10" y="14" width="44" height="36" rx="4" fill="#f8fafc"/><rect x="10" y="14" width="44" height="9" fill="#2563eb"/><circle cx="23" cy="33" r="6" fill="#64748b"/><path d="M15 46c1-9 15-9 16 0zM36 30h13M36 37h13M36 44h9" fill="#64748b" stroke="#64748b" stroke-width="3"/>',
          done: () => gameState.hasPass },
        { id: 'first_lunch', cat: 'Столовая', name: 'Купить еду в столовой', text: 'Возьмите свой первый обед.', img: '',
          icon: '<rect x="8" y="42" width="48" height="8" rx="3" fill="#a0662f"/><path d="M14 40a18 18 0 0 1 36 0z" fill="#cbd5e1"/><circle cx="32" cy="19" r="4" fill="#ffd23f"/>',
          done: () => !!lunch },
        { id: 'lunch_10', cat: 'Столовая', name: 'Покушать 10 раз', text: 'Пообедайте в столовой 10 раз.', img: '',
          icon: '<circle cx="32" cy="32" r="21" fill="#f8fafc"/><text x="32" y="41" text-anchor="middle" font-size="24" font-weight="900" fill="#c2410c">10</text>',
          progress: () => Math.min(meals, 10) + '/10', done: () => meals >= 10 }
      ];
      const ACH_KEY = 'smena.ach';
      let achGot = {};
      try { achGot = JSON.parse(localStorage.getItem(ACH_KEY)) || {}; } catch (e) {}
      let meals = 0; // сколько обедов доедено за всё время
      try { meals = Number(localStorage.getItem('smena.meals')) || 0; } catch (e) {}
      function countMeal() {
        if (!lunch || lunch.state !== 'dirty' || lunch.counted) return;
        lunch.counted = true; meals++;
        try { localStorage.setItem('smena.meals', meals); } catch (e) {}
      }

      const achIcon = a => a.img ? `<img src="${a.img}" alt="">`
        : `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="6" fill="#3b2b52"/>${a.icon}</svg>`;

      const achStyle = document.createElement('style');
      achStyle.textContent = `
      .ach{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;background:#171210;color:#e9e2d6;font-family:Inter,sans-serif;text-align:center}
      .ach header{display:flex;align-items:center;gap:10px;padding:8px 12px;border-bottom:2px solid #6b4e1f}
      .ach header b{flex:1;text-align:left;font-size:17px;color:#f0c25a}
      .ach header span{font-size:11px;color:#b8ab98}
      .ach header button{padding:7px 12px;border:1px solid #a8813a;border-radius:8px;background:#2a211b;color:#fff;font-weight:800}
      .ach main{flex:1;min-height:0;overflow-y:auto;touch-action:pan-y;display:grid;grid-template-columns:repeat(5,1fr);gap:10px;padding:12px;align-content:start}
      .ach .cat{border:0;background:none;color:inherit;padding:0;display:flex;flex-direction:column;align-items:center;gap:5px}
      .ach .star{width:min(84px,100%);aspect-ratio:1;background:#c89b3c;display:grid;place-items:center}
      .ach .star i{width:86%;height:86%;border-radius:50%;background:radial-gradient(circle,#4a3420,#1d1410);display:grid;place-items:center;padding:2px;font:800 11px/1.15 Inter,sans-serif;overflow-wrap:anywhere}
      .ach .bar{width:min(90px,100%);height:14px;position:relative;background:#000;border:1px solid #6b4e1f;border-radius:4px;overflow:hidden}
      .ach .bar u{position:absolute;inset:0 auto 0 0;background:#4f8f2f}
      .ach .bar em{position:relative;display:block;font:700 10px/12px Inter,sans-serif}
      .ach main.list{grid-template-columns:repeat(4,1fr)}
      .ach .card{background:#27211d;border:1px solid #43372c;border-radius:6px;padding:7px;display:grid;grid-template-columns:54px 1fr;gap:6px;align-content:start;font-size:11px;text-align:left}
      .ach .card svg,.ach .card img{width:54px;height:54px;object-fit:cover}
      .ach .card strong{grid-column:1/-1;color:#f0c25a;font-size:12px}
      .ach .card:not(.got) svg,.ach .card:not(.got) img{filter:grayscale(1) brightness(.65)}
      .ach .card:not(.got) strong{color:#9a9086}
      .ach .card.got{border-color:#c89b3c}
      .phone-screen .ach{padding-top:14px}
      .phone-screen .ach main{grid-template-columns:repeat(3,1fr);gap:6px;padding:8px}
      .phone-screen .ach .card{grid-template-columns:1fr;justify-items:center;text-align:center;padding:5px;font-size:9.5px;overflow-wrap:anywhere}
      .phone-screen .ach .card svg,.phone-screen .ach .card img{width:46px;height:46px}
      .phone-screen .ach .card strong{font-size:10px}
      .phone-screen .ach .star i{font-size:9px}
      #main-menu nav button{padding:10px 18px!important}
      #ach-banner{position:fixed;inset:auto auto 14px 50%;transform:translateX(-50%);margin:0;width:min(440px,92vw);padding:8px 14px 8px 8px;border:3px solid #e0ac3c;border-radius:14px;background:linear-gradient(#a3201a,#4d0b08);box-shadow:0 0 22px #ffb52e,inset 0 0 0 2px #5a3b08;color:#fff;pointer-events:none;overflow:visible;font-family:Inter,sans-serif;text-align:center}
      #ach-banner:popover-open{display:flex;align-items:center;gap:10px;animation:ach-in .45s ease-out}
      #ach-banner svg,#ach-banner img{width:56px;height:56px;border:3px solid #f3c64f;border-radius:10px;flex:none}
      #ach-banner div{flex:1}
      #ach-banner small{display:block;color:#ffe29a;font-size:12px}
      #ach-banner b{font-size:21px;text-shadow:0 2px 3px #000}
      @keyframes ach-in{from{opacity:0;margin-bottom:-60px;filter:brightness(2.5)}}`;
      document.head.append(achStyle);

      const achBanner = document.createElement('div');
      achBanner.id = 'ach-banner'; achBanner.popover = 'manual'; achBanner.setAttribute('role', 'status');
      document.body.append(achBanner);

      let achAudio = null;
      function achSound() { // фанфара без звукового файла
        if (soundMuted) return;
        try {
          achAudio = achAudio || new (window.AudioContext || window.webkitAudioContext)();
          achAudio.resume();
          [[523, 0], [659, .11], [784, .22], [1047, .34], [784, .34], [1319, .34]].forEach(([f, t]) => {
            const o = achAudio.createOscillator(), g = achAudio.createGain(), at = achAudio.currentTime + t;
            o.type = 'triangle'; o.frequency.value = f;
            g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.16, at + .03);
            g.gain.exponentialRampToValueAtTime(.001, at + (t < .3 ? .35 : 1.3));
            o.connect(g).connect(achAudio.destination); o.start(at); o.stop(at + 1.4);
          });
        } catch (e) {}
      }

      const achQueue = [];
      let achShowing = false;
      function achNext() {
        const a = achQueue.shift();
        achShowing = !!a;
        if (!a) return;
        achBanner.innerHTML = `${achIcon(a)}<div><small>Достижение получено</small><b>${a.name}</b></div>`;
        if (achBanner.showPopover) achBanner.showPopover();
        achSound();
        setTimeout(() => { if (achBanner.hidePopover) achBanner.hidePopover(); setTimeout(achNext, 300); }, 4500);
      }

      function achCheck() {
        if (mmOpen) return;
        ACHIEVEMENTS.forEach(a => {
          if (achGot[a.id] || !a.done()) return;
          achGot[a.id] = 1;
          try { localStorage.setItem(ACH_KEY, JSON.stringify(achGot)); } catch (e) {}
          achQueue.push(a);
          if (!achShowing) achNext();
        });
      }
      setInterval(() => { countMeal(); achCheck(); bossSeesTowel(); }, 250);

      // экран: категории → достижения локации; host — главное меню или экран телефона
      function openAchievements(host) {
        host.querySelector(':scope > .ach')?.remove();
        const box = document.createElement('div');
        box.className = 'ach';
        host.append(box);
        const draw = cat => {
          const list = ACHIEVEMENTS.filter(a => !cat || a.cat === cat);
          box.innerHTML = `<header><button type="button" data-a="back">Назад</button><b>${cat || 'Достижения'}</b><span>Получено: ${list.filter(a => achGot[a.id]).length} из ${list.length}</span></header><main class="${cat ? 'list' : ''}"></main>`;
          const main = box.querySelector('main');
          if (cat) {
            main.innerHTML = list.map(a => `<div class="card${achGot[a.id] ? ' got' : ''}">${achIcon(a)}<div>${a.text}${a.progress ? ' ' + a.progress() : ''}</div><strong>${a.name}</strong></div>`).join('')
              || '<p style="grid-column:1/-1">Здесь пока нет достижений.</p>';
            return;
          }
          const spikes = 'polygon(' + Array.from({ length: 40 }, (_, i) => {
            const r = i % 2 ? 43 : 50, q = i * Math.PI / 20;
            return (50 + r * Math.sin(q)).toFixed(1) + '% ' + (50 - r * Math.cos(q)).toFixed(1) + '%';
          }).join() + ')';
          main.innerHTML = ACH_CATS.map(c => {
            const all = ACHIEVEMENTS.filter(a => a.cat === c);
            const p = all.length ? Math.round(100 * all.filter(a => achGot[a.id]).length / all.length) : 0;
            return `<button type="button" class="cat" data-cat="${c}"><span class="star" style="clip-path:${spikes}"><i${/[^ ]{10}/.test(c) ? ' style="font-size:8.5px"' : ''}>${c}</i></span><span class="bar"><u style="width:${p}%"></u><em>${p}%</em></span></button>`;
          }).join('');
        };
        let current = null;
        box.addEventListener('click', e => {
          e.stopPropagation();
          const cat = e.target.closest('[data-cat]');
          if (cat) draw(current = cat.dataset.cat);
          else if (e.target.closest('[data-a="back"]')) {
            if (current) draw(current = null); else box.remove();
          }
        });
        draw(null);
      }

      // кнопка в главном меню
      const achMenuBtn = document.querySelector('#main-menu [data-mm="gallery"]').cloneNode(true);
      achMenuBtn.dataset.mm = 'ach'; achMenuBtn.textContent = 'Достижения';
      document.querySelector('#main-menu [data-mm="exit"]').before(achMenuBtn);
      achMenuBtn.addEventListener('click', () => openAchievements(mm('main-menu')));

      // иконка в телефоне
      const achApp = document.createElement('button');
      achApp.type = 'button'; achApp.className = 'phone-app';
      achApp.innerHTML = '<span class="phone-app-icon" style="background:linear-gradient(#f3c64f,#a86a12)"><svg width="27" height="27" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M7 3h10v2h4v2a5 5 0 0 1-4.5 5A5 5 0 0 1 13 14.900V18h3v3H8v-3h3v-3.100A5 5 0 0 1 7.500 12 5 5 0 0 1 3 7V5h4zM5 7a3 3 0 0 0 2 2.800V7zm12 0v2.800A3 3 0 0 0 19 7z"/></svg></span>Достижения';
      document.querySelector('#game-phone .phone-apps').append(achApp);
      achApp.addEventListener('click', () => openAchievements(document.querySelector('#game-phone .phone-screen')));
      document.getElementById('game-phone').addEventListener('close', () => document.querySelector('.phone-screen > .ach')?.remove());
