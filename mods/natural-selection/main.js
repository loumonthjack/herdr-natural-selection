import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { layoutOptions, panes, run, settings, spaces, theme } from "herdr";

const glyph = name => svg(`mods/workspace-chrome/${name}.svg`).size(15).flex_none();
const stop = (_event, cx) => cx.stop_propagation();
const pageSize = 8;
const states = { working: "Working", blocked: "Needs you", done: "Done", idle: "Idle" };

// The moth stays behind the atom and the real tab buttons. Two different
// native periods trace a drifting flight path without JS animation timers.
function luna(phase, corner, scale, toggle) {
  const flying = phase === 1, resting = phase === 2;
  const x = (corner & 1) ? 228 : 6;
  const y = (corner & 2) ? 139 : 3;
  const move = (from, to, period) => ({from: from * scale, to: to * scale, period});
  const size = 26 * scale;
  return h_flex().id("luna").absolute().left(x * scale).top(y * scale).size(size)
    .items_center().justify_center().cursor_pointer().on_mouse_down("left", stop).on_click(toggle)
    .accessibility_label(resting ? "Wake the moth" : "Change the moth’s flight")
    .when(!resting, b => b.loop("left", flying ? move(5,229,7800) : move(x,x + (x > 100 ? -27 : 27),5100))
      .loop("top", flying ? move(2,139,3900) : move(y,y + (y > 80 ? -13 : 13),2100)))
    .child(image("mods/natural-selection/luna.svg").flex_none().w(size).h(size * .93)
      .when(!resting, b => b.loop("width",move(flying ? 9 : 16,26,flying ? 315 : 720))));
}

function title(t, size) {
  return h_flex().items_center().gap(4).font_semibold().text_size(size)
    .child(div().text_color(t.foreground).child("Natural"))
    .child(div().text_color(t.accent).child("Selection"));
}

function compact(t, width, asset) {
  const rail = width < 160;
  const diameter = Math.min(64, width - 8, rail ? 48 : width * 0.24);
  const strand = Math.min(180, width - diameter - 32);
  return h_flex().size_full().items_center().justify_center().gap(8).pb(8)
    .child(asset("atom").size(diameter))
    .when(!rail, el => el.child(v_flex().w(strand).items_center().gap(3)
      .when(strand >= 125, col => col.child(title(t, Math.min(18, strand / 9))))
      .child(asset("helix").w(strand).h(strand / 5))));
}

function satellite(t, tab, lead, size, fieldTerms) {
  const program = lead?.program;
  const name = tab.named ? tab.name : program?.name ?? lead?.mod ?? tab.name;
  const number = fieldTerms ? `Variant ${tab.index} (Tab ${tab.index})` : `Tab ${tab.index}`;
  const label = [number, name, states[tab.status]].filter(Boolean).join(" · ");
  const ink = tab.active ? t.accent : t[tab.status] ?? t.dim;
  const outlined = tab.active || (tab.status && tab.status !== "idle");
  const icon = !program?.icon ? glyph("terminal") :
    program.tint ? svg(program.icon).size(17) : image(program.icon).size(17);
  return h_flex().id("orbit-" + tab.id).relative().size(size).rounded_full().flex_none()
    .items_center().justify_center().cursor_pointer().accessibility_label(label).tooltip(label)
    .bg(tab.active ? t.selected : t.surface).text_color(t.foreground)
    .hover(s => s.bg(t.raised))
    .on_mouse_down("left", stop).on_click(() => run("tab.select", { id: tab.id }))
    .child(h_flex().size_full().items_center().justify_center().rounded_full()
      .border(tab.active ? 2 : 1).border_color(outlined ? ink : t.input)
      .child(icon))
    .child(h_flex().absolute().bottom(-4).right(-4).h(17).min_w(17).px(3).rounded(8)
      .items_center().justify_center().font_family("Geist Mono").font_semibold().text_size(11)
      .bg(tab.active ? t.accent : t.raised).text_color(tab.active ? t.accent_foreground : t.foreground)
      .child(String(tab.index)))
    .when(tab.status === "blocked", el => el.child(h_flex().absolute().top(-4).left(-3)
      .size(15).rounded_full().items_center().justify_center().bg(t.blocked)
      .font_bold().text_size(11).text_color(t.chrome).child("!")));
}

export default class NaturalSelection extends View {
  init() {
    this.corner = Math.floor(Math.random() * 4);
    this.phase = 0;
  }

