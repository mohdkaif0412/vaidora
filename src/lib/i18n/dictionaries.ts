import type { Locale } from "./config";
import { shopEn } from "./shop-en";
import { shopHi } from "./shop-hi";

const en = {
  ...shopEn,
  skip: "Skip to content",
  signIn: "Sign in",
  accountLabel: "Account",
  switchTo: "हिन्दी",
  home: {
    title: "Your neighbourhood chemist, one shelf closer.",
    lead: "Order everyday care for home delivery or store pickup. Prescription medicines are checked by a registered pharmacist before they leave the shop.",
    shelves: "What we keep",
    rxTitle: "How prescription orders work",
    steps: [
      ["Send your prescription", "Upload a clear photo or PDF signed by your doctor."],
      ["A pharmacist checks it", "They confirm the medicine, strength, quantity and date."],
      ["Pay and receive", "Pay after approval, or in cash on delivery. If we can't approve it, you pay nothing."],
    ],
    scheduleX: "Schedule X medicines are never sold online. Please visit the store.",
  },
  story: {
    browseAll: "Browse all products", open: "Open the cabinet", openBody: "Everything on our shelves is tracked by batch and expiry date, so nothing past its date can be sold.",
    see: "See this shelf", rxTitle: "Checked by a pharmacist, every time", rxCta: "Upload prescription",
    parcelTitle: "Packed here, delivered nearby", parcelBody: "We pack your order at the store. Choose home delivery, or collect it yourself. Follow each step from your account.", parcelCta: "Check delivery areas",
    visitTitle: "Or just walk in", whatsapp: "Message on WhatsApp", featured: "From the open shelf",
  },
  login: {
    title: "Sign in or create an account",
    lead: "We'll email you a quick way in. There's no password to remember.",
    email: "Email address", phone: "Mobile number", usePhone: "Use mobile number", useEmail: "Use email",
    send: "Send code", sending: "Sending…",
    codeTitle: "Check your messages",
    codeSent: "We wrote to",
    codeHow: "Open the sign-in link in this browser. If the message shows a 6-digit code, enter it here instead.",
    code: "6-digit code", verify: "Sign in", verifying: "Checking…", change: "Use a different address",
    errors: {
      email: "Enter a valid email address, like name@example.com.",
      phone: "Enter a 10-digit Indian mobile number.",
      code: "Enter the 6 digits from the message.",
      link: "That sign-in link has expired, or was opened in a different browser. Please ask for a new one.",
      wrong: "That code is wrong or has expired. Check it, or ask for a new one.",
      limit: "Too many attempts. Please wait 15 minutes and try again.",
      failed: "We couldn't send the code. Please try again in a minute.",
    },
  },
  footer: {
    visit: "Visit", hours: "Hours", contact: "Contact", licence: "Licence details",
    drugLicence: "Drug licence", gstin: "GSTIN", pharmacist: "Registered pharmacist", regNo: "Registration no.",
    placeholder: "Sample details. The store must replace these before launch.", map: "Open in Maps",
    days: { "Mon-Sat": "Mon to Sat", Sun: "Sunday" } as Record<string, string>,
  },
};
export type Dictionary = typeof en;

