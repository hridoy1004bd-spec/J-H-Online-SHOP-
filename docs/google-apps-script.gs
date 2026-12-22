/**
 * Google Sheet-এ ড্রপশিপ অর্ডার জমা রাখার Apps Script।
 * ১) Google Sheet খুলুন > Extensions > Apps Script > এই কোড বসান
 * ২) SECRET নিচে বদলান (Supabase secret GSHEET_SECRET-এর সাথে মিল থাকতে হবে)
 * ৩) Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone > Deploy
 * ৪) যে /exec লিংক পাবেন সেটা Supabase secret GSHEET_WEBHOOK_URL-এ দিন
 */
const SECRET = "CHANGE_ME_LONG_RANDOM";
const SHEET = "DS Orders";
const HEAD = ["Time","Order","Status","Partner","Partner Mobile","Partner Code","Customer","Mobile","Address","Items","Subtotal","Delivery","COD Total","Profit","Note"];

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.secret !== SECRET) return ContentService.createTextOutput("forbidden");
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
    if (sh.getLastRow() === 0) sh.appendRow(HEAD);
    sh.appendRow([d.created_at, d.order_no, d.status, d.partner, d.partner_mobile, d.partner_code, d.customer, d.mobile, d.address, d.items, d.subtotal, d.delivery, d.cod_total, d.profit, d.note]);
    return ContentService.createTextOutput("ok");
  } catch (err) {
    return ContentService.createTextOutput("error " + err);
  }
}
