import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, StyleSheet, Text, TouchableOpacity, StatusBar,
  Modal, TextInput, Alert, ScrollView, Image, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as SecureStore from 'expo-secure-store';
import { getInjectedJS } from './LogicEngine';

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
// AUTOMATION_JS — Full elite version with complete airport map
// ─────────────────────────────────────────────────────────────────────────────
const AUTOMATION_JS = `
(function() {
  if (window.__DISHA_AUTO_LOADED__) return;
  window.__DISHA_AUTO_LOADED__ = true;

  const State = { picEnabled: true, pilotSearchActive: false, pilotSelected: false };

  const _post = (obj) => { try { window.ReactNativeWebView?.postMessage(JSON.stringify(obj)); } catch(_) {} };
  const _log  = (...a) => _post({ type: 'CONSOLE_LOG', data: a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ') });

  _log('🤖 AUTOMATION_JS v12.1 loading...');

  // ── Complete ICAO airport map (ALL Indian airports + International) ──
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
  'BKB': 'VIBK',  // Bikaner - Nal Airport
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
  'DAD': 'VODX',  // Daman - Daman Airport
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
  'RGN': 'VYYY',  // Yangon International
  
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
  'HOG': 'MUHG',  // Havana (corrected)
  'SDQ': 'MDSD',  // Santo Domingo Las Américas
  'PUJ': 'MDPC',  // Punta Cana
  'SJU': 'TJSJ',  // San Juan Luis Muñoz Marín
  'KIN': 'MKJP',  // Kingston Norman Manley
  
  // ==================== ADDITIONAL CORRECTIONS & NEW ====================
  'NAG': 'VANP',  // Nagpur (Confirmed)
  'IXC': 'VICG',  // Chandigarh (Confirmed)
  'VNS': 'VIBN',  // Varanasi (Confirmed)
  'GAU': 'VEGT',  // Guwahati (Confirmed)
  'IXZ': 'VOPB',  // Port Blair (Confirmed)
  'TRV': 'VOTV',  // Thiruvananthapuram (Confirmed)
  'IXM': 'VOMD',  // Madurai (Confirmed)
  'CCJ': 'VOCL',  // Kozhikode (Confirmed)
  'CJB': 'VOCB',  // Coimbatore (Confirmed)
  'TRZ': 'VOTR',  // Tiruchirappalli (Confirmed)
  'AYJ': 'VEAB',  // Ayodhya (New International Airport)
  'HGI': 'VEHK',  // Itanagar Holongi (Donyi Polo Airport)
  'ZER': 'VEZO',  // Ziro (New Airport)
  'PYG': 'VEPY',  // Gangtok Pakyong
  'TEZ': 'VETZ',  // Tezpur
  'DIB': 'VEMN',  // Dibrugarh
  'IMF': 'VEIM',  // Imphal
  'IXS': 'VEKU',  // Silchar
  'AJL': 'VELP',  // Aizawl Lengpui
  'DMU': 'VEMR',  // Dimapur
  'GAY': 'VEGY',  // Gaya
  'DGH': 'VEDH',  // Deoghar
  'DBR': 'VEDB',  // Darbhanga
  'KUU': 'VIBR',  // Kullu Bhuntar
  'DHM': 'VIGG',  // Dharamshala Gaggal
  'JRH': 'VEJT',  // Jorhat
  'NLY': 'VENL',  // Nashik Ozar
  'LKO': 'VILK',  // Lucknow
  'ATQ': 'VIAR',  // Amritsar
  'JAI': 'VIJP',  // Jaipur
  'UDR': 'VAUD',  // Udaipur
  'JDH': 'VIJO',  // Jodhpur
  'JLR': 'VAJB',  // Jabalpur
  'BHO': 'VABP',  // Bhopal
  'IDR': 'VAID',  // Indore
  'PNQ': 'VAPO',  // Pune
  'GOI': 'VOGO',  // Goa Dabolim
  'GOX': 'VOGA',  // Goa Mopa
  'VTZ': 'VOVZ',  // Visakhapatnam
  'RPR': 'VARP',  // Raipur
  'PAB': 'VABI',  // Bilaspur
  'JGB': 'VEJP',  // Jagdalpur
  'TIR': 'VOTP',  // Tirupati
  'VGA': 'VOBZ',  // Vijayawada
  'CDP': 'VOCP',  // Kadapa
  'RJA': 'VORY',  // Rajahmundry
  'HBX': 'VOHB',  // Hubli
  'KLH': 'VAKP',  // Kolhapur
  'BPM': 'VOBM',  // Begumpet Hyderabad
  'SDW': 'VASD',  // Sindhudurg
  'DIU': 'VAKD',  // Diu
  'BHU': 'VABV',  // Bhavnagar
  'JGA': 'VAJM',  // Jamnagar
  'STV': 'VASU',  // Surat
  'BDQ': 'VABO',  // Vadodara
  'AMD': 'VAAH',  // Ahmedabad
  'BOM': 'VABB',  // Mumbai
  'DEL': 'VIDP'   // Delhi
}; 

  const toICAO = (code) => ICAO[code?.toUpperCase()] || code || '';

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
    const ns = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    if (ns) ns.call(elem, val); else elem.value = val;
    ['input','change','blur'].forEach(t => elem.dispatchEvent(new Event(t, { bubbles: true })));
    highlightField(elem);
  };
// Add this function inside AUTOMATION_JS

  const setChosen = (selectId, value) => {
    return new Promise((resolve) => {
      const sel = el(selectId);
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
      }, 50);
    });
  };

  const fillAirport = async (fieldId, iataCode) => {
    if (!iataCode || iataCode.length < 2) {
      _log('⚠️ Invalid airport code:', iataCode);
      return false;
    }
    
    const icao = toICAO(iataCode);
    const sel = el(fieldId);
    if (!sel) { 
      _log('❌ Airport select not found:', fieldId); 
      return false; 
    }
    
    _log('🔍 Filling airport:', fieldId, 'IATA:', iataCode, 'ICAO:', icao);
    await sleep(300);
    
    let found = null;
    for (const o of sel.options) { 
      if (o.value === icao) { 
        found = o.value; 
        break; 
      } 
    }
    if (!found) { 
      for (const o of sel.options) { 
        if (o.text.includes(iataCode) || o.text.includes(icao)) { 
          found = o.value; 
          break; 
        } 
      } 
    }
    
    if (found) { 
      await setChosen(fieldId, found);
      _log('✅ Airport filled:', fieldId, '=', iataCode, '->', found);
      return true; 
    }
    
    _log('❌ Airport not found:', iataCode, 'in', fieldId);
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
    _log('🔍 Airport Debug - Dep:', depSelect?.value, 'Arr:', arrSelect?.value);
    _post({ type: 'AIRPORT_DEBUG', data: { departure: depSelect?.value, arrival: arrSelect?.value } });
  };

  window.__disha_searchPilot = (query) => {
    _log('🔍 Searching pilot:', query);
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
    const picSel = el(F.pic);
    if (!picSel) return;

    const opt = Array.from(picSel.options).find(o => o.value === value);
    const text = opt ? opt.text.trim() : value;

    _log('✅ Pilot selected:', text);
    State.pilotSelected = true;
    _post({ type: 'PILOT_SELECTION_STARTED', data: { value, text } });

    picSel.value = value;
    if (typeof jQuery !== 'undefined') {
      jQuery('#pilotInCommandIdCmbo').val(value).trigger('chosen:updated');
    }
    if (typeof jQuery !== 'undefined') {
      jQuery('#pilotInCommandIdCmbo').trigger('change');
    }

    await sleep(150);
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

  window.__disha_fillFlight = async (flight) => {
    _log('✈️ Filling flight:', flight.flightNumber);
    const today = new Date();
    const dateToUse = flight.date || String(today.getDate()).padStart(2,'0') + '/' + String(today.getMonth()+1).padStart(2,'0') + '/' + today.getFullYear();
    
    if (el(F.depDate)) fillField(el(F.depDate), dateToUse);
    if (el(F.arrDate)) fillField(el(F.arrDate), dateToUse);
    if (flight.depTime) fillField(el(F.depTime), flight.depTime);
    if (flight.arrTime) fillField(el(F.arrTime), flight.arrTime);
    if (el('numberOfLandings')) fillField(el('numberOfLandings'), '1');
    if (flight.departure) await fillAirport(F.dep, flight.departure);
    if (flight.arrival) await fillAirport(F.arr, flight.arrival);
    
    const dn = classifyTime(flight.depTime, flight.arrTime);
    const ftFieldId = dn === 'day' ? F.dayTime : dn === 'night' ? F.nightTime : F.bothTime;
    const ftField = el(ftFieldId);
    if (ftField) {
      ftField.checked = true;
      if (typeof window.setTotalTimeDuration === 'function') window.setTotalTimeDuration('departuretime','arrivaltime');
      ftField.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    
    const commEl = el('flyCommercialId');
    if (commEl) {
      commEl.checked = true;
      commEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    await sleep(200);
    
    const exEl = el('exerciseTypeId');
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
    
    const dur2 = calcDur(flight.depTime, flight.arrTime);
    if (dur2 && dur2 !== '00:00') {
      const [dh2, dm2] = dur2.split(':').map(Number);
      const instMins = Math.max(0, dh2 * 60 + dm2 - 10);
      const instTime = String(Math.floor(instMins/60)).padStart(2,'0') + ':' + String(instMins%60).padStart(2,'0');
      let actTimeEl = el(F.actInstTime);
      for (let i = 0; i < 5 && !actTimeEl; i++) { await sleep(300); actTimeEl = el(F.actInstTime); }
      if (actTimeEl) fillField(actTimeEl, instTime);
    }
    
    const pilotPIC = document.getElementById('pilotFuncPic');
    if (pilotPIC) {
      pilotPIC.checked = State.picEnabled;
      try { if (typeof window.showHidePilotInCmd === 'function') window.showHidePilotInCmd(); } catch(e) {}
    }
    
    _post({ type: 'MANUAL_FILL_SUCCESS', data: flight.flightNumber });
  };

window.__disha_fillFlightEnhanced = async (flight, manualSettings = {}) => {
  _log('✈️ Enhanced fill flight:', flight.flightNumber);
  console.log('📝 Enhanced fill with settings:', manualSettings);
    const today = new Date();
    const dateToUse = manualSettings.date || flight.date || String(today.getDate()).padStart(2,'0') + '/' + String(today.getMonth()+1).padStart(2,'0') + '/' + today.getFullYear();
    const depTime = manualSettings.depTime || flight.depTime;
    const arrTime = manualSettings.arrTime || flight.arrTime;
    const departure = manualSettings.departure || flight.departure;
    const arrival = manualSettings.arrival || flight.arrival;
    const landings = manualSettings.landings || '1';
    const flightTimeType = manualSettings.flightTimeType;
    
    if (el(F.depDate)) fillField(el(F.depDate), dateToUse);
    if (el(F.arrDate)) fillField(el(F.arrDate), dateToUse);
    if (depTime) fillField(el(F.depTime), depTime);
    if (arrTime) fillField(el(F.arrTime), arrTime);
    
    let depFilled = false, arrFilled = false;
    if (departure) {
      depFilled = await fillAirport(F.dep, departure);
      if (!depFilled) depFilled = await fillAirport(F.dep, departure.toUpperCase());
      if (!depFilled) { const icao = toICAO(departure); if (icao !== departure) depFilled = await fillAirport(F.dep, icao); }
    }
    if (arrival) {
      arrFilled = await fillAirport(F.arr, arrival);
      if (!arrFilled) arrFilled = await fillAirport(F.arr, arrival.toUpperCase());
      if (!arrFilled) { const icao = toICAO(arrival); if (icao !== arrival) arrFilled = await fillAirport(F.arr, icao); }
    }
    if (!depFilled || !arrFilled) {
      _post({ type: 'AIRPORT_WARNING', data: { departure, depFilled, arrival, arrFilled } });
    }
    
    if (el('numberOfLandings')) fillField(el('numberOfLandings'), landings);
    
    let dn = flightTimeType;
    if (!dn) dn = classifyTime(depTime, arrTime);
    const ftFieldId = dn === 'day' ? F.dayTime : dn === 'night' ? F.nightTime : F.bothTime;
    const ftField = el(ftFieldId);
    if (ftField) {
      ftField.checked = true;
      if (typeof window.setTotalTimeDuration === 'function') window.setTotalTimeDuration('departuretime','arrivaltime');
      ftField.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }

 console.log('📝 Date set to:', dateToUse);
  console.log('📝 Departure set to:', departure);
  console.log('📝 Arrival set to:', arrival);
  console.log('📝 Dep Time set to:', depTime);
  console.log('📝 Arr Time set to:', arrTime);
  console.log('📝 Registration set to:', manualSettings.registration);
  console.log('📝 Copilot set to:', manualSettings.copilot);
    
    const commEl = el('flyCommercialId');
    if (commEl) { commEl.checked = true; commEl.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    await sleep(200);
    
    const exEl = el('exerciseTypeId');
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
      const [dh2, dm2] = dur2.split(':').map(Number);
      const instMins = Math.max(0, dh2 * 60 + dm2 - 10);
      const instTime = String(Math.floor(instMins/60)).padStart(2,'0') + ':' + String(instMins%60).padStart(2,'0');
      let actTimeEl = el(F.actInstTime);
      for (let i = 0; i < 5 && !actTimeEl; i++) { await sleep(300); actTimeEl = el(F.actInstTime); }
      if (actTimeEl) fillField(actTimeEl, instTime);
    }
    
    const picWanted = manualSettings.pic !== undefined ? manualSettings.pic : true;
    const pilotPIC = document.getElementById('pilotFuncPic');
    if (pilotPIC) {
      pilotPIC.checked = picWanted;
      try { if (typeof window.showHidePilotInCmd === 'function') window.showHidePilotInCmd(); } catch(e) {}
    }
    
    if (manualSettings.registration) { await setChosen(F.reg, manualSettings.registration); }
    if (manualSettings.copilot && typeof window.__disha_searchPilot === 'function') {
      window.__disha_searchPilot(manualSettings.copilot);
      await sleep(800);
    }
    
    await sleep(800);
  _log('📝 Calling add entry after fill...');
  await window.__disha_addEntry();
  
  _post({ type: 'MANUAL_FILL_SUCCESS', data: flight.flightNumber });
};

window.__disha_updateField = async (field, value) => {
  _log('🔄 Manual sync - Field:', field, 'Value:', value);
  
  const fieldMap = {
    'departure': { id: 'tkoffAerodrome', type: 'airport', selector: '#tkoffAerodrome, #tkoffAerodrome_chosen .chosen-single span' },
    'arrival': { id: 'lndgAerodrome', type: 'airport', selector: '#lndgAerodrome, #lndgAerodrome_chosen .chosen-single span' },
    'depTime': { id: 'departuretime', type: 'input' },
    'arrTime': { id: 'arrivaltime', type: 'input' },
    'date': { id: 'elogbookDate', type: 'input' },
    'landings': { id: 'numberOfLandings', type: 'input' },
    'registration': { id: 'aircraftRegMstId', type: 'select' },
    'copilot': { id: 'pilotInCommandIdCmbo', type: 'select' }
  };
  
  const mapping = fieldMap[field];
  if (!mapping) {
    _log('❌ Unknown field:', field);
    return;
  }
  
  if (mapping.type === 'airport' && value && value.length >= 2) {
    _log('✈️ Filling airport directly:', mapping.id, value);
    const filled = await fillAirport(mapping.id, value);
    if (filled) {
      _log('✅ Airport filled successfully:', field, '=', value);
      // Force trigger any portal functions
      if (field === 'departure' && typeof window.getAerodromeDetail === 'function') {
        window.getAerodromeDetail('tkoffAerodrome');
      }
      if (field === 'arrival' && typeof window.getAerodromeDetail === 'function') {
        window.getAerodromeDetail('lndgAerodrome');
      }
      _post({ type: 'FIELD_UPDATE_SUCCESS', data: { field, value } });
      return;
    }
    return;
  }
  
  const element = document.getElementById(mapping.id);
  if (!element) {
    _log('❌ Element not found:', mapping.id);
    return;
  }
  
  // For select elements (registration, copilot)// For select elements (registration, copilot)
if (element.tagName === 'SELECT') {
  _log('📋 Setting select value:', mapping.id, 'to', value);
  
  // Find and select the option
  let selected = false;
  for (let i = 0; i < element.options.length; i++) {
    if (element.options[i].value === value || element.options[i].text.includes(value)) {
      element.selectedIndex = i;
      selected = true;
      _log('✅ Found and selected option:', element.options[i].text);
      break;
    }
  }
  
  if (selected) {
    // Trigger change event
    element.dispatchEvent(new Event('change', { bubbles: true }));
    
    // Update chosen if present
    if (typeof jQuery !== 'undefined' && jQuery(element).data('chosen')) {
      jQuery(element).trigger('chosen:updated');
      _log('✅ Chosen updated');
    }
    
    // For registration, trigger any dependent functions
    if (field === 'registration') {
      if (typeof window.getAircraftType === 'function') {
        window.getAircraftType(value);
        _log('✅ Triggered getAircraftType');
      }
      if (typeof window.getAircraftDetails === 'function') {
        window.getAircraftDetails(value);
        _log('✅ Triggered getAircraftDetails');
      }
    }
    
    _post({ type: 'FIELD_UPDATE_CONFIRMED', data: { field, value } });
  } else {
    _log('⚠️ Option not found for:', value);
    if (field === 'copilot' && typeof window.__disha_searchPilot === 'function') {
      window.__disha_searchPilot(value);
    }
  }
}
  highlightField(element, '#10b981');
  _log('✅ Field updated:', field, '=', value);
};
  window.__disha_selectReg = async (value) => {
    await setChosen(F.reg, value);
    const sel = el(F.reg);
    const text = sel?.options[sel.selectedIndex]?.text?.trim() || value;
    _post({ type: 'REG_SELECTED', data: text });
  };

  // Replace the existing __disha_togglePIC function
window.__disha_togglePIC = (checked) => {
  State.picEnabled = checked;
  const picEl = el(F.func); // pilotFuncPic checkbox
  if (picEl) {
    picEl.checked = checked;
    
    // Force trigger all portal functions
    try { 
      if (typeof window.showHidePilotInCmd === 'function') {
        window.showHidePilotInCmd();
        _log('✅ showHidePilotInCmd called');
      }
    } catch(e) { _log('showHidePilotInCmd error:', e.message); }
    
    try { 
      if (typeof window.checkPic === 'function') {
        window.checkPic();
        _log('✅ checkPic called');
      }
    } catch(e) { _log('checkPic error:', e.message); }
    
    try { 
      if (typeof window.fnCheckPicByVirtue === 'function') {
        window.fnCheckPicByVirtue();
        _log('✅ fnCheckPicByVirtue called');
      }
    } catch(e) { _log('fnCheckPicByVirtue error:', e.message); }
    
    // Force trigger jQuery change event
    if (typeof jQuery !== 'undefined') {
      jQuery(picEl).trigger('change');
      _log('✅ jQuery change triggered');
    }
    
    // If PIC turned ON, force load pilot dropdown
    if (checked) {
      setTimeout(() => {
        try { 
          if (typeof window.getPilotList === 'function') {
            window.getPilotList('', 'pilotInCommandIdCmbo');
            _log('✅ getPilotList triggered for empty search');
          }
        } catch(e) { _log('getPilotList error:', e.message); }
        
        // Also try to show the dropdown
        const cmboContainer = document.getElementById('pilotInCommandIdCmbo_chosen');
        if (cmboContainer) {
          cmboContainer.classList.add('chosen-container-active', 'chosen-with-drop');
          cmboContainer.style.display = 'block';
          _log('✅ Chosen dropdown activated');
        }
      }, 500);
    } else {
      // If PIC turned OFF, clear co-pilot
      const coPilotSelect = document.getElementById('pilotInCommandIdCmbo');
      if (coPilotSelect) {
        coPilotSelect.value = '-1';
        if (typeof jQuery !== 'undefined') {
          jQuery(coPilotSelect).trigger('chosen:updated');
        }
        coPilotSelect.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    
    highlightField(picEl, checked ? '#10b981' : '#f59e0b');
  }
  _log('✅ PIC toggled:', checked);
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
  _log('📝 Attempting to click ADD button...');
  
  // Try multiple methods to find the ADD button
  let addBtn = el(F.addBtn);
  
  // Try alternative IDs
  if (!addBtn) {
    addBtn = document.getElementById('btnAddAppTrnElbLndgTkOffDtl');
    _log('🔍 Trying btnAddAppTrnElbLndgTkOffDtl');
  }
  if (!addBtn) {
    addBtn = document.querySelector('button[value="Add"]');
    _log('🔍 Trying button[value="Add"]');
  }
  if (!addBtn) {
    addBtn = document.querySelector('button[name="btnAddAppTrnElbLndgTkOffDtl"]');
    _log('🔍 Trying button[name="btnAddAppTrnElbLndgTkOffDtl"]');
  }
  
  if (!addBtn) {
    _log('❌ ADD button not found!');
    _post({ type: 'ADD_ERROR', data: 'ADD button not found' });
    return;
  }
  
  _log('✅ ADD button found, clicking...');
  
  // Method 1: Direct click
  addBtn.click();
  
  // Method 2: Dispatch mouse events
  const clickEvent = new MouseEvent('click', {
    view: window,
    bubbles: true,
    cancelable: true
  });
  addBtn.dispatchEvent(clickEvent);
  
  // Method 3: Try portal function if available
  if (typeof window.fnAddAppTrnElbLndgTkOffDtl === 'function') {
    _log('✅ Calling fnAddAppTrnElbLndgTkOffDtl');
    window.fnAddAppTrnElbLndgTkOffDtl(addBtn);
  }
  
  await sleep(800);
  
  // Check if entry was added by looking for table rows
  const tableRows = document.querySelectorAll('#appTrnElbTkoffDtlBean tr');
  _log('📊 Table rows after ADD:', tableRows.length);
  
  await window.__disha_setVerification();
  _post({ type: 'ADD_COMPLETE', data: window.__disha_snapshot() });
};

  window.__disha_submit = () => {
    const btn = el(F.submitBtn) || el('btnAddSubmit');
    if (!btn) { _post({ type: 'ADD_ERROR', data: 'Submit button not found' }); return; }
    btn.click();
    setTimeout(() => _post({ type: 'SUBMIT_DONE' }), 1200);
  };

  window.__disha_autoFTO = () => {
    const ftoEl = el(F.fto);
    if (!ftoEl) return;
    for (const o of ftoEl.options) {
      if (o.value === '1002' || o.text.includes('Air India Express')) {
        ftoEl.value = '1002';
        ftoEl.dispatchEvent(new Event('change', { bubbles: true }));
        _post({ type: 'FTO_AUTO_SELECTED', data: ftoEl.options[ftoEl.selectedIndex]?.text || 'Air India Express' });
        setTimeout(() => window.__disha_broadcast(), 500);
        return;
      }
    }
  };
// Add this after FTO selection to ensure registration loads
window.__disha_waitForRegistration = async () => {
  _log('⏳ Waiting for registration options to load...');
  let attempts = 0;
  const maxAttempts = 20;
  
  while (attempts < maxAttempts) {
    const regSelect = document.getElementById('aircraftRegMstId');
    if (regSelect && regSelect.options.length > 1) {
      const options = Array.from(regSelect.options).filter(o => o.value !== '-1');
      if (options.length > 0) {
        _log('✅ Registration options loaded:', options.length);
        _post({ 
          type: 'REGISTRATION_OPTIONS_LOADED', 
          data: options.map(o => ({ value: o.value, text: o.text }))
        });
        return true;
      }
    }
    await sleep(500);
    attempts++;
  }
  _log('⚠️ Registration options timeout');
  return false;
};

// Modify FTO selection to trigger registration load
window.__disha_autoFTO = async () => {
  const ftoEl = el(F.fto);
  if (!ftoEl) { _log('❌ FTO not found'); return; }
  
  for (const o of ftoEl.options) {
    if (o.value === '1002' || o.text.includes('Air India Express')) {
      ftoEl.value = '1002';
      ftoEl.dispatchEvent(new Event('change', { bubbles: true }));
      const opt = ftoEl.options[ftoEl.selectedIndex];
      _log('✅ FTO selected:', opt?.text);
      _post({ type: 'FTO_AUTO_SELECTED', data: opt?.text || 'Air India Express' });
      
      // Wait for registration options to load after FTO change
      await sleep(1000);
      await window.__disha_waitForRegistration();
      setTimeout(() => window.__disha_broadcast(), 500);
      return;
    }
  }
  _log('❌ Air India Express not found in FTO dropdown');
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

  window.__disha_startBatch = async (flights) => {
    for (let i = 0; i < flights.length; i++) {
      _post({ type: 'BATCH_PROGRESS', data: { index: i, total: flights.length } });
      await window.__disha_fillFlight(flights[i]);
      await sleep(500);
      await window.__disha_addEntry();
      await sleep(3000);
    }
    _post({ type: 'BATCH_COMPLETE', data: { total: flights.length } });
  };

 // Replace the snapshot function with this enhanced version
// In your AUTOMATION_JS, make sure this function is properly capturing data
window.__disha_snapshot = () => {
  console.log('📸 Taking snapshot...');
  
  const getChosen = (id) => {
    const e = el(id);
    if (!e || e.tagName !== 'SELECT') return null;
    const val = e.value;
    if (!val || val === '-1' || val === '0' || val === '') return null;
    const opt = Array.from(e.options).find(o => o.value === val);
    if (opt && opt.text && !opt.text.includes('Select')) return opt.text.trim();
    const span = document.querySelector('#' + id + '_chosen .chosen-single span');
    if (span && span.textContent && !span.textContent.includes('Select')) return span.textContent.trim();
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
    // Return the text label instead of just ✓
    if (e.checked) {
      const label = document.querySelector('label[for="' + id + '"]');
      if (label) return label.textContent.trim();
      // Try to find the text in the parent
      const parentText = e.parentElement?.innerText;
      if (parentText) return parentText.trim();
      return '✓';
    }
    return null;
  };
  
  const snapshot = [
    { l: 'FTO / Operator', v: getChosen('ftoId') || getValue('otherFtoName') },
    { l: 'Registration', v: getChosen('aircraftRegMstId') || getValue('otherAircraftRegNo') },
    { l: 'Aircraft Type', v: getChosen('aircraftTypeId') || getValue('otherAircraftTypeName') },
    { l: 'PIC', v: getCheckbox('pilotFuncPic') },
    { l: 'Co-Pilot', v: getCheckbox('pilotFuncCoPilot') },
    { l: 'Instructor', v: getCheckbox('pilotFuncInstructor') },
    { l: 'Dual', v: getCheckbox('pilotFuncDual') },
    { l: 'P1/US', v: getCheckbox('pilotFuncP1Us') },
    { l: 'Solo', v: getCheckbox('pilotFuncSolo') },
    { l: 'Co-pilot/Student Name', v: getChosen('pilotInCommandIdCmbo') || getChosen('pilotInCommandIdCurrentEntry') || getValue('otherPilotOrExaminer') },
    { l: 'Student License No.', v: getValue('picLicenseNo') },
    { l: 'Flight Purpose', v: (() => {
      if (getCheckbox('flyTrainingTestNormalIdTraining')) return 'Training';
      if (getCheckbox('flyTrainingTestNormalIdTest')) return 'Test';
      if (getCheckbox('flyTrainingTestNormalIdNormal')) return 'Normal';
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
    { l: 'Simulated Instrument', v: getCheckbox('farInstrumentSimulated') },
    { l: 'Simulated Inst Time', v: getValue('farInstrumentSimulatedTime') },
    { l: 'Verifier Role', v: getChosen('verifiedById') },
    { l: 'Verifier Name', v: getChosen('verifyPersonName') },
    { l: 'Undertaken', v: getCheckbox('verificationStatus') },
    { l: 'Comment', v: getValue('otherInfoComment') }
  ];
  
  console.log('📸 Snapshot taken:', snapshot);
  return snapshot;
};

  setTimeout(() => window.__disha_autoFTO(), 1500);
  setTimeout(() => window.__disha_broadcast(), 2500);
  setTimeout(() => window.__disha_debugAirports(), 3000);
  _log('✅ ENHANCED AUTOMATION_JS v12.1 ready');
  _post({ type: 'LOGBOOK_AUTOMATION_READY' });
})();
`;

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

  // CrewAI state
  const [crewEmail, setCrewEmail] = useState('');
  const [extractFromDate, setExtractFromDate] = useState('');
  const [extractToDate, setExtractToDate] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [rosterSource, setRosterSource] = useState('');

  // Credentials
  const [egcaId, setEgcaId] = useState('');
  const [password, setPassword] = useState('');
  const [captchaImg, setCaptchaImg] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [otpValue, setOtpValue] = useState('');

  // UI state
  const [fillElogbookSelected, setFillElogbookSelected] = useState(false);
  const [missionSelected, setMissionSelected] = useState(false);
  const [protocolSelected, setProtocolSelected] = useState(false);
  const [manualEntryMode, setManualEntryMode] = useState(false);
  const [directManualMode, setDirectManualMode] = useState(false);
  const [copilotFeedback, setCopilotFeedback] = useState({ searching: false, selected: false, message: '' });
  const [ssoVisible, setSsoVisible] = useState(false);

  const [formData, setFormData] = useState({
    departure: '', arrival: '', depTime: '', arrTime: '', date: '', flightNumber: '',
    landings: '1', flightTimeType: 'day', registration: '', copilot: ''
  });

  // Refs
  const phaseRef2 = useRef('login');
  const fillElogbookSelectedRef = useRef(false);
  const missionSelectedRef = useRef(false);
  const protocolSelectedRef = useRef(false);
  const copilotSearchTimer = useRef(null);
  const formDataRef = useRef(formData);

  // Logbook automation state
  const [flightQueue, setFlightQueue] = useState([]);
  const [currentFlight, setCurrentFlight] = useState(null);
  const [selectedFlightIndex, setSelectedFlightIndex] = useState(-1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [reviewPanelOpen, setReviewPanelOpen] = useState(false);
  const [snapshotFields, setSnapshotFields] = useState([]);
  const [registrationStep, setRegistrationStep] = useState({ selected: false, value: '', options: [] });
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
  const [batchProgress, setBatchProgress] = useState(0);

  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { phaseRef2.current = phaseRef.current; }, [phase]);
  useEffect(() => { fillElogbookSelectedRef.current = fillElogbookSelected; }, [fillElogbookSelected]);
  useEffect(() => { missionSelectedRef.current = missionSelected; }, [missionSelected]);
  useEffect(() => { protocolSelectedRef.current = protocolSelected; }, [protocolSelected]);
  useEffect(() => { formDataRef.current = formData; }, [formData]);

  // Load saved credentials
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

  const inject = useCallback((code) => {
    webViewRef.current?.injectJavaScript(`(function(){${code}})();`);
  }, []);

  const updateFormField = useCallback((field, value) => {
    console.log('🔄 [APP] Updating field:', field, '=', value);
    setFormData(prev => ({ ...prev, [field]: value }));
    
    if (field === 'departure' || field === 'arrival') {
      inject(`(async () => { if(window.__disha_updateField) await window.__disha_updateField(${JSON.stringify(field)}, ${JSON.stringify(value)}); })();`);
    } else if (!manualEntryMode) {
      inject(`if(window.__disha_updateField) window.__disha_updateField(${JSON.stringify(field)}, ${JSON.stringify(value)});`);
    }
  }, [inject, manualEntryMode]);


