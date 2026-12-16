import { View, div } from "gpui-kit";
import { h_flex, v_flex, InputState, Input, Checkbox } from "gpui-base";
import { exec, appHome, checking, closeOverlay, props, run, shared, theme, settings, layoutOptions, spaces } from "herdr";
import { choose, folderName, glyph, phases, renderMenu, selection, setStep, symbol, title } from "./choices.js";

const lanes = [
  ["todo", "To do", "muted"], ["active", "In progress", "working"],
  ["review", "In review", "idle"], ["done", "Done", "done"]
];
const running = r => ["Starting", "Routing", "Launching", "Planning", "Investigating", "Implementing", "Reviewing", "Awaiting input"].includes(r?.stage);
const actionLabels = { "full-auto": "Full auto", limited: "Limited", manual: "Manual" };
function actionMode() {
  const value = shared("natural.actions");
  return Object.hasOwn(actionLabels, value) ? value : "limited";
}
const close = () => closeOverlay(props().overlay);
const shortTime = d => [d.getHours(), d.getMinutes()].map(n => String(n).padStart(2,"0")).join(":");
const spacer = () => div().flex_1();
const text = (s, size, ink) => div().text_size(size).text_color(ink).child(s);
const row = () => h_flex().items_center().min_w(0);
const dot = color => div().size(8).flex_none().rounded_full().bg(color);

async function bridge(...args) {
  const script = appHome() + "/mods/natural-board/board.py";
  const response = await exec("/usr/bin/python3", ["-B", script, ...args], {timeout:185000});
  if (response.code !== 0) throw new Error(response.stderr.trim() || "The board helper could not run.");
  return JSON.parse(response.stdout);
}

function button(t, id, hint, click, primary = false) {
  return row().id(id).h(31).px(9).gap(6).flex_none().justify_center().rounded(7).text_size(12.5).font_medium()
    .text_color(primary ? t.accent_foreground : t.muted).when(primary, b => b.bg(t.accent))
    .accessibility_label(hint).tooltip(hint)
    .when(Boolean(click), b => b.cursor_pointer().hover(s => primary ? s.opacity(0.85) : s.bg(t.hover).text_color(t.foreground))
      .on_click((e,cx) => {cx.stop_propagation(); click(cx);}))
    .when(!click, b => b.opacity(0.55));
}

export default class JiraBoard extends View {
  init(_props, cx) {
    if (props()?.menu) return;
    this.all = false;
    this.filter = "";
    this.limit = {};
    this.input = InputState.new({placeholder:"Search by key or title"});
    this.input.on("change", (_e, cx) => {
      this.filter = this.input.value().trim().toLowerCase();
      cx.notify();
    });
    if (checking()) return;
    this.reload(cx);
    cx.timer.every(300000, cx => this.reload(cx));
    cx.timer.every(4000, cx => {
      if (!this.data || this.busy || this.polling || !Object.values(this.data.runs).some(running)) return;
      this.polling = true;
      const snapshot = this.data;
      cx.spawn(async cx => {
        try {
          const runs = await bridge("status", snapshot.site);
          if (this.data === snapshot && !this.busy) this.data.runs = runs;
        } catch(e) { this.error = e.message; }
        this.polling = false;
        cx.notify();
      });
    });
  }

  reload(cx, all = this.all) {
    if (this.loading || this.busy) return;
    this.loading = true;
    this.error = "";
    this.pendingScope = all;
    cx.notify();
    cx.spawn(async cx => {
      try {
        const result = await bridge("list", all ? "all" : "open");
        if (this.data?.site !== result.site) {
          this.selected = null;
          this.group = null;
          this.showDetail = false;
        }
        this.data = result;
        this.synced = shortTime(new Date());
        this.all = all;
        this.details = null;
      } catch(e) { this.error = e.message; }
      this.loading = false;
      cx.notify();
    });
  }

  delegate(cx, key) {
    if (this.busy || this.loading || running(this.data.runs[key])) return;
    const {folder, agent, model, effort, steps} = selection(this.data, key);
    if (!folder || !steps.length || !this.data.profiles[agent].available) return;
    const mode = actionMode();
    this.busy = key;
    this.error = "";
    cx.notify();
    cx.spawn(async cx => {
      try {
        this.data.runs[key] = await bridge("start", this.data.site, key, folder, agent, model, effort, steps.join(","), mode);
      } catch(e) { this.error = e.message; }
      this.busy = null;
      cx.notify();
    });
  }

