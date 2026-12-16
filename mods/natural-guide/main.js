import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { closeOverlay, props, run, settings, theme } from "herdr";

const terms = [
  ["Ecosystem", "Workspace", "A folder of projects for Jira work."],
  ["Habitat", "Space", "A home for a project and its tabs."],
  ["Variant", "Tab", "One approach you can try."],
  ["Population", "Agents", "The agents across your spaces."],
  ["Adapting", "Working", "An agent is busy.", "working"],
  ["Dormant", "Idle", "An agent is waiting for work.", "idle"],
  ["Genome", "Files", "Browse the project’s files."],
  ["Mutations", "Changes", "Review edits in the Git diff."],
  ["Isolate", "Focus", "Hide both side panels."],
];

export default class FieldGuide extends View {
  render() {
    const t = theme();
    const close = () => closeOverlay(props().overlay);
    const strand = settings().dark ? "helix" : "helix-light";
    const row = (name, standard, detail, color, heading = false) =>
      h_flex().w_full().min_h(heading ? 28 : 34).flex_none().items_center()
        .text_size(heading ? 11.5 : 12.5).text_color(heading ? t.dim : t.foreground)
        .when(heading, el => el.font_medium().border_b(1).border_color(t.border))
        .child(div().w(113).flex_none().when(!heading, el => el.font_semibold().text_color(t[color] ?? t.accent)).child(name))
        .child(div().w(82).flex_none().child(standard))
        .child(div().flex_1().min_w(0).when(!heading, el => el.text_color(t.muted)).child(detail));

    return v_flex().size_full().bg(t.popover).px(18).text_color(t.foreground)
      .child(h_flex().h(56).flex_none().items_center().gap(14)
        .child(div().text_size(18).font_semibold().child("Field guide"))
        .child(image(`mods/natural-selection/${strand}.svg`).w(94).h(19))
        .child(div().flex_1())
        .child(h_flex().id("guide-close").size(28).items_center().justify_center().rounded(6)
          .text_color(t.muted).hover(s => s.bg(t.hover).text_color(t.foreground)).cursor_pointer()
          .accessibility_label("Close field guide").tooltip("Close (Esc)").on_click(close)
          .child(svg("mods/workspace-chrome/x.svg").size(15))))
      .child(v_flex().id("guide-terms").flex_1().min_h(0).overflow_y_scrollbar().mode("hover")
        .child(row("Natural Selection", "Herdr", "In your workspace", null, true))
        .children(terms.map(entry => row(...entry))))
      .child(h_flex().h(52).flex_none().items_center().justify_between().border_t(1).border_color(t.border)
        .text_size(12).text_color(t.muted).child("Switch off “Natural Selection terms” in Look.")
        .child(h_flex().id("guide-settings").h(30).px(10).rounded(7).items_center().font_medium()
          .bg(t.selected).text_color(t.foreground).cursor_pointer()
          .hover(s => s.bg(t.accent).text_color(t.accent_foreground))
          .accessibility_label("Open Settings, Look").on_click(() => {
            close();
            run("app.settings", { section: "look" });
          }).child("Settings")));
  }
}
