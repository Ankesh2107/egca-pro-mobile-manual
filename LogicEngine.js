// LogicEngine.js — DISHA Navigation & Automation Engine v11 ELITE
// All original logic preserved + upgraded with MutationObserver, retry logic,
// elbCurrentEntry direct ID, authorizeJump guard, analyzePage, and AJAX form detection

export const getInjectedJS = () => {
  const script = `
(function() {
  'use strict';

  // ── Global guard: prevent duplicate injections ──
  if (window.dishaEngineLoaded) {
    console.log("🛡️ DISHA Engine already loaded, skipping duplicate injection");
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

  // Patch console.log so all portal JS logs bridge to RN debugger
  const _origLog = console.log.bind(console);
  console.log = (...a) => { _origLog(...a); _log(...a); };

  _log('🛡️ DISHA Engine v11 loading...');

  // ─────────────────────────────────────────────
  // 1. UTILITIES
  // ─────────────────────────────────────────────

  // forceClick — fires full mouse event sequence (bypasses portal event guards)
  const forceClick = (el) => {
    if (!el) return;
    ['mousedown', 'mouseup', 'click'].forEach(type =>
      el.dispatchEvent(new MouseEvent(type, {
        view: window, bubbles: true, cancelable: true, buttons: 1
      }))
    );
  };

  // fillField — native HTMLInputElement value setter (bypasses React synthetic event guards)
  const fillField = (el, value) => {
    if (!el) return;
    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    if (nativeSetter) nativeSetter.call(el, value);
    else el.value = value;
    ['input', 'change', 'blur'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));
  };

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  // ─────────────────────────────────────────────
  // 2. CAPTCHA EXTRACTION
  // ─────────────────────────────────────────────
  window.extractCaptcha = () => {
    _log("🔍 Elite captcha extraction starting...");

    // Elite 10-selector array (full coverage of EGCA captcha variations)
    const captchaSelectors = [
      '#captcha',
      'img[alt*="captcha"]',
      'img[alt*="Captcha"]',
      'img[src*="captcha"]',
      'img[src*="Captcha"]',
      '.captcha img',
      '#captchaImg',
      'img[id*="captcha"]',
      'img[class*="captcha"]',
      '#CaptchaImg'
    ];

    let captchaImg   = null;
    let foundSelector = null;

    // Primary selector scan
    for (const selector of captchaSelectors) {
      const testImg = document.querySelector(selector);
      if (testImg && testImg.src) {
        captchaImg    = testImg;
        foundSelector = selector;
        _log("✅ Elite: Captcha found:", selector, "src:", testImg.src.substring(0, 80));
        break;
      }
    }

    // Full-image fallback scan
    if (!captchaImg) {
      _log("🔍 Elite: Primary selectors missed — scanning all images");
      const allImages = document.querySelectorAll('img');
      _log("🔍 Elite: Total images on page:", allImages.length);
      for (let i = 0; i < allImages.length; i++) {
        const img   = allImages[i];
        const attrs = (img.src + ' ' + img.alt + ' ' + img.id + ' ' + img.className).toLowerCase();
        if (attrs.includes('captcha')) {
          captchaImg    = img;
          foundSelector = 'fallback-image-' + i;
          _log("🔄 Elite: Fallback captcha found at index", i, "attrs:", attrs.substring(0, 80));
          break;
        }
      }

      if (!captchaImg) {
        _log("❌ Elite: No captcha found after comprehensive scan");
        _post({ type: 'captcha', error: 'No captcha found', timestamp: Date.now() });
        return;
      }
    }

    // ── Extraction method 1: Canvas ──
    const extractWithCanvas = (img) => {
      return new Promise((resolve, reject) => {
        try {
          _log("🎨 Elite: Canvas extraction method");
          const canvas = document.createElement('canvas');
          const ctx    = canvas.getContext('2d');
          const width  = img.naturalWidth  || img.width  || 200;
          const height = img.naturalHeight || img.height || 60;
          canvas.width  = width;
          canvas.height = height;

          if (img.complete && img.naturalWidth > 0) {
            _log("⚡ Elite: Image already loaded, extracting immediately");
            ctx.drawImage(img, 0, 0);
            const base64 = canvas.toDataURL('image/png');
            resolve({ method: 'canvas-immediate', base64, size: base64.length });
          } else {
            _log("⏳ Elite: Image not loaded, waiting...");
            const timeout = setTimeout(() => {
              _log("⏰ Elite: Image load timeout, forcing extraction");
              try {
                ctx.drawImage(img, 0, 0);
                const base64 = canvas.toDataURL('image/png');
                resolve({ method: 'canvas-timeout', base64, size: base64.length });
              } catch(e) { reject(new Error('Canvas timeout failed: ' + e.message)); }
            }, 3000);
            img.onload = () => {
              clearTimeout(timeout);
              _log("✅ Elite: Image loaded successfully");
              try {
                canvas.width  = img.naturalWidth  || width;
                canvas.height = img.naturalHeight || height;
                ctx.drawImage(img, 0, 0);
                const base64 = canvas.toDataURL('image/png');
                resolve({ method: 'canvas-loaded', base64, size: base64.length });
              } catch(e) { reject(new Error('Canvas loaded failed: ' + e.message)); }
            };
            img.onerror = (err) => { clearTimeout(timeout); reject(new Error('Image load failed: ' + err)); };
          }
        } catch(err) { reject(new Error('Canvas method failed: ' + err.message)); }
      });
    };

    // ── Extraction method 2: XHR ──
    const extractWithXHR = (src) => {
      return new Promise((resolve, reject) => {
        try {
          _log("🌐 Elite: XHR extraction method");
          const xhr    = new XMLHttpRequest();
          xhr.open('GET', src, true);
          xhr.responseType = 'blob';
          xhr.timeout      = 5000;
          xhr.onload = () => {
            if (xhr.status === 200) {
              const reader   = new FileReader();
              reader.onloadend = () => resolve({ method: 'xhr-success', base64: reader.result, size: reader.result.length });
              reader.onerror   = () => reject(new Error('FileReader failed'));
              reader.readAsDataURL(xhr.response);
            } else { reject(new Error('XHR status: ' + xhr.status)); }
          };
          xhr.onerror   = () => reject(new Error('XHR network error'));
          xhr.ontimeout = () => reject(new Error('XHR timeout'));
          xhr.send();
        } catch(err) { reject(new Error('XHR method failed: ' + err.message)); }
      });
    };

    // ── Extraction method 3: Direct URL fallback ──
    const extractWithURL = (src) => {
      _log("🔗 Elite: Direct URL fallback method");
      return Promise.resolve({ method: 'direct-url', base64: src, size: src.length });
    };

    // ── Send result to RN ──
    const sendCaptchaToReactNative = (result) => {
      _log("📸 Elite: Extraction result:", result.method, "size:", result.size, "success:", !result.error);
      _post({
        type:      'captcha',
        base64:    result.base64,
        method:    result.method,
        size:      result.size,
        selector:  foundSelector,
        error:     result.error || null,
        timestamp: Date.now()
      });
    };

    // ── Fallback chain: Canvas → XHR → Direct URL ──
    const executeExtraction = async () => {
      const src = captchaImg.src;
      try {
        sendCaptchaToReactNative(await extractWithCanvas(captchaImg));
      } catch(canvasErr) {
        _log("❌ Elite: Canvas failed:", canvasErr.message);
        try {
          sendCaptchaToReactNative(await extractWithXHR(src));
        } catch(xhrErr) {
          _log("❌ Elite: XHR failed:", xhrErr.message);
          try {
            sendCaptchaToReactNative(await extractWithURL(src));
          } catch(urlErr) {
            _log("❌ Elite: All methods failed:", urlErr.message);
            sendCaptchaToReactNative({ method: 'failed', error: 'All methods failed' });
          }
        }
      }
    };

    executeExtraction();
  };

  // ─────────────────────────────────────────────
  // 2b. OTP / DASHBOARD DETECTION (IIFE with guard)
  // ─────────────────────────────────────────────
  (function detectOtpOrDashboard() {
    if (window.otpDetectionRunning) return;
    window.otpDetectionRunning = true;

    const url = window.location.href;
    _log('🔍 Elite: OTP/Dashboard detection on URL:', url);

    if (!url.includes('checkLogin')) {
      _log('🔍 Elite: Not checkLogin, skipping OTP detection');
      window.otpDetectionRunning = false;
      return;
    }

    let ticks = 0;
    const MAX = 20; // 20 × 300ms = 6s
    const poll = setInterval(() => {
      ticks++;
      _log('🔍 Elite: OTP/Dashboard poll', ticks, '/', MAX);

      const otpField = document.getElementById('txt_OTPTwoFA');
      _log('🔍 Elite: OTP field check:', !!otpField);

      if (otpField) {
        clearInterval(poll);
        _log('🔐 Elite: OTP field detected');
        _post({ type: 'OTP_DETECTED' });
        return;
      }

      const body         = document.body?.innerText || '';
      const hasDashboard = body.includes('E-Log Book') || body.includes('Pilot Log') || body.includes('Dashboard');
      _log('🔍 Elite: Dashboard check:', hasDashboard, 'body len:', body.length);

      if (hasDashboard) {
        clearInterval(poll);
        _log('🏠 Elite: Dashboard content confirmed');
        _post({ type: 'DASHBOARD_READY' });
        return;
      }

      if (ticks >= MAX) {
        clearInterval(poll);
        _log('⏱️ Elite: OTP check timed out — assuming dashboard');
        _post({ type: 'DASHBOARD_READY' });
      }
    }, 300);
  })();

  // ─────────────────────────────────────────────
  // 2c. SMART CAPTCHA SCHEDULER (IIFE with guard, 8 attempts, adaptive timing)
  // ─────────────────────────────────────────────
  (function scheduleEliteExtraction() {
    if (window.captchaSchedulerRunning) return;
    window.captchaSchedulerRunning = true;

    const url = window.location.href;
    if (!url.includes('login.jsp') && !url.includes('common/login')) {
      _log("🔍 Elite: Not login page, skipping captcha scheduler");
      window.captchaSchedulerRunning = false;
      return;
    }

    _log("🚀 Elite: Smart captcha scheduler starting");
    let attempts = 0;
    const maxAttempts = 8;
    const baseInterval = 800;

    const captchaSelectors = [
      '#captcha', 'img[alt*="captcha"]', 'img[src*="captcha"]',
      '.captcha img', '#captchaImg', 'img[id*="captcha"]'
    ];

    const attemptExtraction = () => {
      attempts++;
      _log('🔄 Elite: Captcha extraction attempt', attempts + '/' + maxAttempts);

      for (const selector of captchaSelectors) {
        const img = document.querySelector(selector);
        if (img && img.src) {
          _log("✅ Elite: Captcha element detected, extracting");
          window.extractCaptcha();
          return;
        }
      }

      if (attempts >= maxAttempts) {
        _log("❌ Elite: Max attempts reached — forcing final extraction");
        setTimeout(() => {
          _log("🎯 Elite: Final forced extraction");
          window.extractCaptcha();
        }, 2000);
        return;
      }

      // Adaptive timing: increases slightly per attempt
      const nextInterval = baseInterval + (attempts * 100);
      _log('⏱️ Elite: Next attempt in', nextInterval + 'ms');
      setTimeout(attemptExtraction, nextInterval);
    };

    setTimeout(attemptExtraction, 1500);
  })();

  // ─────────────────────────────────────────────
  // 3. OTP WIRING
  // ─────────────────────────────────────────────
  window.__disha_submitOtp = (otp) => {
    const input = document.getElementById('txt_OTPTwoFA');
    const btn   = document.getElementById('submitOTPTwoFA');

    if (!input || !btn) {
      _log('❌ Elite: OTP elements not found — input:', !!input, 'btn:', !!btn);
      _post({ type: 'OTP_ERROR', reason: 'elements_not_found' });
      return;
    }

    fillField(input, String(otp));
    _log('✅ Elite: OTP field filled:', otp);

    setTimeout(() => {
      if (typeof fn_submitOTPTwoFA === 'function') fn_submitOTPTwoFA();
      else btn.click();
      _log('🚀 Elite: OTP submitted');
      _post({ type: 'OTP_SUBMITTED' });
    }, 150);
  };

  // ─────────────────────────────────────────────
  // 4. PAGE ANALYSIS (called by App.js on nav changes)
  // ─────────────────────────────────────────────
  window.__disha_analyzePage = () => {
    const url  = window.location.href.toLowerCase();
    const body = document.body?.innerText || '';
    _post({
      type: 'PAGE_ANALYSIS',
      data: {
        url,
        hasOTP:       !!document.getElementById('txt_OTPTwoFA'),
        hasDash:      url.includes('checklogin') || body.includes('E-Log Book') || body.includes('Dashboard'),
        hasForm:      !!document.getElementById('btnAddAppTrnElbLndgTkOffDtl'),
        hasSelection: !!document.getElementById('elbScheduledNonScheduled') || body.includes('E-Log Book Entry Type'),
        urlContainsOtp: /twofactor|otppage|otptwofa|twofa|2fa/.test(url),
        hasOtpElement:  !!document.getElementById('txt_OTPTwoFA'),
      }
    });
  };

  // ─────────────────────────────────────────────
  // 5. NAVIGATOR (Direct menuAct mode)
  // ─────────────────────────────────────────────
  (function() {
    _log("🧭 Navigator v12: Direct menuAct mode");

    const tryDirectLoad = () => {
      if (window.navigatorComplete) return;
      const url = window.location.href;
      if (!url.includes('checkLogin')) return;

      if (typeof window.menuAct !== 'function') {
        _log('⏳ menuAct not ready yet, retrying...');
        return;
      }

      _log('🚀 Direct loading Fill E-Log Book via menuAct...');
      window.navigatorComplete = true;

      window.menuAct(
        'web?requestType=ApplicationRH&actionFlag=loadPilotelogbook&menuCode=90000524&auditUSFlag=true'
      );
      if (typeof window.showProgressbar === 'function') window.showProgressbar();

      // Watch for selection page to appear via MutationObserver
      const obs = new MutationObserver(() => {
        const body = document.body?.innerText || '';
        if (body.includes('E-Log Book Entry Type') || 
            document.getElementById('elbScheduledNonScheduled')) {
          obs.disconnect();
          _log('✅ Selection page loaded via menuAct');
          _post({ type: 'TARGET_REACHED' });
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });

      // Fallback timeout
      setTimeout(() => {
        obs.disconnect();
        const body = document.body?.innerText || '';
        if (body.includes('E-Log Book Entry Type') || 
            document.getElementById('elbScheduledNonScheduled')) {
          _log('✅ Selection page confirmed via timeout fallback');
          _post({ type: 'TARGET_REACHED' });
        } else {
          _log('❌ Selection page not found after 5s');
          _post({ type: 'NAV_ERROR', reason: 'selection_page_not_loaded' });
        }
      }, 5000);
    };

    // Poll until menuAct is available and we're on checkLogin
    const pulse = setInterval(() => {
      if (window.navigatorComplete) { clearInterval(pulse); return; }
      tryDirectLoad();
    }, 500);

    // Stop after 30s
    setTimeout(() => clearInterval(pulse), 30000);

  })();

  // ─────────────────────────────────────────────
  // 6. AUTHORIZE JUMP (from original + guard + elbCurrentEntry direct ID + retry on disabled)
  // ─────────────────────────────────────────────
  window.__disha_authorizeJump = () => {
    // Guard: prevent double-execution
    if (window.authorizeJumpRunning) {
      _log('⚠️ Elite: __disha_authorizeJump already running, ignoring duplicate call');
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

    // ── Primary: direct ID lookup ──
    scheduledRadio    = document.getElementById('elbScheduledNonScheduled');
    currentEntryRadio = document.getElementById('elbCurrentEntry');

    if (scheduledRadio)    _log('✅ Elite: elbScheduledNonScheduled found by ID');
    if (currentEntryRadio) _log('✅ Elite: elbCurrentEntry found by ID');

    // ── Fallback 1: name='elbSubTypeEntry' value='1' ──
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
        // Log all elogbookEntryType radios (from original)
        if (name === 'elogbookEntryType') {
          _log('🎯 elogbookEntryType radio ' + i + ': value=' + value + ' checked=' + r.checked + ' label=' + label.substring(0, 50));
        }
      });
    }

    // ── Fallback 2: value containing 'current' ──
    if (!currentEntryRadio) {
      allRadios.forEach(r => {
        const v = (r.getAttribute('value') || '').toLowerCase();
        if (v.includes('current')) {
          currentEntryRadio = r;
          _log('✅ Elite: Current entry radio found by value containing "current"');
        }
      });
    }

    // ── Fallback 3: second radio in elogbookEntryType group ──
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

    // Step 1: Select Scheduled/Non-Scheduled
    if (!scheduledRadio.checked) {
      _log('🖱️ Elite: Clicking elbScheduledNonScheduled');
      scheduledRadio.click();
    }

    setTimeout(() => {
      // Step 2: Select Current Entry
      if (!currentEntryRadio.checked) {
        _log('🖱️ Elite: Clicking currentEntryRadio');
        currentEntryRadio.click();
      }

      setTimeout(() => {
        // Step 3: Find btnElbNext
        const nextButton = document.getElementById('btnElbNext');
        _log('🔍 Elite: btnElbNext found:', !!nextButton, nextButton ? 'disabled:' + nextButton.disabled : '');

        if (!nextButton) {
          window.authorizeJumpRunning = false;
          _post({ type: 'NAV_ERROR', reason: 'btnElbNext_not_found' });
          return;
        }

        _log('📎 btnElbNext — tag:', nextButton.tagName, 'type:', nextButton.type, 'text:', nextButton.textContent?.trim(), 'disabled:', nextButton.disabled, 'class:', nextButton.className);

        // Step 4: Wait for button to enable, with retry
        let retryCount = 0;
        const maxRetries = 5;
        const tryClick = () => {
          retryCount++;
          _log('🔍 Elite: btnElbNext enable check', retryCount + '/' + maxRetries, '— disabled:', nextButton.disabled);

          if (!nextButton.disabled) {
            _log('🖱️ Elite: Clicking btnElbNext');
            nextButton.click();

            // Step 5: Detect logbook form load (URL or DOM)
            setTimeout(() => {
              _log('🔍 URL after btnElbNext:', window.location.href);
              _log('📄 Content after btnElbNext:', document.body?.innerText?.substring(0, 100));

              if (isLogbookFormLoaded()) {
                _log('✅ Elite: Logbook form confirmed');
                window.authorizeJumpRunning = false;
                _post({ type: 'LOGBOOK_FORM_ENTERED' });
                return;
              }

              // AJAX load fallback: MutationObserver watches for logbook form DOM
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

              // Final timeout: report failure or success based on input count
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
            // Log radio states for debugging (from original)
            _log('📊 Radio states — elbScheduledNonScheduled:', document.getElementById('elbScheduledNonScheduled')?.checked,
                 'elbCurrentEntry:', document.getElementById('elbCurrentEntry')?.checked);
            window.authorizeJumpRunning = false;
            _post({ type: 'NAV_ERROR', reason: 'btnElbNext_still_disabled' });
          }
        };

        setTimeout(tryClick, 1000);

      }, 500);
    }, 500);
  };

  // Helper: isLogbookFormLoaded (used by authorizeJump + MutationObserver)
  const isLogbookFormLoaded = () => {
    const body = document.body?.innerText || '';
    if (body.includes('Aircraft Registration') || body.includes('Date of Flight') || body.includes('Flight Details')) return true;
    if (document.getElementById('ftoId') || document.getElementById('aircraftRegMstId') || document.getElementById('departuretime')) return true;
    const inputs = document.querySelectorAll('input[type="text"], input[type="date"], select, textarea');
    return inputs.length > 5;
  };

  // ─────────────────────────────────────────────
  // 7. RESET (smart — preserves navigation progress, from original)
  // ─────────────────────────────────────────────
  window.__disha_reset = () => {
    // Preserve progress if target already reached
    if (window.navigatorComplete) {
      _log('🔄 Elite: Reset called — target already reached, preserving state');
      return;
    }

    // Preserve progress if E-Log Book or Fill link already clicked
    const elogButton = document.querySelector('[data-nav-click="true"]');
    const fillLink   = document.querySelector('[data-navigated="true"]');
    if (elogButton || fillLink) {
      _log('🔄 Elite: Reset — preserving navigation progress (elogButton:', !!elogButton, 'fillLink:', !!fillLink, ')');
      return;
    }

    // Reset detection guards only if no progress
    window.otpDetectionRunning  = false;
    window.captchaSchedulerRunning = false;
    window.authorizeJumpRunning    = false;
    _log('🔄 Elite: Full reset — no progress to preserve');
  };

  // ─────────────────────────────────────────────
  // 8. ERROR SUPPRESSION (known portal noise — from original)
  // ─────────────────────────────────────────────
  window.addEventListener('error', (e) => {
    const known = ['selectpicker', 'getMeName', 'maxlength', 'dgltContent'];
    if (known.some(k => (e.message || '').includes(k))) {
      e.preventDefault();
      return true;
    }
  }, true);

  // ─────────────────────────────────────────────
  // READY
  // ─────────────────────────────────────────────
  _log('✅ Elite DISHA Engine v11 ready');
  _post({ type: 'ENGINE_READY', timestamp: Date.now() });

})();
  `;

  return script;
};
