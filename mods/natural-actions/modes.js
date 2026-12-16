import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { closeOverlay, props, shared, setShared } from "herdr";

const key = "natural.actions";
const modes = [
  { id: "full-auto", label: "Full auto", detail: "Run local work with automatic decisions. Agents can still stop at a safety or access limit." },
  { id: "limited", label: "Limited", detail: "Allow routine edits. Ask when a command needs additional access." },
  { id: "manual", label: "Manual", detail: "Start read-only or ask before changes. Antigravity starts in Plan mode." }
];

export const currentMode = () => modes.find(m => m.id === shared(key)) ?? modes[1];

// Keep provider defaults for other programs and user-supplied wrappers.
// The board adapters are checked against these same launch arguments in tests.
export function launchArgs(argv, mode) {
  const binary = argv[0]?.split(/[\\/]/).pop()?.replace(/\.exe$/i, "");
  const full = mode === "full-auto", manual = mode === "manual";
  if (binary === "codex" && (argv.length === 1 || (argv.length === 2 && argv[1] === "--no-daemon"))) {
    return [argv[0], "--no-daemon", "--sandbox", manual ? "read-only" : "workspace-write",
      "--ask-for-approval", full ? "never" : "on-request", "-c", 'approvals_reviewer="user"'];
  }
  if (binary === "claude" && argv.length === 1)
    return [...argv, "--permission-mode", full ? "auto" : manual ? "manual" : "acceptEdits"];
  if (binary === "agy" && argv.length === 1)
    return [...argv, "--sandbox", "--mode", full ? "auto" : manual ? "plan" : "accept-edits"];
  return argv;
}

export function picker(view, t) {
  const selected = currentMode();
  const close = () => closeOverlay(props().overlay);
  const choose = mode => {
    setShared(key, mode.id);
    close();
  };
  const icon = name => svg("mods/" + name + ".svg").size(17).flex_none();
  return v_flex().id("agent-actions").size_full().px(18).bg(t.popover).text_color(t.foreground)
    .track_focus(view.handle).on_key_down((e,cx) => {
      if (e.modifiers.control || e.modifiers.platform || e.modifiers.alt) return;
      const i = view.at ?? modes.indexOf(selected);
      if (e.key === "up" || e.key === "down") {
        view.at = (i + (e.key === "up" ? -1 : 1) + modes.length) % modes.length;
        cx.notify();
      } else if (e.key === "enter" || e.key === "space") choose(modes[i]);
      else if (e.key === "escape") close();
      else return;
      cx.stop_propagation();
    })
    .child(h_flex().h(56).items_center().gap(9).flex_none()
      .child(icon("natural-actions/actions").text_color(t.accent))
      .child(div().text_size(18).font_semibold().child("Agent actions"))
      .child(div().flex_1())
      .child(h_flex().id("close-actions").size(28).items_center().justify_center().rounded(6)
        .text_color(t.muted).cursor_pointer().hover(b => b.bg(t.hover).text_color(t.foreground))
        .accessibility_label("Close agent actions").tooltip("Close (Esc)").on_click(close)
        .child(icon("workspace-chrome/x"))))
    .child(v_flex().id("action-choices").min_h(0).flex_1().gap(8).overflow_y_scrollbar().mode("hover")
      .children(modes.map((mode, i) => {
        const on = mode === selected;
        return h_flex().id("action-" + mode.id).flex_none().gap(12).p(12).rounded(10)
          .border_1().border_color(view.at === i ? t.foreground : on ? t.accent : t.border)
          .bg(on ? t.selected : t.surface).cursor_pointer().hover(b => b.border_color(t.accent))
          .accessibility_label(mode.label + (on ? ", selected. " : ". ") + mode.detail)
          .on_click(() => choose(mode))
          .child(h_flex().mt(2).size(15).flex_none().rounded_full().justify_center().items_center()
            .border(1.5).border_color(on ? t.accent : t.dim)
            .when(on, b => b.child(div().size(7).rounded_full().bg(t.accent))))
          .child(v_flex().flex_1().min_w(0).gap(3)
            .child(h_flex().items_center().gap(8)
              .child(div().font_semibold().text_size(14).child(mode.label))
              .when(on, b => b.child(div().text_size(11.5).font_medium().text_color(t.accent).child("Selected"))))
            .child(div().text_size(12.5).line_height("17px").text_color(t.muted).whitespace_normal().child(mode.detail)));
      })))
    .child(div().flex_none().py(12).text_size(12).text_color(t.muted).line_height("17px").whitespace_normal()
      .child("Applies to new Codex, Claude and Antigravity sessions from + and Jira. Running sessions keep their mode."));
}
