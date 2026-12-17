import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyCommand, cardCost, createMatch } from "./board-battle/engine.mjs";
import { CARDS, CARD_BY_ID } from "./board-battle/catalog.mjs";
import { CARD_BASE, CARD_BUFFS, CARD_MISSIONS, buffOf, cardParam, validBuffs } from "./board-battle/card-missions.mjs";
import { cases, level } from "./board-battle/cases.mjs";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const random = () => .35;
// Player a (Guardian or Rogue) holds `cardId` in the ACTION phase with plenty of Coins.
function ready(cardId, buffId, faction = CARD_BY_ID[cardId].faction === "Rogue" ? "Rogue" : "Guardian") {
  const me = { id: "a", faction, characterId: "alexander", cardBuffs: buffId ? { [cardId]: buffId } : {} };
  const them = { id: "b", faction: faction === "Guardian" ? "Rogue" : "Guardian", characterId: "milo" };
  let s = createMatch([me, them], { random });
  s = applyCommand(s, "a", { type: "roll" }, { random });
  const p = s.players[0];
  p.hand = [cardId, ...p.hand.filter((id) => id !== cardId)].slice(0, 3);
  p.coins = 200;
  const o = s.players[1];
  while (o.hand.length < 4 && o.draw.length) o.hand.push(o.draw.shift()); // enough cards for a wide audit
  return s;
}
const play = (s, cardId, extra = {}) => applyCommand(s, "a", { type: "card", cardId, ...extra }, { random });

test("every action card has its own mission and three buffs of its own", () => {
  assert.deepEqual(Object.keys(CARD_MISSIONS).sort(), CARDS.map((c) => c.id).sort());
  assert.deepEqual(Object.keys(CARD_BUFFS).sort(), CARDS.map((c) => c.id).sort());
  for (const card of CARDS) {
    const pool = CARD_BUFFS[card.id];
    assert.equal(pool.length, 3, card.id);
    assert.equal(new Set(pool.map((b) => b.id)).size, 3);
    for (const b of pool) for (const key of Object.keys(b.change)) assert.ok(key === "cost" || key in CARD_BASE[card.id], `${card.id} ${b.id} changes ${key}`);
    assert.ok(pool.find((b) => b.change.cost)?.change.cost < card.cost, "a discount never makes a card free");
    const mission = cases[CARD_MISSIONS[card.id].caseId];
    assert.ok(mission, card.id);
    for (let phase = 0; phase < 5; phase++) assert.ok(level(CARD_MISSIONS[card.id].caseId, phase).goal);
  }
  assert.deepEqual(validBuffs({ "CRD-01": "thick", "CRD-02": "thick", "CRD-99": "x", "CRD-03": 5 }), { "CRD-01": "thick" });
});

test("two players with the same card and different buffs get different results", () => {
  const plain = play(ready("CRD-03"), "CRD-03", { targetId: "b" });
  const wide = play(ready("CRD-03", "wide"), "CRD-03", { targetId: "b" });
  assert.equal(plain.privateReports.a.cards.length, 2);
  assert.equal(wide.privateReports.a.cards.length, 3);
  assert.equal(cardCost(ready("CRD-03", "thrifty").players[0], CARD_BY_ID["CRD-03"]), 7);
  assert.equal(cardCost(ready("CRD-03").players[0], CARD_BY_ID["CRD-03"]), 10);
  assert.equal(wide.audit.at(-1).buff, "wide");
});

test("buffs change what each card does", () => {
  const fw = (buff) => { const s = ready("CRD-01", buff); s.players[0].firewall = 0; return play(s, "CRD-01").players[0].firewall; };
  assert.equal(fw(), 2); assert.equal(fw("thick"), 3);
  const lock = (buff) => { const s = ready("CRD-02", buff); return play(s, "CRD-02", { tileIndex: 2 }).nodes[2].lockedUntil - s.round; };
  assert.equal(lock(), 2); assert.equal(lock("long"), 3);
  const core = (buff) => { const s = ready("CRD-07", buff); return s.core - play(s, "CRD-07").core; };
  assert.equal(core(), 12); assert.equal(core("critical"), 14);
  const trap = (buff) => play(ready("CRD-06", buff), "CRD-06", { tileIndex: 9 }).traps[9].amount;
  assert.equal(trap(), 25); assert.equal(trap("greedy"), 30);
  const turns = (buff) => play(ready("CRD-10", buff), "CRD-10").players[0].quantum;
  assert.equal(turns(), 2); assert.equal(turns("overclock"), 3);
  const hand = (buff) => { const s = ready("CRD-10", buff); return play(s, "CRD-10").players[0].hand.length - (s.players[0].hand.length - 1); };
  assert.equal(hand(), 0); assert.equal(hand("cache"), 1);
  const lose = () => .9; // Black Box lands on its bad side
  const box = (buff) => { const s = ready("CRD-11", buff); return applyCommand(s, "a", { type: "card", cardId: "CRD-11" }, { random: lose }).players[0].hand.length - (s.players[0].hand.length - 1); };
  assert.equal(box(), -1); assert.equal(box("padded"), 0);
  assert.equal(cardParam({ "CRD-12": "surge" }, "CRD-12", "coins"), 40);
  assert.equal(buffOf("CRD-12", "nope"), null);
});

test("hub, board and rules read the card buffs; the account-wide power is gone", () => {
  const lab = read("./board-battle/lab.js");
  assert.match(lab, /data-roll="\$\{card\.id\}"/);
  assert.match(lab, /\{type:'reroll',cardId\}/);
  assert.match(read("./board-battle/battle.js"), /buffFor\(p,id\)/);
  assert.match(read("./board-battle/rulebook.js"), /บัฟการ์ดจากภารกิจ 5E/);
  assert.match(read("./board-battle/online-rooms.mjs"), /cardBuffs:earned\.cardBuffs/);
  for (const file of ["./board-battle/engine.mjs", "./board-battle/progression.mjs", "./board-battle/lab.js", "./board-battle/battle.js", "./crystal-palace/ui/Quest.js"]) assert.doesNotMatch(read(file), /powers\.mjs/);
});
