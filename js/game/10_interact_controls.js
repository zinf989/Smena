      // --- ИНТЕРАКТИВНЫЕ ОБЪЕКТЫ ---
      function getInteractables() {
        return [...getSceneInteractables(), ...extInteractables()];
      }

      function getSceneInteractables() {
        if (gameState.scene === 'checkpoint_street') {
          return [{ id: 'to_checkpoint', x: CP_STREET_DOOR_X, range: 80 }, { id: 'bench_stop', x: 170, range: 70, isBench: true },
            ...(bus.evening && bus.phase === 'unload' && !bus.boarded ? [{ id: 'board_bus', x: EVE_DOOR_X, range: 70 }] : [])];
        }
        if (gameState.scene === 'checkpoint') {
          return [
            { id: 'to_checkpoint_street', x: 110, range: 70 },
            { id: 'cp_booth', x: 350, range: 90 },
            { id: 'to_pass', x: PASS_DOOR_X, range: 45 },
            { id: 'cp_guard_left', x: 580, range: 50 },
            { id: 'cp_turnstile', x: CP_TURNSTILE_X, range: 55 },
            { id: 'cp_guard_right', x: 830, range: 50 },
            { id: 'to_yard_from_cp', x: 1090, range: 75 }
          ];
        }
        if (gameState.scene === 'workshop') {
          return [
            ...(tea.out && !(powerFix && powerFix.who === 'boss') ? [{ id: 'boss', x: tea.walkX, range: 88 }] : []),
            ...((introStep === 2 || isJobActive()) && workshopChat && !isZhdcInfected()
              ? [{ id: 'worker_sanya', x: workshopChat.x1, range: 45 }, { id: 'worker_oleg', x: workshopChat.x2, range: 45 }] : []),
            ...ANNEX_DOORS.map(d => ({ id: d.id, x: d.x, range: 60 })),
            { id: 'sling_stand', x: 765, range: 80 },
            ...(jobStep === 2 && !hasMazut && !isZhdcInfected() ? [{ id: 'mazut_barrel', x: MAZUT_X, range: 40 }] : []),
            { id: 'to_food', x: FOOD_DOOR_X, range: 60 },
            ...(isZhdcInfected() ? [] : [{ id: 'light_box', x: BREAKER_X, range: 55 }]),
            // сломанный стол молоток не предлагает, чтобы не мешать ломать соседний; во время поручения берётся всегда
            ...[['bench_1', 1920], ['bench_2', 2070]].filter(([, x]) => isJobActive() || !broken.has('workshop:' + (x + 30))).map(([id, x]) => ({ id, x, range: 60 })),
            { id: 'to_yard', x: WORKSHOP_WIDTH - 80, range: 85 }
          ];
        }
        if (gameState.scene === 'canteen') {
          return [{ id: 'to_yard_from_canteen', x: CANTEEN_EXIT_X, range: 70 }, { id: 'canteen_server', x: CANTEEN_SERVER_X, range: 70 }, ...canteenLunchSpots()];
        }
        const exit = { id: 'exit_room', x: ROOM_EXIT_X, range: 70 };
        if (gameState.scene === 'room_food') {
          return [exit, { id: 'food_switch', x: FOOD_SWITCH_X, range: 28 }, { id: 'food_kettle', x: 874, range: 45 },
            ...FOOD_TABLES.map((t, i) => ({ id: 'table_' + i, x: t, range: 38 })),
            ...FOOD_BENCHES.map(b => ({ id: b.id, x: b.x, range: 38, isBench: true }))];
        }
        if (gameState.scene === 'room_master') {
          return [exit, { id: 'ivanna_locker', x: SAFE_LOCKER_X, range: 40 }, { id: 'room_switch', x: MR_SWITCH_X, range: 40 }, { id: 'pc', x: 290, range: 62 }, { id: 'printer', x: 420, range: 60 }, ...(master.state === 'away' ? [] : [{ id: 'master', x: 690, range: 90 }]), { id: 'kettle', x: KETTLE_X, range: 55 }];
        }
        if (gameState.scene === 'room_pass') return [exit, { id: 'pass_clerk', x: 540, range: 90 }];
        if (gameState.scene === 'room_ot') return [exit, { id: 'ot_engineer', x: 710, range: 90 },
          ...OT_CHAIRS.map(x => ({ id: 'bench_ot_' + x, x, range: 24, isBench: true }))];
        if (gameState.scene === 'room_econ') {
          return [exit, { id: 'office_switch', x: OF_SWITCH_X, range: 40 }, { id: 'economist', x: 360, range: 90 }, { id: 'storekeeper', x: 650, range: 90 }];
        }
        if (gameState.scene === 'room_chief') {
          return [exit, { id: 'office_switch', x: OF_SWITCH_X, range: 40 }, { id: 'boss_safe', x: SAFE_X, range: 34 }, { id: 'boss_mug', x: 570, range: 45 }, { id: 'boss_kettle', x: KETTLE_X, range: 60 },
            ...(tea.out || chief.state !== 'sit' ? [] : [{ id: 'boss', x: 670, range: 75 }])];
        }
        if (gameState.scene === 'yard') {
          return [
            { id: 'bench_smoking', x: 116, range: 52, isBench: true },
            { id: 'to_workshop', x: 125 + YARD_OFFSET_X, range: 95 },
            { id: 'vending_machine', x: VENDING_MACHINE_X, range: 72 },
            { id: 'to_office', x: WORLD_WIDTH - 130 + YARD_OFFSET_X, range: 90 },
            { id: 'to_sbo', x: SBO_DOOR_X, range: 90 },
            { id: 'to_cp_from_yard', x: YARD_CP_X, range: 60 },
            { id: 'to_canteen', x: CANTEEN_DOOR_X, range: 90 }
          ];
        }
        if (gameState.scene === 'office') {
          return [
            { id: 'to_yard_from_office', x: OFFICE_WIDTH / 2, range: 85 },
            { id: 'to_office_2f', x: OFFICE_WIDTH - 120, range: 90 },
            ...(zhenyaHere && !tree.pinned ? [{ id: 'zhenya', x: zhenyaX, range: 60 }] : []),
            ...OFFICE_1F_DOORS.map(d => ({ id: d.id, x: d.x, range: 68 }))
          ];
        }
        if (gameState.scene === 'office_2f') {
          return [
            { id: 'to_office_1f', x: OFFICE_WIDTH / 2, range: 90 },
            ...OFFICE_2F_DOORS.map(d => ({ id: d.id, x: d.x, range: 68 }))
          ];
        }
        if (gameState.scene === 'sbo_hall') {
          return [
            { id: 'to_sbo_toilet', x: 240, range: 76 },
            { id: 'vending_machine_sbo', x: SBO_HALL_VENDING_X, range: 72 },
            { id: 'to_yard_from_sbo', x: SBO_HALL_WIDTH / 2, range: 86 },
            { id: 'to_sbo_men', x: 760, range: 76 },
            { id: 'to_sbo_women', x: SBO_HALL_WIDTH - 110, range: 90 }
          ];
        }
        if (gameState.scene === 'sbo_toilet') {
          return [
            { id: 'to_sbo_hall_from_toilet', x: 140, range: 82 },
            { id: 'bench_toilet', x: 254, range: 50, isBench: true }
          ];
        }
        if (gameState.scene === 'sbo_men') {
          return [
            { id: 'to_sbo_hall_from_men', x: 120, range: 82 },
            ...SBO_MEN_LOCKERS.map((l, idx) => ({ id: 'locker_men_' + l.num, x: getLockerX(idx), range: 44, locker: l })),
            { id: 'to_sbo_men_shower', x: SBO_LOCKER_WIDTH - 120, range: 82 }
          ];
        }
        if (gameState.scene === 'sbo_women') {
          return [
            { id: 'to_sbo_hall_from_women', x: 120, range: 82 },
            ...SBO_WOMEN_LOCKERS.map((l, idx) => ({ id: 'locker_women_' + l.num, x: getLockerX(idx), range: 44, locker: l })),
            { id: 'to_sbo_women_shower', x: SBO_LOCKER_WIDTH - 120, range: 82 }
          ];
        }
        if (gameState.scene === 'sbo_men_shower') {
          return [
            { id: 'to_sbo_men_from_shower', x: 120, range: 82 },
            { id: 'bench_men_shower', x: SBO_SHOWER_WIDTH - 160, range: 64, isBench: true }
          ];
        }
        if (gameState.scene === 'sbo_women_shower') {
          const items = [
            { id: 'to_sbo_women_from_shower', x: 120, range: 82 },
            { id: 'bench_women_shower', x: SBO_SHOWER_WIDTH - 160, range: 64, isBench: true }
          ];
          // Все 4 душевые лейки интерактивны
          for (let i = 0; i < 4; i++) {
            items.push({ id: 'shower_head_' + i, x: getShowerHeadX(i), range: 46, showerIdx: i });
          }
          return items;
        }
        return [];
      }

      function getNearbyInteractable() {
        if (watching) return null;
        const list = getInteractables();
        let best = null, bestDist = Infinity;
        for (const item of list) {
          const d = Math.abs(gameState.playerX - item.x);
          if (d <= item.range && d < bestDist) { best = item; bestDist = d; }
        }
        return best;
      }

      function triggerAction() {
        if (activeDialogue) { advanceDialogue(); return; }
        if (gameState.onBus) return;
        if (kick || watching) return;
        if (!ui.vendingModal.classList.contains('hidden')) {
          if (vendingPhase === 'ready') pickupVendingDrink();
          return;
        }
        if (gameState.modalOpen || isTransitioning || gameState.isPlayerShowering || gameState.isPlayerChanging) return;
        if (gameState.scene === 'coke') { cokeAction(); return; }
        if (seat) { openPcMenuModal(); return; }
        if (canteenSeated()) { standFromLunch(); return; }
        if (gameState.isSitting) {
          gameState.isSitting = false;
          return;
        }
        if (canSprayNow()) { sprayHeldDown = true; startSpray(); return; }
        const near = getNearbyInteractable();
        if (canAttack()) { attack(); return; }
        if (near && towelTalk(near)) return; // в полотенце — замечание вместо разговора
        if (near && near.id === 'storekeeper') {
          if (otStep === 5 && introStep === 0) talkStorekeeperUniform();
          else if (jobStep === 4) talkStorekeeperMaterials();
          else openShop();
          return;
        }
        if (!near) return;
        if (near.id.startsWith('bench_') && !near.isBench) { toggleHammer(near.id); return; }

        if (near.id.startsWith('worker_')) { talkWorker(near.id); return; }
        if (near.id === 'mazut_barrel') { takeMazut(); return; }
        if (near.id === 'light_box') { useBreaker(); return; }
        if (near.id === 'food_switch') { toggleFoodLight(); return; }
        if (near.id === 'room_switch') { toggleMasterLight(); return; }
        if (near.id === 'ivanna_locker') { unlockThen(openDrawerBox); return; }
        if (near.id === 'office_switch') { toggleOfficeLight(); return; }
        if (near.id === 'ot_engineer') { talkOtEngineer(); return; }

        if (near.id === 'board_bus') { boardBus(); return; }

        // звук двери на всех переходах, кроме лестниц
        if (/^(to_|exit_room$|door_209$)/.test(near.id) && !near.id.startsWith('to_office_')) playShot('door');

        // Взаимодействие со скамейкой
        if (near.isBench && broken.has(gameState.scene + ':' + Math.round(near.x))) { showToast('Скамейка сломана'); return; }
        if (near.isBench) {
          gameState.isSitting = true;
          gameState.playerX = near.x;
          gameState.walkPhase = 0;
          const seat = FOOD_BENCHES.find(b => b.id === near.id);
          if (seat) gameState.facing = seat.face;
          return;
        }

        // Шкафчик №21 — интерактивное окно
        if (near.locker) {
          if (near.locker.isPlayerLocker) {
            unlockThen(openLockerModal);
          } else {
            startDialogue([{ speaker: 'Шкафчик № ' + near.locker.num, text: 'Именная табличка: «' + near.locker.label + '».' }]);
          }
          return;
        }

        // Купание под любой незанятой лейкой в женской душевой
        if (typeof near.showerIdx === 'number' && gameState.scene === 'sbo_women_shower') {
          const occupied = sboWomenNPCs.some(n => n.room === 'shower' && n.showerIdx === near.showerIdx && (n.state === 'showering' || n.state === 'to_shower_head'));
          if (occupied) {
            startDialogue([{ speaker: 'Душевая', text: 'Эта лейка сейчас занята! Попробуйте другую свободную.' }]);
            return;
          }
          if (gameState.playerOutfit !== 'towel') {
            startDialogue([{ speaker: 'Иванна', text: 'Сначала разденьтесь в своём шкафчике №21, чтобы взять полотенце, шампунь и мочалку!' }]);
            return;
          }
          gameState.isPlayerShowering = true;
          gameState.playerShowerIdx = near.showerIdx;
          gameState.playerShowerProgress = 0;
          gameState.playerX = getShowerHeadX(near.showerIdx);
          gameState.facing = -1;
          gameState.walkPhase = 0;
          return;
        }

        if (near.id.startsWith('ext_')) {
          takeExtinguisher(near.id);
        } else if (heldExt && near.id.startsWith('vending_machine')) {
          startDialogue([{ speaker: 'Иванна', text: 'Руки заняты огнетушителем. Сначала поставлю его.' }]);
        } else if (near.id === 'to_checkpoint') {
          switchScene('checkpoint', 180);
        } else if (near.id === 'to_cp_from_yard') {
          switchScene('checkpoint', 1040);
        } else if (near.id === 'to_checkpoint_street') {
          switchScene('checkpoint_street', CP_STREET_DOOR_X);
        } else if (near.id === 'to_yard_from_cp') {
          switchScene('yard', 1850);
        } else if (near.id === 'to_pass') {
          switchScene('room_pass', ROOM_EXIT_X + 50);
        } else if (near.id === 'pass_clerk') {
          talkPassClerk();
        } else if (near.id === 'exit_room' && gameState.scene === 'room_pass') {
          switchScene('checkpoint', PASS_DOOR_X);
        } else if (!gameState.hasPass && /^cp_/.test(near.id)) {
          refuseNoPass();
        } else if (near.id === 'cp_turnstile') {
          if (inDrawer('pass')) { guardWantsPass(); return; }
          if (!gameState.passAdmitted) { admitWithPass(); return; }
          turnstileOpenUntil = Date.now() + 5000;
          playCoinSound();
        } else if (near.id === 'cp_guard_left') {
          startDialogue([
            { speaker: 'Охранник Сергей', text: 'Доброе утро! Пропуск приложите к турникету.' },
            { speaker: 'Иванна', text: 'Доброе утро! Сейчас приложу.' }
          ]);
        } else if (near.id === 'cp_guard_right') {
          startDialogue([{ speaker: 'Охранник Андрей', text: 'Проходите, не задерживайтесь. Каску на территории не снимать!' }]);
        } else if (near.id === 'cp_booth') {
          startDialogue([{ speaker: 'Дежурный охраны', text: 'Если забыли пропуск — подойдите к окошку, оформим временный.' }]);
        } else if (near.id === 'boss') {
          if (otStep === 4) { talkBossNewcomer(); return; } // первое знакомство после экзамена
          // Проверка одежды Иванны перед работой
          if (gameState.playerOutfit === 'civilian' && introStep > 0) { // до выдачи формы не ругает
            if (!shiftFlags.robe) { shiftFlags.robe = true; changeDisp('boss', -3); }
            startDialogue([{ speaker: 'Евгений Викторович', mood: 'angry', ivanna: 'scared', text: 'Иванна, ты чего в гражданском? По технике безопасности так на работу нельзя! Иди в СБО и переодевайся в робу и каску, потом подходи.' }]);
            return;
          }
          if (gameState.heldDrinks.some((d, i, a) => i === a.length - 1 && d.spice)) { giveSpiced('boss'); return; }

          if (talkBossStory()) return;

          if (gameState.heldDrinks.length > 0 && (gameState.questStage !== 0 || !SAP_QUEST_ENABLED) && !(gameState.questStage === 2 && !gameState.hasBossSignature)) {
            const treat = gameState.heldDrinks.pop(); updateDrinkButtonUI();
            giveOnce('coffee', 'boss', 4);
            startDialogue([
              { speaker: 'Иванна', mood: 'laugh', text: 'Евгений Викторович, угощайтесь! Это «' + treat.name + '».' },
              { speaker: 'Евгений Викторович', mood: 'laugh', ivanna: 'laugh', text: 'Ого, вот это сюрприз! Спасибо большое, Иванна!' }
            ]);
            return;
          }
          giveOnce('talk', 'boss', 1);
          if (!SAP_QUEST_ENABLED || introStep < 3 || jobStep < 6) { bossStoryReminder(); return; }
          if (gameState.questStage === 0) {
            generateQuestTargets();
            const listText = gameState.questTargets.map((t, i) => (i + 1) + ') ' + t.kind + ': «' + t.title + '»').join(' • ');
            startDialogue([
              { speaker: 'Евгений Викторович', text: BOSS_HELLO[dispLevel('boss')] },
              { speaker: 'Евгений Викторович', text: 'Создай в IW31 и распечатай в IW3D следующие 3 позиции: ' + listText + '.' }
            ], () => {
              gameState.questStage = 1; syncQuestProgressFromOrders();
              const toggle = document.getElementById('quest-toggle');
              if (toggle.getAttribute('aria-expanded') !== 'true') toggle.click();
            });
          } else if (gameState.questStage === 2 && !gameState.hasBossSignature) {
            if (!gameState.hasPrintedSheets) startDialogue([{ speaker: 'Евгений Викторович', text: 'Ты сначала листы с принтера забери, а потом подходи.' }]);
            else {
              const premium = bossPremium(30);
              awardCoins(premium);
              startDialogue([
                { speaker: 'Евгений Викторович', text: 'Ого, всё уже распечатано! Держи мою подпись. Премия: ' + premium + ' монет.' },
                { speaker: 'Евгений Викторович', text: 'Теперь неси их в заводоуправление, в бухгалтерию (кабинет 204).' }
              ], () => { gameState.hasBossSignature = true; gameState.questStage = 3; updateQuestUI(); });
            }
          } else startDialogue([{ speaker: 'Евгений Викторович', text: 'Как успехи с заказами в SAP?' }]);
        } else if (near.id === 'pc') {
          sitAtPc();
        } else if (near.id === 'boss_safe') {
          useBossSafe();
        } else if (near.id === 'boss_mug') {
          bossCup();
        } else if (near.id === 'boss_kettle') {
          useBossKettle();
        } else if (near.id === 'food_kettle') {
          useWithMug(fKettle, () => { Object.assign(fKettle, { state: 'heating', time: 0 }); kettleClick(); });
        } else if (near.id === 'kettle') {
          useKettle();
        } else if (near.id === 'printer') {
          const allPrinted = gameState.questTargets.length > 0 && gameState.questTargets.every(t => t.printed);
          if (allPrinted && !gameState.hasPrintedSheets) {
            if (gameState.heldDrinks.length > 0) { startDialogue([{ speaker: 'Иванна', text: 'Сначала освободите руки!' }]); return; }
            gameState.hasPrintedSheets = true; updateQuestUI();
            startDialogue([{ speaker: 'Иванна', text: 'Забрала все 3 распечатанных листа с принтера LP01.' }]);
          } else {
            startDialogue([{ speaker: 'Иванна', text: 'Принтер LP01. Распечатано заказов: ' + sapOrders.filter(o => o.printed).length + '.' }]);
          }
        } else if (near.id === 'vending_machine') {
          if (vendingQueue.length > 0) {
            startDialogue([{ speaker: 'Очередь', text: 'Подождите, пожалуйста! В очереди к кофеаппарату ещё ' + vendingQueue.length + ' чел. Вне очереди нельзя.' }]);
            return;
          }
          openVendingModal('Заводоуправление');
        } else if (near.id === 'vending_machine_sbo') {
          openVendingModal('СБО (баня)');
        } else if (near.id.startsWith('to_room_')) {
          switchScene(ANNEX_DOORS.find(d => d.id === near.id).scene, ROOM_EXIT_X + 50);
        } else if (near.id === 'door_209') {
          switchScene('room_ot', ROOM_EXIT_X + 50);
        } else if (near.id === 'exit_room' && gameState.scene === 'room_ot') {
          switchScene('office_2f', OFFICE_2F_DOORS.find(d => d.id === 'door_209').x);
        } else if (near.id === 'exit_room') {
          switchScene('workshop', gameState.scene === 'room_food' ? FOOD_DOOR_X : ANNEX_DOORS.find(d => d.scene === gameState.scene).x);
        } else if (near.id === 'to_food') {
          switchScene('room_food', ROOM_EXIT_X + 50);
        } else if (near.id.startsWith('table_')) {
          useTable(Number(near.id.slice(6)));
        } else if (near.id === 'sling_stand') {
          startDialogue(SLING_RULES.map((rule, i) => ({ speaker: 'Правила строповки (' + (i + 1) + '/' + SLING_RULES.length + ')', text: rule })));
        } else if (near.id === 'master') {
          talkMaster();
        } else if (near.id === 'economist' && jobStep === 6 && paperStep === 0) {
          talkEconomistPaper();
        } else if (near.id === 'economist') {
          startDialogue([{ speaker: 'Экономист', text: 'Свожу отчёт по производительности цеха. Цифры пока сходятся!' }]);
        } else if (near.id === 'storekeeper') {
          startDialogue([{ speaker: 'Кладовщик', text: 'Принимаю материалы на склад. Накладные не забывай приносить.' }]);
        } else if (near.id === 'to_yard') {
          switchScene('yard', 165 + YARD_OFFSET_X);
        } else if (near.id === 'to_workshop') {
          switchScene('workshop', WORKSHOP_WIDTH - 140);
        } else if (near.id === 'to_office') {
          switchScene('office', OFFICE_WIDTH / 2);
        } else if (near.id === 'to_yard_from_office') {
          switchScene('yard', WORLD_WIDTH - 175 + YARD_OFFSET_X);
        } else if (near.id === 'to_office_2f') {
          switchScene('office_2f', OFFICE_WIDTH / 2);
        } else if (near.id === 'to_office_1f') {
          switchScene('office', OFFICE_WIDTH - 120);
        } else if (near.id === 'to_canteen') {
          switchScene('canteen', CANTEEN_EXIT_X + 60);
        } else if (near.id === 'to_yard_from_canteen') {
          if (lunch) showToast(lunch.state === 'dirty' ? 'Сначала уберите посуду' : 'Сначала пообедайте');
          else switchScene('yard', CANTEEN_DOOR_X);
        } else if (near.id === 'canteen_server') {
          talkCanteenServer();
        } else if (near.id.startsWith('canteen_seat_')) {
          sitForLunch(near);
        } else if (near.id === 'canteen_rack') {
          returnDishes();
        } else if (near.id === 'to_sbo') {
          switchScene('sbo_hall', SBO_HALL_WIDTH / 2);
        } else if (near.id === 'to_yard_from_sbo') {
          switchScene('yard', SBO_DOOR_X);
        } else if (near.id === 'to_sbo_toilet') {
          switchScene('sbo_toilet', 160);
        } else if (near.id === 'to_sbo_hall_from_toilet') {
          switchScene('sbo_hall', 240);
        } else if (near.id === 'to_sbo_men') {
          switchScene('sbo_men', 140);
        } else if (near.id === 'to_sbo_hall_from_men') {
          switchScene('sbo_hall', 760);
        } else if (near.id === 'to_sbo_women') {
          switchScene('sbo_women', 140);
        } else if (near.id === 'to_sbo_hall_from_women') {
          switchScene('sbo_hall', SBO_HALL_WIDTH - 110);
        } else if (near.id === 'to_sbo_men_shower') {
          switchScene('sbo_men_shower', 140);
        } else if (near.id === 'to_sbo_men_from_shower') {
          switchScene('sbo_men', SBO_LOCKER_WIDTH - 140);
        } else if (near.id === 'to_sbo_women_shower') {
          switchScene('sbo_women_shower', 140);
        } else if (near.id === 'to_sbo_women_from_shower') {
          switchScene('sbo_women', SBO_LOCKER_WIDTH - 140);
        } else if (near.id === 'zhenya') {
          gameState.facing = zhenyaX >= gameState.playerX ? 1 : -1;
          zhenyaPhraseUntil = 0;
          if (courier.story) { // один раз после пинка
            courier.story = false;
            startDialogue([{ speaker: 'Женя', text: 'Знаешь, Иванна, тут со мной такое случилось… Тебе лучше не знать.' }]);
            return;
          }
          if (gameState.heldDrinks.some((d, i, a) => i === a.length - 1 && d.spice)) { giveSpiced('zhenya'); return; }
          if (gameState.heldDrinks.length > 0) {
            const treat = gameState.heldDrinks.pop(); updateDrinkButtonUI();
            giveOnce('coffee', 'zhenya', ZHENYA_STEP);
            const cold = dispLevel('zhenya') < 2;
            startDialogue([
              { speaker: 'Иванна', mood: 'laugh', text: 'Женя, угощайся! Это «' + treat.name + '».' },
              { speaker: 'Женя', mood: cold ? 'normal' : 'laugh', ivanna: cold ? 'normal' : 'laugh', text: cold ? 'Ладно, давай сюда.' : 'Вот это да! Спасибо, Иванна, выручила!' }
            ]);
            return;
          }
          if (gameState.playerOutfit === 'towel') { zhenyaTowel(); return; }
          startDialogue(zhenyaLines());
        } else if (near.id === 'door_204' && paperStep === 1) {
          if (inDrawer('docs')) drawerNote('Документы'); else talkAccountantPaper();
        } else if (near.id === 'door_204') {
          if (!gameState.hasBossSignature) {
            startDialogue([{ speaker: 'Елена Петровна Ковалёва (бухгалтер)', text: 'Без подписи Евгения Викторовича я принять не могу!' }]);
          } else {
            awardCoins(60);
            startDialogue([{ speaker: 'Елена Петровна Ковалёва (бухгалтер)', text: 'Все заказы на месте и подпись есть. Принято! (+60 монет).' }], () => { gameState.questStage = 4; updateQuestUI(); changeDisp('boss', 8); });
          }
        } else {
          const allOfficeDoors = [...OFFICE_1F_DOORS, ...OFFICE_2F_DOORS];
          const foundDoor = allOfficeDoors.find(d => d.id === near.id);
          if (foundDoor) startDialogue([{ speaker: foundDoor.speaker, text: foundDoor.msg }]);
        }
      }

      // --- УПРАВЛЕНИЕ ---
      window.addEventListener('keydown', e => {
        if (inventoryDialog.open || phoneDialog.open) return;
        if ((e.code === 'Enter' || e.code === 'Space') && e.target instanceof Element && e.target.closest('#quest-toggle, #btn-menu, #btn-inventory')) return;
        if (activeDialogue && !e.repeat && /^(Digit|Numpad)[12]$/.test(e.code)) {
          const btn = document.getElementById('dialogue-choices').children[Number(e.code.slice(-1)) - 1];
          if (btn) btn.click();
        }
        if ((e.code === 'Digit0' || e.code === 'Numpad0') && !e.repeat) spawnZombies(); // тестовый спавн
        if (e.code === 'Digit9' && !e.repeat) { awardCoins(500); zombieKills += 10; if (shopBox.style.display !== 'none') renderShop(); } // тест
        if (e.code === 'KeyQ' && !e.repeat) cycleWeapon();
        if (e.code === 'Escape' && shopBox.style.display !== 'none') closeShop();
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') gameState.isMovingLeft = true;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') gameState.isMovingRight = true;
        if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
          if (e.repeat) { e.preventDefault(); return; }
          if (!gameState.modalOpen || !ui.vendingModal.classList.contains('hidden')) {
            e.preventDefault(); triggerAction();
          }
        }
      });
      window.addEventListener('keyup', e => {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') gameState.isMovingLeft = false;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') gameState.isMovingRight = false;
      });
      function bindHoldBtn(btn, key) {
        const on = e => { e.preventDefault(); gameState[key] = true; btn.classList.add('is-held'); };
        const off = e => { e.preventDefault(); gameState[key] = false; btn.classList.remove('is-held'); };
        btn.addEventListener('mousedown', on); btn.addEventListener('mouseup', off); btn.addEventListener('mouseleave', off);
        btn.addEventListener('touchstart', on, { passive: false }); btn.addEventListener('touchend', off, { passive: false });
        btn.addEventListener('touchcancel', off, { passive: false });
      }
      bindHoldBtn(ui.btnLeft, 'isMovingLeft');
      bindHoldBtn(ui.btnRight, 'isMovingRight');
      ui.btnAction.addEventListener('click', () => { if (skipClick) { skipClick = false; return; } triggerAction(); });
      const questToggle = document.getElementById('quest-toggle');
      questToggle.addEventListener('click', () => {
        const expanded = questToggle.getAttribute('aria-expanded') !== 'true';
        questToggle.setAttribute('aria-expanded', String(expanded));
        ui.questText.classList.toggle('hidden', !expanded);
      });

      const inventoryButton = document.getElementById('btn-inventory');
      const inventoryDialog = document.getElementById('inventory');
      const phoneDialog = document.getElementById('game-phone');
      const phoneSlot = document.getElementById('inventory-phone');
      const usePhoneButton = document.getElementById('inventory-use');
      const phoneBack = document.getElementById('phone-back');
      const phoneTimeFormat = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });
      const phoneDateFormat = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
      const phoneApps = {
        tiktok: { title: 'TikTok', copy: 'В ленте пока нет видео.' },
        privat24: { title: 'Приват24', copy: '' },
        settings: { title: 'Настройки', copy: 'Об устройстве\nRedmi 14 · камера Leica' }
      };
      let phoneClockInterval;
      let currentPhoneApp = null;

      // --- ЯЩИК СТОЛА: личный сундук Иванны на 12 слотов ---
      const DRAWER_SLOTS = 16;
      const drawer = new Set(); // ключи убранных вещей
      const inDrawer = key => drawer.has(key);
      const drawerNote = what => showToast(what + ' в сейфе Иванны (стол или шкафчик в кабинете мастера)');
      // всё, что сейчас есть у Иванны: [ключ, значок, название]
      const ownedItems = () => [['phone', '📱', 'Redmi 14'],
        ...(gameState.hasPass ? [['pass', '🪪', 'Пропуск']] : []), ...(gameState.hasKeys ? [['keys', '🔑', 'Ключи']] : []),
        ...(gameState.hasUniform && !gameState.uniformInLocker && gameState.playerOutfit !== 'work' ? [['helmet', '⛑️', 'Каска'], ['robe', '🧥', 'Роба'], ['pants', '👖', 'Штаны']] : []), ...(hasMazut ? [['mazut', '🛢️', 'Мазут']] : []),
        ...(jobStep === 5 ? [['materials', '📦', 'Материалы']] : []), ...(paperStep === 1 ? [['docs', '📄', 'Документы']] : [])];

      // оружие Иванны: молоток (взят со стола) и купленное в магазине
      const weaponList = () => [...(hammerFrom !== null || cheats.arsenal ? ['hammer'] : []), ...owned];
      const safeItems = () => [...ownedItems(), ...weaponList().map(id => [id, weaponIcon(id), WEAPONS[id].name, true])];
      const SAFE_LOCKER_X = -8; // шкафчик слева от выходной двери
      const slotPos = new Map(); // ключ -> номер ячейки (в рюкзаке или в сейфе)
      let safeCells = [[], []];  // что сейчас лежит по ячейкам: [рюкзак, сейф]

      const drawerBox = document.createElement('div');
      drawerBox.style.cssText = 'position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(2,6,23,.75);padding:8px;color:#f1f5f9;font-family:Inter,sans-serif;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none';
      document.body.appendChild(drawerBox);
      function layoutCells(items, size) {
        const cells = Array(size).fill(null), rest = [];
        for (const it of items) {
          const i = slotPos.get(it[0]);
          if (i >= 0 && i < size && !cells[i]) cells[i] = it; else rest.push(it);
        }
        for (const it of rest) {
          const i = cells.indexOf(null);
          if (i >= 0) { cells[i] = it; slotPos.set(it[0], i); }
        }
        return cells;
      }
      function renderDrawerBox() {
        const all = safeItems();
        drawer.forEach(key => { if (!all.some(i => i[0] === key)) drawer.delete(key); });
        safeCells = [layoutCells(all.filter(i => !drawer.has(i[0])), BACKPACK_SLOTS), layoutCells(all.filter(i => drawer.has(i[0])), DRAWER_SLOTS)];
        const grid = (title, side) =>
          '<div style="flex:1 1 0;min-width:0;max-width:340px"><div style="font-weight:800;font-size:14px;margin-bottom:6px">' + title + '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px">' +
          safeCells[side].map((it, i) =>
            '<button type="button" data-slot="' + i + '" data-side="' + side + '"' + (it ? ' data-key="' + it[0] + '"' : '') +
              ' style="height:min(60px,14.5vh);min-width:0;padding:2px;touch-action:none;border-radius:10px;border:2px ' + (it ? 'solid #64748b' : 'dashed #334155') + ';background:' + (it ? '#1b2940' : 'transparent') +
              ';color:#f1f5f9;font-size:10px;font-weight:700;line-height:1.1;overflow:hidden">' +
              (it ? '<div style="height:24px;font-size:19px;pointer-events:none">' + (it[3] ? '<div style="width:26px;height:24px;margin:auto">' + it[1] + '</div>' : it[1]) + '</div>' + it[2] : '') + '</button>'
          ).join('') + '</div></div>';
        drawerBox.innerHTML = '<div style="background:#0f172a;border:2px solid #b45309;border-radius:14px;padding:12px;width:min(720px,100%);max-height:100%;overflow:auto">' +
          '<div style="display:flex;gap:14px;justify-content:center">' + grid('Рюкзак', 0) + grid('Сейф Иванны (стол и шкафчик)', 1) +
          '</div><div style="font-size:11px;color:#94a3b8;margin:8px 0">Перетащи вещь в нужную ячейку или просто нажми на неё.</div>' +
          '<button type="button" data-close style="width:100%;min-height:40px;border-radius:9px;background:#fbbf24;color:#111827;font-weight:800">Закрыть</button></div>';
      }
      // переложить вещь в ячейку; если там занято — вещи меняются местами
      function moveItem(key, side, index) {
        const from = drawer.has(key) ? 1 : 0, fromIndex = slotPos.get(key);
        const other = safeCells[side][index];
        const put = (k, s, i) => { if (s) drawer.add(k); else drawer.delete(k); slotPos.set(k, i); };
        put(key, side, index);
        if (other && other[0] !== key) put(other[0], from, fromIndex);
        if (weapon && drawer.has(weapon)) { weapon = null; firing = 0; swing = null; reload = null; } // убранным оружием не пользуются
        playPaperRustle(); renderDrawerBox();
      }
      function openDrawerBox() {
        gameState.modalOpen = true; renderDrawerBox(); drawerBox.style.display = 'flex';
      }
      function closeDrawerBox() {
        endDrag();
        drawerBox.style.display = 'none'; gameState.modalOpen = false;
      }
      // перетаскивание пальцем или мышью
      let drag = null;
      function endDrag() { if (drag && drag.ghost) drag.ghost.remove(); drag = null; }
      drawerBox.addEventListener('pointerdown', e => {
        const cell = e.target.closest('[data-key]');
        if (cell && !drag) drag = { cell, key: cell.dataset.key, id: e.pointerId, x: e.clientX, y: e.clientY, ghost: null };
      });
      addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.ghost) {
          if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
          const box = drag.cell.getBoundingClientRect();
          drag.ghost = drag.cell.cloneNode(true);
          Object.assign(drag.ghost.style, { position: 'fixed', zIndex: 61, width: box.width + 'px', height: box.height + 'px', pointerEvents: 'none', opacity: 0.9, borderColor: '#fbbf24', color: '#f1f5f9', transform: 'translate(-50%,-50%) scale(1.1)' });
          document.body.appendChild(drag.ghost);
          drag.cell.style.opacity = 0.35;
        }
        drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
      });
      addEventListener('pointerup', e => {
        if (!drag || e.pointerId !== drag.id) return;
        const { key, ghost } = drag;
        endDrag();
        if (!ghost) return; // обычное нажатие обработает click
        const to = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]');
        if (to && drawerBox.contains(to)) moveItem(key, Number(to.dataset.side), Number(to.dataset.slot));
        else renderDrawerBox();
      });
      addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) { endDrag(); renderDrawerBox(); } });
      drawerBox.addEventListener('click', e => {
        const btn = e.target.closest('button');
        if (!btn) return;
        if (btn.hasAttribute('data-close')) { closeDrawerBox(); return; }
        if (!btn.dataset.key) return;
        const side = btn.dataset.side === '1' ? 0 : 1, free = safeCells[side].indexOf(null);
        if (free >= 0) moveItem(btn.dataset.key, side, free);
      });

      // ячейки открываются ключами: сначала щелчок замка, потом дверца
      function unlockThen(open) {
        if (!gameState.hasKeys || inDrawer('keys')) {
          startDialogue([{ speaker: 'Иванна', text: gameState.hasKeys ? 'Ключи остались в ящике стола. Надо забрать.' : 'Заперто. А ключей у меня ещё нет — нужно получить у кладовщика.' }]);
          return;
        }
        gameState.modalOpen = true; gameState.isMovingLeft = gameState.isMovingRight = false; gameState.walkPhase = 0;
        playShot('key_open');
        setTimeout(() => { gameState.modalOpen = false; open(); }, 900);
      }

      function selectPhone(selected) {
        phoneSlot.setAttribute('aria-expanded', String(selected));
        usePhoneButton.classList.toggle('hidden', !selected);
        pickForInspect(selected ? { id: 'phone', name: 'Redmi 14', icon: '📱' } : null);
      }

      function closeInventory() {
        selectPhone(false);
        inventoryDialog.close();
        gameState.modalOpen = false;
        inventoryButton.focus();
      }

      function updatePhoneClock() {
        const now = new Date(), time = phoneTimeFormat.format(now);
        document.getElementById('phone-time').textContent = time;
        document.getElementById('phone-time-small').textContent = time;
        document.getElementById('phone-date').textContent = phoneDateFormat.format(now);
      }

      function showPhoneApp(appId) {
        const app = phoneApps[appId], previous = currentPhoneApp;
        document.getElementById('phone-home').classList.toggle('hidden', Boolean(app));
        document.getElementById('phone-app-page').classList.toggle('hidden', !app);
        phoneBack.classList.toggle('hidden', !app);
        document.getElementById('privat24-page').classList.toggle('hidden', appId !== 'privat24');
        document.getElementById('phone-notifications').classList.toggle('hidden', Boolean(app));
        if (appId === 'privat24') updatePrivat24UI();
        currentPhoneApp = appId;
        if (app) {
          document.getElementById('phone-app-title').textContent = app.title;
          document.getElementById('phone-app-copy').textContent = app.copy;
          phoneBack.focus();
        } else if (previous) phoneDialog.querySelector('[data-phone-app="' + previous + '"]').focus();
      }

      function closePhone() {
        clearInterval(phoneClockInterval);
        phoneDialog.close();
        gameState.modalOpen = false;
        inventoryButton.focus();
      }

      inventoryButton.addEventListener('click', () => {
        if (mmOpen || activeDialogue || gameState.modalOpen || isTransitioning || gameState.isPlayerChanging || gameState.isPlayerShowering || kick || watching || escort) return;
        stopSpray(); sprayHeldDown = false;
        gameState.isMovingLeft = gameState.isMovingRight = false;
        gameState.modalOpen = true;
        selectPhone(false);
        renderJobItems();
        inventoryDialog.showModal();
      });
      phoneSlot.addEventListener('click', () => selectPhone(phoneSlot.getAttribute('aria-expanded') !== 'true'));
      document.getElementById('inventory-close').addEventListener('click', closeInventory);
      inventoryDialog.addEventListener('click', e => {
        if (e.target.closest('button')) return;
        if (phoneSlot.getAttribute('aria-expanded') === 'true') selectPhone(false);
        else if (e.target === inventoryDialog) closeInventory();
      });
      inventoryDialog.addEventListener('cancel', e => {
        e.preventDefault();
        if (phoneSlot.getAttribute('aria-expanded') === 'true') { selectPhone(false); phoneSlot.focus(); }
        else closeInventory();
      });
      usePhoneButton.addEventListener('click', () => {
        selectPhone(false);
        inventoryDialog.close();
        showPhoneApp(null);
        updatePhoneClock();
        phoneDialog.showModal();
        phoneClockInterval = setInterval(updatePhoneClock, 1000);
      });
      phoneDialog.querySelectorAll('[data-phone-close]').forEach(btn => btn.addEventListener('click', closePhone));
      phoneDialog.querySelectorAll('[data-phone-app]').forEach(btn => btn.addEventListener('click', () => showPhoneApp(btn.dataset.phoneApp)));
      phoneBack.addEventListener('click', () => showPhoneApp(null));
      phoneDialog.addEventListener('cancel', e => {
        e.preventDefault();
        if (currentPhoneApp) showPhoneApp(null); else closePhone();
      });

