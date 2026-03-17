// automation.js - ULTIMATE VERSION v10 - ALL FIXES APPLIED
(function() {
    console.log("🤖 Automation: ULTIMATE VERSION v10 Active");

    // ==================== AIRPORT MAPPING ====================
    const airportMap = {
        // === METRO AIRPORTS ===
        "DEL": "VIDP", "BOM": "VABB", "BLR": "VOBL", "MAA": "VOMM",
        "HYD": "VOHS", "CCU": "VECC", "COK": "VOCI",

        // === NORTH INDIA ===
        "ATQ": "VIAR", "IXC": "VICG", "JAI": "VIJP", "JDH": "VIJO",
        "UDR": "VAUD", "BKN": "VIBK", "IXJ": "VIJU", "SXR": "VISR",
        "LEH": "VILH", "AGR": "VIAG", "KNU": "VIKA", "LKO": "VILK",
        "VNS": "VIBN", "IXD": "VIAL", "GWL": "VIGR", "IDR": "VAID",
        "BHO": "VABP",

        // === EAST INDIA ===
        "PAT": "VEPT", "IXR": "VERC", "IXB": "VEBD", "BBI": "VEBS", "GAU": "VEGT",
        "IXS": "VEKU", "IXI": "VELR", "DIB": "VEMN", "IMF": "VEIM",
        "IXA": "VEAT", "AJL": "VELP", "DMU": "VEMR", "PYG": "VEPY",

        // === WEST INDIA ===
        "GOI": "VOGO", "GOX": "VOGA", "PNQ": "VAPO", "NAG": "VANP",
        "STV": "VASU", "BHU": "VABV", "RJT": "VARK", "BDQ": "VABO",
        "AMD": "VAAH", "JGA": "VAJM", "BHJ": "VABJ", "IXY": "VAKE",
        "PBD": "VAPR",

        // === SOUTH INDIA ===
        "TRV": "VOTV", "IXM": "VOMD", "TRZ": "VOTR", "TIR": "VOTP",
        "CJB": "VOCB", "CNN": "VOKN", "CCJ": "VOCL", "IXE": "VOML",
        "MYQ": "VOMY", "RJA": "VORY", "VTZ": "VOVZ", "VGA": "VOBZ",
        "TNI": "VIPT", "PAB": "VABI", "RPR": "VARP", "HBX": "VOHB",
        "BEP": "VOBI", "VDY": "VOJV",

        // === ANDAMAN & LAKSHADWEEP ===
        "IXZ": "VOPB", "AGX": "VOAT",

        // === INTERNATIONAL - GULF/MIDDLE EAST ===
        "DXB": "OMDB", "DWC": "OMDW", "SHJ": "OMSJ", "AUH": "OMAA",
        "DOH": "OTHH", "BAH": "OBBI", "KWI": "OKKK", "MCT": "OOMS",
        "SLL": "OOSA", "RYD": "OERK", "JED": "OEJN", "MED": "OEMA",
        "DMM": "OEDF", "AHB": "OEAB", "TUU": "OETB", "HOF": "OEHL",

        // === INTERNATIONAL - SOUTHEAST ASIA ===
        "SIN": "WSSS", "KUL": "WMKK", "PEN": "WMKP", "BKK": "VTBS",
        "DMK": "VTBD", "HKT": "VTSP", "CNX": "VTCC", "RGN": "VYYY",
        "MDL": "VYMD", "REP": "VDSR", "PNH": "VDPP", "DAD": "VVDN",
        "SGN": "VVTS", "HAN": "VVNB", "CGK": "WIII", "DPS": "WADD",
        "SUB": "WARR",

        // === INTERNATIONAL - SOUTH ASIA ===
        "CMB": "VCBI", "HRI": "VCRI", "KTM": "VNKT", "DAC": "VGHS",
        "CGP": "VGEG", "MLE": "VRMM", "GAN": "VRMG",

        // === INTERNATIONAL - FAR EAST ===
        "HKG": "VHHH", "MFM": "VMMC", "TPE": "RCTP", "KHH": "RCKH",
        "NRT": "RJAA", "HND": "RJTT", "KIX": "RJBB", "NGO": "RJGG",
        "FUK": "RJFF", "ICN": "RKSI", "GMP": "RKSS", "PUS": "RKPK",
        "CJU": "RKPC", "PVG": "ZSPD", "PEK": "ZBAA", "PKX": "ZBAD",
        "CAN": "ZGGG", "SZX": "ZGSZ", "HGH": "ZSHC", "XIY": "ZLXY",
        "CTU": "ZUUU", "TFU": "ZUTF", "KMG": "ZPPP", "CKG": "ZUCK",
        "WUH": "ZHHH",

        // === INTERNATIONAL - AUSTRALIA/NZ ===
        "MEL": "YMML", "AVV": "YMAV", "SYD": "YSSY", "BNE": "YBBN",
        "PER": "YPPH", "ADL": "YPAD", "CBR": "YSCB", "HBA": "YMHB",
        "DRW": "YPDN", "CNS": "YBCS", "OOL": "YBCG", "AKL": "NZAA",
        "WLG": "NZWN", "CHC": "NZCH", "ZQN": "NZQN",

        // === INTERNATIONAL - EUROPE ===
        "LHR": "EGLL", "LGW": "EGKK", "STN": "EGSS", "LTN": "EGGW",
        "MAN": "EGCC", "CDG": "LFPG", "ORY": "LFPO", "FRA": "EDDF",
        "MUC": "EDDM", "BER": "EDDB", "AMS": "EHAM", "BRU": "EBBR",
        "ZRH": "LSZH", "GVA": "LSGG", "VIE": "LOWW", "PRG": "LKPR",
        "BUD": "LHBP", "WAW": "EPWA", "CPH": "EKCH", "OSL": "ENGM",
        "ARN": "ESSA", "HEL": "EFHK", "MAD": "LEMD", "BCN": "LEBL",
        "LIS": "LPPT", "FCO": "LIRF", "MXP": "LIMC", "VCE": "LIPZ",
        "NAP": "LIRN", "ATH": "LGAV", "IST": "LTFM", "SAW": "LTFJ",
        "AYT": "LTAI",

        // === INTERNATIONAL - USA/CANADA ===
        "JFK": "KJFK", "EWR": "KEWR", "LGA": "KLGA", "ORD": "KORD",
        "MDW": "KMDW", "LAX": "KLAX", "SFO": "KSFO", "SEA": "KSEA",
        "IAH": "KIAH", "DFW": "KDFW", "BOS": "KBOS", "MIA": "KMIA",
        "FLL": "KFLL", "MCO": "KMCO", "ATL": "KATL", "DEN": "KDEN",
        "PHX": "KPHX", "LAS": "KLAS", "SAN": "KSAN", "YYZ": "CYYZ",
        "YVR": "CYVR", "YUL": "CYUL", "YYC": "CYYC", "YEG": "CYEG",

        // === INTERNATIONAL - AFRICA ===
        "CAI": "HECA", "HRG": "HEGN", "SSH": "HESH", "LXR": "HELX",
        "NBO": "HKJK", "MBA": "HKMO", "DAR": "HTDA", "ZNZ": "HTZA",
        "JRO": "HTKJ", "MRU": "FIMP", "SEZ": "FSIA", "TNR": "FMMI",
        "CPT": "FACT", "JNB": "FAOR", "DUR": "FALE", "LAD": "FNLU",
        "LOS": "DNMM", "ABV": "DNAA", "ACC": "DGAA", "CMN": "GMMN",
        "RAK": "GMMX", "TUN": "DTTA", "ALG": "DAAG", "ADD": "HAAB",
        "KRT": "HSSS", "EBB": "HUEN",
    };

    const getICAO = (iata) => {
        const result = airportMap[iata?.toUpperCase()];
        if (!result) {
            console.log(`⚠️ Unknown airport code: ${iata}, using as-is`);
            return iata;
        }
        return result;
    };

    // ==================== VERIFICATION CONSTANTS ====================
    const VERIFICATION = {
        verifierRoleId: '5006000296',
        verifierNameId: 'OOPRM20200000030042',
        fallbackVerifierName: 'Santhosh  Sivan',
        verificationCheckboxId: 'verificationStatus'
    };

    // ==================== STATE ====================
    const State = {
        flightsQueue: [],
        isProcessing: false,
        currentIndex: 0,
        shadowRoot: null,
        pilotSettings: { role: 'PIC', verifier: '' },
        verificationComplete: false,
        picEnabled: true
    };

    chrome.storage.local.get(['pilotSettings'], (result) => {
        if (result.pilotSettings) State.pilotSettings = result.pilotSettings;
    });

    // ==================== FIELD MAP ====================
    const fieldMap = {
        ftoOperator: 'ftoId',
        aircraftReg: 'aircraftRegMstId',
        aircraftType: 'aircraftTypeId',
        categoryHelicopter: 'categoryHelicopter',
        categoryAeroplane: 'categoryAeroplane',
        pilotPIC: 'pilotFuncPic',
        pilotCoPilot: 'pilotFuncCoPilot',
        pilotInstructor: 'pilotFuncInstructor',
        pilotDual: 'pilotFuncDual',
        pilotP1US: 'pilotFuncP1Us',
        pilotSolo: 'pilotFuncSolo',
        studentName: 'otherPilotOrExaminer',
        studentLicense: 'picLicenseNo',
        purposeTraining: 'flyTrainingTestNormalIdTraining',
        purposeTest: 'flyTrainingTestNormalIdTest',
        purposeNormal: 'flyTrainingTestNormalIdNormal',
        purposeCommercial: 'flyCommercialId',
        purposeNonCommercial: 'flyNonCommercialId',
        exerciseType: 'exerciseTypeId',
        departureAirport: 'tkoffAerodrome',
        arrivalAirport: 'lndgAerodrome',
        departureDate: 'departuredate',
        departureTime: 'departuretime',
        arrivalDate: 'arrivaldate',
        arrivalTime: 'arrivaltime',
        numberOfLandings: 'numberOfLandings',
        farInstrumentActual: 'farInstrumentActual',
        farInstrumentActualTime: 'farInstrumentActualTime',
        farInstrumentSimulated: 'farInstrumentSimulated',
        farInstrumentSimulatedTime: 'farInstrumentSimulatedTime',
        flightTimeDay: 'flyTimeIdDay',
        flightTimeNight: 'flyTimeIdNight',
        flightTimeBoth: 'flyTimeIdBoth',
        addButton: 'btnAddAppTrnElbLndgTkOffDtl',
        submitButton: 'btnAddSubmit',
        draftButton: 'btnDraft',
        submitWithTemplate: 'btnSubmitWithTemplate',
        verifiedByRole: 'verifiedById',
        verifiedByName: 'verifyPersonName',
        verificationStatus: 'verificationStatus',
        copilotSelect: 'pilotInCommandIdCurrentEntry',
    };

    const getField = (fieldName) => {
        const id = fieldMap[fieldName];
        return id ? document.getElementById(id) : null;
    };

    // ==================== HIGHLIGHT FIELD ====================
    const highlightField = (field, color = '#10b981', permanent = false) => {
        if (!field) return;
        field.style.outline = `3px solid ${color}`;
        field.style.outlineOffset = '2px';
        field.style.boxShadow = `0 0 20px ${color}`;
        field.style.transition = 'all 0.3s ease';
        if (!permanent) {
            setTimeout(() => {
                field.style.outline = '';
                field.style.boxShadow = '';
            }, 1500);
        }
    };

    // ==================== UTILS ====================
    const getTodayDate = () => {
        const today = new Date();
        const dd = String(today.getDate()).padStart(2, '0');
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const yyyy = today.getFullYear();
        return `${dd}/${mm}/${yyyy}`;
    };

    const calculateDuration = (depTime, arrTime) => {
        const [depHour, depMin] = depTime.split(':').map(Number);
        const [arrHour, arrMin] = arrTime.split(':').map(Number);
        let depMinutes = depHour * 60 + depMin;
        let arrMinutes = arrHour * 60 + arrMin;
        if (arrMinutes < depMinutes) arrMinutes += 24 * 60;
        const totalMinutes = arrMinutes - depMinutes;
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    };

    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    // ==================== SET TEXT/TIME FIELD ====================
    const setTextField = async (field, value) => {
        if (!field) return;
        field.value = value;
        try { field.dispatchEvent(new Event('input',  { bubbles: true })); } catch(e) {}
        try { field.dispatchEvent(new Event('change', { bubbles: true })); } catch(e) {}
        try { field.dispatchEvent(new Event('blur',   { bubbles: true })); } catch(e) {}
        highlightField(field);
        console.log(`✅ Field ${field.id} = "${field.value}"`);
    };

    // ==================== CLICK CHECKBOX SAFELY ====================
    const clickCheckboxSafe = (field) => {
        if (!field) return;
        if (!field.checked) {
            field.checked = true;
            field.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
            field.dispatchEvent(new Event('change', { bubbles: true }));
        }
        highlightField(field, '#10b981');
        console.log(`✅ Checkbox ${field.id} checked`);
    };

    // ==================== SET DATE FIELD ====================
    const setDateField = async (field, value) => {
        if (!field) return;
        field.value = value;
        field.dispatchEvent(new Event('change', { bubbles: true }));
        field.dispatchEvent(new Event('blur', { bubbles: true }));
        highlightField(field);
        await sleep(100);
    };

    // ==================== CHOSEN.JS DROPDOWN ====================
    const setChosenDropdown = (selectId, value) => {
        return new Promise((resolve) => {
            const select = document.getElementById(selectId);
            if (!select) { resolve(false); return; }

            select.value = value;
            select.dispatchEvent(new Event('change', { bubbles: true }));

            if (typeof jQuery !== 'undefined' && jQuery(select).data('chosen')) {
                jQuery(select).trigger('chosen:updated');
            }

            setTimeout(() => {
                const chosenContainer = document.querySelector(`.chosen-container[id*="${selectId}"]`);
                if (chosenContainer) {
                    const chosenText = chosenContainer.querySelector('.chosen-single span');
                    if (chosenText) {
                        const selectedOption = Array.from(select.options).find(opt => opt.value == value);
                        if (selectedOption) chosenText.innerText = selectedOption.text;
                    }
                }
                ['change', 'chosen:updated', 'keyup'].forEach(ev =>
                    select.dispatchEvent(new Event(ev, { bubbles: true }))
                );
                highlightField(select);
                console.log(`✅ Set ${selectId} to value: ${value}`);
                resolve(true);
            }, 200);
        });
    };

    // ==================== AIRPORT FILL ====================
    const fillAirport = async (airportType, icaoCode, iataCode) => {
        console.log(`✈️ Setting ${airportType} airport to ${icaoCode} (${iataCode})`);
        const selectId = airportType === 'departure' ? 'tkoffAerodrome' : 'lndgAerodrome';
        const select = document.getElementById(selectId);
        if (!select) return false;

        let foundValue = null;
        for (const option of select.options) {
            if (option.value === icaoCode) { foundValue = option.value; break; }
        }
        if (!foundValue) {
            for (const option of select.options) {
                if (option.text.includes(iataCode)) { foundValue = option.value; break; }
            }
        }
        if (!foundValue) {
            const partialIcao = icaoCode.slice(0, 4);
            for (const option of select.options) {
                if (option.text.includes(partialIcao)) { foundValue = option.value; break; }
            }
        }
        if (foundValue) {
            await setChosenDropdown(selectId, foundValue);
            return true;
        }
        console.log(`❌ No match found for ${icaoCode} in ${selectId}`);
        return false;
    };

    // ==================== BROADCAST DROPDOWN SNAPSHOT ====================
    function broadcastDropdowns() {
        const ftoSelect = document.getElementById('ftoId');
        const regSelect = document.getElementById('aircraftRegMstId');
        const copilotSelect = document.getElementById('pilotInCommandIdCurrentEntry');

        const getOptions = (sel) => {
            if (!sel) return [];
            return Array.from(sel.options)
                .filter(o => o.value && o.value !== '-1' && o.value !== '0')
                .map(o => ({ value: o.value, text: o.text.trim() }));
        };

        const payload = {
            fto: {
                options: getOptions(ftoSelect),
                selected: ftoSelect ? ftoSelect.value : '-1',
                selectedText: ftoSelect && ftoSelect.selectedIndex >= 0
                    ? ftoSelect.options[ftoSelect.selectedIndex]?.text?.trim() : ''
            },
            reg: {
                options: getOptions(regSelect),
                selected: regSelect ? regSelect.value : '-1',
                selectedText: regSelect && regSelect.selectedIndex >= 0
                    ? regSelect.options[regSelect.selectedIndex]?.text?.trim() : ''
            },
            copilot: {
                options: getOptions(copilotSelect),
                selected: copilotSelect ? copilotSelect.value : '-1',
                selectedText: copilotSelect && copilotSelect.selectedIndex >= 0
                    ? copilotSelect.options[copilotSelect.selectedIndex]?.text?.trim() : ''
            }
        };

        if (State.shadowRoot) {
            const hudPicCb = State.shadowRoot.getElementById('hud-pic-checkbox');
            const picStatusEl = State.shadowRoot.getElementById('hud-pic-status');
            const egcaPIC = document.getElementById('pilotFuncPic');
            if (hudPicCb && egcaPIC) {
                if (picStatusEl) {
                    picStatusEl.textContent = egcaPIC.checked ? '✅ CHECKED' : '⬜ UNCHECKED';
                    picStatusEl.style.color = egcaPIC.checked ? '#10b981' : '#f59e0b';
                }
            }
        }

        console.log(`📡 Broadcast — fto:${payload.fto.options.length} reg:${payload.reg.options.length} pilot:${payload.copilot.options.length}`);

        window.__EGCA_DROPDOWN_SNAPSHOT__ = payload;
        syncHudFromPayload(payload);
    }

    // ==================== SYNC HUD FROM SNAPSHOT ====================
    function syncHudFromPayload(payload) {
        if (!State.shadowRoot) return;
        const sr = State.shadowRoot;

        const ftoStatusDisplay = sr.getElementById('ftoStatusDisplay');
        if (ftoStatusDisplay && payload.fto.selectedText) {
            const isAIX = payload.fto.selectedText.toLowerCase().includes('air india express');
            ftoStatusDisplay.textContent = isAIX
                ? '✅ ' + payload.fto.selectedText
                : payload.fto.selectedText || 'Not selected';
            ftoStatusDisplay.style.color = isAIX ? '#10b981' : '#f59e0b';
        }

        const hudReg = sr.getElementById('hud-reg-select');
        const regStatusDisplay = sr.getElementById('regStatusDisplay');
        if (hudReg && payload.reg.options.length > 0) {
            if (hudReg.options.length <= 1) {
                hudReg.innerHTML = '<option value="">-- Select Registration --</option>';
                payload.reg.options.forEach(opt => {
                    const o = document.createElement('option');
                    o.value = opt.value;
                    o.text = opt.text;
                    hudReg.appendChild(o);
                });
            }
            if (payload.reg.selected && payload.reg.selected !== '-1' && payload.reg.selected !== '0') {
                hudReg.value = payload.reg.selected;
                if (regStatusDisplay) {
                    regStatusDisplay.textContent = payload.reg.selectedText || 'Not selected';
                    regStatusDisplay.style.color = '#10b981';
                }
            } else if (regStatusDisplay && !regStatusDisplay.textContent.includes('✅')) {
                regStatusDisplay.textContent = 'Not selected';
                regStatusDisplay.style.color = '#f59e0b';
            }
        }

        const hudCopilot = sr.getElementById('hud-pilot-select');
        const pilotStatusDisplay = sr.getElementById('pilotStatusDisplay');
        if (hudCopilot) {
            if (payload.copilot.options.length > 0) {
                const currentVal = hudCopilot.value;
                hudCopilot.innerHTML = '<option value="">-- Select Student / Co-pilot --</option>';
                payload.copilot.options.forEach(opt => {
                    const o = document.createElement('option');
                    o.value = opt.value;
                    o.text = opt.text;
                    hudCopilot.appendChild(o);
                });
                if (currentVal) hudCopilot.value = currentVal;
            }

            if (payload.copilot.selected && payload.copilot.selected !== '-1' && payload.copilot.selected !== '0') {
                hudCopilot.value = payload.copilot.selected;
                if (pilotStatusDisplay) {
                    pilotStatusDisplay.textContent = payload.copilot.selectedText || 'Not selected';
                    pilotStatusDisplay.style.color = '#10b981';
                }
            } else {
                const syncIndicator = sr.getElementById('copilotSyncIndicator');
                if (syncIndicator && payload.copilot.options.length === 0) {
                    syncIndicator.textContent = '⏸️ Type name in EGCA field first';
                } else if (syncIndicator) {
                    syncIndicator.textContent = '✅ ' + payload.copilot.options.length + ' pilots loaded';
                    syncIndicator.style.color = '#10b981';
                }
                if (pilotStatusDisplay && !pilotStatusDisplay.textContent.includes('✅')) {
                    pilotStatusDisplay.textContent = 'Not selected';
                    pilotStatusDisplay.style.color = '#f59e0b';
                }
            }
        }
    }

    // ==================== SETUP HUD ↔ EGCA MIRRORS ====================
    function setupHudDropdownMirrors() {
        if (!State.shadowRoot) return;
        const sr = State.shadowRoot;

        const hudReg = sr.getElementById('hud-reg-select');
        const regStatusDisplay = sr.getElementById('regStatusDisplay');
        if (hudReg) {
            hudReg.addEventListener('change', async () => {
                const val = hudReg.value;
                const text = hudReg.options[hudReg.selectedIndex]?.text || '';
                if (val) {
                    await setChosenDropdown('aircraftRegMstId', val);
                    if (regStatusDisplay) {
                        regStatusDisplay.textContent = text;
                        regStatusDisplay.style.color = '#10b981';
                    }
                    console.log(`✅ HUD → EGCA Registration: ${text}`);
                }
            });
        }

        const hudCopilot = sr.getElementById('hud-pilot-select');
        const pilotStatusDisplay = sr.getElementById('pilotStatusDisplay');
        if (hudCopilot) {
            hudCopilot.addEventListener('change', async () => {
                const val = hudCopilot.value;
                const text = hudCopilot.options[hudCopilot.selectedIndex]?.text || '';
                if (val) {
                    const pilotSelect = document.getElementById('pilotInCommandIdCurrentEntry');
                    if (pilotSelect) {
                        pilotSelect.value = val;
                        pilotSelect.dispatchEvent(new Event('change', { bubbles: true }));
                        if (typeof jQuery !== 'undefined' && jQuery(pilotSelect).data('chosen')) {
                            jQuery(pilotSelect).trigger('chosen:updated');
                        }
                        const chosenInputs = document.querySelectorAll(
                            '#pilotInCommandIdCurrentEntry_chosen .chosen-search-input, ' +
                            'input[onkeyup*="pilotInCommandIdCurrentEntry"]'
                        );
                        chosenInputs.forEach(inp => {
                            inp.value = text;
                            inp.dispatchEvent(new Event('input', { bubbles: true }));
                        });
                    }
                    if (pilotStatusDisplay) {
                        pilotStatusDisplay.textContent = text;
                        pilotStatusDisplay.style.color = '#10b981';
                    }
                    console.log(`✅ HUD → EGCA Co-pilot/Student: ${text}`);
                }
            });
        }

        const hudPilotSearch = sr.getElementById('hud-pilot-search');
        if (hudPilotSearch) {
            let searchTimer = null;
            hudPilotSearch.addEventListener('input', () => {
                clearTimeout(searchTimer);
                const query = hudPilotSearch.value.trim();
                if (query.length < 2) return;

                searchTimer = setTimeout(async () => {
                    console.log(`🔍 HUD pilot search: "${query}"`);

                    if (typeof window.getPilotList === 'function') {
                        window.getPilotList(query, 'pilotInCommandIdCurrentEntry');
                    }

                    const egcaInput = document.querySelector('input[onkeyup*="pilotInCommandIdCurrentEntry"]');
                    if (egcaInput) {
                        egcaInput.value = query;
                        egcaInput.dispatchEvent(new Event('input', { bubbles: true }));
                        egcaInput.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: query.slice(-1) }));
                    }

                    const populateHudFromEgca = () => {
                        const copilotSelect = document.getElementById('pilotInCommandIdCurrentEntry');
                        if (!copilotSelect) return;
                        const opts = Array.from(copilotSelect.options)
                            .filter(o => o.value && o.value !== '-1' && o.value !== '0');
                        if (opts.length === 0) return;

                        const hudCopilot = sr.getElementById('hud-pilot-select');
                        if (!hudCopilot) return;

                        hudCopilot.innerHTML = '<option value="">-- Select pilot --</option>';
                        opts.forEach(o => {
                            const opt = document.createElement('option');
                            opt.value = o.value;
                            opt.text = o.text.trim();
                            hudCopilot.appendChild(opt);
                        });

                        const syncIndicator = sr.getElementById('copilotSyncIndicator');
                        if (syncIndicator) {
                            syncIndicator.textContent = `✅ ${opts.length} pilot(s) found`;
                            syncIndicator.style.color = '#10b981';
                        }
                        console.log(`✅ HUD pilot dropdown populated: ${opts.length} options`);
                    };

                    setTimeout(populateHudFromEgca, 700);
                    setTimeout(populateHudFromEgca, 1400);
                    setTimeout(populateHudFromEgca, 2500);

                    const copilotSelect = document.getElementById('pilotInCommandIdCurrentEntry');
                    if (copilotSelect) {
                        const mo = new MutationObserver(() => { populateHudFromEgca(); });
                        mo.observe(copilotSelect, { childList: true, subtree: true });
                        setTimeout(() => mo.disconnect(), 4000);
                    }
                }, 400);
            });
        }

        const egcaCopilotSelect = document.getElementById('pilotInCommandIdCurrentEntry');
        if (egcaCopilotSelect) {
            const mo = new MutationObserver(() => setTimeout(broadcastDropdowns, 100));
            mo.observe(egcaCopilotSelect, { childList: true });
        }

        // ── PIC toggle ──
        const picRow = sr.getElementById('hudPicRow');
        const picBoxEl = sr.getElementById('hud-pic-box');
        const picStatusEl = sr.getElementById('hud-pic-status');

        const _applyPicDisplay = (isOn) => {
            if (picBoxEl) {
                picBoxEl.textContent = isOn ? '☑' : '☐';
                picBoxEl.className = isOn ? 'hud-pic-box on' : 'hud-pic-box off';
            }
            if (picStatusEl) {
                picStatusEl.textContent = isOn ? '✅ CHECKED' : '⬜ UNCHECKED';
                picStatusEl.className = isOn ? 'pic-egca-status checked' : 'pic-egca-status unchecked';
            }
        };

        const _onPicClick = (e) => {
            e.stopPropagation();
            State.picEnabled = !State.picEnabled;
            _applyPicDisplay(State.picEnabled);
            const egcaPIC = document.getElementById('pilotFuncPic');
            if (egcaPIC) {
                egcaPIC.checked = State.picEnabled;
                egcaPIC.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
                egcaPIC.dispatchEvent(new Event('change', { bubbles: true }));
            }
            console.log('🧑‍✈️ HUD PIC toggled:', State.picEnabled);
        };

        if (picRow) picRow.addEventListener('click', _onPicClick);
        else if (picBoxEl) picBoxEl.addEventListener('click', _onPicClick);

        _applyPicDisplay(State.picEnabled);

        setInterval(() => {
            const egcaPIC = document.getElementById('pilotFuncPic');
            if (egcaPIC && picBoxEl) _applyPicDisplay(egcaPIC.checked);
        }, 500);

        console.log('✅ HUD ↔ EGCA mirrors set up (PIC wired via addEventListener)');
    }

    // ==================== WATCH EGCA DROPDOWNS ====================
    function watchEGCADropdowns() {
        const fto = document.getElementById('ftoId');
        const reg = document.getElementById('aircraftRegMstId');
        const copilot = document.getElementById('pilotInCommandIdCurrentEntry');

        [fto, reg, copilot].forEach(el => {
            if (el) el.addEventListener('change', broadcastDropdowns);
        });

        if (typeof jQuery !== 'undefined') {
            jQuery(document).on('chosen:updated', broadcastDropdowns);
        }
    }

    // ==================== AUTO-SELECT FTO ====================
    function autoSelectFTO() {
        const ftoSelect = document.getElementById('ftoId');
        if (!ftoSelect) return;

        for (const option of ftoSelect.options) {
            if (option.value === '1002' || option.text.includes('Air India Express')) {
                ftoSelect.value = '1002';
                ftoSelect.dispatchEvent(new Event('change', { bubbles: true }));
                console.log(`✅ Auto-selected FTO: ${option.text} (value=${option.value})`);
                highlightField(ftoSelect, '#10b981');
                setTimeout(broadcastDropdowns, 500);
                break;
            }
        }
    }

    // ==================== SET VERIFICATION ====================
    const setVerification = async () => {
        console.log("🔐 Setting verification details...");
        const actions = [];

        try {
            const roleSelect = getField('verifiedByRole');
            if (roleSelect) {
                const roleSet = await setChosenDropdown('verifiedById', VERIFICATION.verifierRoleId);
                if (roleSet) {
                    actions.push('✓ Verification Role: eLog Book Verifier');
                    highlightField(roleSelect, '#f59e0b');
                }
                await sleep(300);
            }

            const nameSelect = getField('verifiedByName');
            if (nameSelect) {
                let nameSet = false;
                for (const option of nameSelect.options) {
                    if (option.value === VERIFICATION.verifierNameId) {
                        nameSet = await setChosenDropdown('verifyPersonName', VERIFICATION.verifierNameId);
                        break;
                    }
                }
                if (!nameSet) {
                    for (const option of nameSelect.options) {
                        if (option.text.includes(VERIFICATION.fallbackVerifierName)) {
                            nameSet = await setChosenDropdown('verifyPersonName', option.value);
                            break;
                        }
                    }
                }
                if (nameSet) {
                    actions.push('✓ Verifier Name: Santhosh Sivan');
                    highlightField(nameSelect, '#f59e0b');
                }
                await sleep(300);
            }

            const verificationCheckbox = getField('verificationStatus');
            if (verificationCheckbox) {
                verificationCheckbox.checked = true;
                verificationCheckbox.dispatchEvent(new Event('change', { bubbles: true }));
                verificationCheckbox.dispatchEvent(new Event('click', { bubbles: true }));
                highlightField(verificationCheckbox, '#10b981');
                actions.push('✓ Verification Status: Verified');
                await sleep(200);
            }

            return actions;
        } catch (error) {
            console.error("❌ Error setting verification:", error);
            actions.push('⚠️ Verification setup had issues');
            return actions;
        }
    };

    // ==================== UPDATE HUD DISPLAY ====================
    const updateHUD = (flights, currentIndex = -1, actions = []) => {
        if (!State.shadowRoot) return;
        const sr = State.shadowRoot;

        const flightList = sr.getElementById('flightList');
        const flightCount = sr.getElementById('flightCount');
        const uploadText = sr.getElementById('uploadText');
        const startBtn = sr.getElementById('startBatchBtn');

        if (!flightList) return;

        if (flightCount) flightCount.innerText = flights.length;
        if (uploadText) uploadText.innerText = `✅ ${flights.length} FLIGHTS LOADED`;

        let html = '';
        flights.forEach((flight, index) => {
            const isCurrent = index === currentIndex;
            const isCompleted = index < currentIndex;
            html += `
                <div class="flight-item ${isCurrent ? 'current' : ''} ${isCompleted ? 'completed' : ''}"
                     data-index="${index}"
                     style="border-left: ${isCurrent ? '4px solid #10b981' : isCompleted ? '4px solid #64748b' : '4px solid #38bdf8'};
                            opacity: ${isCompleted ? '0.6' : '1'};">
                    <div class="flight-info">
                        <div class="flight-number" style="color: ${isCurrent ? '#10b981' : isCompleted ? '#64748b' : '#38bdf8'}">
                            ${flight.flightNumber}
                            ${isCurrent ? ' ⏳' : ''}${isCompleted ? ' ✓' : ''}
                        </div>
                        <div class="flight-route">${flight.departure} → ${flight.arrival}</div>
                        <div class="flight-time">${flight.depTime} - ${flight.arrTime}</div>
                    </div>
                    ${!isCompleted && !isCurrent ?
                        `<button class="inject-btn" data-index="${index}">INJECT</button>` :
                        isCurrent ? '<span style="color:#10b981; font-size:11px;">▶ IN PROGRESS</span>' : ''}
                </div>`;
        });
        flightList.innerHTML = html;

        flightList.querySelectorAll('.inject-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const index = btn.dataset.index;
                const flight = flights[index];
                btn.disabled = true;
                btn.innerText = '...';
                await fillSingleFlight(flight);
                btn.disabled = false;
                btn.innerText = 'INJECT';
            });
        });

        if (startBtn) startBtn.onclick = () => startBatch(flights);

        const abortBtn = sr.getElementById('abortMissionBtn');
        if (abortBtn) {
            abortBtn.onclick = () => {
                if (confirm('Abort current batch?')) {
                    State.isProcessing = false;
                    updateHUD(flights);
                }
            };
        }

        if (currentIndex >= 0 && flights[currentIndex]) {
            updateCurrentFlightDisplay(flights[currentIndex], currentIndex, flights.length, actions);
        }
    };

    // ==================== UPDATE CURRENT FLIGHT DISPLAY ====================
    const updateCurrentFlightDisplay = (flight, index, total, actions) => {
        if (!State.shadowRoot) return;
        const sr = State.shadowRoot;

        const set = (id, val) => { const el = sr.getElementById(id); if (el) el.innerText = val; };
        set('flightStatus', `FLIGHT ${index+1}/${total}`);
        set('displayFlightNumber', flight.flightNumber);
        set('displayRoute', `${flight.departure} → ${flight.arrival}`);
        set('displayTimes', `${flight.depTime} - ${flight.arrTime}`);
        set('displayOperator', 'Air India Express');

        const today = getTodayDate();
        const duration = calculateDuration(flight.depTime, flight.arrTime);
        set('displayDate', today);
        set('displayDuration', duration);

        const percent = Math.round(((index + 1) / total) * 100);
        const progressFill = sr.getElementById('progressFill');
        const progressPercent = sr.getElementById('progressPercent');
        if (progressFill) progressFill.style.width = `${percent}%`;
        if (progressPercent) progressPercent.innerText = `${percent}%`;

        const actionLog = sr.getElementById('actionLog');
        if (actionLog) {
            actionLog.innerHTML = actions.map(a =>
                `<div class="log-entry success" style="color: #10b981; padding: 2px 0;">${a}</div>`
            ).join('');
        }

        const instructionBox = sr.getElementById('instructionBox');
        if (instructionBox) {
            instructionBox.innerHTML = `
                <div style="color: #f59e0b; font-size: 12px; font-weight: bold; margin-bottom: 8px;">⚠️ YOUR ACTION REQUIRED</div>
                <div style="color: #94a3b8; font-size: 11px; margin: 5px 0;">→ Verify flight data on RIGHT side</div>
                <div style="color: #94a3b8; font-size: 11px; margin: 5px 0;">→ Select Registration &amp; Co-pilot from HUD above</div>
                <div style="color: #94a3b8; font-size: 11px; margin: 5px 0;">→ Click ADD button (green glow)</div>
                <div style="color: #10b981; font-size: 11px; margin: 5px 0;">→ Verification will auto-set after ADD</div>
                <div style="color: #f59e0b; font-size: 10px; margin-top: 8px;">Flight ${index+1} of ${total} ready</div>
            `;
        }
    };

    // ==================== FILL SINGLE FLIGHT ====================
    async function fillSingleFlight(flight) {
        console.log(`✈️ Filling flight: ${flight.flightNumber}`);
        const actions = [];

        const ftoSelect = getField('ftoOperator');
        if (ftoSelect) {
            for (const option of ftoSelect.options) {
                if (option.value === '1002' || option.text.includes('Air India Express')) {
                    ftoSelect.value = '1002';
                    ftoSelect.dispatchEvent(new Event('change', { bubbles: true }));
                    highlightField(ftoSelect);
                    actions.push('✓ Operator: Air India Express');
                    break;
                }
            }
            await sleep(300);
        }

        const commercial = getField('purposeCommercial');
        if (commercial) {
            commercial.click();
            highlightField(commercial);
            actions.push('✓ Purpose: Commercial');
            await sleep(200);
        }

        const exerciseSelect = getField('exerciseType');
        if (exerciseSelect) {
            for (const option of exerciseSelect.options) {
                if (option.text.includes('General/Line Flying')) {
                    exerciseSelect.value = option.value;
                    exerciseSelect.dispatchEvent(new Event('change', { bubbles: true }));
                    highlightField(exerciseSelect);
                    actions.push('✓ Exercise: General/Line Flying');
                    break;
                }
            }
            await sleep(200);
        }

        const depICAO = getICAO(flight.departure);
        const depSuccess = await fillAirport('departure', depICAO, flight.departure);
        actions.push(depSuccess ? `✓ Dep: ${flight.departure}→${depICAO}` : `⚠️ Dep not found: ${flight.departure}`);
        await sleep(500);

        const arrICAO = getICAO(flight.arrival);
        const arrSuccess = await fillAirport('arrival', arrICAO, flight.arrival);
        actions.push(arrSuccess ? `✓ Arr: ${flight.arrival}→${arrICAO}` : `⚠️ Arr not found: ${flight.arrival}`);
        await sleep(500);

        const depDate = getField('departureDate');
        if (depDate) {
            depDate.value = getTodayDate();
            depDate.dispatchEvent(new Event('change', { bubbles: true }));
            depDate.dispatchEvent(new Event('blur',   { bubbles: true }));
            highlightField(depDate);
            actions.push('✓ Date set');
            await sleep(200);
        }

        const depTime = getField('departureTime');
        if (depTime) {
            depTime.value = flight.depTime;
            depTime.dispatchEvent(new Event('input',  { bubbles: true }));
            depTime.dispatchEvent(new Event('change', { bubbles: true }));
            depTime.dispatchEvent(new Event('blur',   { bubbles: true }));
            highlightField(depTime);
            actions.push(`✓ Dep time: ${flight.depTime}`);
            await sleep(200);
        }

        const arrDate = getField('arrivalDate');
        if (arrDate) {
            arrDate.value = getTodayDate();
            arrDate.dispatchEvent(new Event('change', { bubbles: true }));
            arrDate.dispatchEvent(new Event('blur',   { bubbles: true }));
            highlightField(arrDate);
            await sleep(200);
        }

        const arrTime = getField('arrivalTime');
        if (arrTime) {
            arrTime.value = flight.arrTime;
            arrTime.dispatchEvent(new Event('input',  { bubbles: true }));
            arrTime.dispatchEvent(new Event('change', { bubbles: true }));
            arrTime.dispatchEvent(new Event('blur',   { bubbles: true }));
            highlightField(arrTime);
            actions.push(`✓ Arr time: ${flight.arrTime}`);
            await sleep(200);
        }

        const landings = getField('numberOfLandings');
        if (landings) {
            landings.value = '1';
            landings.dispatchEvent(new Event('input',  { bubbles: true }));
            landings.dispatchEvent(new Event('change', { bubbles: true }));
            highlightField(landings);
            await sleep(200);
        }

        const actualInst = getField('farInstrumentActual');
        if (actualInst) {
            actualInst.click();
            highlightField(actualInst);
            actions.push('✓ Actual Instrument');
            await sleep(200);
        }

        const duration = calculateDuration(flight.depTime, flight.arrTime);
        const [dh, dm] = duration.split(':').map(Number);
        const actualMins = Math.max(0, dh * 60 + dm - 10);
        const actualTime = `${String(Math.floor(actualMins/60)).padStart(2,'0')}:${String(actualMins%60).padStart(2,'0')}`;
        const actualTimeField = getField('farInstrumentActualTime');
        if (actualTimeField) {
            actualTimeField.value = actualTime;
            actualTimeField.dispatchEvent(new Event('input',  { bubbles: true }));
            actualTimeField.dispatchEvent(new Event('change', { bubbles: true }));
            actualTimeField.dispatchEvent(new Event('blur',   { bubbles: true }));
            highlightField(actualTimeField);
            actions.push(`✓ Actual inst time: ${actualTime}`);
        }

        // ── Day / Night / Both — computed from actual dep+arr times ──
        // DGCA rule: Day = 06:00–18:00 local. Night = outside that window.
        // Both = flight spans the boundary (one time is day, other is night).
        const classifyFlightTime = (dep, arr) => {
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

        const ftClass = classifyFlightTime(flight.depTime, flight.arrTime);
        const ftFieldId = ftClass === 'day'   ? 'flightTimeDay'
                        : ftClass === 'night' ? 'flightTimeNight'
                        :                       'flightTimeBoth';
        const ftLabel   = ftClass === 'day'   ? 'Day'
                        : ftClass === 'night' ? 'Night'
                        :                       'Day + Night';

        console.log(`🌞 Flight time class: ${ftLabel} (dep=${flight.depTime} arr=${flight.arrTime})`);

        const ftField = getField(ftFieldId);
        if (ftField) {
            // EGCA radios use onclick="setTotalTimeDuration(...)" — must call it directly
            ftField.checked = true;
            // 1. Call EGCA's own onclick handler explicitly
            if (typeof window.setTotalTimeDuration === 'function') {
                window.setTotalTimeDuration('departuretime', 'arrivaltime');
            }
            // 2. Also fire events for any other listeners
            ftField.dispatchEvent(new MouseEvent('click',  { bubbles: true, cancelable: true, view: window }));
            ftField.dispatchEvent(new Event('change', { bubbles: true }));
            highlightField(ftField);
            actions.push(`✓ Flight time: ${ftLabel}`);
            await sleep(300);
            console.log(`🌞 Flight time verify: checked=${ftField.checked} id=${ftField.id}`);
        } else {
            console.warn(`⚠️ Flight time field not found: ${ftFieldId} (mapped from ${ftClass})`);
        }

        const picWanted = State.picEnabled;
        const pilotPIC = document.getElementById('pilotFuncPic');
        if (pilotPIC) {
            pilotPIC.checked = picWanted;
            pilotPIC.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
            pilotPIC.dispatchEvent(new Event('change', { bubbles: true }));
            await sleep(400);
            highlightField(pilotPIC);
            actions.push(picWanted ? '✓ PIC: ✅ CHECKED' : '✓ PIC: ⬜ UNCHECKED');
            console.log(`🧑‍✈️ PIC applied: wanted=${picWanted} egca.checked=${pilotPIC.checked} State.picEnabled=${State.picEnabled}`);
        }

        console.log(`✅ Flight ${flight.flightNumber} filled. Actions:`, actions);
        return actions;
    }

    // ==================== START BATCH ====================
    async function startBatch(flights) {
        if (State.isProcessing) return;
        State.isProcessing = true;
        State.flightsQueue = flights;

        const startBtn = State.shadowRoot && State.shadowRoot.getElementById('startBatchBtn');
        if (startBtn) {
            startBtn.disabled = true;
            startBtn.innerText = '⏳ PROCESSING...';
            startBtn.style.background = '#f59e0b';
        }

        for (let i = 0; i < flights.length; i++) {
            State.currentIndex = i;
            const flight = flights[i];
            const actions = await fillSingleFlight(flight);
            updateHUD(flights, i, actions);

            console.log(`⏳ Flight ${i+1}/${flights.length} — Waiting for ADD click...`);

            await new Promise(resolve => {
                const addBtn = document.getElementById('btnAddAppTrnElbLndgTkOffDtl');
                if (addBtn) {
                    addBtn.style.outline = '3px solid #10b981';
                    addBtn.style.outlineOffset = '2px';
                    addBtn.style.boxShadow = '0 0 20px #10b981';

                    const handler = async () => {
                        addBtn.removeEventListener('click', handler);
                        addBtn.style.outline = '';
                        addBtn.style.boxShadow = '';

                        console.log("🔐 ADD clicked — Setting verification...");
                        const verificationActions = await setVerification();
                        actions.push(...verificationActions);
                        updateHUD(flights, i, actions);

                        const roleField = getField('verifiedByRole');
                        const nameField = getField('verifiedByName');
                        const checkField = getField('verificationStatus');
                        if (roleField) highlightField(roleField, '#f59e0b', true);
                        if (nameField) highlightField(nameField, '#f59e0b', true);
                        if (checkField) highlightField(checkField, '#10b981', true);

                        if (State.shadowRoot) {
                            const instructionBox = State.shadowRoot.getElementById('instructionBox');
                            if (instructionBox) {
                                instructionBox.innerHTML = `
                                    <div style="color: #10b981; font-size: 12px; font-weight: bold;">✅ VERIFICATION COMPLETE</div>
                                    <div style="color: #fff; font-size: 11px; margin: 5px 0;">→ eLog Book Verifier: Santhosh Sivan</div>
                                    <div style="color: #fff; font-size: 11px; margin: 5px 0;">→ Verification Status: CHECKED</div>
                                    <div style="color: #f59e0b; font-size: 11px; margin: 5px 0;">→ Ready for next flight</div>
                                `;
                            }
                        }
                        setTimeout(resolve, 800);
                    };
                    addBtn.addEventListener('click', handler);
                } else {
                    console.log('❌ ADD button not found!');
                    setTimeout(resolve, 1000);
                }
            });
        }

        const submitBtn = document.getElementById('btnAddSubmit');
        if (submitBtn) {
            submitBtn.style.outline = '3px solid #f59e0b';
            submitBtn.style.outlineOffset = '2px';
            submitBtn.style.boxShadow = '0 0 30px #f59e0b';
        }

        if (State.shadowRoot) {
            const instructionBox = State.shadowRoot.getElementById('instructionBox');
            if (instructionBox) {
                instructionBox.innerHTML = `
                    <div style="color: #10b981; font-size: 14px; font-weight: bold;">✅ ALL FLIGHTS COMPLETE!</div>
                    <div style="color: #f59e0b; font-size: 12px; margin: 10px 0;">→ Click ORANGE SUBMIT button</div>
                    <div style="color: #94a3b8; font-size: 11px;">All flights processed with verification</div>
                `;
            }
        }

        if (startBtn) {
            startBtn.disabled = false;
            startBtn.innerText = '✅ BATCH COMPLETE';
            startBtn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
            setTimeout(() => { startBtn.innerText = '🚀 START BATCH'; }, 3000);
        }

        updateHUD(flights);
        State.isProcessing = false;
    }

    // ==================== PDF PARSING ====================
    async function parsePDF(file) {
        console.log("📄 Parsing PDF...");
        const buffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
        let fullText = "";

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            fullText += content.items.map(item => item.str).join(" ") + "\n";
        }

        const flights = [];
        const pattern = /(IX\s?\d{3,4})[^\d]*(\d{2}[:.]?\d{2})[-\s]+(\d{2}[:.]?\d{2})[^\w]*([A-Z]{3})\s?[-/]?\s?([A-Z]{3})/gi;
        let match;
        while ((match = pattern.exec(fullText)) !== null) {
            flights.push({
                flightNumber: match[1].replace(/\s/g, ''),
                depTime: match[2].replace('.', ':'),
                arrTime: match[3].replace('.', ':'),
                departure: match[4],
                arrival: match[5]
            });
        }

        console.log(`✅ Found ${flights.length} flights`);
        return flights;
    }

    // ==================== SETUP DROP ZONE ====================
    const setupDropZone = () => {
        console.log("📋 Setting up drop zone...");

        const root = document.getElementById('egca-pro-root');
        if (!root) { console.log("❌ Root not found"); return false; }

        State.shadowRoot = root.shadowRoot;
        if (!State.shadowRoot) { console.log("❌ Shadow root not found"); return false; }

        const sr = State.shadowRoot;
        const dropZone = sr.getElementById('dropZone');
        const fileInput = sr.getElementById('pdfUplink');
        const uploadText = sr.getElementById('uploadText');
        const manualLink = sr.getElementById('manualUpload');

        if (!dropZone || !fileInput) { console.log("❌ Drop zone elements not found"); return false; }

        console.log("✅ Drop zone found");

        dropZone.addEventListener('click', (e) => {
            if (e.target !== manualLink) fileInput.click();
        });

        if (manualLink) {
            manualLink.addEventListener('click', (e) => {
                e.stopPropagation();
                fileInput.click();
            });
        }

        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.style.background = 'rgba(56, 189, 248, 0.15)';
        });
        dropZone.addEventListener('dragleave', () => { dropZone.style.background = ''; });
        dropZone.addEventListener('drop', async (e) => {
            e.preventDefault();
            dropZone.style.background = '';
            const file = e.dataTransfer.files[0];
            if (file?.type === 'application/pdf') {
                if (uploadText) uploadText.innerText = '📄 PARSING...';
                const flights = await parsePDF(file);
                State.flightsQueue = flights;
                updateHUD(flights);
            }
        });

        fileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file) {
                if (uploadText) uploadText.innerText = '📄 PARSING...';
                const flights = await parsePDF(file);
                State.flightsQueue = flights;
                updateHUD(flights);
            }
        });

        if (window.__EGCA_DROPDOWN_SNAPSHOT__) {
            setTimeout(() => syncHudFromPayload(window.__EGCA_DROPDOWN_SNAPSHOT__), 300);
        }

        setTimeout(setupHudDropdownMirrors, 500);
        setTimeout(setupEgcaButtons, 800);

        return true;
    };

    // ==================== EGCA FIELD SNAPSHOT ====================
    // Captures ALL fields that automation fills — what pilot sees in the review table
    function snapshotEGCAFields() {

        // Sentinel values that mean "nothing selected" — never show these
        const BAD_VALS = new Set(['-1', '0', '', 'null', 'undefined', '-1.0']);
        const BAD_TEXT = ['select', 'choose', '-- ', 'please select', '---'];
        const isBadText = t => !t || BAD_TEXT.some(b => t.toLowerCase().startsWith(b));
        const isBadVal  = v => !v || BAD_VALS.has(String(v).trim());

        // ── For a SELECT: get the display text of the currently selected option ──
        const getSelectText = (id) => {
            const el = document.getElementById(id);
            if (!el || el.tagName !== 'SELECT') return null;
            const val = el.value;
            if (isBadVal(val)) return null;
            // Find option matching current value
            const opt = Array.from(el.options).find(o => o.value === val);
            if (!opt) return null;
            const t = opt.text.trim();
            return isBadText(t) ? null : t;
        };

        // ── For plain input/textarea: get value (not for SELECTs) ──
        const getRaw = (id) => {
            const el = document.getElementById(id);
            if (!el || el.tagName === 'SELECT') return null;
            // For checkboxes/radios, return checked state
            if (el.type === 'checkbox' || el.type === 'radio') return el.checked ? 'Yes ✓' : null;
            const v = (el.value || '').trim();
            if (isBadVal(v)) return null;
            return v || null;
        };

        // ── Scan page for input by partial ID match (catches EGCA ID casing variations) ──
        const scanInput = (partialId) => {
            const lower = partialId.toLowerCase();
            const inputs = document.querySelectorAll('input[id], select[id], textarea[id]');
            for (const el of inputs) {
                if (el.id.toLowerCase() === lower) {
                    if (el.tagName === 'SELECT') return getSelectText(el.id);
                    if (el.type === 'checkbox' || el.type === 'radio') return el.checked ? 'Yes ✓' : null;
                    const v = (el.value || '').trim();
                    if (!isBadVal(v)) return v;
                }
            }
            return null;
        };

        // ── chosen.js / SELECT: get the display TEXT of the currently selected option ──
        // PRIMARY: match option text to current .value (works whether chosen.js has updated or not)
        // FALLBACK: read the chosen.js visible span
        const getChosen = (id) => {
            const el = document.getElementById(id);
            if (!el || el.tagName !== 'SELECT') return null;

            const val = el.value;
            if (isBadVal(val)) return null;

            // Find option matching current value and return its TEXT
            const opt = Array.from(el.options).find(o => o.value === val);
            if (opt) {
                const t = opt.text.trim();
                if (!isBadText(t)) return t;
            }

            // Last resort: chosen.js span
            const span = document.querySelector('#' + id + '_chosen .chosen-single span');
            if (span) {
                const t = span.textContent.trim();
                if (!isBadText(t)) return t;
            }
            return null;
        };

        // ── Try a SELECT or input field ──
        const getField = (id) => {
            const el = document.getElementById(id);
            if (!el) return null;
            if (el.tagName === 'SELECT') return getSelectText(id);
            return getRaw(id);
        };

        // ── Try multiple IDs, return first hit ──
        const tryIds = (...ids) => {
            for (const id of ids) {
                const v = getField(id) || getChosen(id);
                if (v) return v;
            }
            return null;
        };

        // ── Checkbox: checked → 'Yes ✓', unchecked → null ──
        const getCB = (id) => {
            const el = document.getElementById(id);
            return (el && el.checked) ? 'Yes ✓' : null;
        };

        // ── Radio group: return label of first checked radio ──
        const getRadio = (...ids) => {
            for (const id of ids) {
                const el = document.getElementById(id);
                if (el && el.checked) {
                    const lbl = document.querySelector('label[for="' + id + '"]');
                    return lbl ? lbl.textContent.trim() : 'Yes';
                }
            }
            return null;
        };

        return [
            // ── OPERATOR / AIRCRAFT ──
            { l: 'FTO / Operator',              v: getChosen('ftoId') },
            { l: 'Registration',                 v: getChosen('aircraftRegMstId') },
            { l: 'Aircraft Type',                v: getChosen('aircraftTypeId') || getField('aircraftTypeId') },

            // ── PILOT FUNCTION ──
            { l: 'PIC (Pilot in Command)',       v: getCB('pilotFuncPic') },
            { l: 'Co-Pilot',                     v: getCB('pilotFuncCoPilot') },
            { l: 'Instructor',                   v: getCB('pilotFuncInstructor') },
            { l: 'Dual',                         v: getCB('pilotFuncDual') },
            { l: 'Student / Examiner Name',      v: getRaw('otherPilotOrExaminer') },
            { l: 'Student License No.',          v: getRaw('picLicenseNo') },
            { l: 'Co-pilot / Student',           v: getChosen('pilotInCommandIdCurrentEntry') },

            // ── FLIGHT PURPOSE ──
            { l: 'Purpose', v: (() => {
                // Try exact IDs first
                const r = getRadio('flyTrainingTestNormalIdTraining','flyTrainingTestNormalIdTest','flyTrainingTestNormalIdNormal');
                if (r) return r;
                // Automation sets Commercial which implies Normal/Line flying — infer from Commercial
                // Also scan every radio on page for one that's checked and related to purpose
                for (const el of document.querySelectorAll('input[type="radio"]:checked')) {
                    const idN = (el.id + el.name).toLowerCase();
                    if (idN.includes('flytraining') || idN.includes('flynormal') || idN.includes('flytest') || idN.includes('trainingtest')) {
                        const lbl = document.querySelector('label[for="'+el.id+'"]');
                        return lbl ? lbl.textContent.trim() : 'Yes';
                    }
                }
                // Fallback: if Commercial is set, this is a Normal/Line flight
                if (getCB('flyCommercialId') || document.getElementById('flyCommercialId')?.checked) return 'Normal (Commercial)';
                return null;
            })() },
            { l: 'Commercial / Non-Commercial', v: (() => {
                if (getCB('flyCommercialId'))    return 'Commercial ✓';
                if (getCB('flyNonCommercialId')) return 'Non-Commercial';
                return null;
            })() },
            // Exercise Type — EGCA stores an option VALUE like "5006000202"; read the option TEXT
            { l: 'Exercise Type',                v: getChosen('exerciseTypeId') || getField('exerciseTypeId') },

            // ── ROUTE — chosen.js dropdowns: read option text by current .value ──
            { l: 'Departure Aerodrome',          v: getChosen('tkoffAerodrome') || getField('tkoffAerodrome') },
            { l: 'Arrival Aerodrome',            v: getChosen('lndgAerodrome')  || getField('lndgAerodrome') },

            // ── DATES & TIMES ──
            // scanInput does case-insensitive match — covers departuredate / departureDate / etc.
            { l: 'Departure Date',  v: scanInput('departuredate') },
            { l: 'Departure Time',  v: scanInput('departuretime') },
            { l: 'Arrival Date',    v: scanInput('arrivaldate') },
            { l: 'Arrival Time',    v: scanInput('arrivaltime') },
            { l: 'No. of Landings', v: scanInput('numberOfLandings') },

            // ── FLIGHT TIME ──
            { l: 'Flight Time', v: (() => {
                if (getCB('flyTimeIdDay'))   return 'Day';
                if (getCB('flyTimeIdNight')) return 'Night';
                if (getCB('flyTimeIdBoth'))  return 'Day + Night';
                return getRadio('flyTimeIdDay','flyTimeIdNight','flyTimeIdBoth');
            })() },

            // ── INSTRUMENT ──
            { l: 'Actual Instrument',       v: getCB('farInstrumentActual') },
            { l: 'Actual Instrument Time',  v: scanInput('farInstrumentActualTime') },
            { l: 'Simulated Instrument',    v: getCB('farInstrumentSimulated') },
            { l: 'Simulated Inst. Time',    v: scanInput('farInstrumentSimulatedTime') },

            // ── VERIFICATION — chosen.js, read option text NOT raw value ──
            { l: 'Verifier Role',           v: getChosen('verifiedById') },
            { l: 'Verifier Name',           v: getChosen('verifyPersonName') },
            { l: 'Undertaken (Checkbox)',   v: getCB('verificationStatus') },
        ];
    }

    // ==================== HUD WIRING (ADD btn + review table) ====================
    const setupEgcaButtons = () => {
        if (!State.shadowRoot) return false;
        const sr = State.shadowRoot;
        const srEl = id => sr.getElementById(id);

        // ── Render review table — accepts pre-computed fields or snapshots fresh ──
        const renderReview = (fields) => {
            if (!fields) fields = snapshotEGCAFields();

            const empty   = srEl('reviewEmpty');
            const wrap    = srEl('reviewTableWrap');
            const tbody   = srEl('reviewTableBody');
            const panel   = srEl('reviewPanel');
            const submitB = srEl('egcaSubmitBtn');

            if (!tbody) return;

            tbody.innerHTML = fields.map(f =>
                '<tr>' +
                '<td class="rv-label">' + f.l + '</td>' +
                '<td class="rv-val ' + (f.v ? 'set' : 'empty') + '">' + (f.v || '—') + '</td>' +
                '<td class="rv-tick ' + (f.v ? '' : 'miss') + '">' + (f.v ? '✓' : '·') + '</td>' +
                '</tr>'
            ).join('');

            if (empty)   empty.style.display   = 'none';
            if (wrap)    wrap.style.display     = 'block';
            if (panel)   panel.classList.add('open');
            if (submitB) submitB.disabled       = false;  // enable submit after review

            // Sync verifier name in the verify strip
            const vrDisp   = srEl('vrNameDisplay');
            const verField = fields.find(f => f.l === 'Verifier Name');
            if (vrDisp && verField && verField.v) vrDisp.textContent = verField.v;

            const filledCount = fields.filter(f => f.v).length;
            console.log(`✅ Review table — ${filledCount}/${fields.length} fields filled`);
        };

        // ── ADD button ──
        const addBtn = srEl('egcaAddBtn');
        if (addBtn && !addBtn._wired) {
            addBtn._wired = true;
            addBtn.addEventListener('click', async () => {
                const portalAdd = document.getElementById('btnAddAppTrnElbLndgTkOffDtl');
                if (!portalAdd) { console.warn('⚠️ EGCA ADD btn not found'); return; }

                // ╔══════════════════════════════════════════════════════╗
                // ║  SNAPSHOT MUST HAPPEN BEFORE ADD — EGCA clears the  ║
                // ║  form immediately after fnAddAppTrnElbLndgTakeOffDtl ║
                // ╚══════════════════════════════════════════════════════╝
                console.log('📸 Capturing field snapshot BEFORE ADD fires...');
                const preSnapshot = snapshotEGCAFields();
                console.log('📸 Pre-ADD snapshot captured:', preSnapshot.filter(f => f.v).length, 'filled fields');

                addBtn.classList.add('busy');
                addBtn.textContent = '⏳  Adding to EGCA…';
                addBtn.disabled = true;

                // Fire EGCA's own ADD function (this clears the form after adding the row)
                if (typeof window.fnAddAppTrnElbLndgTakeOffDtl === 'function') {
                    window.fnAddAppTrnElbLndgTakeOffDtl(portalAdd);
                } else {
                    portalAdd.click();
                }

                // Wait for EGCA to process the ADD, then set verification on the fresh form
                addBtn.textContent = '⏳  Setting verification…';
                await new Promise(r => setTimeout(r, 800));
                await setVerification();

                // Now snapshot the verification fields (set AFTER ADD on the fresh form)
                const postSnapshot = snapshotEGCAFields();

                // Merge: use pre-ADD values for flight data, post-ADD for verification
                const mergedSnapshot = preSnapshot.map(preField => {
                    // For verification fields, prefer the post-ADD snapshot (freshly set)
                    const verificationFields = ['Verifier Role', 'Verifier Name', 'Undertaken (Checkbox)'];
                    if (verificationFields.includes(preField.l)) {
                        const postField = postSnapshot.find(f => f.l === preField.l);
                        return postField && postField.v ? postField : preField;
                    }
                    return preField;
                });

                addBtn.textContent = '⏳  Building review…';
                await new Promise(r => setTimeout(r, 200));

                renderReview(mergedSnapshot);

                addBtn.classList.remove('busy');
                addBtn.textContent = '✚  ADD ENTRY TO EGCA PORTAL';
                addBtn.disabled = false;

                const actionLog = srEl('actionLog');
                if (actionLog) {
                    const entry = document.createElement('div');
                    entry.className = 'log-entry success';
                    entry.textContent = '✓ Entry added — ' + mergedSnapshot.filter(f => f.v).length + ' fields reviewed';
                    actionLog.prepend(entry);
                }

                console.log('✅ ADD + review complete —', mergedSnapshot.filter(f => f.v).length, '/', mergedSnapshot.length, 'fields filled');
            });
            console.log('✅ egcaAddBtn wired');
        }

        // ── SUBMIT button ──
        const submitBtn = srEl('egcaSubmitBtn');
        if (submitBtn && !submitBtn._wired) {
            submitBtn._wired = true;
            submitBtn.addEventListener('click', () => {
                const portalSubmit = document.getElementById('btnAddSubmit');
                if (!portalSubmit) { console.warn('⚠️ EGCA Submit not found'); return; }
                submitBtn.disabled = true;
                submitBtn.textContent = '⏳  Submitting…';
                portalSubmit.click();
                setTimeout(() => {
                    submitBtn.textContent = '✅  Submitted!';
                    const panel = srEl('reviewPanel');
                    const empty = srEl('reviewEmpty');
                    const wrap  = srEl('reviewTableWrap');
                    setTimeout(() => {
                        submitBtn.textContent = '🚀  SUBMIT TO EGCA PORTAL';
                        submitBtn.disabled = true;   // re-disable until next ADD
                        if (panel) panel.classList.remove('open');
                        if (empty) empty.style.display = 'block';
                        if (wrap)  wrap.style.display  = 'none';
                    }, 3000);
                }, 1200);
            });
            console.log('✅ egcaSubmitBtn wired');
        }

        return true;
    };

    // ==================== BROADCASTER (periodic) ====================
    let _prevRegCount = 0;
    let _prevPilotCount = 0;

    function runBroadcaster() {
        const regSelect = document.getElementById('aircraftRegMstId');
        const pilotSelect = document.getElementById('pilotInCommandIdCurrentEntry');

        const regCount = regSelect ? regSelect.options.length : 0;
        const pilotCount = pilotSelect ? pilotSelect.options.length : 0;

        if (regCount !== _prevRegCount || pilotCount !== _prevPilotCount) {
            _prevRegCount = regCount;
            _prevPilotCount = pilotCount;
            broadcastDropdowns();
        }
    }

    // ==================== INITIALIZATION ====================
    function initialize() {
        console.log("🚀 Initializing...");

        setTimeout(autoSelectFTO, 1500);
        setTimeout(autoSelectFTO, 3000);

        setTimeout(watchEGCADropdowns, 2000);

        setInterval(runBroadcaster, 1000);
        setInterval(broadcastDropdowns, 2000);

        [1000, 2000, 3000, 5000].forEach(delay => {
            setTimeout(() => {
                if (window.location.href.includes("fillElogbook")) {
                    setupDropZone();
                }
            }, delay);
        });

        window.addEventListener('EGCA_UI_LOADED', (e) => {
            if (e.detail?.template === 'logbook_deck.html') {
                setTimeout(setupDropZone, 500);
            }
        });

        setTimeout(() => {
            ['verifiedById', 'verifyPersonName', 'verificationStatus'].forEach(id => {
                const el = document.getElementById(id);
                if (el) console.log(`✅ ${id} field found`);
                else console.log(`⚠️ ${id} field NOT found`);
            });
        }, 3000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }

})();