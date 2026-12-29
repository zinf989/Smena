// Склеивает части игры по порядку и запускает их как один скрипт
(function () {
  const PARTS = [
    '01_start',
    '02_data_tree',
    '03_zhenya_kick',
    '04_npc_lockers',
    '05_queue_weather_sounds',
    '06_phone_coffee_quest',
    '07_dialogs_sap_pc',
    '08_extinguishers_map',
    '09_zhenya_talk_safety',
    '10_interact_controls',
    '11_draw_characters',
    '12_street_bus_locations',
    '12a_pass_intro',
    '12b_canteen',
    '12c_street_art',
    '12d_evening_queue',
    '13_workshop_shop',
    '13a_zhdc_infected_visuals',
    '13b_zhdc_peace_visuals',
    '13c_zombie_art',
    '13d_molotov',
    '13e_sounds',
    '14_rooms_sbo',
    '14a_master_room',
    '15_puddles',
    '15a_weapon_icons_inspect',
    '16_tea_desk_loop',
    '16b_coke_shop',
    '16c_coke_zombies',
    '17_main_menu',
    '18_achievements',
    '19_audio'
  ];
  Promise.all(PARTS.map(name => fetch('js/game/' + name + '.js', { cache: 'no-cache' }).then(r => {
    if (!r.ok) throw new Error('Не найден файл js/game/' + name + '.js');
    return r.text();
  }))).then(texts => {
    const script = document.createElement('script');
    script.textContent = '(function () {\n' + texts.join('\n') + '\n})();\n//# sourceURL=game.js';
    document.body.appendChild(script);
  }).catch(e => alert('Игра не загрузилась: ' + e.message));
})();
