// Run with Node. Exercise the mod's handlers without a running Herdr session.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const read = name => readFileSync(join(__dirname, "..", name), "utf8");
const source = read("main.js").replace(/^import .*$/gm, "").replace("export default ", "");
const { palette } = JSON.parse(read("mod.json"));
const controls = new Map();
const options = { tab_orbit: true, field_terms: true };
const tabs = [{ active: true, id: "one", index: 1 }, { id: "two", index: 2 }];
let dispatch, lastCommand, stopped;
function element() {
  const record = {};
  const el = new Proxy({}, { get: (_, key) => (...args) => {
    if (key === "id") controls.set(args[0], record);
    if (key === "when" && args[0]) args[1](el);
    if (key === "on_click") record.click = args[0];
    if (key === "on_mouse_down") record[args[0]] = args[1];
    if (key === "accessibility_label") record.label = args[0];
    if (key === "opacity") record.opacity = args[0];
    return el;
  }});
  return el;
}
const cx = {
  notify() {}, stop_propagation() { stopped = true; },
  spawn(task) { task(cx).catch(error => { throw error; }); }
};
const view = vm.runInNewContext(source + "\nnew NaturalSelection()", {
  View: class {}, div: element, h_flex: element, v_flex: element, image: element, svg: element,
  layoutOptions: () => options, settings: () => ({ zoom: 1.5 }), theme: () => ({}),
  spaces: () => [{ active: true, tabs }], panes: () => [], checking: () => false,
  nextCommand: () => new Promise(resolve => { dispatch = resolve; }),
  run(cmd, args) { lastCommand = [cmd, args.id]; }
});
function render() {
  controls.clear();
  view.render();
}
function click(id) {
  controls.get(id).click({}, cx);
  render();
}
function checkState(label, closed) {
  assert.equal(controls.get("helix").label, label);
  assert.equal(controls.get(closed ? "luna-egg" : "luna").label, label);
  assert.equal(controls.get(closed ? "luna" : "luna-egg").click, undefined);
  for (const part of ["crown", "base"]) assert.equal(controls.get("shell-" + part).opacity, Number(closed));
  assert.equal(controls.get("luna").opacity, Number(!closed));
}
async function command(name) {
  const item = palette.find(item => item.command === "natural-selection." + name);
  dispatch(item.command.split(".")[1]);
  await new Promise(resolve => setImmediate(resolve));
  render();
}
async function test() {
  view.init({}, cx);
  render();
  checkState("Hatch Luna", true);
  click("luna-egg");
  checkState("Let Luna land", false);
  click("orbit-two");
  assert.deepEqual(lastCommand, ["tab.select", "two"]);
  const origin = view.corner;
  click("luna");
  assert.notEqual(view.corner, origin);
  checkState("Wake Luna", false);
  click("helix");
  checkState("Let Luna land", false);
  controls.get("helix").right({}, cx);
  assert.ok(stopped);
  render();
  checkState("Hatch Luna", true);
  click("helix");
  checkState("Let Luna land", false);
  await command("luna");
  checkState("Wake Luna", false);
  await command("luna");
  checkState("Let Luna land", false);
  await command("reset-egg");
  checkState("Hatch Luna", true);

  view.width = 207 * 1.5;
  render();
  assert.ok(!controls.has("luna-egg") && controls.has("orbit-one"));
  view.width = 268 * 1.5;
  options.tab_orbit = false;
  render();
  assert.ok(!controls.has("luna-egg") && !controls.has("helix"));
  options.tab_orbit = true;
  render();
  checkState("Hatch Luna", true);
  console.log("Luna pointer, palette, tab selection and compact sidebar checks passed.");
}
test().catch(e => { console.error(e); process.exitCode = 1; });
