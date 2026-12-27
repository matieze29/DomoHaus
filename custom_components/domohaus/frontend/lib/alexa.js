// Alexa center: delegates to installed Home Assistant integrations, never stores Amazon credentials.
import { h, icon, entityName, fmtState } from "./util.js";
import { t } from "./i18n.js";
import { openSheet } from "./dialogs.js";
import { openLink } from "./links.js";
import { hideMatcher } from "./model.js";
import { openMoreInfo } from "./domains.js";

const OFFICIAL = "alexa_devices";
const COMMUNITY = "alexa_media";
const unavailable = (st) => !st || st.state === "unavailable" || st.state === "unknown";
const domain = (id) => id.split(".")[0];
const known = (reg) => [OFFICIAL, COMMUNITY].includes(reg?.platform);
const name = (hass, id) => hass.states[id]?.attributes?.friendly_name || entityName(hass, id);
const regKey = (reg) => String(reg?.translation_key || "");
const words = (hass, id) => [id, name(hass, id), regKey(hass.entities?.[id])].join(" ").toLowerCase();
const dropIn = (s) => /drop[ _-]?in|dropin/.test(s);
const sensorKind = (s) => {
  if (/alarm|alarma|wecker|réveil|sveglia/.test(s)) return "alarm";
  if (/timer|temporizador|minuteur|cron[oó]metro|temporitzador/.test(s)) return "timer";
  if (/reminder|recordatorio|recordatori|rappel|erinnerung|promemoria|lembrete/.test(s)) return "reminder";
  return null;
};

/** Only registered Alexa entities; do not guess from a generic media player's name. */
export function alexaInventory(hass, hide) {
  const hidden = hideMatcher(hass, hide);
  const items = Object.keys(hass.states || {}).filter((id) => known(hass.entities?.[id]) && !hass.entities[id].hidden && !hidden(id));
  const targets = new Map(), routines = [], notifications = [], sensors = [], privacy = [], players = [];
  for (const id of items) {
    const reg = hass.entities[id];
    const d = domain(id);
    const st = hass.states[id];
    const info = words(hass, id);
    if (reg.platform === OFFICIAL && reg.device_id && (
      ["media_player", "notify", "event"].includes(d) || (d === "select" && dropIn(info)) || (d === "sensor" && sensorKind(info)))) {
      const device = hass.devices?.[reg.device_id];
      const key = "device:" + reg.device_id;
      if (!targets.has(key)) targets.set(key, { key, kind: "official", id: reg.device_id, label: device?.name_by_user || device?.name || name(hass,id) });
    }
    if (d === "media_player") players.push(id);
    if (reg.platform === COMMUNITY && d === "media_player") {
      const key = "player:" + id;
      targets.set(key, { key, kind: "community", id, label: name(hass,id) });
    }
    // Official integration also registers restart buttons: never offer those as routines.
    if (reg.platform === OFFICIAL && d === "button" && st.attributes?.device_class !== "restart"
      && reg.entity_category !== "config" && !/restart|reiniciar|reboot/.test(regKey(reg))) routines.push(id);
    if (reg.platform === OFFICIAL && d === "notify") notifications.push(id);
    if (reg.platform === OFFICIAL && d === "select" && dropIn(info)) privacy.push(id);
    if (d === "sensor") {
      const kind = sensorKind(info);
      if (kind) sensors.push({ id, kind });
    }
  }
  return { targets: [...targets.values()].sort((a,b) => a.label.localeCompare(b.label)), routines, notifications, sensors, privacy, players };
}

export function alexaCommandCall(target, text, mode = "command") {
  const command = String(text || "").trim();
  if (!target || typeof target.id !== "string" || !command) return null;
  if (target.kind === "official" && mode === "command" && /^[a-zA-Z0-9_-]+$/.test(target.id))
    return ["alexa_devices", "send_text_command", { device_id: target.id, text_command: command }];
  if (target.kind === "community" && /^media_player\.[a-z0-9_]+$/.test(target.id) && ["command", "routine"].includes(mode))
    return ["media_player", "play_media", { entity_id: target.id, media_content_type: mode === "routine" ? "routine" : "custom", media_content_id: command }];
  return null;
}

