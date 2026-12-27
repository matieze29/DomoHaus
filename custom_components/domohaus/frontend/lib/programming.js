// Home Assistant-native automation editor and quick scheduler. The backend runs the resulting
// automations; no timers or credentials live in this browser.
import { h, icon, entityName, uid } from "./util.js";
import { t } from "./i18n.js";
import { openSheet } from "./dialogs.js";
import { openLink } from "./links.js";
import { hideMatcher } from "./model.js";
import { alexaInventory, alexaCommandCall } from "./alexa.js";

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const SWITCH_DOMAINS = ["light", "switch", "fan", "input_boolean"];
export const ACTION_DOMAINS = [...SWITCH_DOMAINS, "automation", "script", "scene"];
const ENTITY = /^[a-z0-9_]+\.[a-z0-9_]+$/;
const domain = (id) => id.split(".")[0];

/** Build a normal HA automation using legacy-compatible YAML keys (also supported by new HA). */
export function buildAutomation(spec, states, alexa = { targets: [], routines: [] }) {
  const name = String(spec.name || "").trim();
  if (!name) throw new Error("name");
  let trigger;
  if (spec.trigger === "time") {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(spec.time)) throw new Error("time");
    trigger = { platform: "time", at: spec.time + ":00" };
  } else if (spec.trigger === "state") {
    if (!ENTITY.test(spec.source || "") || !states[spec.source] || !String(spec.to || "").trim()) throw new Error("state");
    trigger = { platform: "state", entity_id: spec.source, to: String(spec.to).trim() };
  } else throw new Error("trigger");
  const conditions = [];
  if (spec.trigger === "time") {
    const weekdays = WEEKDAYS.filter((d) => (spec.days || []).includes(d));
    if (!weekdays.length) throw new Error("days");
    if (weekdays.length !== 7) conditions.push({ condition: "time", weekday: weekdays });
  }
  let action;
  if (spec.action === "notification") {
    const message = String(spec.message || "").trim();
    if (!message) throw new Error("message");
    action = { service: "persistent_notification.create", data: { title: name, message } };
  } else if (spec.action === "entity") {
    const id = spec.target || "";
    const d = domain(id);
    if (!ENTITY.test(id) || !states[id] || !ACTION_DOMAINS.includes(d)) throw new Error("target");
    const service = d === "automation" ? "trigger" : SWITCH_DOMAINS.includes(d) && spec.operation === "turn_off" ? "turn_off" : "turn_on";
    action = { service: d + "." + service, target: { entity_id: id }, ...(d === "automation" ? { data: { skip_condition: false } } : {}) };
  } else if (spec.action === "alexa") {
    const target = alexa.targets.find((a) => a.key === spec.alexaTarget);
    const call = alexaCommandCall(target, spec.alexaCommand, spec.alexaMode === "routine" && target?.kind === "community" ? "routine" : "command");
    if (!call) throw new Error("alexa");
    action = { service: call[0] + "." + call[1], data: call[2] };
  } else if (spec.action === "alexa_routine") {
    if (!alexa.routines.includes(spec.alexaRoutine) || !states[spec.alexaRoutine]) throw new Error("alexa routine");
    action = { service: "button.press", target: { entity_id: spec.alexaRoutine } };
  } else throw new Error("action");
  return { alias: name, description: "Created with DomoHaus", trigger: [trigger], condition: conditions, action: [action], mode: "single" };
}

export function visibleProgrammingEntities(ctx) {
  const hass = ctx.hass;
  const hidden = hideMatcher(hass, ctx.settings.s.hide);
  return Object.keys(hass.states || {}).filter((id) => ENTITY.test(id) && !hidden(id) && !hass.entities?.[id]?.hidden)
    .sort((a, b) => entityName(hass, a).localeCompare(entityName(hass, b)));
}

