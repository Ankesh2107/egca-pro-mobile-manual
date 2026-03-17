// ─────────────────────────────────────────────
// ELITE NAVIGATOR - Complete Implementation
// ─────────────────────────────────────────────

(function() {
  'use strict';

  // ── CONFIGURATION
  const CONFIG = {
    pollInterval: 800,
    maxPolls: 25,
    waitAfterClick: 1500,
    targetUrl: 'checkLogin',
    logbookUrl: 'loadPilotelogbook',
    selectionTab: 'tab-1'
  };

  // ── STATE
  let pollCount = 0;
  let navigatorState = 'IDLE';
  let targetReached = false;

  // ── UTILITIES
  const log = (msg, data) => {
    console.log(`[ELITE] ${msg}`, data || '');
  };

  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  const forceClick = (element) => {
    if (!element) return false;
    
    try {
      element.click();
      return true;
    } catch (e) {
      log('Click failed', e);
      return false;
    }
  };

  // ── ELEMENT DETECTION
  const detectPageType = () => {
    const url = window.location.href;
    const body = document.body?.innerText || '';
    
    if (url.includes('login.jsp')) return 'LOGIN';
    if (url.includes(CONFIG.targetUrl) && body.includes('OTP')) return 'OTP';
    if (url.includes(CONFIG.targetUrl) && body.includes('Dashboard')) return 'DASHBOARD';
    if (url.includes(CONFIG.logbookUrl) || body.includes('E-Log Book Entry Type')) return 'SELECTION';
    if (body.includes('Aircraft Registration') || body.includes('Date of Flight')) return 'LOGBOOK_FORM';
    
    return 'UNKNOWN';
  };

  const findElement = (selectors) => {
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) return element;
    }
    return null;
  };

  // ── NAVIGATION ACTIONS
  const navigateToLogbook = async () => {
    log('Starting navigation to logbook...');
    
    // Method 1: Try the active tab first
    const activeTab = document.querySelector('li.default-tabs.inner-default-tabs.active a');
    if (activeTab && activeTab.textContent.includes('Fill E-Log Book')) {
      log('Found active Fill E-Log Book tab');
      forceClick(activeTab);
      await sleep(CONFIG.waitAfterClick);
      return true;
    }
    
    // Method 2: Try the menuAct links
    const menuActLinks = document.querySelectorAll('a[onclick*="menuAct"][onclick*="loadPilotelogbook"]');
    if (menuActLinks.length > 0) {
      log('Found menuAct links', menuActLinks.length);
      const link = menuActLinks[0];
      
      // Execute the onclick function directly
      const onclick = link.getAttribute('onclick');
      if (onclick) {
        log('Executing menuAct directly');
        try {
          eval(onclick);
          await sleep(CONFIG.waitAfterClick);
          return true;
        } catch (e) {
          log('Direct execution failed', e);
        }
      }
      
      // Fallback to click
      forceClick(link);
      await sleep(CONFIG.waitAfterClick);
      return true;
    }
    
    // Method 3: Try hidden labels
    const hiddenLabel = document.querySelector('#Fill\\ E-Log\\ Book a');
    if (hiddenLabel) {
      log('Found hidden Fill E-Log Book label');
      forceClick(hiddenLabel);
      await sleep(CONFIG.waitAfterClick);
      return true;
    }
    
    log('No Fill E-Log Book element found');
    return false;
  };

  const makeSelections = async () => {
    log('Making radio button selections...');
    
    // Select elbScheduledNonScheduled (value=2 in elogbookEntryType group)
    const scheduledRadio = document.querySelector('input[name="elogbookEntryType"][value="2"]');
    if (scheduledRadio && !scheduledRadio.checked) {
      log('Selecting Scheduled/Non-Scheduled');
      forceClick(scheduledRadio);
      await sleep(500);
    }
    
    // Select elbCurrentEntry (value=1 in elbSubTypeEntry group)
    const currentRadio = document.querySelector('input[name="elbSubTypeEntry"][value="1"]');
    if (currentRadio && !currentRadio.checked) {
      log('Selecting Current entry');
      forceClick(currentRadio);
      await sleep(500);
    }
    
    // Wait for button to become enabled
    await sleep(1000);
    
    const nextButton = document.getElementById('btnElbNext');
    if (nextButton && !nextButton.disabled) {
      log('Clicking btnElbNext');
      forceClick(nextButton);
      await sleep(CONFIG.waitAfterClick);
      return true;
    } else {
      log('btnElbNext not found or disabled');
      return false;
    }
  };

  const submitLogbookForm = async () => {
    log('Submitting logbook form...');
    
    const submitButton = document.querySelector('#btnAddSubmit, input[value="Submit"]');
    if (submitButton) {
      log('Found submit button');
      forceClick(submitButton);
      await sleep(CONFIG.waitAfterClick);
      return true;
    }
    
    log('No submit button found');
    return false;
  };

  // ── MAIN NAVIGATION LOOP
  const navigate = async () => {
    const pageType = detectPageType();
    log('Page type detected', pageType);
    
    switch (pageType) {
      case 'LOGIN':
        // Let login happen naturally
        break;
        
      case 'OTP':
        // Let OTP happen naturally  
        break;
        
      case 'DASHBOARD':
        if (navigatorState === 'IDLE') {
          navigatorState = 'NAVIGATING';
          const success = await navigateToLogbook();
          if (success) {
            log('Navigation to logbook initiated');
          } else {
            log('Navigation failed');
          }
        }
        break;
        
      case 'SELECTION':
        if (!targetReached) {
          targetReached = true;
          log('Target reached - sending message to React Native');
          window.ReactNativeWebView?.postMessage(JSON.stringify({
            type: 'TARGET_REACHED'
          }));
          navigatorState = 'SELECTION_READY';
        }
        break;
        
      case 'LOGBOOK_FORM':
        if (navigatorState === 'SELECTION_READY') {
          navigatorState = 'FORM_READY';
          log('Logbook form reached - sending message to React Native');
          window.ReactNativeWebView?.postMessage(JSON.stringify({
            type: 'LOGBOOK_FORM_ENTERED'
          }));
        }
        break;
    }
  };

  // ── ELITE AUTHORIZATION JUMP
  window.__disha_authorizeJump = async () => {
    log('Authorize jump initiated');
    
    try {
      // Make the radio button selections
      const success = await makeSelections();
      if (success) {
        log('Authorize jump completed successfully');
        return true;
      } else {
        log('Authorize jump failed');
        return false;
      }
    } catch (e) {
      log('Authorize jump error', e);
      return false;
    }
  };

  // ── POLLING LOOP
  const poll = async () => {
    if (pollCount >= CONFIG.maxPolls) {
      log('Max polls reached, stopping');
      return;
    }
    
    pollCount++;
    log(`Poll attempt ${pollCount}/${CONFIG.maxPolls}`);
    
    await navigate();
    
    // Continue polling if not at target
    if (!targetReached) {
      setTimeout(poll, CONFIG.pollInterval);
    } else {
      log('Target reached, stopping poll');
    }
  };

  // ── START NAVIGATOR
  const start = () => {
    log('Elite Navigator starting...');
    poll();
  };

  // ── RESET FUNCTION
  window.__disha_reset = () => {
    log('Resetting Elite Navigator');
    pollCount = 0;
    navigatorState = 'IDLE';
    targetReached = false;
  };

  // Auto-start when ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    setTimeout(start, 1000);
  }

})();

