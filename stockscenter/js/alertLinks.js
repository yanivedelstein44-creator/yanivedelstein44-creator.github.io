// 1.0.15 phone alerts: a tap on a notification opens the stock (SPEC §6.18). The service worker focuses the open app
// and posts {type: "open-stock", symbol}, or opens `#/home?stock=<SYM>` when the app is closed.
import { stockFromHash } from "./alerts.js";

async function openStock(symbol) {
  const sym = String(symbol || "").toUpperCase();
  if (!/^[A-Z0-9.\-_]{1,15}$/.test(sym)) return;
  const [{ loadUniverse }, sheet, { app }] = await Promise.all([import("./universe.js"), import("./components/stockSheet.js"), import("./state.js")]);
  let stock = null;
  try {
    stock = (await loadUniverse()).bySymbol.get(sym) || null;
  } catch {
    stock = null;
  }
  if (stock) sheet.openStockSheet(stock, { asOf: sheet.asOfLabel(stock._trade) });
  else sheet.openWatchOnlySheet(app.watch.find((w) => w.symbol === sym) || { symbol: sym });
}

export function initAlertLinks() {
  const sym = stockFromHash(location.hash);
  if (sym) {
    history.replaceState(history.state, "", location.pathname + location.search + location.hash.replace(/\?.*$/, ""));
    openStock(sym);
  }
  if (typeof navigator !== "undefined" && navigator.serviceWorker)
    navigator.serviceWorker.addEventListener("message", (e) => {
      if (e.data && e.data.type === "open-stock") openStock(e.data.symbol);
    });
}
