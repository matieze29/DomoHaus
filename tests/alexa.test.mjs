import { test } from "node:test";
import assert from "node:assert/strict";
import { LIB, fakeHass } from "./fake.mjs";
const { alexaInventory, alexaCommandCall, alexaNotifyCall, alexaServiceAvailable } = await import(LIB + "alexa.js");
const hass = fakeHass({
  devices: { echo1: {name:"Echo Salón"}, routine:{name:"Routines"}, plug:{name:"Enchufe"} },
  entities: {
    "media_player.echo_salon": { platform:"alexa_devices",device_id:"echo1" },
    "notify.echo_speak": {platform:"alexa_devices",device_id:"echo1"},
    "select.echo_drop_in": {platform:"alexa_devices",device_id:"echo1",translation_key:"dropin"},
    "sensor.echo_alarm": {platform:"alexa_devices",device_id:"echo1",translation_key:"alarm"},
    "button.buenos_dias": {platform:"alexa_devices",device_id:"routine"},
    "button.restart": {platform:"alexa_devices",device_id:"echo1",entity_category:"config"},
    "switch.plug": {platform:"alexa_devices",device_id:"plug"},
    "media_player.echo_dormitorio": {platform:"alexa_media"},
    "sensor.echo_next_timer": {platform:"alexa_media"},
    "sensor.echo_next_reminder": {platform:"alexa_media"},
    "media_player.fake_echo": {platform:"other"},
    "media_player.hidden_alexa": {platform:"alexa_media",hidden:true},
  },
  states: {
    "media_player.echo_salon":"idle","notify.echo_speak":"unknown","select.echo_drop_in":"home","sensor.echo_alarm":"2026-12-27T07:30:00Z",
    "button.buenos_dias":"unknown","button.restart":{state:"unknown",attributes:{device_class:"restart"}},"switch.plug":"on",
    "media_player.echo_dormitorio":"idle","sensor.echo_next_timer":"unknown","sensor.echo_next_reminder":"unknown",
    "media_player.fake_echo":"idle","media_player.hidden_alexa":"idle"
  }
});
test("official Alexa devices and community players are discovered from registry, not guessed from names",()=>{
  const inv=alexaInventory(hass);
  assert.deepEqual(inv.targets.map(x=>x.key).sort(),["device:echo1","player:media_player.echo_dormitorio"]);
  assert.deepEqual(inv.routines,["button.buenos_dias"]);
  assert.deepEqual(inv.notifications,["notify.echo_speak"]);
  assert.deepEqual(inv.privacy,["select.echo_drop_in"]);
  assert.deepEqual(inv.sensors.map(x=>x.kind).sort(),["alarm","reminder","timer"]);
  assert.equal(inv.players.length,2);
});
test("hidden devices and entities stay out of Alexa directory",()=>{
  const inv=alexaInventory(hass,{entities:["button.buenos_dias","media_player.echo_dormitorio","select.echo_drop_in"]});
  assert.equal(inv.targets.length,1);assert.equal(inv.routines.length,0);assert.equal(inv.privacy.length,0);
});
test("Alexa Devices commands use the documented device_id and text_command fields",()=>{
  const target=alexaInventory(hass).targets.find(x=>x.kind==="official");
  assert.deepEqual(alexaCommandCall(target,"Pon una alarma a las 7:30"),["alexa_devices","send_text_command",{device_id:"echo1",text_command:"Pon una alarma a las 7:30"}]);
  assert.equal(alexaCommandCall(target,"rutina","routine"),null);
});
test("Alexa Media Player supports custom commands and exact routines without a second account",()=>{
  const target=alexaInventory(hass).targets.find(x=>x.kind==="community");
  assert.deepEqual(alexaCommandCall(target,"Pon 5 minutos"),["media_player","play_media",{entity_id:target.id,media_content_type:"custom",media_content_id:"Pon 5 minutos"}]);
  assert.equal(alexaCommandCall(target,"Buenas noches","routine")[2].media_content_type,"routine");
  assert.equal(alexaCommandCall({kind:"community",id:"camera.foo"},"hola"),null);
});
test("announcements and Drop In requests use notification services; no direct call",()=>{
  const target=alexaInventory(hass).targets.find(x=>x.kind==="community");
  assert.deepEqual(alexaNotifyCall(target,"Puedes llamarme","dropin_notification"),["notify","alexa_media",{target:[target.id],message:"Puedes llamarme",data:{type:"dropin_notification"}}]);
  assert.deepEqual(alexaNotifyCall({kind:"notify",id:"notify.echo_speak"},"Hola","native"),["notify","send_message",{entity_id:"notify.echo_speak",message:"Hola"}]);
  assert.equal(alexaNotifyCall(target,"hola","start_call"),null);
});
test("services must be exposed by Home Assistant and empty commands are rejected",()=>{
  assert.equal(alexaServiceAvailable(hass,["notify","alexa_media",{}]),false);
  assert.equal(alexaServiceAvailable({...hass,services:{notify:{alexa_media:{}}}},["notify","alexa_media",{}]),true);
  assert.equal(alexaCommandCall({kind:"official",id:"echo1"}," "),null);
  assert.equal(alexaCommandCall({kind:"official"},"hola"),null);
});
test("Alexa actions can be scheduled as actual native HA automations",async()=>{
  const {buildAutomation,WEEKDAYS}=await import(LIB+"programming.js");
  const inv=alexaInventory(hass);
  const base={name:"Avisar",trigger:"time",time:"08:00",days:WEEKDAYS};
  const cfg=buildAutomation({...base,action:"alexa",alexaTarget:"device:echo1",alexaCommand:"Pon una alarma"},hass.states,inv);
  assert.deepEqual(cfg.action,[{service:"alexa_devices.send_text_command",data:{device_id:"echo1",text_command:"Pon una alarma"}}]);
  assert.deepEqual(buildAutomation({...base,action:"alexa_routine",alexaRoutine:"button.buenos_dias"},hass.states,inv).action,[{service:"button.press",target:{entity_id:"button.buenos_dias"}}]);
  assert.throws(()=>buildAutomation({...base,action:"alexa_routine",alexaRoutine:"button.restart"},hass.states,inv));
});