  render() {
    const t = theme();
    const { zoom = 1, dark = true } = settings();
    const asset = name => image(`mods/natural-selection/${name}${dark ? "" : "-light"}.svg`).flex_none();
    const width = Math.max(44, (this.width ?? 268 * zoom) / zoom);
    const root = v_flex().id("natural-selection").size_full().overflow_hidden()
      .items_center().justify_center().accessibility_label("Natural Selection")
      .on_size_change(({ width }, cx) => {
        if (width === this.width) return;
        this.width = width;
        cx.notify();
      });
    const { tab_orbit, field_terms } = layoutOptions();
    if (!tab_orbit) return root.child(compact(t, width, asset));

    const space = spaces().find(s => s.active);
    const tabs = space?.tabs ?? [];
    const active = tabs.findIndex(tab => tab.active);
    const small = width < 208;
    const limit = small ? 4 : pageSize;
    const pages = Math.max(1, Math.ceil(tabs.length / limit));
    // Stay on a browsed page until a new tab is selected or moved.
    const selection = [space?.id, tabs[active]?.id, active, limit].join("/");
    if (selection !== this.selection) {
      this.selection = selection;
      this.page = Math.floor(Math.max(0, active) / limit);
    }
    this.page = Math.min(this.page, pages - 1);
    const visible = tabs.slice(this.page * limit, (this.page + 1) * limit);
    const leads = new Map();
    for (const pane of panes()) {
      if (!leads.has(pane.tab) || (!leads.get(pane.tab).program?.agent && pane.program?.agent)) leads.set(pane.tab, pane);
    }
    const arrow = (delta, name, label) => h_flex().id(name).size(24).rounded(6)
      .items_center().justify_center().text_color(t.muted).hover(s => s.bg(t.hover).text_color(t.accent))
      .cursor_pointer().accessibility_label(label).tooltip(label).on_mouse_down("left", stop)
      .on_click((_event, cx) => { this.page = (this.page + delta + pages) % pages; cx.notify(); })
      .child(glyph(name));

    if (small) {
      return root.gap(9).child(asset("atom").size(36))
        .children(visible.map(tab => satellite(t, tab, leads.get(tab.id), 32, field_terms)))
        .when(pages > 1, e => e.child(arrow(1, "chevron-right", "Next group of tabs")));
    }

    const scale = Math.min(1, (width - 4) / 260);
    const toggle = (_event, cx) => {
      this.phase = (this.phase + 1) % 3;
      if (this.phase === 2) this.corner = (this.corner + 1 + Math.floor(Math.random() * 3)) % 4;
      cx.notify();
    };
    const orbit = div().relative().flex_none().w(260 * scale).h(168 * scale)
      .child(asset("tracks").size_full())
      .child(luna(this.phase, this.corner, scale, toggle))
      .child(h_flex().absolute().left(98 * scale).top(52 * scale).size(64 * scale)
        .id("atom-picker").rounded_full().cursor_pointer().hover(s => s.bg(t.accent + "18"))
        .tooltip(field_terms ? "Find a variant or habitat · Tabs and spaces" : "Find a tab or space")
        .accessibility_label("Find a tab or space")
        .on_mouse_down("left", stop).on_click(() => run("mod.open", { name: "picker" }))
        .child(asset("atom").size_full()));
    const count = visible.length;
    const diameter = scale < 0.88 || count > 6 ? 32 : 37;
    visible.forEach((tab, i) => {
      const a = count === 1 ? 0 : 2 * Math.PI * i / count - Math.PI / 2 - (count % 2 ? 0 : Math.PI / count);
      const x = scale * (130 + 100 * Math.cos(a));
      const y = scale * (84 + 58 * Math.sin(a));
      orbit.child(div().absolute().left(x - diameter / 2).top(y - diameter / 2)
        .child(satellite(t, tab, leads.get(tab.id), diameter, field_terms)));
    });
    return root.pb(8)
      .child(h_flex().w_full().px(10).h(26).flex_none().items_center().justify_center()
        .when(pages > 1, el => el.justify_between().child(arrow(-1, "chevron-left", "Previous group of tabs")))
        .child(title(t, width < 240 ? 15 : 17))
        .when(pages > 1, el => el.child(arrow(1, "chevron-right", "Next group of tabs"))))
      .child(orbit)
      .child(h_flex().id("helix").w(120).h(24).flex_none().cursor_pointer()
        .accessibility_label("Change the moth’s flight").on_mouse_down("left", stop).on_click(toggle)
        .child(asset("helix").size_full()));
  }
}
