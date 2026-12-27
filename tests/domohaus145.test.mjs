import { test } from "node:test";
import assert from "node:assert/strict";
import { LIB, fakeHass } from "./fake.mjs";
const { DESIGN_PRESETS,presetLook }=await import(LIB+"designs.js");
const { BACKGROUNDS,CARD_COLORS,ACCENTS }=await import(LIB+"settings.js");
const { DARK_CARDS }=await import(LIB+"look.js");
const { buildWasteReminder,wasteReminderId,existingWasteReminder }=await import(LIB+"waste_reminders.js");
const { aiEntities,ttsCall,googleCall }=await import(LIB+"ai.js");
test("six valid presets preserve other settings and detach image without altering the input",()=>{
  assert.equal(DESIGN_PRESETS.length,6);
  for(const p of DESIGN_PRESETS) {
    assert.ok(BACKGROUNDS[p.background]&&ACCENTS[p.accent]&&(CARD_COLORS[p.cardColor]||DARK_CARDS[p.cardColor]));
    const before={bgImage:"saved",followLights:true,frame:false};
    const after=presetLook(before,p);
    assert.equal(after.bgImage,undefined);assert.equal(before.bgImage,"saved");assert.equal(after.frame,false);assert.equal(after.theme,undefined);
  }
});
test("collection reminder validates date/time and creates a native recurrence with advance notice",()=>{
  const entry={id:"fabc",date:"2027-01-04",repeat:14};
  const cfg=buildWasteReminder(entry,{time:"19:30",lead:1,title:"Recogida",message:"Saca la basura",extra:["notify","mobile_app_test",{message:"Saca la basura"}]});
  assert.equal(wasteReminderId(entry),"domohaus_waste_fabc");
  assert.equal(wasteReminderId({id:"../../x"}),null);
  assert.deepEqual(cfg.trigger,[{platform:"time",at:"19:30:00"}]);
  assert.match(cfg.condition[0].value_template,/2027-01-04.*\+ 1.*n >= 0 and n % 14 == 0/);
  assert.equal(cfg.action[0].service,"persistent_notification.create");
  assert.equal(cfg.action[1].service,"notify.mobile_app_test");
  assert.match(buildWasteReminder({...entry,repeat:0},{time:"19:30",lead:0,title:"Test",message:"Test"}).condition[0].value_template,/n == 0/);
  assert.throws(()=>buildWasteReminder({...entry,date:"2027-02-30"},{time:"19:30",lead:1,title:"Test",message:"Test"}));
});
test("detect existing native collection automations even when off",()=>{
  assert.equal(existingWasteReminder({hass:fakeHass({states:{"automation.waste":{state:"off",attributes:{id:"domohaus_waste_fabc"}}}})},{id:"fabc"}),true);
});
test("AI uses only registered visible entities and explicit supported services",()=>{
  const hass=fakeHass({states:{"conversation.openai":"unknown","conversation.hidden":"unknown","tts.local":"unknown","media_player.tv":"idle","media_player.hidden":"idle"},entities:{"conversation.hidden":{hidden:true}}});
  hass.services={tts:{speak:{}},google_assistant_sdk:{send_text_command:{}}};
  const ctx={hass,settings:{s:{hide:{entities:["media_player.hidden"]}}}};
  assert.deepEqual(aiEntities(ctx,"conversation"),["conversation.openai"]);
  assert.deepEqual(ttsCall(ctx,"tts.local","media_player.tv"," hola "),{entity_id:"tts.local",media_player_entity_id:"media_player.tv",message:"hola"});
  assert.equal(ttsCall(ctx,"tts.local","media_player.hidden","hola"),null);
  assert.deepEqual(googleCall(hass," test ","media_player.tv"),{command:"test",media_player:"media_player.tv"});
  assert.equal(googleCall({},"test"),null);
});
