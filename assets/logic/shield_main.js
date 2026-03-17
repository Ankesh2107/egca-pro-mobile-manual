// shield_main.js - Emergency Protection Shield
(function() {
    console.log("🛡️ eGCA Shield: Active");

    // ==================== KNOWN MISSING FUNCTIONS ====================
    window.getMeName = () => "AIX_PILOT";
    window.onloadCallback = () => true;
    window.loadServiceDeliveryTimeline = () => {};
    if (window.parent && window.parent !== window) {
        try { window.parent.onload = () => true; } catch(e) {}
    }

    // ==================== FIX jQuery PLUGIN CRASHES ====================
    const patchJQuery = () => {
        if (!window.jQuery) return;

        if (!window.jQuery.fn.selectpicker) {
            window.jQuery.fn.selectpicker = function() { return this; };
        }

        // ✅ KEY FIX: maxlength.min.js crashes when its tooltip container
        // is undefined (caused by HUD layout shifting EGCA's DOM).
        // We wrap jQuery's html() to silently catch this.
        if (!window.jQuery.fn._hudPatched) {
            window.jQuery.fn._hudPatched = true;
            const originalHtml = window.jQuery.fn.html;
            window.jQuery.fn.html = function(value) {
                try {
                    return originalHtml.apply(this, arguments);
                } catch (e) {
                    console.log("🛡️ Shield: Caught jQuery .html() crash:", e.message?.substring(0, 60));
                    return this;
                }
            };
        }
    };

    patchJQuery();
    setTimeout(patchJQuery, 500);
    setTimeout(patchJQuery, 1500);
    setTimeout(patchJQuery, 3000);

    // ==================== GLOBAL ERROR SUPPRESSOR ====================
    window.addEventListener('error', (e) => {
        const msg = e.message || '';
        const src = e.filename || '';
        const known = [
            'selectpicker', 'getMeName', 'loadServiceDeliveryTimeline',
            "Cannot read properties of undefined (reading 'html')",
            'onloadCallback', 'maxlength'
        ];
        if (known.some(k => msg.includes(k) || src.includes(k))) {
            e.preventDefault();
            e.stopPropagation();
            console.log("🛡️ Shield: Suppressed:", msg.substring(0, 80));
            return true;
        }
    }, true);

    window.addEventListener('unhandledrejection', (e) => {
        const reason = String(e.reason || '');
        if (reason.includes('selectpicker') || reason.includes('getMeName')) {
            e.preventDefault();
        }
    });

    // ==================== OTP SUBMIT FIX ====================
    window.addEventListener('EXECUTE_ELITE_SUBMIT', () => {
        if (typeof window.submitOTPTwoFA === 'function') {
            window.submitOTPTwoFA();
        } else {
            document.querySelector('button[onclick*="OTP"], #submitOTPTwoFA')?.click();
        }
    });

    console.log("🛡️ Shield: All protections active");
})();