import { shuffleCards } from "./deck-engine.js";
import { SCENARIO_LOADOUT_SIZE, maxCopiesForScenarioPolicy } from "./loadout-engine.js";

// Only the authoritative eligible IDs participate. A small starter collection
// may need a second copy of some cards to fill the five-card draw pile.
export function canDeal({ allowedIds, loadoutPolicy }) {
  return new Set(allowedIds).size * maxCopiesForScenarioPolicy(loadoutPolicy) >= SCENARIO_LOADOUT_SIZE;
}

export function dealMatchCards(inventory, random = Math.random) {
  if (!canDeal(inventory)) throw Error("SETUP_NOT_ELIGIBLE");
  const pool = shuffleCards([...new Set(inventory.allowedIds)], random);
  return [...pool, ...pool].slice(0, SCENARIO_LOADOUT_SIZE);
}
