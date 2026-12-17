// Card labels only. Eligibility is decided by the match inventory.
import { ACTION_CARD_BY_ID as original } from "../map-3d/action-card-data.js";
import { ACTION_CARD_PROTOTYPES } from "../action-cards/card-data.js";
import { PROTOTYPE_TO_INVENTORY_CARD_ID } from "../action-cards/card-catalog.js";

const mapped = ACTION_CARD_PROTOTYPES.flatMap(card => {
  const id = PROTOTYPE_TO_INVENTORY_CARD_ID[card.id];
  if (!id) return [];
  const type = ["STRATEGY","SPECIAL"].includes(card.type) ? "CONTROL" : card.type;
  return [[id,{id,name:card.name,type,cost:0,artwork:card.artwork}]];
});
export const ACTION_CARD_BY_ID = Object.freeze({...Object.fromEntries(mapped), ...original});