// ─────────────────────────────────────────────
// EXPORT FOR REACT NATIVE
// ─────────────────────────────────────────────
export const getInjectedJS = () => {
  return `
    (function() {
      'use strict';

      // ── CONFIGURATION
      const CONFIG = {
        pollInterval: 800,
        maxPolls: 25,
        waitAfterClick: 1500,
        targetUrl: 'checkLogin',
        logbookUrl: 'loadPilotelogbook',
        selectionTab: 'tab-1'
      };

      // ── STATE
      let pollCount = 0;
      let navigatorState = 'IDLE';
      let targetReached = false;

      // ── UTILITIES
      const log = (msg, data) => {
        console.log('[ELITE] ' + msg, data || '');
        window.ReactNativeWebView?.postMessage(JSON.stringify({
          type: 'CONSOLE_LOG',
          data: '[ELITE] ' + msg + (data ? ' ' + JSON.stringify(data) : '')
        }));
      };

      const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

      const forceClick = (element) => {
        if (!element) return false;
        
        try {
          element.click();
          return true;
        } catch (e) {
          log('Click failed', e);
          return false;
        }
      };

      // ── ELEMENT DETECTION
      const detectPageType = () => {
        const url = window.location.href;
        const body = document.body?.innerText || '';
        
        if (url.includes('login.jsp')) return 'LOGIN';
        if (url.includes(CONFIG.targetUrl) && body.includes('OTP')) return 'OTP';
        if (url.includes(CONFIG.targetUrl) && body.includes('Dashboard')) return 'DASHBOARD';
        if (url.includes(CONFIG.logbookUrl) || body.includes('E-Log Book Entry Type')) return 'SELECTION';
        if (body.includes('Aircraft Registration') || body.includes('Date of Flight')) return 'LOGBOOK_FORM';
        
        return 'UNKNOWN';
      };

      const findElement = (selectors) => {
        for (const selector of selectors) {
          const element = document.querySelector(selector);
          if (element) return element;
        }
        return null;
      };

      // ── NAVIGATION ACTIONS
      const navigateToLogbook = async () => {
        log('Starting navigation to logbook...');
        
        // Method 1: Try the active tab first
        const activeTab = document.querySelector('li.default-tabs.inner-default-tabs.active a');
        if (activeTab && activeTab.textContent && activeTab.textContent.includes('Fill E-Log Book')) {
          log('Found active Fill E-Log Book tab');
          forceClick(activeTab);
          await sleep(CONFIG.waitAfterClick);
          return true;
        }
        
        // Method 2: Try the menuAct links
        const menuActLinks = document.querySelectorAll('a[onclick*="menuAct"]');
        if (menuActLinks && menuActLinks.length > 0) {
          log('Found menuAct links', menuActLinks.length);
          const link = menuActLinks[0];
          
          // Execute the onclick function directly
          const onclick = link.getAttribute('onclick');
          if (onclick) {
            log('Executing menuAct directly');
            try {
              eval(onclick);
              await sleep(CONFIG.waitAfterClick);
              return true;
            } catch (e) {
              log('Direct execution failed', e);
            }
          }
          
          // Fallback to click
          forceClick(link);
          await sleep(CONFIG.waitAfterClick);
          return true;
        }
        
        // Method 3: Try the hidden labels
        const hiddenLabel = document.querySelector('label[id="Fill E-Log Book"] a');
        if (hiddenLabel) {
          log('Found hidden Fill E-Log Book label');
          forceClick(hiddenLabel);
          await sleep(CONFIG.waitAfterClick);
          return true;
        }
        
        log('No Fill E-Log Book element found');
        return false;
      };

      const makeSelections = async () => {
        log('Making radio button selections...');
        
        // Select elbScheduledNonScheduled (value=2 in elogbookEntryType group)
        const scheduledRadio = document.querySelector('input[name="elogbookEntryType"][value="2"]');
        if (scheduledRadio && !scheduledRadio.checked) {
          log('Selecting Scheduled/Non-Scheduled');
          forceClick(scheduledRadio);
          await sleep(500);
        }
        
        // Select elbCurrentEntry (value=1 in elbSubTypeEntry group)
        const currentRadio = document.querySelector('input[name="elbSubTypeEntry"][value="1"]');
        if (currentRadio && !currentRadio.checked) {
          log('Selecting Current entry');
          forceClick(currentRadio);
          await sleep(500);
        }
        
        // Wait for button to become enabled
        await sleep(1000);
        
        const nextButton = document.getElementById('btnElbNext');
        if (nextButton && !nextButton.disabled) {
          log('Clicking btnElbNext');
          forceClick(nextButton);
          await sleep(CONFIG.waitAfterClick);
          return true;
        } else {
          log('btnElbNext not found or disabled');
          return false;
        }
      };

      // ── MAIN NAVIGATION LOOP
      const navigate = async () => {
        const pageType = detectPageType();
        log('Page type detected', pageType);
        
        switch (pageType) {
          case 'LOGIN':
            // Let login happen naturally
            break;
            
          case 'OTP':
            // Let OTP happen naturally  
            break;
            
          case 'DASHBOARD':
            if (navigatorState === 'IDLE') {
              navigatorState = 'NAVIGATING';
              const success = await navigateToLogbook();
              if (success) {
                log('Navigation to logbook initiated');
              } else {
                log('Navigation failed');
              }
            }
            break;
            
          case 'SELECTION':
            if (!targetReached) {
              targetReached = true;
              log('Target reached - sending message to React Native');
              window.ReactNativeWebView?.postMessage(JSON.stringify({
                type: 'TARGET_REACHED'
              }));
              navigatorState = 'SELECTION_READY';
            }
            break;
            
          case 'LOGBOOK_FORM':
            if (navigatorState === 'SELECTION_READY') {
              navigatorState = 'FORM_READY';
              log('Logbook form reached - sending message to React Native');
              window.ReactNativeWebView?.postMessage(JSON.stringify({
                type: 'LOGBOOK_FORM_ENTERED'
              }));
            }
            break;
        }
      };

      // ── ELITE AUTHORIZATION JUMP
      window.__disha_authorizeJump = async () => {
        log('Authorize jump initiated');
        
        try {
          // Make the radio button selections
          const success = await makeSelections();
          if (success) {
            log('Authorize jump completed successfully');
            return true;
          } else {
            log('Authorize jump failed');
            return false;
          }
        } catch (e) {
          log('Authorize jump error', e);
          return false;
        }
      };

      // ── POLLING LOOP
      const poll = async () => {
        if (pollCount >= CONFIG.maxPolls) {
          log('Max polls reached, stopping');
          return;
        }
        
        pollCount++;
        log('Poll attempt ' + pollCount + '/' + CONFIG.maxPolls);
        
        await navigate();
        
        // Continue polling if not at target
        if (!targetReached) {
          setTimeout(poll, CONFIG.pollInterval);
        } else {
          log('Target reached, stopping poll');
        }
      };

      // ── RESET FUNCTION
      window.__disha_reset = () => {
        log('Resetting Elite Navigator');
        pollCount = 0;
        navigatorState = 'IDLE';
        targetReached = false;
      };

      // Auto-start when ready
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', poll);
      } else {
        setTimeout(poll, 1000);
      }

    })();
  `;
};