  describe(cx, key) {
    if (this.details?.key === key) {
      this.details = null;
      cx.notify();
      return;
    }
    const detail = this.details = {key, text:"Reading Jira…"};
    cx.notify();
    cx.spawn(async cx => {
      try {
        const issue = await bridge("detail", this.data.site, key);
        detail.text = issue.description || "This ticket has no description.";
      } catch(e) { detail.text = e.message; }
      cx.notify();
    });
  }

  header(t, count, wide) {
    const label = actionLabels[actionMode()];
    const tab = (label, all) => button(t, "scope-" + label, all ? "Include completed tickets" : "Open tickets",
        this.loading || this.busy ? null : cx => this.reload(cx, all))
      .when((this.loading ? this.pendingScope : this.all) === all, b => b.bg(t.selected).text_color(t.foreground)).child(label);
    return row().h(72).px(20).gap(12).flex_none().bg(t.popover).border_b(1).border_color(t.border)
      .child(row().size(36).rounded(10).flex_none().justify_center().bg(t.selected)
        .child(glyph("natural-board/board",21).text_color(t.accent)))
      .child(v_flex().gap(2).min_w(0)
        .child(text("Jira board", 18, t.foreground).font_semibold().truncate())
        .child(text("Assigned to me" + (this.data ? " · " + count : ""), 12, t.muted).truncate()))
      .child(spacer())
      .child(button(t, "agent-actions", "Agent actions · " + label + " for all new agents",
        () => run("mod.open", {name:"natural-actions"})).bg(t.selected).text_color(t.accent)
        .child(glyph("natural-actions/actions",16))
        .when((this.width || 1300) >= 860, b => b.child(label).child(glyph("workspace-chrome/chevron-down",12))))
      .when(wide, el => el.child(row().id("search").w(236).h(34).px(10).gap(8).bg(t.canvas)
        .rounded(8).text_color(t.muted).child(glyph("workspace-chrome/search"))
        .child(Input.new(this.input).flex_1().h_full().text_size(12.5).text_color(t.foreground))))
      .child(row().p(3).rounded(9).bg(t.chrome).child(tab("Open",false)).child(tab("All",true)))
      .child(button(t,"reload","Refresh Jira",this.loading || this.busy ? null : cx => this.reload(cx))
        .child(glyph("natural-board/refresh",17).when(Boolean(this.loading), s => s.spin(950))))
      .child(div().w(1).h(20).bg(t.border))
      .child(button(t,"close","Close board (Esc)",close).child(glyph("workspace-chrome/x",17)));
  }

  ecosystems(t, groups, active) {
    const name = layoutOptions().field_terms ? "All ecosystems" : "All workspaces";
    return row().id("ecosystems").h(43).px(18).gap(6).flex_none().bg(t.popover).overflow_x_scroll()
      .border_b(1).border_color(t.border).child(glyph("workspace-chrome/folder").text_color(t.muted))
      .children([null, ...groups.keys()].map((folder, index) =>
        button(t, "group-" + index, folder || name, cx => {
          this.group = folder;
          this.showDetail = false;
          cx.notify();
        }).when(active === folder, b => b.bg(t.selected).text_color(t.foreground))
          .child(folder ? folderName(folder) + " · " + groups.get(folder) : name)));
  }

  // ClickEvent has no coordinates. Save the painted bounds on press, including
  // any scroll offset, and keep normal click-on-release behaviour.
  dropdown(t, id, hint, click) {
    return button(t, id, hint, click && (cx => {
      const bounds = this.pressed?.id === id ? this.pressed.bounds : null;
      this.pressed = null;
      click(cx, bounds);
    })).when(Boolean(click), b => b.on_mouse_down("left", e => {
      this.pressed = {id, bounds:e.bounds};
    }));
  }

  checkboxes(t, key, location) {
    const job = this.data.runs[key];
    const locked = this.busy === key || running(job);
    const steps = (running(job) && job.phases) || selection(this.data,key).steps;
    return row().flex_wrap().justify_between().gap(5).flex_none()
      .children(phases.map(([id,label,hint]) => {
        const on = steps.includes(id);
        const control = Checkbox.new(location + "-" + key + "-" + id).checked(on).disabled(locked)
          .flex().flex_row().items_center().gap(5).h(24).flex_none().rounded(4)
          .accessibility_label(label + " for " + key)
          .when(!locked,b => b.cursor_pointer().hover(s => s.bg(t.hover)).focus(s => s.bg(t.selected)))
          .when(locked,b => b.opacity(0.65))
          .on_change((checked,cx) => {
            cx.stop_propagation();
            if (locked) return;
            setStep(this.data,key,id,checked);
            this.selected = key;
            cx.notify();
          })
          .child(row().size(14).rounded(4).justify_center().border_1()
            .border_color(on ? t.accent : t.input).bg(on ? t.accent : t.surface)
            .when(on,b => b.child(glyph("workspace-chrome/check",12).text_color(t.accent_foreground))))
          .child(text(label,11.5,on ? t.foreground : t.muted));
        // GPUI wires hover listeners on the container surrounding a checkbox.
        return row().flex_none().tooltip(hint).child(control);
      }));
  }

