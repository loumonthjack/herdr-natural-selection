// Exercise the real ticket preferences and popup placement with in-memory Herdr state.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "../choices.js"), "utf8")
  .replace(/^import .*$/gm, "").replace(/export /g, "");
const prefs = new Map();
const api = {
  shared: key => prefs.get(key),
  setShared: (key, value) => prefs.set(key, value),
  openOverlay: overlay => { api.menu = overlay; },
  window: {viewport_size: () => ({width: 900, height: 720})},
  settings: () => ({zoom: 1})
};
const board = vm.runInNewContext(source + "\n({selection,setStep,choose,menuFrame})", api);
const profiles = {auto:{models:{astra:"Astra"}, efforts:["low","medium","high"]}};
const a = {site:"a.example.org",profiles}, b = {site:"b.example.org",profiles};
const key = "LUNA-17";
assert.equal(board.selection(a,key).folder, undefined);
board.setStep(a,key,"work",false);
assert.equal(board.selection(a,key).steps.includes("work"),false);
assert.equal(board.selection(b,key).steps.includes("work"),true);
prefs.set("natural-board.folders." + a.site, ["/sample/shop"]);
const bounds = {x:100,y:210,width:230,height:32};
board.choose(a,key,"folder",bounds);
assert.equal(api.menu.props.site,a.site);
assert.equal(api.menu.props.entries[0].label,"shop");
assert.equal(api.menu.at.y,246);
board.choose(b,key,"folder",bounds);
assert.equal(api.menu.props.entries.length,1);
assert.equal(api.menu.props.entries[0].id,"+");
const bottom = board.menuFrame({...bounds,y:670},"agent",4,{width:900,height:720},1.25);
assert.equal(bottom.at.y + bottom.height*1.25,665);
console.log("PASS: site-specific ticket and folder preferences, empty setup, anchored menus and zoom.");
