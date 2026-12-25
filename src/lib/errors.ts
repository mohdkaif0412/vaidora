/** Database functions raise short codes such as OUT_OF_STOCK; anything else is unexpected. */
export function errorCode(error: { message: string } | null) {
  if (!error) return null;
  if (/^[A-Z][A-Z0-9_]+$/.test(error.message)) return error.message;
  console.error("database error:", error.message);
  return "UNKNOWN";
}
