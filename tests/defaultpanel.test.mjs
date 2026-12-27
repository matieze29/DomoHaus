// The old /domohausphone address as HA's default dashboard moves to /domohausmobile (#113).
import { test } from "node:test";
import assert from "node:assert/strict";
import { LIB } from "./fake.mjs";

const { defaultPanelFixes, moveDefaultPanel, isStartPanel, panelPathOf } = await import(LIB + "defaultpanel.js");

test("only places that name the old address change; the system default only for an admin", () => {
  const from = "domohausphone";
  assert.deepEqual(defaultPanelFixes({ user: "domohausphone", system: "domohausphone", local: "domohausphone", from, isAdmin: true }), ["user", "system", "local"]);
  assert.deepEqual(defaultPanelFixes({ user: "domohausphone", system: "domohausphone", local: null, from, isAdmin: false }), ["user"]);
  assert.deepEqual(defaultPanelFixes({ user: "lovelace", system: "domohaus", local: "map", from, isAdmin: true }), []);
  assert.deepEqual(defaultPanelFixes({ user: undefined, system: undefined, local: "domohausphone", from, isAdmin: false }), ["local"]);
});

test("the user record keeps its other fields when the default moves", async () => {
  const calls = [];
  const data = { user: { default_panel: "domohausphone", time_format: "24", language: "de" }, system: { default_panel: "lovelace" } };
  const hass = { user: { is_admin: true }, callWS: async (m) => {
    calls.push(m);
    const scope = m.type.includes("user") ? "user" : "system";
    if (m.type.startsWith("frontend/get_")) return { value: data[scope] };
    return null;
  } };
  globalThis.localStorage = { getItem: () => null, setItem: () => {} };
  const fixes = await moveDefaultPanel(hass, "domohausphone", "domohausmobile");
  assert.deepEqual(fixes, ["user"]);
  const set = calls.find((c) => c.type === "frontend/set_user_data");
  assert.deepEqual(set.value, { default_panel: "domohausmobile", time_format: "24", language: "de" });
  assert.ok(!calls.some((c) => c.type === "frontend/set_system_data"));
});

test("A227: the start page switch saves the DomoHausMobile's new address and knows both names", () => {
  assert.equal(panelPathOf("domohausphone"), "domohausmobile");
  assert.equal(panelPathOf("domohaus"), "domohaus");
  assert.equal(panelPathOf("domohaussecurity"), "domohaussecurity");
  assert.equal(isStartPanel("domohausmobile", "domohausphone"), true);
  assert.equal(isStartPanel("domohausphone", "domohausphone"), true);
  assert.equal(isStartPanel("domohaus", "domohausphone"), false);
  assert.equal(isStartPanel("domohaus", "domohaus"), true);
  assert.equal(isStartPanel("domohausmobile", "domohaus"), false);
  assert.equal(isStartPanel(undefined, "domohaus"), false);
  assert.equal(isStartPanel("domohaussecurity", "domohaussecurity"), true);
});
