/**
 * ড্রপশিপ অর্ডার জমার পর Google Apps Script-এ পাঠায়।
 * Apps Script নিজে Google Sheet-এ সারি যোগ করে এবং Telegram-এ মেসেজ পাঠায়।
 * Vercel env: VITE_DS_WEBHOOK_URL = Apps Script-এর /exec লিংক
 * লিংক না থাকলে বা ব্যর্থ হলেও অর্ডার আগেই জমা হয়ে গেছে, তাই এরর চেপে যাওয়া হয়।
 */
export interface DsOrderPayload {
  partner: string;
  partner_mobile: string;
  customer: string;
  mobile: string;
  address: string;
  note: string;
  items: Array<{ name: string; variant: string; qty: number; sell: number }>;
  subtotal: number;
  delivery: number;
  total: number;
  profit: number;
}

export async function notifyDsOrder(payload: DsOrderPayload): Promise<void> {
  const url = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_DS_WEBHOOK_URL;
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      mode: "no-cors", // Apps Script CORS দেয় না, তাই উত্তর পড়া যায় না। পাঠানোটাই যথেষ্ট
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
  } catch {
    /* non-critical */
  }
}
