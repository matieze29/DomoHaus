// Assist from the header (A294, #207). In the Home Assistant app the button opens the app's own Assist, with
// voice; in a browser a small window of ours sends the text to conversation/process, because Home Assistant's
// dialog can't be opened from a panel of our own.
import { aiEntities, ttsCall } from "./ai.js";
import { h, icon, entityName } from "./util.js";
import { openSheet } from "./dialogs.js";
import { t } from "./i18n.js";

/** What Assist said: the plain speech, or the text of an error; "" for nothing. */
export function assistAnswer(res) {
  const sp = res?.response?.speech;
  return String(sp?.plain?.speech || sp?.ssml?.speech?.replace(/<[^>]*>/g, "") || "").trim();
}

/** The message for the companion app when it brings its own Assist, else null (as Home Assistant's frontend does it). */
export const appAssist = (hass) => (hass?.auth?.external?.config?.hasAssist
  ? { type: "assist/show", payload: { pipeline_id: "last_used", start_listening: true } } : null);

/** The agent and language of the preferred assistant: { agent_id, language } as far as they are known. */
export function preferredAgent(res) {
  const p = res?.pipelines?.find((x) => x.id === res.preferred_pipeline);
  if (!p) return {};
  return { ...(p.conversation_engine ? { agent_id: p.conversation_engine } : {}), ...(p.conversation_language && p.conversation_language !== "*" ? { language: p.conversation_language } : {}) };
}

export function openAssist(ctx, { player = "", textOnly = false } = {}) {
  const isAdmin=!!ctx.hass.user?.is_admin;
  const preferred = isAdmin ? ctx.settings?.device?.aiAgent || "" : "";
  const msg = !textOnly && !player ? appAssist(ctx.hass) : null;
  if (msg) { ctx.hass.auth.external.fireMessage(msg); return; }
  const sheet = openSheet(ctx, { title: "Assist", cls: "small assist" });
  const log = h("div", { class: "hp-as-log", "aria-live": "polite" }, h("div", { class: "hp-as-msg" }, t("assist_hello")));
  const input = h("input", { class: "hp-input", type: "text", placeholder: t("assist_ask"), enterkeyhint: "send", autocomplete: "off" });
  const send = h("button", { class: "hp-round", "aria-label": t("assist_send") }, icon("mdi:send"));
  const available = isAdmin ? aiEntities(ctx,"conversation") : [];
  const select = h("select",{class:"hp-input",style:{width:"100%"}},h("option",{value:""},t("ai_default")),
    available.map(id=>h("option",{value:id},entityName(ctx.hass,id)+" · "+id)));
  select.value=available.includes(preferred)?preferred:"";
  let agent = null;
  let lastAnswer = "";
  const engine=()=>ctx.settings.device.aiTts;
  const output=()=>isAdmin ? player || ctx.settings.device.aiOutput : "";
  const speak=h("button",{class:"hp-btn ghost",type:"button",disabled:true},icon("mdi:volume-high"),t("ai_read"));
  const status=h("small",{class:"hp-muted",role:"status"});
  speak.addEventListener("click",async()=>{
    const data=ttsCall(ctx,engine(),output(),lastAnswer);
    if(!data){status.textContent=t("ai_unavailable");return;}
    speak.disabled=true;
    try{await ctx.hass.callService("tts","speak",data);status.textContent=t("ai_sent");}
    catch{status.textContent=t("assist_failed");}
    finally{speak.disabled=false;}
  });
  let conversation = null;
  let busy = false;
  select.addEventListener("change",()=>{agent=null;conversation=null;lastAnswer="";speak.disabled=true;log.replaceChildren(h("div",{class:"hp-as-msg"},t("assist_hello")));});
  const say = (text, cls = "") => {
    const el = h("div", { class: `hp-as-msg ${cls}` }, text);
    log.append(el);
    log.scrollTop = log.scrollHeight;
    return el;
  };
  const ask = async () => {
    const text = input.value.trim();
    if (!text || busy) return;
    busy = true; select.disabled=true; speak.disabled=true; lastAnswer=""; status.textContent="";
    input.value = "";
    say(text, "me");
    const wait = say("…");
    try {
      if (select.value) agent = {agent_id:select.value};
      else if (!agent) agent = await ctx.hass.callWS({ type: "assist_pipeline/pipeline/list" }).then(preferredAgent).catch(() => ({}));
      const res = await ctx.hass.callWS({ type: "conversation/process", text, language: ctx.hass.language, ...agent, ...(conversation ? { conversation_id: conversation } : {}) });
      conversation = res?.conversation_id || null;
      wait.textContent = assistAnswer(res) || t("assist_done");
      if (res?.response?.response_type === "error") wait.classList.add("bad");
      else {lastAnswer=assistAnswer(res);speak.disabled=!ttsCall(ctx,engine(),output(),lastAnswer);}
    } catch {
      wait.textContent = t("assist_failed");
      wait.classList.add("bad");
    }
    log.scrollTop = log.scrollHeight;
    busy = false; select.disabled=false;
  };
  send.addEventListener("click", ask);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) ask(); });
  sheet.body.append(h("small",{class:"hp-muted"},t("ai_chat_hint")),isAdmin ? select : null,log,h("div", { class: "hp-as-row" }, input, send),
    output() ? h("div",{style:{display:"grid",gap:"6px"}},h("small",{class:"hp-muted"},t("ai_output")+": "+entityName(ctx.hass,output())),speak,status) : null);
  const voice=appAssist(ctx.hass);
  if(voice) sheet.body.append(h("button",{class:"hp-btn ghost",onclick:()=>ctx.hass.auth.external.fireMessage(voice)},icon("mdi:microphone"),t("ai_voice_settings")));
  setTimeout(() => input.focus(), 60);
}