  card(t, item, selected, narrow) {
    const {key, priority, type, status} = item;
    const pref = selection(this.data, key);
    const job = this.data.runs[key];
    const label = (pref.agent === "auto" ? "Auto · " : "") + title(pref.model) + " · " + title(pref.effort);
    const pick = cx => { this.selected = key; this.showDetail = true; cx.notify(); };
    const active = key === selected;
    const ink = type === "Story" ? t.done : type === "Epic" ? t.idle : t.working;
    return v_flex().id("card-" + key).w_full().flex_none().p(13).gap(10).rounded(11)
      .bg(t.surface).border_1().border_color(active ? t.accent : t.border)
      .cursor_pointer().hover(s => s.border_color(t.accent))
      .accessibility_label(key + " " + item.title).on_click((_e, cx) => pick(cx))
      .child(row().gap(7)
        .child(text(type, 11, ink).font_medium().px(6).py(2).rounded(5).bg(ink+"15").flex_none())
        .child(text(key, 11.5, active ? t.accent : t.muted).font_family("Geist Mono").font_medium())
        .child(spacer())
        .when(Boolean(priority && priority !== "-"), b => b.child(text(priority,11.5,t.dim).tooltip("Jira priority"))))
      .child(text(item.title.trim(),14,t.foreground).font_medium().line_height("19px").whitespace_normal()
        .max_h(58).overflow_hidden().tooltip(item.title))
      .child(row().gap(7).child(text(status,11.5,t.muted).truncate().min_w(0))
        .when(Boolean(job), b => b.child(spacer()).child(text(job.stage,11.5,running(job) ? t.working : t.accent).truncate())))
      .child(this.dropdown(t,"configure-" + key, "Choose agent for " + key, (cx, bounds) => {
        pick(cx);
        if (!narrow && !running(job)) choose(this.data, key, "agent", bounds);
      }).w_full().justify_between().bg(active ? t.selected : t.chrome)
        .child(symbol(running(job) ? job.activeAgent || job.agent : pref.agent))
        .child(text(running(job) ? title(job.activeModel || job.model) + " · " + job.stage : label,12,t.foreground).flex_1().min_w(0).truncate())
        .child(glyph("workspace-chrome/" + (narrow || running(job) ? "chevron-right" : "chevron-down"),14)))
      .child(this.checkboxes(t,key,"card"));
  }

  column(t, lane, items, selected, narrow) {
    const [id, title, color] = lane;
    const shown = this.limit[id] || 20;
    return v_flex().flex_1().min_w(0).min_h(0).h_full().gap(9)
      .child(row().h(32).flex_none().gap(8).px(3)
        .child(dot(t[color])).child(text(title,14,t.foreground).font_semibold())
        .child(text(String(items.length),11.5,t.muted).font_medium().px(7).py(2).rounded(7).bg(t.raised)))
      .child(v_flex().id("lane-" + id).flex_1().min_h(0).gap(11).pr(4).pb(12)
        .overflow_y_scrollbar().mode("hover")
        .children(items.slice(0,shown).map(item => this.card(t,item,selected,narrow)))
        .when(!items.length, el => el.child(row().h(94).justify_center().rounded(10).border_1().border_color(t.border)
          .child(text("No tickets",12,t.dim))))
        .when(items.length > shown, el => el.child(button(t,"more-" + id,"Show more tickets",cx => {
          this.limit[id] = shown + 20; cx.notify();
        }).child("Show more"))));
  }

