// A native HA automation, rather than a timer tied to the dashboard's browser.
import { h, icon, entityName } from "./util.js";
import { t } from "./i18n.js";
import { openSheet } from "./dialogs.js";
import { openLink } from "./links.js";
import { manualPickupDate, WASTE_REPEATS } from "./waste.js";
import { alexaInventory, alexaNotifyCall, alexaServiceAvailable } from "./alexa.js";

export function wasteReminderId(entry) {
  return typeof entry?.id === "string" && /^[a-zA-Z0-9_-]+$/.test(entry.id) ? "domohaus_waste_"+entry.id : null;
}
export function existingWasteReminder(ctx, entry) {
  const id = wasteReminderId(entry);
  return !!id && Object.entries(ctx.hass.states || {}).some(([key,st])=>key.startsWith("automation.") && st.attributes?.id===id);
}
// Jinja values are from a validated ISO date and numeric offset only. Labels are literal, not templates.
const literal = s => String(s).replace(/[{}]/g, c => c === "{" ? "（" : "）");
export function buildWasteReminder(entry, { time, lead, title, message, extra = null }) {
  if (!manualPickupDate(entry.date) || !WASTE_REPEATS.includes(entry.repeat) || ![0,1,2,3,7].includes(lead)
      || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !String(title || "").trim() || !String(message || "").trim()) throw new Error("invalid");
  const expr = "{% set n = (now().date() - strptime('"+entry.date+"', '%Y-%m-%d').date()).days + "+lead+" %}{{ "+(entry.repeat ? "n >= 0 and n % "+entry.repeat+" == 0" : "n == 0")+" }}";
  return { alias: literal(title), description:"DomoHaus scheduled collection reminder", trigger:[{platform:"time",at:time+":00"}],
    condition:[{condition:"template",value_template:expr}],
    action:[{service:"persistent_notification.create",data:{title:literal(title),message:literal(message)}}, ...(extra ? [{service:extra[0]+"."+extra[1],data:extra[2]}] : [])],mode:"single" };
}
export function openWasteReminder(ctx, entry) {
  if (!ctx.hass.user?.is_admin) return;
  const id = wasteReminderId(entry);
  if (!id) return;
  const sheet = openSheet(ctx,{title:t("waste_reminder"),cls:"small"});
  const btn = (label,ic,fn)=>h("button",{class:"hp-btn ghost",type:"button",onclick:fn},icon(ic),label);
  const edit = ()=>{sheet.close();openLink({url:"/config/automation/edit/"+encodeURIComponent(id)});};
  if (existingWasteReminder(ctx,entry)) {
    sheet.body.append(h("p",{class:"hp-muted"},t("waste_reminder_exists")),btn(t("program_edit"),"mdi:pencil-outline",edit));return;
  }
  const time = h("input",{class:"hp-input",type:"time",value:"19:00",style:{width:"100%"}});
  const lead = h("select",{class:"hp-input",style:{width:"100%"}},[0,1,2,3,7].map(n=>h("option",{value:String(n)},n===0?t("waste_same_day"):t("waste_days_before",{n}))));
  lead.value="1";
  const inv = alexaInventory(ctx.hass,ctx.settings.s.hide);
  const targets = [
    ...inv.notifications.map(id=>({id,kind:"notify",label:entityName(ctx.hass,id)})),
    ...inv.targets.filter(x=>x.kind==="community")].filter(x=>alexaServiceAvailable(ctx.hass,alexaNotifyCall(x,"test",x.kind==="notify"?"native":"announce")));
  const output = h("select",{class:"hp-input",style:{width:"100%"}},h("option",{value:""},t("waste_ha_only")),
    targets.map((x,i)=>h("option",{value:"alexa:"+i}, "Alexa · "+x.label)),
    Object.keys(ctx.hass.services?.notify || {}).filter(k=>/^mobile_app_[a-z0-9_]+$/.test(k)).map(k=>h("option",{value:"mobile:"+k},k)),
    ctx.hass.services?.notify?.google_assistant_sdk ? h("option",{value:"google"},"Google Assistant · "+t("waste_google_all")):null);
  const status = h("small",{role:"status",class:"hp-muted"});
  const title = entry.label || t("waste_type_"+entry.kind);
  const save = btn(t("program_save"),"mdi:bell-plus-outline",async()=>{
    if (existingWasteReminder(ctx,entry)) {status.replaceChildren(t("waste_reminder_exists"),btn(t("program_edit"),"mdi:pencil-outline",edit));return;}
    const message = literal(t("waste_reminder_message",{name:title,n:Number(lead.value)}));
    const value=output.value;
    const selected = value.startsWith("alexa:") ? targets[Number(value.slice(6))] : null;
    const extra = selected ? alexaNotifyCall(selected,message,selected.kind==="notify"?"native":"announce")
      : value.startsWith("mobile:") ? ["notify",value.slice(7),{message}]
      : value==="google" ? ["notify","google_assistant_sdk",{message}] : null;
    if(value && !alexaServiceAvailable(ctx.hass,extra)) {status.textContent=t("ai_unavailable");return;}
    let config;
    try {config=buildWasteReminder(entry,{time:time.value,lead:Number(lead.value),title:t("waste_reminder")+": "+title,message,extra});}
    catch {status.textContent=t("program_invalid");return;}
    save.disabled=true;status.textContent=t("program_saving");
    try {
      // Check the native config too: a disabled/not-loaded automation must not be overwritten.
      const prior = await ctx.hass.callApi("GET","config/automation/config/"+id).catch(e=>{
        if(e?.status_code===404 || e?.status===404 || e?.body?.status===404) return null;
        throw e;
      });
      if(prior) {status.replaceChildren(t("waste_reminder_exists"),btn(t("program_edit"),"mdi:pencil-outline",edit));return;}
      await ctx.hass.callApi("POST","config/automation/config/"+id,config);
      status.replaceChildren(t("program_saved"),btn(t("program_edit"),"mdi:pencil-outline",edit));
    } catch {status.textContent=t("program_failed");save.disabled=false;}
  });
  const field=(label,control)=>h("label",{style:{display:"grid",gap:"4px"}},h("small",{},label),control);
  sheet.body.append(h("p",{class:"hp-muted"},title+" · "+entry.date+" · "+t("waste_repeat_"+entry.repeat)),
    h("p",{class:"hp-muted small"},t("waste_reminder_hint")),field(t("program_time"),time),field(t("waste_lead"),lead),field(t("ai_output"),output),save,status);
}
