export const shopEn = {
  nav: { shop: "Shop", upload: "Upload prescription", cart: "Cart", items: "items", menu: "Main", help: "WhatsApp help", about: "About", contact: "Contact", faq: "FAQ", policies: "Policies" },
  search: { label: "Search medicines and products", placeholder: "Search by brand or salt, e.g. paracetamol", submit: "Search", all: "See all results", none: "No matches. Try the salt name on your strip." },
  list: {
    all: "All products", results: "Results for", count: (n: number) => `${n} ${n === 1 ? "product" : "products"}`,
    filters: "Filters", category: "Category", brand: "Brand", form: "Form", price: "Price (₹)", min: "Min", max: "Max", inStock: "In stock only", apply: "Apply filters", clear: "Clear all", show: "Show results", close: "Close",
    sort: "Sort by", sorts: { relevance: "Best match", "price-asc": "Price: low to high", "price-desc": "Price: high to low", name: "Name" } as Record<string, string>,
    emptyTitle: "Nothing matches yet", empty: "Check the spelling, try the salt name, or remove a filter.", prev: "Previous", next: "Next", page: "Page",
  },
  forms: { tablet: "Tablet", capsule: "Capsule", syrup: "Syrup", sachet: "Sachet", lozenge: "Lozenge", balm: "Balm", gel: "Gel", lotion: "Lotion", wash: "Wash", cream: "Cream", wipes: "Wipes", drops: "Drops", cleanser: "Cleanser", device: "Device", ointment: "Ointment", liquid: "Liquid", dressing: "Dressing" } as Record<string, string>,
  product: {
    rx: "Rx required", rxNote: "A pharmacist must approve a valid prescription before we confirm this order.", visit: "Visit the store", visitNote: "This is a Schedule X medicine. It is never sold online. Please visit the store with your prescription.",
    mrp: "MRP", inclusive: "Inclusive of all taxes", off: "off", add: "Add to cart", addShort: "Add", adding: "Adding…", added: "Added to your cart", viewCart: "View cart", qty: "Quantity", less: "Reduce quantity", more: "Increase quantity",
    out: "Out of stock", low: (n: number) => `Only ${n} left`, inStock: "In stock", details: "Details", composition: "Composition", manufacturer: "Manufacturer", pack: "Pack size", form: "Form", storage: "Storage", usage: "How to use",
    alternatives: "Same salt, other brands", altWarning: "Ask your doctor or pharmacist before switching", photos: "Photos", rotate: "Drag, or use the arrow keys, to turn the pack", remind: "Remind me to refill", every: "Every", days: "days", remindSet: "Reminder saved. We'll email you.", remindSave: "Save reminder", signInFirst: "Sign in to set a reminder",
    pincode: "Check delivery to your pincode", check: "Check", pinOk: (d: number, fee: string) => `We deliver here in about ${d} ${d === 1 ? "day" : "days"}. Delivery ${fee}.`, pinNo: "We don't deliver to this pincode yet. Store pickup is available.", pinBad: "Enter a 6-digit pincode.", free: "free",
  },
  cart: {
    title: "Your cart", count: (n: number) => `${n} ${n === 1 ? "item" : "items"}`, mrpTotal: "Total MRP", offMrp: "Discount on MRP", save: (amount: string) => `You save ${amount} on MRP`, more: "Keep shopping", also: "Add something else?", rxTitle: "Prescription needed", summary: "Price details", empty: "Your cart is empty", emptyNote: "Search for a medicine, or browse the shelves.", browse: "Browse products", remove: "Remove", subtotal: "Subtotal", checkout: "Go to checkout", feeNote: "Delivery and any coupon are worked out at checkout.",
    rxNote: "Your cart has prescription medicines. You'll add your prescription at checkout.", unavailable: "Not enough stock. Reduce the quantity or remove this item.",
  },
  checkout: {
    title: "Checkout", how: "How would you like to get it?", back: "Back to cart", edit: "Edit", deliveryHint: "Brought to your door", pickupHint: "Collect it from our store", codHint: "Pay when your order arrives", codPickupHint: "Pay when you collect", delivery: "Home delivery", pickup: "Store pickup", pickupNote: "We'll tell you when it's ready. Collect it from:", address: "Delivery address", newAddress: "Add a new address", saveAddress: "Save address", saving: "Saving…", cancel: "Cancel",
    fields: { recipient: "Full name", phone: "Mobile number", line1: "House and street", line2: "Area or landmark (optional)", city: "City", state: "State", pincode: "Pincode", choose: "Choose a state" },
    fieldErrors: { recipient: "Enter the recipient's name.", phone: "Enter a 10-digit mobile number.", line1: "Enter the house and street.", line2: "Keep this under 200 characters.", city: "Enter the city.", state: "Choose a state.", pincode: "Enter a 6-digit pincode." } as Record<string, string>,
    rx: "Your prescription", rxNote: "These items need one. A pharmacist will check it before we confirm:", rxPick: "Choose a prescription you've already sent, or upload a new one.", rxMissing: "Add a prescription for the Rx items to continue.",
    payment: "Payment", cod: "Cash on delivery", codPickup: "Pay at the store", online: "Pay online", onlineNote: "UPI, cards and net banking through Razorpay", onlineOff: "Online payment is not set up yet.", rxPay: "You'll pay after the pharmacist approves your prescription.",
    coupon: "Coupon code", applyCoupon: "Apply", couponNote: "Coupons never apply to prescription medicines.", removeCoupon: "Remove coupon",
    summary: "Order summary", subtotal: "Subtotal", discount: "Discount", fee: "Delivery", free: "Free", feeLater: "Add an address", tax: "Includes GST of", total: "Total", place: "Place order", placing: "Placing order…",
  },
  upload: {
    title: "Upload your prescription", lead: "A registered pharmacist will check it. Only you, our pharmacists and the store owner can see it.", pick: "Choose a file", replace: "Choose a different file", rules: "JPG, PNG or PDF, up to 10 MB", tips: "Make sure we can read:", tipList: ["Doctor's name, registration and signature", "Patient's name and the date", "Every medicine, strength and dose"],
    send: "Send to pharmacist", sending: "Uploading…", done: "Prescription received", doneNote: "You can use it at checkout now. We'll show the result in your account.", another: "Upload another", shop: "Find your medicines", preview: "Preview of your prescription",
    errors: { type: "Use a JPG, PNG or PDF file.", size: "That file is over 10 MB. Try a smaller photo.", empty: "That file is empty. Choose another.", content: "That file isn't a real JPG, PNG or PDF. Export it again and retry.", limit: "Too many uploads. Please wait an hour and try again.", failed: "The upload didn't finish. Check your connection and try again." } as Record<string, string>,
  },
  account: {
    title: "Your account", tabs: { orders: "Orders", prescriptions: "Prescriptions", addresses: "Addresses", reminders: "Refill reminders" }, signOut: "Sign out", noOrders: "No orders yet.", noRx: "No prescriptions yet.", noAddresses: "No saved addresses.", noReminders: "No reminders. Set one from any product page.",
    view: "View order", rxStatus: { pending: "Waiting for pharmacist", approved: "Approved", rejected: "Not approved" } as Record<string, string>, open: "Open file", reason: "Reason", validUntil: "Valid until", uploaded: "Sent on", remove: "Remove", nextDue: "Next reminder", makeDefault: "Make default", isDefault: "Default",
  },
  order: {
    title: "Order", placedOn: "Placed on", items: "Items", status: { placed: "Placed", rx_review: "Prescription review", confirmed: "Confirmed", packed: "Packed", out_for_delivery: "Out for delivery", ready: "Ready for pickup", delivered: "Delivered", collected: "Collected", cancelled: "Cancelled", refunded: "Refunded" } as Record<string, string>,
    progress: "Progress", current: "Current status", thanks: "Thank you. Your order is in.", rxWaiting: "A pharmacist is checking your prescription. We hold your items for 48 hours.", rxRejected: "Your prescription wasn't approved. Upload a clearer or newer one to keep this order.", rxCleared: "Your prescription is approved. Pay now to confirm your order.", payPending: "Pay within 15 minutes to keep these items.", payNow: "Pay now", paying: "Opening payment…", payDone: "Payment received. Confirming your order…", payFailed: "The payment didn't go through. You haven't been charged for this order. Try again.",
    cancel: "Cancel order", cancelSure: "Cancel this order?", keep: "Keep order", cancelled: "This order was cancelled.", refundDue: "Your refund is being processed.", reorder: "Order again", invoice: "GST invoice", deliverTo: "Delivering to", pickupFrom: "Collect from", payment: "Payment", method: { cod: "Cash on delivery", razorpay: "Paid online" } as Record<string, string>, help: "Need help with this order?", notFound: "We couldn't find that order.",
  },
  errors: {
    SCHEDULE_X: "Schedule X medicines can't be ordered online. Please visit the store.", PRODUCT_UNAVAILABLE: "That product is no longer sold. Remove it to continue.", MAX_PER_ORDER: "That's more than we can sell in one order.", OUT_OF_STOCK: "Something in your cart just sold out. Check your cart.", EMPTY_CART: "Your cart is empty.", COUPON_INVALID: "That coupon isn't valid.", COUPON_MINIMUM: "Your non-prescription items don't reach this coupon's minimum.", ADDRESS_REQUIRED: "Choose a delivery address.", PINCODE_NOT_SERVED: "We don't deliver to that pincode yet. Try store pickup.", COD_NOT_ALLOWED: "Cash on delivery isn't available for that pincode.", TOTAL_CHANGED: "A price changed while you were checking out. Review the new total.", CANNOT_CANCEL: "This order can't be cancelled online now. Please contact us.", LIMIT: "Too many attempts. Please wait a few minutes.", SIGN_IN: "Please sign in to continue.", UNKNOWN: "Something went wrong. Please try again.",
  } as Record<string, string>,
};
export type ShopDictionary = typeof shopEn;