export function openProgramming(ctx) {
  if (!ctx.hass.user?.is_admin) return;
  const sheet = openSheet(ctx, { title: t("program_title"), subtitle: t("program_sub"), cls: "qsheet" });
  const controlStyle = { width: "100%", minWidth: "0" };
  const button = (label, ic, fn) => h("button", { class: "hp-btn ghost", type: "button", onclick: fn }, icon(ic), label);
  const field = (name, control) => h("label", { style: { display: "grid", gap: "4px", minWidth: "0" } }, h("small", {}, name), control);
  const select = (items) => h("select", { class: "hp-input", style: controlStyle }, items.map(([value, name]) => h("option", { value }, name)));
  const input = (type, value = "") => h("input", { class: "hp-input", type, value, style: controlStyle });
  const go = (path) => { sheet.close(); openLink({ url: path }); };
  const native = button(t("program_full"), "mdi:cog-outline", () => go("/config/automation"));
  const blank = button(t("program_new_native"), "mdi:plus", () => go("/config/automation/edit/new"));
  const ids = visibleProgrammingEntities(ctx);
  const options = (values) => [["", t("program_pick")], ...values.map((id) => [id, entityName(ctx.hass, id) + " · " + id])];
  const name = input("text");
  const trigger = select([["time", t("program_time")], ["state", t("program_state")]]);
  const time = input("time", "07:00");
  const checks = WEEKDAYS.map((d) => [d, h("input", { type: "checkbox", checked: true })]);
  const weekdays = h("div", { style: { display: "flex", flexWrap: "wrap", gap: "10px" } }, checks.map(([d, c]) => h("label", {}, c, " ", t("program_" + d))));
  const source = select(options(ids));
  const state = input("text");
  state.placeholder = "on / off / open / closed";
  const current = h("small", { class: "hp-muted" });
  source.addEventListener("change", () => { current.textContent = ctx.hass.states[source.value]?.state ?? ""; });
  const timeFields = h("div", { style: { display: "grid", gap: "8px" } }, field(t("program_time"), time), weekdays);
  const stateFields = h("div", { style: { display: "grid", gap: "8px" } }, field(t("program_source"), source), current, field(t("program_to"), state));
  const alexa = alexaInventory(ctx.hass, ctx.settings.s.hide);
  const action = select([["notification", t("program_notification")], ["entity", t("program_entity_action")],
    ...(alexa.targets.length ? [["alexa", t("alexa_command")]] : []), ...(alexa.routines.length ? [["alexa_routine", t("alexa_routines")]] : [])]);
  const alexaTarget = select(alexa.targets.map((a) => [a.key, a.label + " · " + (a.kind === "official" ? "Alexa Devices" : "Alexa Media Player")]));
  const alexaMode = select([["command",t("alexa_command")],["routine",t("alexa_routine_command")]]);
  const alexaCommand = input("text");
  alexaCommand.placeholder = t("alexa_example_command");
  const alexaRoutine = select(options(alexa.routines));
  const alexaFields = h("div", { style: { display: "grid", gap: "8px" } }, field(t("alexa_device"),alexaTarget),field(t("alexa_type"),alexaMode),field(t("alexa_command"),alexaCommand));
  const alexaRoutineField = field(t("alexa_routines"), alexaRoutine);
  const message = input("text");
  const target = select(options(ids.filter((id) => ACTION_DOMAINS.includes(domain(id)))));
  const operation = select([["turn_on", t("program_turn_on")], ["turn_off", t("program_turn_off")]]);
  const targetFields = h("div", { style: { display: "grid", gap: "8px" } }, field(t("program_target"), target), operation);
  const messageField = field(t("program_message"), message);
  const update = () => {
    timeFields.hidden = trigger.value !== "time";
    stateFields.hidden = trigger.value !== "state";
    messageField.hidden = action.value !== "notification";
    targetFields.hidden = action.value !== "entity";
    alexaFields.style.display = action.value === "alexa" ? "grid" : "none";
    alexaRoutineField.style.display = action.value === "alexa_routine" ? "grid" : "none";
    // Inline display:grid would override the browser user-agent hidden style.
    timeFields.style.display = timeFields.hidden ? "none" : "grid";
    stateFields.style.display = stateFields.hidden ? "none" : "grid";
    messageField.style.display = messageField.hidden ? "none" : "grid";
    targetFields.style.display = targetFields.hidden ? "none" : "grid";
    operation.hidden = !SWITCH_DOMAINS.includes(domain(target.value));
    operation.style.display = operation.hidden ? "none" : "";
  };
  for (const control of [trigger, action, target]) control.addEventListener("change", update);
  update();
  const status = h("div", { role: "status", class: "hp-muted" });
  const save = h("button", { class: "hp-btn primary", type: "button" }, icon("mdi:check"), t("program_save"));
  save.addEventListener("click", async () => {
    if (!ctx.hass.user?.is_admin || save.disabled) return;
    let config;
    try {
      config = buildAutomation({ name: name.value, trigger: trigger.value, time: time.value, days: checks.filter(([, c]) => c.checked).map(([d]) => d),
        source: source.value, to: state.value, action: action.value, message: message.value, target: target.value, operation: operation.value,
        alexaTarget: alexaTarget.value, alexaCommand: alexaCommand.value, alexaMode: alexaMode.value, alexaRoutine: alexaRoutine.value }, ctx.hass.states, alexaInventory(ctx.hass, ctx.settings.s.hide));
    } catch { status.textContent = t("program_invalid"); return; }
    const currentIds = visibleProgrammingEntities(ctx);
    if ((trigger.value === "state" && !currentIds.includes(source.value)) || (action.value === "entity" && !currentIds.includes(target.value))) {
      status.textContent = t("program_invalid"); return;
    }
    const id = "domohaus_" + Date.now() + "_" + uid();
    save.disabled = true;
    status.textContent = t("program_saving");
    try {
      await ctx.hass.callApi("POST", "config/automation/config/" + id, config);
      status.replaceChildren(t("program_saved"), " ", button(t("program_edit"), "mdi:pencil-outline", () => go("/config/automation/edit/" + encodeURIComponent(id))));
      // Do not execute anything now or change an existing automation.
    } catch {
      status.textContent = t("program_failed");
      save.disabled = false;
    }
  });
  const form = h("div", { style: { display: "grid", gap: "10px" } },
    field(t("program_name"), name), field(t("program_trigger"), trigger), timeFields, stateFields,
    field(t("program_action"), action), messageField, targetFields, alexaFields, alexaRoutineField, save, status);
  const list = h("div", { class: "hp-qlist", style: { display: "grid", gap: "5px" } });
  for (const id of ids.filter((id) => domain(id) === "automation")) {
    const confId = ctx.hass.states[id]?.attributes.id;
    list.append(button(entityName(ctx.hass, id), "mdi:robot-outline", () => go(confId ? "/config/automation/edit/" + encodeURIComponent(confId) : "/config/automation/show/" + encodeURIComponent(id))));
  }
  sheet.body.append(h("div", { style: { display: "flex", flexWrap: "wrap", gap: "8px" } }, native, blank),
    h("h3", {}, t("program_quick")), h("p", { class: "hp-muted small" }, t("program_hint")), form,
    h("h3", {}, t("program_existing")), list);
}
