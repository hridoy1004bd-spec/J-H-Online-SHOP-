/**
 * J H Online SHOP: ড্রপশিপ অর্ডার → Google Sheet + Telegram
 * ১) নতুন Google Sheet খুলুন > Extensions > Apps Script > এই কোড বসান
 * ২) নিচের TG_TOKEN ও TG_CHAT বদলান (Telegram না চাইলে ফাঁকা রাখুন)
 * ৩) Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone > Deploy
 * ৪) /exec লিংকটা Vercel env VITE_DS_WEBHOOK_URL-এ দিন, তারপর Redeploy
 */
const TG_TOKEN = "";   // BotFather থেকে পাওয়া টোকেন
const TG_CHAT  = "";   // chat id (গ্রুপ হলে মাইনাস চিহ্নসহ)
const SHEET = "DS Orders";
const HEAD = ["Time","Partner","Partner Mobile","Customer","Mobile","Address","Items","Subtotal","Delivery","COD Total","Profit","Note"];

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const items = (d.items || []).map(i => i.name + (i.variant ? " (" + i.variant + ")" : "") + " x" + i.qty + " = " + (i.sell * i.qty)).join(" | ");

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
    if (sh.getLastRow() === 0) sh.appendRow(HEAD);
    sh.appendRow([new Date(), d.partner, d.partner_mobile, d.customer, d.mobile, d.address, items, d.subtotal, d.delivery, d.total, d.profit, d.note || ""]);

    if (TG_TOKEN && TG_CHAT) {
      const text = "🛍 নতুন ড্রপশিপ অর্ডার\n" +
        "ড্রপশিপার: " + d.partner + " (" + d.partner_mobile + ")\n" +
        "কাস্টমার: " + d.customer + " · " + d.mobile + "\nঠিকানা: " + d.address + "\n" +
        (d.items || []).map(i => "• " + i.name + (i.variant ? " (" + i.variant + ")" : "") + " ×" + i.qty + " = ৳" + (i.sell * i.qty)).join("\n") + "\n" +
        "ডেলিভারি ৳" + d.delivery + " | ক্যাশ অন ডেলিভারি ৳" + d.total + "\nড্রপশিপারের লাভ ৳" + d.profit + (d.note ? "\nনোট: " + d.note : "");
      UrlFetchApp.fetch("https://api.telegram.org/bot" + TG_TOKEN + "/sendMessage", {
        method: "post", contentType: "application/json",
        payload: JSON.stringify({ chat_id: TG_CHAT, text: text })
      });
    }
    return ContentService.createTextOutput("ok");
  } catch (err) {
    return ContentService.createTextOutput("error " + err);
  }
}
