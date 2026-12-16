import { div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { shared, setShared, openOverlay, closeOverlay, pickFolder, props, settings, theme } from "herdr";

const foldersKey = site => "natural-board.folders." + site;
const preferences = (site, key) => "natural-board.ticket." + site + "." + key;
export const phases = [
  ["plan", "Plan", "Outline the approach and verification steps"],
  ["review", "Review", "Review the work or current ticket against its requirements"],
  ["work", "Do work", "Allow local implementation in an isolated Git worktree"]
];
export const folderName = path => path?.split("/").filter(Boolean).pop() || "Choose a folder";
export const title = s => s[0].toUpperCase() + s.slice(1);
export const glyph = (path, size = 15) => svg("mods/" + path + ".svg").size(size).flex_none();
export const symbol = (agent, size = 15) => agent === "gemini"
  ? svg("icons/gemini.svg").size(size).text_color(theme().working).flex_none()
  : image(agent === "claude" ? "icons/claude.svg" : "icons/codex.svg").size(size).flex_none();

export function selection(data, key) {
  const saved = shared(preferences(data.site, key)) ?? {};
  const agent = Object.hasOwn(data.profiles, saved.agent) ? saved.agent : "auto";
  const profile = data.profiles[agent];
  const model = Object.hasOwn(profile.models, saved.model) ? saved.model : Object.keys(profile.models)[0];
  const effort = profile.efforts.includes(saved.effort) ? saved.effort : "high";
  const folder = saved.folder;
  const steps = phases.map(([id]) => id).filter(id => !Array.isArray(saved.steps) || saved.steps.includes(id));
  return {agent, model, effort, folder, steps};
}

export function setStep(data, key, id, checked) {
  const current = selection(data, key);
  const steps = new Set(current.steps);
  if (checked) steps.add(id);
  else steps.delete(id);
  setShared(preferences(data.site, key), {...current, steps:[...steps]});
}

// Herdr positions a popup in window pixels, but sizes it in unzoomed units.
export function menuFrame(bounds, field, count, viewport, zoom) {
  const gap = 4 * zoom;
  const margin = 8 * zoom;
  const minimum = field === "effort" ? 112 : field === "model" ? 180 : 225;
  const width = Math.min(Math.max(minimum, bounds.width / zoom), (viewport.width - 2 * margin) / zoom);
  const desired = Math.min(326, count * 36 + 12);
  const bottom = bounds.y + bounds.height + gap;
  const below = viewport.height - margin - bottom;
  const above = bounds.y - gap - margin;
  const flip = below < desired * zoom && above > below;
  const height = Math.min(desired, (flip ? above : below) / zoom);
  const x = Math.max(margin, Math.min(bounds.x, viewport.width - width * zoom - margin));
  const y = flip ? bounds.y - gap - height * zoom : bottom;
  return {width, height, at:{x, y}};
}

export function choose(data, key, field, bounds) {
  const current = selection(data, key);
  const profile = data.profiles[current.agent];
  const entries = {
    agent: Object.entries(data.profiles).map(([id, p]) => ({
      id, label: id === "auto" ? "Auto · Orchestrator" : p.label, disabled: !p.available
    })),
    model: Object.entries(profile.models).map(([id, label]) => ({id, label})),
    effort: profile.efforts.map(id => ({id, label: title(id)})),
    folder: [...new Set([current.folder, ...(shared(foldersKey(data.site)) || [])].filter(Boolean))]
      .map(id => ({id, label: folderName(id)})).concat({id:"+", label:"Add folder…"})
  }[field];
  const win = globalThis.window;
  const anchor = bounds ?? {...win.mouse_position(), width:0, height:0};
  const frame = menuFrame(anchor, field, entries.length, win.viewport_size(), settings().zoom || 1);
  openOverlay({mod:"natural-board", kind:"popup", ...frame,
    props:{menu:true, site:data.site, field, key, current, entries}});
}

export function renderMenu(t) {
  const {field, key, current, entries, overlay, site} = props();
  const select = (id, cx) => {
    const apply = value => {
      const next = {...current, [field]:value};
      if (field === "agent" && current.agent !== value) {
        delete next.model;
        if (value === "auto") next.effort = "high";
      }
      setShared(preferences(site, key), next);
      closeOverlay(overlay);
    };
    if (field !== "folder" || id !== "+") return apply(id);
    cx.spawn(async cx => {
      const path = await pickFolder({prompt:"Use this folder"});
      if (!path) return;
      setShared(foldersKey(site), [...new Set([path, ...(shared(foldersKey(site)) || [])])]);
      apply(path);
    });
  };
  return v_flex().id("choice-list").size_full().bg(t.popover).p(5).text_size(13).overflow_y_scrollbar().mode("hover")
    .children(entries.map(({id, label, disabled}, i) => h_flex().id("choice-" + i).h(36).flex_none().px(9).gap(9)
      .items_center().rounded(7).text_color(disabled ? t.dim : t.foreground)
      .when(!disabled, el => el.cursor_pointer().hover(s => s.bg(t.hover)).on_click((_e, cx) => select(id, cx)))
      .when(field === "agent", el => el.child(symbol(id)))
      .when(field === "folder", el => el.child(glyph("workspace-chrome/" + (id === "+" ? "folder-plus" : "folder")))
        .when(id !== "+", b => b.tooltip(id)))
      .child(div().flex_1().min_w(0).truncate().child(label))
      .when(Boolean(disabled), el => el.child(div().text_size(11).child("Unavailable")))
      .when(current[field] === id, el => el.child(glyph("workspace-chrome/check").text_color(t.accent)))));
}
