import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeHass, LIB } from "./fake.mjs";
import { manualAccess, ADDABLE, isOn } from "../custom_components/domohaus/frontend/lib/model.js";
import { entityIcon, tapAction } from "../custom_components/domohaus/frontend/lib/domains.js";
test("DomoHaus: catalogue includes automation, diagnostics and helpers; respects hidden entities", () => {
  const hass = fakeHass({ states: {"automation.arrive":"on","sensor.cpu":"42","sensor.secret":"1","sensor.hide_rule":"1","input_datetime.schedule":"12:00","counter.count":"1","sensor.other":"1"}, entities: {"sensor.cpu":{entity_category:"diagnostic"},"sensor.secret":{hidden:true}} });
  const result = manualAccess(hass,{entities:["sensor.hide_rule"]});
  assert.ok(result.includes("automation.arrive") && result.includes("sensor.cpu") && result.includes("input_datetime.schedule") && result.includes("counter.count"));
  assert.ok(!result.includes("sensor.secret") && !result.includes("sensor.hide_rule"));
  assert.deepEqual(manualAccess(hass,{entities:["sensor.hide_rule"]},["automation"]), ["automation.arrive"]);
  assert.ok(ADDABLE.has("automation"));
});
test("Automation tile reflects enabled state and opens native more-info rather than firing a trigger", () => {
  const hass = fakeHass({states:{"automation.arrive":"on"}});
  hass.callService = () => {throw Error("An automation must not execute on a simple tile tap")};
  assert.equal(isOn(hass.states["automation.arrive"]),true);
  assert.equal(entityIcon(hass,hass.states["automation.arrive"]),"mdi:robot-outline");
  assert.equal(tapAction({hass},"automation.arrive"),false);
});
test("Catalog does not cap large lists", () => {
  const hass = fakeHass({states:Object.fromEntries(Array.from({length:500},(_,i)=>[`sensor.x${i}`,"1"]))});
  assert.equal(manualAccess(hass).length,500);
});

test("New shortcut types respect existing family-panel restrictions", async () => {
  const { moreInfoOff } = await import(LIB + "rules.js");
  const hass = fakeHass({states:{"automation.arrive":"on","remote.tv":"on"}});
  const settings = {adminRules:{off:["locks","remote"],exclude:[]}};
  assert.equal(moreInfoOff(settings,false,hass,"automation.arrive"),true);
  assert.equal(moreInfoOff(settings,false,hass,"remote.tv"),true);
  assert.equal(moreInfoOff(settings,true,hass,"automation.arrive"),false);
  assert.equal(moreInfoOff({},false,hass,"automation.arrive"),false);
});
