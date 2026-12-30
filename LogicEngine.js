// LogicEngine.js — DISHA Navigation & Automation Engine v12 (Enhanced with Bidirectional Sync)

// The operator's code in the portal's FTO list. Change it for another airline.
const FTO_CODE = '1002';

export const getInjectedJS = () => {
  const script = `
(function() {
  'use strict';

  if (window.dishaEngineLoaded) {
    console.log('🛡️ DISHA Engine already loaded, skipping');
    return;
  }
  window.dishaEngineLoaded = true;

  // ─────────────────────────────────────────────
  // 0. CONSOLE BRIDGE
  // ─────────────────────────────────────────────
  const _post = (obj) => {
    try { window.ReactNativeWebView?.postMessage(JSON.stringify(obj)); } catch(_) {}
  };

  const _log = (...args) => {
    const msg = args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ');
    _post({ type: 'CONSOLE_LOG', data: msg });
  };

  const _origLog = console.log.bind(console);
  console.log = (...a) => { _origLog(...a); _log(...a); };

  _log('🛡️ DISHA Engine v12 loading...');

  // ─────────────────────────────────────────────
  // 1. UTILITIES
  // ─────────────────────────────────────────────
  const forceClick = (el) => {
    if (!el) return;
    ['mousedown', 'mouseup', 'click'].forEach(type =>
      el.dispatchEvent(new MouseEvent(type, {
        view: window, bubbles: true, cancelable: true, buttons: 1
      }))
    );
  };

  const fillField = (el, value) => {
    if (!el) return;
    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    if (nativeSetter) nativeSetter.call(el, value);
    else el.value = value;
    ['input', 'change', 'blur'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));
  };

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  // ─────────────────────────────────────────────
  // 2. CREWAI ROSTER SCRAPER
  // ─────────────────────────────────────────────
  window.__disha_scrapeRoster = async (fromDateStr, toDateStr) => {
    _log('📋 Scraping roster from', fromDateStr, 'to', toDateStr);

    const parseDate = (s) => {
      const [d, m, y] = s.split('/').map(Number);
      return new Date(y, m - 1, d);
    };

    const fromDate = parseDate(fromDateStr);
    const toDate   = parseDate(toDateStr);

    const toISO = (d) =>
      d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');

    const fromISO = toISO(fromDate);
    const toISO_  = toISO(toDate);

    _log('📋 Date range ISO:', fromISO, '->', toISO_);

    const navigateToMonth = async (targetYear, targetMonth) => {
      let attempts = 0;
      while (attempts < 24) {
        const heading = document.querySelector('h4[aria-label="Current Month"]');
        if (!heading) { await sleep(500); attempts++; continue; }

        const text = heading.textContent.trim();
        const months = ['January','February','March','April','May','June',
                        'July','August','September','October','November','December'];
        const parts = text.split(' ');
        const curMonth = months.indexOf(parts[0]);
        const curYear  = parseInt(parts[1]);

        if (curYear === targetYear && curMonth === targetMonth) {
          _log('📅 Already on correct month:', text);
          return true;
        }

        const diff = (targetYear - curYear) * 12 + (targetMonth - curMonth);
        const btn = diff > 0
          ? document.querySelector('button[aria-label="Next Month"]')
          : document.querySelector('button[aria-label="Previous Month"]');

        if (!btn) { _log('❌ Month nav button not found'); return false; }
        btn.click();
        await sleep(800);
        attempts++;
      }
      return false;
    };

    const extractFlightsFromDOM = (minISO, maxISO) => {
      const flights = [];

      const dayCells = document.querySelectorAll('[data-testid^="sc-day-"]');
      _log('📋 Day cells found:', dayCells.length);

      dayCells.forEach(cell => {
        const testId = cell.getAttribute('data-testid');
        const dateStr = testId.replace('sc-day-', '');

        if (dateStr < minISO || dateStr > maxISO) return;

        const [yr, mo, dy] = dateStr.split('-');
        const egcaDate = dy + '/' + mo + '/' + yr;

        const flyEls = cell.querySelectorAll(
          '.new-schedule-calendar-activity--FLY-FLY:not(.new-schedule-calendar-activity--FLY-DEADHEAD)'
        );

        flyEls.forEach(flyEl => {
          const label     = flyEl.querySelector('.new-schedule-calendar-activity__LABEL')?.textContent?.trim();
          const startApt  = flyEl.querySelector('.new-schedule-calendar-activity__START_AIRPORT')?.textContent?.trim();
          const startTime = flyEl.querySelector('.new-schedule-calendar-activity__START_TIME')?.textContent?.trim();
          const endTime   = flyEl.querySelector('.new-schedule-calendar-activity__END_TIME')?.textContent?.trim();
          const endApt    = flyEl.querySelector('.new-schedule-calendar-activity__END_AIRPORT')?.textContent?.trim();

          if (!label || !startApt || !startTime || !endTime || !endApt) return;
          if (label === 'DHP' || label === 'DHD') return;

          const cleanTime = (t) => t ? t.split('~')[0].trim().replace('.', ':') : '';

          const flight = {
            flightNumber: label,
            departure:    startApt,
            arrival:      endApt,
            depTime:      cleanTime(startTime),
            arrTime:      cleanTime(endTime),
            date:         egcaDate,
          };

          _log('✈️ Found flight:', JSON.stringify(flight));
          flights.push(flight);
        });
      });

      return flights;
    };

    const allFlights = [];
    let cur = new Date(fromDate.getFullYear(), fromDate.getMonth(), 1);
    const end = new Date(toDate.getFullYear(), toDate.getMonth(), 1);

    while (cur <= end) {
      const ok = await navigateToMonth(cur.getFullYear(), cur.getMonth());
      if (!ok) {
        _log('❌ Could not navigate to month:', cur.getFullYear(), cur.getMonth());
      } else {
        await sleep(600);
        const monthFlights = extractFlightsFromDOM(fromISO, toISO_);
        _log('📊 Month flights found:', monthFlights.length);
        allFlights.push(...monthFlights);
      }
      cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
    }

    const seen = new Set();
    const unique = allFlights.filter(f => {
      const key = f.flightNumber + '_' + f.date;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    unique.sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      if (dateCompare !== 0) return dateCompare;
      return a.depTime.localeCompare(b.depTime);
    });

    _log('✅ Total unique flights scraped:', unique.length);
    _post({ type: 'ROSTER_SCRAPED', data: unique });
    return unique;
  };

  // ─────────────────────────────────────────────
  // 2b. CREWAI SSO COMPLETION DETECTOR (Enhanced)
  // ─────────────────────────────────────────────
  (function detectCrewAIReady() {
    const url = window.location.href;

    if (!url.includes('caw-ai.crew.flightservices.cae.com')) return;

    _log('🌐 CrewAI domain detected, URL:', url);

    // Enhanced: Also match /load-data/ which appears during redirect
    if (url.includes('/schedule') || url.includes('/calendar') || url.includes('/load-data')) {
      _log('✅ CrewAI page ready (including load-data redirect)');
      _post({ type: 'CREWAI_READY' });
      return;
    }

    let ticks = 0;
    const poll = setInterval(() => {
      ticks++;
      const curUrl = window.location.href;
      const hasCalendar = document.querySelector('.new-schedule-calendar') ||
                          document.querySelector('[data-testid^="sc-day-"]') ||
                          curUrl.includes('/schedule') ||
                          curUrl.includes('/load-data');

      if (hasCalendar) {
        clearInterval(poll);
        _log('✅ CrewAI calendar ready after SSO');
        _post({ type: 'CREWAI_READY' });
        return;
      }

      if (ticks > 60) {
        clearInterval(poll);
        _log('⚠️ CrewAI ready timeout');
        _post({ type: 'CREWAI_TIMEOUT' });
      }
    }, 500);
  })();

  // ─────────────────────────────────────────────
  // 2c. CAPTCHA EXTRACTION
  // ─────────────────────────────────────────────
  window.extractCaptcha = () => {
    _log("🔍 Elite captcha extraction starting...");

    const captchaSelectors = [
      '#captcha', 'img[alt*="captcha"]', 'img[alt*="Captcha"]',
      'img[src*="captcha"]', 'img[src*="Captcha"]', '.captcha img',
      '#captchaImg', 'img[id*="captcha"]', 'img[class*="captcha"]', '#CaptchaImg'
    ];

    let captchaImg = null, foundSelector = null;

    for (const selector of captchaSelectors) {
      const testImg = document.querySelector(selector);
      if (testImg && testImg.src) {
        captchaImg = testImg; foundSelector = selector;
        _log("✅ Captcha found:", selector);
        break;
      }
    }

    if (!captchaImg) {
      _log("🔍 Scanning all images for captcha...");
      for (const img of document.querySelectorAll('img')) {
        const attrs = (img.src + ' ' + img.alt + ' ' + img.id + ' ' + img.className).toLowerCase();
        if (attrs.includes('captcha')) {
          captchaImg = img; foundSelector = 'fallback';
          _log("🔄 Fallback captcha found");
          break;
        }
      }
      if (!captchaImg) {
        _log("❌ No captcha found");
        _post({ type: 'captcha', error: 'No captcha found', timestamp: Date.now() });
        return;
      }
    }

    const extractWithCanvas = (img) => new Promise((resolve, reject) => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const w = img.naturalWidth || img.width || 200;
        const h = img.naturalHeight || img.height || 60;
        canvas.width = w; canvas.height = h;
        if (img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, 0, 0);
          resolve({ method: 'canvas-immediate', base64: canvas.toDataURL('image/png') });
        } else {
          const timeout = setTimeout(() => {
            try { ctx.drawImage(img, 0, 0); resolve({ method: 'canvas-timeout', base64: canvas.toDataURL('image/png') }); }
            catch(e) { reject(e); }
          }, 3000);
          img.onload = () => {
            clearTimeout(timeout);
            canvas.width = img.naturalWidth || w; canvas.height = img.naturalHeight || h;
            try { ctx.drawImage(img, 0, 0); resolve({ method: 'canvas-loaded', base64: canvas.toDataURL('image/png') }); }
            catch(e) { reject(e); }
          };
          img.onerror = (e) => { clearTimeout(timeout); reject(e); };
        }
      } catch(e) { reject(e); }
    });

    const extractWithXHR = (src) => new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', src, true); xhr.responseType = 'blob'; xhr.timeout = 5000;
      xhr.onload = () => {
        if (xhr.status === 200) {
          const reader = new FileReader();
          reader.onloadend = () => resolve({ method: 'xhr', base64: reader.result });
          reader.onerror = () => reject(new Error('FileReader failed'));
          reader.readAsDataURL(xhr.response);
        } else reject(new Error('XHR status: ' + xhr.status));
      };
      xhr.onerror = () => reject(new Error('XHR error'));
      xhr.ontimeout = () => reject(new Error('XHR timeout'));
      xhr.send();
    });

    const send = (result) => _post({
      type: 'captcha', base64: result.base64, method: result.method,
      selector: foundSelector, error: result.error || null, timestamp: Date.now()
    });

    (async () => {
      try { send(await extractWithCanvas(captchaImg)); }
      catch(e1) {
        try { send(await extractWithXHR(captchaImg.src)); }
        catch(e2) { send({ method: 'direct-url', base64: captchaImg.src }); }
      }
    })();
  };

  // ─────────────────────────────────────────────
  // 2d. OTP / DASHBOARD DETECTION
  // ─────────────────────────────────────────────
  (function detectOtpOrDashboard() {
    if (window.otpDetectionRunning) return;
    window.otpDetectionRunning = true;
    const url = window.location.href;
    if (!url.includes('checkLogin')) { window.otpDetectionRunning = false; return; }
    let ticks = 0;
    const poll = setInterval(() => {
      ticks++;
      const otpField = document.getElementById('txt_OTPTwoFA');
      if (otpField) { clearInterval(poll); _post({ type: 'OTP_DETECTED' }); return; }
      const body = document.body?.innerText || '';
      if (body.includes('E-Log Book') || body.includes('Dashboard')) {
        clearInterval(poll); _post({ type: 'DASHBOARD_READY' }); return;
      }
      if (ticks >= 20) { clearInterval(poll); _post({ type: 'DASHBOARD_READY' }); }
    }, 300);
  })();

  // ─────────────────────────────────────────────
  // 2e. CAPTCHA SCHEDULER
  // ─────────────────────────────────────────────
  (function scheduleExtraction() {
    if (window.captchaSchedulerRunning) return;
    window.captchaSchedulerRunning = true;
    const url = window.location.href;
    if (!url.includes('login.jsp') && !url.includes('common/login')) {
      window.captchaSchedulerRunning = false; return;
    }
    let attempts = 0;
    const attempt = () => {
      attempts++;
      const selectors = ['#captcha','img[alt*="captcha"]','img[src*="captcha"]','#captchaImg'];
      for (const s of selectors) { const img = document.querySelector(s); if (img?.src) { window.extractCaptcha(); return; } }
      if (attempts >= 8) { setTimeout(window.extractCaptcha, 2000); return; }
      setTimeout(attempt, 800 + attempts * 100);
    };
    setTimeout(attempt, 1500);
  })();

  // ─────────────────────────────────────────────
  // 3. OTP WIRING
  // ─────────────────────────────────────────────
  window.__disha_submitOtp = (otp) => {
    const input = document.getElementById('txt_OTPTwoFA');
    const btn   = document.getElementById('submitOTPTwoFA');
    if (!input || !btn) { _post({ type: 'OTP_ERROR', reason: 'elements_not_found' }); return; }
    fillField(input, String(otp));
    setTimeout(() => {
      if (typeof fn_submitOTPTwoFA === 'function') fn_submitOTPTwoFA();
      else btn.click();
      _post({ type: 'OTP_SUBMITTED' });
    }, 150);
  };

  // ─────────────────────────────────────────────
  // 4. PAGE ANALYSIS
  // ─────────────────────────────────────────────
  window.__disha_analyzePage = () => {
    const url  = window.location.href.toLowerCase();
    const body = document.body?.innerText || '';
    _post({
      type: 'PAGE_ANALYSIS',
      data: {
        url,
        hasOTP:       !!document.getElementById('txt_OTPTwoFA'),
        hasDash:      url.includes('checklogin') || body.includes('E-Log Book'),
        hasForm:      !!document.getElementById('btnAddAppTrnElbLndgTkOffDtl'),
        hasSelection: !!document.getElementById('elbScheduledNonScheduled') || body.includes('E-Log Book Entry Type'),
        hasCrewAI:    url.includes('caw-ai.crew.flightservices.cae.com'),
        hasCalendar:  !!document.querySelector('[data-testid^="sc-day-"]'),
      }
    });
  };

  // ─────────────────────────────────────────────
  // 5. NAVIGATOR — Direct menuAct mode
  // ─────────────────────────────────────────────
  (function() {
    _log("🧭 Navigator v12: Direct menuAct mode");

    const tryDirectLoad = () => {
      if (window.navigatorComplete) return;
      const url = window.location.href;
      if (!url.includes('checkLogin')) return;
      if (typeof window.menuAct !== 'function') { _log('⏳ menuAct not ready...'); return; }

      _log('🚀 Direct loading Fill E-Log Book via menuAct...');
      window.navigatorComplete = true;
      window.menuAct('web?requestType=ApplicationRH&actionFlag=loadPilotelogbook&menuCode=90000524&auditUSFlag=true');
      if (typeof window.showProgressbar === 'function') window.showProgressbar();

      const obs = new MutationObserver(() => {
        const body = document.body?.innerText || '';
        if (body.includes('E-Log Book Entry Type') || document.getElementById('elbScheduledNonScheduled')) {
          obs.disconnect();
          _log('✅ Selection page loaded');
          _post({ type: 'TARGET_REACHED' });
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });

      setTimeout(() => {
        obs.disconnect();
        const body = document.body?.innerText || '';
        if (body.includes('E-Log Book Entry Type') || document.getElementById('elbScheduledNonScheduled')) {
          _post({ type: 'TARGET_REACHED' });
        } else {
          _post({ type: 'NAV_ERROR', reason: 'selection_page_not_loaded' });
        }
      }, 5000);
    };

    const pulse = setInterval(() => {
      if (window.navigatorComplete) { clearInterval(pulse); return; }
      tryDirectLoad();
    }, 500);
    setTimeout(() => clearInterval(pulse), 30000);
  })();

  // ─────────────────────────────────────────────
  // 6. AUTHORIZE JUMP
  // ─────────────────────────────────────────────
  const isLogbookFormLoaded = () => {
    const body = document.body?.innerText || '';
    if (body.includes('Aircraft Registration') || body.includes('Date of Flight') || body.includes('Flight Details')) return true;
    if (document.getElementById('ftoId') || document.getElementById('aircraftRegMstId') || document.getElementById('departuretime')) return true;
    const inputs = document.querySelectorAll('input[type="text"], input[type="date"], select, textarea');
    return inputs.length > 5;
  };

  window.__disha_authorizeJump = () => {
    if (window.authorizeJumpRunning) {
      _log('⚠️ authorizeJump already running');
      return;
    }
    window.authorizeJumpRunning = true;

    _log('⚡ Elite: Authorize Jump executing...');
    _log('🔍 Elite: Analyzing current selection page...');

    const allRadios  = document.querySelectorAll('input[type="radio"]');
    const allButtons = document.querySelectorAll('input[type="submit"], button[type="submit"], button:not([type])');

    _log('📊 Elite: Page elements — radios:', allRadios.length, 'buttons:', allButtons.length, 'url:', window.location.href);

    if (allRadios.length === 0) {
      _log('❌ Elite: No radio buttons on page');
      window.authorizeJumpRunning = false;
      _post({ type: 'NAV_ERROR', reason: 'no_radio_buttons' });
      return;
    }

    _log('✅ Elite: Radio selection page confirmed');

    let scheduledRadio   = null;
    let currentEntryRadio = null;

    scheduledRadio    = document.getElementById('elbScheduledNonScheduled');
    currentEntryRadio = document.getElementById('elbCurrentEntry');

    if (scheduledRadio)    _log('✅ Elite: elbScheduledNonScheduled found by ID');
    if (currentEntryRadio) _log('✅ Elite: elbCurrentEntry found by ID');

    if (!currentEntryRadio) {
      _log('🔍 Elite: Searching for Current entry by name+value...');
      allRadios.forEach((r, i) => {
        const label = r.parentElement?.textContent?.trim() || r.nextElementSibling?.textContent?.trim() || '';
        const name  = r.getAttribute('name');
        const value = r.getAttribute('value');
        _log('  🎯 Radio ' + i + ': id=' + r.id + ' name=' + name + ' value=' + value + ' label=' + label.substring(0, 50));
        if (name === 'elbSubTypeEntry' && value === '1') {
          currentEntryRadio = r;
          _log('✅ Elite: Current entry radio found — name:elbSubTypeEntry value:1');
        }
        if (name === 'elogbookEntryType') {
          _log('🎯 elogbookEntryType radio ' + i + ': value=' + value + ' checked=' + r.checked + ' label=' + label.substring(0, 50));
        }
      });
    }

    if (!currentEntryRadio) {
      allRadios.forEach(r => {
        const v = (r.getAttribute('value') || '').toLowerCase();
        if (v.includes('current')) {
          currentEntryRadio = r;
          _log('✅ Elite: Current entry radio found by value containing "current"');
        }
      });
    }

    if (!currentEntryRadio) {
      const elogbookRadios = document.querySelectorAll('input[name="elogbookEntryType"]');
      _log('🔍 Elite: elogbookEntryType group count:', elogbookRadios.length);
      if (elogbookRadios.length >= 2) {
        currentEntryRadio = elogbookRadios[1];
        _log('✅ Elite: Using second elogbookEntryType radio as Current entry');
      }
    }

    if (!scheduledRadio || !currentEntryRadio) {
      _log('❌ Elite: Required radios not found — scheduled:', !!scheduledRadio, 'current:', !!currentEntryRadio);
      window.authorizeJumpRunning = false;
      _post({ type: 'NAV_ERROR', reason: 'required_radios_not_found' });
      return;
    }

    _log('🎯 Elite: Starting selection sequence...');

    if (!scheduledRadio.checked) {
      _log('🖱️ Elite: Clicking elbScheduledNonScheduled');
      scheduledRadio.click();
    }

    setTimeout(() => {
      if (!currentEntryRadio.checked) {
        _log('🖱️ Elite: Clicking currentEntryRadio');
        currentEntryRadio.click();
      }

      setTimeout(() => {
        const nextButton = document.getElementById('btnElbNext');
        _log('🔍 Elite: btnElbNext found:', !!nextButton, nextButton ? 'disabled:' + nextButton.disabled : '');

        if (!nextButton) {
          window.authorizeJumpRunning = false;
          _post({ type: 'NAV_ERROR', reason: 'btnElbNext_not_found' });
          return;
        }

        _log('📎 btnElbNext — tag:', nextButton.tagName, 'type:', nextButton.type, 'text:', nextButton.textContent?.trim(), 'disabled:', nextButton.disabled, 'class:', nextButton.className);

        let retryCount = 0;
        const maxRetries = 5;
        const tryClick = () => {
          retryCount++;
          _log('🔍 Elite: btnElbNext enable check', retryCount + '/' + maxRetries, '— disabled:', nextButton.disabled);

          if (!nextButton.disabled) {
            _log('🖱️ Elite: Clicking btnElbNext');
            nextButton.click();

            setTimeout(() => {
              _log('🔍 URL after btnElbNext:', window.location.href);
              _log('📄 Content after btnElbNext:', document.body?.innerText?.substring(0, 100));

              if (isLogbookFormLoaded()) {
                _log('✅ Elite: Logbook form confirmed');
                window.authorizeJumpRunning = false;
                _post({ type: 'LOGBOOK_FORM_ENTERED' });
                return;
              }

              _log('🔄 Elite: No logbook form yet — watching for AJAX load via MutationObserver');
              const formObserver = new MutationObserver(() => {
                if (isLogbookFormLoaded()) {
                  formObserver.disconnect();
                  _log('✅ Elite: Logbook form detected via MutationObserver (AJAX load)');
                  window.authorizeJumpRunning = false;
                  _post({ type: 'LOGBOOK_FORM_ENTERED' });
                }
              });
              formObserver.observe(document.body, { childList: true, subtree: true });

              setTimeout(() => {
                formObserver.disconnect();
                const inputs = document.querySelectorAll('input[type="text"], input[type="date"], select, textarea');
                _log('📊 Form analysis — forms:', document.querySelectorAll('form').length, 'inputs:', inputs.length, 'url:', window.location.href);
                if (inputs.length > 5) {
                  _log('✅ Elite: Multiple inputs found — logbook form confirmed');
                  window.authorizeJumpRunning = false;
                  _post({ type: 'LOGBOOK_FORM_ENTERED' });
                } else {
                  _log('❌ Elite: No logbook form after btnElbNext');
                  window.authorizeJumpRunning = false;
                  _post({ type: 'NAV_ERROR', reason: 'no_logbook_form_after_next' });
                }
              }, 4000);

            }, 2000);

          } else if (retryCount < maxRetries) {
            _log('⏳ Elite: btnElbNext still disabled — retry in 500ms');
            setTimeout(tryClick, 500);
          } else {
            _log('❌ Elite: btnElbNext still disabled after', maxRetries, 'retries');
            _log('📊 Radio states — elbScheduledNonScheduled:', document.getElementById('elbScheduledNonScheduled')?.checked,
                 'elbCurrentEntry:', document.getElementById('elbCurrentEntry')?.checked);
            const allR = document.querySelectorAll('input[type="radio"]');
            allR.forEach((r, i) => {
              _log('  Radio ' + i + ': id=' + r.id + ' name=' + r.getAttribute('name') + ' value=' + r.getAttribute('value') + ' checked=' + r.checked);
            });
            window.authorizeJumpRunning = false;
            _post({ type: 'NAV_ERROR', reason: 'btnElbNext_still_disabled' });
          }
        };

        setTimeout(tryClick, 1000);

      }, 500);
    }, 500);
  };

  // ─────────────────────────────────────────────
  // 7. RESET (smart — preserves navigation progress)
  // ─────────────────────────────────────────────
  window.__disha_reset = () => {
    if (window.navigatorComplete) {
      _log('🔄 Elite: Reset called — target already reached, preserving state');
      return;
    }
    const elogButton = document.querySelector('[data-nav-click="true"]');
    const fillLink   = document.querySelector('[data-navigated="true"]');
    if (elogButton || fillLink) {
      _log('🔄 Elite: Reset — preserving navigation progress (elogButton:', !!elogButton, 'fillLink:', !!fillLink, ')');
      return;
    }
    window.otpDetectionRunning     = false;
    window.captchaSchedulerRunning = false;
    window.authorizeJumpRunning    = false;
    _log('🔄 Elite: Full reset — no progress to preserve');
  };

  // ─────────────────────────────────────────────
  // 8. ERROR SUPPRESSION (known portal noise)
  // ─────────────────────────────────────────────
  window.addEventListener('error', (e) => {
    const known = ['selectpicker', 'getMeName', 'maxlength', 'dgltContent'];
    if (known.some(k => (e.message || '').includes(k))) {
      e.preventDefault(); return true;
    }
  }, true);

  // ─────────────────────────────────────────────
  // READY
  // ─────────────────────────────────────────────
  _log('✅ Elite DISHA Engine v12 ready');
  _post({ type: 'ENGINE_READY', timestamp: Date.now() });

})();
  `;
  
  return script;
};

