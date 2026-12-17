import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHANNEL_CAPACITY, CLASS_CAPACITY, PalaceSocialSpace, normalizeChannel } from "./crystal-palace/social-space.mjs";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const join = (p, id, input = {}) => p.join({ id }, { display_name: id }, { palace: "1859", ...input });

test("channel names: auto, public numbers and classroom codes", () => {
  assert.equal(normalizeChannel(undefined), "auto");
  assert.equal(normalizeChannel("auto"), "auto");
  assert.equal(normalizeChannel("03"), "3");
  assert.equal(normalizeChannel("m2a01"), "class-M2A01");
  assert.equal(normalizeChannel("class-M2A01"), "class-M2A01");
  for (const bad of ["0", "21", "abc", "toolongcode9", "a b c d", "<x>"]) assert.throws(() => normalizeChannel(bad), /INVALID_PALACE_CHANNEL/);
});

test("players only see and chat with their own channel; auto fills channels in order", () => {
  let now = 1000;
  const p = new PalaceSocialSpace({ now: () => now });
  for (let i = 0; i < CHANNEL_CAPACITY; i++) assert.equal(join(p, "a" + i).channel, "1");
  const overflow = join(p, "b0");
  assert.equal(overflow.channel, "2");
  assert.equal(overflow.members.length, 1, "channel 2 does not see channel 1");
  assert.equal(overflow.label, "ช่อง 2");
  p.send({ id: "a0" }, "hello channel one");
  assert.equal(p.list({ id: "a1" }).length, 1);
  assert.equal(p.list({ id: "b0" }).length, 0, "chat is per channel");
  // a re-join without a channel stays in the same channel
  assert.equal(join(p, "b0").channel, "2");
  const listed = p.channels({ id: "b0" }, { palace: "1859" });
  assert.equal(listed.channel, "2");
  assert.deepEqual(listed.channels.map((c) => [c.id, c.count]), [["1", 30], ["2", 1]]);
  // other building is separate
  assert.equal(p.join({ id: "c0" }, {}, {}).channel, "1");
});

test("classroom channels: a code opens a channel of 45, switching keeps the position", () => {
  let now = 1000;
  const p = new PalaceSocialSpace({ now: () => now });
  const start = join(p, "t").members[0];
  now += 1000;
  p.move({ id: "t" }, { x: start.x, z: start.z - 2, heading: 0, visit: undefined });
  const inClass = join(p, "t", { channel: "M2A01" });
  assert.equal(inClass.channel, "class-M2A01");
  assert.equal(inClass.label, "ห้องเรียน M2A01");
  assert.equal(inClass.capacity, CLASS_CAPACITY);
  assert.equal(inClass.members[0].z, start.z - 2, "switching channel keeps the player where they stand");
  for (let i = 1; i < CLASS_CAPACITY; i++) join(p, "s" + i, { channel: "m2a01" });
  assert.throws(() => join(p, "late", { channel: "M2A01" }), /PALACE_FULL/);
  assert.equal(join(p, "late").channel, "1", "auto still works");
  const listed = p.channels({ id: "s1" }, { palace: "1859" });
  assert.ok(listed.channels.some((c) => c.id === "class-M2A01" && c.count === CLASS_CAPACITY));
  assert.ok(!p.channels({ id: "late" }, { palace: "1859" }).channels.some((c) => c.id.startsWith("class-")), "a class is listed only to its members");
  assert.equal(join(p, "t", { channel: "auto" }).channel, "1", "auto from a class goes back to a public channel");
});

test("server route, client join and the channel picker", () => {
  assert.match(read("./scenario-online-server.mjs"), /\/api\/palace-channels'&&req\.method==='GET'\)data=palaceSocial\.channels/);
  const feed = read("./crystal-palace/data/visitor-feed.js");
  assert.match(feed, /channel:readChannel\(\)/);
  assert.match(feed, /export function switchChannel\(channel\)/);
  const people = read("./crystal-palace/ui/People.js");
  assert.match(people, /listChannels\(\)\.then/);
  assert.match(people, /go\('class-'\+value\)/);
});
