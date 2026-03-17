import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, StyleSheet, Text, TouchableOpacity, StatusBar,
  Modal, TextInput, Alert, ScrollView, Image, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as SecureStore from 'expo-secure-store';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { getInjectedJS } from './LogicEngine';

// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────
const EGCA_LOGIN_URL = 'https://www.dgca.gov.in/digigov-portal/jsp/dgca/common/login.jsp';

// ─────────────────────────────────────────────
// AUTOMATION JS (moved outside component to prevent stale closures)
// ─────────────────────────────────────────────
const AUTOMATION_JS = `
(function() {
  if (window.__DISHA_AUTO_LOADED__) return;
  window.__DISHA_AUTO_LOADED__ = true;

  const State = { picEnabled: true };

  const _post = (obj) => { try { window.ReactNativeWebView?.postMessage(JSON.stringify(obj)); } catch(_) {} };
  const _log = (...a) => _post({ type: 'CONSOLE_LOG', data: a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ') });

  _log('🤖 AUTOMATION_JS loading...');

  // ── Airport ICAO map (complete from extension) ──
  const ICAO = {
    DEL:'VIDP',BOM:'VABB',BLR:'VOBL',MAA:'VOMM',HYD:'VOHS',CCU:'VECC',COK:'VOCI',
    ATQ:'VIAR',IXC:'VICG',JAI:'VIJP',JDH:'VIJO',UDR:'VAUD',IXJ:'VIJU',SXR:'VISR',
    LEH:'VILH',AGR:'VIAG',LKO:'VILK',VNS:'VIBN',IXD:'VIAL',GWL:'VIGR',IDR:'VAID',BHO:'VABP',
    PAT:'VEPT',IXR:'VERC',IXB:'VEBD',BBI:'VEBS',GAU:'VEGT',IXS:'VEKU',IXI:'VELR',
    DIB:'VEMN',IMF:'VEIM',IXA:'VEAT',AJL:'VELP',DMU:'VEMR',
    GOI:'VOGO',GOX:'VOGA',PNQ:'VAPO',NAG:'VANP',BHU:'VABV',RJT:'VARK',BDQ:'VABO',
    AMD:'VAAH',BHJ:'VABJ',IXY:'VAKE',PBD:'VAPR',
    TRV:'VOTV',IXM:'VOMD',TRZ:'VOTR',TIR:'VOTP',CJB:'VOCB',CNN:'VOKN',CCJ:'VOCL',
    IXE:'VOML',MYQ:'VOMY',RJA:'VORY',VTZ:'VOVZ',VGA:'VOBZ',RPR:'VARP',HBX:'VOHB',
    IXZ:'VOPB',AGX:'VOAT',
    BKN:'VIBK', KNU:'VIKA', STV:'VASU', JGA:'VAJM',
    TNI:'VIPT', PAB:'VABI', BEP:'VOBI', VDY:'VOJV', PYG:'VEPY',
    DXB:'OMDB',DWC:'OMDW',SHJ:'OMSJ',AUH:'OMAA',DOH:'OTHH',BAH:'OBBI',KWI:'OKKK',MCT:'OOMS',
    SIN:'WSSS',KUL:'WMKK',BKK:'VTBS',HKG:'VHHH',ICN:'RKSI',NRT:'RJAA',PEK:'ZBAA',PVG:'ZSPD',
    LHR:'EGLL',LGW:'EGKK',MAN:'EGCC',CDG:'LFPG',FRA:'EDDF',AMS:'EHAM',ZRH:'LSZH',
    MAD:'LEMD',BCN:'LEBL',FCO:'LIRF',MXP:'LIMC',IST:'LTFM',ATH:'LGAV',
    SYD:'YSSY',MEL:'YMML',BNE:'YBBN',PER:'YPPH',AKL:'NZAA',
    JFK:'KJFK',LAX:'KLAX',ORD:'KORD',DFW:'KDFW',SFO:'KSFO',MIA:'KMIA',ATL:'KATL',
    BOS:'KBOS',SEA:'KSEA',DEN:'KDEN',LAS:'KLAS',
    CMB:'VCBI',KTM:'VNKT',DAC:'VGHS',MLE:'VRMM',
  };

  const toICAO = (code) => ICAO[code?.toUpperCase()] || code || '';

  // ── Complete field map from extension ──
  const F = {
    fto:           'ftoId',
    reg:           'aircraftRegMstId',
    aircraftType:  'aircraftTypeId',
    func:          'pilotFuncPic',
    funcCopilot:   'pilotFuncCoPilot',
    dep:           'tkoffAerodrome',
    arr:           'lndgAerodrome',
    depDate:       'departuredate',
    depTime:       'departuretime',
    arrDate:       'arrivaldate',
    arrTime:       'arrivaltime',
    landings:      'numberOfLandings',
    dayTime:       'flyTimeIdDay',
    nightTime:     'flyTimeIdNight',
    bothTime:      'flyTimeIdBoth',
    pic:           'pilotInCommandIdCurrentEntry',
    verRole:       'verifiedById',
    verName:       'verifyPersonName',
    verStatus:     'verificationStatus',
    addBtn:        'btnAddAppTrnElbLndgTkOffDtl',
    submitBtn:     'btnAddSubmit',
    draftBtn:      'btnDraft',
  };

  const el = (id) => document.getElementById(id);
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  // ── fillField — native setter bypasses React/jQuery guards ──
  const fillField = (elem, val) => {
    if (!elem) return;
    const ns = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    if (ns) ns.call(elem, val); else elem.value = val;
    ['input','change','blur'].forEach(t => elem.dispatchEvent(new Event(t, { bubbles: true })));
  };

  // ── setChosen — full Chosen.js update from extension ──
  const setChosen = (selectId, value) => {
    return new Promise((resolve) => {
      const sel = el(selectId);
      if (!sel) { _log('❌ setChosen: not found:', selectId); resolve(false); return; }
      sel.value = value;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      if (typeof jQuery !== 'undefined' && jQuery(sel).data('chosen')) {
        jQuery(sel).trigger('chosen:updated');
      }
      setTimeout(() => {
        const container = document.querySelector('.chosen-container[id*="' + selectId + '"]');
        if (container) {
          const span = container.querySelector('.chosen-single span');
          if (span) {
            const opt = Array.from(sel.options).find(o => o.value == value);
            if (opt) span.innerText = opt.text;
          }
        }
        ['change','chosen:updated','keyup'].forEach(ev =>
          sel.dispatchEvent(new Event(ev, { bubbles: true }))
        );
        _log('✅ setChosen:', selectId, '=', value);
        resolve(true);
      }, 50);
    });
  };

  // ── fillAirport — searches by ICAO value then IATA text ──
  const fillAirport = async (fieldId, iataCode) => {
    const icao = toICAO(iataCode);
    const sel = el(fieldId);
    if (!sel) return false;
    let found = null;
    for (const o of sel.options) { if (o.value === icao) { found = o.value; break; } }
    if (!found) { for (const o of sel.options) { if (o.text.includes(iataCode)) { found = o.value; break; } } }
    if (!found) { const p = icao.slice(0,4); for (const o of sel.options) { if (o.text.includes(p)) { found = o.value; break; } } }
    if (found) { await setChosen(fieldId, found); return true; }
    _log('❌ Airport not found:', iataCode, icao, 'in', fieldId);
    return false;
  };

// ── Day/Night classification ──
  const classifyTime = (dep, arr) => {
  if (!dep || !arr) return 'day';
  const toMins = t => { const [h,m] = t.split(':').map(Number); return h*60+m; };
  const DAY_START = 6 * 60;   // 06:00
  const DAY_END   = 18 * 60;  // 18:00
  const depMins = toMins(dep);
  const arrMins = toMins(arr);
  const depIsDay = depMins >= DAY_START && depMins <= DAY_END;
  const arrIsDay = arrMins >= DAY_START && arrMins <= DAY_END;
  if (depIsDay && arrIsDay)   return 'day';
  if (!depIsDay && !arrIsDay) return 'night';
  return 'both';
};

  // ── calcDur ──
  const calcDur = (dep, arr) => {
    if (!dep || !arr) return '00:00';
    const [dh,dm] = dep.split(':').map(Number);
    const [ah,am] = arr.split(':').map(Number);
    let dM = dh*60+dm, aM = ah*60+am;
    if (aM < dM) aM += 1440;
    const tot = aM - dM;
    return String(Math.floor(tot/60)).padStart(2,'0') + ':' + String(tot%60).padStart(2,'0');
  };

  // ── Snapshot ──
  window.__disha_snapshot = () => {
  const BAD_VALS = new Set(['-1','0','','null','undefined','-1.0']);
  const BAD_TEXT = ['select','choose','-- ','please select','---'];
  const isBadVal = v => !v || BAD_VALS.has(String(v).trim());
  const isBadText = t => !t || BAD_TEXT.some(b => t.toLowerCase().startsWith(b));

  const getChosen = (id) => {
    const e = el(id);
    if (!e || e.tagName !== 'SELECT') return null;
    const val = e.value;
    if (isBadVal(val)) return null;
    const opt = Array.from(e.options).find(o => o.value === val);
    if (opt && !isBadText(opt.text.trim())) return opt.text.trim();
    const span = document.querySelector('#' + id + '_chosen .chosen-single span');
    if (span && !isBadText(span.textContent.trim())) return span.textContent.trim();
    return null;
  };
  const getRaw = (id) => {
    const e = el(id);
    if (!e || e.tagName === 'SELECT') return null;
    if (e.type === 'checkbox' || e.type === 'radio') return e.checked ? 'Yes ✓' : null;
    const v = (e.value || '').trim();
    return isBadVal(v) ? null : v;
  };
  const getCB = (id) => { const e = el(id); return (e && e.checked) ? 'Yes ✓' : null; };
  const getRadio = (...ids) => {
    for (const id of ids) {
      const e = el(id);
      if (e && e.checked) {
        const lbl = document.querySelector('label[for="' + id + '"]');
        return lbl ? lbl.textContent.trim() : 'Yes';
      }
    }
    return null;
  };
  const scanInput = (partialId) => {
    const lower = partialId.toLowerCase();
    for (const e of document.querySelectorAll('input[id],select[id],textarea[id]')) {
      if (e.id.toLowerCase() === lower) {
        if (e.tagName === 'SELECT') return getChosen(e.id);
        if (e.type === 'checkbox' || e.type === 'radio') return e.checked ? 'Yes ✓' : null;
        const v = (e.value || '').trim();
        if (!isBadVal(v)) return v;
      }
    }
    return null;
  };

  return [
    { l: 'FTO / Operator',           v: getChosen('ftoId') },
    { l: 'Registration',              v: getChosen('aircraftRegMstId') },
    { l: 'Aircraft Type',             v: getChosen('aircraftTypeId') },
    { l: 'PIC (Pilot in Command)',    v: getCB('pilotFuncPic') },
    { l: 'Co-Pilot Function',         v: getCB('pilotFuncCoPilot') },
    { l: 'Co-pilot / Student',        v: getChosen('pilotInCommandIdCurrentEntry') },
    { l: 'Student Name',              v: getRaw('otherPilotOrExaminer') },
    { l: 'Student License No.',       v: getRaw('picLicenseNo') },
    { l: 'Purpose', v: (() => {
      const r = getRadio('flyTrainingTestNormalIdTraining','flyTrainingTestNormalIdTest','flyTrainingTestNormalIdNormal');
      if (r) return r;
      if (getCB('flyCommercialId')) return 'Normal (Commercial)';
      return null;
    })() },
    { l: 'Commercial / Non-Comm',    v: getCB('flyCommercialId') ? 'Commercial ✓' : getCB('flyNonCommercialId') ? 'Non-Commercial' : null },
    { l: 'Exercise Type',             v: getChosen('exerciseTypeId') },
    { l: 'Departure Aerodrome',       v: getChosen('tkoffAerodrome') },
    { l: 'Arrival Aerodrome',         v: getChosen('lndgAerodrome') },
    { l: 'Departure Date',            v: scanInput('departuredate') },
    { l: 'Departure Time',            v: scanInput('departuretime') },
    { l: 'Arrival Date',              v: scanInput('arrivaldate') },
    { l: 'Arrival Time',              v: scanInput('arrivaltime') },
    { l: 'No. of Landings',           v: scanInput('numberOfLandings') },
    { l: 'Flight Time', v: (() => {
      if (getCB('flyTimeIdDay'))   return 'Day';
      if (getCB('flyTimeIdNight')) return 'Night';
      if (getCB('flyTimeIdBoth'))  return 'Day + Night';
      return null;
    })() },
    { l: 'Actual Instrument',         v: getCB('farInstrumentActual') },
    { l: 'Actual Instrument Time',    v: scanInput('farInstrumentActualTime') },
    { l: 'Simulated Instrument',      v: getCB('farInstrumentSimulated') },
    { l: 'Verifier Role',             v: getChosen('verifiedById') },
    { l: 'Verifier Name',             v: getChosen('verifyPersonName') },
    { l: 'Undertaken (Checkbox)',     v: getCB('verificationStatus') },
  ];
};

  // ── Fill flight ──
  window.__disha_fillFlight = async (flight) => {
    _log('✈️ Filling flight:', flight.flightNumber);
    const today = (() => {
      const d = new Date();
      return String(d.getDate()).padStart(2,'0') + '/' + String(d.getMonth()+1).padStart(2,'0') + '/' + d.getFullYear();
    })();
    const dateToUse = flight.date || today;

    if (el(F.depDate)) fillField(el(F.depDate), dateToUse);
    if (el(F.arrDate)) fillField(el(F.arrDate), dateToUse);
    if (flight.depTime) fillField(el(F.depTime), flight.depTime);
    if (flight.arrTime) fillField(el(F.arrTime), flight.arrTime);
    if (el('numberOfLandings')) fillField(el('numberOfLandings'), '1');

    if (flight.departure) await fillAirport(F.dep, flight.departure);
    if (flight.arrival)   await fillAirport(F.arr, flight.arrival);

    const dur = calcDur(flight.depTime, flight.arrTime);
    const dn = classifyTime(flight.depTime, flight.arrTime);
    const ftFieldId = dn === 'day' ? F.dayTime : dn === 'night' ? F.nightTime : F.bothTime;
    const ftField = el(ftFieldId);
    if (ftField) {
      ftField.checked = true;
      if (typeof window.setTotalTimeDuration === 'function') {
        window.setTotalTimeDuration('departuretime', 'arrivaltime');
      }
      ftField.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      ftField.dispatchEvent(new Event('change', { bubbles: true }));
      _log('🌞 Flight time: ' + dn + ' field=' + ftFieldId + ' checked=' + ftField.checked);
    }

    // Commercial purpose — auto-set
    const commEl = el('flyCommercialId');
    if (commEl) {
      commEl.checked = true;
      commEl.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      commEl.dispatchEvent(new Event('change', { bubbles: true }));
      _log('✅ Commercial purpose set');
    }
    await sleep(200);

    // Exercise type — auto-set to General/Line Flying
    const exEl = el('exerciseTypeId');
    if (exEl) {
      for (const o of exEl.options) {
        if (o.text.includes('General') || o.text.includes('Line Flying') || o.text.includes('General/Line')) {
          await setChosen('exerciseTypeId', o.value);
          _log('✅ Exercise type: General/Line Flying');
          break;
        }
      }
    }

    // Actual instrument checkbox — click FIRST to reveal time field
    const actInst = el('farInstrumentActual');
    if (actInst && !actInst.checked) {
      actInst.checked = true;
      actInst.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      actInst.dispatchEvent(new Event('change', { bubbles: true }));
      _log('✅ Actual instrument set');
    }

    // Wait for EGCA to show the time field, then fill it
    await new Promise(r => setTimeout(r, 300));

    const dur2 = calcDur(flight.depTime, flight.arrTime);
    if (dur2 && dur2 !== '00:00') {
      const [dh2, dm2] = dur2.split(':').map(Number);
      const instMins = Math.max(0, dh2 * 60 + dm2 - 10);
      const instTime = String(Math.floor(instMins/60)).padStart(2,'0') + ':' + String(instMins%60).padStart(2,'0');
      const actTimeEl = el('farInstrumentActualTime');
      if (actTimeEl) {
        fillField(actTimeEl, instTime);
        _log('✅ Actual instrument time:', instTime);
      } else {
        _log('❌ farInstrumentActualTime field not found after checkbox click');
      }
    }

    // Landings — always 1
    const landEl = el('numberOfLandings');
    if (landEl) { fillField(landEl, '1'); _log('✅ Landings: 1'); }

    if (typeof window.setTotalTimeDuration === 'function') {
      window.setTotalTimeDuration('departuretime', 'arrivaltime');
      _log('✅ setTotalTimeDuration called');
    }

    // ── PIC — radio button, only click if not already in desired state ──
    const picWanted = State.picEnabled;
    const pilotPIC = document.getElementById('pilotFuncPic');
    if (pilotPIC) {
      if (pilotPIC.checked !== picWanted) {
        pilotPIC.checked = picWanted;
        pilotPIC.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        pilotPIC.dispatchEvent(new Event('change', { bubbles: true }));
      }
      await new Promise(r => setTimeout(r, 300)); // EGCA may react to PIC change
      _log('🧑‍✈️ PIC applied: wanted=' + picWanted + ' actual=' + pilotPIC.checked);
    }
    _log('✅ Flight filled — dur:', dur, 'day/night:', dn);
    _post({ type: 'MANUAL_FILL_SUCCESS', data: flight.flightNumber });
  };

  // ── Select registration ──
  window.__disha_selectReg = async (value) => {
    await setChosen(F.reg, value);
    const sel = el(F.reg);
    const opt = sel ? sel.options[sel.selectedIndex] : null;
    const text = opt ? opt.text.trim() : value;
    _log('✅ Registration:', text);
    _post({ type: 'REG_SELECTED', data: text });
  };

  // ── Toggle PIC ──
  window.__disha_togglePIC = (checked) => {
    State.picEnabled = checked;  // update State FIRST
    const picEl = el(F.func);
    if (picEl) {
      if (picEl.checked !== checked) {
        picEl.checked = checked;
        picEl.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        picEl.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    _log('✅ PIC toggled:', checked, '| State.picEnabled:', State.picEnabled);
  };

  // ── Pilot search — exact logic from extension ──
  window.__disha_searchPilot = (query) => {
    _log('🔍 Searching pilot:', query);

    // Method 1: EGCA's own input with onkeyup containing pilotInCommandIdCurrentEntry
    const egcaInput = document.querySelector('input[onkeyup*="pilotInCommandIdCurrentEntry"]');
    if (egcaInput) {
      egcaInput.value = query;
      egcaInput.dispatchEvent(new Event('input', { bubbles: true }));
      egcaInput.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: query.slice(-1) }));
      _log('✅ Pilot search via onkeyup input:', egcaInput.id || egcaInput.name);
    }

    // Method 2: EGCA's own getPilotList function
    if (typeof window.getPilotList === 'function') {
      _log('🔍 Calling getPilotList()');
      try { window.getPilotList(query, 'pilotInCommandIdCurrentEntry'); } catch(e) {}
    }

    // Method 3: Chosen search input inside the copilot chosen container
    const chosenInput = document.querySelector('#pilotInCommandIdCurrentEntry_chosen .chosen-search-input');
    if (chosenInput) {
      chosenInput.value = query;
      chosenInput.dispatchEvent(new Event('input', { bubbles: true }));
      chosenInput.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: query.slice(-1) }));
      _log('✅ Pilot search via chosen search input');
    }

    if (!egcaInput && !chosenInput) {
      _log('❌ No pilot search input found.');
      // Only log first few inputs for debugging
      const inputs = document.querySelectorAll('input[type="text"]');
      for (let i = 0; i < Math.min(5, inputs.length); i++) {
        const inp = inputs[i];
        _log('  input',i,'id:',inp.id);
      }
    }

    // Watch copilot select for population via MutationObserver
    const picSel = el(F.pic);
    if (picSel) {
      const mo = new MutationObserver(() => {
        const opts = Array.from(picSel.options)
          .filter(o => o.value && o.value !== '-1' && o.value !== '0')
          .map(o => ({ v: o.value, t: o.text.trim() }));
        if (opts.length > 0) {
          mo.disconnect();
          _log('✅ Pilot results:', opts.length);
          _post({ type: 'PILOT_RESULTS', data: opts });
        }
      });
      mo.observe(picSel, { childList: true });
      setTimeout(() => {
        mo.disconnect();
        const opts = Array.from(picSel.options)
          .filter(o => o.value && o.value !== '-1')
          .map(o => ({ v: o.value, t: o.text.trim() }));
        if (opts.length > 0) _post({ type: 'PILOT_RESULTS', data: opts });
        else _log('❌ No pilot results after timeout');
      }, 4000);
    }
  };

  // ── Select pilot ──
  window.__disha_selectPilot = async (value) => {
    const picSel = el(F.pic);
    if (picSel) {
      await setChosen(F.pic, value);
      // Also update chosen search input text
      const chosenInputs = document.querySelectorAll(
        '#pilotInCommandIdCurrentEntry_chosen .chosen-search-input, input[onkeyup*="pilotInCommandIdCurrentEntry"]'
      );
      const opt = picSel.options[picSel.selectedIndex];
      const text = opt ? opt.text.trim() : value;
      chosenInputs.forEach(inp => { inp.value = text; });
      _log('✅ Pilot selected:', text);
      _post({ type: 'PILOT_SELECTED', data: { v: value, text } });
    }
  };

  // ── Set verification — exact logic from extension ──
  window.__disha_setVerification = async () => {
  _log('🔐 Setting verification...');
  
  // Step 1: Set verifier role
  const roleSet = await setChosen(F.verRole, '5006000296');
  if (roleSet) _log('✅ Verifier role set');
  await new Promise(r => setTimeout(r, 300));

  // Step 2: Set verifier name
  const nameEl = el(F.verName);
  if (nameEl) {
    let nameSet = false;
    for (const o of nameEl.options) {
      if (o.value === 'OOPRM20200000030042') {
        nameSet = await setChosen(F.verName, 'OOPRM20200000030042');
        break;
      }
    }
    if (!nameSet) {
      for (const o of nameEl.options) {
        if (o.text.includes('Santhosh') || o.text.includes('Sivan')) {
          nameSet = await setChosen(F.verName, o.value);
          break;
        }
      }
    }
    if (nameSet) _log('✅ Verifier name set');
  }
  await new Promise(r => setTimeout(r, 300));

  // Step 3: Click undertaking checkbox — use MouseEvent click, not just .checked = true
  // EGCA listens for the click event specifically, not the change event
  const cbEl = el(F.verStatus);
  if (cbEl) {
    if (!cbEl.checked) {
      cbEl.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      await new Promise(r => setTimeout(r, 150));
      // If click didn't work (some EGCA versions), force it
      if (!cbEl.checked) {
        cbEl.checked = true;
        cbEl.dispatchEvent(new Event('change', { bubbles: true }));
        cbEl.dispatchEvent(new Event('click', { bubbles: true }));
      }
    }
    _log('✅ Verification checkbox: ' + cbEl.checked);
  } else {
    _log('❌ verificationStatus element not found');
  }
  
  _post({ type: 'VERIFICATION_DONE', data: 'Verification set' });
};

  // ── Broadcast — sends {value, text} pairs for both reg and copilot ──
  window.__disha_broadcast = () => {
    const ftoEl = el(F.fto);
    const regEl = el(F.reg);
    const picEl = el(F.pic);

    const getOpts = (sel) => {
    if (!sel) {
      _log('❌ getOpts: selector is null');
      return [];
    }
    const opts = Array.from(sel.options)
          .filter(o => o.value && o.value !== '-1' && o.value !== '0')
          .map(o => ({ value: o.value, text: o.text.trim() }));
    _log('📋 getOpts found', opts.length, 'options for', sel.id || sel.name || 'unknown');
    return opts;
  };

    const ftoOpt = ftoEl ? ftoEl.options[ftoEl.selectedIndex] : null;
    const regOpt = regEl ? regEl.options[regEl.selectedIndex] : null;
    const picOpt = picEl ? picEl.options[picEl.selectedIndex] : null;

    const regOpts = getOpts(regEl);
    const picOpts = getOpts(picEl);
    
    _log('📡 Broadcasting: FTO=' + (ftoOpt?.text||'none') + ', RegOpts=' + regOpts.length + ', PicOpts=' + picOpts.length);

    _post({
      type: 'DROPDOWN_BROADCAST',
      data: {
        fto:     { text: ftoOpt?.text?.trim() || '' },
        reg:     { text: regOpt?.value || '', selectedText: regOpt?.text?.trim() || '', options: regOpts },
        copilot: { text: picOpt?.text?.trim() || '', options: picOpts }
      }
    });
  };

  // ── Add entry — pre-snapshot before ADD fires (EGCA clears form after ADD) ──
  window.__disha_addEntry = async () => {
    const preSnap = window.__disha_snapshot();
    _log('📸 Pre-ADD snapshot:', preSnap.filter(f=>f.v).length, 'fields');
    const addBtn = el(F.addBtn);
    if (!addBtn) { _post({ type: 'ADD_ERROR', data: 'ADD button not found' }); return; }

    // Try all known EGCA ADD function names, then fall back to direct click
    if (typeof window.fnAddAppTrnElbLndgTkOffDtl === 'function') {
      window.fnAddAppTrnElbLndgTkOffDtl(addBtn);
    } else if (typeof window.fnAddAppTrnElbLndgTakeOffDtl === 'function') {
      window.fnAddAppTrnElbLndgTakeOffDtl(addBtn);
    } else {
      _log('⚠️ No EGCA ADD function found, using direct click');
      addBtn.click();
    }
    _log('✅ ADD button fired');

    await sleep(800);
    await window.__disha_setVerification();
    const postSnap = window.__disha_snapshot();

    // Merge: flight data from pre, verification from post
    const verFields = ['Verifier Role','Verifier Name','Verification'];
    const merged = preSnap.map(f => {
      if (verFields.includes(f.l)) {
        const pf = postSnap.find(p => p.l === f.l);
        return (pf && pf.v) ? pf : f;
      }
      return f;
    });

    _log('✅ ADD complete —', merged.filter(f=>f.v).length, '/', merged.length, 'fields');
    _post({ type: 'ADD_COMPLETE', data: merged });
  };

  // ── Submit ──
  window.__disha_submit = () => {
    const btn = el(F.submitBtn) || el('btnAddSubmit');
    if (!btn) { _post({ type: 'ADD_ERROR', data: 'Submit button not found' }); return; }
    btn.click();
    setTimeout(() => _post({ type: 'SUBMIT_DONE', data: 'Submitted' }), 1200);
  };

  // ── Auto-select FTO ──
  window.__disha_autoFTO = () => {
    const ftoEl = el(F.fto);
    if (!ftoEl) { _log('❌ FTO not found'); return; }
    for (const o of ftoEl.options) {
      if (o.value === '1002' || o.text.includes('Air India Express')) {
        ftoEl.value = '1002';
        ftoEl.dispatchEvent(new Event('change', { bubbles: true }));
        const opt = ftoEl.options[ftoEl.selectedIndex];
        _log('✅ FTO:', opt?.text);
        _post({ type: 'FTO_AUTO_SELECTED', data: opt?.text || 'Air India Express' });
        setTimeout(() => window.__disha_broadcast(), 500);
        return;
      }
    }
    _log('❌ Air India Express not found in FTO dropdown');
  };

  // ── Batch ──
  window.__disha_startBatch = async (flights) => {
    _log('🚀 Batch start:', flights.length, 'flights');
    for (let i = 0; i < flights.length; i++) {
      _post({ type: 'BATCH_PROGRESS', data: { index: i, total: flights.length } });
      await window.__disha_fillFlight(flights[i]);
      await sleep(500);
      await window.__disha_addEntry();
      await sleep(3000);
    }
    _post({ type: 'BATCH_COMPLETE', data: { total: flights.length } });
  };

  // ── Periodic broadcaster (catches dropdown changes) ──
  let _prevReg = 0, _prevPilot = 0;
  setInterval(() => {
    const r = el(F.reg), p = el(F.pic);
    const rc = r ? r.options.length : 0, pc = p ? p.options.length : 0;
    if (rc !== _prevReg || pc !== _prevPilot) {
      _prevReg = rc; _prevPilot = pc;
      window.__disha_broadcast();
    }
  }, 3000);

  // ── Watch copilot select for MutationObserver ──
  const copilotSel = el(F.pic);
  if (copilotSel) {
    const mo = new MutationObserver(() => setTimeout(window.__disha_broadcast, 100));
    mo.observe(copilotSel, { childList: true });
  }

  // ── Watch for EGCA form errors ──
  setInterval(() => {
    const err = document.querySelector('.alert-danger, .error-message, #errorDiv, .fieldError');
    if (err && err.innerText?.trim()) {
      window.ReactNativeWebView?.postMessage(JSON.stringify({
        type: 'AUTOMATION_ERROR',
        data: 'EGCA: ' + err.innerText.trim().substring(0, 100)
      }));
    }
  }, 3000);

  // ── Auto-init ──
  setTimeout(() => window.__disha_autoFTO(), 1500);
  setTimeout(() => window.__disha_broadcast(), 2500);
  setTimeout(() => window.__disha_autoFTO(), 3000);
  setTimeout(() => window.__disha_broadcast(), 4000);
  setTimeout(() => window.__disha_broadcast(), 6000);

  _log('✅ AUTOMATION_JS ready');
  _post({ type: 'LOGBOOK_AUTOMATION_READY', data: 'Full automation loaded' });
})();
`;

