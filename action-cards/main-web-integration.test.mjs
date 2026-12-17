import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("Lobby exposes all three Action Card destinations", async () => {
  const lobby = await read("../crystal-palace.html");
  assert.match(lobby, /href="card-inventory\.html"/);
  assert.match(lobby, /href="action-card-preview\.html"/);
  assert.match(lobby, /href="character-selection\.html"/);
});

test("Album shows the live board catalog and links to its missions", async () => {
  const app = await read("./app.js");
  assert.match(app, /import .*CARDS.*board-battle\/catalog/);
  assert.match(app, /artUrl\(card.id,full\)/);
  assert.match(app, /power-lab.html#/);
  assert.doesNotMatch(app, /ACTION_CARD_PROTOTYPES|Prototype Sandbox/);
  assert.match(app, /href="card-inventory\.html"/);
});

test("Permanent inventory links to character-based entry with automatic draws", async () => {
  const inventory = await read("../card-inventory.html");
  const adventure = await read("../scenario-adventure/app.js");
  assert.match(inventory, /href="ai-world\.html"/);
  assert.doesNotMatch(inventory, /จัด Deck/);
  assert.match(adventure, /dealMatchCards\(inventory\)/);
  assert.doesNotMatch(adventure, /LoadoutScreen|readSavedLoadouts/);
});
