      // ===== ЖДЦ ПОСЛЕ ЗАРАЖЕНИЯ =====
      // Только внешний вид. Механики, двери и координаты берутся из мирной версии.
      // Сюжет включает так: gameState.jdcInfected = true;

      // --- ТЕСТ: перед релизом поставить false ---
      const ZHDC_TEST_ENABLED = true;
      // Тест работает, только если в адресе есть ?zhdctest
      const zhdcTestOn = ZHDC_TEST_ENABLED && /[?&]zhdctest\b/.test(location.search);
      let zhdcTestView = null; // null — как по сюжету; true/false — принудительно для проверки

      function isZhdcInfected() {
        return zhdcTestView === null ? gameState.jdcInfected === true : zhdcTestView;
      }

      // Слой поверх стен, окон и поездов (под дверями и предметами)
      function drawZhdcInfectedBack(groundY) {
        ctx.fillStyle = 'rgba(20,45,25,0.45)';
        ctx.fillRect(0, 0, WORKSHOP_WIDTH, groundY);
        ctx.fillStyle = 'rgba(60,10,10,0.5)';
        ctx.fillRect(0, groundY, WORKSHOP_WIDTH, 180);
      }

      // Общее затемнение: рисуется после ламп, до людей и подсказок
      function drawZhdcInfectedLight(groundY) {
        ctx.fillStyle = 'rgba(2,6,12,0.45)';
        ctx.fillRect(0, 0, WORKSHOP_WIDTH, groundY + 180);
      }

      // Временная кнопка (для телефона) и клавиша 7
      if (zhdcTestOn) {
        const toggle = () => { zhdcTestView = !isZhdcInfected(); };
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.style.cssText = 'position:fixed;left:12px;top:42%;z-index:24;padding:10px 14px;border-radius:12px;background:#0f172add;border:2px solid #fbbf24;color:#fff;font-weight:bold';
        btn.onclick = () => { btn.blur(); toggle(); };
        document.body.appendChild(btn);
        setInterval(() => {
          btn.style.display = gameState.scene === 'workshop' && !gameState.modalOpen && !activeDialogue ? 'block' : 'none';
          btn.textContent = isZhdcInfected() ? 'Тест: заражён' : 'Тест: мирный';
        }, 200);
        addEventListener('keydown', e => { if (!e.repeat && (e.code === 'Digit7' || e.code === 'Numpad7')) toggle(); });
      }
