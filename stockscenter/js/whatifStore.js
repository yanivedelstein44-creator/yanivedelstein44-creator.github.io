// 1.0.15 "מה אם": the screen's and the stock sheet's access to the shared positions (shared/whatif.json) and the PC's
// numbers (latest/whatif.json). Emits "whatif" with {shared, computed} after every load or change.
import { app, loadWhatIfDoc } from "./state.js";
import { clock, nyToday } from "./format.js";
import { WHATIF, addPosition, closePosition, removePosition } from "./whatif.js";

let shared; // undefined = not loaded yet
let sharedReq = null;

const nowIso = () => new Date(clock.now()).toISOString().replace(/\.\d{3}Z$/, "Z");
const emit = () => app.bus.emit("whatif", { shared: shared ?? null, computed: app.whatIfDoc ?? null });

/** The shared positions (cached for the session; `force` re-reads). Never throws: null when unavailable. */
export function loadWhatIfShared({ force = false } = {}) {
  const ad = app.adapter;
  if (!ad || typeof ad.getShared !== "function" || (ad.kind === "github" && !ad.isPaired)) return Promise.resolve(null);
  if (!force && shared !== undefined) return Promise.resolve(shared);
  if (sharedReq) return sharedReq;
  sharedReq = ad
    .getShared(WHATIF)
    .then(
      (d) => (shared = d && typeof d === "object" ? d : null),
      () => (shared === undefined ? (shared = null) : shared)
    )
    .finally(() => (sharedReq = null));
  return sharedReq;
}

/** Both documents. `force` re-reads both (the screen's refresh while positions wait for the PC). */
export async function loadWhatIf({ force = false } = {}) {
  const [s, c] = await Promise.all([loadWhatIfShared({ force }), loadWhatIfDoc({ force })]);
  emit();
  return { shared: s, computed: c };
}

async function apply(op) {
  shared = await op();
  emit();
  return shared;
}

/** Add `stock` with `amount` dollars at its scan price; `tradeDate` = the scan's day (else today in New York). */
export const addToWhatIf = (stock, amount, tradeDate) => apply(() => addPosition(app.adapter, stock, { amount, tradeDate: tradeDate || nyToday(clock.now()), nowIso: nowIso() }));
export const closeWhatIf = (id) => apply(() => closePosition(app.adapter, id, nowIso()));
export const removeWhatIf = (id) => apply(() => removePosition(app.adapter, id));
