/** A date in Indian time as YYYY-MM-DD, offset by whole days from today. */
export const storeDate = (offsetDays = 0) =>
  new Date(Date.now() + offsetDays * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