  inspector(t, item, narrow, width) {
    const {key} = item;
    const data = this.data;
    const job = data.runs[key];
    const current = selection(data, key);
    const {agent, model, effort, folder, steps} = current;
    const profile = data.profiles[agent];
    const locked = Boolean(this.busy) || running(job);
    const space = job?.space && spaces().find(s => s.id === job.space);
    const trees = (job?.trees || []).filter(tree => space?.tabs.some(tab => tab.id === tree.tab));
    const expanded = this.details?.key === key;
    const field = (id, name, value, icon) => v_flex().flex_1().min_w(0).gap(5)
      .child(text(name,12,t.muted).font_medium())
      .child(this.dropdown(t,"edit-" + id, id === "folder" && folder ? folder : "Choose " + name.toLowerCase(),
        locked ? null : (_cx, bounds) => choose(data,key,id,bounds))
        .h(36).border_1().border_color(t.border).justify_between().bg(t.surface)
        .when(Boolean(icon), b => b.child(icon))
        .child(text(value,12.5,t.foreground).min_w(0).flex_1().truncate())
        .child(glyph("workspace-chrome/chevron-down",13)));
    const url = "https://" + data.site + "/browse/" + key;
    const disabled = locked || this.loading || !folder || !profile.available || !steps.length;
    const activeTab = space?.tabs.find(tab => tab.id === job.tab);
    const openAgent = (tab = activeTab?.id) => {
      close();
      run("space.select",{id:job.space});
      if (tab) run("tab.select",{id:tab});
    };
    return v_flex().id("ticket-" + key).w(width).h_full().min_h(0).flex_none().bg(t.popover).border_l(1).border_color(t.border)
      .child(row().h(54).flex_none().px(16).gap(6)
        .when(narrow, b => b.child(button(t,"back","Back to tickets",cx => {this.showDetail=false;cx.notify();})
          .child(glyph("workspace-chrome/chevron-left"))))
        .child(text("Delegation",15,t.foreground).font_semibold())
        .child(spacer())
        .child(button(t,"jira-link",url,cx => cx.spawn(async cx => {
          try { await exec("/usr/bin/open", [url]); } catch(e) {this.error=e.message;cx.notify();}
        })).text_color(t.accent).child(key).child(glyph("natural-board/external",14))))
      .child(v_flex().id("details-" + key).flex_1().min_h(0).overflow_y_scrollbar().mode("hover")
        .px(19).pb(14).gap(16)
        .child(v_flex().gap(7).flex_none()
          .child(text(item.title.trim(),15,t.foreground).font_medium().line_height("21px").whitespace_normal())
          .child(row().gap(6).child(text(item.status,12,t.muted).truncate()).child(spacer())
            .child(button(t,"read","Read ticket description",cx => this.describe(cx,key)).text_color(t.accent)
              .child(expanded ? "Hide brief" : "Read brief").child(glyph("workspace-chrome/" + (expanded ? "chevron-up":"chevron-down"),13))))
          .when(expanded, b => b.child(text(this.details.text,12.5,t.muted).line_height("18px").whitespace_normal())))
        .child(div().h(1).flex_none().bg(t.border))
        .child(v_flex().flex_none().gap(13)
          .child(field("folder",layoutOptions().field_terms ? "Ecosystem" : "Workspace",folderName(folder),glyph("workspace-chrome/folder")))
          .child(field("agent","Agent",agent === "auto" ? "Auto · Orchestrator" : profile.label, symbol(agent)))
          .child(row().items_end().gap(9)
            .child(field("model","Model",profile.models[model]))
            .child(div().w(93).flex_none().child(field("effort","Effort",title(effort))))))
        .when(agent === "auto" && steps.includes("work") && !running(job), el => el.child(v_flex().gap(9).flex_none().p(13).rounded(9).bg(t.chrome)
          .child(row().gap(6).child(symbol("gemini",16)).child(symbol("codex",16)).child(symbol("claude",16))
            .child(text("Astra coordinates",12.5,t.foreground).font_semibold()))
          .child(text("Astra routes local work to Hydrogen, Sol or Sonnet." + (steps.includes("review") ? " Astra reviews the changes." : ""),12.5,t.muted)
            .line_height("18px").whitespace_normal())))
        .when(Boolean(job), el => el.child(v_flex().gap(6).flex_none()
          .child(text(job.stage + " · " + title(job.activeModel || job.model) +
            (job.mode && job.phases?.includes("work") ? " · " + actionLabels[job.mode] : ""),13,t.accent).font_semibold())
          .child(text(job.detail,12,t.muted).line_height("17px").whitespace_normal())
          .when(Boolean(space) && !running(job), b => b.child(button(t,"visit","Open the Herdr space for this run",() => openAgent())
            .bg(t.selected).child(activeTab ? "Open agent" : "Open ticket space")))
          .children(trees.map(({repo,path,tab}) => button(t,"tree-" + tab,path,() => openAgent(tab))
            .child(glyph("workspace-chrome/branch")).child("Review " + repo))))))
      .child(v_flex().p(18).gap(11).flex_none().border_t(1).border_color(t.border)
        .child(this.checkboxes(t,key,"panel"))
        .child(text(running(job) ? job.stage + " · " + title(job.activeModel || job.model)
          : !steps.length ? "Select at least one task to delegate."
          : !profile.available ? "Agent unavailable. Choose another." : !folder ? "Choose a project folder above."
          : steps.includes("work") ? actionLabels[actionMode()] + " · Shares the brief. Local edits use a new worktree. Jira stays read-only."
          : "Shares the brief with the agent for read-only analysis. No edits or worktrees.",12,t.muted).line_height("17px").whitespace_normal())
        .when(Boolean(space) && running(job), b => b.child(button(t,"open-active","Open the active agent tab",() => openAgent(),true)
          .h(39).w_full().font_semibold().child("Open agent · " + key)))
        .when(!space || !running(job), b => b.child(button(t,"delegate","Start a local run for " + key,
          disabled ? null : cx => this.delegate(cx,key), true).h(39).w_full().font_semibold()
          .child(this.busy === key || running(job) ? "Delegating…" : (job ? "Delegate again · " : "Delegate · ") + key))));
  }

