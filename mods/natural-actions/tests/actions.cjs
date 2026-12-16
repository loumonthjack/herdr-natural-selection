// Run with node. Exercise the actual GPUI handlers without starting a terminal or using a provider.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {execFileSync} = require("node:child_process");
const mods = path.resolve(__dirname, "../..");
const read = file => fs.readFileSync(path.join(mods, file), "utf8");
const source = file => read(file).replace(/^import .*$/gm, "").replace(/export (default )?/g, "");
const saved = new Map();
const clicks = {}, keys = {};
let launcher = false, result;
function element() {
  let id;
  const el = new Proxy({}, {get: (_, method) => (...args) => {
    if (method === "id") id = args[0];
    if (method === "when" && args[0]) args[1](el);
    if (method === "on_click") clicks[id] = args[0];
    if (method === "on_key_down") keys[id] = args[0];
    return el;
  }});
  return el;
}
const cx = {notify(){}, stop_propagation(){}};
const api = {
  View: class {}, div:element, h_flex:element, v_flex:element, svg:element, image:element,
  theme:()=>({}), window:()=>({}), keys:()=>[], spaces:()=>[{active:true,id:"space"}],
  props:()=>({launcher}), closeOverlay(){}, notify(){},
  shared:key=>saved.get(key), setShared:(key,value)=>saved.set(key,value),
  run:(command,args)=>{result = JSON.parse(JSON.stringify({command,args}))}
};
const menu = vm.runInNewContext(source("natural-actions/modes.js") + "\n" +
  source("natural-actions/main.js") + "\nnew NewMenu()",api);
const agents = [
  {key:"codex",run:["codex","--no-daemon"]},
  {key:"claude",run:["claude"]},
  {key:"gemini",run:["agy"]},
  {key:"custom",run:["custom-agent","--profile","my-agent"]}
];
menu.agents = agents.map(a=>({...a,installed:true}));
const policies = JSON.parse(execFileSync("/usr/bin/python3",["-B","-c",
  'import agents,json; print(json.dumps({m:{a:agents.action_args(a,m,False) for a in agents.PROFILES} for m in agents.ACTION_MODES}))'
], {cwd:path.join(mods,"natural-board"), encoding:"utf8"}));
const commands = JSON.parse(read("natural-tabs/mod.json")).palette;
const press = (id,key) => keys[id]({key,modifiers:{}},cx);
async function test() {
  menu.render();
  press("agent-actions","down");
  press("agent-actions","enter");
  assert.equal(saved.get("natural.actions"),"manual");
  for (const [mode,flags] of Object.entries(policies)) {
    const command = commands.find(c=>c.command==="natural-tabs.actions-"+mode);
    let next = command.command.split(".")[1];
    const toolbar = {...api, nextCommand:async()=> {
      if (next) {const c = next; next = null; return c;}
      throw new Error("end of test");
    }};
    saved.clear();
    await assert.rejects(vm.runInNewContext(source("natural-tabs/toolbar.js")+"\nlistenForActions(cx)",{...toolbar,cx}),/end of test/);
    assert.equal(saved.get("natural.actions"),mode);
    saved.clear();
    launcher = false;
    menu.render();
    clicks["action-"+mode]();
    assert.equal(saved.get("natural.actions"),mode);
    launcher = true;
    menu.render();
    agents.forEach(({key,run},i)=>{
      const expected = {command:"tab.new",args:{space:"space",argv:[...run,...(flags[key]||[])]}};
      clicks[key]();
      assert.deepEqual(result,expected);
      result = null;
      press("new-menu",String(i+1));
      assert.deepEqual(result,expected);
    });
    clicks.terminal();
    assert.deepEqual(result,{command:"tab.new",args:{space:"space"}});
  }
  console.log("PASS: picker, palette, + menu, numeric shortcuts, agent policy parity, custom commands and plain terminals.");
}
test().catch(e=>{console.error(e);process.exitCode=1});
