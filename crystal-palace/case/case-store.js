// Client state of the palace case. The server owns the case (board-battle/palace-case.mjs, reached through
// /api/board-battle/progress); this store only holds the latest public view and shares it with the HUD,
// the dialog and the 3D scene.
import { React } from "../../map-3d/runtime.js";
import { api, explain } from "../../board-battle/ui.js";

let snapshot = { status: "idle", progress: null, error: "", busy: false };
const listeners = new Set();
function set(patch) {
  snapshot = { ...snapshot, ...patch };
  for (const fn of listeners) fn();
}

export const caseStore = {
  get: () => snapshot,
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  async load() {
    set({ status: snapshot.progress ? "ready" : "loading", error: "" });
    try { set({ status: "ready", progress: await api("progress") }); }
    catch (error) { set({ status: "error", error: explain(error) }); }
  },
  // Sends one case action. Another page or Lumi's errands may have moved the revision on: reload once and retry.
  async act(input) {
    if (snapshot.busy) return null;
    set({ busy: true, error: "" });
    try {
      for (let attempt = 0; ; attempt++) {
        try {
          if (!snapshot.progress) set({ progress: await api("progress") });
          const progress = await api("progress", { ...input, revision: snapshot.progress.revision });
          set({ progress, status: "ready" });
          return progress;
        } catch (error) {
          if (error.message !== "STALE_REVISION" || attempt) throw error;
          set({ progress: await api("progress") });
        }
      }
    } catch (error) {
      set({ error: explain(error) });
      return null;
    } finally {
      set({ busy: false });
    }
  },
};

export function useCase() {
  return React.useSyncExternalStore(caseStore.subscribe, caseStore.get);
}

// Which case dialog is open: { mode, item } or null. app.js opens it from the E prompt and 3D clicks.
let dialog = null;
const dialogListeners = new Set();
export const caseDialog = {
  get: () => dialog,
  subscribe(fn) { dialogListeners.add(fn); return () => dialogListeners.delete(fn); },
  open(mode, item = null) { dialog = { mode, item, at: Date.now() }; for (const fn of dialogListeners) fn(); },
  close() { dialog = null; for (const fn of dialogListeners) fn(); },
};
export const openCase = (item) => caseDialog.open(item.caseAct, item);
export function useCaseDialog() {
  return React.useSyncExternalStore(caseDialog.subscribe, caseDialog.get);
}
