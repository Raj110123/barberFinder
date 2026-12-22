// Turns what a barber types ("98765 43210", "+91 98765-43210", "098765...") into
// digits with a country code, as WhatsApp links need. India (91) is the default.
export function normalizePhone(input: string, defaultCountry = "91"): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length === 10) digits = defaultCountry + digits;
  return /^[0-9]{11,15}$/.test(digits) ? digits : null;
}
