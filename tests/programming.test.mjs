import { test } from "node:test";
import assert from "node:assert/strict";
import { LIB, fakeHass } from "./fake.mjs";
const { buildAutomation, WEEKDAYS, visibleProgrammingEntities } = await import(LIB + "programming.js");
const states = fakeHass({ states: {"sensor.door":"closed","script.alexa":"off","automation.example":"on","switch.lamp":"off","lock.front":"locked"} }).states;
const reminder = {name:"Sacar basura", trigger:"time", time:"07:30", days: ["mon","fri"], action:"notification", message:"Sacar las sacas"};
test("a scheduled reminder uses a native HA time trigger, weekdays and persistent notification", () => {
  const cfg = buildAutomation(reminder, states);
  assert.deepEqual(cfg.trigger, [{platform:"time",at:"07:30:00"}]);
  assert.deepEqual(cfg.condition, [{condition:"time",weekday:["mon","fri"]}]);
  assert.deepEqual(cfg.action, [{service:"persistent_notification.create",data:{title:"Sacar basura",message:"Sacar las sacas"}}]);
  assert.deepEqual(buildAutomation({...reminder,days:WEEKDAYS},states).condition,[]);
});
test("state triggers and existing automation actions preserve target conditions", () => {
  const cfg=buildAutomation({name:"Puerta",trigger:"state",source:"sensor.door",to:"open",action:"entity",target:"automation.example"},states);
  assert.deepEqual(cfg.trigger,[{platform:"state",entity_id:"sensor.door",to:"open"}]);
  assert.deepEqual(cfg.action,[{service:"automation.trigger",target:{entity_id:"automation.example"},data:{skip_condition:false}}]);
});
test("scripts and on/off actions are valid, invalid or security-sensitive quick targets are rejected", () => {
  assert.equal(buildAutomation({...reminder,action:"entity",target:"script.alexa"},states).action[0].service,"script.turn_on");
  assert.equal(buildAutomation({...reminder,action:"entity",target:"switch.lamp",operation:"turn_off"},states).action[0].service,"switch.turn_off");
  for(const spec of [{time:"25:00"},{days:[]},{message:""},{action:"entity",target:"lock.front"},{action:"entity",target:"switch.missing"},{trigger:"state",source:"sensor.door",to:""}]) assert.throws(()=>buildAutomation({...reminder,...spec},states));
});
test("the selector respects hidden entities",()=>{
  const hass=fakeHass({states:{"sensor.a":"off","sensor.b":"off","sensor.c":"off"},entities:{"sensor.c":{hidden:true}}});
  assert.deepEqual(visibleProgrammingEntities({hass,settings:{s:{hide:{entities:["sensor.b"]}}}}),["sensor.a"]);
});

test("new feature strings are available in Spanish and fall back to English elsewhere", async () => {
  const { FEATURE_EN, FEATURE_ES } = await import(LIB + "feature_strings.js");
  const i18n = await import(LIB + "i18n.js");
  assert.deepEqual(Object.keys(FEATURE_EN).sort(), Object.keys(FEATURE_ES).sort());
  await i18n.setLanguage("es");
  assert.equal(i18n.t("program_title"), "Automatizaciones y alarmas");
  assert.equal(i18n.t("waste_type_garden"), "Sacas de césped y restos de poda");
  await i18n.setLanguage("de");
  assert.equal(i18n.t("program_title"), "Automations & alarms");
  await i18n.setLanguage("en");
});
