import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, StyleSheet, Text, TouchableOpacity, StatusBar,
  Modal, TextInput, Alert, ScrollView, Image, ActivityIndicator,
  Animated, TouchableWithoutFeedback, LayoutAnimation
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as SecureStore from 'expo-secure-store';
import * as Haptics from 'expo-haptics';
import { Feather } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { getInjectedJS, AUTOMATION_JS } from './LogicEngine';

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────
const CREWAI_URL = 'https://caw-ai.crew.flightservices.cae.com/#/schedule/calendar/roster-view';
const EGCA_URL   = 'https://www.dgca.gov.in/digigov-portal/jsp/dgca/common/login.jsp';
const CREWAI_LOGIN_URL = 'https://caw-ai.crew.flightservices.cae.com/';

const SSO_DOMAINS = [
  'login.microsoftonline.com',
  'communityportal.flightservices.cae.com',
  'login.live.com',
  'account.activedirectory.windowsazure.com',
  'sts.windows.net',
];

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const calcDur = (dep, arr) => {
  if (!dep || !arr) return '—';
  const [dh, dm] = dep.split(':').map(Number);
  const [ah, am] = arr.split(':').map(Number);
  let depM = dh * 60 + dm, arrM = ah * 60 + am;
  if (arrM < depM) arrM += 1440;
  const tot = arrM - depM;
  return String(Math.floor(tot / 60)).padStart(2, '0') + ':' + String(tot % 60).padStart(2, '0');
};

const formatTime = (value) => {
  const v = value.replace(/\D/g, '').slice(0, 4); 
  if (v.length >= 3) return `${v.slice(0, 2)}:${v.slice(2)}`;
  return v;
};

const formatDate = (value) => {
  const v = value.replace(/\D/g, '').slice(0, 8); 
  if (v.length >= 5) return `${v.slice(0, 2)}/${v.slice(2, 4)}/${v.slice(4)}`;
  if (v.length >= 3) return `${v.slice(0, 2)}/${v.slice(2)}`;
  return v;
};

