      // --- ДИАЛОГИ ЖЕНИ ---
      // Поля: q - реплика Жени, yes / no - [ответ Иванны, реакция, очки, настроение реакции]
      const ZHENYA_TALKS = [
        { q: 'О, Иванна, привет! Тоже по бумагам в заводоуправление?', plain: [
          { speaker: 'Иванна', text: 'Привет, Женя! Да, дел сегодня хватает.' },
          { speaker: 'Женя', text: 'Бухгалтерия в 204-м. Только без подписи начальника туда не суйся.' }] },
        { q: 'Мне нужна модель. Тебе повезло: сниматься у меня мечтают многие.',
          yes: ['Ой, правда? Давай!', 'Ещё бы.', 6], no: ['Мне некогда позировать.', 'Упускаешь шанс войти в историю.', -4] },
        { q: 'Наденешь косплей, я сниму. Фото выложу у себя, с моим логотипом крупно.',
          yes: ['Хочу образ Се Ляня!', 'Да хоть кого, главное - свет мой.', 8], no: ['Только ради твоего логотипа?', 'А ради чего ещё?', -5] },
        { q: 'Купил объектив. Скинешься 30 монет? Ты же тоже будешь на фото.',
          yes: ['Ладно, держи.', 'Умница.', 7], no: ['Сам покупай!', 'Жадность не фотогенична.', -4], cost: 30 },
        { q: 'Я выложил шедевр. Поставь лайк и напиши, что я гений.',
          yes: ['Написала!', 'Честность украшает.', 4], no: ['Гений? Серьёзно?', 'Зависть, понимаю.', -5] },
        { q: 'Отретушировал твоё фото с пропуска. Теперь почти достойно стоять рядом с моими.',
          yes: ['Ух ты, спасибо!', 'Не благодари. Хотя нет, благодари.', 4], no: ['А чем оно было плохое?!', 'Всем.', -4] },
        { q: 'Сегодня буду играть в Factorio, катать в завод после завода. Слышала о такой?',
          yes: ['Да… что-то слышала.', 'Уже неплохо. Потом расскажу про свои конвейеры.', 5], no: ['Мне это не интересно.', 'Ну и ладно.', -4] },
        { q: 'Пошли, угощаю кофе. Заодно покажу 200 своих новых снимков.',
          yes: ['Пошли!', 'За мной. Начнём с первого снимка.', 8], no: ['Двести?!', 'Это только за вторник.', -5], coffee: 'zhenya' },
        { q: 'Угости кофе, карту дома оставил. В следующий раз я. Наверное.',
          yes: ['Ладно, угощу.', 'Я в тебе не сомневался.', 6], no: ['Ты и в прошлый раз так говорил!', 'И в прошлый раз это было правдой. Наверное.', -4], coffee: 'player' },
        { q: 'Всё равно идёшь наверх? Занеси мою бумажку.',
          yes: ['Давай.', 'Я знал, что ты не занята.', 5], no: ['У тебя ноги есть.', 'Я берегу их для съёмок.', -4] },
        { q: 'Есть топовое аниме. Мой вкус безупречен, записывай.',
          yes: ['Записываю!', 'Правильно. Спорить всё равно бесполезно.', 5], no: ['У меня свой список.', 'Значит, неправильный.', -3] },
        { q: 'Опять свой «дьявольский культ»? Посмотри лучше нормальный боевик.',
          yes: ['Ну ладно, гляну.', 'Вот и умница.', 4], no: ['Не трогай Вэй Усяня!', 'Всё, всё, не кипятись.', -4] },
        { q: 'Только не рассказывай про дорамы. Давай про меня.',
          yes: ['Ну давай про тебя.', 'Лучший выбор.', 6], no: ['А я всё равно расскажу!', 'Мне надо проверить камеру.', -6], leave: true },
        { q: 'Слушай, а «Хаски и его белый кот» - это про собаку и кота?',
          yes: ['Нет, смотри, это про…', 'Только коротко. Я уже жалею, что спросил.', 3], no: ['Идиот, ты всё опять не так понял.', 'Я?! Это у книги название такое.', -5] },
        { q: 'Косплей Хуа Чэна заказали. Расскажи, кто это, а деньги за съёмку мои.',
          yes: ['Слушай! Это из «Благословения небожителей»…', '(Полчаса спустя.) Полезная ты.', 7], no: ['Сам гугли, раз деньги твои.', 'Как негостеприимно.', -4] },
        { q: 'Дай почитать мангу. Верну. Когда-нибудь.',
          yes: ['Только аккуратно!', 'Я аккуратен со всем, что попадает в кадр.', 5], no: ['Ты прошлый том кофе залил!', 'Это был художественный эффект.', -4] },
        { q: 'Скоро косплей-фест. Пойдёшь со мной? Понесёшь технику.',
          yes: ['Ура, фестиваль!', 'Штатив тяжёлый. Зато компания великолепная - я.', 9], no: ['Носильщика поищи другого.', 'Ты многое теряешь.', -5] },
        { q: 'Мне нравятся девушки с большой кхм… душой. Они отлично выходят в разных позах в кадре.',
          yes: ['Если образ смотрится довольно хорошо, то почему бы и нет.', 'Вот! Наконец-то профессиональный подход.', 5], no: ['А как же остальные качества? Неужели это не важно?', 'А зачем…?', -4] },
        { q: 'С какой стороны я красивее: слева или справа?',
          yes: ['С обеих.', 'Правильный ответ.', 5], no: ['Со спины.', 'Очень грубо.', -6] },
        { q: 'Участвую в фотоконкурсе. Проголосуй и собери голоса всего цеха.',
          yes: ['Соберу!', 'Начинай прямо сейчас.', 8], no: ['Сам агитируй.', 'Гении не агитируют.', -4] },
        { q: 'Для тебя фотосессия всего 50 монет. Для остальных… тоже 50.',
          yes: ['Беру!', 'Отличный выбор фотографа.', 6], no: ['Ничего себе скидка!', 'Искусство не уценивают.', -3], cost: 50 },
        { q: 'Поставь на аватарку моё фото. Людям нужна красота.',
          yes: ['Ну… ладно.', 'Мир стал чуточку лучше.', 5], no: ['Там будет Лань Ванцзи!', 'Он даже не настоящий.', -4] }
      ];

      let zhenyaQueue = [], zhenyaLastTalk = null, zhenyaOffered = false, coffeeTreat = null;

      // Случайный порядок без повторов, пока не пройдены все диалоги
      function nextZhenyaTalk() {
        if (!zhenyaQueue.length) {
          zhenyaQueue = [...ZHENYA_TALKS];
          for (let i = zhenyaQueue.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [zhenyaQueue[i], zhenyaQueue[j]] = [zhenyaQueue[j], zhenyaQueue[i]];
          }
          const last = zhenyaQueue.length - 1;
          if (zhenyaQueue[last] === zhenyaLastTalk) [zhenyaQueue[0], zhenyaQueue[last]] = [zhenyaQueue[last], zhenyaQueue[0]];
        }
        zhenyaLastTalk = zhenyaQueue.pop();
        return zhenyaLastTalk;
      }

      function zhenyaLines() {
        const lines = [
          [{ speaker: 'Женя', text: 'Отстань. Мне некогда.' }],
          [{ speaker: 'Женя', text: 'Привет. Бухгалтерия в 204-м.' }]
        ][dispLevel('zhenya')];
        if (lines) return lines;
        if (zhenyaOffered) return [{ speaker: 'Женя', text: 'Я сейчас занят, потом поболтаем.' }];
        zhenyaOffered = true;
        const talk = nextZhenyaTalk();
        const first = { speaker: 'Женя', text: talk.q };
        if (talk.plain) return [first, ...talk.plain];
        const price = talk.cost ? ' (−' + talk.cost + ' монет)' : '';
        first.choices = [
          { label: '✅ ' + talk.yes[0] + price, pick: () => answerZhenya(talk, true) },
          { label: '❌ ' + talk.no[0], pick: () => answerZhenya(talk, false) }
        ];
        return [first];
      }

      function answerZhenya(talk, agreed) {
        const [answer, reply] = agreed ? talk.yes : talk.no;
        if (agreed && talk.cost && gameState.coins < talk.cost) {
          startDialogue([
            { speaker: 'Иванна', mood: 'scared', text: 'Ой, у меня столько монет нет…' },
            { speaker: 'Женя', text: 'Тогда накопи. Искусство подождёт.' }
          ]);
          return;
        }
        if (agreed && talk.cost) takeCoins(talk.cost);
        changeDisp('zhenya', agreed ? ZHENYA_STEP : -ZHENYA_STEP);
        let onEnd = null;
        if (agreed && talk.coffee) onEnd = () => goForCoffee(talk.coffee);
        if (!agreed && talk.leave) onEnd = () => { zhenyaHere = false; courier.mode = 'gone'; };
        startDialogue([
          { speaker: 'Иванна', mood: agreed ? 'laugh' : 'angry', text: answer },
          { speaker: 'Женя', mood: agreed ? 'laugh' : 'upset', ivanna: agreed ? 'laugh' : 'normal', text: reply }
        ], onEnd);
      }

      // payer: 'zhenya' - платит Женя, 'player' - Иванна покупает напиток Жене
      function goForCoffee(payer) {
        switchScene('yard', VENDING_MACHINE_X);
        setTimeout(() => {
          vendingQueue.length = 0;
          openVendingModal('Заводоуправление');
          coffeeTreat = payer;
          ui.vendingStatusMsg.textContent = payer === 'zhenya'
            ? 'Женя угощает! Выберите любой напиток, монеты вносить не нужно.'
            : 'Вы угощаете Женю: внесите монеты и выберите ему напиток.';
        }, 650);
      }

      const BOSS_HELLO = [
        'Явилась. И чтоб без фокусов, я за тобой слежу.',
        'Доброе утро. Давай сразу к делу.',
        'Доброе утро, Иванна! Мы сегодня без тебя как без рук.',
        'Иванна, доброе утро! Рад тебя видеть. Справишься хорошо — премия будет побольше.',
        'Иванна, моя лучшая сотрудница! За такую работу премии не жалко.'
      ];

      // --- ОХРАНА ТРУДА ---
      const SAFETY_PEOPLE = [
        { name: 'Инспектор ОТ Марина Сергеевна', woman: true },
        { name: 'Инспектор ОТ Олег Петрович', woman: false }
      ];
      const SAFETY_SCENES = ['room_food', 'yard', 'workshop', 'office', 'office_2f', 'sbo_hall', 'sbo_women', 'sbo_men', 'checkpoint', 'checkpoint_street', 'room_master', 'room_econ'];
      let inspector = null, inspectorTimer = 30, inspectorGrace = 0, escort = null;
      let patrolOn = (() => { try { return localStorage.getItem('smena.patrol') !== '0'; } catch (e) { return true; } })();

      function sceneWidth(scene) {
        const current = gameState.scene;
        gameState.scene = scene;
        const w = getCurrentWorldWidth();
        gameState.scene = current;
        return w;
      }

      function sendInspector(scene) {
        if (scene === 'coke') return; // на рампе охраны труда нет
        if (isZhdcInfected()) return; // после заражения охраны труда нет
        const pool = SAFETY_PEOPLE.filter(p => !(scene === 'sbo_women' && !p.woman) && !(scene === 'sbo_men' && p.woman));
        const who = pool[Math.floor(Math.random() * pool.length)];
        const width = sceneWidth(scene);
        // в текущей локации появляется неподалёку от игрока
        const center = scene === gameState.scene ? gameState.playerX : width / 2;
        const side = center > width / 2 ? -1 : 1;
        const x = Math.max(60, Math.min(width - 60, center + side * 520));
        inspector = { ...who, scene, x, dir: -side, walked: 0, alpha: 0, walkPhase: 0 };
      }

      function violation() {
        if (spraying) return 'поливала из огнетушителя';
        if (gameState.scene === 'workshop' && gameState.playerOutfit !== 'work' && introStep > 0) return 'ходила по цеху без робы и каски';
        if (gameState.playerOutfit === 'towel' && !gameState.scene.startsWith('sbo_')) return 'разгуливала по заводу в полотенце';
        return null;
      }

      function updateSafety(dt) {
        if (!gameState.passAdmitted && !(escort && escort.guard)) return; // во вступлении инспектор не мешает
        if (isZhdcInfected()) { // после заражения инспектора убираем во всех локациях; охранник проходной остаётся
          inspector = null;
          if (escort && !escort.guard) escort = null;
          if (!escort) return;
        }
        const busy = activeDialogue || gameState.modalOpen || isTransitioning;
        if (escort) {
          if (!busy && gameState.scene !== 'room_chief') switchScene('room_chief', 440);
          else if (!busy) finishEscort();
          return;
        }
        if (!patrolOn && inspector && !inspector.called) inspector = null; // вызванный вручную остаётся
        if (busy) return;
        inspectorGrace -= dt;
        if (!inspector) {
          if (!patrolOn) return;
          inspectorTimer -= dt;
          if (inspectorTimer <= 0) {
            sendInspector(Math.random() < 0.5 ? gameState.scene === 'room_chief' ? 'workshop' : gameState.scene : SAFETY_SCENES[Math.floor(Math.random() * SAFETY_SCENES.length)]);
            inspectorTimer = 25 + Math.random() * 25;
          }
          return;
        }
        const n = inspector;
        const width = sceneWidth(n.scene);
        if (!(tree.helper && tree.helper.who === n)) {
          n.x = Math.max(60, Math.min(width - 60, n.x + n.dir * 70 * dt));
          n.walkPhase += dt * 6; n.walked += 70 * dt;
        }
        const leaving = n.walked > 900 || n.x <= 60 || n.x >= width - 60;
        n.alpha = leaving ? n.alpha - dt * 1.2 : Math.min(1, n.alpha + dt * 1.5);
        if (n.alpha <= 0 && leaving) { inspector = null; return; }
        if (n.scene === gameState.scene && n.alpha > 0.5 && inspectorGrace <= 0 && Math.abs(n.x - gameState.playerX) < 330) {
          const what = violation();
          if (what) catchPlayer(n, what);
        }
      }

      function catchPlayer(n, what) {
        pendingWarn.clear(); returnCarriedExt();
        confiscateExtinguisher();
        stopSpray();
        gameState.isSitting = false; gameState.isPlayerShowering = false;
        n.dir = gameState.playerX >= n.x ? 1 : -1; n.walkPhase = 0;
        startDialogue([
          { speaker: n.name, text: 'Стоп! Иванна, я всё вижу: ты ' + what + '. Это нарушение охраны труда.' },
          { speaker: 'Иванна', mood: 'scared', text: 'Ой… Я больше не буду.' },
          { speaker: n.name, text: 'Это расскажешь своему начальнику. Пройдёмте.' }
        ], () => { escort = { ...n, what }; });
      }

      function finishEscort() {
        const what = escort.what, person = escort.name;
        escort = null; inspector = null; pendingWarn.clear(); inspectorGrace = 30; inspectorTimer = 45;
        gameState.facing = 1;
        startDialogue([
          { speaker: person, text: 'Евгений Викторович, принимайте нарушителя: Иванна ' + what + '.' },
          bossSay('Иванна, присаживайся. Охрана труда — это не формальность, из-за таких шуток люди получают травмы.'),
          bossSay(shiftEarned > 0 ? 'Всё, что ты заработала за эту смену (' + shiftEarned + ' монет), удерживаю.' : 'За эту смену ты ещё ничего не заработала, поэтому штраф 40 монет из зарплаты.')
        ], () => {
          takeCoins(shiftEarned > 0 ? shiftEarned : 40);
          shiftEarned = 0;
          changeDisp('boss', -10);
        });
      }

      function drawInspectorFigure(x, groundY, n, facing, alpha, walkPhase) {
        ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        drawCharacter(x, groundY, {
          facing, walkPhase, jacketColor: '#ea580c', accentColor: '#fde047', pantsColor: '#1e293b',
          helmetColor: '#2563eb', longHair: n.woman ? '#3b2416' : null, mustache: !n.woman, folderColor: '#f8fafc', glasses: n.woman
        });
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 9px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('ОТ', x, groundY - 38);
        ctx.restore();
      }

      function drawSafety(groundY) {
        if (escort || (gameState.scene === 'room_chief' && activeDialogue && inspectorGrace > 29)) {
          const who = escort || activeDialogue[0];
          if (String(who.name || who.speaker).startsWith('Охранник')) drawGuard(390, groundY, 1);
          else drawInspectorFigure(390, groundY, { woman: String(who.name || who.speaker).includes('Марина') }, 1, 1, 0);
          return;
        }
        if (!inspector || inspector.scene !== gameState.scene) return;
        bendHelper(inspector, inspector.x, groundY, inspector.dir, () => drawInspectorFigure(inspector.x, groundY, inspector, inspector.dir, inspector.alpha, activeDialogue ? 0 : inspector.walkPhase));
        ctx.save(); ctx.globalAlpha = Math.max(0, inspector.alpha);
        drawNameTag(inspector.x, groundY - 112, 'Охрана труда', false);
        ctx.restore();
      }

      // --- МЕНЮ ---
      let menuPage = 'main'; // 'main' или 'disp' (расположение персонажей)
      // --- СЧЁТЧИК FPS ---
      let fpsOn = false, fpsBox = null, fpsFrames = 0, fpsSince = 0, fpsRun = 0;
      function fpsTick(run, now) {
        if (run !== fpsRun || !fpsOn) return;
        fpsFrames++;
        if (now - fpsSince >= 500) { fpsBox.textContent = 'FPS: ' + Math.round(fpsFrames * 1000 / (now - fpsSince)); fpsFrames = 0; fpsSince = now; }
        requestAnimationFrame(t => fpsTick(run, t));
      }
      function setFps(on) {
        fpsOn = on; const run = ++fpsRun;
        try { localStorage.setItem('smena.fps', on ? '1' : '0'); } catch (e) {}
        if (!on) { if (fpsBox) fpsBox.remove(); return; }
        if (!fpsBox) {
          fpsBox = document.createElement('div');
          fpsBox.style.cssText = 'position:fixed;left:50%;top:max(4px,env(safe-area-inset-top));transform:translateX(-50%);z-index:999;pointer-events:none;background:rgba(2,6,23,.75);color:#4ade80;font:700 13px monospace;padding:3px 9px;border-radius:7px';
        }
        fpsBox.textContent = 'FPS: …'; document.body.appendChild(fpsBox);
        fpsFrames = 0; fpsSince = performance.now();
        requestAnimationFrame(t => fpsTick(run, t));
      }
      try { if (localStorage.getItem('smena.fps') === '1') setFps(true); } catch (e) {}

      function renderMenu() {
        const rows = Object.keys(DISP_BASE).map(who => `
          <div style="margin-bottom:10px">
            <div style="display:flex;justify-content:space-between"><span>${DISP_NAMES[who]}</span><span>${disposition[who]}% · ${DISP_LEVELS[dispLevel(who)]}</span></div>
            <div style="height:10px;background:#334155;border-radius:5px;overflow:hidden;margin-top:4px"><div style="height:100%;width:${disposition[who]}%;background:hsl(${disposition[who] * 1.2},70%,45%)"></div></div>
          </div>`).join('');
        const btn = (text, act, who = '', d = 0, off = false) => `<button data-act="${act}" data-who="${who}" data-d="${d}" ${off ? 'disabled' : ''} style="${off ? 'opacity:.4;' : ''}background:#334155;border-radius:9px;padding:7px 10px;font-weight:700">${text}</button>`;
        const teleportTo = gameState.scene.startsWith('checkpoint') ? 'Территория завода' : 'Перед проходной';
        document.getElementById('menu-body').innerHTML =
          '<div style="margin-bottom:14px;display:flex;align-items:center;gap:10px">' +
          btn('⇄ Телепорт', 'teleport') + '<span style="color:#cbd5e1">' + teleportTo + '</span>' + '</div>' +
          '<div style="margin-bottom:14px;display:flex;flex-wrap:wrap;gap:6px">' + btn('⇄ Заводоуправление', 'teleport', 'office') + btn('⇄ Баня (СБО)', 'teleport', 'sbo_hall') + btn('🔥 Коксовый цех', 'coke') + btn('⇄ Столовая', 'teleport', 'canteen') + '</div>' +
          btn('Счётчик FPS: ' + (fpsOn ? 'ВКЛ ✅' : 'выкл'), 'fps') + ' ' + btn('👥 Расположение', 'page', 'disp') + ' ' + btn('Патруль охраны труда: ' + (patrolOn ? 'ВКЛ ✅' : 'выкл'), 'patrol') +
          '<div style="color:#38bdf8;margin:12px 0 8px">Тест (потом уберём)</div><div style="display:flex;flex-wrap:wrap;gap:6px">' +
          btn('Бессмертие: ' + (cheats.god ? 'ВКЛ ✅' : 'выкл'), 'god') + btn('Всё оружие + ∞ патроны: ' + (cheats.arsenal ? 'ВКЛ ✅' : 'выкл'), 'arsenal') +
          btn('⏭ Пропустить задание (Ctrl)', 'skip', '', 0, !canSkipQuest()) + btn('⏩ Пропустить рабочий день', 'skipday') +
          btn('Вызвать охрану труда', 'safety') + btn('Новая смена', 'shift') + btn('Погода: ' + WEATHER[gameState.weather].name + ' ⇄', 'weather') +
          btn(soundMuted ? '🔇 Звук: выкл' : '🔊 Звук: вкл', 'mute') + btn('🧪 Тест огня и звуков', 'sfxtest') + '</div>';
        if (menuPage === 'disp') document.getElementById('menu-body').innerHTML =
          btn('← Назад', 'page', 'main') + '<div style="color:#fbbf24;margin:12px 0 8px">Расположение</div>' + rows +
          '<div style="color:#38bdf8;margin:12px 0 8px">Тест (потом уберём)</div><div style="display:flex;flex-wrap:wrap;gap:6px">' +
          btn('Начальник −10', 'disp', 'boss', -10) + btn('Начальник +10', 'disp', 'boss', 10) +
          btn('Женя −10', 'disp', 'zhenya', -10) + btn('Женя +10', 'disp', 'zhenya', 10) + '</div>';
      }

      function openMenu() {
        if (activeDialogue || gameState.modalOpen || isTransitioning || gameState.isPlayerChanging) return;
        stopSpray();
        gameState.modalOpen = true;
        menuPage = 'main';
        renderMenu();
        document.getElementById('menu-modal').style.display = 'flex';
      }

      function closeMenu() {
        document.getElementById('menu-modal').style.display = 'none';
        gameState.modalOpen = false;
      }

      function menuAction(act, who, d) {
        if (act === 'close') closeMenu();
        else if (act === 'teleport') {
          closeMenu();
          if (activeDialogue || kick || watching || gameState.isPlayerChanging || gameState.isPlayerShowering) return;
          standUp(); gameState.isMovingLeft = gameState.isMovingRight = false;
          if (who === 'office') switchScene('office', OFFICE_WIDTH / 2);
          else if (who === 'sbo_hall') switchScene('sbo_hall', SBO_HALL_WIDTH / 2);
          else if (who === 'canteen') switchScene('canteen', CANTEEN_EXIT_X + 60);
          else if (gameState.scene.startsWith('checkpoint')) switchScene('yard', 1850);
          else switchScene('checkpoint_street', 230);
        }
        else if (act === 'coke') {
          closeMenu();
          if (activeDialogue || kick || watching || gameState.isPlayerChanging || gameState.isPlayerShowering) return;
          standUp(); gameState.isMovingLeft = gameState.isMovingRight = false;
          if (gameState.scene === 'coke') cokeReset(); else switchScene('coke', 300);
        }
        else if (act === 'disp') { disposition[who] = Math.max(0, Math.min(100, disposition[who] + d)); renderMenu(); }
        else if (act === 'safety') { closeMenu(); inspectorGrace = 0; sendInspector(gameState.scene); if (inspector) inspector.called = true; }
        else if (act === 'patrol') {
          patrolOn = !patrolOn; try { localStorage.setItem('smena.patrol', patrolOn ? '1' : '0'); } catch (e) {}
          renderMenu();
        }
        else if (act === 'page') { menuPage = who; renderMenu(); }
        else if (act === 'skip') { closeMenu(); skipQuest(); }
        else if (act === 'skipday') { closeMenu(); skipDay(); }
        else if (act === 'fps') { setFps(!fpsOn); renderMenu(); }
        else if (act === 'god') { cheats.god = !cheats.god; renderMenu(); }
        else if (act === 'arsenal') { toggleArsenal(); renderMenu(); }
        else if (act === 'shift') { closeMenu(); newShift(); }
        else if (act === 'mute') { toggleSound(); renderMenu(); }
        else if (act === 'sfxtest') { closeMenu(); openSoundTest(); }
        else if (act === 'weather') {
          const kinds = Object.keys(WEATHER);
          const next = kinds[(kinds.indexOf(gameState.weather) + 1) % kinds.length];
          rainTest = next !== 'sun'; setWeather(next); renderMenu();
        }
      }

      // --- ТЕСТ: ПРОПУСК ЗАДАНИЯ ИЗ ТРЕКЕРА ---
      function canSkipQuest() {
        return dayStage < 4; // можно пропускать, даже если задание ещё не взято
      }

      function takeOffUniform(outfit) {
        if (gameState.playerOutfit === 'work') gameState.uniformInLocker = true;
        gameState.playerOutfit = outfit;
      }

      // обед, баня и дорога домой
      function skipEvening() {
        const toLocker = () => goToQuestSpot('sbo_women', getLockerX(SBO_WOMEN_LOCKERS.findIndex(l => l.isPlayerLocker)) + 40);
        if (dayStage < 3) { lunch = null; lunchCrowd = []; gameState.isSitting = false; dayStage = 3; bathed = false; toLocker(); }
        else if (!bathed && gameState.playerOutfit !== 'towel') { takeOffUniform('towel'); switchScene('sbo_women_shower', 300); }
        else if (!bathed) { bathed = true; toLocker(); }
        else if (gameState.playerOutfit !== 'civilian') { takeOffUniform('civilian'); goToQuestSpot('checkpoint', CP_TURNSTILE_X + 120); }
        else if (gameState.scene !== 'checkpoint_street') goToQuestSpot('checkpoint_street', BUS_STOP_X + 100);
        else { dayStage = 4; showNewDay(); }
        updateQuestUI();
        showToast('Задание пропущено');
      }

      const skipBlocked = () => activeDialogue || gameState.modalOpen || kick || watching || isTransitioning || gameState.isPlayerChanging || gameState.isPlayerShowering;

      // весь рабочий день разом: сразу утро следующего
      function skipDay() {
        if (skipBlocked()) return;
        standUp(); gameState.isMovingLeft = gameState.isMovingRight = false;
        gameState.hasPass = gameState.hasKeys = gameState.hasUniform = true; // всё это получено в первый день
        takeOffUniform('civilian'); lunchCrowd = [];
        showNewDay();
      }

      // горячая клавиша: одно нажатие Ctrl (сочетания вроде Ctrl+R не считаются)
      let ctrlAlone = false;
      window.addEventListener('keydown', e => { ctrlAlone = e.key === 'Control' && (ctrlAlone || !e.repeat); });
      window.addEventListener('keyup', e => {
        if (e.key === 'Control' && ctrlAlone && !mmOpen) skipQuest();
        ctrlAlone = false;
      });
      window.addEventListener('blur', () => { ctrlAlone = false; });

      // Перенос рядом с персонажем или предметом следующего этапа
      function goToQuestSpot(scene, x) {
        gameState.facing = 1;
        switchScene(scene, x - 40);
      }

      function goToBoss() {
        if (tea.out) goToQuestSpot('workshop', tea.walkX); // вышел за чаем
        else goToQuestSpot('room_chief', chief.x);
      }

      // Засчитывает то, что сейчас написано в трекере, и переносит к следующему этапу
      function skipQuest() {
        if (!canSkipQuest() || skipBlocked()) return;
        standUp(); gameState.isMovingLeft = gameState.isMovingRight = false;
        if (paperStep === 2) { skipEvening(); return; }
        if (!gameState.hasPass) { gameState.hasPass = true; goToQuestSpot('checkpoint', PASS_DOOR_X + 40); } // пропуск
        else if (!gameState.passAdmitted) { gameState.passAdmitted = true; goToQuestSpot('office_2f', OFFICE_2F_DOORS.find(d => d.id === 'door_209').x); }
        else if (otStep < 4) { otStep = 4; goToBoss(); } // инструктаж и экзамен
        else if (otStep === 4) { otStep = 5; goToQuestSpot('room_econ', 650); } // к кладовщику
        else if (introStep === 0) { // роба получена, к шкафчику №21
          introStep = 1; gameState.hasUniform = gameState.hasKeys = true;
          goToQuestSpot('sbo_women', getLockerX(SBO_WOMEN_LOCKERS.findIndex(l => l.isPlayerLocker)) + 40);
        }
        else if (introStep === 1 && gameState.playerOutfit !== 'work') { gameState.playerOutfit = 'work'; gameState.uniformInLocker = false; goToBoss(); }
        else if (introStep === 1) { // знакомиться с работниками
          introStep = 2; generateWorkshopChatEvent();
          goToQuestSpot('workshop', workshopChat.x1);
        }
        else if (introMet.size < 3) { ['worker_sanya', 'worker_oleg', 'master'].forEach(id => introMet.add(id)); goToBoss(); }
        else if (introStep === 2) { introStep = 3; giveFirstJob(); goToQuestSpot('workshop', workshopChat.x1); }
        else if (jobStep === 1) { jobStep = 2; goToQuestSpot('workshop', MAZUT_X); } // к бочке с мазутом
        else if (jobStep === 2) { takeJobHammer(); hasMazut = false; jobStep = 3; goToBoss(); }
        else if (jobStep === 3) { jobStep = 4; goToQuestSpot('room_econ', 650); } // к кладовщику
        else if (jobStep === 4) { jobStep = 5; goToBoss(); }
        else if (jobStep === 5) { jobStep = 6; goToQuestSpot('room_econ', 360); } // к экономисту
        else if (paperStep === 0) { paperStep = 1; goToQuestSpot('office', OFFICE_1F_DOORS.find(d => d.id === 'door_204').x); }
        else paperStep = 2;
        updateQuestUI();
        showToast('Задание пропущено');
      }

      function canSprayNow() {
        if (!heldExt || heldExt.pin || heldExt.charge <= 0 || activeDialogue || gameState.modalOpen || isTransitioning || gameState.isPlayerShowering) return false;
        const near = getNearbyInteractable();
        // двери, лестницы и турникет открываются как обычно
        if (!near) return true;
        if (/^(to_|exit_room|cp_turnstile)/.test(near.id)) return false;
        // у кабинета поливаем, только если впереди есть человек
        return !near.id.startsWith('door_') || foamTargets().some(t => { const d = (t.x - gameState.playerX) * gameState.facing; return t.a > 0.2 && d > 10 && d < 200; });
      }

      // --- НОВАЯ СМЕНА ---
      function newShift() {
        // обиды остывают: на 2 пункта к базовому значению
        if (disposition.boss < DISP_BASE.boss) disposition.boss = Math.min(DISP_BASE.boss, disposition.boss + 2);
        shiftNo++; passHinted = false; powerFix = null;
        ['hammer', 'mazut', 'materials', 'docs'].forEach(key => drawer.delete(key));
        lunch = null;
        gameState.uniformInLocker = gameState.hasUniform && !['helmet', 'robe', 'pants'].some(inDrawer);
        if (!cheats.arsenal) owned.forEach(id => { drawer.add(id); slotPos.delete(id); });
        resetShiftFlags(); otStep = 0; introStep = 0; jobStep = 0; paperStep = 0; hasMazut = false; workshopLightsOn = true; breakerOpen = false; introMet.clear(); masterGreeted = false;
        standUp(); stopBoil(); resetTea(); Object.assign(kettle, { state: 'idle', time: 0, hot: 0 }); Object.assign(mug, { where: 'desk', fill: null, sips: 0, cool: 0, sip: 0, steam: 0 });
        inspector = null; escort = null; inspectorTimer = 30; inspectorGrace = 0; zombies = []; throws = []; broken.clear(); propHp.clear(); if (courier.stopSound) courier.stopSound(); Object.assign(courier, { mode: 'gone', visits: 0, yaoi: 0, stopSound: null }); zhenyaHere = false; Object.assign(tree, { fallAt: 0, dir: 0, landed: false, pinned: false, cry: '', hit: false, waited: 0, helper: null, walker: null, restored: false, ruined: '', ruinAt: 0 }); masterLight = foodLight = true; hammerFrom = null; weapon = null; boostTime = 0; closeShop();
        ui.winModal.classList.add('hidden');
        const previousScene = gameState.scene;
        gameState.onBus = true; gameState.passRefused = false; gameState.passAdmitted = false; gameState.facing = 1;
        gameState.scene = 'checkpoint_street'; gameState.questStage = 0; gameState.playerX = BUS_STOP_X + BUS_LENGTH - 45; turnstileOpenUntil = 0; resetBus(); resetExtinguishers(); updateExtUI();
        gameState.playerOutfit = 'civilian'; gameState.isPlayerShowering = false; gameState.isSitting = false;
        gameState.hasBossSignature = false; gameState.hasPrintedSheets = false;
        gameState.questTargets = []; gameState.vendingInserted = 0; zhenyaOffered = false; coffeeTreat = null;
        gameState.heldDrinks = []; gameState.deskDrinks = []; sapOrders = []; gameState.seasoning = null; gameState.seasoningFrom = -1;
        playerWet = 0; rainTest = false; setWeather(randomWeather(), true);
        initSboNPCs(); generateVendingQueue(); generateSmokingAreaEvent(); generateWorkshopChatEvent();
        updateCoinsUI(); updateDrinkButtonUI(); updateQuestUI();
        if (previousScene !== gameState.scene) showLocationBadge(); else hideLocationBadge();
        showToast('Новая смена');
      }