const hi: Dictionary = {
  ...shopHi,
  skip: "मुख्य सामग्री पर जाएँ",
  signIn: "साइन इन",
  accountLabel: "खाता",
  switchTo: "English",
  home: {
    title: "आपके मोहल्ले का केमिस्ट, अब और पास।",
    lead: "रोज़मर्रा की ज़रूरतें घर मँगाएँ या स्टोर से लें। प्रिस्क्रिप्शन दवाएँ दुकान से निकलने से पहले पंजीकृत फ़ार्मासिस्ट जाँचते हैं।",
    shelves: "हमारे यहाँ क्या मिलता है",
    rxTitle: "प्रिस्क्रिप्शन ऑर्डर कैसे काम करता है",
    steps: [
      ["प्रिस्क्रिप्शन भेजें", "डॉक्टर के हस्ताक्षर वाली साफ़ फ़ोटो या PDF अपलोड करें।"],
      ["फ़ार्मासिस्ट जाँचते हैं", "वे दवा, मात्रा, ताकत और तारीख़ की पुष्टि करते हैं।"],
      ["भुगतान करें और पाएँ", "मंज़ूरी के बाद भुगतान करें, या डिलीवरी पर नकद दें। मंज़ूरी न मिले तो कुछ नहीं देना होगा।"],
    ],
    scheduleX: "शेड्यूल X दवाएँ ऑनलाइन नहीं बेची जातीं। कृपया स्टोर पर आएँ।",
  },
  story: {
    browseAll: "सभी उत्पाद देखें", open: "अलमारी खोलिए", openBody: "हमारी हर चीज़ का बैच और एक्सपायरी दर्ज रहती है, इसलिए तारीख़ निकली चीज़ बिक ही नहीं सकती।",
    see: "यह श्रेणी देखें", rxTitle: "हर बार फ़ार्मासिस्ट की जाँच", rxCta: "प्रिस्क्रिप्शन अपलोड करें",
    parcelTitle: "यहीं पैक, पास में डिलीवरी", parcelBody: "आपका ऑर्डर हम स्टोर पर ही पैक करते हैं। घर मँगाएँ या खुद आकर लें। हर कदम अपने खाते में देखें।", parcelCta: "डिलीवरी की जानकारी",
    visitTitle: "या सीधे चले आइए", whatsapp: "WhatsApp पर संदेश भेजें", featured: "बिना प्रिस्क्रिप्शन वाली चीज़ें",
  },
  login: {
    title: "साइन इन करें या खाता बनाएँ",
    lead: "हम आपको ईमेल से साइन इन का आसान तरीका भेजेंगे। पासवर्ड याद रखने की ज़रूरत नहीं।",
    email: "ईमेल पता", phone: "मोबाइल नंबर", usePhone: "मोबाइल नंबर से", useEmail: "ईमेल से",
    send: "कोड भेजें", sending: "भेज रहे हैं…",
    codeTitle: "अपने संदेश देखें",
    codeSent: "हमने यहाँ संदेश भेजा है:",
    codeHow: "साइन इन लिंक इसी ब्राउज़र में खोलें। संदेश में 6 अंकों का कोड हो तो उसे यहाँ डालें।",
    code: "6 अंकों का कोड", verify: "साइन इन करें", verifying: "जाँच रहे हैं…", change: "दूसरा पता इस्तेमाल करें",
    errors: {
      email: "सही ईमेल पता डालें, जैसे name@example.com।",
      phone: "10 अंकों का भारतीय मोबाइल नंबर डालें।",
      code: "संदेश में आए 6 अंक डालें।",
      link: "यह साइन इन लिंक पुराना हो गया है या दूसरे ब्राउज़र में खोला गया। कृपया नया मँगाएँ।",
      wrong: "कोड ग़लत है या उसका समय निकल गया है। दोबारा देखें या नया कोड मँगाएँ।",
      limit: "बहुत ज़्यादा कोशिशें हुईं। 15 मिनट बाद फिर कोशिश करें।",
      failed: "कोड नहीं भेजा जा सका। एक मिनट बाद फिर कोशिश करें।",
    },
  },
  footer: {
    visit: "पता", hours: "समय", contact: "संपर्क", licence: "लाइसेंस की जानकारी",
    drugLicence: "ड्रग लाइसेंस", gstin: "GSTIN", pharmacist: "पंजीकृत फ़ार्मासिस्ट", regNo: "पंजीकरण संख्या",
    placeholder: "यह नमूना जानकारी है। लॉन्च से पहले स्टोर इसे बदलेगा।", map: "मैप में खोलें",
    days: { "Mon-Sat": "सोम से शनि", Sun: "रविवार" },
  },
};

const dictionaries: Record<Locale, Dictionary> = { en, hi };
export const getDictionary = (locale: Locale) => dictionaries[locale];
