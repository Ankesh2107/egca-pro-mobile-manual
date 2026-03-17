// navigator.js - Intelligent Navigation Engine
(function() {
    console.log("🧭 Navigator: Online");

    // ==================== UTILITIES ====================
    const forceClick = (el) => {
        if (!el) return;
        
        // Trigger all possible click events
        ['mousedown', 'mouseup', 'click'].forEach(type => {
            el.dispatchEvent(new MouseEvent(type, {
                view: window,
                bubbles: true,
                cancelable: true,
                buttons: 1
            }));
        });
    };

    // ==================== NAVIGATION LOGIC ====================
    const navigate = () => {
        const url = window.location.href;
        const pageText = document.body?.innerText || "";

        // Target Check
        if (pageText.includes("E-Log Book Entry Type") || url.includes("entryTypeSelection")) {
            if (!window.navigatorComplete) {
                console.log("✅ Navigator: Mission Accomplished");
                window.navigatorComplete = true;
            }
            return;
        }

        // PHASE 1: Find Sidebar Parent
        const allElements = Array.from(document.querySelectorAll('a, span, .nav-link'));
        const elogButton = allElements.find(el => el.textContent.trim() === 'E-Log Book');

        if (elogButton && !elogButton.dataset.navClick) {
            console.log("🚀 Navigator: Opening Sidebar...");
            elogButton.dataset.navClick = "true";
            forceClick(elogButton);
            return; 
        }

        // PHASE 2: Tactical Wait for Sub-Menu
        if (elogButton && elogButton.dataset.navClick === "true") {
            // Find ALL links again (the sub-menu links are often injected dynamically)
            const subLinks = Array.from(document.querySelectorAll('a, span, li, button'));
            
            // Try multiple possible text variations
            const fillLogLink = subLinks.find(el => {
                const text = el.textContent?.trim() || '';
                return text === 'Pilot E-Log Book' || 
                       text === 'Fill E-Log Book' || 
                       text.includes('Pilot E-Log Book') ||
                       text.includes('Fill E-Log Book');
            });

            // ELITE FIX: Check if the element is actually visible to the user
            if (fillLogLink && fillLogLink.offsetParent !== null && !fillLogLink.dataset.navigated) {
                console.log("🎯 Navigator: Target", fillLogLink.textContent.trim(), "Locked & Visible");
                fillLogLink.dataset.navigated = "true";
                
                // Wait 800ms for eGCA's slow animations to finish
                setTimeout(() => {
                    forceClick(fillLogLink);
                    console.log("⚡ Navigator: Final Strike Executed");
                }, 800);
            }
        }
    };

    // ==================== START ====================
    const pulse = setInterval(() => {
        if (window.navigatorComplete) {
            clearInterval(pulse);
            return;
        }
        navigate();
    }, 600);
})();