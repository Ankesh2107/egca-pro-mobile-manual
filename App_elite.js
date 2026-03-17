import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, StyleSheet, Text, TouchableOpacity, StatusBar,
  Modal, TextInput, Alert, ScrollView, Image, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as SecureStore from 'expo-secure-store';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { getInjectedJS } from './LogicEngine';

// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────
const EGCA_LOGIN_URL = 'https://www.dgca.gov.in/digigov-portal/jsp/dgca/common/login.jsp';

// ─────────────────────────────────────────────
// APP
// ─────────────────────────────────────────────
export default function App() {
  console.log('🚀 [APP] App component mounting...');
  console.log('📦 [APP] DocumentPicker available:', typeof DocumentPicker);
  console.log('📁 [APP] FileSystem available:', typeof FileSystem);
  console.log('📄 [APP] LogicEngine imported:', typeof getInjectedJS);
  
  const webViewRef = useRef(null);
  const script     = useRef(getInjectedJS()).current; // synchronous — compute once
  
  console.log('📜 [APP] LogicEngine script length:', script.length);
  console.log('📜 [APP] Script preview (first 100 chars):', script.substring(0, 100));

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

  // ── Logbook automation state - MASTER ELITE LEVEL
  const [flightQueue, setFlightQueue] = useState([]);
  const [currentFlight, setCurrentFlight] = useState(null);
  const [selectedFlightIndex, setSelectedFlightIndex] = useState(-1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [reviewPanelOpen, setReviewPanelOpen] = useState(false);
  const [extractedFormData, setExtractedFormData] = useState({});
  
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

  // ─────────────────────────────────────────────
  // LOAD SAVED CREDENTIALS
  // ─────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const id  = await SecureStore.getItemAsync('egca_id');
        const pw  = await SecureStore.getItemAsync('egca_password');
        if (id) setEgcaId(id);
        if (pw) setPassword(pw);
      } catch (_) {}
    })();
  }, []);

  // ─────────────────────────────────────────────
  // INJECT HELPER
  // ─────────────────────────────────────────────
  const inject = useCallback((code) => {
    console.log('💉 [INJECT] Injection requested');
    console.log('💉 [INJECT] Code length:', code?.length || 0);
    console.log('💉 [INJECT] Code preview (first 100 chars):', code?.substring(0, 100));
    
    if (!webViewRef.current) {
      console.log('❌ [INJECT] WebView ref is null!');
      return;
    }
    
    try {
      console.log('✅ [INJECT] Calling webView.injectJavaScript...');
      webViewRef.current?.injectJavaScript(`(function(){${code}})();`);
      console.log('✅ [INJECT] Injection completed successfully');
    } catch (e) {
      console.error('❌ [INJECT] Injection failed:', e);
      console.error('❌ [INJECT] Error stack:', e.stack);
    }
  }, []);

  // Debug: Manual OTP trigger
  const forceOtpPage = useCallback(() => {
    console.log('🔐 Manual OTP page trigger');
    setPhase('otp');
    setOtpValue('');
  }, []);

  const resetToLogin = useCallback(() => {
    setPhase('login');
    setOtpValue('');
    setCaptchaImg('');
    setCaptchaInput('');
    setFillElogbookSelected(false);
    setMissionSelected(false);
    setProtocolSelected(false);
    inject('if(window.__disha_reset) window.__disha_reset();');
  }, [inject]);

  
  // ─────────────────────────────────────────────
  // SAVE CREDENTIALS
  // ─────────────────────────────────────────────
  const saveCredentials = async () => {
    try {
      await SecureStore.setItemAsync('egca_id',       egcaId);
      await SecureStore.setItemAsync('egca_password', password);
      Alert.alert('Saved', 'Credentials stored securely.');
      setCredModalVisible(false);
    } catch (_) {
      Alert.alert('Error', 'Failed to save credentials.');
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
        console.error('❌ __disha_authorizeJump function not found');
      }
    `);
    
    // Initialize logbook automation after a delay
    setTimeout(() => {
      initializeLogbookAutomation();
    }, 3000);
  };

  // ─────────────────────────────────────────────
  // LOGBOOK AUTOMATION FUNCTIONS
  // ─────────────────────────────────────────────
  const initializeLogbookAutomation = () => {
    console.log('🔧 Initializing logbook automation...');
    inject(`
      console.log('🤖 DISHA Logbook Automation initializing...');
      
      // Create automation interface
      window.__disha_logbook = {
        // Form field detection
        detectFormFields: function() {
          const fields = {
            fto: document.querySelector('select[name*="fto"]') || document.querySelector('select[name*="FTO"]'),
            registration: document.querySelector('select[name*="registration"]') || document.querySelector('input[name*="registration"]'),
            aircraftType: document.querySelector('select[name*="aircraft"]') || document.querySelector('select[name*="type"]'),
            pic: document.querySelector('input[name*="pic"]') || document.querySelector('input[type="radio"][value*="PIC"]'),
            copilot: document.querySelector('input[name*="copilot"]') || document.querySelector('input[name*="student"]'),
            flightNumber: document.querySelector('input[name*="flight"]') || document.querySelector('input[name*="number"]'),
            departure: document.querySelector('input[name*="departure"]') || document.querySelector('input[name*="from"]'),
            arrival: document.querySelector('input[name*="arrival"]') || document.querySelector('input[name*="to"]'),
            departureTime: document.querySelector('input[name*="departureTime"]') || document.querySelector('input[name*="time"]'),
            arrivalTime: document.querySelector('input[name*="arrivalTime"]'),
            date: document.querySelector('input[name*="date"]') || document.querySelector('input[type="date"]'),
            duration: document.querySelector('input[name*="duration"]'),
            submitBtn: document.querySelector('input[type="submit"]') || document.querySelector('button[type="submit"]') || document.querySelector('button[id*="submit"]')
          };
          
          console.log('🔍 Form fields detected:', fields);
          return fields;
        },
        
        // Auto-fill flight data
        fillFlightData: function(flightData) {
          console.log('📝 Filling flight data:', flightData);
          const fields = this.detectFormFields();
          
          // Fill basic fields
          if (fields.flightNumber && flightData.flightNumber) {
            fields.flightNumber.value = flightData.flightNumber;
            fields.flightNumber.dispatchEvent(new Event('input', { bubbles: true }));
          }
          
          if (fields.date && flightData.date) {
            fields.date.value = flightData.date;
            fields.date.dispatchEvent(new Event('change', { bubbles: true }));
          }
          
          if (fields.departure && flightData.departure) {
            fields.departure.value = flightData.departure;
            fields.departure.dispatchEvent(new Event('input', { bubbles: true }));
          }
          
          if (fields.arrival && flightData.arrival) {
            fields.arrival.value = flightData.arrival;
            fields.arrival.dispatchEvent(new Event('input', { bubbles: true }));
          }
          
          if (fields.departureTime && flightData.departureTime) {
            fields.departureTime.value = flightData.departureTime;
            fields.departureTime.dispatchEvent(new Event('input', { bubbles: true }));
          }
          
          // Handle selects with special logic
          if (fields.fto && flightData.fto) {
            // Try to find matching option
            const options = fields.fto.querySelectorAll('option');
            for (let option of options) {
              if (option.text.toLowerCase().includes(flightData.fto.toLowerCase()) || 
                  option.value.toLowerCase().includes(flightData.fto.toLowerCase())) {
                fields.fto.value = option.value;
                fields.fto.dispatchEvent(new Event('change', { bubbles: true }));
                break;
              }
            }
          }
          
          if (fields.registration && flightData.registration) {
            const options = fields.registration.querySelectorAll('option');
            for (let option of options) {
              if (option.text.toLowerCase().includes(flightData.registration.toLowerCase()) || 
                  option.value.toLowerCase().includes(flightData.registration.toLowerCase())) {
                fields.registration.value = option.value;
                fields.registration.dispatchEvent(new Event('change', { bubbles: true }));
                break;
              }
            }
          }
          
          // Handle radio buttons for PIC
          if (fields.pic && flightData.isPIC) {
            fields.pic.checked = true;
            fields.pic.dispatchEvent(new Event('change', { bubbles: true }));
          }
          
          console.log('✅ Flight data filled successfully');
          return true;
        },
        
        // Submit form
        submitForm: function() {
          console.log('🚀 Submitting logbook form...');
          const fields = this.detectFormFields();
          
          if (fields.submitBtn) {
            fields.submitBtn.click();
            console.log('✅ Form submitted');
            return true;
          } else {
            console.error('❌ Submit button not found');
            return false;
          }
        },
        
        // Get current form values
        getFormValues: function() {
          const fields = this.detectFormFields();
          const values = {};
          
          Object.keys(fields).forEach(key => {
            if (fields[key]) {
              if (fields[key].type === 'radio') {
                values[key] = fields[key].checked;
              } else if (fields[key].tagName === 'SELECT') {
                values[key] = fields[key].value;
                const selectedOption = fields[key].options[fields[key].selectedIndex];
                values[key + 'Text'] = selectedOption ? selectedOption.text : '';
              } else {
                values[key] = fields[key].value;
              }
            }
          });
          
          console.log('📊 Current form values:', values);
          return values;
        }
      };
      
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
      
      setLogbookStatus(prev => ({ ...prev, status: 'PARSING_PDF', flight: '…' }));
      console.log('📊 [ELITE] Status updated to PARSING_PDF');

      console.log('📖 [ELITE] Starting FileSystem.readAsStringAsync...');
      // Read PDF as base64
      const base64 = await FileSystem.readAsStringAsync(file.uri, { 
        encoding: FileSystem.EncodingType.Base64 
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
            
            // Enhanced flight pattern matching
            console.log('🔍 [PDF] Starting flight pattern matching...');
            const pattern = /(IX\\s?\\d{3,4}|6E\\s?\\d{3,4})[^\\d]*(\\d{1,2}[:.]?\\d{2})[-\\s]+(\\d{1,2}[:.]?\\d{2})[^\\w]*([A-Z]{3})\\s?[-/]?\\s?([A-Z]{3})/gi;
            const flights = [];
            let match;
            let matchCount = 0;
            while ((match = pattern.exec(fullText)) !== null) {
              matchCount++;
              const flight = {
                flightNumber: match[1].replace(/\\s/g,''),
                depTime: match[2].replace('.',':'),
                arrTime: match[3].replace('.',':'),
                departure: match[4],
                arrival: match[5]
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
      route: flight.route,
      departure: flight.departure,
      arrival: flight.arrival,
      aircraft: flight.aircraft,
      fto: flight.fto
    });
    
    // Reset steps for new flight
    console.log('🔄 [ELITE] Resetting selection steps for new flight');
    setRegistrationStep({ selected: false, value: '', options: [] });
    setPicStep({ selected: false, checked: false });
    setCopilotStep({ selected: false, value: '', options: [], searchQuery: '' });
    setReviewPanelOpen(false);
    
    console.log('✅ [ELITE] Flight selection complete, steps reset');
  };

  const handleRegistrationSelect = (value) => {
    console.log('🛩️ [ELITE] Registration selection:', value);
    console.log('📊 [ELITE] Current registration step state:', registrationStep);
    
    setRegistrationStep({ selected: true, value });
    setLogbookStatus(prev => ({ ...prev, registration: value }));
    
    console.log('📝 [ELITE] Auto-filling registration in EGCA form...');
    
    // Auto-fill in form
    inject(`
      console.log('🔍 [ELITE] Injecting registration selection:', '${value}');
      const automation = window.__disha_logbook;
      if (automation && automation.detectFormFields().registration) {
        const fields = automation.detectFormFields();
        console.log('🔍 [ELITE] Found registration field:', fields.registration);
        const options = fields.registration.querySelectorAll('option');
        console.log('🔍 [ELITE] Available registration options:', options.length);
        for (let option of options) {
          if (option.text.includes('${value}') || option.value.includes('${value}')) {
            console.log('✅ [ELITE] Matching option found:', option.text, 'value:', option.value);
            fields.registration.value = option.value;
            fields.registration.dispatchEvent(new Event('change', { bubbles: true }));
            console.log('📝 [ELITE] Registration field updated to:', option.value);
            break;
          }
        }
      } else {
        console.log('❌ [ELITE] Registration field not found in form');
      }
    `);
    
    console.log('✅ [ELITE] Registration selection complete');
  };

  const handlePicToggle = () => {
    const newChecked = !picStep.checked;
    console.log('🧑‍✈️ [ELITE] PIC toggle clicked, new state:', newChecked);
    console.log('📊 [ELITE] Current PIC step state:', picStep);
    
    setPicStep({ selected: true, checked: newChecked });
    
    console.log('📝 [ELITE] Toggling PIC in EGCA form to:', newChecked);
    
    // Toggle PIC in form
    inject(`
      console.log('🔍 [ELITE] Injecting PIC toggle:', ${newChecked});
      const automation = window.__disha_logbook;
      if (automation && automation.detectFormFields().pic) {
        const fields = automation.detectFormFields();
        console.log('🔍 [ELITE] Found PIC field:', fields.pic);
        fields.pic.checked = ${newChecked};
        fields.pic.dispatchEvent(new Event('change', { bubbles: true }));
        console.log('📝 [ELITE] PIC field updated to:', newChecked);
      } else {
        console.log('❌ [ELITE] PIC field not found in form');
      }
    `);
    
    console.log('✅ [ELITE] PIC toggle complete');
  };

  const handleCopilotSearch = (query) => {
    console.log('👥 [ELITE] Co-pilot search started, query:', query);
    console.log('📊 [ELITE] Current co-pilot step state:', copilotStep);
    
    setCopilotStep(prev => ({ ...prev, searchQuery: query }));
    
    // Simulate pilot search
    setTimeout(() => {
      console.log('🔍 [ELITE] Starting pilot database search...');
      
      const mockPilots = [
        'John Doe', 'Jane Smith', 'Mike Johnson', 'Sarah Wilson',
        'Robert Brown', 'Emily Davis', 'David Lee', 'Lisa Anderson'
      ];
      
      console.log('📋 [ELITE] Total pilots in database:', mockPilots.length);
      
      const filtered = mockPilots.filter(pilot => 
        pilot.toLowerCase().includes(query.toLowerCase())
      );
      
      console.log('🔍 [ELITE] Search results:', filtered.length, 'pilots found:', filtered);
      
      setCopilotStep(prev => ({ ...prev, options: filtered }));
      
      console.log('✅ [ELITE] Co-pilot search complete for query:', query);
    }, 300);
  };

  const handleCopilotSelect = (value) => {
    console.log('👥 [ELITE] Co-pilot selection started, value:', value);
    console.log('📊 [ELITE] Current co-pilot step state:', copilotStep);
    
    setCopilotStep({ selected: true, value, searchQuery: value });
    setLogbookStatus(prev => ({ ...prev, copilot: value }));
    
    // Fill copilot in form
    inject(`
      const automation = window.__disha_logbook;
      if (automation && automation.detectFormFields().copilot) {
        const fields = automation.detectFormFields();
        if (fields.copilot.tagName === 'INPUT') {
          fields.copilot.value = '${value}';
          fields.copilot.dispatchEvent(new Event('input', { bubbles: true }));
        } else if (fields.copilot.tagName === 'SELECT') {
          const options = fields.copilot.querySelectorAll('option');
          for (let option of options) {
            if (option.text.includes('${value}') || option.value.includes('${value}')) {
              fields.copilot.value = option.value;
              fields.copilot.dispatchEvent(new Event('change', { bubbles: true }));
              break;
            }
          }
        }
      }
    `);
  };

  const handleAddEntry = () => {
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
    
    if (!registrationStep.selected || !picStep.selected || !copilotStep.selected) {
      console.log('❌ [ELITE] Incomplete steps - showing alert');
      Alert.alert('Incomplete Steps', 'Please complete all steps: Registration, PIC, and Co-pilot.');
      return;
    }
    
    console.log('✅ [ELITE] All steps validated - preparing entry');
    console.log('📊 [ELITE] Flight data to be processed:', currentFlight);
    
    setIsProcessing(true);
    
    // Extract form data for review
    const formData = {
      flightNumber: currentFlight.flightNumber,
      route: currentFlight.route,
      departure: currentFlight.departure,
      arrival: currentFlight.arrival,
      duration: currentFlight.duration,
      date: currentFlight.date,
      aircraft: currentFlight.aircraft,
      fto: currentFlight.fto,
      registration: registrationStep.value,
      isPIC: picStep.checked,
      copilot: copilotStep.value
    };
    
    console.log('📝 [ELITE] Form data prepared for review:', formData);
    
    setExtractedFormData(formData);
    setReviewPanelOpen(true);
    
    console.log('🔍 [ELITE] Injecting flight data into EGCA form...');
    
    inject(`
      console.log('🎯 [ELITE] Preparing entry for review...');
      console.log('📊 [ELITE] Flight data to inject:', ${JSON.stringify(formData)});
      
      // Fill complete flight data
      const automation = window.__disha_logbook;
      if (automation) {
        console.log('✅ [ELITE] Automation interface found');
        const flightData = ${JSON.stringify(formData)};
        console.log('📝 [ELITE] Calling fillFlightData with:', flightData);
        automation.fillFlightData(flightData);
        console.log('✅ [ELITE] Flight data filled in form');
        
        // Get final form values
        const finalValues = automation.getFormValues();
        console.log('📊 [ELITE] Final form values extracted:', finalValues);
        
        // Send back to React Native for review
        window.ReactNativeWebView?.postMessage(JSON.stringify({
          type: 'FORM_DATA_EXTRACTED',
          data: finalValues
        }));
        console.log('📤 [ELITE] Form data sent to React Native for review');
      } else {
        console.log('❌ [ELITE] Automation interface not found');
      }
    `);
    
    setTimeout(() => {
      console.log('⏰ [ELITE] Processing timeout reached - stopping processing indicator');
      setIsProcessing(false);
    }, 2000);
    
    console.log('✅ [ELITE] Add entry process initiated');
  };

  const handleSubmitToEGCA = () => {
    console.log('🚀 Submitting to EGCA...');
    setIsProcessing(true);
    
    inject(`
      console.log('🎯 DISHA: Final submission to EGCA...');
      
      const automation = window.__disha_logbook;
      if (automation) {
        const submitted = automation.submitForm();
        
        if (submitted) {
          window.ReactNativeWebView?.postMessage(JSON.stringify({
            type: 'ENTRY_SUBMITTED',
            data: 'Entry submitted successfully to EGCA'
          }));
        } else {
          window.ReactNativeWebView?.postMessage(JSON.stringify({
            type: 'AUTOMATION_ERROR',
            data: 'Failed to submit form'
          }));
        }
      }
    `);
    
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
      console.log('🔍 App current phase before handling:', phase);
      
      switch (data.type) {

      case 'CONSOLE_LOG':
        console.info('[WebView]', data.data);
        break;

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
        // Navigator hit the selection page — show native DISHA deck
        console.log('🎯 App: TARGET_REACHED received, switching to selection phase');
        console.log('🔄 App: Resetting selections - fill:', fillElogbookSelected, 'mission:', missionSelected, 'protocol:', protocolSelected);
        // Reset selections so user starts fresh
        setFillElogbookSelected(false);
        setMissionSelected(false);
        setProtocolSelected(false);
        setPhase('selection');
        console.log('✅ App: Phase set to selection, fill:', fillElogbookSelected, 'mission:', missionSelected, 'protocol:', protocolSelected);
        break;

      case 'LOGBOOK_FORM_ENTERED':
        setPhase('logbook');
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
        
        // Update UI elements in WebView
        console.log('🔄 [APP] Starting UI update injection...');
        inject(`
          console.log('🔄 [UI] Updating flight queue UI with', ${data.data.length}, 'flights');
          
          // Add window.selectFlight function
          window.selectFlight = function(index) {
            console.log('🎯 [UI] Flight selected:', index);
            const flights = ${JSON.stringify(data.data)};
            const flight = flights[index];
            
            // Update display elements
            document.getElementById('displayFlightNumber').textContent = flight.flightNumber;
            document.getElementById('displayRoute').textContent = flight.departure + '→' + flight.arrival;
            document.getElementById('displayTimes').textContent = flight.depTime + '-' + flight.arrTime;
            
            // Calculate duration
            const [dh,dm] = flight.depTime.split(':').map(Number);
            const [ah,am] = flight.arrTime.split(':').map(Number);
            let depM = dh*60+dm, arrM = ah*60+am;
            if (arrM < depM) arrM += 1440;
            const tot = arrM - depM;
            const duration = String(Math.floor(tot/60)).padStart(2,'0') + ':' + String(tot%60).padStart(2,'0');
            document.getElementById('displayDuration').textContent = duration;
            
            // Update flight list selection
            document.querySelectorAll('.flight-item').forEach((el, i) => {
              el.classList.toggle('selected', i === index);
              const btn = el.querySelector('.inject-btn');
              const status = el.querySelector('span');
              if (btn) btn.style.display = i === index ? 'none' : 'inline-block';
              if (status) status.style.display = i === index ? 'inline-block' : 'none';
            });
            
            // Notify React Native
            window.ReactNativeWebView?.postMessage(JSON.stringify({
              type: 'FLIGHT_SELECTED',
              data: { index, flight }
            }));
          };
          
          // Add file upload handlers
          const dropZone = document.getElementById('dropZone');
          const fileInput = document.getElementById('pdfUplink');
          const manualUpload = document.getElementById('manualUpload');
          
          const handleFileSelect = (file) => {
            if (file && file.type === 'application/pdf') {
              console.log('📄 [UI] PDF file selected:', file.name);
              // Notify React Native to handle file
              window.ReactNativeWebView?.postMessage(JSON.stringify({
                type: 'FILE_SELECTED',
                data: { fileName: file.name, fileSize: file.size }
              }));
            } else {
              alert('Please select a PDF file');
            }
          };
          
          // Drag and drop
          if (dropZone) {
            dropZone.addEventListener('dragover', (e) => {
              e.preventDefault();
              dropZone.style.background = 'rgba(56,189,248,0.15)';
            });
            
            dropZone.addEventListener('dragleave', (e) => {
              e.preventDefault();
              dropZone.style.background = '';
            });
            
            dropZone.addEventListener('drop', (e) => {
              e.preventDefault();
              dropZone.style.background = '';
              const file = e.dataTransfer.files[0];
              handleFileSelect(file);
            });
            
            dropZone.addEventListener('click', () => {
              fileInput.click();
            });
          }
          
          // Manual file input
          if (fileInput) {
            fileInput.addEventListener('change', (e) => {
              const file = e.target.files[0];
              handleFileSelect(file);
            });
          }
          
          // Manual upload link
          if (manualUpload) {
            manualUpload.addEventListener('click', (e) => {
              e.preventDefault();
              fileInput.click();
            });
          }
          
          // Update flight count
          const flightCountEl = document.getElementById('flightCount');
          if (flightCountEl) flightCountEl.textContent = '${data.data.length}';
          
          // Update flight list
          const flightListEl = document.getElementById('flightList');
          if (flightListEl) {
            flightListEl.innerHTML = '';
            ${data.data.map((flight, index) => `
              const flightDiv = document.createElement('div');
              flightDiv.className = 'flight-item${index === 0 ? ' selected' : ''}';
              flightDiv.innerHTML = \`
                <div class="flight-info">
                  <div class="flight-number">${flight.flightNumber}${index === 0 ? ' ⏳' : ''}</div>
                  <div class="flight-route">${flight.departure} → ${flight.arrival}</div>
                  <div class="flight-time">${flight.depTime} - ${flight.arrTime}</div>
                </div>
                ${index === 0 ? '<span style="color: #10b981; font-size: 11px;">▶ IN PROGRESS</span>' : '<button class="inject-btn" onclick="window.selectFlight(${index})">INJECT</button>'}
              \`;
              flightListEl.appendChild(flightDiv);
            `).join('')}
          }
          
          // Auto-select first flight
          if (${data.data.length} > 0) {
            window.selectFlight(0);
          }
          
          console.log('✅ [UI] Flight queue UI updated successfully');
        `);
        
        Alert.alert('PDF Parsed', `Found ${data.data.length} flights in roster. Ready for automation.`);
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
  }, [phase, fillElogbookSelected, missionSelected, protocolSelected]);

  // ─────────────────────────────────────────────
  // RENDER LOGIN PHASE
  // ─────────────────────────────────────────────
  const renderLogin = () => (
    <ScrollView contentContainerStyle={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      
      <View style={styles.header}>
        <Text style={styles.title}>DISHA ELITE</Text>
        <Text style={styles.subtitle}>DGCA E-GCA Automation Suite</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Pilot Credentials</Text>
        
        <TextInput
          style={styles.input}
          placeholder="Pilot ID (EGCA ID)"
          placeholderTextColor="#666"
          value={egcaId}
          onChangeText={setEgcaId}
          autoCapitalize="characters"
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#666"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        {captchaImg ? (
          <View style={styles.captchaContainer}>
            <Image source={{ uri: captchaImg }} style={styles.captchaImage} />
            <TouchableOpacity onPress={handleRefreshCaptcha} style={styles.refreshBtn}>
              <Text style={styles.refreshBtnText}>🔄</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <TextInput
          style={styles.input}
          placeholder="Enter Captcha"
          placeholderTextColor="#666"
          value={captchaInput}
          onChangeText={setCaptchaInput}
          autoCapitalize="characters"
        />

        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.button} onPress={handleSync}>
            <Text style={styles.buttonText}>🔗 Sync & Login</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={() => setCredModalVisible(true)}>
            <Text style={styles.buttonText}>💾 Save</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.debugButton} onPress={forceOtpPage}>
          <Text style={styles.debugButtonText}>🔐 Debug: Force OTP</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={credModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCredModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Save Credentials</Text>
            <Text style={styles.modalMessage}>
              Store your EGCA credentials securely on this device for quick access.
            </Text>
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
    </ScrollView>
  );

  // ─────────────────────────────────────────────
  // RENDER OTP PHASE
  // ─────────────────────────────────────────────
  const renderOtp = () => (
    <ScrollView contentContainerStyle={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      
      <View style={styles.header}>
        <Text style={styles.title}>OTP Verification</Text>
        <Text style={styles.subtitle}>Enter the 6-digit code sent to your registered device</Text>
      </View>

      <View style={styles.card}>
        <TextInput
          style={styles.otpInput}
          placeholder="000000"
          placeholderTextColor="#666"
          value={otpValue}
          onChangeText={setOtpValue}
          keyboardType="numeric"
          maxLength={6}
          textAlign="center"
        />

        <TouchableOpacity style={styles.button} onPress={handleOtpSubmit}>
          <Text style={styles.buttonText}>✅ Verify OTP</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryButton} onPress={resetToLogin}>
          <Text style={styles.buttonText}>🔙 Back to Login</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  // ─────────────────────────────────────────────
  // RENDER DASHBOARD PHASE
  // ─────────────────────────────────────────────
  const renderDashboard = () => (
    <ScrollView contentContainerStyle={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      
      <View style={styles.header}>
        <Text style={styles.title}>DASHBOARD</Text>
        <Text style={styles.subtitle}>Select your action</Text>
      </View>

      <View style={styles.card}>
        <TouchableOpacity style={styles.dashboardButton} onPress={() => setPhase('selection')}>
          <Text style={styles.dashboardButtonText}>📝 Fill E-Log Book</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.dashboardButton} onPress={resetToLogin}>
          <Text style={styles.dashboardButtonText}>🔙 Logout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  // ─────────────────────────────────────────────
  // RENDER SELECTION PHASE
  // ─────────────────────────────────────────────
  const renderSelection = () => (
    <ScrollView contentContainerStyle={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      
      <View style={styles.header}>
        <Text style={styles.title}>SELECTION DECK</Text>
        <Text style={styles.subtitle}>Complete all three steps to continue</Text>
      </View>

      <View style={styles.card}>
        <TouchableOpacity
          style={[styles.selectionCard, fillElogbookSelected && styles.selectionCardSelected]}
          onPress={() => setFillElogbookSelected(!fillElogbookSelected)}
        >
          <Text style={styles.selectionCardTitle}>1. Fill E-Log Book</Text>
          <Text style={styles.selectionCardSubtitle}>
            {fillElogbookSelected ? '✅ Selected' : 'Tap to select'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.selectionCard, missionSelected && styles.selectionCardSelected]}
          onPress={() => setMissionSelected(!missionSelected)}
        >
          <Text style={styles.selectionCardTitle}>2. Mission Category</Text>
          <Text style={styles.selectionCardSubtitle}>
            {missionSelected ? '✅ Selected' : 'Tap to select'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.selectionCard, protocolSelected && styles.selectionCardSelected]}
          onPress={() => setProtocolSelected(!protocolSelected)}
        >
          <Text style={styles.selectionCardTitle}>3. Data Protocol</Text>
          <Text style={styles.selectionCardSubtitle}>
            {protocolSelected ? '✅ Selected' : 'Tap to select'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, (!fillElogbookSelected || !missionSelected || !protocolSelected) && styles.buttonDisabled]}
          onPress={handleAuthorizeJump}
          disabled={!fillElogbookSelected || !missionSelected || !protocolSelected}
        >
          <Text style={styles.buttonText}>🚀 Authorize Jump</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  // ─────────────────────────────────────────────
  // RENDER LOGBOOK PHASE
  // ─────────────────────────────────────────────
  const renderLogbook = () => (
    <ScrollView contentContainerStyle={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      
      <View style={styles.header}>
        <Text style={styles.title}>LOGBOOK AUTOMATION</Text>
        <Text style={styles.subtitle}>Elite Flight Data Processing</Text>
      </View>

      <View style={styles.statusCard}>
        <Text style={styles.statusTitle}>System Status</Text>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>FTO:</Text>
          <Text style={styles.statusValue}>{logbookStatus.fto}</Text>
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Registration:</Text>
          <Text style={styles.statusValue}>{logbookStatus.registration}</Text>
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Co-pilot:</Text>
          <Text style={styles.statusValue}>{logbookStatus.copilot}</Text>
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Status:</Text>
          <Text style={styles.statusValue}>{logbookStatus.status}</Text>
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Flights:</Text>
          <Text style={styles.statusValue}>{logbookStatus.flight}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <TouchableOpacity style={styles.button} onPress={handleUploadRoster}>
          <Text style={styles.buttonText}>📄 Upload Roster PDF</Text>
        </TouchableOpacity>

        {flightQueue.length > 0 && (
          <View style={styles.flightQueue}>
            <Text style={styles.queueTitle}>Flight Queue ({flightQueue.length})</Text>
            {flightQueue.map((flight, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.flightItem, selectedFlightIndex === index && styles.flightItemSelected]}
                onPress={() => handleFlightSelect(index)}
              >
                <Text style={styles.flightNumber}>{flight.flightNumber}</Text>
                <Text style={styles.flightRoute}>{flight.route}</Text>
                <Text style={styles.flightTime}>{flight.departure} - {flight.arrival}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {currentFlight && (
          <View style={styles.currentFlightCard}>
            <Text style={styles.currentFlightTitle}>Current Flight</Text>
            <Text style={styles.currentFlightInfo}>{currentFlight.flightNumber} • {currentFlight.route}</Text>
            <Text style={styles.currentFlightTime}>{currentFlight.departure} - {currentFlight.arrival}</Text>
            
            {/* Registration Step */}
            <View style={styles.stepCard}>
              <Text style={styles.stepTitle}>Aircraft Registration</Text>
              <TouchableOpacity
                style={[styles.stepButton, registrationStep.selected && styles.stepButtonSelected]}
                onPress={() => handleRegistrationSelect(currentFlight.aircraft)}
              >
                <Text style={styles.stepButtonText}>
                  {registrationStep.value || currentFlight.aircraft}
                </Text>
              </TouchableOpacity>
            </View>

            {/* PIC Step */}
            <View style={styles.stepCard}>
              <Text style={styles.stepTitle}>Pilot in Command (PIC)</Text>
              <TouchableOpacity
                style={[styles.stepButton, picStep.selected && styles.stepButtonSelected]}
                onPress={handlePicToggle}
              >
                <Text style={styles.stepButtonText}>
                  PIC: {picStep.checked ? '✅ Yes' : '❌ No'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Co-pilot Step */}
            <View style={styles.stepCard}>
              <Text style={styles.stepTitle}>Co-pilot</Text>
              <TextInput
                style={styles.stepInput}
                placeholder="Search co-pilot name..."
                placeholderTextColor="#666"
                value={copilotStep.searchQuery}
                onChangeText={handleCopilotSearch}
              />
              {copilotStep.options.length > 0 && (
                <ScrollView style={styles.optionsList}>
                  {copilotStep.options.map((pilot, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.optionItem}
                      onPress={() => handleCopilotSelect(pilot)}
                    >
                      <Text style={styles.optionText}>{pilot}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </View>

            <TouchableOpacity style={styles.button} onPress={handleAddEntry}>
              <Text style={styles.buttonText}>➕ Add Entry</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Review Panel Modal */}
      <Modal
        visible={reviewPanelOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setReviewPanelOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.reviewModalContent}>
            <Text style={styles.modalTitle}>Review Entry</Text>
            
            <ScrollView style={styles.reviewData}>
              {Object.entries(extractedFormData).map(([key, value]) => (
                <View key={key} style={styles.reviewDataRow}>
                  <Text style={styles.reviewDataKey}>{key}:</Text>
                  <Text style={styles.reviewDataValue}>{value}</Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.modalButtonRow}>
              <TouchableOpacity style={styles.modalButton} onPress={handleSubmitToEGCA}>
                <Text style={styles.modalButtonText}>Submit to EGCA</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.modalButtonCancel]} onPress={() => setReviewPanelOpen(false)}>
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );

  // ─────────────────────────────────────────────
  // MAIN RENDER
  // ─────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safeArea}>
      <WebView
        ref={webViewRef}
        source={{ uri: EGCA_LOGIN_URL }}
        style={styles.webView}
        injectedJavaScript={script}
        onMessage={onMessage}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        renderLoading={() => (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading DGCA Portal...</Text>
          </View>
        )}
      />

      {phase === 'login' && renderLogin()}
      {phase === 'otp' && renderOtp()}
      {phase === 'dashboard' && renderDashboard()}
      {phase === 'selection' && renderSelection()}
      {phase === 'logbook' && renderLogbook()}
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: '#1a1a1a',
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#ccc',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#3a3a3a',
    color: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  captchaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  captchaImage: {
    width: 120,
    height: 40,
    borderRadius: 4,
    marginRight: 12,
  },
  refreshBtn: {
    padding: 8,
    backgroundColor: '#4a4a4a',
    borderRadius: 4,
  },
  refreshBtnText: {
    fontSize: 16,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginBottom: 12,
    flex: 1,
    marginHorizontal: 4,
  },
  buttonDisabled: {
    backgroundColor: '#555',
  },
  secondaryButton: {
    backgroundColor: '#4a4a4a',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginBottom: 12,
    flex: 1,
    marginHorizontal: 4,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  debugButton: {
    backgroundColor: '#333',
    borderRadius: 8,
    padding: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  debugButtonText: {
    color: '#888',
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 20,
    width: '80%',
    maxWidth: 300,
  },
  reviewModalContent: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalMessage: {
    color: '#ccc',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 12,
    flex: 1,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#4a4a4a',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  otpInput: {
    backgroundColor: '#3a3a3a',
    color: '#fff',
    borderRadius: 8,
    padding: 16,
    fontSize: 24,
    textAlign: 'center',
    marginBottom: 20,
    letterSpacing: 8,
  },
  dashboardButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  dashboardButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  selectionCard: {
    backgroundColor: '#3a3a3a',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectionCardSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#4a4a7a',
  },
  selectionCardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  selectionCardSubtitle: {
    fontSize: 14,
    color: '#ccc',
  },
  webView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
  },
  statusCard: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statusLabel: {
    color: '#ccc',
    fontSize: 14,
  },
  statusValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  flightQueue: {
    marginTop: 20,
  },
  queueTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  flightItem: {
    backgroundColor: '#3a3a3a',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  flightItemSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#4a4a7a',
  },
  flightNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  flightRoute: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 2,
  },
  flightTime: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  currentFlightCard: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#4a4a4a',
  },
  currentFlightTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  currentFlightInfo: {
    fontSize: 14,
    color: '#ccc',
    marginBottom: 4,
  },
  currentFlightTime: {
    fontSize: 12,
    color: '#888',
    marginBottom: 16,
  },
  stepCard: {
    marginBottom: 16,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  stepButton: {
    backgroundColor: '#3a3a3a',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  stepButtonSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#4a4a7a',
  },
  stepButtonText: {
    color: '#fff',
    fontSize: 14,
  },
  stepInput: {
    backgroundColor: '#3a3a3a',
    color: '#fff',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    marginBottom: 8,
  },
  optionsList: {
    maxHeight: 120,
    backgroundColor: '#3a3a3a',
    borderRadius: 8,
  },
  optionItem: {
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#4a4a4a',
  },
  optionText: {
    color: '#fff',
    fontSize: 14,
  },
  reviewData: {
    maxHeight: 300,
    marginBottom: 20,
  },
  reviewDataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#4a4a4a',
    paddingBottom: 4,
  },
  reviewDataKey: {
    color: '#ccc',
    fontSize: 14,
    flex: 1,
  },
  reviewDataValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    flex: 2,
    textAlign: 'right',
  },
});
