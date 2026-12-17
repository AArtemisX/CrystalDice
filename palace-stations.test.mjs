import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { STATIONS, stationApproach } from "./crystal-palace/config/lobby-stations.js";
import { EXHIBIT_POSITIONS, SPAWN } from "./crystal-palace/config/layout-1859.js";
import { nearestExhibit } from "./crystal-palace/systems/interaction.js";

const exhibits=Object.entries(EXHIBIT_POSITIONS).map(([id,point])=>({id,...point}));
const nearest=point=>nearestExhibit(point,[...STATIONS,...exhibits])?.id;

test("AI Core is available at spawn and each station has an unambiguous approach",()=>{
  assert.equal(nearest(SPAWN),"core");
  assert.equal(new Set(STATIONS.map(s=>s.id)).size,9);
  for (const station of STATIONS) {
    const stop=stationApproach(station);
    assert.equal(nearest(stop),station.id);
    if(!station.plaza) assert.ok(Math.abs(stop.x)<2.3,"street stops stay inside the central aisle");
  }
  for (const exhibit of exhibits) assert.equal(nearest(exhibit),exhibit.id);
});

test("stations resolve to a real page or a lobby dialog",()=>{
  const source=["crystal-palace.html","crystal-palace/ui/StationGuide.js"]
    .map(file=>readFileSync(new URL(file,import.meta.url),"utf8")).join("");
  for (const station of STATIONS) {
    assert.notEqual(Boolean(station.href),Boolean(station.dialog));
    if(station.href) assert.ok(existsSync(new URL(station.href,import.meta.url)));
    else assert.ok(source.includes(`<dialog id="${station.dialog}"`));
  }
});