const handleManualFill = useCallback(() => {
  if (!currentFlight) { Alert.alert('No Flight', 'Select a flight first or tap NEW MANUAL'); return; }
  setIsProcessing(true);
  
  // Add a small delay to ensure webview is ready
  setTimeout(() => {
    inject(`
      (async () => {
        try {
          console.log('📝 Starting manual fill...');
          
          // Create a proper flight object with all manual values
          const manualFlight = {
            flightNumber: ${JSON.stringify(formData.flightNumber || currentFlight?.flightNumber || 'MANUAL')},
            departure: ${JSON.stringify(formData.departure || currentFlight?.departure)},
            arrival: ${JSON.stringify(formData.arrival || currentFlight?.arrival)},
            depTime: ${JSON.stringify(formData.depTime || currentFlight?.depTime)},
            arrTime: ${JSON.stringify(formData.arrTime || currentFlight?.arrTime)},
            date: ${JSON.stringify(formData.date || currentFlight?.date)}
          };
          
          const manualSettings = {
            landings: ${JSON.stringify(formData.landings || '1')},
            flightTimeType: ${JSON.stringify(formData.flightTimeType)},
            pic: ${picStep.checked},
            registration: ${JSON.stringify(registrationStep.value)},
            copilot: ${JSON.stringify(copilotStep.value)}
          };
          
          console.log('📝 Manual fill with flight:', manualFlight);
          console.log('📝 Manual settings:', manualSettings);
          
          // Use the enhanced fill function with the manual flight object
          if(window.__disha_fillFlightEnhanced) {
            await window.__disha_fillFlightEnhanced(manualFlight, manualSettings);
          } else if(window.__disha_fillFlight) {
            await window.__disha_fillFlight(manualFlight);
          }
          
          // Wait for the entry to be added
          await new Promise(r => setTimeout(r, 1000));
          
          console.log('✅ Manual fill completed');
        } catch(error) {
          console.error('❌ Manual fill error:', error);
          window.ReactNativeWebView?.postMessage(JSON.stringify({ 
            type: 'ADD_ERROR', 
            data: error.message 
          }));
        }
      })();
    `);
  }, 500);
}, [currentFlight, formData, picStep.checked, registrationStep.value, copilotStep.value, inject]);

  const startDirectManualEntry = useCallback(() => {
    setDirectManualMode(true);
    setPhase('login');
    setWebViewSource({ uri: EGCA_URL });
    setFlightQueue([]);
    setRosterSource('');
    setFormData({
      departure: '', arrival: '', depTime: '', arrTime: '', date: new Date().toLocaleDateString('en-GB'),
      flightNumber: '', landings: '1', flightTimeType: 'day', registration: '', copilot: ''
    });
    setRegistrationStep({ selected: false, value: '', options: [] });
    setPicStep({ selected: false, checked: false });
    setCopilotStep({ selected: false, value: '', options: [], searchQuery: '' });
    setManualEntryMode(true);
  }, []);

  const createBlankManualEntry = useCallback(() => {
    const blankFlight = {
      flightNumber: '', departure: '', arrival: '', depTime: '', arrTime: '', date: new Date().toLocaleDateString('en-GB')
    };
    setCurrentFlight(blankFlight);
    setFormData({
      departure: '', arrival: '', depTime: '', arrTime: '', date: new Date().toLocaleDateString('en-GB'),
      flightNumber: '', landings: '1', flightTimeType: 'day', registration: '', copilot: ''
    });
    setManualEntryMode(true);
  }, []);

  const resetManualForm = useCallback(() => {
    setFormData({
      departure: '', arrival: '', depTime: '', arrTime: '', date: new Date().toLocaleDateString('en-GB'),
      flightNumber: '', landings: '1', flightTimeType: 'day', registration: '', copilot: ''
    });
    setRegistrationStep(prev => ({ ...prev, selected: false, value: '' }));
    setPicStep({ selected: false, checked: false });
    setCopilotStep({ selected: false, value: '', options: [], searchQuery: '' });
  }, []);

  const resetToCrewAI = useCallback(() => {
    setPhase('crewai_login');
    setWebViewSource({ uri: CREWAI_URL });
    setCaptchaImg(''); setCaptchaInput(''); setLoginError('');
    setOtpValue(''); setFlightQueue([]); setCurrentFlight(null);
    setSelectedFlightIndex(-1); setIsProcessing(false);
    setReviewPanelOpen(false); setSnapshotFields([]); setRosterSource('');
    setLogbookStatus({ fto:'Auto-selecting…', registration:'—', copilot:'—', status:'CONNECTED', flight:'READY' });
    setRegistrationStep({ selected:false, value:'', options:[] });
    setPicStep({ selected:false, checked:false });
    setCopilotStep({ selected:false, value:'', options:[], searchQuery:'' });
    setFillElogbookSelected(false); setMissionSelected(false); setProtocolSelected(false);
    setManualEntryMode(false); setDirectManualMode(false);
    setFormData({ departure: '', arrival: '', depTime: '', arrTime: '', date: '', flightNumber: '', landings: '1', flightTimeType: 'day', registration: '', copilot: '' });
  }, []);

  const resetToLogin = useCallback(() => {
    setPhase('login');
    setCaptchaImg(''); setCaptchaInput(''); setLoginError(''); setOtpValue('');
    setCurrentFlight(null); setSelectedFlightIndex(-1);
    setIsProcessing(false); setReviewPanelOpen(false); setSnapshotFields([]);
    setLogbookStatus(prev => ({ fto:'Auto-selecting…', registration:'Select aircraft', copilot:'Select co-pilot', status:'Ready', flight: prev.flight }));
    setRegistrationStep({ selected:false, value:'', options:[] });
    setPicStep({ selected:false, checked:false });
    setCopilotStep({ selected:false, value:'', options:[], searchQuery:'' });
    setFillElogbookSelected(false); setMissionSelected(false); setProtocolSelected(false);
    setManualEntryMode(false);
    inject('if(window.__disha_reset) window.__disha_reset();');
  }, [inject]);

  const handleCrewAILogin = () => {
    if (!crewEmail.trim()) { Alert.alert('Missing', 'Enter your Air India Express email address.'); return; }
    SecureStore.setItemAsync('crew_email', crewEmail.trim()).catch(() => {});
    setPhase('crewai_sso');
    setSsoVisible(true);
    setWebViewSource({ uri: CREWAI_LOGIN_URL });
  };

  const handleScrapeRoster = () => {
    if (!extractFromDate.trim() || !extractToDate.trim()) { Alert.alert('Missing', 'Enter both From and To dates.'); return; }
    setIsExtracting(true);
    inject(`
      if (window.__disha_scrapeRoster) {
        window.__disha_scrapeRoster(${JSON.stringify(extractFromDate)}, ${JSON.stringify(extractToDate)});
      } else {
        window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'SCRAPE_ERROR', data: 'Scraper not loaded' }));
      }
    `);
  };

  const proceedToEGCA = useCallback((flights) => {
    setFlightQueue(flights);
    setRosterSource('CrewAI: ' + extractFromDate + ' — ' + extractToDate);
    setLogbookStatus(prev => ({ ...prev, flight: flights.length + ' FLIGHTS' }));
    setPhase('login');
    setWebViewSource({ uri: EGCA_URL });
  }, [extractFromDate, extractToDate]);

  const handleSync = () => {
    if (!egcaId || !password) { Alert.alert('Missing', 'Enter Pilot ID and password.'); return; }
    if (!captchaInput) { Alert.alert('Missing', 'Enter the captcha code.'); return; }
    inject(`
      (function(){
        const id = document.getElementById('username');
        const pw = document.getElementById('password');
        const cap = document.getElementById('txt_Captcha');
        const fill = (el, val) => {
          if (!el) return;
          const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set;
          if (s) s.call(el, val); else el.value = val;
          ['input','change'].forEach(t => el.dispatchEvent(new Event(t,{bubbles:true})));
        };
        fill(id, ${JSON.stringify(egcaId)});
        fill(pw, ${JSON.stringify(password)});
        fill(cap, ${JSON.stringify(captchaInput)});
        setTimeout(() => {
          const loginBtn = document.querySelector('button[onclick*="Login"], button[type="submit"], .btn-primary');
          if (loginBtn) loginBtn.click();
        }, 500);
      })();
    `);
  };

  const handleOtpSubmit = () => {
    if (otpValue.length !== 6) { Alert.alert('Invalid', 'Enter the 6-digit OTP.'); return; }
    inject(`if (window.__disha_submitOtp) window.__disha_submitOtp(${JSON.stringify(otpValue)});`);
  };