  render() {
    const t = theme();
    if (props()?.menu) return renderMenu(t);
    const width = this.width || 1300;
    const data = this.data;
    const groups = new Map();
    for (const issue of data?.issues || []) {
      const {folder} = selection(data, issue.key);
      if (folder) groups.set(folder,(groups.get(folder) || 0)+1);
    }
    const group = groups.size > 1 && groups.has(this.group) ? this.group : null;
    const items = (data?.issues || []).filter(i =>
      (!group || selection(data,i.key).folder === group) &&
      [i.key,i.title,i.status,i.type].some(s => s.toLowerCase().includes(this.filter)));
    const item = items.find(i => i.key === this.selected) || items[0];
    const narrow = width < (this.all ? 1250 : 1050);
    const detail = Boolean(item && (!narrow || this.showDetail));
    const stack = width < (this.all ? 900 : 700);
    return v_flex().id("jira-board").size_full().bg(t.chrome).text_color(t.foreground).overflow_hidden()
      .on_size_change(({width},cx) => {
        const w = Math.round(width / (settings().zoom || 1));
        if (w !== this.width) { this.width=w; cx.notify(); }
      })
      .child(this.header(t,items.length,width >= 730))
      .when(groups.size > 1, el => el.child(this.ecosystems(t,groups,group)))
      .when(Boolean(this.error), b => b.child(text(this.error,12.5,t.blocked).px(19).py(9).whitespace_normal()))
      .when(!items.length, b => b.child(v_flex().flex_1().items_center().justify_center().gap(12)
        .child(glyph(this.loading ? "workspace-chrome/spinner" : "natural-board/board",24).text_color(t.accent)
          .when(Boolean(this.loading), g => g.spin(850)))
        .child(text(this.loading ? "Reading Jira assignments…" : this.error ? "Check your Jira connection and refresh."
          : this.filter ? "No matching tickets" : "No assigned tickets",14,t.muted))))
      .when(Boolean(item), b => b.child(h_flex().flex_1().min_h(0).items_stretch()
        .when(!narrow || !detail, el => el.child((stack ? v_flex().id("stacked").overflow_y_scrollbar().mode("hover") : h_flex().items_stretch())
          .flex_1().min_w(0).min_h(0).h_full().px(17).pt(14).gap(12)
          .children(lanes.slice(0,this.all ? 4 : 3).map(lane =>
            this.column(t,lane,items.filter(i => i.lane === lane[0]),item.key,narrow)
              .when(stack, c => c.flex_none().h(345))))))
        .when(detail, el => el.child(this.inspector(t,item,narrow,narrow ? width : 338)))))
      .child(row().h(36).flex_none().px(18).gap(8).bg(t.popover).border_t(1).border_color(t.border)
        .child(dot(this.error ? t.blocked : this.loading ? t.working : t.done))
        .child(text(this.loading ? "Syncing Jira…" : this.error ? "Check connection" : "Synced " + this.synced,11.5,t.muted))
        .when(Boolean(data) && width >= 730, el => el.child(text("·  " + data.site,11.5,t.dim)))
        .child(spacer())
        .child(text("Refreshes every 5 min",11.5,t.dim)));
  }
}
