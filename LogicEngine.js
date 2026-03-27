// LogicEngine.js — DISHA Navigation & Automation Engine v12 (Enhanced with Bidirectional Sync)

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