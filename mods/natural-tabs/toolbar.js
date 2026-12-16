import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { focused, layout, layoutOptions, nextCommand, notify, panes, run, settings, shared, setShared, spaces, window } from "herdr";
import { findNode, hideSidebar, showSidebar } from "./sidebar.js";

const stop = (_event, cx) => cx.stop_propagation();
const icon = (name, size = 16) => svg(`mods/${name}.svg`).size(size).flex_none();
const separator = t => div().w(1).h(16).flex_none().bg(t.border);
const statusName = { working: "Working", blocked: "Needs you", done: "Done", idle: "Idle" };
const fieldStates = { working: "Adapting", idle: "Dormant" };
const modes = { "full-auto": "Full auto", limited: "Limited", manual: "Manual" };

// Only the toolbar instance handles palette commands. Tab strips and popups
// share this mod, so registering there would deliver a command more than once.
export async function listenForActions(cx) {
  for (;;) {
    const command = await nextCommand();
    if (!command.startsWith("actions-")) continue;
    const id = command.slice("actions-".length);
    if (!Object.hasOwn(modes, id)) continue;
    setShared("natural.actions", id);
    notify({title: "Agent actions · " + modes[id], body: "Applies to new agents from + and Jira.", timeout: 2800});
    cx.notify();
  }
}

// Remember which sides were open, including across a reload. The live layout
// remains the source of truth if a user opens a panel or presses Cmd+B.
function toggleFocus(sidebar, panel, space) {
  if (!sidebar.hidden || !panel.hidden) {
    localStorage.setItem("focus", JSON.stringify({ sidebar: !sidebar.hidden, panel: !panel.hidden, space }));
    if (!sidebar.hidden) hideSidebar();
    if (!panel.hidden) run("layout.hide", { id: "panel" });
    return;
  }
  let prior;
  try { prior = JSON.parse(localStorage.getItem("focus") ?? "null"); } catch {}
  const restorePanel = prior?.space === space && prior?.panel;
  if (prior?.sidebar || !restorePanel) showSidebar();
  if (restorePanel) run("layout.show", { id: "panel" });
  localStorage.removeItem("focus");
}

