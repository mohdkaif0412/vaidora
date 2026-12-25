/** Paise to rupees: ₹1,189 or ₹118.50 */
export const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);
export const rupees = (paise: number) => (paise / 100).toFixed(2);

export const formatDate = (iso: string, lang = "en", withTime = false) =>
  new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    dateStyle: "medium", ...(withTime && { timeStyle: "short" }), timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
