/**
 * Project REWIND · the wall backend. Links the four group laptops and the wall.
 * 1. Open a Google Sheet → Extensions → Apps Script → paste this file.
 * 2. Deploy → New deployment → Web app → Execute as: Me · Who has access: Anyone → Deploy.
 * 3. Copy the URL that ends in /exec into CONFIG.ENDPOINT at the top of rewind.js.
 * Kinds: submit (a group's answers), alert (the flash-forward), open (lecturer opens the wall), reset (new session).
 */
const SHEET = 'rewind_wall_v3';
function sh_(){ var ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName(SHEET);
  if (!s){ s = ss.insertSheet(SHEET); s.appendRow(['ts','id','team','kind','text']); } return s; }
function out_(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doPost(e){
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try{
    var d = JSON.parse((e.postData && e.postData.contents) || '{}');
    var k = ['submit','alert','open','reset'].indexOf(d.kind) >= 0 ? d.kind : '';
    var t = parseInt(d.team, 10) || 0, id = String(d.id || '').slice(0, 40);
    var x = String(d.text || '').replace(/[<>]/g, '').slice(0, 4000);
    if (k && id && (k !== 'submit' || (t >= 1 && t <= 4 && x))) sh_().appendRow([Number(d.ts) || Date.now(), id, t, k, x]);
    return out_({ok: true});
  } finally { lock.releaseLock(); }
}
function doGet(){
  var s = sh_(), n = s.getLastRow(), rows = n > 1 ? s.getRange(Math.max(2, n - 300), 1, Math.min(n - 1, 300), 5).getValues() : [];
  return out_({posts: rows.map(function(r){ return {ts: r[0], id: r[1], team: r[2], kind: r[3], text: r[4]}; })});
}
