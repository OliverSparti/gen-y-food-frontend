/**
 * LINE OA helpers for the gen-y-food theme.
 *
 * The LINE official-account handle is brand-level config (the theme is shared,
 * so it must NOT be hardcoded): stored at `brand.chrome_config.footer.line_oa_id`
 * (e.g. "@xqh4773u"). When unset, the floating LINE button + LINE order flow
 * stay off, so the generic template shows nothing.
 *
 * Accepts a basic id ("@xqh4773u" / "xqh4773u") OR a full friend URL
 * ("https://line.me/R/ti/p/@xqh4773u", "https://lin.ee/abc"). A full URL can't
 * carry a prefilled message, so the order flow falls back to opening the chat.
 */
const LINE_HOST = 'https://line.me';

/** Fallback OA handle when brand config is not yet set. */
export const FNB_LINE_OA_DEFAULT = '@xqh4773u';

type ChromeBrand = { chrome_config?: { footer?: Record<string, unknown> | null } | null } | null | undefined;

/** Read the configured LINE OA id/URL off the brand, or null when unset. */
export function readBrandLineOaId(brand: ChromeBrand): string | null {
  const v = brand?.chrome_config?.footer?.line_oa_id;
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function isUrl(s: string): boolean {
  return /^https?:\/\//i.test(s);
}

function normalizeId(raw: string | null | undefined): string | null {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (!s) return null;
  if (isUrl(s)) return s;
  return s.startsWith('@') ? s : `@${s}`;
}

/** Deep link that opens the LINE chat / add-friend screen for the OA. */
export function lineChatUrl(oaId: string | null | undefined): string | null {
  const id = normalizeId(oaId);
  if (!id) return null;
  if (isUrl(id)) return id;
  return `${LINE_HOST}/R/ti/p/${id}`;
}

/** Deep link that opens the OA chat with `text` prefilled (order summary). */
export function lineOrderMessageUrl(oaId: string | null | undefined, text: string): string | null {
  const id = normalizeId(oaId);
  if (!id) return null;
  // A full friend URL can't prefill a message — fall back to opening the chat.
  if (isUrl(id)) return id;
  return `${LINE_HOST}/R/oaMessage/${id}/?text=${encodeURIComponent(text)}`;
}