export function alexaNotifyCall(target, message, mode = "announce") {
  const text = String(message || "").trim();
  if (!target || typeof target.id !== "string" || !text) return null;
  if (target.kind === "notify" && /^notify\.[a-z0-9_]+$/.test(target.id) && mode === "native")
    return ["notify", "send_message", { entity_id: target.id, message: text }];
  if (target.kind === "community" && /^media_player\.[a-z0-9_]+$/.test(target.id) && ["announce", "tts", "dropin_notification"].includes(mode))
    return ["notify", "alexa_media", { target: [target.id], message: text, data: { type: mode } }];
  return null;
}

// Use a currently registered service, not an installed-integration guess.
export function alexaServiceAvailable(hass, call) {
  return !!(call && hass?.services?.[call[0]]?.[call[1]]);
}

export function openAlexa(ctx) {
  if (!ctx.hass.user?.is_admin) return;
  const inv = alexaInventory(ctx.hass, ctx.settings.s.hide);
  const sheet = openSheet(ctx, { title: "Alexa", subtitle: t("alexa_sub"), cls: "qsheet alexa" });
  const button = (label, ic, fn, primary = false) => h("button", { class: "hp-btn " + (primary ? "primary" : "ghost"), type: "button", onclick: fn }, icon(ic), label);
  const field = (label, control) => h("label", { style: { display: "grid", gap: "4px", minWidth: "0" } }, h("small", {}, label), control);
  const select = (options) => h("select", { class: "hp-input", style: { width: "100%", minWidth: "0" } },
    options.map(([value, label]) => h("option", { value }, label)));
  const input = (placeholder) => h("input", { class: "hp-input", type: "text", placeholder, style: { width: "100%" } });
  const block = (...children) => h("div", { style: { display: "grid", gap: "8px", marginBottom: "12px" } }, ...children);
  const status = () => h("small", { class: "hp-muted", role: "status" });
  const showError = (out, key) => { out.textContent = t(key); };
  const submit = async (call, out, btn) => {
    if (!ctx.hass.user?.is_admin || btn?.disabled) return;
    if (!call) return showError(out, "alexa_invalid");
    if (!alexaServiceAvailable(ctx.hass, call)) return showError(out, "alexa_service_missing");
    if (btn) btn.disabled = true;
    out.textContent = t("alexa_sending");
    try {
      await ctx.hass.callService(...call);
      out.textContent = t("alexa_sent"); // Accepted by HA, not proof Alexa understood it.
    } catch { showError(out, "alexa_failed"); }
    finally { if (btn) btn.disabled = false; }
  };
  const go = (url) => { sheet.close(); openLink({ url }); };
  const settings = block(h("p", { class: "hp-muted small" }, t("alexa_setup_hint")),
    button(t("alexa_connect"), "mdi:cog", () => go("/config/integrations/dashboard/add?domain=alexa_devices")),
    button("Alexa Media Player (HACS)", "mdi:github", () => openLink({ url: "https://github.com/alandtse/alexa_media_player" })));
  sheet.body.append(settings);
  const targetOptions = inv.targets.map((a) => [a.key, a.label + " · " + (a.kind === "official" ? "Alexa Devices" : "Alexa Media Player")]);
  if (targetOptions.length) {
    const target = select(targetOptions);
    const mode = select([
      ["command", t("alexa_command")], ["alarm", t("alexa_alarm")], ["timer", t("alexa_timer")],
      ["reminder", t("alexa_reminder")], ["cancel", t("alexa_cancel")], ["routine", t("alexa_routine_command")]
    ]);
    const command = input(t("alexa_command_placeholder"));
    const out = status();
    const updatePreset = () => {
      const value = mode.value;
      command.placeholder = t("alexa_example_" + value);
      command.value = value === "command" || value === "routine" ? "" : t("alexa_example_" + value);
      out.textContent = "";
    };
    mode.addEventListener("change", updatePreset);
    const send = button(t("alexa_send"), "mdi:send", () => {
      const current = alexaInventory(ctx.hass,ctx.settings.s.hide).targets.find((a) => a.key === target.value);
      // The community integration has a dedicated routine command. Official integrations use routine buttons
      // or spoken text commands, so the editable field is forwarded as a command on those targets.
      const type = mode.value === "routine" && current?.kind === "community" ? "routine" : "command";
      submit(alexaCommandCall(current, command.value, type), out, send);
    }, true);
    sheet.body.append(h("h3", {}, t("alexa_commands")), block(
      h("p", { class:"hp-muted small" }, t("alexa_command_hint")), field(t("alexa_device"), target),
      field(t("alexa_type"), mode), field(t("alexa_command"), command), send, out));
    updatePreset();
  } else sheet.body.append(h("p", { class:"hp-muted small" }, t("alexa_no_devices")));

  if (inv.players.length) {
    const list = h("div", { style:{display:"grid",gap:"6px"} });
    for (const id of inv.players) list.append(button(name(ctx.hass,id),"mdi:speaker-wireless",()=>{
      sheet.close();openMoreInfo(ctx.root,id);
    }));
    sheet.body.append(h("h3",{},t("alexa_player_controls")),block(list));
  }
  if (inv.routines.length) {
    const out = status();
    const list = h("div", { style: { display:"grid", gap:"6px" } });
    for (const id of inv.routines) {
      const btn = button(name(ctx.hass,id), "mdi:play-outline", () => {
        if (!alexaInventory(ctx.hass,ctx.settings.s.hide).routines.includes(id) || ctx.hass.states[id]?.state === "unavailable") return showError(out,"alexa_invalid");
        submit(["button","press",{entity_id:id}],out,btn);
      });
      list.append(btn);
    }
    sheet.body.append(h("h3", {}, t("alexa_routines")), block(list,out));
  }
  const notifyTargets = [...inv.notifications.map((id) => ({key:"notify:"+id, kind:"notify",id,label:name(ctx.hass,id)})), ...inv.targets.filter((a)=>a.kind==="community")];
  if (notifyTargets.length) {
    const target = select(notifyTargets.map((a)=>[a.key,a.label+(a.kind==="community"?" · Alexa Media Player":"")]));
    const mode = select([["announce",t("alexa_announce")],["tts",t("alexa_speak")],["dropin_notification",t("alexa_dropin_invite")]]);
    const message = input(t("alexa_message"));
    const out = status();
    const update = () => {
      const isCommunity = notifyTargets.find((a)=>a.key===target.value)?.kind==="community";
      mode.style.display = isCommunity ? "" : "none";
    };
    target.addEventListener("change",update); update();
    const send = button(t("alexa_send_notice"),"mdi:message-text-outline",()=>{
      const inventory = alexaInventory(ctx.hass,ctx.settings.s.hide);
      const selected = notifyTargets.find((a)=>a.key===target.value);
      const current = selected?.kind==="notify" ? inventory.notifications.includes(selected.id) ? selected : null
        : inventory.targets.find((a)=>a.key===target.value);
      const type = current?.kind==="notify" ? "native" : mode.value;
      submit(alexaNotifyCall(current,message.value,type),out,send);
    },true);
    sheet.body.append(h("h3",{},t("alexa_notifications")), block(field(t("alexa_device"),target),mode,
      field(t("alexa_message"),message),send,out,h("small",{class:"hp-muted"},t("alexa_dropin_warning"))));
  }
  if (inv.sensors.length) {
    const list = h("div", { class:"hp-qlist", style:{display:"grid",gap:"6px"} });
    for (const {id,kind} of inv.sensors) {
      const value = h("small",{class:"hp-muted"});
      const update = (hs) => {
        const st = hs.states[id];
        value.textContent = unavailable(st) ? t("alexa_unknown") : fmtState(hs,st) || st.state;
      };
      const row = button(name(ctx.hass,id),kind==="alarm"?"mdi:alarm":kind==="timer"?"mdi:timer-outline":"mdi:bell-outline",()=>{
        sheet.close();openMoreInfo(ctx.root,id);
      });
      list.append(h("div",{style:{display:"grid",gap:"3px"}},row,value));
      update(ctx.hass);sheet.updaters.push(update);
    }
    sheet.body.append(h("h3",{},t("alexa_upcoming")),block(list));
  } else sheet.body.append(h("p",{class:"hp-muted small"},t("alexa_no_sensors")));
  sheet.body.append(h("h3",{},"Drop In"),h("p",{class:"hp-muted small"},t("alexa_dropin_warning")));
  for (const id of inv.privacy) {
    const text = h("small",{class:"hp-muted"});
    const update = (hs) => { const st=hs.states[id];text.textContent=unavailable(st)?t("alexa_unknown"):fmtState(hs,st)||st.state; };
    const btn=button(name(ctx.hass,id),"mdi:shield-account-outline",()=>{sheet.close();openMoreInfo(ctx.root,id);});
    sheet.body.append(block(btn,text));update(ctx.hass);sheet.updaters.push(update);
  }
  sheet.body.append(button(t("alexa_automations"),"mdi:calendar-clock",()=>go("/config/automation")));
}