// ─────────────────────────────────────────────────────────────────────────────
// ELITE BUTTON COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
const EliteButton = ({ onPress, title, iconName, disabled, style, variant = 'primary', isLoading }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (disabled || isLoading) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.spring(scaleAnim, { toValue: 0.96, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, friction: 5, tension: 40, useNativeDriver: true }).start();
  };

  const getVariantStyles = () => {
    switch(variant) {
      case 'danger': return { bg: '#991B1B', border: '#DC2626', text: '#FCA5A5' };
      case 'secondary': return { bg: '#1E293B', border: '#334155', text: '#F8FAFC' };
      case 'success': return { bg: '#059669', border: '#10B981', text: '#ECFDF5' };
      case 'outline': return { bg: 'transparent', border: '#475569', text: '#94A3B8'};
      default: return { bg: '#0EA5E9', border: '#38BDF8', text: '#F0F9FF' };
    }
  };

  const vStyles = getVariantStyles();

  return (
    <TouchableWithoutFeedback onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut} disabled={disabled || isLoading}>
      <Animated.View style={[{
          flexDirection: 'row', backgroundColor: vStyles.bg, borderRadius: 14,
          paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center',
          borderWidth: 1, borderColor: vStyles.border,
          shadowColor: variant === 'outline' ? 'transparent' : vStyles.bg,
          shadowOffset: { width: 0, height: 4 }, shadowOpacity: variant === 'outline' ? 0 : 0.3,
          shadowRadius: 6, elevation: variant === 'outline' ? 0 : 4,
          transform: [{ scale: scaleAnim }], opacity: (disabled || isLoading) ? 0.6 : 1,
        }, style]}>
        {isLoading ? (
          <ActivityIndicator size="small" color={vStyles.text} style={{ marginRight: 8 }} />
        ) : (
          iconName && <Feather name={iconName} size={16} color={vStyles.text} style={{ marginRight: 8 }} />
        )}
        <Text style={{ color: vStyles.text, fontSize: 13, fontWeight: '700', letterSpacing: 1 }}>
          {isLoading ? 'WAIT...' : title}
        </Text>
      </Animated.View>
    </TouchableWithoutFeedback>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// APP COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  const webViewRef = useRef(null);
  const script = useRef(getInjectedJS()).current;

  const [webViewSource, setWebViewSource] = useState({ uri: EGCA_URL });
  const [currentUrl, setCurrentUrl] = useState('');
  const [phase, setPhase] = useState('login');
  const phaseRef = useRef('login');

  const [crewEmail, setCrewEmail] = useState('');
  const [extractFromDate, setExtractFromDate] = useState('');
  const [extractToDate, setExtractToDate] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [rosterSource, setRosterSource] = useState('');

  const [egcaId, setEgcaId] = useState('');
  const [password, setPassword] = useState('');
  const [captchaImg, setCaptchaImg] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [otpValue, setOtpValue] = useState('');

  const [fillElogbookSelected, setFillElogbookSelected] = useState(false);
  const [missionSelected, setMissionSelected] = useState(false);
  const [protocolSelected, setProtocolSelected] = useState(false);
  const [manualEntryMode, setManualEntryMode] = useState(true); 
  const [directManualMode, setDirectManualMode] = useState(false);
  const [copilotFeedback, setCopilotFeedback] = useState({ searching: false, selected: false, message: '' });
  const [ssoVisible, setSsoVisible] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [navMessage, setNavMessage] = useState('');

  const [formData, setFormData] = useState({
    departure: '', arrival: '', depTime: '', arrTime: '', date: '', flightNumber: '',
    landings: '1', flightTimeType: 'day', registration: '', copilot: '',
    dayDuration: '', nightDuration: ''
  });

  const phaseRef2 = useRef('login');
  const fillElogbookSelectedRef = useRef(false);
  const missionSelectedRef = useRef(false);
  const protocolSelectedRef = useRef(false);
  const copilotSearchTimer = useRef(null);
  const formDataRef = useRef(formData);
  const isProcessingRef = useRef(false);
  const keepTemplateRef = useRef(false);
  const navTimeoutRef = useRef(null);

  const [flightQueue, setFlightQueue] = useState([]);
  const [currentFlight, setCurrentFlight] = useState(null);
  const [selectedFlightIndex, setSelectedFlightIndex] = useState(-1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [reviewPanelOpen, setReviewPanelOpen] = useState(false);
  const [snapshotFields, setSnapshotFields] = useState([]);
  const [registrationStep, setRegistrationStep] = useState({ selected: false, value: '', options: [], searchQuery: '' });
  const [picStep, setPicStep] = useState({ selected: false, checked: false });
  const [copilotStep, setCopilotStep] = useState({ selected: false, value: '', options: [], searchQuery: '' });
  const [logbookStatus, setLogbookStatus] = useState({
    fto: 'Auto-selecting…', registration: '—', copilot: '—', status: 'CONNECTED', flight: 'READY'
  });
  const [credModalVisible, setCredModalVisible] = useState(false);
  const [hudExpanded, setHudExpanded] = useState(true);
  const [loginError, setLoginError] = useState('');
  const [lastUsedReg, setLastUsedReg] = useState('');
  const [lastUsedCopilot, setLastUsedCopilot] = useState('');
  const [keepTemplate, setKeepTemplate] = useState(false);

  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { phaseRef2.current = phaseRef.current; }, [phase]);
  useEffect(() => { fillElogbookSelectedRef.current = fillElogbookSelected; }, [fillElogbookSelected]);
  useEffect(() => { missionSelectedRef.current = missionSelected; }, [missionSelected]);
  useEffect(() => { protocolSelectedRef.current = protocolSelected; }, [protocolSelected]);
  useEffect(() => { formDataRef.current = formData; }, [formData]);
  useEffect(() => { keepTemplateRef.current = keepTemplate; }, [keepTemplate]);

  useEffect(() => {
    (async () => {
      try {
        const id = await SecureStore.getItemAsync('egca_id');
        const pw = await SecureStore.getItemAsync('egca_password');
        const em = await SecureStore.getItemAsync('crew_email');
        if (id) setEgcaId(id);
        if (pw) setPassword(pw);
        if (em) setCrewEmail(em);
      } catch(e) { console.log('❌ Failed to load credentials:', e.message); }
    })();
  }, []);

  const animateUI = () => LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  const inject = useCallback((code) => {
    webViewRef.current?.injectJavaScript(`(function(){${code}})();`);
  }, []);

  const startNavigation = useCallback((msg) => {
    animateUI(); setIsNavigating(true); setNavMessage(msg);
    if (navTimeoutRef.current) clearTimeout(navTimeoutRef.current);
    navTimeoutRef.current = setTimeout(() => setIsNavigating(false), 25000); 
  }, []);

  const stopNavigation = useCallback(() => {
    animateUI(); setIsNavigating(false);
    if (navTimeoutRef.current) clearTimeout(navTimeoutRef.current);
  }, []);

  const updateFormField = useCallback((field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (field === 'departure' || field === 'arrival') {
      inject(`(async () => { if(window.__disha_updateField) await window.__disha_updateField(${JSON.stringify(field)}, ${JSON.stringify(value)}); })();`);
    } else if (!manualEntryMode) {
      inject(`if(window.__disha_updateField) window.__disha_updateField(${JSON.stringify(field)}, ${JSON.stringify(value)});`);
    }
  }, [inject, manualEntryMode]);

  const handleSwapAirports = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const tempDep = formData.departure || currentFlight?.departure || '';
    const tempArr = formData.arrival || currentFlight?.arrival || '';
    updateFormField('departure', tempArr);
    updateFormField('arrival', tempDep);
    if(currentFlight) {
        setCurrentFlight(prev => ({...prev, departure: tempArr, arrival: tempDep}));
    }
  }, [formData, currentFlight, updateFormField]);

  const handleDayDurationChange = (text) => {
      const formattedText = formatTime(text);
      updateFormField('dayDuration', formattedText);
      const tot = calcDur(formData.depTime || currentFlight?.depTime, formData.arrTime || currentFlight?.arrTime);
      if(tot !== '—' && formattedText.length === 5 && formattedText.includes(':')) {
          const tM = parseInt(tot.split(':')[0])*60 + parseInt(tot.split(':')[1]);
          const dM = parseInt(formattedText.split(':')[0])*60 + parseInt(formattedText.split(':')[1]);
          if (!isNaN(tM) && !isNaN(dM) && tM >= dM) {
             const nM = tM - dM;
             updateFormField('nightDuration', String(Math.floor(nM/60)).padStart(2,'0') + ':' + String(nM%60).padStart(2,'0'));
          }
      }
  };

  const handleNightDurationChange = (text) => {
      const formattedText = formatTime(text);
      updateFormField('nightDuration', formattedText);
      const tot = calcDur(formData.depTime || currentFlight?.depTime, formData.arrTime || currentFlight?.arrTime);
      if(tot !== '—' && formattedText.length === 5 && formattedText.includes(':')) {
          const tM = parseInt(tot.split(':')[0])*60 + parseInt(tot.split(':')[1]);
          const nM = parseInt(formattedText.split(':')[0])*60 + parseInt(formattedText.split(':')[1]);
          if (!isNaN(tM) && !isNaN(nM) && tM >= nM) {
             const dM = tM - nM;
             updateFormField('dayDuration', String(Math.floor(dM/60)).padStart(2,'0') + ':' + String(dM%60).padStart(2,'0'));
          }
      }
  };

  const getMergedFlightData = useCallback(() => {
    return {
      flight: {
        flightNumber: formData.flightNumber || currentFlight?.flightNumber || 'MANUAL',
        departure: formData.departure || currentFlight?.departure || '',
        arrival: formData.arrival || currentFlight?.arrival || '',
        depTime: formData.depTime || currentFlight?.depTime || '',
        arrTime: formData.arrTime || currentFlight?.arrTime || '',
        // 🌟 Fix: Ensure we correctly fall back to an empty string instead of current flight date if user manually clears it.
        date: formData.date !== undefined ? formData.date : (currentFlight?.date || new Date().toLocaleDateString('en-GB'))
      },
      settings: {
        landings: '1',
        flightTimeType: formData.flightTimeType || 'day',
        dayDuration: formData.dayDuration || '',
        nightDuration: formData.nightDuration || '',
        pic: picStep.checked,
        registration: registrationStep.value,
        copilot: copilotStep.value
      }
    };
  }, [formData, currentFlight, picStep, registrationStep, copilotStep]);

  // ─────────────────────────────────────────────────────────────────────────────
  // 🚀 STEP 1: PREPARE ENTRY
  // ─────────────────────────────────────────────────────────────────────────────
  const handleFillAndAdd = useCallback(() => {
    if (isProcessingRef.current) return;
    if (!currentFlight && !directManualMode && !manualEntryMode) { 
      Alert.alert('No Flight', 'Select a flight first or tap NEW MANUAL'); 
      return; 
    }
    isProcessingRef.current = true;
    setIsProcessing(true);    
    
    let instTimeStr = '';
    let durStr = calcDur(formData.depTime || currentFlight?.depTime, formData.arrTime || currentFlight?.arrTime);
    if (durStr && durStr !== '—') {
        let parts = durStr.split(':');
        let totMins = parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10) - 15;
        if (totMins > 0) {
            instTimeStr = String(Math.floor(totMins/60)).padStart(2,'0') + ':' + String(totMins%60).padStart(2,'0');
        }
    }

    setTimeout(() => {
      const merged = getMergedFlightData();
      const copilotVal = merged.settings.copilot;
      const copilotLabel = copilotStep.searchQuery;

      inject(`
        (async () => {
          try {
            console.log('📝 Starting Fill & Add pipeline...');
            
            if(window.__disha_fillFlight) {
              await window.__disha_fillFlight(${JSON.stringify(merged.flight)}, ${JSON.stringify(merged.settings)});
            }
            if(window.__disha_setVerification) {
                await window.__disha_setVerification();
            }

            var instrumentTime = ${JSON.stringify(instTimeStr)};
            if (instrumentTime) {
                var instActualCb = document.getElementById('farInstrumentActual');
                if (instActualCb && !instActualCb.checked) {
                    instActualCb.click();
                }
                setTimeout(() => {
                    var instField = document.getElementById('farInstrumentActualTime');
                    if (instField) {
                        instField.value = instrumentTime;
                        instField.dispatchEvent(new Event('change', {bubbles:true}));
                    }
                }, 500);
            }

            await new Promise(r => setTimeout(r, 2000));
            
            var picWanted = ${merged.settings.pic};
            var picCb = document.getElementById('pilotFuncPic');
            if (picCb) {
                if (picWanted && !picCb.checked) picCb.click();
                else if (!picWanted && picCb.checked) picCb.click();
            }
            
            await new Promise(r => setTimeout(r, 600));
            
            var cVal = ${JSON.stringify(copilotVal)};
            var cLabel = ${JSON.stringify(copilotLabel)};
            if (cVal && picWanted) {
                var copilotSel = document.getElementById('pilotInCommandIdCmbo');
                if (copilotSel) {
                    var exists = Array.from(copilotSel.options).some(o => o.value === cVal);
                    if (!exists) {
                        var newOpt = document.createElement('option');
                        newOpt.value = cVal;
                        newOpt.text = cLabel || cVal;
                        copilotSel.appendChild(newOpt);
                    }
                    copilotSel.value = cVal;
                    if (typeof jQuery !== 'undefined') {
                        jQuery(copilotSel).trigger('chosen:updated');
                        jQuery(copilotSel).trigger('change');
                    } else {
                        copilotSel.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                    var copilotText = document.getElementById('pilotInCommandId');
                    if (copilotText) copilotText.value = cVal;
                }
            }

            await new Promise(r => setTimeout(r, 1000));

            var tEl = document.getElementById('totalFlightTime');
            if (tEl) tEl.value = '';

            if(window.__disha_addEntry) {
              await window.__disha_addEntry();
            } else {
                var addBtn = document.getElementById('btnAddAppTrnElbLndgTkOffDtl');
                if (addBtn) addBtn.click();
            }

            await new Promise(r => setTimeout(r, 2500));

            // POST-ADD RESTORE
            if (picWanted) {
                var picCbPost = document.getElementById('pilotFuncPic');
                if (picCbPost && !picCbPost.checked) picCbPost.click();
                
                await new Promise(r => setTimeout(r, 600));
                
                if (cVal) {
                    var copilotSelPost = document.getElementById('pilotInCommandIdCmbo');
                    if (copilotSelPost) {
                        var existsPost = Array.from(copilotSelPost.options).some(o => o.value === cVal);
                        if (!existsPost) {
                            var newOptPost = document.createElement('option');
                            newOptPost.value = cVal;
                            newOptPost.text = cLabel || cVal;
                            copilotSelPost.appendChild(newOptPost);
                        }
                        copilotSelPost.value = cVal;
                        if (typeof jQuery !== 'undefined') {
                            jQuery(copilotSelPost).trigger('chosen:updated');
                            jQuery(copilotSelPost).trigger('change');
                        } else {
                            copilotSelPost.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                        var copilotTextPost = document.getElementById('pilotInCommandId');
                        if (copilotTextPost) copilotTextPost.value = cVal;
                    }
                }
            } else {
                 var picCbPost = document.getElementById('pilotFuncPic');
                 if (picCbPost && picCbPost.checked) picCbPost.click();
            }

            var safeSnapshot = [
                {l: 'Flight Number', v: ${JSON.stringify(merged.flight.flightNumber)}},
                {l: 'Registration', v: ${JSON.stringify(merged.settings.registration)}},
                {l: 'Departure Airport', v: ${JSON.stringify(merged.flight.departure)}},
                {l: 'Arrival Airport', v: ${JSON.stringify(merged.flight.arrival)}},
                {l: 'Departure Time', v: ${JSON.stringify(merged.flight.depTime)}},
                {l: 'Arrival Time', v: ${JSON.stringify(merged.flight.arrTime)}},
                {l: 'Total Duration', v: ${JSON.stringify(durStr)}},
                {l: 'Actual Instrument', v: instrumentTime || '—'},
                {l: 'PIC', v: picWanted ? '✓' : '—'},
                {l: 'Co-Pilot', v: cLabel || '—'}
            ];
            
            window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                type: 'ADD_COMPLETE', 
                data: safeSnapshot 
            }));

          } catch(error) {
            window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'ADD_ERROR', data: error.message }));
          }
        })();
      `);
    }, 500); 
  }, [currentFlight, directManualMode, manualEntryMode, getMergedFlightData, copilotStep, inject, isProcessing]);

  // ─────────────────────────────────────────────────────────────────────────────
  // 🚀 STEP 2: FINAL SUBMIT
  // ─────────────────────────────────────────────────────────────────────────────
  const handleFinalSubmit = (isReuse) => {
    isProcessingRef.current = true;
    setIsProcessing(true);
    startNavigation(isReuse ? 'Adding Leg to Table...' : 'Submitting to DGCA...');

    const cVal      = copilotStep.value;
    const cLabel    = copilotStep.searchQuery;
    const picWanted = picStep.checked;

    inject(`
      (async () => {
        try {
          var picCb = document.getElementById('pilotFuncPic');
          if (picCb) {
            if (${picWanted} && !picCb.checked) {
              picCb.click();
              await new Promise(r => setTimeout(r, 400));
            } else if (!${picWanted} && picCb.checked) {
              picCb.click();
              await new Promise(r => setTimeout(r, 400));
            }
          }

          var cVal   = ${JSON.stringify(cVal)};
          var cLabel = ${JSON.stringify(cLabel)};

          if (cVal && ${picWanted}) {
            var selCE = document.getElementById('pilotInCommandIdCurrentEntry');
            if (selCE) {
              var existsCE = Array.from(selCE.options).some(o => o.value === cVal);
              if (!existsCE) {
                var optCE = document.createElement('option');
                optCE.value = cVal;
                optCE.text  = cLabel || cVal;
                selCE.appendChild(optCE);
              }
              selCE.value = cVal;
              if (typeof jQuery !== 'undefined') {
                jQuery(selCE).trigger('chosen:updated');
                jQuery(selCE).trigger('change');
              } else {
                selCE.dispatchEvent(new Event('change', { bubbles: true }));
              }
            }

            var selCmbo = document.getElementById('pilotInCommandIdCmbo');
            if (selCmbo) {
              var existsCmbo = Array.from(selCmbo.options).some(o => o.value === cVal);
              if (!existsCmbo) {
                var optCmbo = document.createElement('option');
                optCmbo.value = cVal;
                optCmbo.text  = cLabel || cVal;
                selCmbo.appendChild(optCmbo);
              }
              selCmbo.value = cVal;
              if (typeof jQuery !== 'undefined') {
                jQuery(selCmbo).trigger('chosen:updated');
              }
            }

            var picComboEl = document.getElementById('picComboText');
            if (picComboEl) picComboEl.value = cLabel || cVal;

            await new Promise(r => setTimeout(r, 500));
          }

          if (!${isReuse}) {
            var submitBtn = document.getElementById('btnAddSubmit');
            if (submitBtn) {
              submitBtn.click();
            } else if (typeof submitForm === 'function') {
              submitForm('0');
            } else if (window.__disha_submit) {
              window.__disha_submit();
            }
          } else {
            var reuseBtn = document.getElementById('btnSubmitWithTemplate');
            if (reuseBtn) {
              reuseBtn.click();
            } else if (typeof submitForm === 'function') {
              submitForm('1');
            } else if (window.__disha_submit) {
              window.__disha_submit();
            }
          }

          window.ReactNativeWebView?.postMessage(JSON.stringify({
            type: 'FINAL_SUBMIT_DONE',
            isReuse: ${isReuse}
          }));

        } catch(error) {
          window.ReactNativeWebView?.postMessage(JSON.stringify({
            type: 'ADD_ERROR',
            data: error.message
          }));
        }
      })();
    `);
  };

  const startDirectManualEntry = useCallback(() => {
    animateUI(); setDirectManualMode(true); setPhase('login'); setWebViewSource({ uri: EGCA_URL });
    setFlightQueue([]); setRosterSource('');
    setFormData({ departure: '', arrival: '', depTime: '', arrTime: '', date: new Date().toLocaleDateString('en-GB'), flightNumber: '', landings: '1', flightTimeType: 'day', registration: '', copilot: '', dayDuration: '', nightDuration: '' });
    setRegistrationStep({ selected: false, value: '', options: [], searchQuery: '' }); setPicStep({ selected: false, checked: false }); setCopilotStep({ selected: false, value: '', options: [], searchQuery: '' }); setManualEntryMode(true);
  }, []);

  const createBlankManualEntry = useCallback(() => {
    animateUI(); setCurrentFlight({ flightNumber: '', departure: '', arrival: '', depTime: '', arrTime: '', date: new Date().toLocaleDateString('en-GB') });
    setFormData({ departure: '', arrival: '', depTime: '', arrTime: '', date: new Date().toLocaleDateString('en-GB'), flightNumber: '', landings: '1', flightTimeType: 'day', registration: '', copilot: '', dayDuration: '', nightDuration: '' });
    setManualEntryMode(true);
  }, []);

  const resetManualForm = useCallback(() => {
    animateUI(); setFormData({ departure: '', arrival: '', depTime: '', arrTime: '', date: new Date().toLocaleDateString('en-GB'), flightNumber: '', landings: '1', flightTimeType: 'day', registration: '', copilot: '', dayDuration: '', nightDuration: '' });
    setRegistrationStep(prev => ({ ...prev, selected: false, value: '', searchQuery: '' })); setPicStep({ selected: false, checked: false }); setCopilotStep({ selected: false, value: '', options: [], searchQuery: '' });
  }, []);

  const resetToCrewAI = useCallback(() => {
    animateUI(); setPhase('crewai_login'); setWebViewSource({ uri: CREWAI_URL });
    setCaptchaImg(''); setCaptchaInput(''); setLoginError(''); setOtpValue(''); setFlightQueue([]); setCurrentFlight(null); setSelectedFlightIndex(-1); isProcessingRef.current = false; setIsProcessing(false); setReviewPanelOpen(false); setSnapshotFields([]); 
    setLogbookStatus({ fto:'Auto-selecting…', registration:'—', copilot:'—', status:'CONNECTED', flight:'READY' });
    setRegistrationStep({ selected:false, value:'', options:[], searchQuery: '' }); setPicStep({ selected:false, checked:false }); setCopilotStep({ selected:false, value:'', options:[], searchQuery:'' });
    setManualEntryMode(true); setDirectManualMode(false);
    setFormData({ departure: '', arrival: '', depTime: '', arrTime: '', date: '', flightNumber: '', landings: '1', flightTimeType: 'day', registration: '', copilot: '', dayDuration: '', nightDuration: '' });
  }, []);

  const resetToLogin = useCallback(() => {
    animateUI(); setPhase('login'); setCaptchaImg(''); setCaptchaInput(''); setLoginError(''); setOtpValue(''); setCurrentFlight(null); setSelectedFlightIndex(-1); isProcessingRef.current = false; setIsProcessing(false); setReviewPanelOpen(false); setSnapshotFields([]);
    setLogbookStatus(prev => ({ fto:'Auto-selecting…', registration:'Select aircraft', copilot:'Select co-pilot', status:'Ready', flight: prev.flight }));
    setRegistrationStep({ selected:false, value:'', options:[], searchQuery:'' }); setPicStep({ selected:false, checked:false }); setCopilotStep({ selected:false, value:'', options:[], searchQuery:'' });
    setManualEntryMode(true);
    inject('if(window.__disha_reset) window.__disha_reset();');
  }, [inject]);

  const handleCrewAILogin = () => {
    if (!crewEmail.trim()) { Alert.alert('Missing', 'Enter your Air India Express email address.'); return; }
    SecureStore.setItemAsync('crew_email', crewEmail.trim()).catch(() => {});
    animateUI(); setPhase('crewai_sso'); setSsoVisible(true); setWebViewSource({ uri: CREWAI_LOGIN_URL });
  };

  const handleScrapeRoster = () => {
    if (!extractFromDate.trim() || !extractToDate.trim()) { Alert.alert('Missing', 'Enter both From and To dates.'); return; }
    setIsExtracting(true);
    inject(`if (window.__disha_scrapeRoster) { window.__disha_scrapeRoster(${JSON.stringify(extractFromDate)}, ${JSON.stringify(extractToDate)}); } else { window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'SCRAPE_ERROR', data: 'Scraper not loaded' })); }`);
  };

  const proceedToEGCA = useCallback((flights) => {
    animateUI(); setFlightQueue(flights); setRosterSource('CrewAI: ' + extractFromDate + ' — ' + extractToDate); setLogbookStatus(prev => ({ ...prev, flight: flights.length + ' FLIGHTS' })); setPhase('login'); setWebViewSource({ uri: EGCA_URL });
  }, [extractFromDate, extractToDate]);

  const handleSync = () => {
    if (!egcaId || !password) { Alert.alert('Missing', 'Enter Pilot ID and password.'); return; }
    if (!captchaInput) { Alert.alert('Missing', 'Enter the captcha code.'); return; }
    startNavigation('Authenticating...');
    inject(`
      (function(){
        document.getElementById('username').value = ${JSON.stringify(egcaId)};
        document.getElementById('password').value = ${JSON.stringify(password)};
        document.getElementById('txt_Captcha').value = ${JSON.stringify(captchaInput)};
        document.querySelector('button[type="submit"], .btn-primary').click();
      })();
    `);
  };

  const handleOtpSubmit = () => {
    if (otpValue.length !== 6) { Alert.alert('Invalid', 'Enter the 6-digit OTP.'); return; }
    startNavigation('Verifying OTP...');
    inject(`if (window.__disha_submitOtp) window.__disha_submitOtp(${JSON.stringify(otpValue)});`);
  };
  
  const handleAuthorizeJump = () => {
    startNavigation('Accessing Logbook form...'); animateUI(); setPhase('logbook');
    inject(`if(window.__disha_authorizeJump) { window.__disha_authorizeJump(); } else { const s = document.getElementById('elbScheduledNonScheduled'); const c = document.getElementById('elbCurrentEntry'); const n = document.getElementById('btnElbNext'); if (s) s.click(); setTimeout(() => { if (c) c.click(); setTimeout(() => { if (n && !n.disabled) n.click(); }, 500); }, 500); }`);
    setTimeout(() => { inject(AUTOMATION_JS); setTimeout(() => { inject(`setTimeout(() => { if(window.__disha_autoFTO) window.__disha_autoFTO(); }, 1000);`); }, 2000); }, 500);
  };

  const handleFlightSelect = (index) => {
    if (reviewPanelOpen || isProcessing) return; 
    Haptics.selectionAsync(); animateUI(); setSelectedFlightIndex(index);
    const flight = flightQueue[index]; setCurrentFlight(flight);
    setRegistrationStep(prev => ({ selected: false, value: '', options: prev.options, searchQuery: '' })); 
    setPicStep({ selected: false, checked: false }); 
    setCopilotStep({ selected: false, value: '', options: [], searchQuery: '' }); 
    setReviewPanelOpen(false);
    setFormData({ departure: flight?.departure || '', arrival: flight?.arrival || '', depTime: flight?.depTime || '', arrTime: flight?.arrTime || '', date: flight?.date || '', flightNumber: flight?.flightNumber || '', landings: '1', flightTimeType: 'day', registration: '', copilot: '', dayDuration: '', nightDuration: '' });
    if (lastUsedReg) { setRegistrationStep(prev => ({ ...prev, selected: true, value: lastUsedReg, searchQuery: lastUsedReg })); setTimeout(() => inject(`if(window.__disha_selectReg) window.__disha_selectReg(${JSON.stringify(lastUsedReg)});`), 1000); }
    if (lastUsedCopilot) { setCopilotStep({ selected: true, value: lastUsedCopilot, searchQuery: '(last used)', options: [] }); setTimeout(() => inject(`if(window.__disha_selectPilot) window.__disha_selectPilot(${JSON.stringify(lastUsedCopilot)});`), 1200); }
  };

  const handleRegistrationSelect = (value) => {
    Haptics.selectionAsync(); setRegistrationStep(prev => ({ ...prev, selected: true, value, searchQuery: value })); setLastUsedReg(value); updateFormField('registration', value);
    setTimeout(() => { inject(`if(window.__disha_selectReg) window.__disha_selectReg(${JSON.stringify(value)});`); }, 100);
  };

  const handlePicToggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); animateUI();
    const newChecked = !picStep.checked;
    setPicStep({ selected: true, checked: newChecked }); 
    updateFormField('pic', newChecked);
    if (!newChecked) setCopilotStep({ selected: false, value: '', options: [], searchQuery: '' });
    inject(`if(window.__disha_togglePIC) window.__disha_togglePIC(${newChecked});`);
  };

  const handleCopilotSearch = (query) => {
    setCopilotStep(prev => ({ ...prev, searchQuery: query })); updateFormField('copilot', query); setCopilotFeedback({ searching: true, selected: false, message: 'Searching...' });
    if (copilotSearchTimer.current) clearTimeout(copilotSearchTimer.current);
    if (query.length >= 2) { copilotSearchTimer.current = setTimeout(() => { inject(`if(window.__disha_searchPilot) window.__disha_searchPilot(${JSON.stringify(query)});`); }, 400); } 
    else { setCopilotStep(prev => ({ ...prev, options: [] })); setCopilotFeedback({ searching: false, selected: false, message: 'Type at least 2 characters' }); }
  };

  const handleCopilotSelect = (value, displayText) => {
    Haptics.selectionAsync();
    const text = displayText || value;
    setCopilotStep({ selected: true, value, searchQuery: text, options: [] }); setLastUsedCopilot(value); updateFormField('copilot', text); setCopilotFeedback({ searching: false, selected: true, message: `✓ Selected: ${text}` });
    setTimeout(() => setCopilotFeedback({ searching: false, selected: false, message: '' }), 3000);
    inject(`if(window.__disha_selectPilot) window.__disha_selectPilot(${JSON.stringify(value)});`);
  };

  const handleRefreshCaptcha = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    inject(`const btn = document.getElementById('refresh') || document.querySelector('[onclick*="refresh" i]'); if (btn) btn.click(); else { const img = document.getElementById('captcha') || document.querySelector('img[src*="captcha" i]'); if (img) img.src = img.src.split('?')[0] + '?t=' + Date.now(); } setTimeout(() => { if(window.extractCaptcha) window.extractCaptcha(); }, 1000);`);
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: async () => { 
          try { await SecureStore.deleteItemAsync('egca_id'); await SecureStore.deleteItemAsync('egca_password'); await SecureStore.deleteItemAsync('crew_email'); } catch (e) {}
          resetToLogin(); inject(`window.location.href = '${EGCA_URL}';`); 
        } 
      }
    ]);
  };

  const onNavChange = useCallback((navState) => {
    const url = navState.url.toLowerCase(); setCurrentUrl(navState.url);
    if (SSO_DOMAINS.some(d => url.includes(d))) { animateUI(); setSsoVisible(true); if (phaseRef.current === 'crewai_login' || phaseRef.current === 'crewai_sso') setPhase('crewai_sso'); return; }
    if (url.includes('caw-ai.crew.flightservices.cae.com') && (url.includes('/schedule') || url.includes('/calendar') || url.includes('/roster-view'))) { setSsoVisible(false); if (phaseRef.current === 'crewai_sso' || phaseRef.current === 'crewai_login') { animateUI(); setPhase('crewai_extract'); } return; }
    if (['crewai_login','crewai_sso','crewai_extract'].includes(phaseRef.current)) return;
    if (url.includes('login.jsp') || url.includes('common/login')) { if (['logbook','selection'].includes(phaseRef.current)) return; resetToLogin(); return; }
    if (url === 'https://www.dgca.gov.in/digigov-portal/' || url === 'https://www.dgca.gov.in/digigov-portal') { resetToLogin(); webViewRef.current?.injectJavaScript(`window.location.href = '${EGCA_URL}';`); return; }
    if (url.includes('sessionexpire') || url.includes('session_expire')) { webViewRef.current?.injectJavaScript(`window.location.href = '${EGCA_URL}';`); return; }
    if (/twofactor|otppage|otptwofa|otp|twofa|verification/.test(url)) { animateUI(); setPhase('otp'); setOtpValue(''); return; }
    if (url.includes('checklogin')) { if (['logbook','selection'].includes(phaseRef.current)) return; animateUI(); setPhase('dashboard'); inject('if(window.__disha_reset) window.__disha_reset();'); return; }
    setTimeout(() => inject('if(window.__disha_analyzePage) window.__disha_analyzePage();'), 1500); 
  }, [inject, resetToLogin]);
  
  const onMessage = useCallback((event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      switch (data.type) {
        case 'CREWAI_READY': animateUI(); setPhase('crewai_extract'); setSsoVisible(false); return;
        case 'ENTRY_DELETED': Alert.alert('✅ Deleted', 'The entry has been removed from the DGCA table.'); return;
        case 'ROSTER_SCRAPED':
          setIsExtracting(false);
          if (!Array.isArray(data.data) || data.data.length === 0) { Alert.alert('No Flights Found', 'No flights found in the selected date range.'); return; }
          Alert.alert('✅ Roster Ready', `Found ${data.data.length} flights.`, [{ text: 'Proceed to EGCA', onPress: () => proceedToEGCA(data.data) }, { text: 'Cancel', style: 'cancel' }]); return;
        case 'FTO_AUTO_SELECTED': setLogbookStatus(prev => ({ ...prev, fto: data.data || 'Air India Express' })); return;
        
        case 'ADD_COMPLETE': 
          animateUI(); 
          setSnapshotFields(data.data); 
          
          // 🚀 WIPE UI MEMORY OF COPILOT
          setCopilotStep(prev => ({ ...prev, selected: false, value: '', searchQuery: '' }));
          setCopilotFeedback({ searching: false, selected: false, message: '' });
          
          setReviewPanelOpen(true); 
          setIsProcessing(false); 
          isProcessingRef.current = false; 
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); 
          return;

        case 'FINAL_SUBMIT_DONE': 
          stopNavigation(); animateUI(); 
          setReviewPanelOpen(false); 
          setIsProcessing(false); isProcessingRef.current = false; 
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); 
          if (!data.isReuse) setCurrentFlight(null); 
          return;

        case 'SCRAPE_ERROR': setIsExtracting(false); Alert.alert('Scrape Error', data.data || 'Failed to scrape roster.'); return;
        case 'captcha': setCaptchaImg(data.base64); return;
        case 'OTP_DETECTED': stopNavigation(); animateUI(); setPhase('otp'); setOtpValue(''); return;
        case 'DASHBOARD_READY': stopNavigation(); animateUI(); setPhase('dashboard'); return;
        case 'TARGET_REACHED': stopNavigation(); animateUI(); setPhase('selection'); return;
        case 'LOGBOOK_FORM_ENTERED': stopNavigation(); animateUI(); setPhase('logbook'); return;
        case 'LOGBOOK_AUTOMATION_READY': setLogbookStatus(prev => ({ ...prev, status: 'AUTOMATION_READY' })); return;
        case 'PIC_TOGGLED_WEB': 
          if(isProcessingRef.current) return; 
          setPicStep(prev => ({ ...prev, selected: true, checked: data.data })); 
          setFormData(prev => ({ ...prev, pic: data.data })); return;
        case 'PILOT_SEARCH_STARTED': setCopilotFeedback({ searching: true, selected: false, message: `🔍 Searching "${data.data?.query}"...` }); return;
        case 'PILOT_SEARCH_NO_RESULTS': setCopilotFeedback({ searching: false, selected: false, message: `❌ No results for "${data.data?.query}"` }); setTimeout(() => setCopilotFeedback({ searching: false, selected: false, message: '' }), 2000); return;
        case 'PILOT_SELECTION_STARTED': setCopilotFeedback({ searching: false, selected: true, message: `✅ Selecting pilot...` }); return;
        case 'PILOT_SELECTED':
          if (data.data.success) { setCopilotFeedback({ searching: false, selected: true, message: `✓ Selected: ${data.data.text}` }); setTimeout(() => setCopilotFeedback({ searching: false, selected: false, message: '' }), 2500); }
          if (data.data.text) { setCopilotStep(prev => ({ ...prev, selected: true, value: data.data.v, searchQuery: data.data.text })); setLogbookStatus(prev => ({ ...prev, copilot: data.data.text })); }
          return;
        case 'PILOT_RESULTS': setCopilotStep(prev => ({ ...prev, options: data.data })); if (data.data.length > 0) { setCopilotFeedback({ searching: false, selected: false, message: `📋 ${data.data.length} pilot(s) found - tap to select` }); setTimeout(() => setCopilotFeedback({ searching: false, selected: false, message: '' }), 2000); } return;
        case 'DROPDOWN_BROADCAST':
          if (data.data.reg?.options?.length) setRegistrationStep(prev => ({ ...prev, options: data.data.reg.options.filter(o => o.value && o.value !== '-1') }));
          if (data.data.copilot?.options?.length) setCopilotStep(prev => ({ ...prev, options: data.data.copilot.options })); return;
        case 'REG_SELECTED': setLogbookStatus(prev => ({ ...prev, registration: data.data })); updateFormField('registration', data.data); return;
        case 'REGISTRATION_OPTIONS_LOADED': setRegistrationStep(prev => ({ ...prev, options: data.data || [], loaded: true })); return;
        case 'AIRPORT_WARNING': Alert.alert('Airport Not Found', `Departure: ${data.data.departure} (${data.data.depFilled ? '✓' : '✗'})\nArrival: ${data.data.arrival} (${data.data.arrFilled ? '✓' : '✗'})\n\nUse valid IATA codes like DEL, BOM, BLR, etc.`, [{ text: 'OK' }]); return;
        case 'LOGIN_ERROR': stopNavigation(); setLoginError(data.data); setTimeout(() => setLoginError(''), 6000); return;
        case 'ADD_ERROR': stopNavigation(); animateUI(); Alert.alert('DGCA Error', data.data || 'Failed to process. Please check missing fields.'); setIsProcessing(false); isProcessingRef.current = false; setReviewPanelOpen(false); return;
        case 'CONSOLE_LOG': case 'AIRPORT_DEBUG': case 'FIELD_UPDATE_SUCCESS': case 'FIELD_UPDATE_CONFIRMED': case 'VERIFICATION_DONE': case 'MANUAL_FILL_SUCCESS': case 'ENGINE_READY': case 'PAGE_ANALYSIS': case 'OTP_SUBMITTED': return; 
        default: break;
      }
    } catch(e) { console.error('Failed to parse message:', e); }
  }, [inject, proceedToEGCA, flightQueue, selectedFlightIndex, updateFormField, handleFlightSelect, stopNavigation]);

  const saveCredentials = async () => {
    if (!egcaId || !password) { Alert.alert('Missing', 'Enter Pilot ID and password.'); return; }
    try { await SecureStore.setItemAsync('egca_id', egcaId); await SecureStore.setItemAsync('egca_password', password); Alert.alert('✅ Saved', `Credentials saved for ${egcaId}.`); setCredModalVisible(false); } catch(e) { Alert.alert('Error', 'Failed to save: ' + e.message); }
  };

  const renderHUD = () => {
    switch(phase) {
      case 'crewai_login':
        return (
          <View>
            <View style={styles.header}>
              <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 6}}>
                <Feather name="cpu" size={24} color="#0EA5E9" style={{marginRight: 8}} />
                <Text style={styles.title}>DISHA<Text style={styles.accent}>AI</Text></Text>
              </View>
              <View style={styles.statusRow}><View style={[styles.statusDot, { backgroundColor: '#38bdf8' }]} /><Text style={styles.statusText}>STEP 1 — CREW ACCESS</Text></View>
              <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}><Text style={styles.logoutButtonText}>🚪 LOGOUT</Text></TouchableOpacity>
            </View>
            <View style={styles.infoCard}><Text style={styles.infoCardTitle}>✈️ CAE CREW ACCESS</Text><Text style={styles.infoCardText}>Log in with your Air India Express email. Microsoft SSO will open automatically.</Text></View>
            <View style={styles.fieldLabelRow}><Text style={styles.fieldLabel}>✉️ AIX EMAIL</Text><Text style={[styles.fieldStatus, crewEmail && styles.fieldStatusValid]}>{crewEmail ? '✓' : 'REQUIRED'}</Text></View>
            <TextInput style={[styles.input, crewEmail && styles.inputValid]} placeholder="firstname.lastname@airindiaexpress.in" placeholderTextColor="#666" value={crewEmail} onChangeText={setCrewEmail} autoCapitalize="none" keyboardType="email-address" />
            <TouchableOpacity style={styles.primaryButton} onPress={handleCrewAILogin}><Text style={styles.primaryButtonText}>🚀 OPEN CREW ACCESS</Text><Text style={styles.primaryButtonSubtext}>MICROSOFT SSO WILL LAUNCH</Text></TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => setPhase('crewai_extract')}><Text style={styles.secondaryButtonText}>⚙ ALREADY LOGGED IN? SKIP TO EXTRACT</Text></TouchableOpacity>
            <TouchableOpacity style={styles.debugButton} onPress={resetToCrewAI}><Text style={styles.debugButtonText}>← BACK TO LOGIN</Text></TouchableOpacity>
          </View>
        );

      case 'crewai_sso':
        return (
          <View>
            <View style={styles.header}>
              <Text style={styles.title}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={styles.statusRow}><View style={[styles.statusDot, { backgroundColor: '#f59e0b' }]} /><Text style={styles.statusText}>MICROSOFT SSO</Text></View>
              <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}><Text style={styles.logoutButtonText}>🚪 LOGOUT</Text></TouchableOpacity>
            </View>
            <View style={styles.ssoCard}>
              <ActivityIndicator size="large" color="#f59e0b" />
              <Text style={styles.ssoCardTitle}>⏳ COMPLETE LOGIN BELOW</Text>
              <Text style={styles.ssoCardText}>Sign in with your Air India Express Microsoft account in the browser window below.</Text>
              <Text style={styles.ssoCardHint}>The HUD will update automatically after successful login.</Text>
            </View>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => setPhase('crewai_extract')}><Text style={styles.secondaryButtonText}>✅ ALREADY LOGGED IN? CONTINUE</Text></TouchableOpacity>
            <TouchableOpacity style={styles.dangerButton} onPress={resetToCrewAI}><Text style={styles.dangerButtonText}>← BACK TO LOGIN</Text></TouchableOpacity>
          </View>
        );

      case 'crewai_extract':
        return (
          <View>
            <View style={styles.brandRow}>
              <Text style={styles.brand}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={[styles.pill, { borderColor: 'rgba(16,185,129,0.3)', backgroundColor: 'rgba(16,185,129,0.08)' }]}><View style={[styles.dot, { backgroundColor: '#10b981' }]} /><Text style={[styles.pillText, { color: '#10b981' }]}>CREW READY</Text></View>
              <TouchableOpacity style={styles.logoutIconSmall} onPress={handleLogout}><Text style={styles.logoutIconText}>🚪</Text></TouchableOpacity>
            </View>
            <View style={styles.infoCardCompact}><Text style={styles.infoCardTitle}>📅 SELECT DATE RANGE</Text><Text style={styles.infoCardText}>Extract FLY-FLY activities only (deadheads skipped).</Text></View>
            <View style={styles.fieldLabelRow}><Text style={styles.fieldLabel}>📅 FROM</Text><Text style={[styles.fieldStatus, extractFromDate && styles.fieldStatusValid]}>{extractFromDate || 'DD/MM/YYYY'}</Text></View>
            <TextInput style={[styles.input, extractFromDate && styles.inputValid]} placeholder="01/03/2026" placeholderTextColor="#666" value={extractFromDate} onChangeText={setExtractFromDate} maxLength={10} />
            <View style={styles.fieldLabelRow}><Text style={styles.fieldLabel}>📅 TO</Text><Text style={[styles.fieldStatus, extractToDate && styles.fieldStatusValid]}>{extractToDate || 'DD/MM/YYYY'}</Text></View>
            <TextInput style={[styles.input, extractToDate && styles.inputValid]} placeholder="31/03/2026" placeholderTextColor="#666" value={extractToDate} onChangeText={setExtractToDate} maxLength={10} />
            <TouchableOpacity style={[styles.primaryButton, isExtracting && { opacity: 0.6 }]} onPress={handleScrapeRoster} disabled={isExtracting}><Text style={styles.primaryButtonText}>{isExtracting ? '⏳ EXTRACTING...' : '📋 EXTRACT FLIGHTS'}</Text><Text style={styles.primaryButtonSubtext}>{isExtracting ? 'SCANNING CALENDAR' : 'FROM CAE CREW ACCESS'}</Text></TouchableOpacity>
            <TouchableOpacity style={styles.debugButton} onPress={resetToCrewAI}><Text style={styles.debugButtonText}>← back</Text></TouchableOpacity>
          </View>
        );

      case 'login':
        return (
          <View>
            <View style={styles.header}>
              <Text style={styles.title}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={styles.statusRow}><View style={styles.statusDot} /><Text style={styles.statusText}>EGCA UPLINK</Text></View>
              <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}><Text style={styles.logoutButtonText}>🚪 LOGOUT</Text></TouchableOpacity>
            </View>
            {flightQueue.length > 0 && (
              <View style={styles.successBanner}><Text style={styles.successBannerText}>✅ {flightQueue.length} FLIGHTS LOADED</Text><Text style={styles.successBannerSubtext}>Log in to start filling</Text></View>
            )}
            <View style={styles.fieldLabelRow}><Text style={styles.fieldLabel}>🔑 PILOT ID</Text><Text style={[styles.fieldStatus, egcaId && styles.fieldStatusValid]}>{egcaId ? '✓' : 'REQUIRED'}</Text></View>
            <TextInput style={[styles.input, egcaId && styles.inputValid]} placeholder="EGCA Pilot ID" placeholderTextColor="#666" value={egcaId} onChangeText={setEgcaId} autoCapitalize="characters" />
            <View style={styles.fieldLabelRow}><Text style={styles.fieldLabel}>🛡️ PASSWORD</Text><Text style={[styles.fieldStatus, password && styles.fieldStatusValid]}>{password ? '✓' : 'REQUIRED'}</Text></View>
            <TextInput style={[styles.input, password && styles.inputValid]} placeholder="Password" placeholderTextColor="#666" value={password} onChangeText={setPassword} secureTextEntry />
            <View style={styles.fieldLabelRow}><Text style={styles.fieldLabel}>🎯 CAPTCHA</Text><Text style={[styles.fieldStatus, captchaImg && styles.fieldStatusValid]}>{captchaImg ? '✓' : 'LOADING...'}</Text></View>
            <View style={styles.captchaContainer}>
              <View style={styles.captchaBox}>{captchaImg && <Image source={{ uri: captchaImg }} style={styles.captchaImage} resizeMode="contain" />}</View>
              <TouchableOpacity onPress={handleRefreshCaptcha} style={styles.refreshBtn}><Text style={styles.refreshBtnText}>🔄</Text></TouchableOpacity>
            </View>
            <TextInput style={[styles.input, captchaInput && styles.inputValid]} placeholder="ENTER AUTH CODE" placeholderTextColor="#666" value={captchaInput} onChangeText={setCaptchaInput} autoCapitalize="characters" />
            {flightQueue.length === 0 && (
              <TouchableOpacity style={styles.crewAccessBtn} onPress={() => { setPhase('crewai_login'); setWebViewSource({ uri: CREWAI_URL }); }}>
                <View><Text style={styles.crewAccessBtnText}>📋 FETCH ROSTER FROM CREW ACCESS</Text><Text style={styles.crewAccessBtnSubtext}>Auto-extract flights from CAE CrewAI portal</Text></View>
                <Text style={{ color: '#38bdf8', fontSize: 18 }}>→</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.directManualBtn} onPress={startDirectManualEntry}>
              <View><Text style={styles.directManualBtnText}>✏️ DIRECT MANUAL ENTRY</Text><Text style={styles.directManualBtnSubtext}>Fill logbook manually without CrewAI roster</Text></View>
              <Text style={{ color: '#a78bfa', fontSize: 18 }}>✏️</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryButton} onPress={handleSync}>
              <Text style={styles.primaryButtonText}>🚀 INITIATE AUTHORIZATION</Text>
              <Text style={styles.primaryButtonSubtext}>SECURE UPLINK TO DGCA</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => setCredModalVisible(true)}><Text style={styles.secondaryButtonText}>💾 SAVE CREDENTIALS</Text></TouchableOpacity>
            {loginError && <View style={styles.errorBanner}><Text style={styles.errorBannerText}>⚠️ {loginError}</Text></View>}
            
            <Modal visible={credModalVisible} transparent animationType="slide" onRequestClose={() => setCredModalVisible(false)}>
              <View style={styles.modalOverlay}><View style={styles.modalContent}><Text style={styles.modalTitle}>Save Credentials</Text><Text style={styles.modalMessage}>Store your EGCA credentials securely on this device.</Text><View style={styles.modalButtonRow}><TouchableOpacity style={styles.modalButton} onPress={saveCredentials}><Text style={styles.modalButtonText}>Save</Text></TouchableOpacity><TouchableOpacity style={[styles.modalButton, styles.modalButtonCancel]} onPress={() => setCredModalVisible(false)}><Text style={styles.modalButtonText}>Cancel</Text></TouchableOpacity></View></View></View>
            </Modal>
          </View>
        );

      case 'otp':
        return (
          <View>
            <View style={styles.header}>
              <Text style={styles.title}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={styles.statusRow}><View style={[styles.statusDot, { backgroundColor: '#f59e0b' }]} /><Text style={styles.statusText}>TWO-FACTOR AUTH</Text></View>
              <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}><Text style={styles.logoutButtonText}>🚪 LOGOUT</Text></TouchableOpacity>
            </View>
            <View style={styles.otpContainer}>
              <Text style={styles.otpLabel}>ENTER VERIFICATION CODE</Text>
              <TextInput style={styles.otpInput} placeholder="000000" placeholderTextColor="#666" value={otpValue} onChangeText={(text) => { const digits = text.replace(/[^0-9]/g, '').slice(0, 6); setOtpValue(digits); if (digits.length === 6) setTimeout(() => inject(`if(window.__disha_submitOtp) window.__disha_submitOtp(${JSON.stringify(digits)});`), 300); }} keyboardType="numeric" maxLength={6} autoFocus />
              <Text style={[styles.otpHint, otpValue.length === 6 && styles.otpHintSuccess]}>{otpValue.length === 6 ? '✓ AUTO-SUBMITTING...' : `${otpValue.length}/6 DIGITS`}</Text>
              <EliteButton title="VERIFY & CONTINUE" iconName="shield" onPress={() => handleOtpSubmit(otpValue)} style={{marginTop: 16}} />
            </View>
            <EliteButton title="BACK TO LOGIN" iconName="arrow-left" variant="outline" onPress={() => { animateUI(); setPhase('login'); }} style={{marginTop: 20}} />
          </View>
        );

      case 'dashboard':
        return (
          <View>
            <View style={styles.brandRow}>
              <Text style={styles.brand}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={[styles.pill, { borderColor: 'rgba(56,189,248,0.3)' }]}><View style={[styles.dot, { backgroundColor: '#38bdf8' }]} /><Text style={[styles.pillText, { color: '#38bdf8' }]}>NAVIGATING</Text></View>
              <TouchableOpacity style={styles.logoutIconSmall} onPress={handleLogout}><Text style={styles.logoutIconText}>🚪</Text></TouchableOpacity>
            </View>
            <Text style={styles.telemetry}>PILOT: <Text style={styles.accent}>{egcaId || 'AIX_PILOT'}</Text></Text>
            {flightQueue.length > 0 && <Text style={styles.successText}>✅ {flightQueue.length} FLIGHTS READY</Text>}
            <Text style={styles.navStatus}>⏳ Auto-navigating to E-Log Book...</Text>
          </View>
        );

      case 'selection':
        return (
          <View>
            <View style={styles.brandRow}>
              <Text style={styles.brand}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={styles.pill}><View style={[styles.dot, { backgroundColor: '#10b981' }]} /><Text style={styles.pillText}>SELECTION_READY</Text></View>
              <TouchableOpacity style={styles.logoutIconSmall} onPress={handleLogout}><Text style={styles.logoutIconText}>🚪</Text></TouchableOpacity>
            </View>
            <Text style={styles.selectionText}>EGCA SELECTION PAGE LOADED</Text>
            <TouchableOpacity style={styles.authorizeBtn} onPress={handleAuthorizeJump}><Text style={styles.authorizeBtnText}>⚡ FILL E-LOG BOOK</Text><Text style={styles.authorizeBtnSubtext}>SCHEDULED · CURRENT ENTRY · AUTO-SELECT</Text></TouchableOpacity>
            <View style={styles.infoBox}><Text style={styles.infoBoxTitle}>AUTO-SELECTING:</Text><Text style={styles.infoBoxText}>✓ Scheduled / Non-Scheduled</Text><Text style={styles.infoBoxText}>✓ Current Entry</Text><Text style={styles.infoBoxText}>✓ Next → Logbook Form</Text></View>
            <TouchableOpacity style={styles.debugBtn} onPress={() => { setPhase('logbook'); setTimeout(() => inject(AUTOMATION_JS), 3000); }}><Text style={styles.debugBtnText}>⚙ FORCE SKIP TO LOGBOOK</Text></TouchableOpacity>
          </View>
        );

      case 'logbook':
        const prereqsMet = registrationStep.selected;
        
        // 🌟 FIX: Locked if PIC is NOT checked OR if Copilot is missing!
        const isSubmitLocked = !picStep.checked || !copilotStep.value || copilotStep.value.length < 2;
        
        return (
          <View>
            <View style={styles.logbookHeader}>
              <View><Text style={styles.brandText}>DISHA<Text style={styles.brandAccent}>AI</Text></Text>
                <View style={styles.statusPills}>
                  <View style={[styles.statusPill, styles.logbookPill]}><Text style={styles.pillText}>LOGBOOK</Text></View>
                  <View style={[styles.statusPill, styles.elitePill]}><Text style={styles.pillText}>ELITE</Text></View>
                  {directManualMode && <View style={[styles.statusPill, styles.manualModePill]}><Text style={styles.pillText}>✏️ MANUAL</Text></View>}
                </View>
              </View>
              <TouchableOpacity style={styles.logoutIconSmall} onPress={handleLogout}><Text style={styles.logoutIconText}>🚪</Text></TouchableOpacity>
              <TouchableOpacity style={styles.hudToggleBtn} onPress={() => { animateUI(); setHudExpanded(!hudExpanded); }}><Text style={styles.hudToggleBtnText}>{hudExpanded ? '▼' : '▲'}</Text></TouchableOpacity>
            </View>

            <View style={[styles.flightQueueSection, (reviewPanelOpen || isProcessing) && { opacity: 0.5 }]} pointerEvents={reviewPanelOpen || isProcessing ? "none" : "auto"}>
              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>FLIGHT QUEUE</Text><Text style={styles.sectionCount}>{flightQueue.length} FLIGHTS</Text></View>
              <ScrollView style={styles.flightQueueScroll} nestedScrollEnabled>
                {flightQueue.length === 0 ? (
                  <View style={styles.emptyQueue}><Text style={styles.emptyText}>No flights loaded</Text><Text style={styles.emptySubtext}>Extract from CrewAI or tap NEW MANUAL</Text></View>
                ) : (
                  flightQueue.map((flight, index) => (
                    <TouchableOpacity key={index} style={[styles.flightCard, selectedFlightIndex === index && styles.flightCardSelected, index < selectedFlightIndex && styles.flightCardDone]} onPress={() => handleFlightSelect(index)}>
                      <View style={styles.flightCardHeader}><Text style={[styles.flightCardNumber, index < selectedFlightIndex && styles.flightCardDoneText]}>{index < selectedFlightIndex ? '✓ ' : ''}{flight.flightNumber}</Text>
                        {index === selectedFlightIndex ? <View style={styles.flightBadgeActive}><Text style={styles.flightBadgeText}>▶ IN PROGRESS</Text></View> : index < selectedFlightIndex ? <View style={styles.flightBadgeDone}><Text style={styles.flightBadgeText}>✓ DONE</Text></View> : <TouchableOpacity style={styles.injectButton} onPress={() => { handleFlightSelect(index); setTimeout(() => inject(`if(window.__disha_fillFlight) window.__disha_fillFlight(${JSON.stringify(flight)});`), 500); }}><Text style={styles.injectButtonText}>INJECT</Text></TouchableOpacity>}
                      </View>
                      <Text style={styles.flightCardRoute}>{flight.departure} → {flight.arrival}</Text>
                      <Text style={styles.flightCardTime}>{flight.depTime} - {flight.arrTime}{flight.date ? '  · ' + flight.date : ''}</Text>
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            </View>

            {currentFlight && (
              <View style={styles.flightStrip}>
                <View style={styles.stripCell}><Text style={styles.stripLabel}>FLIGHT</Text><Text style={styles.stripValue}>{currentFlight.flightNumber}</Text></View>
                <View style={styles.stripCell}><Text style={styles.stripLabel}>ROUTE</Text><Text style={styles.stripValue}>{currentFlight.departure}→{currentFlight.arrival}</Text></View>
                <View style={styles.stripCell}><Text style={styles.stripLabel}>TIMES</Text><Text style={styles.stripValue}>{currentFlight.depTime}-{currentFlight.arrTime}</Text></View>
                <View style={styles.stripCell}><Text style={styles.stripLabel}>DUR</Text><Text style={styles.stripValue}>{calcDur(currentFlight.depTime, currentFlight.arrTime)}</Text></View>
              </View>
            )}

            <View style={styles.compactStatusBar}>
              <View style={styles.csbPill}>
                <Text style={styles.csbLabel}>FTO</Text>
                <Text style={[styles.csbValue, { color: logbookStatus.fto.includes('Express') ? '#10b981' : '#f59e0b' }]} numberOfLines={1}>
                  {logbookStatus.fto.includes('Express') ? 'Air India Express' : (logbookStatus.fto || 'Selecting...')}
                </Text>
              </View>
              <View style={styles.csbPill}><Text style={styles.csbLabel}>REG</Text><Text style={[styles.csbValue, { color: logbookStatus.registration !== '—' ? '#10b981' : '#f59e0b' }]}>{logbookStatus.registration !== '—' ? logbookStatus.registration : 'Select'}</Text></View>
              <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); inject('if(window.__disha_broadcast) window.__disha_broadcast();'); inject('if(window.__disha_autoFTO) window.__disha_autoFTO();'); }} style={styles.syncBtn}><Text style={styles.syncBtnText}>↺ SYNC</Text></TouchableOpacity>
            </View>

            {currentFlight && !reviewPanelOpen && (
              <View style={styles.hudDropdownsSection}>
                <Text style={styles.sectionTitle}>QUICK SELECT</Text>
                <View style={styles.stepSection}><Text style={styles.stepTitle}>🛩️ AIRCRAFT REGISTRATION</Text>
                  <TextInput 
                    style={styles.copilotInput} 
                    placeholder="🔍 Type VT-XXX (e.g. AMD)..." 
                    placeholderTextColor="#64748b" 
                    value={registrationStep.searchQuery} 
                    onChangeText={(text) => setRegistrationStep(prev => ({...prev, searchQuery: text}))} 
                  />
                  {registrationStep.options.length > 0 ? (
                    <ScrollView style={styles.regDropdown} nestedScrollEnabled>
                      {registrationStep.options
                        .filter(opt => (opt.text || opt).toLowerCase().includes((registrationStep.searchQuery || '').toLowerCase()))
                        .map((opt, i) => (
                          <TouchableOpacity key={i} style={[styles.regOption, registrationStep.value === (opt.value || opt) && styles.regOptionSelected]} onPress={() => handleRegistrationSelect(opt.value || opt)}>
                            <Text style={styles.regOptionText}>{opt.text || opt}</Text>
                            {registrationStep.value === (opt.value || opt) && <Text style={{ color: '#10b981' }}>✓</Text>}
                          </TouchableOpacity>
                      ))}
                    </ScrollView>
                  ) : (<View style={styles.regDropdownPlaceholder}><Text style={styles.placeholderText}>⏳ Loading registration options...</Text></View>)}
                  {registrationStep.value && <Text style={styles.selectionSuccess}>✓ SELECTED: {registrationStep.value}</Text>}
                </View>
              </View>
            )}

            {!reviewPanelOpen ? (
              <>
                <View style={styles.manualEntrySection}>
                  <View style={styles.manualHeader}><Text style={styles.sectionTitle}>✏️ MANUAL OVERRIDE</Text>
                    <TouchableOpacity style={[styles.modeToggleBtn, manualEntryMode && styles.modeToggleActive]} onPress={() => { animateUI(); setManualEntryMode(!manualEntryMode); }}><Text style={styles.modeToggleText}>{manualEntryMode ? '🔧 MANUAL MODE' : '🤖 AUTO MODE'}</Text></TouchableOpacity>
                  </View>
                  {manualEntryMode && (
                    <>
                      <TouchableOpacity style={styles.newManualBtn} onPress={createBlankManualEntry}><Text style={styles.newManualBtnText}>➕ CREATE NEW MANUAL ENTRY</Text><Text style={styles.newManualBtnSubtext}>Start a blank entry from scratch</Text></TouchableOpacity>
                      
                      {!prereqsMet ? (
                        <View style={{backgroundColor: 'rgba(245,158,11,0.1)', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#f59e0b', marginBottom: 12}}>
                           <Text style={{color: '#f59e0b', fontSize: 11, textAlign: 'center'}}>⚠️ Please select Registration from Quick Select to unlock form fields.</Text>
                        </View>
                      ) : (
                        <>
                          <View style={styles.manualInputGroup}><Text style={styles.manualLabel}>✈️ FLIGHT NO</Text><TextInput style={styles.manualInput} value={formData.flightNumber || currentFlight?.flightNumber || ''} onChangeText={(text) => updateFormField('flightNumber', text)} placeholder="e.g., IX1234" placeholderTextColor="#64748b" /></View>
                          <View style={styles.manualInputGroup}>
                            <Text style={styles.manualLabel}>📅 DATE</Text>
                            <TextInput 
                              style={styles.manualInput} 
                              value={formData.date !== undefined ? formData.date : ''} 
                              onChangeText={(text) => updateFormField('date', formatDate(text))} 
                              placeholder="DD/MM/YYYY" 
                              placeholderTextColor="#64748b" 
                              keyboardType="numeric" 
                              maxLength={10} 
                            />
                          </View>
                          
                          <View style={styles.manualRow}>
                            <View style={[styles.manualInputGroup, { flex: 2 }]}><Text style={styles.manualLabel}>🛫 FROM</Text><TextInput style={styles.manualInput} value={formData.departure || currentFlight?.departure || ''} onChangeText={(text) => updateFormField('departure', text)} placeholder="DEL" placeholderTextColor="#64748b" autoCapitalize="characters" /></View>
                            <TouchableOpacity onPress={handleSwapAirports} style={{alignSelf: 'center', marginHorizontal: 5, marginTop: 10, backgroundColor: '#1e293b', padding: 8, borderRadius: 20}}>
                                <Text style={{fontSize: 16}}>🔄</Text>
                            </TouchableOpacity>
                            <View style={[styles.manualInputGroup, { flex: 2 }]}><Text style={styles.manualLabel}>🛬 TO</Text><TextInput style={styles.manualInput} value={formData.arrival || currentFlight?.arrival || ''} onChangeText={(text) => updateFormField('arrival', text)} placeholder="BOM" placeholderTextColor="#64748b" autoCapitalize="characters" /></View>
                          </View>
                          
                          <View style={styles.manualRow}>
                            <View style={[styles.manualInputGroup, { flex: 1 }]}><Text style={styles.manualLabel}>⏰ DEP</Text><TextInput style={[styles.manualInput, { textAlign: 'center' }]} value={formData.depTime || currentFlight?.depTime || ''} onChangeText={(text) => updateFormField('depTime', formatTime(text))} placeholder="HH:MM" placeholderTextColor="#64748b" keyboardType="numeric" maxLength={5} /></View>
                            <View style={[styles.manualInputGroup, { flex: 1 }]}><Text style={styles.manualLabel}>⏰ ARR</Text><TextInput style={[styles.manualInput, { textAlign: 'center' }]} value={formData.arrTime || currentFlight?.arrTime || ''} onChangeText={(text) => updateFormField('arrTime', formatTime(text))} placeholder="HH:MM" placeholderTextColor="#64748b" keyboardType="numeric" maxLength={5} /></View>
                            <View style={[styles.manualInputGroup, { flex: 1.5, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(56,189,248,0.1)', borderRadius: 10, borderWidth: 1, borderColor: 'rgba(56,189,248,0.3)' }]}>
                                <Text style={{color: '#38bdf8', fontSize: 10, fontWeight: 'bold'}}>TOTAL DUR</Text>
                                <Text style={{color: '#fff', fontSize: 14, fontWeight: '800'}}>{calcDur(formData.depTime || currentFlight?.depTime, formData.arrTime || currentFlight?.arrTime)}</Text>
                            </View>
                          </View>
                          
                          <View style={styles.manualRow}>
                            <View style={[styles.manualInputGroup, { flex: 2 }]}><Text style={styles.manualLabel}>🌞/🌙 FLIGHT TIME</Text><View style={styles.timeTypeRow}>{['day', 'night', 'both'].map(type => (<TouchableOpacity key={type} style={[styles.timeTypeBtn, formData.flightTimeType === type && styles.timeTypeActive]} onPress={() => updateFormField('flightTimeType', type)}><Text style={styles.timeTypeText}>{type.toUpperCase()}</Text></TouchableOpacity>))}</View></View>
                          </View>

                          {formData.flightTimeType === 'both' && (
                            <View style={styles.manualRow}>
                              <View style={[styles.manualInputGroup, { flex: 1 }]}>
                                <Text style={styles.manualLabel}>🌞 DAY DUR</Text>
                                <TextInput style={styles.manualInput} value={formData.dayDuration} onChangeText={handleDayDurationChange} placeholder="HH:MM" placeholderTextColor="#64748b" />
                              </View>
                              <View style={[styles.manualInputGroup, { flex: 1 }]}>
                                <Text style={styles.manualLabel}>🌙 NIGHT DUR</Text>
                                <TextInput style={styles.manualInput} value={formData.nightDuration} onChangeText={handleNightDurationChange} placeholder="HH:MM" placeholderTextColor="#64748b" />
                              </View>
                            </View>
                          )}

                          <View style={styles.manualActionRow}>
                            <TouchableOpacity style={[styles.manualFillButton, styles.resetButton]} onPress={resetManualForm}>
                              <Text style={styles.manualFillButtonText}>🗑️ RESET</Text>
                            </TouchableOpacity>
                          </View>
                        </>
                      )}
                    </>
                  )}
                </View>

                <View style={styles.actionButtons}>
                  <TouchableOpacity style={[styles.actionButton, styles.newBtnStyle, isProcessing && {opacity: 0.5}]} disabled={isProcessing} onPress={createBlankManualEntry}>
                    <Text style={styles.actionBtnIcon}>➕</Text>
                    <Text style={styles.actionButtonText}>NEW</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={[styles.actionButton, styles.deleteBtnStyle, isProcessing && {opacity: 0.5}]} disabled={isProcessing} onPress={() => {
                      Alert.alert('Delete Entry', 'Remove the last added entry from the DGCA portal table?', [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Delete', style: 'destructive', onPress: () => inject('if(window.__disha_deleteLastEntry) window.__disha_deleteLastEntry();') }
                      ]);
                  }}>
                    <Text style={styles.actionBtnIcon}>🗑️</Text>
                    <Text style={styles.actionButtonText}>DELETE</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={[styles.actionButton, styles.fillBtnStyle, isProcessing && {opacity: 0.5}]} disabled={isProcessing} onPress={handleFillAndAdd}>
                    <Text style={[styles.actionBtnIcon, {fontSize: 16}]}>{isProcessing ? '⏳' : '⚡'}</Text>
                    <Text style={[styles.actionButtonText, {fontSize: 11}]}>{isProcessing ? 'WAIT...' : 'PREPARE ENTRY'}</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.pendingWarningBox}>
                <Text style={styles.pendingWarningText}>⚠️ Submit or Cancel the current entry before adding a new one.</Text>
              </View>
            )}

           {reviewPanelOpen && snapshotFields.length > 0 && (
              <>
                <View style={styles.reviewCard}>
                  <Text style={styles.reviewTitle}>✅ ENTRY READY</Text>
                  
                  {/* Flight Number and Registration */}
                  <View style={styles.reviewRow}>
                    <View style={styles.reviewCell}>
                      <Text style={styles.reviewLabel}>FLIGHT</Text>
                      <Text style={styles.reviewValue}>
                        {snapshotFields.find(f => f.l === 'Flight Number')?.v || formData.flightNumber || currentFlight?.flightNumber || '—'}
                      </Text>
                    </View>
                    <View style={styles.reviewCell}>
                      <Text style={styles.reviewLabel}>REG</Text>
                      <Text style={styles.reviewValue}>
                        {snapshotFields.find(f => f.l === 'Registration')?.v || formData.registration || '—'}
                      </Text>
                    </View>
                  </View>
                  
                  {/* FROM and TO with arrow */}
                  <View style={styles.reviewRow}>
                    <View style={styles.reviewCell}>
                      <Text style={styles.reviewLabel}>FROM</Text>
                      <Text style={styles.reviewValueLarge}>
                        {snapshotFields.find(f => f.l === 'Departure Airport')?.v || formData.departure || currentFlight?.departure || '—'}
                      </Text>
                    </View>
                    <Text style={styles.reviewArrow}>→</Text>
                    <View style={styles.reviewCell}>
                      <Text style={styles.reviewLabel}>TO</Text>
                      <Text style={styles.reviewValueLarge}>
                        {snapshotFields.find(f => f.l === 'Arrival Airport')?.v || formData.arrival || currentFlight?.arrival || '—'}
                      </Text>
                    </View>
                  </View>
                  
                  {/* DEP, ARR, DUR */}
                  <View style={styles.reviewRow}>
                    <View style={styles.reviewCell}>
                      <Text style={styles.reviewLabel}>DEP</Text>
                      <Text style={styles.reviewValue}>
                        {snapshotFields.find(f => f.l === 'Departure Time')?.v || formData.depTime || currentFlight?.depTime || '—'}
                      </Text>
                    </View>
                    <View style={styles.reviewCell}>
                      <Text style={styles.reviewLabel}>ARR</Text>
                      <Text style={styles.reviewValue}>
                        {snapshotFields.find(f => f.l === 'Arrival Time')?.v || formData.arrTime || currentFlight?.arrTime || '—'}
                      </Text>
                    </View>
                    <View style={styles.reviewCell}>
                      <Text style={styles.reviewLabel}>DUR</Text>
                      <Text style={styles.reviewValue}>
                        {snapshotFields.find(f => f.l === 'Total Duration')?.v || 
                         calcDur(formData.depTime || currentFlight?.depTime, formData.arrTime || currentFlight?.arrTime)}
                      </Text>
                    </View>
                  </View>
                  
                  {/* Other details */}
                  <View style={styles.reviewRow}>
                    <View style={styles.reviewCell}>
                      <Text style={styles.reviewLabel}>ACTUAL INSTRUMENT</Text>
                      <Text style={styles.reviewValue}>{snapshotFields.find(f => f.l === 'Actual Instrument')?.v || '—'}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.reviewRow}>
                    <View style={styles.reviewCell}>
                      <Text style={styles.reviewLabel}>PURPOSE</Text>
                      <Text style={styles.reviewValue}>{snapshotFields.find(f => f.l === 'Flight Purpose')?.v || 'Commercial'}</Text>
                    </View>
                    <View style={styles.reviewCell}>
                      <Text style={styles.reviewLabel}>EXERCISE</Text>
                      <Text style={styles.reviewValue}>{snapshotFields.find(f => f.l === 'Exercise Type')?.v || 'General'}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.reviewFooter}>
                    <Text style={styles.reviewFooterText}>
                      🔐 VERIFIER: {snapshotFields.find(f => f.l === 'Verifier Name')?.v || 'Santhosh Sivan'}
                    </Text>
                  </View>
                </View>
                
                {/* --- 🚀 RE-SELECT PILOT BEFORE SUBMISSION --- */}
                <View style={{ marginTop: 4, marginBottom: 12, paddingHorizontal: 16 }}>
                  <Text style={styles.sectionTitle}>👨‍✈️ RE-SELECT PILOT FOR SUBMISSION</Text>
                  
                  <View style={[styles.stepSection, { marginTop: 8 }]}>
                    <Text style={styles.stepTitle}>PILOT IN COMMAND</Text>
                    <TouchableOpacity style={[styles.picToggle, picStep.checked && styles.picToggleSelected]} onPress={handlePicToggle}>
                      <Text style={styles.picToggleText}>PIC: {picStep.checked ? '✅ YES' : '❌ NO'}</Text>
                    </TouchableOpacity>
                  </View>

                  {picStep.checked && (
                    <View style={styles.stepSection}>
                      <Text style={styles.stepTitle}>STUDENT / CO-PILOT</Text>
                      <TextInput style={styles.copilotInput} placeholder="🔍 Type pilot name (2+ chars)…" placeholderTextColor="#64748b" value={copilotStep.searchQuery} onChangeText={handleCopilotSearch} />
                      {copilotFeedback.message ? (
                        <View style={[styles.copilotFeedback, copilotFeedback.selected ? styles.copilotFeedbackSuccess : copilotFeedback.searching ? styles.copilotFeedbackSearching : styles.copilotFeedbackInfo]}>
                          <Text style={styles.copilotFeedbackText}>{copilotFeedback.message}</Text>
                        </View>
                      ) : null}
                      {copilotStep.options.length > 0 ? (
                        <ScrollView style={styles.copilotOptions} nestedScrollEnabled>
                          {copilotStep.options.map((opt, i) => {
                            const val = opt.v || opt.value || opt;
                            const label = opt.t || opt.text || opt;
                            return (
                              <TouchableOpacity key={i} style={[styles.copilotOption, copilotStep.value === val && styles.copilotOptionSelected]} onPress={() => handleCopilotSelect(val, label)}>
                                <Text style={styles.copilotOptionText}>{String(label)}</Text>
                                {copilotStep.value === val && <Text style={{ color: '#10b981' }}>✓</Text>}
                              </TouchableOpacity>
                            );
                          })}
                        </ScrollView>
                      ) : copilotStep.searchQuery.length >= 2 && !copilotFeedback.message ? (
                        <View style={styles.copilotPlaceholder}><Text style={styles.placeholderText}>⏳ Searching EGCA...</Text></View>
                      ) : null}
                      {copilotStep.value ? <Text style={styles.selectionSuccess}>SELECTED: {String(copilotStep.searchQuery)}</Text> : null}
                    </View>
                  )}
                </View>
                
               <View style={styles.reviewActions}>
                  <View style={styles.reviewRowGroup}>
                    {/* 🌟 FIX: Lock mechanism variable applied to buttons */}
                    <TouchableOpacity 
                      style={[styles.reviewBtn, styles.reviewBtnSubmit, isSubmitLocked && { opacity: 0.3 }]} 
                      onPress={() => handleFinalSubmit(false)}
                      disabled={isSubmitLocked}
                    >
                      <Text style={styles.reviewBtnText}>{isSubmitLocked ? '🔒 SELECT PILOT' : '✅ SUBMIT TO DGCA'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.reviewBtn, styles.reviewBtnReuse, isSubmitLocked && { opacity: 0.3 }]} 
                      onPress={() => handleFinalSubmit(true)}
                      disabled={isSubmitLocked}
                    >
                      <Text style={styles.reviewBtnText}>{isSubmitLocked ? '🔒 LOCKED' : '♻️ ADD & REUSE'}</Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity style={[styles.reviewBtn, styles.reviewBtnCancel]} onPress={() => {
                    animateUI();
                    setReviewPanelOpen(false);
                    isProcessingRef.current = false;
                    setIsProcessing(false);
                    inject('if(window.__disha_deleteLastEntry) window.__disha_deleteLastEntry();');
                  }}>
                    <Text style={styles.reviewBtnCancelText}>❌ DISCARD & DELETE ENTRY</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {!reviewPanelOpen && <View style={styles.instructionBox}><Text style={styles.instructionText}>Ready for flight processing</Text></View>}
            <View style={styles.debugButtons}><TouchableOpacity style={styles.debugButton} onPress={() => inject('if(window.__disha_autoFTO) window.__disha_autoFTO();')}><Text style={styles.debugButtonText}>AUTO-SELECT FTO</Text></TouchableOpacity></View>
          </View>
        );

      default: return null;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#020617" />
      
      {isNavigating && (
        <BlurView intensity={30} tint="dark" style={styles.navOverlay}>
          <ActivityIndicator size="large" color="#059669" />
          <Text style={styles.navOverlayText}>{navMessage}</Text>
          <Text style={styles.navOverlaySubtext}>Securely connecting to DGCA...</Text>
        </BlurView>
      )}

      <View style={[
        styles.hud, 
        (phase === 'logbook' && !hudExpanded) && { flex: 0.30 } 
      ]}>
        <ScrollView 
          style={styles.hudScroll} 
          contentContainerStyle={styles.hudContent} 
          showsVerticalScrollIndicator={false} 
          keyboardShouldPersistTaps="handled"
        >
          {renderHUD()}
        </ScrollView>
      </View>

      <View style={[
        styles.engineRoom, 
        (phase === 'logbook' && !hudExpanded) && { flex: 0.70 }
      ]}>
       <WebView 
          ref={webViewRef} 
          source={webViewSource} 
          injectedJavaScript={script} 
          javaScriptEnabled 
          domStorageEnabled 
          mixedContentMode="always" 
          thirdPartyCookiesEnabled 
          sharedCookiesEnabled 
          onNavigationStateChange={onNavChange} 
          onMessage={onMessage} 
          startInLoadingState={true}
          renderLoading={() => <ActivityIndicator size="large" color="#38bdf8" style={{position: 'absolute', top: '50%', left: '50%', transform: [{translateX: -18}, {translateY: -18}]}} />}
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.warn('WebView error: ', nativeEvent);
            Alert.alert("Connection Error", "Failed to reach the DGCA portal. Check your internet connection.");
          }}
          userAgent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36" 
          style={{ flex: 1, backgroundColor: '#0f172a' }} 
        />
      </View>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#020617' },
  hud: { flex: 0.70, backgroundColor: '#020617' },
  engineRoom: { flex: 0.30 },
  hudScroll: { flex: 1 },
  hudContent: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
  navOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, justifyContent: 'center', alignItems: 'center' },
  navOverlayText: { color: '#10b981', fontSize: 16, fontWeight: '800', marginTop: 16, letterSpacing: 1 },
  navOverlaySubtext: { color: '#64748b', fontSize: 11, marginTop: 6 },
  header: { alignItems: 'center', marginBottom: 20, position: 'relative' },
  title: { fontSize: 20, fontWeight: 'bold', color: '#00d4ff', marginBottom: 6, textShadowColor: '#0099cc', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 },
  accent: { color: '#10b981', fontWeight: '900' },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10b981', marginRight: 8 },
  statusText: { fontSize: 9, color: '#10b981', letterSpacing: 2, fontWeight: '800' },
  logoutButton: { position: 'absolute', right: 0, top: 0, backgroundColor: 'rgba(220,38,38,0.2)', padding: 8, borderRadius: 30, borderWidth: 1, borderColor: '#dc2626' },
  logoutButtonText: { fontSize: 16, color: '#dc2626', fontWeight: 'bold' },
  logoutIconSmall: { position: 'absolute', right: 0, top: 4, backgroundColor: 'rgba(220,38,38,0.15)', padding: 6, borderRadius: 25 },
  logoutIconText: { fontSize: 14, color: '#dc2626' },
  infoCard: { backgroundColor: 'rgba(56,189,248,0.08)', borderRadius: 12, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: 'rgba(56,189,248,0.2)' },
  infoCardCompact: { backgroundColor: 'rgba(16,185,129,0.06)', borderRadius: 10, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(16,185,129,0.2)' },
  infoCardTitle: { color: '#38bdf8', fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginBottom: 6 },
  infoCardText: { color: '#94a3b8', fontSize: 11, lineHeight: 16 },
  ssoCard: { backgroundColor: 'rgba(245,158,11,0.1)', borderRadius: 14, padding: 20, alignItems: 'center', marginBottom: 16, borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)' },
  ssoCardTitle: { color: '#f59e0b', fontSize: 13, fontWeight: '800', marginTop: 12, marginBottom: 8 },
  ssoCardText: { color: '#94a3b8', fontSize: 11, textAlign: 'center', marginBottom: 8 },
  ssoCardHint: { color: '#64748b', fontSize: 10, textAlign: 'center' },
  fieldLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, marginTop: 8 },
  fieldLabel: { fontSize: 11, color: '#8899aa', fontWeight: '600', letterSpacing: 1 },
  fieldStatus: { fontSize: 10, color: '#666', fontWeight: '500' },
  fieldStatusValid: { color: '#10b981' },
  input: { backgroundColor: '#0f1419', color: '#e6f1ff', borderRadius: 10, padding: 12, fontSize: 14, borderWidth: 1, borderColor: 'rgba(56,189,248,0.2)', marginBottom: 4 },
  inputValid: { borderColor: 'rgba(16,185,129,0.5)', backgroundColor: 'rgba(16,185,129,0.05)' },
  primaryButton: { backgroundColor: '#0369a1', borderRadius: 16, paddingVertical: 16, paddingHorizontal: 20, alignItems: 'center', marginTop: 12, marginBottom: 8, borderWidth: 2, borderColor: '#0e7cae', shadowColor: '#0369a1', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 1.5, marginBottom: 4 },
  primaryButtonSubtext: { color: 'rgba(255,255,255,0.7)', fontSize: 10, letterSpacing: 1 },
  secondaryButton: { backgroundColor: 'rgba(56,189,248,0.15)', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center', marginBottom: 8, borderWidth: 1.5, borderColor: '#38bdf8' },
  secondaryButtonText: { color: '#38bdf8', fontSize: 13, fontWeight: '700', letterSpacing: 1 },
  dangerButton: { backgroundColor: '#dc2626', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 20, alignItems: 'center', borderWidth: 1.5, borderColor: '#ef4444', shadowColor: '#dc2626', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4 },
  dangerButtonText: { color: '#fff', fontSize: 14, fontWeight: '700', letterSpacing: 1 },
  debugButton: { paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center', marginTop: 6, borderRadius: 10, backgroundColor: '#1e293b', borderWidth: 1, borderColor: '#334155' },
  debugButtonText: { color: '#5f7a9e', fontSize: 10, textAlign: 'center', fontWeight: '500' },
  debugButtons: { paddingHorizontal: 16, marginTop: 4 },
  captchaContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, backgroundColor: '#1e293b', padding: 8, borderRadius: 10, borderWidth: 1, borderColor: '#334155' },
  captchaBox: { flex: 1, height: 48, backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden', marginRight: 12 },
  captchaImage: { width: '100%', height: '100%', borderRadius: 6 },
  refreshBtn: { padding: 10, backgroundColor: '#2d3a4e', borderRadius: 8, borderWidth: 1, borderColor: '#3a4a62' },
  refreshBtnText: { fontSize: 18, color: '#e6f1ff' },
  crewAccessBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(56,189,248,0.1)', borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(56,189,248,0.3)' },
  crewAccessBtnText: { color: '#38bdf8', fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 2 },
  crewAccessBtnSubtext: { color: '#64748b', fontSize: 9 },
  directManualBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(124,58,237,0.15)', borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(124,58,237,0.4)' },
  directManualBtnText: { color: '#a78bfa', fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 2 },
  directManualBtnSubtext: { color: '#64748b', fontSize: 9 },
  successBanner: { backgroundColor: 'rgba(16,185,129,0.1)', borderRadius: 10, padding: 10, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(16,185,129,0.3)', alignItems: 'center' },
  successBannerText: { color: '#10b981', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  successBannerSubtext: { color: '#94a3b8', fontSize: 9, marginTop: 2 },
  errorBanner: { backgroundColor: 'rgba(153,27,27,0.35)', borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(248,113,113,0.3)' },
  errorBannerText: { color: '#fca5a5', fontSize: 11, fontWeight: '700', textAlign: 'center' },
  successText: { color: '#10b981', fontSize: 10, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  otpContainer: { paddingHorizontal: 16, paddingVertical: 16 },
  otpLabel: { fontSize: 14, fontWeight: '600', color: '#00d4ff', textAlign: 'center', marginBottom: 16 },
  otpInput: { backgroundColor: '#0f1419', color: '#e6f1ff', borderRadius: 12, padding: 16, fontSize: 24, textAlign: 'center', letterSpacing: 8, borderWidth: 1, borderColor: '#2a3f5f' },
  otpHint: { color: '#64748b', fontSize: 10, textAlign: 'center', marginTop: 8, fontWeight: '700' },
  otpHintSuccess: { color: '#10b981' },
  brandRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, position: 'relative' },
  brand: { fontSize: 18, fontWeight: 'bold', color: '#00d4ff' },
  pill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(56,189,248,0.2)', backgroundColor: 'rgba(56,189,248,0.1)' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10b981', marginRight: 6 },
  pillText: { fontSize: 9, fontWeight: '700', color: '#e6f1ff' },
  telemetry: { fontSize: 11, color: '#8899aa', marginBottom: 12, textAlign: 'center' },
  navStatus: { fontSize: 13, color: '#38bdf8', textAlign: 'center', marginBottom: 20 },
  selectionText: { color: '#8899aa', fontSize: 11, marginBottom: 20, textAlign: 'center', letterSpacing: 1 },
  authorizeBtn: { backgroundColor: '#10b981', borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginBottom: 16, borderWidth: 1, borderColor: '#059669' },
  authorizeBtnText: { color: '#fff', fontSize: 14, fontWeight: 'bold', letterSpacing: 1 },
  authorizeBtnSubtext: { color: 'rgba(255,255,255,0.6)', fontSize: 9, marginTop: 4 },
  infoBox: { backgroundColor: 'rgba(56,189,248,0.05)', borderRadius: 10, padding: 12, marginTop: 6, borderWidth: 1, borderColor: 'rgba(56,189,248,0.15)' },
  infoBoxTitle: { color: '#38bdf8', fontSize: 10, fontWeight: '700', marginBottom: 6 },
  infoBoxText: { color: '#10b981', fontSize: 10, marginBottom: 2 },
  debugBtn: { backgroundColor: '#1a3a52', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, alignSelf: 'center', marginTop: 12 },
  debugBtnText: { color: '#8899aa', fontSize: 11, fontWeight: '600' },
  logbookHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingHorizontal: 16, position: 'relative' },
  brandText: { fontSize: 18, fontWeight: 'bold', color: '#00d4ff' },
  brandAccent: { color: '#10b981', fontWeight: '900' },
  statusPills: { flexDirection: 'row', marginTop: 6 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, borderWidth: 1, marginRight: 6 },
  logbookPill: { backgroundColor: '#1a3a52', borderColor: '#2a4a62' },
  elitePill: { backgroundColor: '#0066cc', borderColor: '#0077dd' },
  manualModePill: { backgroundColor: '#a855f7', borderColor: '#c084fc' },
  hudToggleBtn: { padding: 8, backgroundColor: 'rgba(56,189,248,0.15)', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(56,189,248,0.3)' },
  hudToggleBtnText: { color: '#38bdf8', fontSize: 12, fontWeight: 'bold' },
  flightQueueSection: { marginBottom: 12, paddingHorizontal: 16 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: '#00d4ff', letterSpacing: 1 },
  sectionCount: { color: '#64748b', fontSize: 10, fontWeight: '600' },
  flightQueueScroll: { maxHeight: 200, borderWidth: 1, borderColor: '#1e293b', borderRadius: 10 },
  emptyQueue: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 14, color: '#666', marginBottom: 6 },
  emptySubtext: { fontSize: 11, color: '#8899aa' },
  flightCard: { backgroundColor: '#1a1a2e', borderRadius: 10, padding: 12, marginBottom: 6, borderWidth: 1, borderColor: '#2a2a3e' },
  flightCardSelected: { borderColor: '#0066cc', backgroundColor: '#0066cc20' },
  flightCardDone: { opacity: 0.6, borderColor: '#10b981' },
  flightCardDoneText: { color: '#10b981' },
  flightCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  flightCardNumber: { fontSize: 14, fontWeight: 'bold', color: '#e6f1ff' },
  flightBadgeActive: { backgroundColor: '#10b981', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  flightBadgeDone: { backgroundColor: 'rgba(16,185,129,0.2)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  flightBadgeText: { color: '#fff', fontSize: 8, fontWeight: '800' },
  injectButton: { backgroundColor: '#0066cc', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  injectButtonText: { fontSize: 9, fontWeight: '700', color: '#fff' },
  flightCardRoute: { fontSize: 12, color: '#8899aa', marginBottom: 2 },
  flightCardTime: { fontSize: 10, color: '#666' },
  flightStrip: { flexDirection: 'row', backgroundColor: '#1a1a2e', borderRadius: 10, padding: 10, marginBottom: 12, marginHorizontal: 16, borderWidth: 1, borderColor: '#2a2a3e' },
  stripCell: { flex: 1, alignItems: 'center' },
  stripLabel: { fontSize: 8, color: '#8899aa', marginBottom: 2 },
  stripValue: { fontSize: 10, fontWeight: 'bold', color: '#e6f1ff' },
  compactStatusBar: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, paddingHorizontal: 16, alignItems: 'center' },
  csbPill: { flex: 1, backgroundColor: '#0f172a', borderWidth: 1, borderColor: 'rgba(56,189,248,0.12)', borderRadius: 10, padding: 8, marginHorizontal: 2 },
  csbLabel: { fontSize: 7, color: '#334155', letterSpacing: 1.5, fontWeight: '800', marginBottom: 2 },
  csbValue: { fontSize: 9, fontWeight: '700', color: '#10b981' },
  syncBtn: { backgroundColor: 'rgba(56,189,248,0.1)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, borderWidth: 1, borderColor: 'rgba(56,189,248,0.2)' },
  syncBtnText: { color: '#38bdf8', fontSize: 9, fontWeight: '800' },
  hudDropdownsSection: { marginBottom: 12, paddingHorizontal: 16 },
  stepSection: { marginBottom: 12 },
  stepTitle: { fontSize: 10, fontWeight: '600', color: '#8899aa', marginBottom: 4, letterSpacing: 1 },
  regDropdown: { backgroundColor: '#0f172a', borderWidth: 1, borderColor: 'rgba(56,189,248,0.35)', borderRadius: 10, maxHeight: 100 },
  regDropdownPlaceholder: { backgroundColor: '#0f172a', borderWidth: 1, borderColor: 'rgba(56,189,248,0.2)', borderRadius: 10, padding: 12, alignItems: 'center' },
  regOption: { padding: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(56,189,248,0.1)', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  regOptionSelected: { backgroundColor: 'rgba(16,185,129,0.15)' },
  regOptionText: { color: '#e2e8f0', fontSize: 11 },
  picToggle: { paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#1a3a52', borderRadius: 10, borderWidth: 1, borderColor: '#2a4a62', alignSelf: 'flex-start' },
  picToggleSelected: { backgroundColor: '#0066cc', borderColor: '#0077dd' },
  picToggleText: { fontSize: 11, color: '#e6f1ff', fontWeight: '500' },
  copilotInput: { backgroundColor: '#0f1419', color: '#e6f1ff', borderRadius: 10, padding: 10, fontSize: 13, borderWidth: 1, borderColor: '#2a3f5f', marginBottom: 6 },
  copilotFeedback: { padding: 8, borderRadius: 8, marginBottom: 6, alignItems: 'center' },
  copilotFeedbackSearching: { backgroundColor: 'rgba(245,158,11,0.15)', borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)' },
  copilotFeedbackSuccess: { backgroundColor: 'rgba(16,185,129,0.15)', borderWidth: 1, borderColor: 'rgba(16,185,129,0.3)' },
  copilotFeedbackInfo: { backgroundColor: 'rgba(56,189,248,0.1)', borderWidth: 1, borderColor: 'rgba(56,189,248,0.2)' },
  copilotFeedbackText: { fontSize: 10, color: '#e2e8f0' },
  copilotOptions: { maxHeight: 100, backgroundColor: '#0f1419', borderRadius: 10, borderWidth: 1, borderColor: '#2a3f5f' },
  copilotOption: { padding: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(56,189,248,0.1)', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  copilotOptionSelected: { backgroundColor: 'rgba(16,185,129,0.15)' },
  copilotOptionText: { color: '#e6f1ff', fontSize: 11 },
  copilotPlaceholder: { padding: 10, backgroundColor: '#0f172a', borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(56,189,248,0.2)' },
  placeholderText: { color: '#64748b', fontSize: 11, fontStyle: 'italic' },
  selectionSuccess: { color: '#10b981', fontSize: 9, marginTop: 4, fontWeight: '700' },
  manualEntrySection: { backgroundColor: 'rgba(124,58,237,0.08)', borderRadius: 14, padding: 14, marginBottom: 12, marginHorizontal: 16, borderWidth: 1, borderColor: 'rgba(124,58,237,0.25)' },
  manualHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  modeToggleBtn: { backgroundColor: '#1a3a52', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, borderWidth: 1, borderColor: '#2a4a62' },
  modeToggleActive: { backgroundColor: '#10b981', borderColor: '#059669' },
  modeToggleText: { color: '#e6f1ff', fontSize: 9, fontWeight: '700' },
  newManualBtn: { backgroundColor: '#a855f7', borderRadius: 12, paddingVertical: 10, alignItems: 'center', marginBottom: 12, borderWidth: 1, borderColor: '#c084fc' },
  newManualBtnText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  newManualBtnSubtext: { color: 'rgba(255,255,255,0.6)', fontSize: 8, marginTop: 2 },
  manualInputGroup: { marginBottom: 10 },
  manualLabel: { color: '#8899aa', fontSize: 9, fontWeight: '600', marginBottom: 3, letterSpacing: 1 },
  manualInput: { backgroundColor: '#0f1419', color: '#e6f1ff', borderRadius: 10, padding: 10, fontSize: 12, borderWidth: 1, borderColor: 'rgba(56,189,248,0.2)' },
  manualRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  timeTypeRow: { flexDirection: 'row', gap: 6, marginTop: 4 },
  timeTypeBtn: { flex: 1, backgroundColor: '#1a3a52', paddingVertical: 6, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: '#2a4a62' },
  timeTypeActive: { backgroundColor: '#10b981', borderColor: '#059669' },
  timeTypeText: { color: '#e6f1ff', fontSize: 9, fontWeight: '600' },
  manualActionRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  manualFillButton: { borderRadius: 12, paddingVertical: 10, alignItems: 'center', borderWidth: 1, flex: 1 },
  resetButton: { backgroundColor: '#ef4444', borderColor: '#dc2626' },
  manualFillButtonText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  
  // --- Main Action Buttons Styles ---
  actionButtons: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16, paddingHorizontal: 16, gap: 10 },
  actionButton: { flex: 1, borderRadius: 14, paddingVertical: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 5 },
  newBtnStyle: { backgroundColor: '#4c1d95', borderColor: '#7c3aed', shadowColor: '#7c3aed' },
  deleteBtnStyle: { backgroundColor: '#7f1d1d', borderColor: '#ef4444', shadowColor: '#ef4444' },
  fillBtnStyle: { backgroundColor: '#065f46', borderColor: '#10b981', flex: 1.4, shadowColor: '#10b981' },
  actionBtnIcon: { fontSize: 14, marginBottom: 2 },
  actionButtonText: { color: '#ffffff', fontSize: 10, fontWeight: '800', letterSpacing: 1 },

  // --- Review Card ---
  reviewCard: { backgroundColor: 'rgba(16,185,129,0.08)', borderRadius: 12, padding: 14, marginBottom: 10, marginHorizontal: 16, borderWidth: 1, borderColor: 'rgba(16,185,129,0.25)' },
  reviewTitle: { color: '#10b981', fontSize: 9, fontWeight: '800', letterSpacing: 2, marginBottom: 10 },
  reviewRow: { flexDirection: 'row', marginBottom: 8, alignItems: 'center' },
  reviewCell: { flex: 1 },
  reviewLabel: { color: '#475569', fontSize: 8, fontWeight: '700', letterSpacing: 1, marginBottom: 2 },
  reviewValue: { color: '#f1f5f9', fontSize: 12, fontWeight: '700' },
  reviewValueLarge: { color: '#f1f5f9', fontSize: 16, fontWeight: '900' },
  reviewArrow: { color: '#334155', fontSize: 14, paddingHorizontal: 8 },
  reviewFooter: { borderTopWidth: 1, borderTopColor: 'rgba(56,189,248,0.1)', paddingTop: 8, marginTop: 4 },
  reviewFooterText: { color: '#475569', fontSize: 8, letterSpacing: 1 },
  
  // --- Polished Review Buttons Styles ---
  reviewActions: { gap: 12, paddingHorizontal: 16, marginBottom: 16, marginTop: 6 },
  reviewRowGroup: { flexDirection: 'row', gap: 12 },
  reviewBtn: { borderRadius: 14, paddingVertical: 16, alignItems: 'center', justifyContent: 'center', flex: 1, borderWidth: 1, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 5 },
  reviewBtnSubmit: { backgroundColor: '#10b981', borderColor: '#059669', shadowColor: '#10b981' },
  reviewBtnReuse: { backgroundColor: '#0284c7', borderColor: '#0369a1', shadowColor: '#0284c7' },
  reviewBtnCancel: { backgroundColor: 'rgba(220, 38, 38, 0.1)', borderColor: '#ef4444', borderWidth: 1.5, borderStyle: 'dashed', shadowColor: 'transparent', paddingVertical: 14 },
  reviewBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '800', letterSpacing: 1.5 },
  reviewBtnCancelText: { color: '#ef4444', fontSize: 13, fontWeight: '800', letterSpacing: 1 },

  instructionBox: { backgroundColor: '#1a1a2e', borderRadius: 10, padding: 12, marginHorizontal: 16, marginBottom: 10, alignItems: 'center', borderWidth: 1, borderColor: '#2a2a3e' },
  instructionText: { fontSize: 10, color: '#8899aa', fontStyle: 'italic' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(10,10,10,0.9)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: '#1a1a2e', borderRadius: 16, padding: 20, width: '85%', borderWidth: 1, borderColor: '#2a2a3e' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#00d4ff', marginBottom: 12, textAlign: 'center' },
  modalMessage: { color: '#ccc', marginBottom: 20, textAlign: 'center', fontSize: 12 },
  modalButtonRow: { flexDirection: 'row' },
  modalButton: { backgroundColor: '#0066cc', borderRadius: 10, padding: 12, flex: 1, marginHorizontal: 4, alignItems: 'center' },
  modalButtonCancel: { backgroundColor: '#1a3a52' },
  modalButtonText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  pendingWarningBox: { backgroundColor: 'rgba(245,158,11,0.1)', borderRadius: 10, padding: 12, marginHorizontal: 16, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)', alignItems: 'center' },
  pendingWarningText: { color: '#f59e0b', fontSize: 11, fontWeight: '700', letterSpacing: 0.5, textAlign: 'center' }
});