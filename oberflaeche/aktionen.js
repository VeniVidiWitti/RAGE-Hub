// Alle Aktionen der Star-Citizen-Schnittstelle, nach Bereichen. Was hier fehlt, das Spiel aber meldet, erscheint unter „System“.
// Eintrag: [Titel, Hauptaktion, Zusatztasten, Zustand]   Zusatztasten: { Beschriftung: Aktion }   Zustand: Meldung -> [Text, an?]
'use strict';
const AUSFAHREN = { 1: 'eingefahren', 2: 'fährt aus', 3: 'ausgefahren', 4: 'fährt ein' };
const HAUPTMODUS = { 1: 'NAV', 2: 'SCM', 3: 'Tarnung' };
const schiff = m => m.fahrzeug?.zustand;
const anAus = w => w === undefined ? null : [w ? 'an' : 'aus', w];
const hilfe = name => m => { const h = schiff(m)?.flug?.einstellungen?.[name]; return h && (h.moeglich ? anAus(h.aktiv) : ['nicht vorhanden', false]); };
const strom = name => m => anAus(schiff(m)?.strom?.[name]);
const waffe = name => m => anAus(m.waffen?.einstellungen?.[name]);
const faehrt = name => m => { const z = schiff(m)?.flug?.zustand?.[name]; return z ? [AUSFAHREN[z], z !== 1] : null; };
const haupt = n => m => { const h = schiff(m)?.hauptmodus; return h ? [h.modus === n ? (h.bereit ? 'aktiv' : 'lädt') : '', h.modus === n] : null; };
const platz = n => m => { const o = m.figur?.zustand?.sitzmodus; return o === undefined ? null : [o === n ? 'aktiv' : '', o === n]; };
const dreier = (stamm, um = '_toggle') => [stamm + um, { Ein: stamm + '_on', Aus: stamm + '_off' }];

