      // --- ЖИВЫЕ NPC В СБО (БАНЯ): 4 МУЖЧИНЫ И 4 ЖЕНЩИНЫ ---
      const SBO_DOOR_HALL_X = 120;
      const SBO_DOOR_SHOWER_X = SBO_LOCKER_WIDTH - 120;
      const SBO_SHOWER_EXIT_X = 120;
      function getShowerHeadX(showerIdx) {
        return 240 + showerIdx * 112 + 52;
      }

      let sboMenNPCs = [];
      let sboWomenNPCs = [];

      function createSboNPCList(isWomen, presets) {
        return presets.map((p, idx) => {
          const lockerX = getLockerX(p.lockerIdx);
          const showerX = getShowerHeadX(idx);
          let state = 'hidden';
          let room = 'locker';
          let x = SBO_DOOR_HALL_X;
          let outfit = 'work';
          let alpha = 0;
          let waitTimer = 0;
          let progress = 0;
          let facing = 1;

          if (idx === 0) {
            state = 'to_locker_undress'; room = 'locker'; x = lockerX - 95; outfit = 'work'; alpha = 1; facing = 1;
          } else if (idx === 1) {
            state = 'undressing'; room = 'locker'; x = lockerX; outfit = 'work'; alpha = 1; progress = 0.35; facing = 1;
          } else if (idx === 2) {
            state = 'showering'; room = 'shower'; x = showerX; outfit = 'towel'; alpha = 1; progress = 0.4; facing = -1;
          } else if (idx === 3) {
            state = 'to_locker_dress'; room = 'locker'; x = lockerX + 180; outfit = 'towel'; alpha = 1; facing = -1;
          }

          return {
            ...p,
            isWomen,
            showerIdx: idx,
            lockerX,
            showerX,
            x,
            room,
            state,
            outfit,
            speed: 54 + Math.random() * 18,
            facing,
            walkPhase: 0,
            alpha,
            waitTimer,
            progress,
            actionDuration: 4.5 + Math.random() * 1.5,
            showerDuration: 6.0 + Math.random() * 2.0
          };
        });
      }

      function initSboNPCs() {
        const menPresets = [
          { lockerIdx: 0, workJacket: '#1e3a8a', workAccent: '#f59e0b', workPants: '#1f2937', helmetColor: '#facc15', towelColor: '#e2e8f0', homeJacket: '#15803d', homeAccent: '#bbf7d0', homePants: '#1e293b', hairColor: '#3b2f2f' },
          { lockerIdx: 2, workJacket: '#4b5563', workAccent: '#dc2626', workPants: '#111827', helmetColor: '#fb923c', towelColor: '#bae6fd', homeJacket: '#7c2d12', homeAccent: '#fed7aa', homePants: '#334155', hairColor: '#1f2937' },
          { lockerIdx: 5, workJacket: '#0f766e', workAccent: '#fde047', workPants: '#1e293b', helmetColor: '#f8fafc', towelColor: '#cbd5e1', homeJacket: '#3730a3', homeAccent: '#c7d2fe', homePants: '#0f172a', hairColor: '#5c4033' },
          { lockerIdx: 9, workJacket: '#334155', workAccent: '#38bdf8', workPants: '#111827', helmetColor: '#facc15', towelColor: '#f1f5f9', homeJacket: '#9a3412', homeAccent: '#ffedd5', homePants: '#1e293b', hairColor: '#27272a' }
        ];
        const womenPresets = [
          { lockerIdx: 1, workJacket: '#1e40af', workAccent: '#93c5fd', workPants: '#1e293b', helmetColor: '#f8fafc', towelColor: '#f472b6', homeJacket: '#be185d', homeAccent: '#fbcfe8', homePants: '#334155', hairColor: '#451a03' },
          { lockerIdx: 4, workJacket: '#047857', workAccent: '#a7f3d0', workPants: '#1f2937', helmetColor: '#fde047', towelColor: '#f9a8d4', homeJacket: '#7e22ce', homeAccent: '#e9d5ff', homePants: '#1e293b', hairColor: '#92400e' },
          { lockerIdx: 8, workJacket: '#374151', workAccent: '#fbbf24', workPants: '#0f172a', helmetColor: '#f8fafc', towelColor: '#ec4899', homeJacket: '#0369a1', homeAccent: '#bae6fd', homePants: '#1e293b', hairColor: '#1f2937' },
          { lockerIdx: 11, workJacket: '#4c1d95', workAccent: '#ddd6fe', workPants: '#1e293b', helmetColor: '#fb923c', towelColor: '#fb7fc0', homeJacket: '#b91c1c', homeAccent: '#fecaca', homePants: '#0f172a', hairColor: '#713f12' }
        ];
        sboMenNPCs = createSboNPCList(false, menPresets);
        sboWomenNPCs = createSboNPCList(true, womenPresets);
      }

      function updateSboNPCList(list, dt) {
        for (const npc of list) {
          switch (npc.state) {
            case 'hidden':
              npc.waitTimer -= dt;
              if (npc.waitTimer <= 0) {
                npc.room = 'locker'; npc.x = SBO_DOOR_HALL_X; npc.outfit = 'work';
                npc.facing = 1; npc.progress = 0; npc.state = 'entering_hall';
              }
              break;
            case 'entering_hall':
              npc.alpha = Math.min(1, npc.alpha + dt * 2.5);
              if (npc.alpha >= 1) npc.state = 'to_locker_undress';
              break;
            case 'to_locker_undress': {
              const dist = npc.lockerX - npc.x;
              if (Math.abs(dist) <= 3) {
                npc.x = npc.lockerX; npc.walkPhase = 0; npc.progress = 0; npc.state = 'undressing';
              } else {
                npc.facing = Math.sign(dist); npc.x += npc.facing * npc.speed * dt; npc.walkPhase += dt * 7.5;
              }
              break;
            }
            case 'undressing':
              npc.progress += dt / npc.actionDuration;
              if (npc.progress >= 1) {
                npc.progress = 0; npc.outfit = 'towel'; npc.state = 'to_shower_door';
              }
              break;
            case 'to_shower_door': {
              const dist = SBO_DOOR_SHOWER_X - npc.x;
              if (Math.abs(dist) <= 3) {
                npc.x = SBO_DOOR_SHOWER_X; npc.walkPhase = 0; npc.state = 'exiting_to_shower';
              } else {
                npc.facing = Math.sign(dist); npc.x += npc.facing * npc.speed * dt; npc.walkPhase += dt * 7.5;
              }
              break;
            }
            case 'exiting_to_shower':
              npc.alpha = Math.max(0, npc.alpha - dt * 3.0);
              if (npc.alpha <= 0) {
                npc.room = 'shower'; npc.x = SBO_SHOWER_EXIT_X; npc.facing = 1; npc.state = 'entering_shower';
              }
              break;
            case 'entering_shower':
              npc.alpha = Math.min(1, npc.alpha + dt * 3.0);
              if (npc.alpha >= 1) npc.state = 'to_shower_head';
              break;
            case 'to_shower_head': {
              const dist = npc.showerX - npc.x;
              if (Math.abs(dist) <= 3) {
                npc.x = npc.showerX; npc.walkPhase = 0; npc.facing = -1; npc.progress = 0; npc.state = 'showering';
              } else {
                npc.facing = Math.sign(dist); npc.x += npc.facing * npc.speed * dt; npc.walkPhase += dt * 7.5;
              }
              break;
            }
            case 'showering':
              npc.progress += dt / npc.showerDuration;
              if (npc.progress >= 1) {
                npc.progress = 0; npc.state = 'to_shower_exit';
              }
              break;
            case 'to_shower_exit': {
              const dist = SBO_SHOWER_EXIT_X - npc.x;
              if (Math.abs(dist) <= 3) {
                npc.x = SBO_SHOWER_EXIT_X; npc.walkPhase = 0; npc.state = 'exiting_to_locker';
              } else {
                npc.facing = Math.sign(dist); npc.x += npc.facing * npc.speed * dt; npc.walkPhase += dt * 7.5;
              }
              break;
            }
            case 'exiting_to_locker':
              npc.alpha = Math.max(0, npc.alpha - dt * 3.0);
              if (npc.alpha <= 0) {
                npc.room = 'locker'; npc.x = SBO_DOOR_SHOWER_X; npc.facing = -1; npc.state = 'entering_locker_after_shower';
              }
              break;
            case 'entering_locker_after_shower':
              npc.alpha = Math.min(1, npc.alpha + dt * 3.0);
              if (npc.alpha >= 1) npc.state = 'to_locker_dress';
              break;
            case 'to_locker_dress': {
              const dist = npc.lockerX - npc.x;
              if (Math.abs(dist) <= 3) {
                npc.x = npc.lockerX; npc.walkPhase = 0; npc.progress = 0; npc.state = 'dressing';
              } else {
                npc.facing = Math.sign(dist); npc.x += npc.facing * npc.speed * dt; npc.walkPhase += dt * 7.5;
              }
              break;
            }
            case 'dressing':
              npc.progress += dt / npc.actionDuration;
              if (npc.progress >= 1) {
                npc.progress = 0; npc.outfit = 'home'; npc.state = 'to_hall_exit';
              }
              break;
            case 'to_hall_exit': {
              const dist = SBO_DOOR_HALL_X - npc.x;
              if (Math.abs(dist) <= 3) {
                npc.x = SBO_DOOR_HALL_X; npc.walkPhase = 0; npc.state = 'exiting_hall';
              } else {
                npc.facing = Math.sign(dist); npc.x += npc.facing * npc.speed * dt; npc.walkPhase += dt * 7.5;
              }
              break;
            }
            case 'exiting_hall':
              npc.alpha = Math.max(0, npc.alpha - dt * 2.5);
              if (npc.alpha <= 0) {
                npc.state = 'hidden'; npc.waitTimer = 6 + Math.random() * 8;
              }
              break;
          }
        }
      }

      function updateSboNPCs(dt) {
        updateSboNPCList(sboMenNPCs, dt);
        updateSboNPCList(sboWomenNPCs, dt);
      }

      function drawProgressBar(x, y, pct, label) {
        ctx.save();
        const w = 54, h = 9;
        ctx.fillStyle = 'rgba(15,23,42,0.88)';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x - w / 2, y, w, h, 4);
        ctx.fill();
        ctx.stroke();

        const fillW = Math.max(0, Math.min(1, pct)) * (w - 4);
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.roundRect(x - w / 2 + 2, y + 2, fillW, h - 4, 2);
        ctx.fill();

        if (label) {
          ctx.font = 'bold 10px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(15,23,42,0.85)';
          ctx.fillText(label, x + 1, y - 3);
          ctx.fillStyle = '#bbf7d0';
          ctx.fillText(label, x, y - 4);
        }
        ctx.restore();
      }

      // --- КРАСНАЯ ШЕСТИКОНЕЧНАЯ ЭМБЛЕМА (МЕТИНВЕСТ) НА КАСКЕ ---
      function drawMetinvestEmblem(c, cx, cy, r) {
        c.save();
        c.translate(cx, cy);
        c.strokeStyle = '#dc2626';
        c.fillStyle = '#dc2626';
        c.lineWidth = Math.max(1.2, r * 0.28);
        c.lineJoin = 'round';
        c.beginPath();
        for (let i = 0; i < 12; i++) {
          const angle = (i * Math.PI) / 6 - Math.PI / 2;
          const rad = i % 2 === 0 ? r : r * 0.56;
          const px = Math.cos(angle) * rad;
          const py = Math.sin(angle) * rad;
          if (i === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
        c.closePath();
        c.stroke();
        c.fillStyle = '#f8fafc';
        c.beginPath();
        c.arc(0, 0, r * 0.34, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }

      // --- ОТРИСОВКА ИНТЕРАКТИВНОГО ШКАФЧИКА №21 (ЖДЦ. Иванна База) ---
      function drawLockerModalCanvas() {
        const lc = ui.lockerCanvas;
        if (!lc) return;
        const c = lc.getContext('2d');
        const w = lc.width, h = lc.height;
        const outfit = gameState.playerOutfit; // 'work' | 'civilian' | 'towel'

        c.clearRect(0, 0, w, h);

        // Фон комнаты
        c.fillStyle = '#cbd5e1';
        c.fillRect(0, 0, w, h);

        // Внешний корпус металлического шкафчика
        const bx = 42, by = 22, bw = 290, bh = 396;
        c.fillStyle = '#94a3b8';
        c.fillRect(bx, by, bw, bh);
        c.strokeStyle = '#475569';
        c.lineWidth = 3;
        c.strokeRect(bx, by, bw, bh);

        // Внутренняя полость
        const ix = bx + 14, iy = by + 14, iw = bw - 28, ih = bh - 28;
        const bgGrad = c.createLinearGradient(ix, iy, ix, iy + ih);
        bgGrad.addColorStop(0, '#cbd5e1');
        bgGrad.addColorStop(0.5, '#e2e8f0');
        bgGrad.addColorStop(1, '#cbd5e1');
        c.fillStyle = bgGrad;
        c.fillRect(ix, iy, iw, ih);
        c.strokeStyle = '#64748b';
        c.lineWidth = 1.5;
        c.strokeRect(ix, iy, iw, ih);

        // Заклёпки по углам
        c.fillStyle = '#64748b';
        [[bx+7,by+7],[bx+bw-7,by+7],[bx+7,by+bh-7],[bx+bw-7,by+bh-7]].forEach(([rx,ry]) => {
          c.beginPath(); c.arc(rx, ry, 2.5, 0, Math.PI * 2); c.fill();
        });

        // --- ВЕРХНЯЯ ПОЛКА ---
        const shelfY = iy + 96;
        c.fillStyle = '#f1f5f9';
        c.fillRect(ix, shelfY, iw, 10);
        c.strokeStyle = '#64748b';
        c.strokeRect(ix, shelfY, iw, 10);
        c.fillStyle = '#94a3b8';
        c.fillRect(ix, shelfY + 10, iw, 5);

        // Чёрная вязаная шапка с ушками (лежит на полке, если НЕ в гражданском)
        if (outfit !== 'civilian') {
          c.save();
          c.translate(ix + 58, shelfY);
          // Помпоны/ушки
          c.fillStyle = '#1f2937';
          c.beginPath(); c.arc(-22, -40, 9, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(22, -40, 9, 0, Math.PI * 2); c.fill();
          // Основная часть шапки
          c.fillStyle = '#1e293b';
          c.beginPath();
          c.arc(0, -14, 28, Math.PI, 0);
          c.lineTo(28, -2); c.lineTo(-28, -2);
          c.closePath(); c.fill();
          // Отворот
          c.fillStyle = '#334155';
          c.beginPath(); c.roundRect(-30, -13, 60, 13, 4); c.fill();
          c.strokeStyle = '#0f172a'; c.lineWidth = 1.5; c.stroke();
          // Вязаная фактура
          c.strokeStyle = 'rgba(255,255,255,0.12)';
          for (let vx = -22; vx <= 22; vx += 7) {
            c.beginPath(); c.moveTo(vx, -12); c.lineTo(vx, -1); c.stroke();
          }
          c.restore();
        }

        // Шампунь, два мыла и радужная мочалка (убираются, когда Иванна раздевается купаться)
        if (outfit !== 'towel') {
          // Флакон шампуня
          c.save();
          c.translate(ix + 148, shelfY);
          c.fillStyle = '#cbd5e1';
          c.beginPath(); c.roundRect(-12, -52, 24, 52, 7); c.fill();
          c.strokeStyle = '#64748b'; c.lineWidth = 1.2; c.stroke();
          c.fillStyle = '#f8fafc';
          c.fillRect(-9, -36, 18, 22);
          c.fillStyle = '#38bdf8';
          c.fillRect(-6, -58, 12, 7);
          c.restore();

          // Два куска мыла
          c.fillStyle = '#fef3c7';
          c.strokeStyle = '#b45309';
          c.lineWidth = 1;
          c.beginPath(); c.roundRect(ix + 162, shelfY - 12, 28, 12, 3); c.fill(); c.stroke();
          c.fillStyle = '#fde68a';
          c.beginPath(); c.roundRect(ix + 164, shelfY - 23, 26, 11, 3); c.fill(); c.stroke();

          // Радужная мочалка
          c.save();
          c.translate(ix + 220, shelfY - 24);
          // Шнурок
          c.strokeStyle = '#d6d3d1'; c.lineWidth = 2;
          c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(6, 40, -2, 42); c.quadraticCurveTo(-8, 40, 0, 14); c.stroke();
          const puffColors = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#c084fc'];
          puffColors.forEach((col, i) => {
            const ang = (i / puffColors.length) * Math.PI * 2;
            c.fillStyle = col;
            c.beginPath();
            c.arc(Math.cos(ang) * 10, Math.sin(ang) * 9, 11, 0, Math.PI * 2);
            c.fill();
          });
          c.fillStyle = '#fde68a';
          c.beginPath(); c.arc(0, 0, 8, 0, Math.PI * 2); c.fill();
          c.restore();
        } else {
          // Подпись что вещи взяты в душ
          c.fillStyle = 'rgba(100,116,139,0.75)';
          c.font = 'italic 10px Inter, sans-serif';
          c.textAlign = 'center';
          c.fillText('Шампунь и мочалка в душе', ix + 188, shelfY - 14);
        }

        // --- ШТАНГА ДЛЯ ВЕШАЛОК ---
        const rodY = shelfY + 34;
        c.fillStyle = '#94a3b8';
        c.fillRect(ix, rodY, iw, 7);
        c.strokeStyle = '#475569';
        c.lineWidth = 1;
        c.strokeRect(ix, rodY, iw, 7);

        // Вспомогательная функция крючка вешалки
        function drawHanger(hx, hy) {
          c.strokeStyle = '#475569';
          c.lineWidth = 2.5;
          c.beginPath();
          c.arc(hx, hy - 3, 5, Math.PI, 0);
          c.lineTo(hx, hy + 8);
          c.moveTo(hx, hy + 8); c.lineTo(hx - 26, hy + 24);
          c.moveTo(hx, hy + 8); c.lineTo(hx + 26, hy + 24);
          c.stroke();
        }

        // 1) КРЕМОВАЯ КУРТКА с меховым капюшоном (висит, если НЕ в гражданском)
        if (outfit !== 'civilian') {
          const jx = ix + 105, jy = rodY + 26;
          drawHanger(jx, rodY + 2);
          // Капюшон с мехом
          c.fillStyle = '#d6c3a5';
          c.beginPath(); c.ellipse(jx, jy + 6, 26, 12, 0, Math.PI, 0); c.fill();
          c.strokeStyle = '#a89271'; c.lineWidth = 2; c.stroke();
          // Рукава кремовые
          c.fillStyle = '#efe1c6';
          c.strokeStyle = '#8b7355';
          c.lineWidth = 1.5;
          c.beginPath(); c.roundRect(jx - 44, jy + 10, 18, 86, 6); c.fill(); c.stroke();
          c.beginPath(); c.roundRect(jx + 26, jy + 10, 18, 86, 6); c.fill(); c.stroke();
          // Корпус куртки (кремовый цвет)
          c.fillStyle = '#f5ead6';
          c.beginPath();
          c.moveTo(jx - 28, jy + 6);
          c.lineTo(jx + 28, jy + 6);
          c.lineTo(jx + 34, jy + 114);
          c.lineTo(jx - 34, jy + 114);
          c.closePath();
          c.fill();
          c.stroke();
          // Молния и карманы
          c.strokeStyle = '#a89271';
          c.beginPath(); c.moveTo(jx, jy + 6); c.lineTo(jx, jy + 114); c.stroke();
          c.fillStyle = '#e5d4b7';
          c.fillRect(jx - 25, jy + 68, 18, 22); c.strokeRect(jx - 25, jy + 68, 18, 22);
          c.fillRect(jx + 7, jy + 68, 18, 22); c.strokeRect(jx + 7, jy + 68, 18, 22);
        }

        // 2) РАБОЧАЯ РОБА (видна после выдачи кладовщиком; стилизована под фото: тёмно-серая, красный воротник/вставки, белые полосы, флаг UA)
        if (outfit !== 'work' && introStep > 0) {
          const rx = ix + 195, ry = rodY + 26;
          drawHanger(rx, rodY + 2);
          // Рукава с красными вставками и белыми СОП
          c.fillStyle = '#4b5563';
          c.strokeStyle = '#1f2937';
          c.lineWidth = 1.5;
          c.beginPath(); c.roundRect(rx - 38, ry + 10, 16, 78, 5); c.fill(); c.stroke();
          c.beginPath(); c.roundRect(rx + 22, ry + 10, 16, 78, 5); c.fill(); c.stroke();
          // Красные боковые вставки
          c.fillStyle = '#dc2626';
          c.fillRect(rx - 25, ry + 16, 6, 56);
          c.fillRect(rx + 19, ry + 16, 6, 56);
          // Корпус куртки робы
          c.fillStyle = '#4b5563';
          c.fillRect(rx - 22, ry + 6, 44, 96);
          c.strokeRect(rx - 22, ry + 6, 44, 96);
          // Красный воротник
          c.fillStyle = '#dc2626';
          c.fillRect(rx - 18, ry + 2, 36, 9);
          // Белая светоотражающая полоса на рукавах
          c.fillStyle = '#f8fafc';
          c.fillRect(rx - 38, ry + 40, 16, 8);
          c.fillRect(rx + 22, ry + 40, 16, 8);
          // Флажок Украины на правом рукаве
          c.fillStyle = '#0057b7'; c.fillRect(rx - 36, ry + 22, 12, 4);
          c.fillStyle = '#ffd700'; c.fillRect(rx - 36, ry + 26, 12, 4);
          // Молния и карманы
          c.strokeStyle = '#dc2626'; c.lineWidth = 1.5;
          c.beginPath(); c.moveTo(rx, ry + 11); c.lineTo(rx, ry + 102); c.stroke();
          c.strokeStyle = '#1f2937'; c.lineWidth = 1;
          c.strokeRect(rx - 18, ry + 22, 14, 16);
          c.strokeRect(rx + 4, ry + 22, 14, 16);
          c.strokeRect(rx - 18, ry + 62, 14, 18);
          c.strokeRect(rx + 4, ry + 62, 14, 18);
        }

        // --- ПОЛ ШКАФЧИКА (НИЗ) ---
        const floorY = iy + ih - 8;

        // 1) Зимние ботинки с мехом (стоят слева)
        const drawBoot = (bx2) => {
          c.fillStyle = '#94a3b8';
          c.strokeStyle = '#334155';
          c.lineWidth = 1.5;
          c.beginPath(); c.roundRect(bx2, floorY - 52, 26, 44, 4); c.fill(); c.stroke();
          c.beginPath(); c.roundRect(bx2 - 2, floorY - 18, 36, 18, 6); c.fill(); c.stroke();
          // Меховая опушка
          c.fillStyle = '#e7e5e4';
          c.fillRect(bx2 - 2, floorY - 56, 30, 8);
          // Подошва
          c.fillStyle = '#475569';
          c.fillRect(bx2 - 3, floorY - 6, 38, 6);
        };
        drawBoot(ix + 14);
        drawBoot(ix + 54);

        // 2) Чёрный рюкзак (на полу, когда Иванна НЕ в гражданском)
        if (outfit !== 'civilian') {
          c.save();
          c.translate(ix + 132, floorY - 6);
          c.fillStyle = '#111827';
          c.strokeStyle = '#374151';
          c.lineWidth = 1.5;
          // Ручка сверху
          c.beginPath(); c.arc(0, -56, 8, Math.PI, 0); c.stroke();
          // Тело рюкзака
          c.beginPath(); c.roundRect(-24, -52, 48, 56, 10); c.fill(); c.stroke();
          // Передний карман на молнии
          c.fillStyle = '#1f2937';
          c.beginPath(); c.roundRect(-17, -28, 34, 24, 6); c.fill(); c.stroke();
          c.strokeStyle = '#9ca3af'; c.lineWidth = 1.5;
          c.beginPath(); c.moveTo(-14, -22); c.lineTo(14, -22); c.stroke();
          c.restore();
        }

        // 3) Пакет АТБ
        c.save();
        c.translate(ix + 206, floorY);
        c.fillStyle = '#f8fafc';
        c.strokeStyle = '#cbd5e1';
        c.lineWidth = 1.5;
        // Ручки пакета-майки
        c.beginPath();
        c.moveTo(-26, -54); c.lineTo(-22, -78); c.lineTo(-10, -78); c.lineTo(-10, -54);
        c.moveTo(26, -54); c.lineTo(22, -78); c.lineTo(10, -78); c.lineTo(10, -54);
        c.fill(); c.stroke();
        // Тело пакета
        c.beginPath();
        c.moveTo(-30, -54); c.lineTo(30, -54);
        c.lineTo(34, -2); c.lineTo(-34, -2);
        c.closePath();
        c.fill(); c.stroke();
        // Зелёная надпись сверху «ЗЕЛЕНИЙ ПАКЕТ»
        c.fillStyle = '#4d7c0f';
        c.font = '900 6.5px Inter, sans-serif';
        c.textAlign = 'center';
        c.fillText('ЗЕЛЕНИЙ ПАКЕТ', 0, -40);
        // Крупный красный логотип «АТБ»
        c.fillStyle = '#dc2626';
        c.font = 'italic 900 20px Inter, sans-serif';
        c.fillText('АТБ', 0, -18);
        // Зелёная трава внизу
        c.fillStyle = '#65a30d';
        c.fillRect(-33, -9, 66, 7);
        c.beginPath();
        for (let gx = -32; gx < 32; gx += 6) {
          c.moveTo(gx, -9); c.lineTo(gx + 3, -15); c.lineTo(gx + 6, -9);
        }
        c.fill();
        c.restore();

        // 4) Белая каска с красной эмблемой (кладётся вниз, когда Иванна НЕ в робе)
        if (outfit !== 'work' && introStep > 0) {
          c.save();
          c.translate(ix + 114, floorY - 4);
          c.fillStyle = '#f8fafc';
          c.strokeStyle = '#94a3b8';
          c.lineWidth = 1.5;
          c.beginPath();
          c.arc(0, -10, 22, Math.PI, 0);
          c.closePath();
          c.fill(); c.stroke();
          // Козырёк
          c.fillStyle = '#e2e8f0';
          c.fillRect(-25, -10, 50, 6);
          c.strokeRect(-25, -10, 50, 6);
          // Красная шестиконечная эмблема Метинвест
          drawMetinvestEmblem(c, 0, -21, 7.5);
          c.restore();
        }

        // --- ОТКРЫТАЯ ДВЕРЦА ШКАФЧИКА (СПРАВА) ---
        const dx = bx + bw + 4, dw = 136;
        c.fillStyle = '#cbd5e1';
        c.beginPath();
        c.moveTo(dx, by); c.lineTo(dx + dw, by + 16);
        c.lineTo(dx + dw, by + bh - 16); c.lineTo(dx, by + bh);
        c.closePath();
        c.fill();
        c.strokeStyle = '#475569';
        c.lineWidth = 2.5;
        c.stroke();

        // Прорези вентиляции сверху дверцы
        c.fillStyle = '#64748b';
        for (let vy = 0; vy < 4; vy++) {
          c.fillRect(dx + 34, by + 46 + vy * 12, 62, 5);
        }

        // Замок дверцы
        c.fillStyle = '#94a3b8';
        c.beginPath(); c.roundRect(dx + dw - 24, by + 200, 12, 24, 4); c.fill();
        c.strokeStyle = '#334155'; c.lineWidth = 1; c.stroke();

        // Крючок на дверце
        const hookX = dx + 56, hookY = by + 128;
        c.fillStyle = '#64748b';
        c.fillRect(hookX - 6, hookY - 8, 12, 18);

        // Длинное РОЗОВОЕ полотенце (убирается, когда Иванна раздета для душа)
        if (outfit !== 'towel') {
          c.save();
          c.translate(hookX, hookY + 2);
          c.fillStyle = '#f472b6';
          c.strokeStyle = '#be185d';
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(0, 0);
          c.quadraticCurveTo(-24, 40, -32, 165);
          c.lineTo(-10, 152);
          c.lineTo(4, 178);
          c.lineTo(24, 155);
          c.lineTo(32, 130);
          c.quadraticCurveTo(22, 40, 0, 0);
          c.closePath();
          c.fill();
          c.stroke();
          // Полоски и складки полотенца
          c.strokeStyle = 'rgba(255,255,255,0.45)';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(-24, 128); c.lineTo(24, 120);
          c.moveTo(-28, 140); c.lineTo(22, 132);
          c.stroke();
          c.restore();
        } else {
          c.fillStyle = 'rgba(100,116,139,0.75)';
          c.font = 'italic 10px Inter, sans-serif';
          c.textAlign = 'center';
          c.fillText('Полотенце', hookX, hookY + 34);
          c.fillText('в душе', hookX, hookY + 46);
        }

        // Обновление подписи статуса
        const labels = {
          work: 'Сейчас на Иванне: рабочая роба (с флагом и СОП) и белая каска с эмблемой',
          civilian: 'Сейчас на Иванне: кремовая куртка, чёрная шапка с ушками и чёрный рюкзак',
          towel: 'Сейчас на Иванне: длинное розовое полотенце (шампунь и мочалка с собой — можно в душ!)'
        };
        if (ui.lockerStatusHint) ui.lockerStatusHint.textContent = labels[outfit] || '';
      }

      function setLockerButtonsDisabled(disabled) {
        ui.lockerBtnWork.disabled = disabled;
        ui.lockerBtnCivilian.disabled = disabled;
        ui.lockerBtnShower.disabled = disabled;
        ui.lockerCloseBtn.disabled = disabled;
      }

      function openLockerModal() {
        gameState.modalOpen = true;
        drawLockerModalCanvas();
        ui.lockerLoadingOverlay.classList.add('hidden');
        setLockerButtonsDisabled(false);
        ui.lockerModal.classList.remove('hidden');
      }

      function closeLockerModal() {
        if (gameState.isPlayerChanging) return;
        gameState.modalOpen = false;
        ui.lockerModal.classList.add('hidden');
      }

      ui.lockerCloseBtn.addEventListener('click', closeLockerModal);
      function startPlayerOutfitChange(targetOutfit, label) {
        if (gameState.playerOutfit === targetOutfit || gameState.isPlayerChanging) return;
        playPaperRustle();
        // НЕ закрываем шкафчик — загрузка происходит прямо внутри камеры шкафчика
        gameState.isPlayerChanging = true;
        gameState.playerChangeProgress = 0;
        gameState.playerChangeLabel = label;
        gameState.playerPendingOutfit = targetOutfit;
        setLockerButtonsDisabled(true);
        ui.lockerLoadingLabel.textContent = label;
        ui.lockerLoadingBar.style.width = '0%';
        ui.lockerLoadingPct.textContent = '0%';
        ui.lockerLoadingOverlay.classList.remove('hidden');
      }
      ui.lockerBtnWork.addEventListener('click', () => {
        if (introStep === 0) { showToast('Робы и каски ещё нет — получите у кладовщика'); return; }
        startPlayerOutfitChange('work', 'Одевается...');
      });
      ui.lockerBtnCivilian.addEventListener('click', () => {
        startPlayerOutfitChange('civilian', 'Одевается...');
      });
      ui.lockerBtnShower.addEventListener('click', () => {
        startPlayerOutfitChange('towel', 'Раздевается...');
      });