export function toolbar(view, t) {
  const fieldTerms = layoutOptions().field_terms === true;
  const mode = shared("natural.actions");
  const actionLabel = Object.hasOwn(modes, mode) ? modes[mode] : modes.limited;
  const tree = layout();
  const sidebar = findNode(tree, "sidebar");
  const panel = findNode(tree, "panel");
  const alone = sidebar?.hidden && panel?.hidden;
  const space = spaces().find(s => s.active);
  const tab = space?.tabs.find(a => a.active);
  const selected = focused()?.pane;
  const pane = panes().find(p => p.pane === selected);
  const w = window();
  const zoom = settings().zoom || 1;
  const lights = w?.platform === "macos" && !w.fullscreen && tree?.traffic_lights
    ? (tree.traffic_lights[0] + 64) / zoom - (sidebar?.hidden ? 0 : sidebar?.size?.px ?? 0) : 0;
  const padding = Math.max(6, lights + 4);
  const room = (view.width ?? 1000 * zoom) / zoom - padding - (w?.buttons ? 94 : 0);
  const status = pane?.status;
  const branch = pane?.branch;
  const label = space?.name ?? (fieldTerms ? "Habitats" : "Spaces");
  const count = space?.tabs.length ?? 0;
  const tabs = count + (count === 1 ? " tab" : " tabs");
  const variants = count + (count === 1 ? " variant" : " variants");
  const state = fieldTerms && fieldStates[status];
  const action = (id, path, name, click) => h_flex().id(id).size(30).flex_none()
    .items_center().justify_center().rounded(7).text_color(t.muted).cursor_pointer()
    .accessibility_label(name).tooltip(name).hover(s => s.bg(t.hover).text_color(t.accent))
    .on_mouse_down("left", stop).on_click(click).child(icon(path, 17));

  return h_flex().id("natural-toolbar").size_full().min_w(0).pl(padding).pr(10)
    .items_center().gap(4).text_size(12.5).text_color(t.muted)
    .on_size_change(({width}, cx) => {
      if (width === view.width) return;
      view.width = width;
      cx.notify();
    })
    .child(h_flex().id("space-picker").h(32).min_w(0).px(7).gap(7).items_center()
      .rounded(7).hover(s => s.bg(t.hover)).cursor_pointer().text_color(t.foreground)
      .accessibility_label("Switch space or tab")
      .tooltip(fieldTerms ? "Switch habitat or variant · Spaces and tabs" : "Switch space or tab")
      .on_mouse_down("left", stop).on_click(() => run("mod.open", { name: "picker" }))
      .child(icon("natural-tabs/molecule", 19).text_color(t.accent))
      .when(room >= 215, el => el.child(div().min_w(0).max_w(220).truncate().text_size(14).font_semibold().child(label)))
      .when(room >= 270, el => el.child(icon("workspace-chrome/chevron-down", 13).text_color(t.dim))))
    .when(room >= 470 && count > 0, el => el.child(separator(t))
      .child(div().id("tab-count").flex_none().px(8).text_size(12).text_color(t.dim)
        .when(fieldTerms, b => b.accessibility_label(variants + " · " + tabs).tooltip(tabs))
        .child(fieldTerms ? variants : tabs)))
    .when(room >= (fieldTerms ? 980 : 860) && Boolean(branch), el => el.child(h_flex().min_w(0).items_center().gap(5)
      .text_color(t.accent).tooltip(branch).child(icon("workspace-chrome/branch", 14))
      .child(div().min_w(0).max_w(220).truncate().font_family("Geist Mono").text_size(12).child(branch))))
    .child(div().flex_1())
    .when(room >= 400, el => el.child(
      h_flex().id("agent-actions").h(30).px(8).gap(6).rounded(7).flex_none().items_center()
        .bg(t.selected).text_color(t.accent).cursor_pointer().hover(s => s.bg(t.hover))
        .accessibility_label("Agent actions · " + actionLabel)
        .tooltip("Agent actions · " + actionLabel + " for new agents")
        .on_mouse_down("left", stop).on_click(() => run("mod.open", {name:"natural-actions"}))
        .child(icon("natural-actions/actions", 17))
        .when(room >= 560, b => b.child(div().font_medium().child(actionLabel))
          .child(icon("workspace-chrome/chevron-down", 12)))))
    .when(room >= 342, el => el.child(
      h_flex().id("jira-board").h(30).px(8).gap(6).rounded(7).flex_none().items_center()
        .text_color(t.accent).cursor_pointer().hover(s => s.bg(t.hover))
        .accessibility_label("Jira board").tooltip("View assigned Jira tickets and delegate work")
        .on_mouse_down("left", stop).on_click(() => run("mod.open", {name:"natural-board"}))
        .child(icon("natural-board/board", 17))
        .when(room >= 695, b => b.child(div().font_medium().child("Jira board")))))
    .when(fieldTerms && room >= 454, el => el.child(
      h_flex().id("field-guide").h(30).px(7).gap(6).mr(4).rounded(7).flex_none().items_center()
        .cursor_pointer().hover(s => s.bg(t.hover).text_color(t.accent))
        .accessibility_label("Natural Selection field guide").tooltip("Field guide · Translate Natural Selection terms")
        .on_mouse_down("left", stop).on_click(() => run("mod.open", { name: "natural-guide" }))
        .child(icon("natural-tabs/book"))
        .when(room >= 910, b => b.child("Field guide"))))
    .when(room >= (fieldTerms ? 810 : 750) && Boolean(statusName[status]), el => el.child(
      h_flex().id("workspace-status").mr(10).flex_none().items_center().gap(6).text_size(12).text_color(t[status])
        .when(Boolean(state), b => b.tooltip(statusName[status]).accessibility_label(state + " · " + statusName[status]))
        .child(status === "working" ? icon("workspace-chrome/spinner", 13).spin(900) :
          div().size(8).rounded_full().border(1.5).border_color(t[status]).when(status !== "idle", d => d.bg(t[status])))
        .child(state || statusName[status])).child(separator(t).mr(4)))
    .when(room >= 280 && Boolean(pane), el => el
      .child(action("split-right", "pane/split-right", "Split right", () => run("pane.split", { pane: pane.pane, direction: "right" })))
      .child(action("split-down", "pane/split-down", "Split down", () => run("pane.split", { pane: pane.pane, direction: "down" })))
      .when(tab?.panes > 1, b => b.child(action("zoom", pane.zoomed ? "pane/unzoom" : "pane/zoom",
        pane.zoomed ? "Show all panes" : "Zoom pane", () => run("pane.zoom", { pane: pane.pane }))))
      .child(separator(t).mx(5)))
    .when(Boolean(sidebar && panel), el => el.child(
      h_flex().id("focus-workspace").h(30).px(9).gap(6).rounded(8).flex_none().items_center()
        .bg(alone ? t.accent : t.selected).text_color(alone ? t.accent_foreground : t.foreground)
        .hover(s => s.bg(t.accent).text_color(t.accent_foreground)).cursor_pointer()
        .accessibility_label(alone ? "Restore side panels" : "Hide side panels")
        .tooltip(alone ? "Restore side panels" : fieldTerms ? "Focus · Hide side panels" : "Hide side panels")
        .on_mouse_down("left", stop).on_click(() => toggleFocus(sidebar, panel, space?.id))
        .child(icon(alone ? "natural-tabs/restore" : "natural-tabs/focus"))
        .when(room >= 355, b => b.child(div().font_medium().child(alone ? "Restore" : fieldTerms ? "Isolate" : "Focus")))))
    .when(Boolean(w?.buttons), el => el.child(h_flex().flex_none().items_center()
      .child(action("min", "tabs/win-min", "Minimize", () => run("window.minimize")))
      .child(action("max", w?.maximized ? "tabs/win-restore" : "tabs/win-max", w?.maximized ? "Restore" : "Maximize", () => run("window.maximize")))
      .child(action("close", "tabs/win-close", "Close window", () => run("window.close")))));
}