const BEREICHE = {
  flug: {
    'Flugmodus': [
      ['Flugmodus wechseln', 'v_master_mode_cycle', {}, m => { const h = schiff(m)?.hauptmodus; return h ? [HAUPTMODUS[h.modus] || '', false] : null; }],
      ['SCM', 'v_master_mode_set_scm', {}, haupt(2)], ['NAV', 'v_master_mode_set_nav', {}, haupt(1)],
      ['Quantumantrieb', 'v_toggle_qdrive_engagement', {}, m => { const q = schiff(m)?.quantum?.zustand; return q ? [{ 1: 'aus', 2: 'bereit', 3: 'richtet aus', 4: 'fliegt', 5: 'kühlt ab' }[q], q === 3 || q === 4] : null; }],
    ],
    'Landen und Andocken': [
      ['Fahrwerk', 'v_toggle_landing_system', { raus: 'v_deploy_landing_system', rein: 'v_retract_landing_system' }, faehrt('fahrwerk')],
      ['Landeerlaubnis', 'v_atc_request'], ['Ladezone anfragen', 'v_atc_loading_area_request'], ['Andocken anfragen', 'v_toggle_docking_request'],
      ['VTOL', ...dreier('v_vtol'), faehrt('vtol')], ['Umbau (Flügel)', 'v_transform_cycle', { raus: 'v_transform_deploy', rein: 'v_transform_retract' }, faehrt('umbau')],
    ],
    'Flughilfen': [
      ['Entkoppelt', ...dreier('v_ifcs_vector_decoupling'), m => { const h = schiff(m)?.flug?.einstellungen?.gekoppelt; return h && (h.moeglich ? anAus(!h.aktiv) : ['nicht vorhanden', false]); }],
      ['G-Schutz', 'v_ifcs_toggle_gforce_safety', { Ein: 'v_ifcs_gsafe_on', Aus: 'v_ifcs_gsafe_off' }, hilfe('gschutz')],
      ['Zielhilfe (ESP)', 'v_ifcs_toggle_esp', {}, hilfe('esp')], ['Stabilität', ...dreier('v_ifcs_stability'), hilfe('stabilitaet')],
      ['Schwerkraftausgleich', ...dreier('v_ifcs_gravity_compensation'), hilfe('schwerkraft')], ['Windausgleich', ...dreier('v_ifcs_wind_compensation'), hilfe('wind')],
      ['Abstandswarner', ...dreier('v_ifcs_proximity_assist'), hilfe('abstand')], ['Lagehaltung', ...dreier('v_ifcs_command'), hilfe('lagehaltung')],
      ['Flugsteuerung (IFCS)', ...dreier('v_ifcs_core'), hilfe('kern')],
    ],
    'Tempo und Schub': [
      ['Tempolimit', ...dreier('v_ifcs_speed_limiter'), hilfe('tempolimit')], ['Limit höher', 'v_ifcs_speed_limiter_up'], ['Limit niedriger', 'v_ifcs_speed_limiter_down'],
      ['Schubregler', 'v_ifcs_throttle_swap_mode', { haltend: 'v_ifcs_throttle_set_sticky', normal: 'v_ifcs_throttle_set_normal' }],
      ['G-Höchstwert löschen', 'v_ifcs_reset_gmeter_max'],
      ['Erweitertes HUD', ...dreier('v_flight_advanced_hud'), m => { const f = schiff(m), e = f?.flug?.einstellungen; return e && anAus(f.hauptmodus?.modus === 1 ? e.hudNav : e.hudScm); }],
    ],
  },
  schiff: {
    'Strom': [
      ['Startbereit machen', 'v_flightready'], ['Gesamtstrom', 'v_power_toggle', { Ein: 'v_power_set_on', Aus: 'v_power_set_off' }, strom('kraftwerk')],
      ['Schilde', 'v_power_toggle_shields', { Ein: 'v_power_set_shields_on', Aus: 'v_power_set_shields_off' }, strom('schilde')],
      ['Triebwerke', 'v_power_toggle_thrusters', { Ein: 'v_power_set_thrusters_on', Aus: 'v_power_set_thrusters_off' }, strom('triebwerke')],
      ['Waffen', 'v_power_toggle_weapons', { Ein: 'v_power_set_weapons_on', Aus: 'v_power_set_weapons_off' }, strom('waffen')],
    ],
    'Licht und Türen': [
      ['Licht', 'v_lights', { Ein: 'v_lights_on', Aus: 'v_lights_off' }, m => anAus(schiff(m)?.licht)],
      ['Nachtsicht', ...dreier('v_light_amplification'), m => anAus(m.turm ? m.turm.nachtsicht : schiff(m)?.flug?.einstellungen?.nachtsicht)],
      ['Türen', 'v_toggle_all_doors', { auf: 'v_open_all_doors', zu: 'v_close_all_doors' }, m => { const t = schiff(m)?.tueren?.offen; return t ? [t === 1 ? 'offen' : 'zu', t === 1] : null; }],
      ['Türschlösser', 'v_toggle_all_doorlocks', { auf: 'v_unlock_all_doors', zu: 'v_lock_all_doors' }, m => { const t = schiff(m)?.tueren?.schloss; return t ? [t === 2 ? 'verriegelt' : 'offen', t === 2] : null; }],
      ['Andockschlösser', 'v_toggle_all_portlocks', { auf: 'v_unlock_all_ports', zu: 'v_lock_all_ports' }],
    ],
    'Betriebsart': [
      ['Fliegen', 'v_set_flight_mode', {}, platz(2)], ['Waffen', 'v_set_guns_mode', {}, platz(3)], ['Scannen', 'v_set_scan_mode', {}, platz(6)], ['Bergbau', 'v_set_mining_mode', {}, platz(7)],
      ['Quantum', 'v_set_quantum_mode', {}, platz(8)], ['Tanken', 'v_set_refuel_mode', {}, platz(9)], ['Bergung', 'v_set_salvage_mode', {}, platz(11)],
      ['Nächste Betriebsart', 'v_operator_mode_cycle_forward'], ['Vorige Betriebsart', 'v_operator_mode_cycle_back'],
    ],
    'Platz und Funk': [
      ['Geschützturm 1', 'v_enter_remote_turret_1'], ['Geschützturm 2', 'v_enter_remote_turret_2'], ['Geschützturm 3', 'v_enter_remote_turret_3'], ['Ziel anfunken', 'v_target_hail'],
    ],
    'Notfall': [['Sitz schnell verlassen', 'v_emergency_exit'], ['Schleudersitz', 'v_eject'], ['Selbstzerstörung', 'v_self_destruct']],
  },
  waffen: {
    'Zielen und Feuern': [
      ['Geschütze fixiert', 'v_weapon_gimbals_state_toggle', { Ein: 'v_weapon_gimbals_state_set_locked', Aus: 'v_weapon_gimbals_state_set_unlocked' }, waffe('fixiert')],
      ['Versetzt feuern', ...dreier('v_weapon_staggered_fire'), waffe('versetzt')],
      ['Zielpunkt nachlaufend', 'v_weapon_pip_toggle_lead_lag', { Ein: 'v_weapon_pip_set_lag', Aus: 'v_weapon_pip_set_lead' }, waffe('nachlaufend')],
      ['Ein gemeinsamer Zielpunkt', 'v_weapon_pip_combination_type_toggle', { Ein: 'v_weapon_pip_combination_type_set_single', Aus: 'v_weapon_pip_combination_type_set_combined_weapon_group' }, waffe('einPunkt')],
      ['Zielpunkt ausblenden', ...dreier('v_weapon_pip_fade'), waffe('ausblenden')], ['Präzisionslinien', ...dreier('v_weapon_pip_prec_line'), waffe('linien')],
      ['Zielbild vergrößern', ...dreier('v_weapon_ui_scale'), waffe('gross')],
    ],
  },
  arbeit: {
    'Scannen': [['Scan auslösen', 'v_scanning_trigger_scan'], ['Radar-Ping', 'v_invoke_ping'], ['Scanfeld enger', 'v_inc_scan_focus_level'], ['Scanfeld weiter', 'v_dec_scan_focus_level']],
    'Bergbau': [
      ['Laser: Brechen / Absaugen', 'v_toggle_mining_laser_type'], ['Modul 1', 'v_mining_use_consumable1'], ['Modul 2', 'v_mining_use_consumable2'], ['Modul 3', 'v_mining_use_consumable3'],
      ['Dauermodul', 'v_mining_use_permanent_modifier'], ['Instabile Ladung abwerfen', 'v_jettison_volatile_cargo'],
    ],
    'Bergung': [
      ['Schwenkbar umschalten', 'v_salvage_toggle_gimbal_mode'], ['Ausrichtung zurücksetzen', 'v_salvage_reset_gimbal'], ['Strahlabstand größer', 'v_salvage_increase_beam_spacing'], ['Strahlabstand kleiner', 'v_salvage_decrease_beam_spacing'],
      ['Strahlachse drehen', 'v_salvage_toggle_beam_spacing_axis'], ['Alle Köpfe wählen', 'v_salvage_focus_all_heads'], ['Linker Kopf', 'v_salvage_focus_left'], ['Rechter Kopf', 'v_salvage_focus_right'],
      ['Zerbrechen wählen', 'v_salvage_focus_fracture'], ['Zersetzen wählen', 'v_salvage_focus_disintegrate'], ['Modul gewählter Kopf', 'v_salvage_cycle_modifiers_focused'], ['Modul links', 'v_salvage_cycle_modifiers_left'],
      ['Modul rechts', 'v_salvage_cycle_modifiers_right'], ['Modul Struktur', 'v_salvage_cycle_modifiers_structural'],
    ],
    'Traktorstrahl': [['Weiter weg', 'tractor_beam_vehicle_increase_distance'], ['Näher heran', 'tractor_beam_vehicle_decrease_distance']],
  },
  person: {
    'Ausrüstung': [['mobiGlas', 'mobiglas'], ['Sternenkarte', 'v_starmap'], ['Inventar', 'pc_pit_inventory'], ['Helm', 'toggleEquipHelmet'], ['Taschenlampe', 'toggle_flashlight'], ['Visier wischen', 'visor_wipe']],
    'Funk und Kamera': [['Sprechen (Kanal)', 'foip_pushtotalk'], ['Sprechen (Umgebung)', 'foip_pushtotalk_proximity'], ['Kanal wechseln', 'foip_cyclechannel'], ['Eigene Kamera', 'foip_viewownplayer']],
    'Kopfverfolgung und VR': [['Kopfverfolgung', 'headtrack_enabled'], ['Kopf neu ausrichten', 'headtrack_recenter_device'], ['VR', 'hmd_toggle'], ['VR neu ausrichten', 'hmd_recenter'], ['VR-Kinomodus', 'hmd_theater_mode_toggle']],
  },
};
// Lässt sich nicht zurücknehmen: nur mit zweitem Tippen
const HEIKEL = ['v_self_destruct', 'v_eject', 'v_emergency_exit', 'v_jettison_volatile_cargo'];
const alleAktionen = () => Object.values(BEREICHE).flatMap(b => Object.values(b).flat()).flatMap(([, h, z = {}]) => [h, ...Object.values(z)]);
if (typeof module !== 'undefined') module.exports = { BEREICHE, HEIKEL, alleAktionen };
