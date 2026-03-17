// bridge.js - Synchronizes HUD with eGCA Authentication
(function() {
    console.log("✈️ Bridge: Authentication Layer Active");

    // ==================== UTILITIES ====================
    const getShadowRoot = () => document.getElementById('egca-pro-root')?.shadowRoot;
    const getEl = (id) => getShadowRoot()?.getElementById(id);

    const setNativeValue = (element, value) => {
        if (!element) return;
        
        // Bypass React/jQuery listeners
        const setter = Object.getOwnPropertyDescriptor(element, 'value')?.set || 
                     Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value')?.set;
        
        if (setter) {
            setter.call(element, value);
        } else {
            element.value = value;
        }
        
        // Trigger all possible events
        ['input', 'change', 'blur', 'keyup', 'keydown'].forEach(ev => 
            element.dispatchEvent(new Event(ev, { bubbles: true }))
        );
    };

    // ==================== SYNC LOGIN FIELDS ====================
    const syncLoginFields = () => {
        const shadow = getShadowRoot();
        if (!shadow) return;

        const loginBtn = shadow.getElementById('login-btn');
        if (!loginBtn || loginBtn.dataset.hooked === 'true') return;

        console.log("🔗 Bridge: Hooking login button");
        loginBtn.dataset.hooked = 'true';

        loginBtn.addEventListener('click', () => {
            // Get values from HUD
            const userId = shadow.getElementById('aix-id')?.value;
            const password = shadow.getElementById('aix-pass')?.value;
            const captcha = shadow.getElementById('aix-captcha-code')?.value;

            // Find native eGCA fields
            const nativeUser = document.getElementById('username');
            const nativePass = document.getElementById('password');
            const nativeCaptcha = document.getElementById('txt_Captcha');
            const loginButton = document.querySelector('button[onclick*="Submit"], #btnLogin');

            if (userId && password && captcha && nativeUser && nativePass && nativeCaptcha) {
                console.log("🔐 Bridge: Injecting credentials");
                
                setNativeValue(nativeUser, userId);
                setNativeValue(nativePass, password);
                setNativeValue(nativeCaptcha, captcha);
                
                // Trigger login
                setTimeout(() => {
                    if (loginButton) loginButton.click();
                }, 200);
            }
        });
    };

    // ==================== SYNC OTP FIELDS ====================
    const syncOTPFields = () => {
        const shadow = getShadowRoot();
        if (!shadow) return;

        const verifyBtn = shadow.getElementById('verify-btn');
        if (!verifyBtn || verifyBtn.dataset.hooked === 'true') return;

        console.log("🔗 Bridge: Hooking OTP button");
        verifyBtn.dataset.hooked = 'true';

        // Auto-format OTP input
        const otpInput = shadow.getElementById('otp-unified');
        if (otpInput && !otpInput.dataset.hooked) {
            otpInput.dataset.hooked = 'true';
            otpInput.addEventListener('input', (e) => {
                e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 6);
            });
        }

        verifyBtn.addEventListener('click', () => {
            const token = shadow.getElementById('otp-unified')?.value.trim();
            
            // Find native OTP field (multiple possible selectors)
            const nativeOTP = document.querySelector(
                'input[id*="otp" i], #txt_otp, #txt_OTPTwoFA, input[name="otp"]'
            );
            
            const submitBtn = document.querySelector(
                'button[onclick*="OTP"], #btn_send_otp, #submitOTPTwoFA, button[type="submit"]'
            );

            if (token?.length === 6 && nativeOTP && submitBtn) {
                console.log("🔐 Bridge: Submitting OTP");
                setNativeValue(nativeOTP, token);
                
                // Signal navigator to proceed
                sessionStorage.setItem('overlaps_nav_pending', 'true');
                
                setTimeout(() => {
                    submitBtn.click();
                }, 200);
            }
        });
    };

    // ==================== SYNC ERROR MESSAGES ====================
    const syncErrors = () => {
        const shadow = getShadowRoot();
        if (!shadow) return;

        const errorBox = shadow.getElementById('login-error');
        if (!errorBox) return;

        // Look for eGCA error messages
        const dgcaError = document.getElementById('incCaptcha')?.innerText ||
                         document.querySelector('.error, .errorMessage, #errorMsg')?.innerText;

        if (dgcaError && dgcaError.trim().length > 2) {
            errorBox.innerText = `⚠️ ${dgcaError.trim()}`;
            errorBox.style.display = 'block';
        } else {
            errorBox.style.display = 'none';
        }
    };

    // ==================== STAGE DETECTION ====================
    const detectStage = () => {
        const shadow = getShadowRoot();
        if (!shadow) return;

        const url = window.location.href;
        const bodyText = document.body?.innerText || "";
        const dashboard = shadow.querySelector('.dashboard');

        if (!dashboard) return;

        // Check for OTP field
        const hasOTP = !!document.querySelector('input[id*="otp" i], #txt_otp, #txt_OTPTwoFA');
        const hasLogin = !!document.getElementById('username');

        if (url.includes("checkLogin")) {
            if (hasOTP) {
                dashboard.setAttribute('data-stage', 'otp');
                syncOTPFields();
            } else if (!hasLogin && !bodyText.includes("Captcha")) {
                dashboard.setAttribute('data-stage', 'navigating');
                sessionStorage.setItem('overlaps_nav_pending', 'true');
            } else {
                dashboard.setAttribute('data-stage', 'limbo');
            }
        } else if (hasLogin) {
            dashboard.setAttribute('data-stage', 'login');
            syncLoginFields();
        }
    };

    // ==================== INITIALIZE ====================
    const init = () => {
        console.log("🚀 Bridge: Starting synchronization");
        
        // Run immediately
        detectStage();
        syncErrors();

        // Watch for changes
        const observer = new MutationObserver(() => {
            detectStage();
            syncErrors();
        });
        
        observer.observe(document.documentElement, { 
            childList: true, 
            subtree: true 
        });

        // Fallback interval
        setInterval(() => {
            detectStage();
            syncErrors();
        }, 500);
    };

    // Start when UI is loaded
    window.addEventListener('EGCA_UI_LOADED', init);
    
    // Also try immediately in case event already fired
    if (document.getElementById('egca-pro-root')?.shadowRoot) {
        init();
    }
})();