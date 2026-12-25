import type { Locale } from "./config";

type Section = [heading: string, body: string];
type Copy = {
  about: { title: string; lead: string; sections: Section[] };
  contact: { title: string; lead: string; whatsapp: string; call: string; email: string; map: string };
  faq: { title: string };
  policies: Record<string, { title: string; sections: Section[] }>;
  policyNote: string;
};

/** Plain-language starting points. The store owner should have them checked before launch. */
export const pages: Record<Locale, Copy> = {
  en: {
    about: {
      title: "A chemist's cabinet, opened up", lead: "Vaidora is a medical store you can visit, call or order from. The same pharmacists look after all three.",
      sections: [
        ["Every prescription is read by a person", "A registered pharmacist checks the medicine, strength, quantity and date before an order is confirmed. If something isn't clear, we ask."],
        ["Stock you can trust", "We track every batch and its expiry date. The earliest expiry goes out first, and expired stock is blocked from sale."],
        ["Some things stay in the shop", "Schedule X medicines are never sold online. For those, please come in with your prescription."],
      ],
    },
    contact: { title: "Contact the store", lead: "For a medical emergency, call 112. We can't give emergency help online.", whatsapp: "Message on WhatsApp", call: "Call", email: "Email", map: "Open in Maps" },
    faq: { title: "Common questions" },
    policyNote: "Sample policy. The store must review it before launch.",
    policies: {
      privacy: { title: "Privacy policy", sections: [
        ["What we collect", "Your name, contact details, addresses, orders and any prescriptions you upload. Card and UPI details go straight to our payment provider; we never see or store them."],
        ["Who sees your prescription", "You, our registered pharmacists and the store owner. Files are kept in private storage and opened with links that expire in a minute."],
        ["Why we keep it", "To fill your orders, and because the law asks pharmacies to keep sale and prescription records for a set period."],
        ["Your choices", "Ask us to correct your details or delete your account. We'll remove what the law doesn't require us to keep."],
      ] },
      terms: { title: "Terms of sale", sections: [
        ["Orders", "An order is accepted when its status changes to Confirmed. Until then we may cancel it, for example if stock or a prescription can't be verified."],
        ["Prescription medicines", "You must upload a genuine, current prescription in the patient's name. Our pharmacist may refuse to supply a medicine."],
        ["Prices", "Prices include GST and never exceed the printed MRP. Coupons don't apply to prescription medicines."],
      ] },
      delivery: { title: "Delivery and pickup", sections: [
        ["Where we deliver", "Enter your pincode on any product page to see whether we deliver to you, the fee and the usual time."],
        ["On delivery", "Someone must be there to receive the order. Please check the items, batch numbers and expiry dates before the rider leaves."],
        ["Store pickup", "We'll tell you when the order is ready. Bring your order number, and the original prescription if there is one."],
      ] },
      returns: { title: "Returns and refunds", sections: [
        ["Something wrong?", "Tell us within 48 hours if an item is wrong, damaged or close to expiry. We'll replace it or refund you."],
        ["What we can't take back", "For safety, we can't resell medicines that have left the shop, so we don't accept returns because of a change of mind."],
        ["Refunds", "Online payments go back to the account you paid from. Your bank may take a few working days to show it."],
      ] },
      prescriptions: { title: "Prescription policy", sections: [
        ["When you need one", "Any item marked Rx required. The order isn't confirmed until a registered pharmacist approves your prescription."],
        ["What makes it valid", "It shows the doctor's name and registration, the patient's name, the date, and each medicine with its strength and dose."],
        ["Never sold online", "Schedule X medicines. Please visit the store."],
      ] },
    },
  },
  hi: {
    about: {
      title: "केमिस्ट की अलमारी, आपके सामने", lead: "Vaidora एक मेडिकल स्टोर है जहाँ आप आ सकते हैं, फ़ोन कर सकते हैं या ऑनलाइन ऑर्डर कर सकते हैं। तीनों की देखरेख वही फ़ार्मासिस्ट करते हैं।",
      sections: [
        ["हर प्रिस्क्रिप्शन एक इंसान पढ़ता है", "ऑर्डर पक्का होने से पहले पंजीकृत फ़ार्मासिस्ट दवा, ताकत, मात्रा और तारीख़ जाँचते हैं। कुछ साफ़ न हो तो हम पूछते हैं।"],
        ["भरोसेमंद स्टॉक", "हम हर बैच और उसकी एक्सपायरी का हिसाब रखते हैं। जिसकी तारीख़ पहले है वह पहले बिकता है, और एक्सपायर स्टॉक बिक्री से रोक दिया जाता है।"],
        ["कुछ दवाएँ केवल दुकान पर", "शेड्यूल X दवाएँ ऑनलाइन कभी नहीं बेची जातीं। उनके लिए प्रिस्क्रिप्शन लेकर स्टोर पर आएँ।"],
      ],
    },
    contact: { title: "स्टोर से संपर्क करें", lead: "आपातकाल में 112 पर कॉल करें। हम ऑनलाइन आपातकालीन मदद नहीं दे सकते।", whatsapp: "WhatsApp पर संदेश भेजें", call: "कॉल करें", email: "ईमेल", map: "मैप में खोलें" },
    faq: { title: "आम सवाल" },
    policyNote: "यह नमूना नीति है। लॉन्च से पहले स्टोर इसकी जाँच करेगा।",
    policies: {
      privacy: { title: "गोपनीयता नीति", sections: [
        ["हम क्या जानकारी लेते हैं", "आपका नाम, संपर्क, पते, ऑर्डर और अपलोड किए गए प्रिस्क्रिप्शन। कार्ड और UPI की जानकारी सीधे भुगतान कंपनी के पास जाती है; हम उसे न देखते हैं, न रखते हैं।"],
        ["प्रिस्क्रिप्शन कौन देखता है", "आप, हमारे पंजीकृत फ़ार्मासिस्ट और स्टोर के मालिक। फ़ाइलें निजी जगह रखी जाती हैं और उनके लिंक एक मिनट में बंद हो जाते हैं।"],
        ["हम इसे क्यों रखते हैं", "आपके ऑर्डर पूरे करने के लिए, और इसलिए कि कानून के अनुसार दवा दुकानों को कुछ समय तक रिकॉर्ड रखना होता है।"],
        ["आपके विकल्प", "आप जानकारी सुधारने या खाता हटाने को कह सकते हैं। जो रखना कानूनन ज़रूरी नहीं, हम उसे हटा देंगे।"],
      ] },
      terms: { title: "बिक्री की शर्तें", sections: [
        ["ऑर्डर", "स्थिति 'पक्का' होने पर ही ऑर्डर स्वीकार माना जाता है। उससे पहले हम उसे रद्द कर सकते हैं, जैसे स्टॉक या प्रिस्क्रिप्शन की पुष्टि न होने पर।"],
        ["प्रिस्क्रिप्शन दवाएँ", "मरीज़ के नाम का असली और मौजूदा प्रिस्क्रिप्शन अपलोड करना ज़रूरी है। फ़ार्मासिस्ट दवा देने से मना कर सकते हैं।"],
        ["कीमतें", "कीमतों में GST शामिल है और वे छपे हुए MRP से ज़्यादा नहीं होतीं। प्रिस्क्रिप्शन दवाओं पर कूपन नहीं लगता।"],
      ] },
      delivery: { title: "डिलीवरी और पिकअप", sections: [
        ["हम कहाँ पहुँचाते हैं", "किसी भी उत्पाद के पेज पर पिनकोड डालकर डिलीवरी, शुल्क और समय देखें।"],
        ["डिलीवरी के समय", "ऑर्डर लेने के लिए किसी का होना ज़रूरी है। राइडर के जाने से पहले चीज़ें, बैच नंबर और एक्सपायरी जाँच लें।"],
        ["स्टोर से लेना", "ऑर्डर तैयार होने पर हम बताएँगे। ऑर्डर नंबर और प्रिस्क्रिप्शन हो तो उसकी मूल कॉपी साथ लाएँ।"],
      ] },
      returns: { title: "वापसी और रिफ़ंड", sections: [
        ["कुछ गड़बड़ है?", "ग़लत, टूटी या जल्द एक्सपायर होने वाली चीज़ मिले तो 48 घंटे में बताएँ। हम बदल देंगे या पैसे लौटा देंगे।"],
        ["क्या वापस नहीं होता", "सुरक्षा के कारण दुकान से निकली दवाएँ दोबारा नहीं बेची जा सकतीं, इसलिए मन बदलने पर वापसी नहीं होती।"],
        ["रिफ़ंड", "ऑनलाइन भुगतान उसी खाते में लौटता है। बैंक को कुछ दिन लग सकते हैं।"],
      ] },
      prescriptions: { title: "प्रिस्क्रिप्शन नीति", sections: [
        ["कब ज़रूरी है", "'Rx ज़रूरी' वाली हर चीज़ के लिए। पंजीकृत फ़ार्मासिस्ट की मंज़ूरी तक ऑर्डर पक्का नहीं होता।"],
        ["मान्य प्रिस्क्रिप्शन", "उसमें डॉक्टर का नाम और पंजीकरण, मरीज़ का नाम, तारीख़ और हर दवा की ताकत व खुराक लिखी हो।"],
        ["ऑनलाइन कभी नहीं", "शेड्यूल X दवाएँ। कृपया स्टोर पर आएँ।"],
      ] },
    },
  },
};
export const POLICY_SLUGS = ["privacy", "terms", "delivery", "returns", "prescriptions"];
