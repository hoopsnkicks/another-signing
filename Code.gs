/* One project, two schools. Run setupSchools_ from the editor. */
const SCHOOLS = Object.freeze({
firstphiladelphia: Object.freeze({
  schoolName: 'First Philadelphia Prep Charter',
  htmlFile: 'FirstPhiladelphia',
  spreadsheetId: '11bUGrk1tbgoMVxWmI7zaSuIB3wCZIld70pjlj1QnKYE',
  // School attendance destination in the shared spreadsheet.
  responseSheet: 'First Philadelphia Attendance',
  testSheet: 'First_Philadelphia Test Sign Ins',
  logSheet: 'First_Philadelphia Location Log',
  address: '4300 Tacony St, Philadelphia, PA 19124',
  timezone: 'America/New_York',
  radiusMeters: 250, // Starting point ONLY; verify center and test at the building.
  maxAccuracyMeters: 250,
  testMode: false,
  centerConfirmed: false, // Set true only after verifying the building center.
  latitude: null, // Copy verified latitude here after running setup.
  longitude: null, // Copy verified longitude here after running setup.
  homeLatitude: null,
  homeLongitude: null,
  maxDailyCodeRequests: 50,
  maxDailyCheckIns: 50,
  // Paste the web app's /exec link here, in the form
  // https://script.google.com/macros/s/XXXX/exec  (no "/a/macros/brettdassociates.com").
  // If left blank, the script works it out automatically.
  webAppUrl: ''
}),
globalleadership: Object.freeze({
  schoolName: 'Global Leadership Academy',
  htmlFile: 'GlobalLeadership',
  spreadsheetId: '11bUGrk1tbgoMVxWmI7zaSuIB3wCZIld70pjlj1QnKYE',
  // School attendance destination in the shared spreadsheet.
  responseSheet: 'Global Leadership Attendance',
  testSheet: 'Global_Leadership Test Sign Ins',
  logSheet: 'Global_Leadership Location Log',
  address: '4601 W Girard Ave, Philadelphia, PA 19131',
  timezone: 'America/New_York',
  radiusMeters: 250, // Starting point ONLY; verify center and test at the building.
  maxAccuracyMeters: 250,
  testMode: false,
  centerConfirmed: false, // Set true only after verifying the building center.
  latitude: null, // Copy verified latitude here after running setup.
  longitude: null, // Copy verified longitude here after running setup.
  homeLatitude: null,
  homeLongitude: null,
  maxDailyCodeRequests: 50,
  maxDailyCheckIns: 50,
  // Paste the web app's /exec link here, in the form
  // https://script.google.com/macros/s/XXXX/exec  (no "/a/macros/brettdassociates.com").
  // If left blank, the script works it out automatically.
  webAppUrl: ''
})
});
const HEADERS = ['Timestamp', 'Email Address', 'Name'];
function school_(id) {
 if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(SCHOOLS,id)) throw new Error('Open the correct school sign-in link.');
 return SCHOOLS[id];
}
function doGet(e) {
 try {
 const id = e && e.parameter && e.parameter.school;
 const cfg = school_(id);
 return HtmlService.createTemplateFromFile(cfg.htmlFile).evaluate().setTitle(cfg.schoolName + ' Staff Sign-In').addMetaTag('viewport','width=device-width, initial-scale=1');
 } catch(err) { return HtmlService.createHtmlOutput('Please open your school-specific sign-in link: ?school=firstphiladelphia or ?school=globalleadership'); }
}
function setupSchools_() {
 Object.keys(SCHOOLS).forEach(id => { console.log(id); setupSchool_(school_(id)); });
}
// Run this from the editor once. Creates ONLY new supporting tabs.
// Existing attendance, tracker, dashboard, and archive are not modified.
function setupSchool_(CFG) {
  const ss = SpreadsheetApp.openById(CFG.spreadsheetId);
  ensureSheet_(ss, CFG.responseSheet, HEADERS);
  ensureSheet_(ss, CFG.testSheet, HEADERS);
  ensureSheet_(ss, CFG.logSheet, ['Timestamp', 'Email Address', 'Mode', 'Distance (m)', 'Accuracy (m)']);
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  const result = Maps.newGeocoder().setRegion('us').geocode(CFG.address);
  if (result.status !== 'OK' || !result.results.length) throw new Error('Address lookup failed. Set verified coordinates manually.');
  const match = result.results[0];
  const loc = match.geometry.location;
  console.log('Suggested address: ' + match.formatted_address);
  console.log('Candidate center (VERIFY building on map): ' + loc.lat + ', ' + loc.lng);
  console.log('https://www.google.com/maps/search/?api=1&query=' + loc.lat + ',' + loc.lng);
  console.log('Copy VERIFIED building-center coordinates into CFG. Review radius, then set centerConfirmed: true.');
  console.log('Attendance writes to: ' + CFG.responseSheet);
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  } else assertHeaders_(sheet, headers);
  return sheet;
}
// Header check ignores case, spacing, and a leading "Work " so a Google Form
// sheet ("Work Email Address") and the app's "Email Address" both pass.
function normHeader_(v) {
  return String(v || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/^work /, '');
}
function assertHeaders_(sheet, headers) {
  if (!sheet) throw new Error('Required sheet is missing.');
  const actual = sheet.getRange(1, 1, 1, headers.length).getDisplayValues()[0];
  if (actual.some((v, i) => normHeader_(v) !== normHeader_(headers[i]))) throw new Error('Unexpected columns in ' + sheet.getName() + '. Ask the administrator to check the setup.');
}
function allowedCenters_(CFG) {
  const centers = [{latitude: CFG.latitude, longitude: CFG.longitude}];
  if (typeof CFG.homeLatitude === 'number' && typeof CFG.homeLongitude === 'number') {
    centers.push({latitude: CFG.homeLatitude, longitude: CFG.homeLongitude});
  }
  return centers;
}
function ready_(CFG) {
  if (!CFG.centerConfirmed || typeof CFG.latitude !== 'number' || typeof CFG.longitude !== 'number' ||
      !Number.isFinite(CFG.latitude) || !Number.isFinite(CFG.longitude) ||
      Math.abs(CFG.latitude) > 90 || Math.abs(CFG.longitude) > 180 ||
      !(CFG.radiusMeters > 0) || !(CFG.maxAccuracyMeters > 0)) {
    throw new Error('Check-in is not ready. The administrator must verify the school location first.');
  }
  if ((CFG.homeLatitude !== null || CFG.homeLongitude !== null) &&
      (typeof CFG.homeLatitude !== 'number' || typeof CFG.homeLongitude !== 'number' ||
       !Number.isFinite(CFG.homeLatitude) || !Number.isFinite(CFG.homeLongitude) ||
       Math.abs(CFG.homeLatitude) > 90 || Math.abs(CFG.homeLongitude) > 180)) {
    throw new Error('Home location coordinates are invalid.');
  }
  if (!PropertiesService.getScriptProperties().getProperty('SECRET')) throw new Error('Run setupSchools_ first.');
}
function email_(input) {
  const email = String(input || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
  return email;
}
function staff_(email, CFG) {
  const sheet = SpreadsheetApp.openById(CFG.spreadsheetId).getSheetByName(CFG.responseSheet);
  if (!sheet || sheet.getLastRow() < 2) return null;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues();
  for (let i = rows.length - 1; i >= 0; i--) {
    const rowEmail = String(rows[i][1]).trim().toLowerCase();
    const rowName = String(rows[i][2]).trim();
    if (rowEmail === email && rowName) {
      return {email: email, name: rowName};
    }
  }
  return null;
}
// Each school's names come from its own entries, not the shared dashboard.
function standardizeName_(ss, name) {
  return null;
}
function digest_(text) {
  const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(text, secret));
}
function distance_(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const a = Math.sin((lat2-lat1)*rad/2)**2 + Math.cos(lat1*rad)*Math.cos(lat2*rad)*Math.sin((lon2-lon1)*rad/2)**2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(Math.min(1,a)), Math.sqrt(Math.max(0,1-a)));
}
function location_(p, CFG) {
  if (!p || ['latitude','longitude','accuracy','timestamp'].some(k => typeof p[k] !== 'number' || !Number.isFinite(p[k]))) throw new Error('A fresh phone location is required.');
  if (Math.abs(p.latitude) > 90 || Math.abs(p.longitude) > 180 || p.accuracy <= 0) throw new Error('Invalid location. Try again.');
  const age = Date.now() - p.timestamp;
  if (age > 90000 || age < -15000) throw new Error('Location is stale or the phone clock is incorrect. Try again with automatic date/time enabled.');
  if (p.accuracy > CFG.maxAccuracyMeters) throw new Error('Location is not accurate enough. Move near a window or entrance and try again.');
  const centers = allowedCenters_(CFG);
  const distance = Math.min.apply(null, centers.map(c => distance_(c.latitude, c.longitude, p.latitude, p.longitude)));
  // Check reported center distance against the boundary (accuracy is capped by maxAccuracyMeters).
  if (distance > CFG.radiusMeters) throw new Error('Your reported location is outside the permitted area, or too close to its boundary to confirm. Move closer to the building center and retry.');
  return {distance: distance, accuracy: p.accuracy};
}
function requestCode(schoolId, emailInput, position) {
  const CFG = school_(schoolId);
  ready_(CFG);
  location_(position, CFG);
  const email = email_(emailInput);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const cache = CacheService.getScriptCache();
    const key = digest_(schoolId + ':' + email);
    const today = Utilities.formatDate(new Date(), CFG.timezone, 'yyyy-MM-dd');
    const dailyKey = 'req:' + today + ':' + key;
    const dailyCount = Number(cache.get(dailyKey) || 0);
    const generic = {message: 'A verification code has been sent. Check your inbox. Contact the office if it does not arrive.', testMode: CFG.testMode};
    if (cache.get('cooldown:' + key)) throw new Error('Please wait one minute before requesting another code.');
    if (CFG.maxDailyCodeRequests && dailyCount >= CFG.maxDailyCodeRequests) throw new Error('Daily verification code limit reached. Contact the office.');
    if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Verification email is temporarily unavailable. Contact the office.');
    // A fresh UUID signed with the private server secret supplies the one-time 4-digit PIN.
    const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    const bytes = Utilities.computeHmacSha256Signature(Utilities.getUuid(), secret);
    const pinNum = (((bytes[0] & 0x7f) << 24) | ((bytes[1] & 0xff) << 16) | ((bytes[2] & 0xff) << 8) | (bytes[3] & 0xff)) % 10000;
    const code = String(pinNum).padStart(4, '0');
    cache.put('otp:' + key, JSON.stringify({hash: digest_(schoolId + ':' + email + ':' + code), expires: Date.now()+600000, tries: 0}), 600);
    cache.put('cooldown:' + key, '1', 60);
    cache.put(dailyKey, String(dailyCount + 1), 21600);
    MailApp.sendEmail(email, 'Your ' + CFG.schoolName + ' sign-in verification code',
      'Your code is: ' + code + '\n\nIt expires in 10 minutes. Enter it on the sign-in page, then allow a fresh location check. Do not share it.\n\n' + (CFG.testMode ? 'This is a TEST. No live attendance will be recorded.' : 'This code alone does not record attendance.'));
    return generic;
  } finally { lock.releaseLock(); }
}
function verifyAndCheckIn(schoolId, emailInput, codeInput, position, nameInput) {
  const CFG = school_(schoolId);
  ready_(CFG);
  const loc = location_(position, CFG);
  const email = email_(emailInput);
  const code = String(codeInput || '').trim().toUpperCase();
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const person = staff_(email, CFG);
    const cache = CacheService.getScriptCache();
    const key = 'otp:' + digest_(schoolId + ':' + email);
    const raw = cache.get(key);
    if (!raw) throw new Error('Code expired or already used. Request a new code.');
    const otp = JSON.parse(raw);
    if (otp.expires < Date.now() || otp.tries >= 5) { cache.remove(key); throw new Error('Code expired. Request a new code.'); }
    if (digest_(schoolId + ':' + email + ':' + code) !== otp.hash) {
      otp.tries += 1;
      cache.put(key, JSON.stringify(otp), Math.max(1, Math.ceil((otp.expires-Date.now())/1000)));
      throw new Error('Code is incorrect. Check your email and try again.');
    }
    const ss = SpreadsheetApp.openById(CFG.spreadsheetId);
    const sheet = ss.getSheetByName(CFG.testMode ? CFG.testSheet : CFG.responseSheet);
    assertHeaders_(sheet, HEADERS);
    const now = new Date();
    const todayStr = Utilities.formatDate(now, CFG.timezone, 'yyyy-MM-dd');
    if (CFG.maxDailyCheckIns && sheet.getLastRow() >= 2) {
      const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
      let todayCount = 0;
      for (let i = 0; i < rows.length; i++) {
        const rowEmail = String(rows[i][1] || '').trim().toLowerCase();
        const rowDate = rows[i][0] instanceof Date ? Utilities.formatDate(rows[i][0], CFG.timezone, 'yyyy-MM-dd') : '';
        if (rowEmail === email && rowDate === todayStr) todayCount++;
      }
      if (todayCount >= CFG.maxDailyCheckIns) throw new Error('Daily sign-in limit reached. Contact the office.');
    }
    const enteredName = String(nameInput || '').trim();
    const previousName = person ? person.name : '';
    const displayName = standardizeName_(ss, enteredName) || standardizeName_(ss, previousName) || enteredName || previousName || email;
    // Treat administrator-entered names as text, never spreadsheet formulas.
    const safeName = /^[=+@-]/.test(displayName) ? "'" + displayName : displayName;
    const safeEmail = /^[=+@-]/.test(email) ? "'" + email : email;
    sheet.getRange(sheet.getLastRow()+1, 1, 1, 3).setValues([[now, safeEmail, safeName]]);
    SpreadsheetApp.flush();
    cache.remove(key);
    // Attendance is authoritative; an auxiliary logging failure must not claim it failed.
    try {
      const log = ss.getSheetByName(CFG.logSheet);
      log.appendRow([now, safeEmail, CFG.testMode ? 'TEST' : 'LIVE', Math.round(loc.distance), Math.round(loc.accuracy)]);
    } catch (err) { console.error('Auxiliary check-in log unavailable.'); }
    return {message: CFG.testMode ? 'Test successful. Your live attendance was not changed.' : 'Signed in successfully at ' + Utilities.formatDate(now, CFG.timezone, 'h:mm a') + '.', testMode: CFG.testMode};
  } finally { lock.releaseLock(); }
}



// GitHub Pages sends a simple text/plain POST, avoiding a CORS preflight.
function doPost(e) {
 let out;
 try {
  const raw=e && e.postData && e.postData.contents;
  if (!raw || raw.length>5000) throw new Error('Invalid request.');
  const body=JSON.parse(raw);
  school_(body.school);
  const a=Array.isArray(body.args)?body.args:[];
  let result;
  if(body.action==='requestCode') result=requestCode(body.school,a[0],a[1]);
  else if(body.action==='verifyAndCheckIn') result=verifyAndCheckIn(body.school,a[0],a[1],a[2],a[3]);
  else throw new Error('Unknown request.');
  out={ok:true,result:result};
 } catch(err) { out={ok:false,error:err.message || 'Request failed.'}; }
 return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