// ─────────────────────────────────────────────
// APP
// ─────────────────────────────────────────────
export default function App() {
  const webViewRef = useRef(null);
  const script     = useRef(getInjectedJS()).current; // synchronous — compute once
  
  // ── URL & Navigation monitoring
  const [currentUrl, setCurrentUrl] = useState('');
  
  // Log version once on mount
  useEffect(() => {
    console.log('🎯 [APP] ARCHITECTURE FIXED VERSION 2.0 - HUD/WebView Layout Loaded');
  }, []);
  
  // ── Credentials
  const [egcaId,       setEgcaId]       = useState('');
  const [password,     setPassword]     = useState('');
  const [captchaImg,   setCaptchaImg]   = useState('');   // base64 uri
  const [captchaInput, setCaptchaInput] = useState('');

  // ── OTP
  const [otpValue, setOtpValue] = useState('');

  // ── UI phase: 'login' | 'otp' | 'dashboard' | 'selection' | 'logbook'
  const [phase, setPhase] = useState('login');

  // ── Selection deck state
  const [fillElogbookSelected, setFillElogbookSelected] = useState(false);
  const [missionSelected,  setMissionSelected]  = useState(false);
  const [protocolSelected, setProtocolSelected] = useState(false);

  // ── Refs to prevent stale closures in onMessage
  const phaseRef = useRef('login');
  const fillElogbookSelectedRef = useRef(false);
  const missionSelectedRef = useRef(false);
  const protocolSelectedRef = useRef(false);
  const copilotSearchTimer = useRef(null);

  // ── Logbook automation state - MASTER ELITE LEVEL
  const [flightQueue, setFlightQueue] = useState([]);
  const [currentFlight, setCurrentFlight] = useState(null);
  const [selectedFlightIndex, setSelectedFlightIndex] = useState(-1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [reviewPanelOpen, setReviewPanelOpen] = useState(false);
  const [extractedFormData, setExtractedFormData] = useState({});
  const [snapshotFields, setSnapshotFields] = useState([]);
  
  // Step-wise selection state
  const [registrationStep, setRegistrationStep] = useState({
    selected: false,
    value: '',
    options: []
  });
  const [picStep, setPicStep] = useState({
    selected: false,
    checked: false
  });
  const [copilotStep, setCopilotStep] = useState({
    selected: false,
    value: '',
    options: [],
    searchQuery: ''
  });
  
  const [logbookStatus, setLogbookStatus] = useState({
    fto: 'Auto-selecting…',
    registration: '—',
    copilot: '—',
    status: 'CONNECTED',
    flight: 'READY'
  });

  // ── Modals
  const [credModalVisible, setCredModalVisible] = useState(false);
  const [hudExpanded, setHudExpanded] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [lastUsedReg, setLastUsedReg] = useState('');
  const [lastUsedCopilot, setLastUsedCopilot] = useState('');
  const [batchProgress, setBatchProgress] = useState(0);
  const [rosterFileName, setRosterFileName] = useState('');

  // ─────────────────────────────────────────────
  // LOAD SAVED CREDENTIALS
  // ─────────────────────────────────────────────
  useEffect(() => {
  (async () => {
    try {
      const id = await SecureStore.getItemAsync('egca_id');
      const pw = await SecureStore.getItemAsync('egca_password');
      if (id) { 
        setEgcaId(id); 
        console.log('✅ [APP] Loaded saved ID:', id); 
      }
      if (pw) { 
        setPassword(pw); 
        console.log('✅ [APP] Loaded saved password'); 
      }
    } catch (e) {
      console.log('❌ [APP] Failed to load credentials:', e.message);
    }
  })();
}, []);

  // ─────────────────────────────────────────────
  // KEEP REFS IN SYNC WITH STATE
  // ─────────────────────────────────────────────
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { fillElogbookSelectedRef.current = fillElogbookSelected; }, [fillElogbookSelected]);
  useEffect(() => { missionSelectedRef.current = missionSelected; }, [missionSelected]);
  useEffect(() => { protocolSelectedRef.current = protocolSelected; }, [protocolSelected]);

  // ─────────────────────────────────────────────
  // INJECT HELPER
  // ─────────────────────────────────────────────
  const inject = useCallback((code) => {
    webViewRef.current?.injectJavaScript(`(function(){${code}})();`);
  }, []);

  const forceOtpPage = useCallback(() => {
    console.log('🔐 [APP] Forcing OTP page');
    setPhase('otp');
    setOtpValue('');
    inject(`
      window.location.href = 'https://www.dgca.gov.in/digigov-portal/jsp/dgca/otppage.jsp';
    `);
  }, []);

  const resetToLogin = useCallback(() => {
    console.log('🔄 [APP] Resetting to login phase');
    setPhase('login');
    setCaptchaImg('');
    setCaptchaInput('');
    setLoginError('');
    setOtpValue('');
    setFlightQueue([]);
    setCurrentFlight(null);
    setSelectedFlightIndex(-1);
    setIsProcessing(false);
    setReviewPanelOpen(false);
    setSnapshotFields([]);
    setLogbookStatus({
      fto: 'Auto-selecting…',
      registration: 'Select aircraft',
      copilot: 'Select co-pilot',
      status: 'Ready',
      flight: '0 flights'
    });
    setRegistrationStep({
      selected: false,
      value: '',
      options: []
    });
    setPicStep({
      selected: false,
      checked: false
    });
    setCopilotStep({
      selected: false,
      value: '',
      options: [],
      searchQuery: ''
    });
    setFillElogbookSelected(false);
    setMissionSelected(false);
    setProtocolSelected(false);
  }, []);

  const onNavChange = useCallback((navState) => {
    const raw = navState.url;
    const url = raw.toLowerCase();

    if (url.includes('login.jsp') || url.includes('common/login')) { resetToLogin(); return; }
    if (url.includes('sessionexpire') || url.includes('session_expire')) {
      webViewRef.current?.injectJavaScript(`window.location.href = '${EGCA_LOGIN_URL}';`); return;
    }
    if (url.includes('index.jsp')) {
      setTimeout(() => webViewRef.current?.injectJavaScript(`window.location.href = '${EGCA_LOGIN_URL}';`), 800); return;
    }
    if (/twofactor|otppage|otptwofa|two_factor|otp|twofa|2fa|verification|authenticate/.test(url)) {
      setPhase('otp'); setOtpValue(''); return;
    }
    if (url.includes('checklogin')) {
      setPhase('dashboard');
      inject('if(window.__disha_reset) window.__disha_reset();');
      
      // Auto-save credentials after successful login
      if (egcaId && password) {
        SecureStore.setItemAsync('egca_id', egcaId).catch(() => {});
        SecureStore.setItemAsync('egca_password', password).catch(() => {});
      }
      return;
    }
    if (raw.endsWith('web?')) return;
    setTimeout(() => inject('if(window.__disha_analyzePage) window.__disha_analyzePage();'), 1500);
  }, [inject, resetToLogin]);

  const renderHUD = () => {
    switch(phase) {
      case 'login':     
        return (
          <>
            <TouchableOpacity onLongPress={() => setCredModalVisible(true)} delayLongPress={600}>
              <View style={styles.header}>
                <Text style={styles.title}>DISHA<Text style={styles.accent}>AI</Text></Text>
                <View style={styles.statusRow}>
                  <View style={styles.statusDot} />
                  <Text style={styles.statusText}>EGCA UPLINK READY</Text>
                </View>
              </View>
            </TouchableOpacity>

            <View style={styles.fieldLabelRow}>
              <Text style={styles.fieldLabel}>🔑 PILOT IDENTIFICATION</Text>
              <Text style={[styles.fieldStatus, egcaId && styles.fieldStatusValid]}>
                {egcaId ? '✓ VALID' : 'REQUIRED'}
              </Text>
            </View>

            <TextInput
              style={[styles.input, egcaId && styles.inputValid]}
              placeholder="Pilot ID (EGCA ID)"
              placeholderTextColor="#666"
              value={egcaId}
              onChangeText={setEgcaId}
              autoCapitalize="characters"
            />

            <View style={styles.fieldLabelRow}>
              <Text style={styles.fieldLabel}>🛡️ SECURITY PROTOCOL</Text>
              <Text style={[styles.fieldStatus, password && styles.fieldStatusValid]}>
                {password ? '✓ SECURED' : 'REQUIRED'}
              </Text>
            </View>

            <TextInput
              style={[styles.input, password && styles.inputValid]}
              placeholder="Password"
              placeholderTextColor="#666"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <View style={styles.fieldLabelRow}>
              <Text style={styles.fieldLabel}>🎯 VISUAL AUTH</Text>
              <Text style={[styles.fieldStatus, captchaImg && styles.fieldStatusValid]}>
                {captchaImg ? '✓ SYNCED' : 'SYNCING...'}
              </Text>
            </View>

            <View style={styles.captchaContainer}>
              <View style={styles.captchaRow}>
                <View style={styles.captchaBox}>
                  {captchaImg && (
                    <Image source={{ uri: captchaImg }} style={styles.captchaImage} resizeMode="contain" />
                  )}
                </View>
                <TouchableOpacity onPress={handleRefreshCaptcha} style={styles.refreshBtn}>
                  <Text style={styles.refreshBtnText}>🔄</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TextInput
              style={[styles.input, captchaInput && styles.inputValid]}
              placeholder="ENTER AUTH CODE"
              placeholderTextColor="#666"
              value={captchaInput}
              onChangeText={setCaptchaInput}
              autoCapitalize="characters"
            />

            <TouchableOpacity style={styles.loginButton} onPress={handleSync}>
              <Text style={styles.loginButtonTextTop}>🚀 INITIATE AUTHORIZATION</Text>
              <Text style={styles.loginButtonTextBottom}>SECURE UPLINK TO DGCA</Text>
            </TouchableOpacity>

            {/* Visible save credentials button */}
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, marginTop: 4, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(56,189,248,0.2)', backgroundColor: 'rgba(56,189,248,0.05)' }}
              onPress={() => setCredModalVisible(true)}
            >
              <Text style={{ color: '#38bdf8', fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>💾 SAVE CREDENTIALS</Text>
            </TouchableOpacity>

            {loginError ? (
              <View style={{ backgroundColor: 'rgba(153,27,27,0.35)', borderWidth: 1, borderColor: 'rgba(248,113,113,0.3)', borderRadius: 12, padding: 14, marginBottom: 12 }}>
                <Text style={{ color: '#fca5a5', fontSize: 11, fontWeight: '700', textAlign: 'center' }}>⚠️ {loginError}</Text>
              </View>
            ) : null}

            <TouchableOpacity style={styles.debugButton} onPress={forceOtpPage}>
              <Text style={styles.debugButtonText}>debug: force otp</Text>
            </TouchableOpacity>

            {/* Credentials Modal */}
            <Modal
              visible={credModalVisible}
              transparent
              animationType="slide"
              onRequestClose={() => setCredModalVisible(false)}
            >
              <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                  <Text style={styles.modalTitle}>Save Credentials</Text>
                  <Text style={styles.modalMessage}>Store your EGCA credentials securely on this device for quick access.</Text>
                  
                  <View style={styles.modalButtonRow}>
                    <TouchableOpacity style={styles.modalButton} onPress={saveCredentials}>
                      <Text style={styles.modalButtonText}>Save</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.modalButton, styles.modalButtonCancel]} onPress={() => setCredModalVisible(false)}>
                      <Text style={styles.modalButtonText}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </Modal>
          </>
        );
      case 'otp':       
        return (
          <>
            <View style={styles.header}>
              <Text style={styles.title}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, { backgroundColor: '#f59e0b' }]} />
                <Text style={styles.statusText}>TWO-FACTOR AUTH</Text>
              </View>
            </View>

            <View style={styles.otpContainer}>
              <Text style={styles.otpLabel}>ENTER VERIFICATION CODE</Text>
              <TextInput
                style={styles.otpInput}
                placeholder="000000"
                placeholderTextColor="#666"
                value={otpValue}
                onChangeText={(text) => {
                  const digits = text.replace(/[^0-9]/g, '').slice(0, 6);
                  setOtpValue(digits);
                  if (digits.length === 6) {
                    // Auto-submit when 6 digits entered
                    setTimeout(() => {
                      inject(`if(window.__disha_submitOtp) window.__disha_submitOtp(${JSON.stringify(digits)});`);
                    }, 300);
                  }
                }}
                keyboardType="numeric"
                maxLength={6}
                autoFocus
              />
              <Text style={{ color: otpValue.length === 6 ? '#10b981' : '#64748b', fontSize: 10, textAlign: 'center', marginTop: 8, letterSpacing: 1, fontWeight: '700' }}>
                {otpValue.length === 6 ? '✓ AUTO-SUBMITTING...' : `${otpValue.length}/6 DIGITS`}
              </Text>
              <TouchableOpacity style={styles.otpButton} onPress={handleOtpSubmit}>
                <Text style={styles.otpButtonText}>VERIFY & CONTINUE</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.debugButton} onPress={() => setPhase('login')}>
              <Text style={styles.debugButtonText}>← back to login</Text>
            </TouchableOpacity>
          </>
        );
      case 'dashboard': 
        return (
          <>
            <View style={styles.brandRow}>
              <Text style={styles.brand}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={[styles.pill, { borderColor: 'rgba(56,189,248,0.3)' }]}>
                <View style={[styles.dot, { backgroundColor: '#38bdf8' }]} />
                <Text style={[styles.pillText, { color: '#38bdf8' }]}>NAVIGATING</Text>
              </View>
            </View>
            <Text style={styles.telemetry}>PILOT: <Text style={styles.accent}>{egcaId || 'AIX_PILOT'}</Text></Text>
            <Text style={styles.navStatus}>⏳ Auto-navigating to E-Log Book...</Text>
          </>
        );
      case 'selection':
  return (
    <>
      <TouchableOpacity onLongPress={() => setCredModalVisible(true)} delayLongPress={600}>
        <View style={styles.brandRow}>
          <Text style={styles.brand}>DISHA<Text style={styles.accent}>AI</Text></Text>
          <View style={styles.pill}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={styles.pillText}>SELECTION_READY</Text>
          </View>
        </View>
      </TouchableOpacity>

      <Text style={{ color: '#8899aa', fontSize: 11, marginBottom: 20, letterSpacing: 1 }}>
        EGCA SELECTION PAGE LOADED — AUTHORIZE TO PROCEED
      </Text>

      {/* Single direct authorize button */}
      <TouchableOpacity
        style={styles.authorizeBtn}
        onPress={() => {
          setPhase('logbook');
          inject(`
            if(window.__disha_authorizeJump) {
              window.__disha_authorizeJump();
            } else {
              // Fallback: click radios and Next directly
              const s = document.getElementById('elbScheduledNonScheduled');
              const c = document.getElementById('elbCurrentEntry');
              const n = document.getElementById('btnElbNext');
              if (s) s.click();
              setTimeout(() => {
                if (c) c.click();
                setTimeout(() => { if (n && !n.disabled) n.click(); }, 500);
              }, 500);
            }
          `);
          setTimeout(() => initializeLogbookAutomation(), 3000);
        }}
      >
        <Text style={styles.authorizeBtnText}>⚡ FILL E-LOG BOOK</Text>
        <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 9, letterSpacing: 1, marginTop: 4 }}>
          SCHEDULED · CURRENT ENTRY · AUTO-SELECT
        </Text>
      </TouchableOpacity>

      {/* What EGCA is selecting — for transparency */}
      <View style={{ backgroundColor: 'rgba(56,189,248,0.05)', borderRadius: 8, padding: 12, marginTop: 8, borderWidth: 1, borderColor: 'rgba(56,189,248,0.15)' }}>
        <Text style={{ color: '#38bdf8', fontSize: 10, fontWeight: '700', marginBottom: 8, letterSpacing: 1 }}>AUTO-SELECTING ON EGCA:</Text>
        <Text style={{ color: '#10b981', fontSize: 11, marginBottom: 4 }}>✓ Scheduled / Non-Scheduled</Text>
        <Text style={{ color: '#10b981', fontSize: 11, marginBottom: 4 }}>✓ Current Entry</Text>
        <Text style={{ color: '#10b981', fontSize: 11 }}>✓ Next → Logbook Form</Text>
      </View>

      {/* Debug force logbook */}
      <TouchableOpacity
        style={[styles.debugBtn, { marginTop: 16, alignSelf: 'center' }]}
        onPress={() => {
          setPhase('logbook');
          setTimeout(() => initializeLogbookAutomation(), 3000);
        }}
      >
        <Text style={styles.debugBtnText}>⚙ FORCE SKIP TO LOGBOOK</Text>
      </TouchableOpacity>
    </>
  );
      case 'logbook':   
        return (
          <>
            {/* 1. Logbook Header */}
            <View style={styles.logbookHeader}>
              <View style={styles.brandSection}>
                <Text style={styles.brandText}>DISHA<Text style={styles.brandAccent}>AI</Text></Text>
                <View style={styles.statusPills}>
                  <View style={[styles.statusPill, styles.logbookPill]}>
                    <Text style={styles.pillText}>LOGBOOK</Text>
                  </View>
                  <View style={[styles.statusPill, styles.elitePill]}>
                    <Text style={styles.pillText}>ELITE</Text>
                  </View>
                </View>
                {/* HUD Toggle Button */}
                <TouchableOpacity 
                  style={styles.hudToggleBtn} 
                  onPress={() => setHudExpanded(!hudExpanded)}
                >
                  <Text style={styles.hudToggleBtnText}>{hudExpanded ? '▼' : '▲'}</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.systemStatus}>
                <Text style={styles.systemStatusText}>UPLINK│HUD│SYSTEM</Text>
                {rosterFileName ? (
                  <View style={{ position: 'absolute', top: 0, right: 0 }}>
                    <Text style={{ color: '#64748b', fontSize: 8, letterSpacing: 1 }}>
                      📄 {rosterFileName.replace('.pdf','').substring(0, 15)}
                    </Text>
                    <Text style={{ color: '#38bdf8', fontSize: 9, fontWeight: '800', textAlign: 'right' }}>
                      {flightQueue.length} FLIGHTS
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            {/* Batch Progress Bar */}
            {flightQueue.length > 0 && (
              <View style={{ paddingHorizontal: 20, marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text style={{ color: '#64748b', fontSize: 9, letterSpacing: 1 }}>BATCH PROGRESS</Text>
                  <Text style={{ color: batchProgress === 100 ? '#10b981' : '#38bdf8', fontSize: 9, fontWeight: '800' }}>
                    {selectedFlightIndex >= 0 ? selectedFlightIndex + 1 : 0}/{flightQueue.length} · {batchProgress}%
                  </Text>
                </View>
                <View style={{ height: 3, backgroundColor: 'rgba(56,189,248,0.1)', borderRadius: 2, overflow: 'hidden' }}>
                  <View style={{ width: `${batchProgress}%`, height: '100%', backgroundColor: batchProgress === 100 ? '#10b981' : '#38bdf8', borderRadius: 2 }} />
                </View>
              </View>
            )}

            {/* 2. Flight Queue Section */}
            <View style={styles.flightQueueSection}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text style={styles.sectionTitle}>FLIGHT QUEUE</Text>
                <Text style={{ color: '#64748b', fontSize: 11, fontWeight: '600' }}>
                  {flightQueue.length} FLIGHTS {flightQueue.length > 5 && '(SCROLLABLE ▼)'}
                </Text>
              </View>
              <ScrollView style={styles.flightQueueScroll} nestedScrollEnabled={true}>
                {flightQueue.length === 0 ? (
                  <View style={styles.emptyFlightList}>
                    <Text style={styles.emptyText}>No flights loaded</Text>
                    <Text style={styles.emptySubtext}>Upload roster PDF to populate queue</Text>
                  </View>
                ) : (
                  flightQueue.map((flight, index) => (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.flightCard,
                        selectedFlightIndex === index && styles.flightCardSelected,
                        index < selectedFlightIndex && { opacity: 0.5, borderColor: '#10b981', borderWidth: 1 }
                      ]}
                      onPress={() => handleFlightSelect(index)}
                    >
                      <View style={styles.flightCardHeader}>
                        <Text style={[styles.flightCardNumber, index < selectedFlightIndex && { color: '#10b981' }]}>
                          {index < selectedFlightIndex ? '✓ ' : ''}{flight.flightNumber}
                        </Text>
                        {index === selectedFlightIndex ? (
                          <View style={{ backgroundColor: '#10b981', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}>
                            <Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>▶ IN PROGRESS</Text>
                          </View>
                        ) : index < selectedFlightIndex ? (
                          <View style={{ backgroundColor: 'rgba(16,185,129,0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}>
                            <Text style={{ color: '#10b981', fontSize: 9, fontWeight: '800' }}>✓ DONE</Text>
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={styles.injectButton}
                            onPress={() => { handleFlightSelect(index); setTimeout(() => inject(`if(window.__disha_fillFlight) window.__disha_fillFlight(${JSON.stringify(flight)});`), 500); }}
                          >
                            <Text style={styles.injectButtonText}>INJECT</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                      <Text style={styles.flightCardRoute}>{flight.departure} → {flight.arrival}</Text>
                      <Text style={styles.flightCardTime}>{flight.depTime} - {flight.arrTime}{flight.date ? '  · ' + flight.date : ''}</Text>
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            </View>

            {/* 3. Flight Strip */}
            {currentFlight && (
              <View style={styles.flightStrip}>
                <View style={styles.stripCell}>
                  <Text style={styles.stripLabel}>FLIGHT</Text>
                  <Text style={styles.stripValue}>{currentFlight.flightNumber}</Text>
                </View>
                <View style={styles.stripCell}>
                  <Text style={styles.stripLabel}>ROUTE</Text>
                  <Text style={styles.stripValue}>{currentFlight ? `${currentFlight.departure}→${currentFlight.arrival}` : '—'}</Text>
                </View>
                <View style={styles.stripCell}>
                  <Text style={styles.stripLabel}>TIMES</Text>
                  <Text style={styles.stripValue}>{currentFlight ? `${currentFlight.depTime}-${currentFlight.arrTime}` : '—'}</Text>
                </View>
                <View style={styles.stripCell}>
                  <Text style={styles.stripLabel}>DUR</Text>
                  <Text style={styles.stripValue}>{currentFlight ? calcDur(currentFlight.depTime, currentFlight.arrTime) : '—'}</Text>
                </View>
              </View>
            )}

            {/* 4. Live Status Bar */}
            <View style={styles.compactStatusBar}>
              <View style={styles.csbPill}>
                <Text style={styles.csbLabel}>FTO</Text>
                <Text style={[styles.csbValue, { color: logbookStatus.fto.includes('Express') ? '#10b981' : '#f59e0b' }]} numberOfLines={1}>{logbookStatus.fto}</Text>
              </View>
              <View style={styles.csbPill}>
                <Text style={styles.csbLabel}>REGISTRATION</Text>
                <Text style={[styles.csbValue, { color: logbookStatus.registration !== '—' ? '#10b981' : '#f59e0b' }]} numberOfLines={1}>{logbookStatus.registration !== '—' ? logbookStatus.registration : 'Not selected'}</Text>
              </View>
              <View style={styles.csbPill}>
                <Text style={styles.csbLabel}>CO-PILOT</Text>
                <Text style={[styles.csbValue, { color: logbookStatus.copilot !== '—' ? '#10b981' : '#f59e0b' }]} numberOfLines={1}>{logbookStatus.copilot !== '—' ? logbookStatus.copilot : 'Not selected'}</Text>
              </View>
              <TouchableOpacity
                onPress={() => { inject('if(window.__disha_broadcast) window.__disha_broadcast();'); inject('if(window.__disha_autoFTO) window.__disha_autoFTO();'); }}
                style={{ backgroundColor: 'rgba(56,189,248,0.1)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: 'rgba(56,189,248,0.2)' }}
              >
                <Text style={{ color: '#38bdf8', fontSize: 9, fontWeight: '800' }}>↺ SYNC</Text>
              </TouchableOpacity>
            </View>

            {/* 5. HUD Dropdowns Section */}
            {currentFlight && (
              <View style={styles.hudDropdownsSection}>
                <Text style={styles.sectionTitle}>QUICK SELECT</Text>
                
                {/* Step 1: Registration */}
                <View style={styles.stepSection}>
                  <Text style={styles.stepTitle}>🛩️ STEP 1 — AIRCRAFT REGISTRATION</Text>
                  {registrationStep.options.length > 0 ? (
                    <ScrollView style={styles.regDropdown} nestedScrollEnabled>
                      {registrationStep.options.map((opt, i) => (
                        <TouchableOpacity
                          key={i}
                          style={[styles.regOption, registrationStep.value === (opt.value || opt) && styles.regOptionSelected]}
                          onPress={() => handleRegistrationSelect(opt.value || opt)}
                        >
                          <Text style={styles.regOptionText}>{opt.text || opt}</Text>
                          {registrationStep.value === (opt.value || opt) && <Text style={{ color: '#10b981', fontSize: 12 }}>✓</Text>}
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  ) : (
                    <View style={styles.regDropdown}>
                      <Text style={{ color: '#64748b', fontSize: 11, fontStyle: 'italic', textAlign: 'center', padding: 12 }}>
                        ⏳ Waiting for EGCA to load registration options...
                      </Text>
                    </View>
                  )}
                  {registrationStep.value ? (
                    <Text style={{ color: '#10b981', fontSize: 10, marginTop: 4, fontWeight: '700' }}>✓ SELECTED: {registrationStep.value}</Text>
                  ) : null}
                </View>

                {/* Step 2: PIC Toggle */}
                <View style={styles.stepSection}>
                  <Text style={styles.stepTitle}>PILOT IN COMMAND</Text>
                  <TouchableOpacity
                    style={[styles.picToggle, picStep.checked && styles.picToggleSelected]}
                    onPress={handlePicToggle}
                  >
                    <Text style={styles.picToggleText}>
                      PIC: {picStep.checked ? '✅ YES' : '❌ NO'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Step 3: Co-pilot Search */}
                <View style={styles.stepSection}>
                  <Text style={styles.stepTitle}>👨‍✈️ STEP 3 — STUDENT / CO-PILOT</Text>
                  <View style={{ position: 'relative', marginBottom: 6 }}>
                    <TextInput
                      style={styles.copilotInput}
                      placeholder="🔍 Type pilot name (2+ chars)…"
                      placeholderTextColor="#64748b"
                      value={copilotStep.searchQuery}
                      onChangeText={(query) => {
                      if (copilotStep.selected && query === copilotStep.searchQuery) return; // skip if just display update
                      handleCopilotSearch(query);
                    }}
                    />
                  </View>
                  {copilotStep.options.length > 0 ? (
                    <ScrollView style={styles.copilotOptions} nestedScrollEnabled>
                      {copilotStep.options.map((opt, i) => (
                        <TouchableOpacity
                          key={i}
                          style={[styles.copilotOption, copilotStep.value === (opt.v || opt) && { backgroundColor: 'rgba(16,185,129,0.15)' }]}
                          onPress={() => handleCopilotSelect(opt.v || opt, opt.t || opt)}
                        >
                          <Text style={styles.copilotOptionText}>{opt.t || opt}</Text>
                          {copilotStep.value === (opt.v || opt) && <Text style={{ color: '#10b981', fontSize: 12 }}>✓</Text>}
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  ) : (
                    <View style={{ padding: 8, backgroundColor: '#0f172a', borderRadius: 8, borderWidth: 1, borderColor: 'rgba(56,189,248,0.1)' }}>
                      <Text style={{ color: '#64748b', fontSize: 10, fontStyle: 'italic', textAlign: 'center' }}>
                        {copilotStep.searchQuery.length >= 2 ? '⏳ Searching EGCA...' : '💡 Type 2+ characters to search'}
                      </Text>
                    </View>
                  )}
                  {copilotStep.value ? (
                    <Text style={{ color: '#10b981', fontSize: 10, marginTop: 4, fontWeight: '700' }}>✓ SELECTED: {copilotStep.value}</Text>
                  ) : null}
                </View>
              </View>
            )}

            {/* 7. Action Buttons */}
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#7c3aed', borderColor: '#6d28d9', flex: 1.2 }]}
                onPress={() => {
                  if (isProcessing) return;
                  if (!currentFlight) { Alert.alert('No flight', 'Select a flight first'); return; }
                  setIsProcessing(true);
                  inject(`
                    (async () => {
                      if(window.__disha_fillFlight) await window.__disha_fillFlight(${JSON.stringify(currentFlight)});
                      await new Promise(r => setTimeout(r, 800));
                      if(window.__disha_addEntry) await window.__disha_addEntry();
                    })();
                  `);
                }}
              >
                <Text style={[styles.actionButtonText, { fontSize: 10 }]}>⚡ FILL</Text>
                <Text style={[styles.actionButtonText, { fontSize: 10 }]}>& ADD</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton} onPress={() => inject(`if(window.__disha_startBatch) window.__disha_startBatch(${JSON.stringify(flightQueue)});`)}>
                <Text style={styles.actionButtonText}>START BATCH</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton} onPress={handleUploadRoster}>
                <Text style={styles.actionButtonText}>UPLOAD ROSTER PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton} onPress={handleAddEntry}>
                <Text style={styles.actionButtonText}>ADD ENTRY TO EGCA PORTAL</Text>
              </TouchableOpacity>
            </View>

            {/* 8. Review Panel */}
            {reviewPanelOpen && snapshotFields.length > 0 && (
              <>
                {/* Minimal logbook strip — matches physical logbook format */}
                <View style={{ backgroundColor: 'rgba(16,185,129,0.08)', borderRadius: 10, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(16,185,129,0.25)' }}>
                  <Text style={{ color: '#10b981', fontSize: 9, fontWeight: '800', letterSpacing: 2, marginBottom: 10 }}>✅ ENTRY READY FOR SUBMISSION</Text>
                  
                  {/* Registration + Flight No row */}
                  <View style={{ flexDirection: 'row', marginBottom: 8 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#475569', fontSize: 8, fontWeight: '700', letterSpacing: 1, marginBottom: 3 }}>REG</Text>
                      <Text style={{ color: '#f1f5f9', fontSize: 14, fontWeight: '800', fontFamily: 'monospace' }}>
                        {snapshotFields.find(f => f.l === 'Registration')?.v || '—'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#475569', fontSize: 8, fontWeight: '700', letterSpacing: 1, marginBottom: 3 }}>FLT NO</Text>
                      <Text style={{ color: '#38bdf8', fontSize: 14, fontWeight: '800', fontFamily: 'monospace' }}>
                        {currentFlight?.flightNumber || '—'}
                      </Text>
                    </View>
                  </View>

                  {/* Route row */}
                  <View style={{ flexDirection: 'row', marginBottom: 8 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#475569', fontSize: 8, fontWeight: '700', letterSpacing: 1, marginBottom: 3 }}>FROM</Text>
                      <Text style={{ color: '#f1f5f9', fontSize: 18, fontWeight: '900', fontFamily: 'monospace' }}>
                        {currentFlight?.departure || '—'}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}>
                      <Text style={{ color: '#334155', fontSize: 16 }}>→</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#475569', fontSize: 8, fontWeight: '700', letterSpacing: 1, marginBottom: 3 }}>TO</Text>
                      <Text style={{ color: '#f1f5f9', fontSize: 18, fontWeight: '900', fontFamily: 'monospace' }}>
                        {currentFlight?.arrival || '—'}
                      </Text>
                    </View>
                  </View>

                  {/* Times row */}
                  <View style={{ flexDirection: 'row', marginBottom: 8 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#475569', fontSize: 8, fontWeight: '700', letterSpacing: 1, marginBottom: 3 }}>CHECK OFF (UTC)</Text>
                      <Text style={{ color: '#f1f5f9', fontSize: 16, fontWeight: '800', fontFamily: 'monospace' }}>
                        {snapshotFields.find(f => f.l === 'Departure Time')?.v || currentFlight?.depTime || '—'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#475569', fontSize: 8, fontWeight: '700', letterSpacing: 1, marginBottom: 3 }}>CHECK ON (UTC)</Text>
                      <Text style={{ color: '#f1f5f9', fontSize: 16, fontWeight: '800', fontFamily: 'monospace' }}>
                        {snapshotFields.find(f => f.l === 'Arrival Time')?.v || currentFlight?.arrTime || '—'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#475569', fontSize: 8, fontWeight: '700', letterSpacing: 1, marginBottom: 3 }}>TOTAL TIME</Text>
                      <Text style={{ color: '#10b981', fontSize: 16, fontWeight: '800', fontFamily: 'monospace' }}>
                        {calcDur(currentFlight?.depTime, currentFlight?.arrTime)}
                      </Text>
                    </View>
                  </View>

                  {/* Verification strip */}
                  <View style={{ borderTopWidth: 1, borderTopColor: 'rgba(56,189,248,0.1)', paddingTop: 8, marginTop: 4 }}>
                    <Text style={{ color: '#475569', fontSize: 9, letterSpacing: 1 }}>
                      🔐 VERIFIER: Santhosh Sivan  ·  UNDERTAKEN: ✓
                    </Text>
                  </View>
                </View>

                <View style={styles.reviewPanelActions}>
                  <TouchableOpacity style={styles.reviewPanelButton} onPress={handleSubmitToEGCA}>
                    <Text style={styles.reviewPanelButtonText}>SUBMIT</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.reviewPanelButton, styles.reviewPanelButtonCancel]} onPress={() => setReviewPanelOpen(false)}>
                    <Text style={styles.reviewPanelButtonText}>CANCEL</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* 9. Instruction Box */}
            {!reviewPanelOpen && (
              <View style={styles.instructionBox}>
                <Text style={styles.instructionText}>Ready for next flight processing</Text>
              </View>
            )}

            {/* 10. Debug Buttons */}
            <View style={styles.debugButtons}>
              <TouchableOpacity style={styles.debugButton} onPress={() => inject('if(window.__disha_autoFTO) window.__disha_autoFTO();')}>
                <Text style={styles.debugButtonText}>AUTO-SELECT FTO</Text>
              </TouchableOpacity>
            </View>
          </>
        );
      default:          
        return null;
    }
  };

  // ─────────────────────────────────────────────
  // SAVE CREDENTIALS
  // ─────────────────────────────────────────────
  const saveCredentials = async () => {
  if (!egcaId || !password) {
    Alert.alert('Missing', 'Enter Pilot ID and password before saving.');
    return;
  }
  try {
    await SecureStore.setItemAsync('egca_id', egcaId);
    await SecureStore.setItemAsync('egca_password', password);
    Alert.alert('✅ Saved', `Credentials saved for ${egcaId}. They will auto-fill next time.`);
    setCredModalVisible(false);
    console.log('✅ [APP] Credentials saved');
  } catch (e) {
    console.error('❌ [APP] Failed to save credentials:', e);
    Alert.alert('Error', 'Failed to save: ' + e.message);
  }
};

  // ─────────────────────────────────────────────
  // HANDLE SYNC (login form submit)
  // ─────────────────────────────────────────────
  const handleSync = () => {
    if (!egcaId || !password) {
      Alert.alert('Missing', 'Enter Pilot ID and password first.');
      return;
    }
    if (!captchaInput) {
      Alert.alert('Missing', 'Enter the captcha code.');
      return;
    }

    inject(`
      (function(){
        const id  = document.getElementById('username');
        const pw  = document.getElementById('password');
        const cap = document.getElementById('txt_Captcha');

        const fill = (el, val) => {
          if (!el) return;
          const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set;
          if (s) s.call(el, val); else el.value = val;
          ['input','change'].forEach(t => el.dispatchEvent(new Event(t,{bubbles:true})));
        };

        fill(id,  ${JSON.stringify(egcaId)});
        fill(pw,  ${JSON.stringify(password)});
        fill(cap, ${JSON.stringify(captchaInput)});

        console.log('✈️ Auto-fill complete');

        setTimeout(() => {
          // 4. Look for login button and click it
          const loginSelectors = [
            'button[type="submit"]',
            'input[type="submit"]',
            'button[onclick*="login"]',
            'button[onclick*="Login"]',
            'button[onclick*="submit"]',
            '.btn-primary',
            '#loginBtn',
            '#submitBtn',
            'button[class*="submit"]'
          ];

          let loginBtn = null;
          for (const selector of loginSelectors) {
            loginBtn = document.querySelector(selector);
            if (loginBtn) {
              console.log("✅ Found login button:", selector);
              break;
            }
          }

          if (loginBtn) {
            console.log("🚀 Submitting login...");
            loginBtn.click();
          } else {
            console.log("❌ No login button found");
            alert("Please click login button manually");
          }
        }, 500);
      })();
    `);

    // Watch for EGCA login errors
    setTimeout(() => {
      inject(`
        const errEl = document.getElementById('incCaptcha') ||
                      document.querySelector('.error, .errorMessage, #errorMsg, .alert-danger');
        if (errEl && errEl.innerText?.trim().length > 2) {
          window.ReactNativeWebView?.postMessage(JSON.stringify({
            type: 'LOGIN_ERROR',
            data: errEl.innerText.trim()
          }));
        }
      `);
    }, 2000);
  };

  // ─────────────────────────────────────────────
  // HANDLE OTP SUBMIT
  // ─────────────────────────────────────────────
  const handleOtpSubmit = () => {
    if (otpValue.length !== 6) {
      Alert.alert('Invalid', 'Enter the 6-digit OTP.');
      return;
    }
    inject(`
      if (window.__disha_submitOtp) {
        window.__disha_submitOtp(${JSON.stringify(otpValue)});
      }
    `);
  };

  // ─────────────────────────────────────────────
  // HANDLE AUTHORIZE JUMP (selection deck confirm)
  // ─────────────────────────────────────────────
  const handleAuthorizeJump = () => {
    if (!fillElogbookSelected || !missionSelected || !protocolSelected) {
      Alert.alert('Selection Required', 'Please complete all three steps: Fill E-Log Book, Mission Category, and Data Protocol.');
      return;
    }
    console.log('🚀 Authorize Jump initiated - Fill:', fillElogbookSelected, 'Mission:', missionSelected, 'Protocol:', protocolSelected);
    setPhase('logbook');
    inject(`
      console.log('🎯 Calling authorize jump function...');
      if(window.__disha_authorizeJump) {
        window.__disha_authorizeJump();
      } else {
        const s = document.getElementById('elbScheduledNonScheduled');
        const c = document.getElementById('elbCurrentEntry');
        const n = document.getElementById('btnElbNext');
        if (s) s.click();
        setTimeout(() => {
          if (c) c.click();
          setTimeout(() => { if (n && !n.disabled) n.click(); }, 500);
        }, 500);
      }
    `);
    // Inject automation JS immediately, it will wait for the form
    setTimeout(() => inject(AUTOMATION_JS), 500);
  };

  // ─────────────────────────────────────────────
  // LOGBOOK AUTOMATION FUNCTIONS
  // ─────────────────────────────────────────────
  const initializeLogbookAutomation = () => {
    console.log('🔧 Initializing logbook automation...');
    inject(`
      console.log('🤖 DISHA Logbook Automation initializing...');
      
      console.log('✅ DISHA Logbook Automation ready');
      window.ReactNativeWebView?.postMessage(JSON.stringify({
        type: 'LOGBOOK_AUTOMATION_READY',
        data: 'Logbook automation interface initialized'
      }));
    `);
  };

  const handleUploadRoster = async () => {
    console.log('🚀 [ELITE] Upload Roster button pressed - FUNCTION START');
    console.log('📱 [ELITE] Current state check:', { 
      flightQueue: flightQueue.length, 
      currentFlight: currentFlight?.flightNumber || 'none',
      phase: phase 
    });
    console.log('📦 [ELITE] DocumentPicker available:', typeof DocumentPicker, 'getDocumentAsync:', typeof DocumentPicker?.getDocumentAsync);
    console.log('📁 [ELITE] FileSystem available:', typeof FileSystem, 'readAsStringAsync:', typeof FileSystem?.readAsStringAsync);
    
    try {
      console.log('🔍 [ELITE] Starting DocumentPicker.getDocumentAsync...');
      const result = await DocumentPicker.getDocumentAsync({ 
        type: 'application/pdf', 
        copyToCacheDirectory: true 
      });
      console.log('📋 [ELITE] DocumentPicker result:', result);
      console.log('📋 [ELITE] Result canceled:', result.canceled);
      console.log('📋 [ELITE] Result assets count:', result.assets?.length);
      
      if (result.canceled || !result.assets?.length) {
        console.log('❌ [ELITE] PDF selection cancelled by user');
        return;
      }
      
      const file = result.assets[0];
      console.log('📄 [ELITE] File object received:', {
        name: file.name,
        uri: file.uri,
        size: file.size,
        mimeType: file.mimeType
      });
      
      setRosterFileName(file.name);
      setLogbookStatus(prev => ({ ...prev, status: 'PARSING_PDF', flight: '…' }));
      console.log('📊 [ELITE] Status updated to PARSING_PDF');

      console.log('📖 [ELITE] Starting FileSystem.readAsStringAsync...');
      // Read PDF as base64
      const base64 = await FileSystem.readAsStringAsync(file.uri, { 
        encoding: 'base64'
      });
      console.log('📊 [ELITE] FileSystem read complete - base64 length:', base64.length);
      console.log('📊 [ELITE] Base64 preview (first 50 chars):', base64.substring(0, 50));
      
      console.log('💉 [ELITE] Preparing to inject PDF parsing script...');
      // Inject PDF parsing script into WebView
      inject(`
        console.log('🎯 [INJECT] PDF parsing script injection starting...');
        (async () => {
          try {
            console.log('🔍 [PDF] Starting PDF parsing inside WebView...');
            console.log('📚 [PDF] Checking pdfjsLib availability:', typeof pdfjsLib);
            
            // Load pdf.js if not already loaded
            if (typeof pdfjsLib === 'undefined') {
              console.log('📚 [PDF] Loading pdf.js library from CDN...');
              await new Promise((res, rej) => {
                const s = document.createElement('script');
                s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
                s.onload = () => {
                  console.log('✅ [PDF] pdf.js script loaded successfully');
                  res();
                }; 
                s.onerror = (err) => {
                  console.log('❌ [PDF] pdf.js script failed to load:', err);
                  rej(err);
                };
                document.head.appendChild(s);
              });
              pdfjsLib.GlobalWorkerOptions.workerSrc =
                'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
              console.log('✅ [PDF] pdf.js worker configured');
            } else {
              console.log('✅ [PDF] pdf.js already available');
            }
            
            console.log('🔄 [PDF] Converting base64 to Uint8Array...');
            // Convert base64 to Uint8Array
            const raw   = atob(${JSON.stringify(base64)});
            console.log('🔄 [PDF] Base64 decoded, raw length:', raw.length);
            const bytes = new Uint8Array(raw.length);
            for (let i=0;i<raw.length;i++) {
              bytes[i] = raw.charCodeAt(i);
            }
            console.log('✅ [PDF] Uint8Array created, length:', bytes.length);
            
            console.log('📄 [PDF] Loading PDF document...');
            const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
            console.log('✅ [PDF] PDF loaded successfully - pages:', pdf.numPages);
            
            console.log('📖 [PDF] Starting text extraction from all pages...');
            let fullText = '';
            for (let i=1;i<=pdf.numPages;i++) {
              console.log('📄 [PDF] Processing page', i, 'of', pdf.numPages);
              const page    = await pdf.getPage(i);
              const content = await page.getTextContent();
              const pageText = content.items.map(it=>it.str).join(' ');
              fullText += pageText + '\\n';
              console.log('📄 [PDF] Page', i, 'text length:', pageText.length);
            }
            
            console.log('🔍 [PDF] Full text extraction complete - total length:', fullText.length);
            console.log('🔍 [PDF] Text preview (first 200 chars):', fullText.substring(0, 200));
            
            // Enhanced flight pattern matching with date extraction
            console.log('🔍 [PDF] Starting date extraction...');
            
            // Extract dates first
            const datePattern = /(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[,\\s]+(\\d{1,2})(?:st|nd|rd|th)?\\s+(January|February|March|April|May|June|July|August|September|October|November|December)\\s+(\\d{4})/gi;
            const months = {January:'01',February:'02',March:'03',April:'04',May:'05',June:'06',July:'07',August:'08',September:'09',October:'10',November:'11',December:'12'};
            const dates = [];
            let dm;
            while ((dm = datePattern.exec(fullText)) !== null) {
              dates.push({ index: dm.index, date: dm[1].padStart(2,'0') + '/' + months[dm[2]] + '/' + dm[3] });
            }
            console.log('📅 [PDF] Dates extracted:', dates.length, dates);
            
            // Extract flights
            console.log('🔍 [PDF] Starting flight pattern matching...');
            const pattern = /(IX\\s?\\d{3,4}|6E\\s?\\d{3,4})[^\\d]*(\\d{1,2}[:.]?\\d{2})[-\\s]+(\\d{1,2}[:.]?\\d{2})[^\\w]*([A-Z]{3})\\s?[-/]?\\s?([A-Z]{3})/gi;
            const flights = [];
            let match;
            let matchCount = 0;
            while ((match = pattern.exec(fullText)) !== null) {
              matchCount++;
              // Find closest date before this flight
              const flightDate = dates.reduce((prev, curr) => {
                return (curr.index < match.index && (!prev || curr.index > prev.index)) ? curr : prev;
              }, null);
              const flight = {
                flightNumber: match[1].replace(/\\s/g,''),
                depTime: match[2].replace('.',':'),
                arrTime: match[3].replace('.',':'),
                departure: match[4],
                arrival: match[5],
                date: flightDate?.date || null
              };
              flights.push(flight);
              console.log('✈️ [PDF] Flight', matchCount, 'found:', flight);
            }
            
            console.log('📊 [PDF] Pattern matching complete - matches found:', matchCount);
            console.log('📊 [PDF] Final flights array:', flights);
            
            // Send results back to React Native
            console.log('📤 [PDF] Sending PDF_PARSED message to React Native...');
            window.ReactNativeWebView?.postMessage(JSON.stringify({ 
              type:'PDF_PARSED', 
              data: flights,
              timestamp: Date.now()
            }));
            console.log('✅ [PDF] PDF parsing script completed successfully');
            
          } catch(err) {
            console.error('❌ [PDF] Parsing error occurred:', err);
            console.error('❌ [PDF] Error stack:', err.stack);
            window.ReactNativeWebView?.postMessage(JSON.stringify({ 
              type:'PDF_ERROR', 
              data: err.message || err.toString(),
              timestamp: Date.now()
            }));
          }
        })();
      `);
      console.log('💉 [ELITE] PDF parsing script injected successfully');
      
    } catch (e) {
      console.error('❌ [ELITE] PDF upload error occurred:', e);
      console.error('❌ [ELITE] Error stack:', e.stack);
      console.error('❌ [ELITE] Error name:', e.name);
      console.error('❌ [ELITE] Error message:', e.message);
      Alert.alert('Error', 'Could not open PDF file: ' + e.message);
      setLogbookStatus(prev => ({ ...prev, status: 'ERROR', flight: 'FAILED' }));
    }
    
    console.log('🏁 [ELITE] handleUploadRoster function completed');
  };

  const handleFlightSelect = (index) => {
    console.log('🎯 [ELITE] Flight selection started, index:', index);
    console.log('📋 [ELITE] Available flights:', flightQueue.length);
    
    setSelectedFlightIndex(index);
    const flight = flightQueue[index];
    setCurrentFlight(flight);
    
    console.log('✈️ [ELITE] Flight selected:', flight);
    console.log('📊 [ELITE] Selected flight data:', {
      flightNumber: flight.flightNumber,
      route: `${flight.departure}→${flight.arrival}`,
      departure: flight.departure,
      arrival: flight.arrival,
      aircraft: flight.aircraft,
      fto: flight.fto
    });
    
    // Reset steps for new flight
    console.log('🔄 [ELITE] Resetting selection steps for new flight');
    setRegistrationStep(prev => ({ selected: false, value: '', options: prev.options }));
    setPicStep({ selected: false, checked: false });
    setCopilotStep({ selected: false, value: '', options: [], searchQuery: '' });
    setReviewPanelOpen(false);
    
    // Auto-restore last used registration and copilot
    if (lastUsedReg) {
      setRegistrationStep({ selected: true, value: lastUsedReg, options: [] });
      setLogbookStatus(prev => ({ ...prev, registration: lastUsedReg }));
      setTimeout(() => inject(`if(window.__disha_selectReg) window.__disha_selectReg(${JSON.stringify(lastUsedReg)});`), 1000);
    }
    if (lastUsedCopilot) {
      setCopilotStep({ selected: true, value: lastUsedCopilot, searchQuery: '(last used)', options: [] });
      setLogbookStatus(prev => ({ ...prev, copilot: lastUsedCopilot }));
      setTimeout(() => inject(`if(window.__disha_selectPilot) window.__disha_selectPilot(${JSON.stringify(lastUsedCopilot)});`), 1200);
    }
    
    console.log('✅ [ELITE] Flight selection complete, steps reset');
  };

  const handleRegistrationSelect = (value) => {
  setRegistrationStep(prev => ({ ...prev, selected: true, value }));
  setLogbookStatus(prev => ({ ...prev, registration: value }));
  setLastUsedReg(value);
  inject(`if(window.__disha_selectReg) window.__disha_selectReg(${JSON.stringify(value)});`);
};

  const handlePicToggle = () => {
    const newChecked = !picStep.checked;
    console.log('🧑‍✈️ [ELITE] PIC toggle clicked, new state:', newChecked);
    
    setPicStep({ selected: true, checked: newChecked });
    
    // Toggle PIC in form using real automation
    inject(`if(window.__disha_togglePIC) window.__disha_togglePIC(${newChecked});`);
    
    console.log('✅ [ELITE] PIC toggle complete');
  };

  const injectAutomation = useCallback(() => {
    console.log('🤖 [APP] Injecting automation JS into WebView...');
    inject(AUTOMATION_JS);
  }, [inject]);

  const calcDur = (dep, arr) => {
    if (!dep || !arr) return '—';
    const [dh, dm] = dep.split(':').map(Number);
    const [ah, am] = arr.split(':').map(Number);
    let depM = dh * 60 + dm, arrM = ah * 60 + am;
    if (arrM < depM) arrM += 1440;
    const tot = arrM - depM;
    return String(Math.floor(tot / 60)).padStart(2, '0') + ':' + String(tot % 60).padStart(2, '0');
  };

  const handleCopilotSearch = (query) => {
    setCopilotStep(prev => ({ ...prev, searchQuery: query }));
    if (copilotSearchTimer.current) clearTimeout(copilotSearchTimer.current);
    if (query.length >= 2) {
      copilotSearchTimer.current = setTimeout(() => {
        inject(`if(window.__disha_searchPilot) window.__disha_searchPilot(${JSON.stringify(query)});`);
      }, 400); // wait 400ms after typing stops
    } else {
      setCopilotStep(prev => ({ ...prev, options: [] }));
    }
  };

  const handleCopilotSelect = (value, displayText) => {
    const text = displayText || value;
    console.log('👥 [ELITE] Co-pilot selection started, value:', value, 'text:', text);
    console.log('📊 [ELITE] Current co-pilot step state:', copilotStep);
    
    setCopilotStep({ selected: true, value, searchQuery: text, options: [] });
    setLogbookStatus(prev => ({ ...prev, copilot: text }));
    setLastUsedCopilot(value);
    
    // Use real automation
    inject(`if(window.__disha_selectPilot) window.__disha_selectPilot(${JSON.stringify(value)});`);
  };

  const handleAddEntry = () => {
    if (isProcessing) return; // ADD THIS at the very top
    
    console.log('🚀 [ELITE] Add Entry button pressed');
    console.log('📊 [ELITE] Current state check:', {
      hasFlight: !!currentFlight,
      flightNumber: currentFlight?.flightNumber || 'none',
      registrationSelected: registrationStep.selected,
      picSelected: picStep.selected,
      copilotSelected: copilotStep.selected
    });
    
    if (!currentFlight) {
      console.log('❌ [ELITE] No flight selected - showing alert');
      Alert.alert('No Flight Selected', 'Please select a flight from the queue first.');
      return;
    }
    
    setIsProcessing(true);
    console.log('🔄 [ELITE] Processing indicator set to true');
    
    // Use real automation pattern: fill flight then add entry
    inject(`
      (async () => {
        if(window.__disha_fillFlight) await window.__disha_fillFlight(${JSON.stringify(currentFlight)});
        await new Promise(r => setTimeout(r, 500));
        if(window.__disha_addEntry) await window.__disha_addEntry();
      })();
    `);
    
    console.log('✅ [ELITE] Add entry process initiated');
  };

  const handleSubmitToEGCA = () => {
    console.log('🚀 Submitting to EGCA...');
    setIsProcessing(true);
    
    // Submit using real automation
    inject('if(window.__disha_submit) window.__disha_submit();');
    
    setTimeout(() => {
      setIsProcessing(false);
      setReviewPanelOpen(false);
      setSelectedFlightIndex(-1);
      setCurrentFlight(null);
    }, 3000);
  };

  // ─────────────────────────────────────────────
  // HANDLE CAPTCHA REFRESH
  // ─────────────────────────────────────────────
  const handleRefreshCaptcha = () => {
    inject(`
      const btn = document.getElementById('refresh') ||
                  document.querySelector('[onclick*="refresh" i]');
      if (btn) { btn.click(); }
      else {
        const img = document.getElementById('captcha') ||
                    document.querySelector('img[src*="captcha" i]');
        if (img) img.src = img.src.split('?')[0] + '?t=' + Date.now();
      }
      setTimeout(() => { if(window.extractCaptcha) window.extractCaptcha(); }, 1000);
    `);
  };

  // ─────────────────────────────────────────────
  // onMessage — single source of truth from WebView
  // ─────────────────────────────────────────────
  const onMessage = useCallback((event) => {
    console.log('📨 [APP] onMessage triggered!');
    console.log('📨 [APP] Event data type:', typeof event.nativeEvent?.data);
    console.log('📨 [APP] Event data preview:', event.nativeEvent?.data?.substring(0, 100));
    
    try {
      const data = JSON.parse(event.nativeEvent.data);
      console.log('📨 WebView message received:', data.type, data);
      console.log('🔍 App current phase before handling:', phaseRef.current);
      
      switch (data.type) {

      case 'CONSOLE_LOG':
        __DEV__ && console.info('[WebView]', data.data);
        return;

      case 'captcha':
        console.log('🎯 Elite Captcha Received:', {
          method: data.method,
          size: data.size,
          selector: data.selector,
          success: !data.error,
          timestamp: data.timestamp
        });
        if (data.error) {
          console.log('❌ Elite: All extraction methods failed');
        } else {
          setCaptchaImg(data.base64);
          console.log('✅ Elite: Captcha displayed successfully');
        }
        break;

      // LogicEngine signals OTP page by detecting txt_OTPTwoFA element
      case 'OTP_DETECTED':
        console.log('🔐 App: OTP_DETECTED received, switching to OTP phase');
        setPhase('otp');
        setOtpValue('');
        break;

      case 'DASHBOARD_READY':
        console.log('🏠 App: DASHBOARD_READY received, switching to dashboard phase');
        setPhase('dashboard');
        break;

      case 'OTP_SUBMITTED':
        // Keep phase as-is; wait for navigation state change to checkLogin
        break;

      case 'TARGET_REACHED':
        console.log('🎯 App: TARGET_REACHED received, switching to selection phase');
        console.log('🔄 App: Resetting selections - fill:', fillElogbookSelectedRef.current, 'mission:', missionSelectedRef.current, 'protocol:', protocolSelectedRef.current);
        // Reset selections so user starts fresh
        setFillElogbookSelected(false);
        setMissionSelected(false);
        setProtocolSelected(false);
        setPhase('selection');
        console.log('✅ App: Phase set to selection, fill:', fillElogbookSelectedRef.current, 'mission:', missionSelectedRef.current, 'protocol:', protocolSelectedRef.current);
        break;

      case 'LOGBOOK_FORM_ENTERED':
        setPhase('logbook');
        setTimeout(() => inject(AUTOMATION_JS), 500);
        break;

      case 'MANUAL_FILL_SUCCESS':
        console.log('✅ Manual Fill E-Log Book successful, navigator reset for continuation');
        break;

      case 'LOGBOOK_AUTOMATION_READY':
        console.log('🤖 App: Logbook automation initialized');
        setLogbookStatus(prev => ({ ...prev, status: 'AUTOMATION_READY' }));
        break;

      case 'FORM_DATA_EXTRACTED':
        console.log('📊 App: Form data extracted:', data.data);
        // Update status based on extracted form data
        if (data.data.ftoText) {
          setLogbookStatus(prev => ({ ...prev, fto: data.data.ftoText }));
        }
        if (data.data.registrationText) {
          setLogbookStatus(prev => ({ ...prev, registration: data.data.registrationText }));
        }
        break;

      case 'ENTRY_SUBMITTED':
        console.log('✅ App: Entry submitted successfully');
        Alert.alert('Success', 'Logbook entry submitted to EGCA successfully!');
        break;

      case 'AUTOMATION_ERROR':
        console.log('❌ App: Automation error:', data.data);
        Alert.alert('Automation Error', data.data);
        break;

      case 'PDF_PARSED':
        console.log('📊 [APP] PDF_PARSED message received!');
        console.log('📊 [APP] Data type:', typeof data.data);
        console.log('📊 [APP] Data length:', data.data?.length);
        console.log('📊 [APP] Full data object:', data);
        console.log('📊 [APP] First flight sample:', data.data?.[0]);
        
        if (!Array.isArray(data.data)) {
          console.log('❌ [APP] ERROR: data.data is not an array!');
          console.log('❌ [APP] data.data type:', typeof data.data);
          console.log('❌ [APP] data.data value:', data.data);
          Alert.alert('Error', 'PDF parsing failed - invalid data format');
          return;
        }
        
        console.log('📊 [ELITE] PDF parsed successfully:', data.data.length, 'flights');
        setFlightQueue(data.data);
        setLogbookStatus(prev => ({ 
          ...prev, 
          status: 'READY', 
          flight: data.data.length + ' FLIGHTS' 
        }));
        break;

      case 'PILOT_RESULTS':
        setCopilotStep(prev => ({ ...prev, options: data.data }));
        break;
      case 'PILOT_SELECTED':
        // Don't update searchQuery here — it triggers re-search
        // Just update the display text directly
        if (data.data.text) {
          setCopilotStep(prev => ({ 
            ...prev, 
            searchQuery: data.data.text,
            selected: true,
            value: data.data.v || prev.value
          }));
        }
        break;
      case 'LOGIN_ERROR':
        setLoginError(data.data);
        setTimeout(() => setLoginError(''), 6000);
        break;
      case 'DROPDOWN_BROADCAST': {
  const { fto, reg, copilot } = data.data;
  if (fto?.text) setLogbookStatus(prev => ({ ...prev, fto: fto.text }));
  if (reg?.options?.length) {
    // Keep full {value, text} objects for dropdown
    setRegistrationStep(prev => ({ ...prev, options: reg.options.filter(o => o.value && o.value !== '-1') }));
  }
  if (reg?.selectedText && reg.selectedText !== '-1') {
    setLogbookStatus(prev => ({ ...prev, registration: reg.selectedText }));
  }
  if (copilot?.options?.length) {
    const pilotTexts = copilot.options.map(o => (typeof o === 'string' ? o : o.text) || o).filter(t => t && t.length > 2);
    setCopilotStep(prev => {
      // Don't wipe search results if pilot is actively searching
      if (prev.searchQuery && prev.searchQuery.length >= 2 && prev.options.length > 0) return prev;
      return prev.selected ? prev : { ...prev, options: pilotTexts };
    });
  }
  if (copilot?.text && copilot.text !== 'Select') {
    setLogbookStatus(prev => ({ ...prev, copilot: copilot.text }));
  }
  break;
}
      case 'ADD_COMPLETE':
        setSnapshotFields(data.data);
        setReviewPanelOpen(true);
        setIsProcessing(false);
        setLogbookStatus(prev => ({ ...prev, status: 'REVIEW_READY' }));
        if (flightQueue.length > 0) {
          setBatchProgress(Math.round(((selectedFlightIndex + 1) / flightQueue.length) * 100));
        }
        break;
      case 'ADD_ERROR':
        Alert.alert('Error', data.data || 'ADD failed');
        setIsProcessing(false);
        break;
      case 'SUBMIT_DONE':
        Alert.alert('✅ Submitted', 'Logbook entry submitted to EGCA successfully!');
        setIsProcessing(false);
        break;
      case 'FTO_AUTO_SELECTED':
        setLogbookStatus(prev => ({ ...prev, fto: data.data }));
        break;
      case 'VERIFICATION_DONE':
        setLogbookStatus(prev => ({ ...prev, status: 'VERIFIED' }));
        break;
      case 'BATCH_COMPLETE':
        Alert.alert('✅ Batch Complete', `All ${data.data.total} flights processed!`);
        break;

      case 'PDF_ERROR':
        console.log('❌ [ELITE] PDF parsing error:', data.data);
        Alert.alert('PDF Error', 'Failed to parse PDF: ' + data.data);
        setLogbookStatus(prev => ({ 
          ...prev, 
          status: 'ERROR', 
          flight: 'FAILED' 
        }));
        break;

      case 'FLIGHT_SELECTED':
        console.log('🎯 [ELITE] Flight selected from UI:', data.data);
        setSelectedFlightIndex(data.data.index);
        setCurrentFlight(data.data.flight);
        break;

      case 'FILE_SELECTED':
        console.log('📄 [ELITE] File selected from UI:', data.data);
        // Trigger the actual file picker in React Native
        handleUploadRoster();
        break;

      default:
        console.log('🔍 App: Unknown message type:', data.type);
      }
    } catch (e) {
      console.error('📨 App: Failed to parse WebView message:', e, event.nativeEvent.data);
    }
  }, [injectAutomation]);

  // ─────────────────────────────────────────────
  // MAIN RENDER
  // ─────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#020617" />
      <View style={[styles.hud, phase === 'logbook' && { flex: hudExpanded ? 0.68 : 0.32 }]}>
        <ScrollView
          style={styles.hudScroll}
          contentContainerStyle={styles.hudContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {renderHUD()}
        </ScrollView>
      </View>
      <View style={[styles.engineRoom, phase === 'logbook' && { flex: hudExpanded ? 0.32 : 1 }]}>
        <WebView
          ref={webViewRef}
          source={{ uri: EGCA_LOGIN_URL }}
          injectedJavaScript={script}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          mixedContentMode="always"
          thirdPartyCookiesEnabled={true}
          onNavigationStateChange={onNavChange}
          onMessage={onMessage}
          style={{ flex: 1, backgroundColor: '#0f172a' }}
        />
      </View>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#020617',
  },
  hud: {
    flex: 0.32,
    backgroundColor: '#020617',
  },
  engineRoom: {
    flex: 0.68,
  },
  hudScroll: {
    flex: 1,
  },
  hudContent: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 24,
  },
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: '#0a0a0a',
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 8,
    textShadowColor: '#0099cc',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  accent: {
    color: '#10b981',
    fontWeight: '900',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
    marginRight: 8,
  },
  statusText: {
    fontSize: 8,
    color: '#10b981',
    letterSpacing: 2,
    fontWeight: '800',
  },
  fieldLabel: {
    fontSize: 12,
    color: '#8899aa',
    fontWeight: '600',
  },
  fieldStatus: {
    fontSize: 11,
    color: '#666',
    fontWeight: '500',
  },
  fieldStatusValid: {
    color: '#10b981',
  },
  subtitle: {
    fontSize: 16,
    color: '#8899aa',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#0f1419',
    color: '#e6f1ff',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.15)',
  },
  inputValid: {
    borderColor: 'rgba(16,185,129,0.4)',
    backgroundColor: 'rgba(16,185,129,0.03)',
  },
  loginButton: {
    backgroundColor: '#0369a1',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#047857',
  },
  loginButtonTextTop: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 4,
  },
  loginButtonTextBottom: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 9,
    letterSpacing: 1,
  },
  captchaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    backgroundColor: '#2a3f5f',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#3a4f6f',
    marginHorizontal: 0,
    overflow: 'hidden',
  },
  captchaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 0,
    width: '100%',
  },
  captchaBox: {
    flex: 1,
    height: 52,
    backgroundColor: '#fff',
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 12,
  },
  captchaImage: {
    width: '100%',
    height: '100%',
    borderRadius: 7,
  },
  refreshBtn: {
    padding: 6,
    backgroundColor: '#0066cc',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#0077dd',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  refreshBtnText: {
    fontSize: 16,
    color: '#e6f1ff',
    fontWeight: 'bold',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#0066cc',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#0077dd',
    marginBottom: 12,
    flex: 1,
    marginHorizontal: 4,
  },
  buttonDisabled: {
    backgroundColor: '#555',
  },
  secondaryButton: {
    backgroundColor: '#1a3a52',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginBottom: 12,
    flex: 1,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#2a4a62',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  debugButton: {
    padding: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  debugButtonText: {
    color: '#334155',
    fontSize: 9,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10,10,10,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 20,
    width: '80%',
    maxWidth: 300,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  reviewModalContent: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalMessage: {
    color: '#ccc',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalButton: {
    backgroundColor: '#0066cc',
    borderRadius: 8,
    padding: 12,
    flex: 1,
    marginHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#0077dd',
  },
  modalButtonCancel: {
    backgroundColor: '#1a3a52',
    borderColor: '#2a4a62',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  otpInput: {
    backgroundColor: '#0f1419',
    color: '#e6f1ff',
    borderRadius: 8,
    padding: 16,
    fontSize: 24,
    textAlign: 'center',
    marginBottom: 20,
    letterSpacing: 8,
    borderWidth: 1,
    borderColor: '#2a3f5f',
  },
  dashboardButton: {
    backgroundColor: '#1a3a52',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a4a62',
  },
  dashboardButtonText: {
    color: '#e6f1ff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  statusCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 16,
    textAlign: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a3e',
    paddingBottom: 4,
  },
  statusLabel: {
    color: '#8899aa',
    fontSize: 14,
    flex: 1,
  },
  uploadBtn: {
    backgroundColor: '#0066cc',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#0077dd',
    marginBottom: 12,
  },
  uploadBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  uploadBtnDisabled: {
    backgroundColor: '#4a4a4a',
    borderColor: '#5a5a5a',
  },
  selectionCard: {
    backgroundColor: '#1a3a52',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a4a62',
    alignItems: 'center',
  },
  selectionCardSelected: {
    backgroundColor: '#0066cc',
    borderColor: '#0077dd',
  },
  stepButton: {
    backgroundColor: '#1a3a52',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2a4a62',
  },
  stepButtonText: {
    color: '#e6f1ff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  stepInput: {
    backgroundColor: '#0f1419',
    color: '#e6f1ff',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2a3f5f',
  },
  logbookHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  brandSection: {
    alignItems: 'flex-start',
  },
  brandText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 8,
  },
  brandAccent: {
    color: '#10b981',
    fontWeight: '900',
  },
  statusPills: {
    flexDirection: 'row',
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  logbookPill: {
    backgroundColor: '#1a3a52',
    borderColor: '#2a4a62',
  },
  elitePill: {
    backgroundColor: '#0066cc',
    borderColor: '#0077dd',
  },
  pillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#e6f1ff',
  },
  systemStatus: {
    alignItems: 'flex-end',
  },
  systemStatusText: {
    fontSize: 10,
    color: '#8899aa',
    letterSpacing: 1,
  },
  flightQueueSection: {
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#00d4ff',
    marginBottom: 12,
    letterSpacing: 1,
  },
  flightQueueScroll: {
    maxHeight: 300,
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 8,
  },
  emptyFlightList: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 12,
    color: '#8899aa',
  },
  flightCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  flightCardSelected: {
    borderColor: '#0066cc',
    backgroundColor: '#0066cc20',
  },
  flightCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  flightCardNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#e6f1ff',
  },
  injectButton: {
    backgroundColor: '#0066cc',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  injectButtonText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  flightCardRoute: {
    fontSize: 14,
    color: '#8899aa',
    marginBottom: 4,
  },
  flightCardTime: {
    fontSize: 12,
    color: '#666',
  },
  progressIndicator: {
    marginTop: 8,
    alignItems: 'center',
  },
  progressText: {
    fontSize: 10,
    color: '#10b981',
    fontWeight: '600',
  },
  flightStrip: {
    flexDirection: 'row',
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  stripCell: {
    flex: 1,
    alignItems: 'center',
  },
  stripLabel: {
    fontSize: 10,
    color: '#8899aa',
    marginBottom: 4,
  },
  stripValue: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#e6f1ff',
  },
  compactStatusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  csbPill: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.12)',
    borderRadius: 10,
    padding: 9,
    marginHorizontal: 2,
  },
  csbLabel: {
    fontSize: 8,
    color: '#334155',
    letterSpacing: 2,
    fontWeight: '800',
    marginBottom: 3,
  },
  csbValue: {
    fontSize: 10,
    fontWeight: '700',
    color: '#10b981',
  },
  liveStatusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  pulsingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
    marginRight: 8,
  },
  liveStatusText: {
    fontSize: 12,
    color: '#8899aa',
  },
  hudDropdownsSection: {
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  stepSection: {
    marginBottom: 16,
  },
  stepTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8899aa',
    marginBottom: 8,
  },
  regChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  regDropdown: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.35)',
    borderRadius: 8,
    maxHeight: 120,
    marginBottom: 4,
  },
  regOption: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56,189,248,0.1)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  regOptionSelected: {
    backgroundColor: 'rgba(16,185,129,0.15)',
    borderColor: '#10b981',
  },
  regOptionText: {
    color: '#e2e8f0',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  regChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#1a3a52',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2a4a62',
  },
  regChipSelected: {
    backgroundColor: '#0066cc',
    borderColor: '#0077dd',
  },
  regChipText: {
    fontSize: 12,
    color: '#e6f1ff',
    fontWeight: '500',
  },
  picToggle: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#1a3a52',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2a4a62',
    alignSelf: 'flex-start',
  },
  picToggleSelected: {
    backgroundColor: '#0066cc',
    borderColor: '#0077dd',
  },
  picToggleText: {
    fontSize: 12,
    color: '#e6f1ff',
    fontWeight: '500',
  },
  copilotInput: {
    backgroundColor: '#0f1419',
    color: '#e6f1ff',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#2a3f5f',
    marginBottom: 8,
  },
  copilotOptions: {
    maxHeight: 120,
    backgroundColor: '#0f1419',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2a3f5f',
  },
  copilotOption: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56,189,248,0.1)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  copilotOptionText: {
    color: '#e6f1ff',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#0369a1',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#047857',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  reviewPanel: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  reviewPanelTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 16,
    textAlign: 'center',
  },
  reviewPanelContent: {
    maxHeight: 300,
    marginBottom: 20,
  },
  reviewField: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a3e',
    paddingBottom: 4,
  },
  reviewFieldKey: {
    color: '#8899aa',
    fontSize: 14,
    flex: 1,
  },
  reviewFieldValue: {
    color: '#e6f1ff',
    fontSize: 14,
    fontWeight: 'bold',
    flex: 2,
    textAlign: 'right',
  },
  reviewPanelActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  reviewPanelButton: {
    backgroundColor: '#0066cc',
    borderRadius: 8,
    padding: 12,
    flex: 1,
    marginHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#0077dd',
  },
  reviewPanelButtonCancel: {
    backgroundColor: '#1a3a52',
    borderColor: '#2a4a62',
  },
  reviewPanelButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  instructionBox: {
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2a2a3e',
    alignItems: 'center',
  },
  brand: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#00d4ff',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.2)',
    backgroundColor: 'rgba(56,189,248,0.1)',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
    marginRight: 8,
  },
  pillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#e6f1ff',
    letterSpacing: 0.5,
  },
  telemetry: {
    fontSize: 12,
    color: '#8899aa',
    marginBottom: 16,
  },
  navStatus: {
    fontSize: 14,
    color: '#38bdf8',
    textAlign: 'center',
    marginBottom: 24,
  },
  progressTrack: {
    height: 4,
    backgroundColor: 'rgba(56,189,248,0.1)',
    borderRadius: 2,
    marginBottom: 24,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#10b981',
  },
  cluster: {
    marginBottom: 20,
  },
  clusterLabel: {
    fontSize: 10,
    color: '#8899aa',
    marginBottom: 12,
    letterSpacing: 1,
  },
  bullet: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.2)',
    backgroundColor: '#0f1419',
  },
  bulletActive: {
    borderColor: '#38bdf8',
    backgroundColor: 'rgba(56,189,248,0.05)',
  },
  radio: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#38bdf8',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    backgroundColor: '#38bdf8',
    borderColor: '#38bdf8',
  },
  radioDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
  },
  bulletText: {
    fontSize: 14,
    color: '#8899aa',
    flex: 1,
  },
  bulletTextActive: {
    color: '#e6f1ff',
    fontWeight: '600',
  },
  authorizeBtn: {
    backgroundColor: '#10b981',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#059669',
  },
  authorizeBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  debugBtn: {
    backgroundColor: '#1a3a52',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#2a4a62',
  },
  debugBtnText: {
    color: '#8899aa',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  otpContainer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  otpLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#00d4ff',
    textAlign: 'center',
    marginBottom: 20,
  },
  otpButton: {
    backgroundColor: '#0369a1',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  otpButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#8899aa',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalButtonRow: {
    flexDirection: 'row',
  },
  modalButton: {
    flex: 1,
    backgroundColor: '#0369a1',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#1a3a52',
    borderColor: '#2a4a62',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  reviewRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56,189,248,0.1)',
  },
  rvLabel: {
    flex: 2,
    fontSize: 12,
    color: '#8899aa',
    fontWeight: '500',
  },
  rvVal: {
    flex: 3,
    fontSize: 12,
    color: '#e6f1ff',
    fontWeight: '600',
  },
  hudToggleBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(56,189,248,0.2)',
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.3)',
  },
  hudToggleBtnText: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: 'bold',
  },
  instructionText: {
    fontSize: 11,
    color: '#8899aa',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