// ─────────────────────────────────────────────────────────────────────────────
// AUTOMATION_JS — PRODUCTION GRADE
// ─────────────────────────────────────────────────────────────────────────────
export const AUTOMATION_JS = `
(function() {
  if (window.__DISHA_AUTO_LOADED__) return;
  window.__DISHA_AUTO_LOADED__ = true;

  const State = { picEnabled: true, pilotSearchActive: false, pilotSelected: false };

  const _post = (obj) => { try { window.ReactNativeWebView?.postMessage(JSON.stringify(obj)); } catch(_) {} };
  const _log  = (...a) => _post({ type: 'CONSOLE_LOG', data: a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ') });

  _log('🤖 AUTOMATION_JS PRODUCTION engine loading...');

  const ICAO = {
  // ==================== INDIA - METRO AIRPORTS ====================
  'DEL': 'VIDP',  // Delhi - Indira Gandhi International
  'BOM': 'VABB',  // Mumbai - Chhatrapati Shivaji Maharaj International
  'BLR': 'VOBL',  // Bengaluru - Kempegowda International
  'MAA': 'VOMM',  // Chennai - Chennai International
  'HYD': 'VOHS',  // Hyderabad - Rajiv Gandhi International
  'CCU': 'VECC',  // Kolkata - Netaji Subhas Chandra Bose International
  'COK': 'VOCI',  // Kochi - Cochin International
  'GOI': 'VOGO',  // Goa - Dabolim (Old Goa Airport)
  'GOX': 'VOGA',  // Goa - Mopa (New Goa International Airport)
  'PNQ': 'VAPO',  // Pune - Pune Airport
  'AMD': 'VAAH',  // Ahmedabad - Sardar Vallabhbhai Patel International
  'LKO': 'VILK',  // Lucknow - Chaudhary Charan Singh International
  'PAT': 'VEPT',  // Patna - Jay Prakash Narayan Airport
  'NAG': 'VANP',  // Nagpur - Dr. Babasaheb Ambedkar International
  'BBI': 'VEBS',  // Bhubaneswar - Biju Patnaik International
  'JAI': 'VIJP',  // Jaipur - Jaipur International
  'ATQ': 'VIAR',  // Amritsar - Sri Guru Ram Dass Jee International
  'IXC': 'VICG',  // Chandigarh - Chandigarh International
  'VNS': 'VIBN',  // Varanasi - Lal Bahadur Shastri International
  'GAU': 'VEGT',  // Guwahati - Lokpriya Gopinath Bordoloi International
  'TRV': 'VOTV',  // Thiruvananthapuram - Trivandrum International
  'IXM': 'VOMD',  // Madurai - Madurai Airport
  'CCJ': 'VOCL',  // Kozhikode - Calicut International
  'CJB': 'VOCB',  // Coimbatore - Coimbatore International
  'TRZ': 'VOTR',  // Tiruchirappalli - Tiruchirappalli International
  'IXZ': 'VOPB',  // Port Blair - Veer Savarkar International

  // ==================== INDIA - NORTH INDIA ====================
  'AGR': 'VIAG',  // Agra - Agra Airport
  'KNU': 'VIKA',  // Kanpur - Kanpur Airport (Chakeri)
  'IXD': 'VIAL',  // Allahabad (Prayagraj) - Prayagraj Airport
  'GWL': 'VIGR',  // Gwalior - Gwalior Airport
  'BHO': 'VABP',  // Bhopal - Raja Bhoj Airport
  'IDR': 'VAID',  // Indore - Devi Ahilya Bai Holkar Airport
  'JLR': 'VAJB',  // Jabalpur - Jabalpur Airport
  'HJR': 'VAKJ',  // Khajuraho - Khajuraho Airport
  'UDR': 'VAUD',  // Udaipur - Maharana Pratap Airport
  'JDH': 'VIJO',  // Jodhpur - Jodhpur Airport
  'BKN': 'VIBK',  // Bikaner - Bikaner Airport
  'SXR': 'VISR',  // Srinagar - Srinagar International
  'IXJ': 'VIJU',  // Jammu - Jammu Airport
  'LEH': 'VILH',  // Leh - Kushok Bakula Rimpochee Airport
  'DHM': 'VIGG',  // Dharamshala - Kangra Airport (Gaggal)
  'KUU': 'VIBR',  // Kullu - Kullu Bhuntar Airport
  'PGH': 'VIPT',  // Pantnagar - Pantnagar Airport
  'DED': 'VIDN',  // Dehradun - Dehradun Airport (Jolly Grant)
  'PBD': 'VAPR',  // Porbandar - Porbandar Airport
  'RAJ': 'VARK',  // Rajkot - Rajkot Airport (Old)
  'HSR': 'VIHR',  // Hisar - Hisar Airport
  'BHU': 'VABV',  // Bhavnagar - Bhavnagar Airport
  'JGA': 'VAJM',  // Jamnagar - Jamnagar Airport
  'STV': 'VASU',  // Surat - Surat Airport
  'BDQ': 'VABO',  // Vadodara - Vadodara Airport
  'MZU': 'VEVZ',  // Muzaffarpur - Muzaffarpur Airport
  'GAY': 'VEGY',  // Gaya - Gaya Airport
  'DGH': 'VEDH',  // Deoghar - Deoghar Airport
  'DBR': 'VEDB',  // Darbhanga - Darbhanga Airport
  'BUP': 'VIBT',  // Bhatinda - Bathinda Airport
  'KLD': 'VAKJ',  // Kolhapur - Kolhapur Airport (Corrected)
  
  // ==================== INDIA - EAST & NORTHEAST ====================
  'DIB': 'VEMN',  // Dibrugarh - Dibrugarh Airport (Mohanbari)
  'IMF': 'VEIM',  // Imphal - Imphal International (Tulihal)
  'IXS': 'VEKU',  // Silchar - Silchar Airport (Kumbhirgram)
  'AJL': 'VELP',  // Aizawl - Lengpui Airport
  'DMU': 'VEMR',  // Dimapur - Dimapur Airport
  'TEZ': 'VETZ',  // Tezpur - Tezpur Airport (Salonibari)
  'PYG': 'VEPY',  // Gangtok - Pakyong Airport
  'IXB': 'VEBD',  // Bagdogra - Bagdogra Airport
  'IXR': 'VERC',  // Ranchi - Birsa Munda Airport
  'VTZ': 'VOVZ',  // Visakhapatnam - Visakhapatnam Airport
  'RPR': 'VARP',  // Raipur - Swami Vivekananda Airport
  'PAB': 'VABI',  // Bilaspur - Bilaspur Airport
  'JRG': 'VEJH',  // Jharsuguda - Veer Surendra Sai Airport
  'JGB': 'VEJP',  // Jagdalpur - Jagdalpur Airport
  'RJI': 'VERC',  // Rajahmundry - Rajahmundry Airport
  'TIR': 'VOTP',  // Tirupati - Tirupati Airport
  'CDP': 'VOCP',  // Cuddapah - Kadapa Airport
  'RJA': 'VORY',  // Rajahmundry - Rajahmundry Airport (Corrected)
  'VGA': 'VOBZ',  // Vijayawada - Vijayawada Airport (Gannavaram)
  'BEK': 'VIBY',  // Bareilly - Bareilly Airport
  'AYJ': 'VEAB',  // Ayodhya - Ayodhya International Airport (Maryada Purushottam Shri Ram)
  'GOP': 'VEGK',  // Gorakhpur - Gorakhpur Airport
  'KQH': 'VIKG',  // Kishangarh - Kishangarh Airport
  'KSD': 'VAKE',  // Kandla - Kandla Airport
  'MUN': 'VAMN',  // Mundra - Mundra Airport
  'DIU': 'VAKD',  // Diu - Diu Airport
  'BHJ': 'VABJ',  // Bhuj - Bhuj Airport (Rudra Mata)
  'NVI': 'VANR',  // Navi Mumbai - Navi Mumbai International (Under Construction)
  'JLG': 'VAJL',  // Jalgaon - Jalgaon Airport
  'KLH': 'VAKP',  // Kolhapur - Kolhapur Airport
  'RTC': 'VARG',  // Ratnagiri - Ratnagiri Airport
  'SDW': 'VASD',  // Sindhudurg - Sindhudurg Airport
  'HBX': 'VOHB',  // Hubli - Hubli Airport
  'BEP': 'VOBI',  // Bellary - Bellary Airport (Jindal Vijaynagar)
  'VDY': 'VOJV',  // Vijayapura - Vijayapura Airport
  'GUB': 'VOGB',  // Guntur - Guntur Airport
  'PGB': 'VEPG',  // Pithoragarh - Pithoragarh Airport (Naini Saini)
  'JRH': 'VEJT',  // Jorhat - Jorhat Airport (Rowriah)
  'HGI': 'VEHK',  // Itanagar - Holongi Airport (Donyi Polo)
  'ZER': 'VEZO',  // Ziro - Ziro Airport
  'NLY': 'VENL',  // Nashik - Nashik Airport (Ozar)
  'PAS': 'VEPA',  // Pasighat - Pasighat Airport
  'TEN': 'VETJ',  // Tezu - Tezu Airport
  'KII': 'VEKI',  // Kishtwar - Kishtwar Airport
  'CBJ': 'VOCX',  // Chennai - Chennai Business Airport
  'CAM': 'VOCP',  // Coimbatore - Coimbatore Business Airport
  'HUX': 'VOHK',  // Hoskote - Hoskote Airstrip
  'LKP': 'VOKP',  // Lakshadweep - Agatti Airport
  'MAY': 'VOMY',  // Mangalore - Mangalore International
  'NNS': 'VONS',  // Nanded - Nanded Airport
  'RHM': 'VORM',  // Ramagundam - Ramagundam Airport
  'SHS': 'VOSS',  // Shillong - Shillong Airport (Umroi)
  'KDI': 'VOKD',  // Kandla - Kandla Airport (Duplicate)
  'MIN': 'VOMN',  // Minicoy - Minicoy Island Airport
  'BAC': 'VOBG',  // Bangalore - Bangalore Business Airport (HAL)
  'PNY': 'VOPN',  // Puducherry - Puducherry Airport (Lawspet)
  'NMB': 'VANM',  // Nagpur - Nagpur Business Airport
  'BPM': 'VOBM',  // Bangalore - Bangalore Business Airport (Duplicate)
  'NAV': 'VONV',  // Neyveli - Neyveli Airport
  
  // ==================== INTERNATIONAL - UAE & MIDDLE EAST ====================
  'DXB': 'OMDB',  // Dubai International
  'DWC': 'OMDW',  // Dubai World Central (Al Maktoum)
  'AUH': 'OMAA',  // Abu Dhabi International
  'SHJ': 'OMSJ',  // Sharjah International
  'DOH': 'OTHH',  // Doha Hamad International
  'BAH': 'OBBI',  // Bahrain International
  'KWI': 'OKKK',  // Kuwait International
  'MCT': 'OOMS',  // Muscat International
  'SLL': 'OOSA',  // Salalah International
  'RUH': 'OERK',  // Riyadh King Khalid International
  'JED': 'OEJN',  // Jeddah King Abdulaziz International
  'MED': 'OEMA',  // Medina Prince Mohammad bin Abdulaziz
  'DMM': 'OEDF',  // Dammam King Fahd International
  'TUU': 'OETB',  // Tabuk Regional
  'AQJ': 'OJAQ',  // Aqaba King Hussein International
  'AMM': 'OJAI',  // Amman Queen Alia International
  
  // ==================== INTERNATIONAL - SOUTHEAST ASIA ====================
  'SIN': 'WSSS',  // Singapore Changi
  'KUL': 'WMKK',  // Kuala Lumpur International
  'PEN': 'WMKP',  // Penang International
  'BKI': 'WBKK',  // Kota Kinabalu International
  'JHB': 'WMKJ',  // Johor Bahru Senai International
  'BKK': 'VTBS',  // Bangkok Suvarnabhumi
  'DMK': 'VTBD',  // Bangkok Don Mueang
  'HKT': 'VTSP',  // Phuket International
  'CNX': 'VTCC',  // Chiang Mai International
  'RGN': 'VYYY',  // Yangon International
  'REP': 'VDSR',  // Siem Reap Angkor International
  'PNH': 'VDPP',  // Phnom Penh International
  'SGN': 'VVTS',  // Ho Chi Minh City Tan Son Nhat
  'HAN': 'VVNB',  // Hanoi Noi Bai International
  'DAD': 'VVDN',  // Da Nang International
  'CGK': 'WIII',  // Jakarta Soekarno-Hatta
  'DPS': 'WADD',  // Bali Denpasar Ngurah Rai
  'SUB': 'WARR',  // Surabaya Juanda
  'CMB': 'VCBI',  // Colombo Bandaranaike
  'KTM': 'VNKT',  // Kathmandu Tribhuvan
  'DAC': 'VGHS',  // Dhaka Hazrat Shahjalal
  'MLE': 'VRMM',  // Malé Velana International
  
  // ==================== INTERNATIONAL - EAST ASIA ====================
  'HKG': 'VHHH',  // Hong Kong International
  'MFM': 'VMMC',  // Macau International
  'TPE': 'RCTP',  // Taipei Taoyuan International
  'NRT': 'RJAA',  // Tokyo Narita
  'HND': 'RJTT',  // Tokyo Haneda
  'KIX': 'RJBB',  // Osaka Kansai
  'NGO': 'RJGG',  // Nagoya Chubu Centrair
  'FUK': 'RJFF',  // Fukuoka
  'CTS': 'RJCC',  // Sapporo New Chitose
  'ICN': 'RKSI',  // Seoul Incheon
  'GMP': 'RKSS',  // Seoul Gimpo
  'PUS': 'RKPK',  // Busan Gimhae
  'PVG': 'ZSPD',  // Shanghai Pudong
  'SHA': 'ZSSS',  // Shanghai Hongqiao
  'PEK': 'ZBAA',  // Beijing Capital
  'PKX': 'ZBAD',  // Beijing Daxing
  'CAN': 'ZGGG',  // Guangzhou Baiyun
  'SZX': 'ZGSZ',  // Shenzhen Bao'an
  'CTU': 'ZUUU',  // Chengdu Shuangliu
  'CKG': 'ZUCK',  // Chongqing Jiangbei
  'XIY': 'ZLXY',  // Xi'an Xianyang
  'KMG': 'ZPPP',  // Kunming Changshui
  'XMN': 'ZSAM',  // Xiamen Gaoqi
  
  // ==================== INTERNATIONAL - AUSTRALIA & NZ ====================
  'MEL': 'YMML',  // Melbourne Tullamarine
  'SYD': 'YSSY',  // Sydney Kingsford Smith
  'BNE': 'YBBN',  // Brisbane
  'PER': 'YPPH',  // Perth
  'ADL': 'YPAD',  // Adelaide
  'CNS': 'YBCS',  // Cairns
  'AKL': 'NZAA',  // Auckland
  'WLG': 'NZWN',  // Wellington
  'CHC': 'NZCH',  // Christchurch
  'ZQN': 'NZQN',  // Queenstown
  
  // ==================== INTERNATIONAL - EUROPE ====================
  'LHR': 'EGLL',  // London Heathrow
  'LGW': 'EGKK',  // London Gatwick
  'LTN': 'EGGW',  // London Luton
  'STN': 'EGSS',  // London Stansted
  'LCY': 'EGLC',  // London City
  'MAN': 'EGCC',  // Manchester
  'CDG': 'LFPG',  // Paris Charles de Gaulle
  'ORY': 'LFPO',  // Paris Orly
  'FRA': 'EDDF',  // Frankfurt
  'MUC': 'EDDM',  // Munich
  'BER': 'EDDB',  // Berlin Brandenburg
  'AMS': 'EHAM',  // Amsterdam Schiphol
  'ZRH': 'LSZH',  // Zurich
  'GVA': 'LSGG',  // Geneva
  'MXP': 'LIMC',  // Milan Malpensa
  'FCO': 'LIRF',  // Rome Fiumicino
  'BCN': 'LEBL',  // Barcelona El Prat
  'MAD': 'LEMD',  // Madrid Barajas
  'IST': 'LTFM',  // Istanbul
  'SAW': 'LTFJ',  // Istanbul Sabiha Gokcen
  'ATH': 'LGAV',  // Athens
  'VIE': 'LOWW',  // Vienna
  'BRU': 'EBBR',  // Brussels
  'CPH': 'EKCH',  // Copenhagen
  'OSL': 'ENGM',  // Oslo
  'ARN': 'ESSA',  // Stockholm Arlanda
  'HEL': 'EFHK',  // Helsinki
  'DUB': 'EIDW',  // Dublin
  'LIS': 'LPPT',  // Lisbon
  'PRG': 'LKPR',  // Prague
  'BUD': 'LHBP',  // Budapest
  'WAW': 'EPWA',  // Warsaw
  'LED': 'ULLI',  // St. Petersburg Pulkovo
  'SVO': 'UUEE',  // Moscow Sheremetyevo
  'DME': 'UUDD',  // Moscow Domodedovo
  
  // ==================== INTERNATIONAL - USA & CANADA ====================
  'JFK': 'KJFK',  // New York JFK
  'EWR': 'KEWR',  // Newark Liberty
  'LGA': 'KLGA',  // New York LaGuardia
  'BOS': 'KBOS',  // Boston Logan
  'ORD': 'KORD',  // Chicago O'Hare
  'MDW': 'KMDW',  // Chicago Midway
  'ATL': 'KATL',  // Atlanta Hartsfield-Jackson
  'LAX': 'KLAX',  // Los Angeles
  'SFO': 'KSFO',  // San Francisco
  'SEA': 'KSEA',  // Seattle-Tacoma
  'DFW': 'KDFW',  // Dallas-Fort Worth
  'IAH': 'KIAH',  // Houston George Bush
  'MIA': 'KMIA',  // Miami
  'MCO': 'KMCO',  // Orlando
  'LAS': 'KLAS',  // Las Vegas
  'PHX': 'KPHX',  // Phoenix Sky Harbor
  'DEN': 'KDEN',  // Denver
  'MSP': 'KMSP',  // Minneapolis-St Paul
  'DTW': 'KDTW',  // Detroit
  'PHL': 'KPHL',  // Philadelphia
  'BWI': 'KBWI',  // Baltimore-Washington
  'IAD': 'KIAD',  // Washington Dulles
  'DCA': 'KDCA',  // Washington Reagan
  'YYZ': 'CYYZ',  // Toronto Pearson
  'YVR': 'CYVR',  // Vancouver
  'YUL': 'CYUL',  // Montreal Trudeau
  'YYC': 'CYYC',  // Calgary
  'YEG': 'CYEG',  // Edmonton
  'YOW': 'CYOW',  // Ottawa
  'YHZ': 'CYHZ',  // Halifax
  
  // ==================== INTERNATIONAL - AFRICA ====================
  'CAI': 'HECA',  // Cairo International
  'JNB': 'FAOR',  // Johannesburg OR Tambo
  'CPT': 'FACT',  // Cape Town
  'DUR': 'FALE',  // Durban King Shaka
  'NBO': 'HKJK',  // Nairobi Jomo Kenyatta
  'MBA': 'HKMO',  // Mombasa Moi
  'DAR': 'HTDA',  // Dar es Salaam Julius Nyerere
  'ZNZ': 'HTZA',  // Zanzibar
  'MRU': 'FIMP',  // Mauritius
  'SEZ': 'FSIA',  // Seychelles
  'ADD': 'HAAB',  // Addis Ababa Bole
  'KRT': 'HSSK',  // Khartoum
  'CMN': 'GMMN',  // Casablanca Mohammed V
  'TUN': 'DTTA',  // Tunis Carthage
  'ALG': 'DAAG',  // Algiers Houari Boumediene
  'ACC': 'DGAA',  // Accra Kotoka
  'LOS': 'DNMM',  // Lagos Murtala Muhammed
  'ABV': 'DNAA',  // Abuja Nnamdi Azikiwe
  'LUN': 'FLLS',  // Lusaka
  'HRE': 'FVHA',  // Harare
  'GAB': 'FGMY',  // Gaborone
  'WDH': 'FYWH',  // Windhoek Hosea Kutako
  'MPM': 'FQMA',  // Maputo
  'TNR': 'FMMI',  // Antananarivo
  'RUN': 'FMEE',  // Réunion Roland Garros
  
  // ==================== INTERNATIONAL - SOUTH AMERICA ====================
  'GRU': 'SBGR',  // São Paulo Guarulhos
  'CGH': 'SBSP',  // São Paulo Congonhas
  'GIG': 'SBGL',  // Rio de Janeiro Galeão
  'BSB': 'SBBR',  // Brasília
  'EZE': 'SAEZ',  // Buenos Aires Ezeiza
  'SCL': 'SCEL',  // Santiago Arturo Merino Benítez
  'LIM': 'SPJC',  // Lima Jorge Chávez
  'BOG': 'SKBO',  // Bogotá El Dorado
  'MDE': 'SKRG',  // Medellín José María Córdova
  'UIO': 'SEQM',  // Quito Mariscal Sucre
  'GYE': 'SEGU',  // Guayaquil José Joaquín de Olmedo
  'CCS': 'SVMI',  // Caracas Simón Bolívar
  'PTY': 'MPTO',  // Panama Tocumen
  'SJO': 'MROC',  // San José Juan Santamaría
  'HOG': 'MUHG',  // Havana
  'SDQ': 'MDSD',  // Santo Domingo Las Américas
  'PUJ': 'MDPC',  // Punta Cana
  'SJU': 'TJSJ',  // San Juan Luis Muñoz Marín
  'KIN': 'MKJP'   // Kingston Norman Manley
  }; 

  const toICAO = (code) => {
    const up = code?.trim().toUpperCase();
    return ICAO[up] || (up?.length === 4 ? up : null);
  };

  const F = {
    fto: 'ftoId', reg: 'aircraftRegMstId', aircraftType: 'aircraftTypeId',
    func: 'pilotFuncPic', funcCopilot: 'pilotFuncCoPilot', funcInstructor:'pilotFuncInstructor',
    funcDual: 'pilotFuncDual', funcP1US: 'pilotFuncP1Us', funcSolo: 'pilotFuncSolo',
    studentName: 'otherPilotOrExaminer', studentLicense:'picLicenseNo',
    purposeTraining: 'flyTrainingTestNormalIdTraining', purposeTest: 'flyTrainingTestNormalIdTest',
    purposeNormal: 'flyTrainingTestNormalIdNormal', purposeCommercial: 'flyCommercialId',
    purposeNonCommercial:'flyNonCommercialId',
    dep: 'tkoffAerodrome', arr: 'lndgAerodrome',
    depDate:'departuredate', depTime:'departuretime', arrDate:'arrivaldate', arrTime:'arrivaltime',
    landings:'numberOfLandings',
    dayTime: 'flyTimeIdDay', nightTime:'flyTimeIdNight', bothTime: 'flyTimeIdBoth',
    exerciseType:'exerciseTypeId',
    actInst: 'farInstrumentActual', actInstTime:'farInstrumentActualTime',
    simInst: 'farInstrumentSimulated', simInstTime:'farInstrumentSimulatedTime',
    pic: 'pilotInCommandIdCmbo',
    verRole: 'verifiedById', verName: 'verifyPersonName', verStatus:'verificationStatus',
    addBtn: 'btnAddAppTrnElbLndgTkOffDtl', submitBtn:'btnAddSubmit', draftBtn: 'btnDraft',
  };

  const el = (id) => document.getElementById(id);
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  // 🔥 Smart Polling for APKs
  const waitForEl = async (id, timeout = 3000) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const element = document.getElementById(id);
      if (element) return element;
      await sleep(100); 
    }
    return null;
  };

  const highlightField = (field, color = '#10b981') => {
    if (!field) return;
    field.style.outline = '3px solid ' + color;
    field.style.outlineOffset = '2px';
    field.style.boxShadow = '0 0 20px ' + color;
    field.style.transition = 'all 0.3s ease';
    setTimeout(() => {
      if (field) { field.style.outline = ''; field.style.boxShadow = ''; }
    }, 1500);
  };

  const fillField = (elem, val) => {
    if (!elem) return;
    elem.focus(); 
    const ns = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    if (ns) ns.call(elem, val); else elem.value = val;
    ['input','change','blur'].forEach(t => elem.dispatchEvent(new Event(t, { bubbles: true })));
    highlightField(elem);
  };

  const setChosen = (selectId, value) => {
    return new Promise(async (resolve) => {
      const sel = await waitForEl(selectId);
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
        highlightField(sel);
        _log('✅ setChosen:', selectId, '=', value);
        resolve(true);
      }, 100); 
    });
  };

  const fillAirport = async (fieldId, iataCode) => {
    if (!iataCode || iataCode.length < 3) return false; 
    
    const codeUp = iataCode.trim().toUpperCase();
    const icao = toICAO(codeUp);
    const sel = await waitForEl(fieldId);
    if (!sel) return false; 
    
    await sleep(300);
    let found = null;
    if (icao) {
      for (const o of sel.options) { if (o.value === icao) { found = o.value; break; } }
      if (!found) {
        for (const o of sel.options) { if (o.text.toUpperCase().includes(icao)) { found = o.value; break; } }
      }
    }
    
    if (!found) { 
      for (const o of sel.options) { 
        const txt = o.text.toUpperCase();
        if (txt.includes('(' + codeUp + ')') || txt.includes(' ' + codeUp + ' ') || txt.includes('- ' + codeUp) || txt.includes(codeUp + ' -') || txt === codeUp) { 
          found = o.value; break; 
        } 
      } 
    }
    
    if (found) { 
      await setChosen(fieldId, found);
      return true; 
    }
    return false;
  };

  const classifyTime = (dep, arr) => {
    if (!dep || !arr) return 'day';
    const toMins = t => { const [h,m] = t.split(':').map(Number); return h*60+m; };
    const DAY_START = 6 * 60, DAY_END = 18 * 60;
    const depMins = toMins(dep), arrMins = toMins(arr);
    const depIsDay = depMins >= DAY_START && depMins <= DAY_END;
    const arrIsDay = arrMins >= DAY_START && arrMins <= DAY_END;
    if (depIsDay && arrIsDay) return 'day';
    if (!depIsDay && !arrIsDay) return 'night';
    return 'both';
  };

  const calcDur = (dep, arr) => {
    if (!dep || !arr) return '00:00';
    const [dh,dm] = dep.split(':').map(Number);
    const [ah,am] = arr.split(':').map(Number);
    let dM = dh*60+dm, aM = ah*60+am;
    if (aM < dM) aM += 1440;
    const tot = aM - dM;
    return String(Math.floor(tot/60)).padStart(2,'0') + ':' + String(tot%60).padStart(2,'0');
  };

  window.__disha_debugAirports = () => {
    const depSelect = document.getElementById('tkoffAerodrome');
    const arrSelect = document.getElementById('lndgAerodrome');
    _post({ type: 'AIRPORT_DEBUG', data: { departure: depSelect?.value, arrival: arrSelect?.value } });
  };

  window.__disha_searchPilot = (query) => {
    State.pilotSearchActive = true;
    _post({ type: 'PILOT_SEARCH_STARTED', data: { query } });

    const cmboContainer = document.getElementById('pilotInCommandIdCmbo_chosen');
    if (cmboContainer) {
      cmboContainer.classList.add('chosen-container-active', 'chosen-with-drop');
      cmboContainer.style.display = 'block';
    }

    if (typeof window.getPilotList === 'function') {
      try { window.getPilotList(query, 'pilotInCommandIdCmbo'); } catch(e) {}
    }

    const cmboChosenInput = document.querySelector('#pilotInCommandIdCmbo_chosen .chosen-search-input');
    if (cmboChosenInput) {
      cmboChosenInput.value = query;
      cmboChosenInput.dispatchEvent(new Event('input', { bubbles: true }));
    }

    const picSel = document.getElementById(F.pic);
    if (picSel) {
      const mo = new MutationObserver(() => {
        const opts = Array.from(picSel.options)
          .filter(o => o.value && o.value !== '-1' && o.value !== '0')
          .map(o => ({ v: o.value, t: o.text.trim() }));
        if (opts.length > 0) {
          mo.disconnect();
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
        else _post({ type: 'PILOT_SEARCH_NO_RESULTS', data: { query } });
      }, 4000);
    }
  };

  window.__disha_selectPilot = async (value) => {
    const picSel = await waitForEl(F.pic);
    if (!picSel) return;

    const opt = Array.from(picSel.options).find(o => o.value === value);
    const text = opt ? opt.text.trim() : value;

    State.pilotSelected = true;
    _post({ type: 'PILOT_SELECTION_STARTED', data: { value, text } });

    picSel.value = value;
    if (typeof jQuery !== 'undefined') {
      jQuery('#pilotInCommandIdCmbo').val(value).trigger('chosen:updated');
    }
    if (typeof jQuery !== 'undefined') {
      jQuery('#pilotInCommandIdCmbo').trigger('change');
    }

    await sleep(250); 
    try {
      const token = document.querySelector("meta[name='_csrf']")?.getAttribute('content') || '';
      const category = document.getElementById('categoryHelicopter')?.checked ? '4000006' : '4000007';
      const url = 'web?requestType=ApplicationRH&actionVal=loadCplDetails&queryType=Select&screenId=4000006&_csrf=' + token + '&pilotInCommandId=' + value + '&aircraftCategory=' + category;
      fetch(url, { method: 'POST', credentials: 'same-origin' })
        .then(r => r.json())
        .then(data => {
          const licNo = data.cplLicenseNo || data.licenseNo || '';
          if (licNo) {
            const licField = document.getElementById('picLicenseNo');
            if (licField) {
              licField.removeAttribute('disabled');
              const ns = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
              if (ns) ns.call(licField, licNo); else licField.value = licNo;
              ['input','change'].forEach(t => licField.dispatchEvent(new Event(t, { bubbles: true })));
            }
          }
          _post({ type: 'PILOT_SELECTED', data: { v: value, text, licenseNo: licNo, success: true } });
        });
    } catch(e) {
      _post({ type: 'PILOT_SELECTED', data: { v: value, text, licenseNo: '', success: true } });
    }
  };

  window.__disha_fillFlight = async (flight, manualSettings = {}) => {
    const formReady = await waitForEl(F.depDate);
    if (!formReady) {
       _post({ type: 'ADD_ERROR', data: 'DGCA Form not ready' });
       return;
    }

    const today = new Date();
    const dateToUse = manualSettings.date || flight.date || String(today.getDate()).padStart(2,'0') + '/' + String(today.getMonth()+1).padStart(2,'0') + '/' + today.getFullYear();
    const depTime = manualSettings.depTime || flight.depTime;
    const arrTime = manualSettings.arrTime || flight.arrTime;
    const departure = manualSettings.departure || flight.departure;
    const arrival = manualSettings.arrival || flight.arrival;
    const landings = manualSettings.landings || '1';
    const flightTimeType = manualSettings.flightTimeType;
    
    // Calculate Overnight arrival date
    let arrDateToUse = dateToUse;
    if (depTime && arrTime) {
      const toMins = t => { const [h,m] = t.split(':').map(Number); return h*60+m; };
      if (toMins(arrTime) < toMins(depTime)) {
        const parts = dateToUse.split('/');
        if(parts.length === 3) {
            let d = new Date(parts[2], parts[1] - 1, parts[0]);
            d.setDate(d.getDate() + 1);
            arrDateToUse = String(d.getDate()).padStart(2,'0') + '/' + String(d.getMonth()+1).padStart(2,'0') + '/' + d.getFullYear();
        }
      }
    }
    
    fillField(el(F.depDate), dateToUse);
    fillField(el(F.arrDate), arrDateToUse);
    fillField(el(F.depTime), depTime);
    fillField(el(F.arrTime), arrTime);
    
    let depFilled = false, arrFilled = false;
    if (departure) depFilled = await fillAirport(F.dep, departure);
    if (arrival) arrFilled = await fillAirport(F.arr, arrival);
    
    if (!depFilled || !arrFilled) {
      _post({ type: 'AIRPORT_WARNING', data: { departure, depFilled, arrival, arrFilled } });
    }
    
    fillField(el('numberOfLandings'), landings);
    
    let dn = flightTimeType;
    if (!dn) dn = classifyTime(depTime, arrTime);
    const ftFieldId = dn === 'day' ? F.dayTime : dn === 'night' ? F.nightTime : F.bothTime;
    const ftField = el(ftFieldId);
    
    if (ftField) {
      ftField.checked = true;
      ftField.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      
      let dEl = el('flightTimeDay');
      let nEl = el('flightTimeNight');
      let totEl = el('totalFlightTime');
      
      for (let i = 0; i < 10 && (!dEl || dEl.disabled); i++) {
        await sleep(200);
        dEl = el('flightTimeDay');
        nEl = el('flightTimeNight');
        totEl = el('totalFlightTime');
      }

      const totVal = calcDur(depTime, arrTime);

      if (dn === 'both') {
        if (dEl && manualSettings.dayDuration) fillField(dEl, manualSettings.dayDuration);
        if (nEl && manualSettings.nightDuration) fillField(nEl, manualSettings.nightDuration);
      } else if (dn === 'day') {
        if (dEl) fillField(dEl, totVal);
        if (nEl) fillField(nEl, '00:00');
      } else if (dn === 'night') {
        if (dEl) fillField(dEl, '00:00');
        if (nEl) fillField(nEl, totVal);
      }
      
    // Let DGCA run its buggy math scripts...
      await sleep(800); 
      
      // ...Then OVERRIDE the total box without enabling it (avoids DGCA double-counting)
      if (totEl && totVal !== '00:00') {
         // totEl.value = totVal; // Hard assignment without triggering events
         highlightField(totEl);
      }
    }
    
    const commEl = el('flyCommercialId');
    if (commEl) { commEl.checked = true; commEl.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    await sleep(200);
    
    const exEl = await waitForEl('exerciseTypeId');
    if (exEl) {
      for (const o of exEl.options) {
        if (o.text.includes('General') || o.text.includes('Line Flying')) {
          await setChosen('exerciseTypeId', o.value);
          break;
        }
      }
    }
    
    const actInst = el(F.actInst);
    if (actInst && !actInst.checked) {
      actInst.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await sleep(150);
      if (!actInst.checked) { actInst.checked = true; }
    }
    await sleep(500);
    
    const dur2 = calcDur(depTime, arrTime);
    if (dur2 && dur2 !== '00:00') {
      let actTimeEl = el(F.actInstTime);
      for (let i = 0; i < 5 && !actTimeEl; i++) { await sleep(300); actTimeEl = el(F.actInstTime); }
      if (actTimeEl) fillField(actTimeEl, dur2); 
    }
    
    const picWanted = manualSettings.pic !== undefined ? manualSettings.pic : true;
    const pilotPIC = document.getElementById('pilotFuncPic');
    if (pilotPIC) {
      pilotPIC.checked = picWanted;
      try { if (typeof window.showHidePilotInCmd === 'function') window.showHidePilotInCmd(); } catch(e) {}
    }
    
    if (manualSettings.registration) { 
      await setChosen(F.reg, manualSettings.registration);
      await sleep(500); 
    }
    
    if (manualSettings.copilot && typeof window.__disha_searchPilot === 'function') {
      window.__disha_searchPilot(manualSettings.copilot);
      await sleep(800);
      if (window.__disha_selectPilot) {
        await window.__disha_selectPilot(manualSettings.copilot);
        await sleep(500);
      }
    }
    
    _post({ type: 'MANUAL_FILL_SUCCESS', data: flight.flightNumber });
  };

  window.__disha_updateField = async (field, value) => {
    
    const fieldMap = {
      'departure': { id: 'tkoffAerodrome', type: 'airport', selector: '#tkoffAerodrome, #tkoffAerodrome_chosen .chosen-single span' },
      'arrival': { id: 'lndgAerodrome', type: 'airport', selector: '#lndgAerodrome, #lndgAerodrome_chosen .chosen-single span' },
      'depTime': { id: 'departuretime', type: 'input' },
      'arrTime': { id: 'arrivaltime', type: 'input' },
      'date': { id: 'departuredate', type: 'input' },
      'landings': { id: 'numberOfLandings', type: 'input' },
      'registration': { id: 'aircraftRegMstId', type: 'select' },
      'copilot': { id: 'pilotInCommandIdCmbo', type: 'select' },
      'dayDuration': { id: 'flightTimeDay', type: 'input' },
      'nightDuration': { id: 'flightTimeNight', type: 'input' }
    };
    
    const mapping = fieldMap[field];
    if (!mapping) return;
    
    if (mapping.type === 'airport') {
      if (value && value.length >= 3) {
        const filled = await fillAirport(mapping.id, value);
        if (filled) {
          if (field === 'departure' && typeof window.getAerodromeDetail === 'function') window.getAerodromeDetail('tkoffAerodrome');
          if (field === 'arrival' && typeof window.getAerodromeDetail === 'function') window.getAerodromeDetail('lndgAerodrome');
          _post({ type: 'FIELD_UPDATE_SUCCESS', data: { field, value } });
        }
      }
      return; 
    }
    
    const element = el(mapping.id);
    if (!element) return;
    
    if (element.tagName === 'SELECT') {
      let selected = false;
      for (let i = 0; i < element.options.length; i++) {
        if (element.options[i].value === value || element.options[i].text.includes(value)) {
          element.selectedIndex = i;
          selected = true;
          break;
        }
      }
      
      if (selected) {
        element.dispatchEvent(new Event('change', { bubbles: true }));
        if (typeof jQuery !== 'undefined' && jQuery(element).data('chosen')) jQuery(element).trigger('chosen:updated');
        
        if (field === 'registration') {
          if (typeof window.getAircraftType === 'function') window.getAircraftType(value);
          if (typeof window.getAircraftDetails === 'function') window.getAircraftDetails(value);
        }
        _post({ type: 'FIELD_UPDATE_CONFIRMED', data: { field, value } });
      } else {
        if (field === 'copilot' && typeof window.__disha_searchPilot === 'function') window.__disha_searchPilot(value);
      }
    }
    highlightField(element, '#10b981');
  };
  
  window.__disha_selectReg = async (value) => {
    await setChosen(F.reg, value);
    const sel = el(F.reg);
    const text = sel?.options[sel.selectedIndex]?.text?.trim() || value;
    _post({ type: 'REG_SELECTED', data: text });
  };

  window.__disha_togglePIC = (checked) => {
    State.picEnabled = checked;
    const picEl = el(F.func);
    if (picEl) {
      picEl.checked = checked;
      try { if (typeof window.showHidePilotInCmd === 'function') window.showHidePilotInCmd(); } catch(e) {}
      try { if (typeof window.checkPic === 'function') window.checkPic(); } catch(e) {}
      try { if (typeof window.fnCheckPicByVirtue === 'function') window.fnCheckPicByVirtue(); } catch(e) {}
      if (typeof jQuery !== 'undefined') jQuery(picEl).trigger('change');
      
      if (checked) {
        setTimeout(() => {
          try { if (typeof window.getPilotList === 'function') window.getPilotList('', 'pilotInCommandIdCmbo'); } catch(e) {}
          const cmboContainer = document.getElementById('pilotInCommandIdCmbo_chosen');
          if (cmboContainer) {
            cmboContainer.classList.add('chosen-container-active', 'chosen-with-drop');
            cmboContainer.style.display = 'block';
          }
        }, 500);
      } else {
        const coPilotSelect = document.getElementById('pilotInCommandIdCmbo');
        if (coPilotSelect) {
          coPilotSelect.value = '-1';
          if (typeof jQuery !== 'undefined') jQuery(coPilotSelect).trigger('chosen:updated');
          coPilotSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      highlightField(picEl, checked ? '#10b981' : '#f59e0b');
    }
  };

  window.__disha_setVerification = async () => {
    await setChosen(F.verRole, '5006000296');
    await sleep(300);
    const nameEl = el(F.verName);
    if (nameEl) {
      for (const o of nameEl.options) {
        if (o.value === 'OOPRM20200000030042') { await setChosen(F.verName, 'OOPRM20200000030042'); break; }
      }
    }
    await sleep(300);
    const cbEl = el(F.verStatus);
    if (cbEl && !cbEl.checked) {
      cbEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await sleep(150);
      if (!cbEl.checked) { cbEl.checked = true; }
    }
    _post({ type: 'VERIFICATION_DONE' });
  };

  window.__disha_addEntry = async () => {
    
    let addBtn = el(F.addBtn);
    if (!addBtn) { addBtn = document.getElementById('btnAddAppTrnElbLndgTkOffDtl'); }
    if (!addBtn) { addBtn = document.querySelector('button[value="Add"]'); }
    if (!addBtn) { addBtn = document.querySelector('button[name="btnAddAppTrnElbLndgTkOffDtl"]'); }
    
    if (!addBtn) {
      _post({ type: 'ADD_ERROR', data: 'ADD button not found' });
      return;
    }

    await window.__disha_setVerification();
    await sleep(300);

    const dTime = el('departuretime')?.value;
    const aTime = el('arrivaltime')?.value;
    const tEl = el('totalFlightTime');
    if (dTime && aTime && tEl) {
        const trueTot = calcDur(dTime, aTime);
        if (trueTot !== '00:00') tEl.value = trueTot; 
    }

   const snapshotData = window.__disha_snapshot();
    
    // FIX DOUBLE COUNTING: Clear DGCA's native totalFlightTime right before submission
    if (tEl) {
        tEl.value = '';
    }

    if (typeof window.fnAddAppTrnElbLndgTkOffDtl === 'function') {
      window.fnAddAppTrnElbLndgTkOffDtl(addBtn);
    } else {
      addBtn.click();
    }
    
    await sleep(800);
    _post({ type: 'ADD_COMPLETE', data: snapshotData });
  };

  window.__disha_submit = () => {
    const btn = el(F.submitBtn) || el('btnAddSubmit');
    if (!btn) { _post({ type: 'ADD_ERROR', data: 'Submit button not found' }); return; }
    btn.click();
    setTimeout(() => _post({ type: 'SUBMIT_DONE' }), 1200);
  };

window.__disha_deleteLastEntry = () => {
    _log('🗑️ Attempting to delete last entry...');
    
    // Exact EGCA na delete link ne shodhiye
    const links = Array.from(document.querySelectorAll('a'));
    const deleteBtns = links.filter(a => a.getAttribute('onclick') && a.getAttribute('onclick').includes('deleteRowFromappTrnElbTkoffDtlBean'));
    
    // Hidden template rows ne ignore karva mate visible check
    const visibleBtns = deleteBtns.filter(b => b.offsetWidth > 0 || b.offsetHeight > 0 || b.getClientRects().length > 0);
    const targetBtns = visibleBtns.length > 0 ? visibleBtns : deleteBtns;

    if (targetBtns.length > 0) {
      const lastBtn = targetBtns[targetBtns.length - 1]; // Chhelli entry
      
      try {
        // 1. Pela native click try kariye
        lastBtn.click();
        
        // 2. Jo native click kam na kare to direct javascript function fire kariye (Fail-safe)
        if (typeof window.deleteRowFromappTrnElbTkoffDtlBean === 'function') {
            window.deleteRowFromappTrnElbTkoffDtlBean(lastBtn);
        }
        
        _post({ type: 'ENTRY_DELETED', data: 'Deleted the last entry.' });
        _log('✅ Exact EGCA Delete button triggered.');
      } catch (e) {
        _log('❌ Error triggering delete: ' + e.message);
      }
    } else {
      _log('❌ Delete button not found in DOM.');
      _post({ type: 'ADD_ERROR', data: 'Could not find the EGCA delete button.' });
    }
  };

  window.__disha_waitForRegistration = async () => {
    let attempts = 0;
    while (attempts < 20) {
      const regSelect = document.getElementById('aircraftRegMstId');
      if (regSelect && regSelect.options.length > 1) {
        const options = Array.from(regSelect.options).filter(o => o.value !== '-1');
        if (options.length > 0) {
          _post({ type: 'REGISTRATION_OPTIONS_LOADED', data: options.map(o => ({ value: o.value, text: o.text })) });
          return true;
        }
      }
      await sleep(500);
      attempts++;
    }
    return false;
  };

  window.__disha_autoFTO = async () => {
    const ftoEl = await waitForEl(F.fto);
    if (!ftoEl) return;
    
    for (const o of ftoEl.options) {
      if (o.value === '${FTO_CODE}') {
        ftoEl.value = '${FTO_CODE}';
        ftoEl.dispatchEvent(new Event('change', { bubbles: true }));
        _post({ type: 'FTO_AUTO_SELECTED', data: o.text });
        await sleep(1000);
        await window.__disha_waitForRegistration();
        setTimeout(() => window.__disha_broadcast(), 500);
        return;
      }
    }
  };

  window.__disha_broadcast = () => {
    const regEl = el(F.reg);
    const picEl = el(F.pic);
    const getOpts = (sel) => {
      if (!sel) return [];
      return Array.from(sel.options).filter(o => o.value && o.value !== '-1' && o.value !== '0').map(o => ({ value: o.value, text: o.text.trim() }));
    };
    _post({ type: 'DROPDOWN_BROADCAST', data: { reg: { options: getOpts(regEl) }, copilot: { options: getOpts(picEl) } } });
  };

  window.__disha_snapshot = () => {
    const getChosen = (id) => {
      const e = el(id);
      if (!e || e.tagName !== 'SELECT') return null;
      const val = e.value;
      if (!val || val === '-1' || val === '0') return null;
      const opt = Array.from(e.options).find(o => o.value === val);
      if (opt && opt.text && !opt.text.includes('Select')) return opt.text.trim();
      return null;
    };
    
    const getValue = (id) => {
      const e = el(id);
      if (!e) return null;
      const val = e.value;
      if (!val || val === '-1' || val === '' || val === 'Select') return null;
      return val;
    };
    
    const getCheckbox = (id) => {
      const e = el(id);
      if (!e) return null;
      if (e.checked) return '✓';
      return null;
    };
    
    return [
      { l: 'FTO / Operator', v: getChosen('ftoId') || getValue('otherFtoName') },
      { l: 'Registration', v: getChosen('aircraftRegMstId') || getValue('otherAircraftRegNo') },
      { l: 'PIC', v: getCheckbox('pilotFuncPic') },
      { l: 'Co-Pilot', v: getChosen('pilotInCommandIdCmbo') || getValue('otherPilotOrExaminer') },
      { l: 'Flight Purpose', v: (() => {
        if (getCheckbox('flyCommercialId')) return 'Commercial';
        if (getCheckbox('flyNonCommercialId')) return 'Non-Commercial';
        return null;
      })() },
      { l: 'Exercise Type', v: getChosen('exerciseTypeId') || getValue('exerciseTypeName') },
      { l: 'Departure Airport', v: getChosen('tkoffAerodrome') || getValue('otherTkoffAerodrome') },
      { l: 'Departure Date', v: getValue('departuredate') },
      { l: 'Departure Time', v: getValue('departuretime') },
      { l: 'Arrival Airport', v: getChosen('lndgAerodrome') || getValue('otherLndgAerodrome') },
      { l: 'Arrival Date', v: getValue('arrivaldate') },
      { l: 'Arrival Time', v: getValue('arrivaltime') },
      { l: 'Number of Landings', v: getValue('numberOfLandings') || '1' },
      { l: 'Flight Time Type', v: (() => {
        if (getCheckbox('flyTimeIdDay')) return 'Day';
        if (getCheckbox('flyTimeIdNight')) return 'Night';
        if (getCheckbox('flyTimeIdBoth')) return 'Day + Night';
        return null;
      })() },
      { l: 'Day Duration', v: getValue('flightTimeDay') },
      { l: 'Night Duration', v: getValue('flightTimeNight') },
      { l: 'Total Duration', v: getValue('totalFlightTime') },
      { l: 'Actual Instrument', v: getCheckbox('farInstrumentActual') },
      { l: 'Actual Instrument Time', v: getValue('farInstrumentActualTime') },
      { l: 'Verifier Name', v: getChosen('verifyPersonName') }
    ];
  };

  setTimeout(() => window.__disha_autoFTO(), 1500);
  setTimeout(() => window.__disha_broadcast(), 2500);
  setTimeout(() => {
    const picElForSync = document.getElementById('pilotFuncPic');
    if (picElForSync) {
      picElForSync.addEventListener('change', (e) => {
        _post({ type: 'PIC_TOGGLED_WEB', data: e.target.checked });
      });
    }
  }, 3000);
  setTimeout(() => window.__disha_debugAirports(), 3000);
  _log('✅ ENHANCED AUTOMATION_JS v13.0 ready');
  _post({ type: 'LOGBOOK_AUTOMATION_READY' });
})();
`;