const initializeLogbookAutomation = useCallback(() => {
  console.log('🔧 [APP] Initializing logbook automation...');
  inject(`
    console.log('🤖 DISHA Logbook Automation initializing...');
    console.log('✅ DISHA Logbook Automation ready');
    window.ReactNativeWebView?.postMessage(JSON.stringify({
      type: 'LOGBOOK_AUTOMATION_READY',
      data: 'Logbook automation interface initialized'
    }));
  `);
}, [inject]);

 // In handleAuthorizeJump, add a longer delay
const handleAuthorizeJump = () => {
  console.log('🚀 [APP] Authorize Jump initiated');
  setPhase('logbook');
  inject(`
    console.log('🎯 Calling authorize jump function...');
    if(window.__disha_authorizeJump) {
      window.__disha_authorizeJump();
    } else {
      const s = document.getElementById('elbScheduledNonScheduled');
      const c = document.getElementById('elbCurrentEntry');
      const n = document.getElementById('btnElbNext');
      if (s) s.click();
      setTimeout(() => { if (c) c.click(); setTimeout(() => { if (n && !n.disabled) n.click(); }, 500); }, 500);
    }
  `);
  inject('window.__DISHA_AUTO_LOADED__ = false;');
  
  // Wait for page to load before injecting automation
  setTimeout(() => {
    inject(AUTOMATION_JS);
    // Also trigger FTO selection after automation loads
    setTimeout(() => {
      inject(`
        setTimeout(() => {
          if(window.__disha_autoFTO) window.__disha_autoFTO();
          if(window.__disha_waitForRegistration) window.__disha_waitForRegistration();
        }, 1000);
      `);
    }, 2000);
  }, 500);
  
  setTimeout(() => initializeLogbookAutomation(), 4000);
};

  const handleFlightSelect = (index) => {
    setSelectedFlightIndex(index);
    const flight = flightQueue[index];
    setCurrentFlight(flight);
    setRegistrationStep(prev => ({ selected: false, value: '', options: prev.options }));
    setPicStep({ selected: false, checked: false });
    setCopilotStep({ selected: false, value: '', options: [], searchQuery: '' });
    setReviewPanelOpen(false);
    setFormData({
      departure: flight?.departure || '', arrival: flight?.arrival || '',
      depTime: flight?.depTime || '', arrTime: flight?.arrTime || '',
      date: flight?.date || '', flightNumber: flight?.flightNumber || '',
      landings: '1', flightTimeType: 'day', registration: '', copilot: ''
    });
    if (lastUsedReg) {
      setRegistrationStep({ selected: true, value: lastUsedReg, options: [] });
      setTimeout(() => inject(`if(window.__disha_selectReg) window.__disha_selectReg(${JSON.stringify(lastUsedReg)});`), 1000);
    }
    if (lastUsedCopilot) {
      setCopilotStep({ selected: true, value: lastUsedCopilot, searchQuery: '(last used)', options: [] });
      setTimeout(() => inject(`if(window.__disha_selectPilot) window.__disha_selectPilot(${JSON.stringify(lastUsedCopilot)});`), 1200);
    }
  };

  const handleRegistrationSelect = (value) => {
    setRegistrationStep(prev => ({ ...prev, selected: true, value }));
    setLastUsedReg(value);
    updateFormField('registration', value);
    inject(`if(window.__disha_selectReg) window.__disha_selectReg(${JSON.stringify(value)});`);
  };

  const handlePicToggle = () => {
    const newChecked = !picStep.checked;
    setPicStep({ selected: true, checked: newChecked });
    updateFormField('pic', newChecked);
    if (!newChecked) setCopilotStep({ selected: false, value: '', options: [], searchQuery: '' });
    inject(`if(window.__disha_togglePIC) window.__disha_togglePIC(${newChecked});`);
  };

  const handleCopilotSearch = (query) => {
    setCopilotStep(prev => ({ ...prev, searchQuery: query }));
    updateFormField('copilot', query);
    setCopilotFeedback({ searching: true, selected: false, message: 'Searching...' });
    if (copilotSearchTimer.current) clearTimeout(copilotSearchTimer.current);
    if (query.length >= 2) {
      copilotSearchTimer.current = setTimeout(() => {
        inject(`if(window.__disha_searchPilot) window.__disha_searchPilot(${JSON.stringify(query)});`);
      }, 400);
    } else {
      setCopilotStep(prev => ({ ...prev, options: [] }));
      setCopilotFeedback({ searching: false, selected: false, message: 'Type at least 2 characters' });
    }
  };

  const handleCopilotSelect = (value, displayText) => {
    const text = displayText || value;
    setCopilotStep({ selected: true, value, searchQuery: text, options: [] });
    setLastUsedCopilot(value);
    updateFormField('copilot', text);
    setCopilotFeedback({ searching: false, selected: true, message: `✓ Selected: ${text}` });
    setTimeout(() => setCopilotFeedback({ searching: false, selected: false, message: '' }), 3000);
    inject(`if(window.__disha_selectPilot) window.__disha_selectPilot(${JSON.stringify(value)});`);
  };

  const handleAddEntry = () => {
    if (isProcessing) return;
    if (!currentFlight) { Alert.alert('No Flight', 'Select a flight first'); return; }
    setIsProcessing(true);
    inject(`
      (async () => {
        if(window.__disha_fillFlight) await window.__disha_fillFlight(${JSON.stringify(currentFlight)});
        await new Promise(r => setTimeout(r, 800));
        if(window.__disha_addEntry) await window.__disha_addEntry();
      })();
    `);
  };

  const handleSubmitToEGCA = () => {
    setIsProcessing(true);
    inject('if(window.__disha_submit) window.__disha_submit();');
    setTimeout(() => {
      setIsProcessing(false);
      setReviewPanelOpen(false);
      setSelectedFlightIndex(-1);
      setCurrentFlight(null);
    }, 3000);
  };

  const handleRefreshCaptcha = () => {
    inject(`
      const btn = document.getElementById('refresh') || document.querySelector('[onclick*="refresh" i]');
      if (btn) btn.click();
      else {
        const img = document.getElementById('captcha') || document.querySelector('img[src*="captcha" i]');
        if (img) img.src = img.src.split('?')[0] + '?t=' + Date.now();
      }
      setTimeout(() => { if(window.extractCaptcha) window.extractCaptcha(); }, 1000);
    `);
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => { resetToLogin(); inject(`window.location.href = '${EGCA_URL}';`); } }
    ]);
  };

  const onNavChange = useCallback((navState) => {
    const url = navState.url.toLowerCase();
    setCurrentUrl(navState.url);

    if (SSO_DOMAINS.some(d => url.includes(d))) {
      setSsoVisible(true);
      if (phaseRef.current === 'crewai_login' || phaseRef.current === 'crewai_sso') setPhase('crewai_sso');
      return;
    }

    if (url.includes('caw-ai.crew.flightservices.cae.com') && (url.includes('/schedule') || url.includes('/calendar') || url.includes('/roster-view'))) {
      setSsoVisible(false);
      if (phaseRef.current === 'crewai_sso' || phaseRef.current === 'crewai_login') setPhase('crewai_extract');
      return;
    }

    const isCrewAIPhase = ['crewai_login','crewai_sso','crewai_extract'].includes(phaseRef.current);
    if (isCrewAIPhase) return;

    if (url.includes('login.jsp') || url.includes('common/login')) {
      if (['logbook','selection'].includes(phaseRef.current)) return;
      resetToLogin();
      return;
    }
    if (url.includes('sessionexpire') || url.includes('session_expire')) {
      webViewRef.current?.injectJavaScript(`window.location.href = '${EGCA_URL}';`);
      return;
    }
    if (/twofactor|otppage|otptwofa|otp|twofa|verification/.test(url)) {
      setPhase('otp');
      setOtpValue('');
      return;
    }
    if (url.includes('checklogin')) {
      if (['logbook','selection'].includes(phaseRef.current)) return;
      setPhase('dashboard');
      inject('if(window.__disha_reset) window.__disha_reset();');
      return;
    }
    setTimeout(() => inject('if(window.__disha_analyzePage) window.__disha_analyzePage();'), 1500);
  }, [inject, resetToLogin]);
  const onMessage = useCallback((event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      switch (data.type) {
        case 'CREWAI_READY':
          setPhase('crewai_extract');
          setSsoVisible(false);
          return;
        case 'ROSTER_SCRAPED':
          setIsExtracting(false);
          if (!Array.isArray(data.data) || data.data.length === 0) {
            Alert.alert('No Flights Found', 'No flights found in the selected date range.');
            return;
          }
          Alert.alert('✅ Roster Ready', `Found ${data.data.length} flights.`, [
            { text: 'Proceed to EGCA', onPress: () => proceedToEGCA(data.data) },
            { text: 'Cancel', style: 'cancel' },
          ]);
          return;
case 'FTO_AUTO_SELECTED':
  console.log('✈️ [APP] FTO selected:', data.data);
  setLogbookStatus(prev => ({ ...prev, fto: data.data || 'Air India Express' }));
  return;
case 'ADD_COMPLETE':
  console.log('✅ ADD_COMPLETE received with data:', data.data);
  setSnapshotFields(data.data);
  setReviewPanelOpen(true);
  setIsProcessing(false);
  // Force a re-render to show the review panel
  setTimeout(() => {
    console.log('📋 Review panel should be open:', reviewPanelOpen);
  }, 100);
  return;
case 'CONSOLE_LOG':
  // Already handled in your code, but ensure it's there
  return;

        case 'SCRAPE_ERROR':
          setIsExtracting(false);
          Alert.alert('Scrape Error', data.data || 'Failed to scrape roster.');
          return;
        case 'captcha':
          setCaptchaImg(data.base64);
          return;
        case 'OTP_DETECTED':
          setPhase('otp');
          setOtpValue('');
          return;
        case 'DASHBOARD_READY':
          setPhase('dashboard');
          return;
        case 'TARGET_REACHED':
          setPhase('selection');
          return;
        case 'LOGBOOK_FORM_ENTERED':
          setPhase('logbook');
          inject('window.__DISHA_AUTO_LOADED__ = false;');
          setTimeout(() => inject(AUTOMATION_JS), 500);
          return;
        case 'LOGBOOK_AUTOMATION_READY':
          setLogbookStatus(prev => ({ ...prev, status: 'AUTOMATION_READY' }));
          return;
        case 'PILOT_SEARCH_STARTED':
          setCopilotFeedback({ searching: true, selected: false, message: `🔍 Searching "${data.data?.query}"...` });
          return;
        case 'PILOT_SEARCH_NO_RESULTS':
          setCopilotFeedback({ searching: false, selected: false, message: `❌ No results for "${data.data?.query}"` });
          setTimeout(() => setCopilotFeedback({ searching: false, selected: false, message: '' }), 2000);
          return;
        case 'PILOT_SELECTION_STARTED':
          setCopilotFeedback({ searching: false, selected: true, message: `✅ Selecting pilot...` });
          return;
        case 'PILOT_SELECTED':
          if (data.data.success) {
            setCopilotFeedback({ searching: false, selected: true, message: `✓ Selected: ${data.data.text}` });
            setTimeout(() => setCopilotFeedback({ searching: false, selected: false, message: '' }), 2500);
          }
          if (data.data.text) {
            setCopilotStep(prev => ({ ...prev, selected: true, value: data.data.v, searchQuery: data.data.text }));
            setLogbookStatus(prev => ({ ...prev, copilot: data.data.text }));
          }
          return;
        case 'PILOT_RESULTS':
          setCopilotStep(prev => ({ ...prev, options: data.data }));
          if (data.data.length > 0) {
            setCopilotFeedback({ searching: false, selected: false, message: `📋 ${data.data.length} pilot(s) found - tap to select` });
            setTimeout(() => setCopilotFeedback({ searching: false, selected: false, message: '' }), 2000);
          }
          return;
        case 'DROPDOWN_BROADCAST':
          if (data.data.reg?.options?.length) {
            setRegistrationStep(prev => ({ ...prev, options: data.data.reg.options.filter(o => o.value && o.value !== '-1') }));
          }
          if (data.data.copilot?.options?.length) {
            setCopilotStep(prev => ({ ...prev, options: data.data.copilot.options }));
          }
          return;
        case 'REG_SELECTED':
          setLogbookStatus(prev => ({ ...prev, registration: data.data }));
          updateFormField('registration', data.data);
          return;
        
        case 'SUBMIT_DONE':
          setReviewPanelOpen(false);
          setIsProcessing(false);
          setCurrentFlight(null);
          if (selectedFlightIndex + 1 < flightQueue.length) {
            setTimeout(() => handleFlightSelect(selectedFlightIndex + 1), 1500);
          } else {
            Alert.alert('✅ Complete', 'All flights processed!');
          }
          return;
// Add this case to onMessage switch
case 'REGISTRATION_OPTIONS_LOADED':
  console.log('📋 [APP] Registration options loaded:', data.data?.length);
  setRegistrationStep(prev => ({ 
    ...prev, 
    options: data.data || [],
    loaded: true 
  }));
  return;
        case 'AIRPORT_WARNING':
          Alert.alert('Airport Not Found', `Departure: ${data.data.departure} (${data.data.depFilled ? '✓' : '✗'})\nArrival: ${data.data.arrival} (${data.data.arrFilled ? '✓' : '✗'})\n\nUse valid IATA codes like DEL, BOM, BLR, etc.`, [{ text: 'OK' }]);
          return;
        case 'AIRPORT_DEBUG':
          console.log('🔍 Airport debug:', data.data);
          return;
        case 'LOGIN_ERROR':
          setLoginError(data.data);
          setTimeout(() => setLoginError(''), 6000);
          return;
        default:
          console.log('Unknown message type:', data.type);
      }
    } catch(e) {
      console.error('Failed to parse message:', e);
    }
  }, [inject, proceedToEGCA, flightQueue, selectedFlightIndex, updateFormField, handleFlightSelect]);

  const saveCredentials = async () => {
    if (!egcaId || !password) { Alert.alert('Missing', 'Enter Pilot ID and password.'); return; }
    try {
      await SecureStore.setItemAsync('egca_id', egcaId);
      await SecureStore.setItemAsync('egca_password', password);
      Alert.alert('✅ Saved', `Credentials saved for ${egcaId}.`);
      setCredModalVisible(false);
    } catch(e) { Alert.alert('Error', 'Failed to save: ' + e.message); }
  };

  const renderHUD = () => {
    switch(phase) {
      case 'crewai_login':
        return (
          <>
            <View style={styles.header}>
              <Text style={styles.title}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, { backgroundColor: '#38bdf8' }]} />
                <Text style={styles.statusText}>STEP 1 — CREW ACCESS</Text>
              </View>
              <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                <Text style={styles.logoutButtonText}>🚪 LOGOUT</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoCardTitle}>✈️ CAE CREW ACCESS</Text>
              <Text style={styles.infoCardText}>Log in with your Air India Express email. Microsoft SSO will open automatically.</Text>
            </View>
            <View style={styles.fieldLabelRow}>
              <Text style={styles.fieldLabel}>✉️ AIX EMAIL</Text>
              <Text style={[styles.fieldStatus, crewEmail && styles.fieldStatusValid]}>{crewEmail ? '✓' : 'REQUIRED'}</Text>
            </View>
            <TextInput style={[styles.input, crewEmail && styles.inputValid]} placeholder="firstname.lastname@airindiaexpress.in" placeholderTextColor="#666" value={crewEmail} onChangeText={setCrewEmail} autoCapitalize="none" keyboardType="email-address" />
            <TouchableOpacity style={styles.primaryButton} onPress={handleCrewAILogin}>
              <Text style={styles.primaryButtonText}>🚀 OPEN CREW ACCESS</Text>
              <Text style={styles.primaryButtonSubtext}>MICROSOFT SSO WILL LAUNCH</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => setPhase('crewai_extract')}>
              <Text style={styles.secondaryButtonText}>⚙ ALREADY LOGGED IN? SKIP TO EXTRACT</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.debugButton} onPress={resetToCrewAI}>
              <Text style={styles.debugButtonText}>← BACK TO LOGIN</Text>
            </TouchableOpacity>
          </>
        );

      case 'crewai_sso':
        return (
          <>
            <View style={styles.header}>
              <Text style={styles.title}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, { backgroundColor: '#f59e0b' }]} />
                <Text style={styles.statusText}>MICROSOFT SSO</Text>
              </View>
              <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                <Text style={styles.logoutButtonText}>🚪 LOGOUT</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.ssoCard}>
              <ActivityIndicator size="large" color="#f59e0b" />
              <Text style={styles.ssoCardTitle}>⏳ COMPLETE LOGIN BELOW</Text>
              <Text style={styles.ssoCardText}>Sign in with your Air India Express Microsoft account in the browser window below.</Text>
              <Text style={styles.ssoCardHint}>The HUD will update automatically after successful login.</Text>
            </View>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => setPhase('crewai_extract')}>
              <Text style={styles.secondaryButtonText}>✅ ALREADY LOGGED IN? CONTINUE</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.dangerButton} onPress={resetToCrewAI}>
              <Text style={styles.dangerButtonText}>← BACK TO LOGIN</Text>
            </TouchableOpacity>
          </>
        );

      case 'crewai_extract':
        return (
          <>
            <View style={styles.brandRow}>
              <Text style={styles.brand}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={[styles.pill, { borderColor: 'rgba(16,185,129,0.3)', backgroundColor: 'rgba(16,185,129,0.08)' }]}>
                <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
                <Text style={[styles.pillText, { color: '#10b981' }]}>CREW READY</Text>
              </View>
              <TouchableOpacity style={styles.logoutIconSmall} onPress={handleLogout}>
                <Text style={styles.logoutIconText}>🚪</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.infoCardCompact}>
              <Text style={styles.infoCardTitle}>📅 SELECT DATE RANGE</Text>
              <Text style={styles.infoCardText}>Extract FLY-FLY activities only (deadheads skipped).</Text>
            </View>
            <View style={styles.fieldLabelRow}>
              <Text style={styles.fieldLabel}>📅 FROM</Text>
              <Text style={[styles.fieldStatus, extractFromDate && styles.fieldStatusValid]}>{extractFromDate || 'DD/MM/YYYY'}</Text>
            </View>
            <TextInput style={[styles.input, extractFromDate && styles.inputValid]} placeholder="01/03/2026" placeholderTextColor="#666" value={extractFromDate} onChangeText={setExtractFromDate} maxLength={10} />
            <View style={styles.fieldLabelRow}>
              <Text style={styles.fieldLabel}>📅 TO</Text>
              <Text style={[styles.fieldStatus, extractToDate && styles.fieldStatusValid]}>{extractToDate || 'DD/MM/YYYY'}</Text>
            </View>
            <TextInput style={[styles.input, extractToDate && styles.inputValid]} placeholder="31/03/2026" placeholderTextColor="#666" value={extractToDate} onChangeText={setExtractToDate} maxLength={10} />
            <TouchableOpacity style={[styles.primaryButton, isExtracting && { opacity: 0.6 }]} onPress={handleScrapeRoster} disabled={isExtracting}>
              <Text style={styles.primaryButtonText}>{isExtracting ? '⏳ EXTRACTING...' : '📋 EXTRACT FLIGHTS'}</Text>
              <Text style={styles.primaryButtonSubtext}>{isExtracting ? 'SCANNING CALENDAR' : 'FROM CAE CREW ACCESS'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.debugButton} onPress={resetToCrewAI}>
              <Text style={styles.debugButtonText}>← back</Text>
            </TouchableOpacity>
          </>
        );

      case 'login':
        return (
          <>
            <View style={styles.header}>
              <Text style={styles.title}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={styles.statusRow}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>EGCA UPLINK</Text>
              </View>
              <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                <Text style={styles.logoutButtonText}>🚪 LOGOUT</Text>
              </TouchableOpacity>
            </View>
            {flightQueue.length > 0 && (
              <View style={styles.successBanner}>
                <Text style={styles.successBannerText}>✅ {flightQueue.length} FLIGHTS LOADED</Text>
                <Text style={styles.successBannerSubtext}>Log in to start filling</Text>
              </View>
            )}
            <View style={styles.fieldLabelRow}>
              <Text style={styles.fieldLabel}>🔑 PILOT ID</Text>
              <Text style={[styles.fieldStatus, egcaId && styles.fieldStatusValid]}>{egcaId ? '✓' : 'REQUIRED'}</Text>
            </View>
            <TextInput style={[styles.input, egcaId && styles.inputValid]} placeholder="EGCA Pilot ID" placeholderTextColor="#666" value={egcaId} onChangeText={setEgcaId} autoCapitalize="characters" />
            <View style={styles.fieldLabelRow}>
              <Text style={styles.fieldLabel}>🛡️ PASSWORD</Text>
              <Text style={[styles.fieldStatus, password && styles.fieldStatusValid]}>{password ? '✓' : 'REQUIRED'}</Text>
            </View>
            <TextInput style={[styles.input, password && styles.inputValid]} placeholder="Password" placeholderTextColor="#666" value={password} onChangeText={setPassword} secureTextEntry />
            <View style={styles.fieldLabelRow}>
              <Text style={styles.fieldLabel}>🎯 CAPTCHA</Text>
              <Text style={[styles.fieldStatus, captchaImg && styles.fieldStatusValid]}>{captchaImg ? '✓' : 'LOADING...'}</Text>
            </View>
            <View style={styles.captchaContainer}>
              <View style={styles.captchaBox}>
                {captchaImg && <Image source={{ uri: captchaImg }} style={styles.captchaImage} resizeMode="contain" />}
              </View>
              <TouchableOpacity onPress={handleRefreshCaptcha} style={styles.refreshBtn}>
                <Text style={styles.refreshBtnText}>🔄</Text>
              </TouchableOpacity>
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
            <TouchableOpacity style={styles.secondaryButton} onPress={() => setCredModalVisible(true)}>
              <Text style={styles.secondaryButtonText}>💾 SAVE CREDENTIALS</Text>
            </TouchableOpacity>
            {loginError && <View style={styles.errorBanner}><Text style={styles.errorBannerText}>⚠️ {loginError}</Text></View>}
            <TouchableOpacity style={styles.debugButton} onPress={() => { setPhase('logbook'); setWebViewSource({ uri: 'https://www.dgca.gov.in/digigov-portal/web?requestType=ApplicationRH&actionVal=checkLogin#a90000603' }); }}>
              <Text style={styles.debugButtonText}>🧪 debug: jump to logbook</Text>
            </TouchableOpacity>
            <Modal visible={credModalVisible} transparent animationType="slide" onRequestClose={() => setCredModalVisible(false)}>
              <View style={styles.modalOverlay}><View style={styles.modalContent}><Text style={styles.modalTitle}>Save Credentials</Text><Text style={styles.modalMessage}>Store your EGCA credentials securely on this device.</Text><View style={styles.modalButtonRow}><TouchableOpacity style={styles.modalButton} onPress={saveCredentials}><Text style={styles.modalButtonText}>Save</Text></TouchableOpacity><TouchableOpacity style={[styles.modalButton, styles.modalButtonCancel]} onPress={() => setCredModalVisible(false)}><Text style={styles.modalButtonText}>Cancel</Text></TouchableOpacity></View></View></View>
            </Modal>
          </>
        );

      case 'otp':
        return (
          <>
            <View style={styles.header}>
              <Text style={styles.title}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, { backgroundColor: '#f59e0b' }]} />
                <Text style={styles.statusText}>TWO-FACTOR AUTH</Text>
              </View>
              <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                <Text style={styles.logoutButtonText}>🚪 LOGOUT</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.otpContainer}>
              <Text style={styles.otpLabel}>ENTER VERIFICATION CODE</Text>
              <TextInput style={styles.otpInput} placeholder="000000" placeholderTextColor="#666" value={otpValue} onChangeText={(text) => { const digits = text.replace(/[^0-9]/g, '').slice(0, 6); setOtpValue(digits); if (digits.length === 6) setTimeout(() => inject(`if(window.__disha_submitOtp) window.__disha_submitOtp(${JSON.stringify(digits)});`), 300); }} keyboardType="numeric" maxLength={6} autoFocus />
              <Text style={[styles.otpHint, otpValue.length === 6 && styles.otpHintSuccess]}>{otpValue.length === 6 ? '✓ AUTO-SUBMITTING...' : `${otpValue.length}/6 DIGITS`}</Text>
              <TouchableOpacity style={styles.otpButton} onPress={handleOtpSubmit}><Text style={styles.otpButtonText}>VERIFY & CONTINUE</Text></TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.debugButton} onPress={() => setPhase('login')}><Text style={styles.debugButtonText}>← back to login</Text></TouchableOpacity>
          </>
        );

      case 'dashboard':
        return (
          <>
            <View style={styles.brandRow}>
              <Text style={styles.brand}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={[styles.pill, { borderColor: 'rgba(56,189,248,0.3)' }]}><View style={[styles.dot, { backgroundColor: '#38bdf8' }]} /><Text style={[styles.pillText, { color: '#38bdf8' }]}>NAVIGATING</Text></View>
              <TouchableOpacity style={styles.logoutIconSmall} onPress={handleLogout}><Text style={styles.logoutIconText}>🚪</Text></TouchableOpacity>
            </View>
            <Text style={styles.telemetry}>PILOT: <Text style={styles.accent}>{egcaId || 'AIX_PILOT'}</Text></Text>
            {flightQueue.length > 0 && <Text style={styles.successText}>✅ {flightQueue.length} FLIGHTS READY</Text>}
            <Text style={styles.navStatus}>⏳ Auto-navigating to E-Log Book...</Text>
          </>
        );

      case 'selection':
        return (
          <>
            <View style={styles.brandRow}>
              <Text style={styles.brand}>DISHA<Text style={styles.accent}>AI</Text></Text>
              <View style={styles.pill}><View style={[styles.dot, { backgroundColor: '#10b981' }]} /><Text style={styles.pillText}>SELECTION_READY</Text></View>
              <TouchableOpacity style={styles.logoutIconSmall} onPress={handleLogout}><Text style={styles.logoutIconText}>🚪</Text></TouchableOpacity>
            </View>
            <Text style={styles.selectionText}>EGCA SELECTION PAGE LOADED</Text>
            <TouchableOpacity style={styles.authorizeBtn} onPress={handleAuthorizeJump}><Text style={styles.authorizeBtnText}>⚡ FILL E-LOG BOOK</Text><Text style={styles.authorizeBtnSubtext}>SCHEDULED · CURRENT ENTRY · AUTO-SELECT</Text></TouchableOpacity>
            <View style={styles.infoBox}><Text style={styles.infoBoxTitle}>AUTO-SELECTING:</Text><Text style={styles.infoBoxText}>✓ Scheduled / Non-Scheduled</Text><Text style={styles.infoBoxText}>✓ Current Entry</Text><Text style={styles.infoBoxText}>✓ Next → Logbook Form</Text></View>
            <TouchableOpacity style={styles.debugBtn} onPress={() => { setPhase('logbook'); setTimeout(() => inject(AUTOMATION_JS), 3000); }}><Text style={styles.debugBtnText}>⚙ FORCE SKIP TO LOGBOOK</Text></TouchableOpacity>
          </>
        );

      case 'logbook':
        return (
          <>
            <View style={styles.logbookHeader}>
              <View><Text style={styles.brandText}>DISHA<Text style={styles.brandAccent}>AI</Text></Text>
                <View style={styles.statusPills}>
                  <View style={[styles.statusPill, styles.logbookPill]}><Text style={styles.pillText}>LOGBOOK</Text></View>
                  <View style={[styles.statusPill, styles.elitePill]}><Text style={styles.pillText}>ELITE</Text></View>
                  {directManualMode && <View style={[styles.statusPill, styles.manualModePill]}><Text style={styles.pillText}>✏️ MANUAL</Text></View>}
                </View>
              </View>
              <TouchableOpacity style={styles.logoutIconSmall} onPress={handleLogout}><Text style={styles.logoutIconText}>🚪</Text></TouchableOpacity>
              <TouchableOpacity style={styles.hudToggleBtn} onPress={() => setHudExpanded(!hudExpanded)}><Text style={styles.hudToggleBtnText}>{hudExpanded ? '▼' : '▲'}</Text></TouchableOpacity>
            </View>

            {flightQueue.length > 0 && (
              <View style={styles.progressBarContainer}>
                <View style={styles.progressBarLabel}><Text style={styles.progressBarText}>BATCH PROGRESS</Text><Text style={styles.progressBarPercent}>{selectedFlightIndex >= 0 ? selectedFlightIndex + 1 : 0}/{flightQueue.length} · {batchProgress}%</Text></View>
                <View style={styles.progressBarTrack}><View style={[styles.progressBarFill, { width: `${batchProgress}%`, backgroundColor: batchProgress === 100 ? '#10b981' : '#38bdf8' }]} /></View>
              </View>
            )}

            <View style={styles.flightQueueSection}>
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
              <View style={styles.csbPill}><Text style={styles.csbLabel}>CO-PILOT</Text><Text style={[styles.csbValue, { color: logbookStatus.copilot !== '—' ? '#10b981' : '#f59e0b' }]}>{logbookStatus.copilot !== '—' ? logbookStatus.copilot : 'Select'}</Text></View>
              <TouchableOpacity onPress={() => { inject('if(window.__disha_broadcast) window.__disha_broadcast();'); inject('if(window.__disha_autoFTO) window.__disha_autoFTO();'); }} style={styles.syncBtn}><Text style={styles.syncBtnText}>↺ SYNC</Text></TouchableOpacity>
            </View>

            {currentFlight && (
              <View style={styles.hudDropdownsSection}>
                <Text style={styles.sectionTitle}>QUICK SELECT</Text>
                <View style={styles.stepSection}><Text style={styles.stepTitle}>🛩️ AIRCRAFT REGISTRATION</Text>
                  {registrationStep.options.length > 0 ? (
                    <ScrollView style={styles.regDropdown} nestedScrollEnabled>
                      {registrationStep.options.map((opt, i) => (<TouchableOpacity key={i} style={[styles.regOption, registrationStep.value === (opt.value || opt) && styles.regOptionSelected]} onPress={() => handleRegistrationSelect(opt.value || opt)}><Text style={styles.regOptionText}>{opt.text || opt}</Text>{registrationStep.value === (opt.value || opt) && <Text style={{ color: '#10b981' }}>✓</Text>}</TouchableOpacity>))}
                    </ScrollView>
                  ) : (<View style={styles.regDropdownPlaceholder}><Text style={styles.placeholderText}>⏳ Loading registration options...</Text></View>)}
                  {registrationStep.value && <Text style={styles.selectionSuccess}>✓ SELECTED: {registrationStep.value}</Text>}
                </View>
                <View style={styles.stepSection}><Text style={styles.stepTitle}>PILOT IN COMMAND</Text>
                  <TouchableOpacity style={[styles.picToggle, picStep.checked && styles.picToggleSelected]} onPress={handlePicToggle}><Text style={styles.picToggleText}>PIC: {picStep.checked ? '✅ YES' : '❌ NO'}</Text></TouchableOpacity>
                </View>
                {picStep.checked && <View style={styles.stepSection}><Text style={styles.stepTitle}>👨‍✈️ STUDENT / CO-PILOT</Text>
                  <TextInput style={styles.copilotInput} placeholder="🔍 Type pilot name (2+ chars)…" placeholderTextColor="#64748b" value={copilotStep.searchQuery} onChangeText={handleCopilotSearch} />
                  {copilotFeedback.message ? (
                    <View style={[styles.copilotFeedback, copilotFeedback.selected ? styles.copilotFeedbackSuccess : copilotFeedback.searching ? styles.copilotFeedbackSearching : styles.copilotFeedbackInfo]}>
                      <Text style={styles.copilotFeedbackText}>{copilotFeedback.message}</Text>
                    </View>
                  ) : null}
                  {copilotStep.options.length > 0 ? (
                    <ScrollView style={styles.copilotOptions} nestedScrollEnabled>
                      {copilotStep.options.map((opt, i) => (<TouchableOpacity key={i} style={[styles.copilotOption, copilotStep.value === (opt.v || opt) && styles.copilotOptionSelected]} onPress={() => handleCopilotSelect(opt.v || opt, opt.t || opt)}><Text style={styles.copilotOptionText}>{opt.t || opt}</Text>{copilotStep.value === (opt.v || opt) && <Text style={{ color: '#10b981' }}>✓</Text>}</TouchableOpacity>))}
                    </ScrollView>
                  ) : copilotStep.searchQuery.length >= 2 && !copilotFeedback.message ? (<View style={styles.copilotPlaceholder}><Text style={styles.placeholderText}>⏳ Searching EGCA...</Text></View>) : null}
                  {copilotStep.value && <Text style={styles.selectionSuccess}>✓ SELECTED: {copilotStep.value}</Text>}
                </View>}
              </View>
            )}

            <View style={styles.manualEntrySection}>
              <View style={styles.manualHeader}><Text style={styles.sectionTitle}>✏️ MANUAL OVERRIDE</Text>
                <TouchableOpacity style={[styles.modeToggleBtn, manualEntryMode && styles.modeToggleActive]} onPress={() => setManualEntryMode(!manualEntryMode)}><Text style={styles.modeToggleText}>{manualEntryMode ? '🔧 MANUAL MODE' : '🤖 AUTO MODE'}</Text></TouchableOpacity>
              </View>
              {manualEntryMode && (
                <>
                  <TouchableOpacity style={styles.newManualBtn} onPress={createBlankManualEntry}><Text style={styles.newManualBtnText}>➕ CREATE NEW MANUAL ENTRY</Text><Text style={styles.newManualBtnSubtext}>Start a blank entry from scratch</Text></TouchableOpacity>
                  <View style={styles.manualInputGroup}><Text style={styles.manualLabel}>✈️ FLIGHT NO</Text><TextInput style={styles.manualInput} value={formData.flightNumber || currentFlight?.flightNumber || ''} onChangeText={(text) => updateFormField('flightNumber', text)} placeholder="e.g., IX1234" placeholderTextColor="#64748b" /></View>
                  <View style={styles.manualInputGroup}><Text style={styles.manualLabel}>📅 DATE</Text><TextInput style={styles.manualInput} value={formData.date || currentFlight?.date || ''} onChangeText={(text) => updateFormField('date', text)} placeholder="DD/MM/YYYY" placeholderTextColor="#64748b" /></View>
                  <View style={styles.manualRow}><View style={[styles.manualInputGroup, { flex: 2 }]}><Text style={styles.manualLabel}>🛫 FROM</Text><TextInput style={styles.manualInput} value={formData.departure || currentFlight?.departure || ''} onChangeText={(text) => updateFormField('departure', text.toUpperCase())} placeholder="DEL" placeholderTextColor="#64748b" /></View><View style={[styles.manualInputGroup, { flex: 1 }]}><Text style={styles.manualLabel}>⏰ DEP</Text><TextInput style={[styles.manualInput, { textAlign: 'center' }]} value={formData.depTime || currentFlight?.depTime || ''} onChangeText={(text) => updateFormField('depTime', text)} placeholder="HH:MM" placeholderTextColor="#64748b" /></View></View>
                  <View style={styles.manualRow}><View style={[styles.manualInputGroup, { flex: 2 }]}><Text style={styles.manualLabel}>🛬 TO</Text><TextInput style={styles.manualInput} value={formData.arrival || currentFlight?.arrival || ''} onChangeText={(text) => updateFormField('arrival', text.toUpperCase())} placeholder="BOM" placeholderTextColor="#64748b" /></View><View style={[styles.manualInputGroup, { flex: 1 }]}><Text style={styles.manualLabel}>⏰ ARR</Text><TextInput style={[styles.manualInput, { textAlign: 'center' }]} value={formData.arrTime || currentFlight?.arrTime || ''} onChangeText={(text) => updateFormField('arrTime', text)} placeholder="HH:MM" placeholderTextColor="#64748b" /></View></View>
                  <View style={styles.manualRow}><View style={[styles.manualInputGroup, { flex: 1 }]}><Text style={styles.manualLabel}>🛬 LANDINGS</Text><TextInput style={[styles.manualInput, { textAlign: 'center' }]} value={String(formData.landings || '1')} onChangeText={(text) => updateFormField('landings', text.replace(/[^0-9]/g, '').slice(0, 2) || '1')} keyboardType="numeric" placeholder="1" placeholderTextColor="#64748b" /></View><View style={[styles.manualInputGroup, { flex: 2 }]}><Text style={styles.manualLabel}>🌞/🌙 FLIGHT TIME</Text><View style={styles.timeTypeRow}>{['day', 'night', 'both'].map(type => (<TouchableOpacity key={type} style={[styles.timeTypeBtn, formData.flightTimeType === type && styles.timeTypeActive]} onPress={() => updateFormField('flightTimeType', type)}><Text style={styles.timeTypeText}>{type.toUpperCase()}</Text></TouchableOpacity>))}</View></View></View>
                  <View style={styles.manualActionRow}><TouchableOpacity style={[styles.manualFillButton, styles.resetButton]} onPress={resetManualForm}><Text style={styles.manualFillButtonText}>🗑️ RESET</Text></TouchableOpacity><TouchableOpacity style={[styles.manualFillButton, styles.fillButton]} onPress={handleManualFill}><Text style={styles.manualFillButtonText}>✈️ FILL & ADD</Text></TouchableOpacity></View>
                </>
              )}
            </View>

            <View style={styles.actionButtons}>
              <TouchableOpacity style={[styles.actionButton, styles.newManualActionBtn]} onPress={createBlankManualEntry}><Text style={styles.actionButtonText}>➕ NEW</Text><Text style={[styles.actionButtonText, { fontSize: 9 }]}>MANUAL</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.actionButton, styles.fillAddBtn]} onPress={() => { if (!currentFlight) { Alert.alert('No flight', 'Select a flight or tap NEW MANUAL'); return; } setIsProcessing(true); inject(`(async () => { if(window.__disha_fillFlight) await window.__disha_fillFlight(${JSON.stringify(currentFlight)}); await new Promise(r => setTimeout(r, 800)); if(window.__disha_addEntry) await window.__disha_addEntry(); })();`); }}><Text style={styles.actionButtonText}>⚡ FILL</Text><Text style={styles.actionButtonText}>& ADD</Text></TouchableOpacity>
              <TouchableOpacity style={styles.actionButton} onPress={() => { if (flightQueue.length === 0) Alert.alert('No Flights', 'Extract from CrewAI first'); else inject(`if(window.__disha_startBatch) window.__disha_startBatch(${JSON.stringify(flightQueue)});`); }}><Text style={styles.actionButtonText}>BATCH</Text></TouchableOpacity>
              <TouchableOpacity style={styles.actionButton} onPress={handleAddEntry}><Text style={styles.actionButtonText}>ADD</Text><Text style={styles.actionButtonText}>ENTRY</Text></TouchableOpacity>
            </View>

            {reviewPanelOpen && snapshotFields.length > 0 && (
              <>
                <View style={styles.reviewCard}><Text style={styles.reviewTitle}>✅ ENTRY READY</Text>
                  <View style={styles.reviewRow}><View style={styles.reviewCell}><Text style={styles.reviewLabel}>REG</Text><Text style={styles.reviewValue}>{snapshotFields.find(f => f.l === 'Registration')?.v || '—'}</Text></View><View style={styles.reviewCell}><Text style={styles.reviewLabel}>FLT</Text><Text style={styles.reviewValue}>{currentFlight?.flightNumber || '—'}</Text></View></View>
                  <View style={styles.reviewRow}><View style={styles.reviewCell}><Text style={styles.reviewLabel}>FROM</Text><Text style={styles.reviewValueLarge}>{currentFlight?.departure || '—'}</Text></View><Text style={styles.reviewArrow}>→</Text><View style={styles.reviewCell}><Text style={styles.reviewLabel}>TO</Text><Text style={styles.reviewValueLarge}>{currentFlight?.arrival || '—'}</Text></View></View>
                  <View style={styles.reviewRow}><View style={styles.reviewCell}><Text style={styles.reviewLabel}>DEP</Text><Text style={styles.reviewValue}>{snapshotFields.find(f => f.l === 'Departure Time')?.v || currentFlight?.depTime || '—'}</Text></View><View style={styles.reviewCell}><Text style={styles.reviewLabel}>ARR</Text><Text style={styles.reviewValue}>{snapshotFields.find(f => f.l === 'Arrival Time')?.v || currentFlight?.arrTime || '—'}</Text></View><View style={styles.reviewCell}><Text style={styles.reviewLabel}>DUR</Text><Text style={styles.reviewValue}>{calcDur(currentFlight?.depTime, currentFlight?.arrTime)}</Text></View></View>
                  <View style={styles.reviewFooter}><Text style={styles.reviewFooterText}>🔐 VERIFIER: {snapshotFields.find(f => f.l === 'Verifier Name')?.v || 'Santhosh Sivan'}</Text></View>
                </View>
                <View style={styles.reviewActions}><TouchableOpacity style={styles.reviewSubmitBtn} onPress={handleSubmitToEGCA}><Text style={styles.reviewSubmitBtnText}>SUBMIT</Text></TouchableOpacity><TouchableOpacity style={styles.reviewCancelBtn} onPress={() => setReviewPanelOpen(false)}><Text style={styles.reviewCancelBtnText}>CANCEL</Text></TouchableOpacity></View>
              </>
            )}

            {!reviewPanelOpen && <View style={styles.instructionBox}><Text style={styles.instructionText}>Ready for flight processing</Text></View>}
            <View style={styles.debugButtons}><TouchableOpacity style={styles.debugButton} onPress={() => inject('if(window.__disha_autoFTO) window.__disha_autoFTO();')}><Text style={styles.debugButtonText}>AUTO-SELECT FTO</Text></TouchableOpacity></View>
          </>
        );

      default: return null;
    }
  };

 return (
  <SafeAreaView style={styles.safeArea}>
    <StatusBar barStyle="light-content" backgroundColor="#020617" />
    
    {/* HUD SECTION: 70% Default */}
    <View style={[
      styles.hud, 
      // Only swap to 30% if the user manually collapses it during logbook phase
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

    {/* EGCA SECTION: 30% Default */}
    <View style={[
      styles.engineRoom, 
      // Only expand to 70% if the HUD is collapsed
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
  
  // Set base ratios here
  hud: { 
    flex: 0.70, // Your UI is now the boss
    backgroundColor: '#020617' 
  },
  engineRoom: { 
    flex: 0.30  // EGCA is now the secondary view
  },

  // UI Improvements for the larger 70% view:
  flightQueueScroll: { 
    maxHeight: 350, // Increased from 200 to see more flights at once
    borderWidth: 1, 
    borderColor: '#1e293b', 
    borderRadius: 10 
  },
  hudContent: { 
    paddingHorizontal: 20, 
    paddingTop: 16, 
    paddingBottom: 40 // Added padding for better scrolling
  },

  // Header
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

  // Cards
  infoCard: { backgroundColor: 'rgba(56,189,248,0.08)', borderRadius: 12, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: 'rgba(56,189,248,0.2)' },
  infoCardCompact: { backgroundColor: 'rgba(16,185,129,0.06)', borderRadius: 10, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(16,185,129,0.2)' },
  infoCardTitle: { color: '#38bdf8', fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginBottom: 6 },
  infoCardText: { color: '#94a3b8', fontSize: 11, lineHeight: 16 },
  ssoCard: { backgroundColor: 'rgba(245,158,11,0.1)', borderRadius: 14, padding: 20, alignItems: 'center', marginBottom: 16, borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)' },
  ssoCardTitle: { color: '#f59e0b', fontSize: 13, fontWeight: '800', marginTop: 12, marginBottom: 8 },
  ssoCardText: { color: '#94a3b8', fontSize: 11, textAlign: 'center', marginBottom: 8 },
  ssoCardHint: { color: '#64748b', fontSize: 10, textAlign: 'center' },

  // Form
  fieldLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, marginTop: 8 },
  fieldLabel: { fontSize: 11, color: '#8899aa', fontWeight: '600', letterSpacing: 1 },
  fieldStatus: { fontSize: 10, color: '#666', fontWeight: '500' },
  fieldStatusValid: { color: '#10b981' },
  input: { backgroundColor: '#0f1419', color: '#e6f1ff', borderRadius: 10, padding: 12, fontSize: 14, borderWidth: 1, borderColor: 'rgba(56,189,248,0.2)', marginBottom: 4 },
  inputValid: { borderColor: 'rgba(16,185,129,0.5)', backgroundColor: 'rgba(16,185,129,0.05)' },

  // Buttons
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

  // Captcha
  captchaContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, backgroundColor: '#1e293b', padding: 8, borderRadius: 10, borderWidth: 1, borderColor: '#334155' },
  captchaBox: { flex: 1, height: 48, backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden', marginRight: 12 },
  captchaImage: { width: '100%', height: '100%', borderRadius: 6 },
  refreshBtn: { padding: 10, backgroundColor: '#2d3a4e', borderRadius: 8, borderWidth: 1, borderColor: '#3a4a62' },
  refreshBtnText: { fontSize: 18, color: '#e6f1ff' },

  // Crew Access & Direct Manual
  crewAccessBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(56,189,248,0.1)', borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(56,189,248,0.3)' },
  crewAccessBtnText: { color: '#38bdf8', fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 2 },
  crewAccessBtnSubtext: { color: '#64748b', fontSize: 9 },
  directManualBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(124,58,237,0.15)', borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(124,58,237,0.4)' },
  directManualBtnText: { color: '#a78bfa', fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 2 },
  directManualBtnSubtext: { color: '#64748b', fontSize: 9 },

  // Success/Error Banners
  successBanner: { backgroundColor: 'rgba(16,185,129,0.1)', borderRadius: 10, padding: 10, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(16,185,129,0.3)', alignItems: 'center' },
  successBannerText: { color: '#10b981', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  successBannerSubtext: { color: '#94a3b8', fontSize: 9, marginTop: 2 },
  errorBanner: { backgroundColor: 'rgba(153,27,27,0.35)', borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(248,113,113,0.3)' },
  errorBannerText: { color: '#fca5a5', fontSize: 11, fontWeight: '700', textAlign: 'center' },
  successText: { color: '#10b981', fontSize: 10, fontWeight: '700', marginBottom: 8, textAlign: 'center' },

  // OTP
  otpContainer: { paddingHorizontal: 16, paddingVertical: 16 },
  otpLabel: { fontSize: 14, fontWeight: '600', color: '#00d4ff', textAlign: 'center', marginBottom: 16 },
  otpInput: { backgroundColor: '#0f1419', color: '#e6f1ff', borderRadius: 12, padding: 16, fontSize: 24, textAlign: 'center', letterSpacing: 8, borderWidth: 1, borderColor: '#2a3f5f' },
  otpHint: { color: '#64748b', fontSize: 10, textAlign: 'center', marginTop: 8, fontWeight: '700' },
  otpHintSuccess: { color: '#10b981' },
  otpButton: { backgroundColor: '#0369a1', borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  otpButtonText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },

  // Dashboard/Selection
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

  // Logbook Header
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

  // Progress Bar
  progressBarContainer: { paddingHorizontal: 16, marginBottom: 8 },
  progressBarLabel: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  progressBarText: { color: '#64748b', fontSize: 9, letterSpacing: 1 },
  progressBarPercent: { color: '#38bdf8', fontSize: 9, fontWeight: '800' },
  progressBarTrack: { height: 4, backgroundColor: 'rgba(56,189,248,0.1)', borderRadius: 2, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 2 },

  // Flight Queue
  flightQueueSection: { marginBottom: 12, paddingHorizontal: 16 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: '#00d4ff', letterSpacing: 1 },
  sectionCount: { color: '#64748b', fontSize: 10, fontWeight: '600' },
  flightQueueScroll: { maxHeight: 200, borderWidth: 1, borderColor: '#1e293b', borderRadius: 10 },
  emptyQueue: { alignItems: 'center', paddingVertical: 30 },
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

  // Flight Strip
  flightStrip: { flexDirection: 'row', backgroundColor: '#1a1a2e', borderRadius: 10, padding: 10, marginBottom: 12, marginHorizontal: 16, borderWidth: 1, borderColor: '#2a2a3e' },
  stripCell: { flex: 1, alignItems: 'center' },
  stripLabel: { fontSize: 8, color: '#8899aa', marginBottom: 2 },
  stripValue: { fontSize: 10, fontWeight: 'bold', color: '#e6f1ff' },

  // Status Bar
  compactStatusBar: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, paddingHorizontal: 16, alignItems: 'center' },
  csbPill: { flex: 1, backgroundColor: '#0f172a', borderWidth: 1, borderColor: 'rgba(56,189,248,0.12)', borderRadius: 10, padding: 8, marginHorizontal: 2 },
  csbLabel: { fontSize: 7, color: '#334155', letterSpacing: 1.5, fontWeight: '800', marginBottom: 2 },
  csbValue: { fontSize: 9, fontWeight: '700', color: '#10b981' },
  syncBtn: { backgroundColor: 'rgba(56,189,248,0.1)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, borderWidth: 1, borderColor: 'rgba(56,189,248,0.2)' },
  syncBtnText: { color: '#38bdf8', fontSize: 9, fontWeight: '800' },

  // HUD Dropdowns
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

  // Manual Entry Section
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
  fillButton: { backgroundColor: '#7c3aed', borderColor: '#6d28d9' },
  resetButton: { backgroundColor: '#ef4444', borderColor: '#dc2626' },
  manualFillButtonText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 1 },

  // Action Buttons
  actionButtons: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, paddingHorizontal: 16, gap: 6 },
  actionButton: { flex: 1, backgroundColor: '#0369a1', borderRadius: 10, paddingVertical: 8, alignItems: 'center', borderWidth: 1, borderColor: '#047857' },
  actionButtonText: { color: '#fff', fontSize: 9, fontWeight: '700', textAlign: 'center' },
  newManualActionBtn: { backgroundColor: '#a855f7', borderColor: '#c084fc' },
  fillAddBtn: { backgroundColor: '#7c3aed', borderColor: '#6d28d9', flex: 1.2 },

  // Review Panel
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
  reviewActions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 10 },
  reviewSubmitBtn: { backgroundColor: '#10b981', borderRadius: 14, paddingVertical: 14, alignItems: 'center', flex: 1, marginHorizontal: 4, borderWidth: 1, borderColor: '#34d399', shadowColor: '#10b981', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4 },
  reviewSubmitBtnText: { color: '#fff', fontSize: 14, fontWeight: '800', letterSpacing: 1 },
  reviewCancelBtn: { backgroundColor: '#1f2937', borderRadius: 14, paddingVertical: 14, alignItems: 'center', flex: 1, marginHorizontal: 4, borderWidth: 1, borderColor: '#374151' },
  reviewCancelBtnText: { color: '#9ca3af', fontSize: 14, fontWeight: '600' },
  instructionBox: { backgroundColor: '#1a1a2e', borderRadius: 10, padding: 12, marginHorizontal: 16, marginBottom: 10, alignItems: 'center', borderWidth: 1, borderColor: '#2a2a3e' },
  instructionText: { fontSize: 10, color: '#8899aa', fontStyle: 'italic' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(10,10,10,0.9)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: '#1a1a2e', borderRadius: 16, padding: 20, width: '85%', borderWidth: 1, borderColor: '#2a2a3e' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#00d4ff', marginBottom: 12, textAlign: 'center' },
  modalMessage: { color: '#ccc', marginBottom: 20, textAlign: 'center', fontSize: 12 },
  modalButtonRow: { flexDirection: 'row' },
  modalButton: { backgroundColor: '#0066cc', borderRadius: 10, padding: 12, flex: 1, marginHorizontal: 4, alignItems: 'center' },
  modalButtonCancel: { backgroundColor: '#1a3a52' },
  modalButtonText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
});