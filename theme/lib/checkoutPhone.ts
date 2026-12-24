/** Couriers need a recipient number; empty / whitespace-only is not enough. */
export function isCheckoutPhoneFilled(phone: string): boolean {
  return phone.trim().length > 0;
}
