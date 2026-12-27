// Use registered Home Assistant integrations only. No API keys, direct cloud calls or microphone capture.
import { h, icon, entityName } from "./util.js";
import { hideMatcher } from "./model.js";
import { openSheet } from "./dialogs.js";
import { openLink } from "./links.js";
import { t } from "./i18n.js";

export const AI_PROVIDERS = [
  ["openai_conversation", "OpenAI / ChatGPT"], ["google_generative_ai_conversation", "Google Gemini"],
  ["ollama", "Ollama (local)"], ["google_assistant_sdk", "Google Assistant SDK"],
  ["alexa_devices", "Alexa Devices"],
];
export function aiEntities(ctx, domain) {
  const hidden = hideMatcher(ctx.hass, ctx.settings.s.hide);
  return Object.keys(ctx.hass.states || {}).filter(id => id.startsWith(domain + ".") && !hidden(id) && !ctx.hass.entities?.[id]?.hidden)
    .sort((a,b) => entityName(ctx.hass,a).localeCompare(entityName(ctx.hass,b)));
}
export function ttsCall(ctx, engine, player, text) {
  if (!ctx.hass.services?.tts?.speak || !aiEntities(ctx,"tts").includes(engine) || !aiEntities(ctx,"media_player").includes(player) || !String(text || "").trim()) return null;
  return { entity_id: engine, media_player_entity_id: player, message: String(text).trim() };
}
export function googleCall(hass, command, player = "") {
  const text = String(command || "").trim();
  return hass.services?.google_assistant_sdk?.send_text_command && text ? { command: text, ...(player && hass.states?.[player] && player.startsWith("media_player.") ? {media_player:player} : {}) } : null;
}
const button = (label, ic, fn) => h("button", { class: "hp-btn ghost", type: "button", onclick: fn }, icon(ic), label);
const field = (label, control) => h("label", { style: { display:"grid", gap:"4px", minWidth:"0" } }, h("small",{},label), control);
const select = (ctx, domain, empty, current, onChange) => {
  const el = h("select",{class:"hp-input",style:{width:"100%",minWidth:"0"}}, h("option",{value:""},empty),
    aiEntities(ctx,domain).map(id => h("option",{value:id},entityName(ctx.hass,id)+" · "+id)));
  el.value = aiEntities(ctx,domain).includes(current) ? current : "";
  el.addEventListener("change",()=>onChange(el.value));
  return el;
};
export function aiSettingsBlock(ctx, onTest) {
  const S = ctx.settings;
  const div = h("div",{style:{display:"grid",gap:"10px"}},
    h("p",{class:"hp-muted small"},t("ai_setup_hint")),
    ...AI_PROVIDERS.map(([domain,label])=>button(label,"mdi:connection",()=>openLink({url:"/config/integrations/dashboard/add?domain="+domain}))),
    button(t("ai_voice_settings"),"mdi:microphone-outline",()=>openLink({url:"/config/voice-assistants"})),
    field(t("ai_agent"),select(ctx,"conversation",t("ai_default"),S.device.aiAgent,v=>S.setDevice("aiAgent",v))),
    field(t("ai_tts"),select(ctx,"tts",t("ai_none"),S.device.aiTts,v=>S.setDevice("aiTts",v))),
    field(t("ai_output"),select(ctx,"media_player",t("ai_none"),S.device.aiOutput,v=>S.setDevice("aiOutput",v))),
    h("small",{class:"hp-muted"},t("ai_screen_hint")),
    button(t("ai_test"),"mdi:message-text-outline",onTest));
  return div;
}
export function openGoogleAssistant(ctx, player = "") {
  if (!ctx.hass.user?.is_admin) return;
  const sheet = openSheet(ctx,{title:"Google Assistant SDK",cls:"small"});
  const input = h("input",{class:"hp-input",type:"text",placeholder:t("ai_google_command"),style:{width:"100%"}});
  const status = h("small",{class:"hp-muted",role:"status"});
  const send = button(t("assist_send"),"mdi:send",async()=>{
    const data = googleCall(ctx.hass,input.value, player && aiEntities(ctx,"media_player").includes(player) ? player : "");
    if (!data) { status.textContent=t("ai_unavailable");return; }
    send.disabled=true;
    try { await ctx.hass.callService("google_assistant_sdk","send_text_command",data);status.textContent=t("ai_sent"); }
    catch {status.textContent=t("assist_failed");}
    finally {send.disabled=false;}
  });
  sheet.body.append(h("p",{class:"hp-muted small"},t("ai_google_hint")),input,send,status,
    button(t("ai_connect"),"mdi:connection",()=>openLink({url:"/config/integrations/dashboard/add?domain=google_assistant_sdk"})));
}
