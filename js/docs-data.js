// Every component page: words, props, and the code that builds its preview.
// The preview runs the same `code` string that the Code tab shows, so the two never drift apart.

const CENTER = "display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;padding:24px";
const COLUMN = "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px";
const MAT = [
  ["tint", "string | null", "null", "A CSS colour. Clear glass bends what is behind it; tinted glass lays a colour over it."],
  ["tintAmount", "number", "0.5 with a tint", "How much of the tint covers the backdrop, 0 to 1."],
  ["refraction", "number", "varies", "How far the rim pulls the backdrop inward, in px."],
  ["frost", "number", "varies", "Blur radius in px. Keep it small so it still reads as glass."],
  ["parent", "Element", "stage.ui", "Where the component's DOM goes."],
];
const PRESS = "Hover swells it and press squashes it, on springs whose width and height differ, so it wobbles.";

export const GROUPS = [
  ["Actions", ["button", "icon-button", "action-button", "button-group", "toolbar", "dock"]],
  ["Choice", ["tabs", "switch", "checkbox", "radio-group", "slider", "stepper", "select", "date-reel"]],
  ["Input", ["input", "search", "slide-to-confirm"]],
  ["Overlays", ["dropdown-menu", "popover", "tooltip", "dialog", "toast"]],
  ["Surfaces", ["card", "accordion", "badge", "progress", "surface"]],
  ["Effects", ["lens", "droplets", "sweep"]],
];

export const COMPONENTS = {
  button: {
    name: "Button", cls: "GlassButton", blurb: "Swells under the pointer, squashes on press, stretches when pulled.",
    lead: `A button made of glass. Clear glass bends the backdrop at its rim; tinted glass lays your colour over it. ${PRESS} Hold it and drag: it follows a little way, stretches along the pull and swings back.`,
    use: ["One clear action: a call to action, a toolbar action, a link styled as a button.", "Clear glass over imagery or colour, where the bend shows."],
    not: ["Work whose result should show on the button: use Action Button.", "Picking one of several options: use Tabs.", "Every button of a dense form: keep glass for the action that matters."],
    code: `new GlassButton(stage, { label: "Get started", tint: "#0a84ff", tintAmount: 0.6 });
new GlassButton(stage, { label: "Preview" });
new GlassButton(stage, { label: "Share", icon: "share", tint: "#bf5af2", tintAmount: 0.5 });
new GlassButton(stage, { label: "Back", icon: "back", iconPosition: "start", size: "sm" });`,
    props: [["label", "string", "'Button'", "The text."], ["icon", "string", "—", "An icon name from the built-in set, or SVG path markup."],
      ["iconPosition", "'start' | 'end'", "'end'", "Which side the icon sits on."], ["size", "'sm' | 'md' | 'lg' | 'xl'", "'md'", "Height 32, 44, 52 or 64 px."],
      ["pull", "boolean", "true", "Hold and drag to pull the button; it swings back on release."], ["onClick", "(event) => void", "—", "Called on click."], ...MAT],
    a11y: ["A real <button>: focus, Enter and Space work as usual.", "The glass canvas is aria-hidden; only the label is announced.", "Icon-only buttons need ariaLabel."],
  },
  "icon-button": {
    name: "Icon Button", cls: "GlassIconButton", blurb: "A round drop of glass with one icon.",
    lead: `A round button that holds a single icon. Good for toolbars, media controls and anything that repeats. ${PRESS}`,
    use: ["Repeated, well-known actions: like, share, play, close.", "Media controls laid over video or artwork."],
    not: ["Actions people would not recognise from the icon alone: add a label.", "The main action of a screen: use Button with text."],
    code: `new GlassIconButton(stage, { icon: "back", ariaLabel: "Back", size: "lg" });
new GlassIconButton(stage, { icon: "play", ariaLabel: "Play", size: "xl", tint: "#ffffff", tintAmount: 0.85 });
new GlassIconButton(stage, { icon: "heart", ariaLabel: "Like", size: "lg" });`,
    props: [["icon", "string", "'heart'", "Icon name or SVG path markup."], ["ariaLabel", "string", "—", "Required: what the button does."], ["size", "'sm' | 'md' | 'lg' | 'xl'", "'md'", "32, 44, 52 or 64 px square."], ...MAT],
    a11y: ["Always give ariaLabel; the icon is aria-hidden.", "Keep at least 44 px of target on touch screens (size md or larger)."],
  },
  "action-button": {
    name: "Action Button", cls: "GlassActionButton", blurb: "Shrinks into a spinner while work runs, then says how it went.",
    lead: "A button for work that takes a moment. On press it folds into a round drop with a spinner; when your promise settles it opens again, tinted green with a tick or red with a cross, and returns to its label.",
    use: ["Sending, saving, paying: anything async whose outcome the person should see where they pressed.", "Places where a toast would be too far from the action."],
    not: ["Instant actions: use Button.", "Long jobs with progress: use Progress."],
    code: `new GlassActionButton(stage, {
  label: "Send", icon: "arrow", tint: "#0a84ff", tintAmount: 0.6,
  onAction: () => new Promise((resolve) => setTimeout(resolve, 1400)),
  doneLabel: "Sent",
});`,
    props: [["label", "string", "'Send'", "Idle text."], ["onAction", "() => Promise", "1.2 s wait", "The work. Resolve for success, reject for failure."],
      ["doneLabel / failLabel", "string", "'Sent' / 'Failed'", "Text after the work settles."], ["resetAfter", "number", "1800", "Milliseconds before it returns to idle."], ...MAT],
    a11y: ["aria-busy is set while the work runs, and further presses are ignored.", "The result label replaces the button text, so screen readers hear it."],
  },
  "button-group": {
    name: "Button Group", cls: "GlassButtonGroup", blurb: "Buttons 10 px apart that melt together when pulled.",
    lead: "Several buttons that belong together. They share one glass body: pull one toward its neighbour and the two meet through a smooth minimum, growing a neck of glass between them before they part again.",
    use: ["Back and next, previous and play, undo and redo.", "Small sets of related actions."],
    not: ["Choosing one option: use Tabs.", "More than four actions: use a Toolbar or a Dropdown Menu."],
    code: `new GlassButtonGroup(stage, {
  label: "Pager",
  merge: 16, // how soft the neck is when two buttons meet
  items: [
    { label: "Back", icon: "back", iconPosition: "start" },
    { label: "Next", icon: "arrow", tint: "#0a84ff", tintAmount: 0.6 },
  ],
});`,
    props: [["items", "ButtonOptions[]", "Back, Next", "Options for each GlassButton."], ["merge", "number", "16", "Smooth-minimum width in px."], ["label", "string", "—", "Group label for assistive tech."], ...MAT],
    a11y: ["Rendered as role=group with your label.", "Each item is a real button in tab order."],
  },
  toolbar: {
    name: "Toolbar", cls: "GlassToolbar", blurb: "A floating bar with a lens that follows the pointer.",
    lead: "A floating pill of tools with a divider and a tinted primary action. A clear lens slides under the pointer from tool to tool, stretching with its speed.",
    use: ["Formatting bars, canvas tools, media editors.", "A small set of frequent tools that float over content."],
    not: ["Site navigation with many destinations: use Tabs or a sidebar.", "Rarely used commands: put them in a Dropdown Menu."],
    code: `new GlassToolbar(stage, {
  label: "Formatting",
  tools: ["bold", "italic", "underline", "|", "link", "image"],
  primary: "Publish",
  onTool: (name) => console.log(name),
});`,
    props: [["tools", "(string | {icon,label})[]", "bold … image", "Icon names; '|' adds a divider."], ["primary", "string | false", "'Publish'", "The tinted action at the end."],
      ["primaryTint", "string", "'#0a84ff'", "Its colour."], ["toggle", "boolean", "true", "Tools toggle aria-pressed on click."], ["onTool", "(name) => void", "—", "Called with the tool name."], ...MAT],
    a11y: ["role=toolbar with a label; each tool has aria-label and aria-pressed.", "The lens follows keyboard focus as well as the pointer."],
  },
  dock: {
    name: "Dock", cls: "GlassDock", blurb: "App tiles on a glass shelf that swell toward the pointer.",
    lead: "A shelf of app tiles. Tiles near the pointer swell on springs and push their neighbours aside; the shelf of glass grows with them, and the hovered name floats above in a small bead of glass.",
    use: ["Launchers and app switchers.", "A playful home screen or portfolio."],
    not: ["Navigation people must read: tiles need recognisable icons.", "Touch-only screens: magnification needs a pointer."],
    code: `new GlassDock(stage, {
  label: "Apps",
  onOpen: (name) => console.log("open", name),
});`,
    props: [["apps", "[name, icon, 'colorA,colorB'][]", "seven apps", "Tiles with a name, an icon and a gradient."], ["onOpen", "(name) => void", "—", "Called when a tile is pressed."], ...MAT],
    a11y: ["Rendered as nav with a label; each tile is a button with aria-label.", "Focus shows the same name bead as hover."],
  },
  tabs: {
    name: "Tabs", cls: "GlassTabs", blurb: "A lens travels to the selection, stretching as it moves.",
    lead: "Segmented tabs on a glass track. A clear lens travels to the selected tab on a spring; it stretches with its speed and lifts above the track while it moves, then settles.",
    use: ["Switching between views of the same content: day, week, month.", "Two to five short labels."],
    not: ["Actions: use Button Group.", "Long or many labels: use Select."],
    code: `new GlassTabs(stage, {
  items: ["Today", "Week", "Month", "Year"],
  label: "Range",
  onChange: (index, name) => console.log(index, name),
});`,
    props: [["items", "string[]", "One, Two, Three", "Tab labels."], ["value", "number", "0", "Selected index."], ["onChange", "(index, label) => void", "—", "Called on change."], ["lensTint", "string", "—", "Tint the lens."], ...MAT],
    a11y: ["role=tablist with role=tab buttons and aria-selected.", "Arrow keys move the selection; only the selected tab is in tab order."],
  },
  switch: {
    name: "Switch", cls: "GlassSwitch", blurb: "The knob swells into clear glass while you hold it.",
    lead: "An on/off switch on a real checkbox. While pressed, the white knob stretches and turns into a clear lens; it springs across and the track fills with tint as it turns on.",
    use: ["Settings that take effect at once.", "Binary choices with a clear on and off."],
    not: ["Choices that need a submit button: use Checkbox.", "More than two states: use Tabs."],
    code: `for (const [name, on, tint] of [["Wi-Fi", true, "#30d158"], ["Focus", false, "#5e5ce6"], ["Low power", false, "#ffd60a"]]) {
  const row = document.createElement("div");
  row.className = "demo-row";
  row.innerHTML = "<span>" + name + "</span>";
  stage.ui.append(row);
  new GlassSwitch(stage, { parent: row, checked: on, label: name, tint });
}`, layout: COLUMN,
    props: [["checked", "boolean", "false", "Initial state."], ["label", "string", "'Toggle'", "Accessible name."], ["tint", "string", "'#30d158'", "Track colour when on."], ["onChange", "(checked) => void", "—", "Called on change."]],
    a11y: ["A native checkbox with role=switch: Space toggles it.", "Give it a label that names the setting."],
  },
  checkbox: {
    name: "Checkbox", cls: "GlassCheckbox", blurb: "The box fills with tint and the tick draws itself.",
    lead: "A checkbox made of a small glass box. Checking it fills the glass with tint on a spring and draws the tick stroke by stroke; the box squashes under your finger.",
    use: ["Lists of independent options.", "Agreeing to terms before a submit."],
    not: ["Settings that apply at once: use Switch.", "One choice from many: use Radio Group."],
    code: `new GlassCheckbox(stage, { label: "Email me receipts", checked: true });
new GlassCheckbox(stage, { label: "Share anonymous stats" });
new GlassCheckbox(stage, { label: "Keep me signed in", tint: "#30d158" });`, layout: COLUMN + ";align-items:flex-start;width:fit-content;margin:auto",
    props: [["label", "string", "—", "Text next to the box."], ["checked", "boolean", "false", "Initial state."], ["tint", "string", "'#0a84ff'", "Fill colour."], ["onChange", "(checked) => void", "—", "Called on change."]],
    a11y: ["A native checkbox inside a label: the whole row is clickable and Space toggles it."],
  },
  "radio-group": {
    name: "Radio Group", cls: "GlassRadioGroup", blurb: "A tinted drop rolls to the chosen ring.",
    lead: "One choice from a short list. Each option has a ring of glass; a tinted drop rolls from ring to ring on a spring and stretches as it travels.",
    use: ["Two to five mutually exclusive options with a short hint each.", "Shipping speeds, plans, sizes."],
    not: ["Many options: use Select.", "Independent options: use Checkbox."],
    code: `new GlassRadioGroup(stage, {
  label: "Delivery",
  options: [
    { label: "Standard", hint: "3 to 5 days" },
    { label: "Express", hint: "Tomorrow" },
    { label: "Pick up", hint: "Ready in an hour" },
  ],
  onChange: (value) => console.log(value),
});`,
    props: [["options", "{label, hint?, value?}[]", "three", "The choices."], ["value", "number", "0", "Index chosen at first."], ["tint", "string", "'#0a84ff'", "Colour of the drop."], ["onChange", "(value) => void", "—", "Called on change."]],
    a11y: ["Native radio inputs in a role=radiogroup: arrow keys move the choice."],
  },
  slider: {
    name: "Slider", cls: "GlassSlider", blurb: "The thumb opens into a magnifying lens while you drag.",
    lead: "A range slider on a real range input. The track is a thin strip of glass with a tinted fill; the white thumb grows into a clear, magnifying lens while you hold it.",
    use: ["Volume, brightness, any value where feel matters more than precision."],
    not: ["Exact numbers: pair it with an input or use Stepper."],
    code: `const out = document.createElement("output");
out.className = "demo-readout";
out.textContent = "Volume 40";
stage.ui.append(out);
new GlassSlider(stage, {
  width: 300, min: 0, max: 100, value: 40, label: "Volume", tint: "#0a84ff",
  onInput: (v) => (out.textContent = "Volume " + v),
});`, layout: COLUMN,
    props: [["min / max / step", "number", "0 / 100 / 1", "Range."], ["value", "number", "40", "Initial value."], ["width", "number", "280", "Width in px."], ["label", "string", "'Value'", "Accessible name."], ["tint", "string", "'#0a84ff'", "Fill colour."], ["onInput", "(value) => void", "—", "Called while dragging."]],
    a11y: ["A native range input: arrow keys, Page Up/Down, Home and End all work."],
  },
  stepper: {
    name: "Stepper", cls: "GlassStepper", blurb: "Minus, a rolling number, plus.",
    lead: "A pill with two small drops for minus and plus. The number rolls up or down as it changes; the drops squash when pressed.",
    use: ["Small counts: tickets, guests, servings.", "Values that change one step at a time."],
    not: ["Wide ranges: use Slider."],
    code: `new GlassStepper(stage, { label: "Guests", value: 2, min: 1, max: 12, onChange: (v) => console.log(v) });`,
    props: [["value", "number", "1", "Start value."], ["min / max / step", "number", "0 / 99 / 1", "Limits."], ["label", "string", "'Quantity'", "Group label."], ["onChange", "(value) => void", "—", "Called on change."], ...MAT],
    a11y: ["Buttons are labelled Decrease and Increase; the value sits in an aria-live output."],
  },
  select: {
    name: "Select", cls: "GlassSelect", blurb: "The list grows out of its button and melts back in.",
    lead: "A select whose list of options grows out of the button as one body of glass, the two joined through a smooth minimum, and melts back into it when you choose.",
    use: ["Choosing one of four or more options.", "Places where Tabs would not fit."],
    not: ["Two or three options: use Tabs or Radio Group.", "Actions: use Dropdown Menu."],
    code: `new GlassSelect(stage, {
  label: "Wallpaper",
  options: ["Ocean", "Forest", "Desert", "Glacier", "Nebula"],
  value: "Forest",
  onChange: (v) => console.log(v),
});`, layout: CENTER + ";align-items:flex-start;padding-top:60px",
    props: [["options", "string[]", "four", "The options."], ["value", "string", "first", "Selected option."], ["label", "string", "'Options'", "Listbox label."], ["onChange", "(value) => void", "—", "Called on change."], ...MAT],
    a11y: ["Button with aria-haspopup=listbox and aria-expanded; options use role=option and aria-selected.", "Arrow keys move, Enter chooses, Escape closes and returns focus."],
  },
  "date-reel": {
    name: "Date Reel", cls: "GlassDateReel", blurb: "Flick wheels of months, days and years under a band of glass.",
    lead: "Three wheels you flick or scroll, snapping row by row. The middle row sits under a band of clear, magnifying glass; rows tilt away as they leave it.",
    use: ["Birthdays, booking dates and other dates people know by heart.", "Touch screens where a calendar grid is cramped."],
    not: ["Picking a date relative to others (a week view, availability): use a calendar."],
    code: `new GlassDateReel(stage, {
  label: "Date of birth",
  value: new Date(1996, 4, 14),
  onChange: ({ day, month, year }) => console.log(day, month + 1, year),
});`,
    props: [["value", "Date", "today", "Initial date."], ["months", "string[]", "Jan … Dec", "Month names."], ["label", "string", "'Date'", "Group label."], ["onChange", "({day, month, year}) => void", "—", "Called as wheels settle."], ...MAT],
    a11y: ["Each wheel is a focusable listbox: arrow keys step it, and the centred row has aria-selected."],
  },
  input: {
    name: "Input", cls: "GlassInput", blurb: "Focus warms the glass; a clear button buds off.",
    lead: "A text field in a slab of glass. Focus warms it with a touch of tint and a stronger rim; once there is text, a small clear button buds off on the right.",
    use: ["Short text over imagery: names, codes, messages."],
    not: ["Long text: use a plain textarea.", "Search: use Search."],
    code: `new GlassInput(stage, { label: "Name", placeholder: "Ada Lovelace" });
new GlassInput(stage, { label: "Email", type: "email", placeholder: "ada@example.com", icon: "mail" });`, layout: COLUMN,
    props: [["label", "string", "—", "Visible label above the field."], ["placeholder", "string", "'Your name'", "Placeholder."], ["type", "string", "'text'", "Input type."], ["icon", "string", "—", "Leading icon."], ["onInput", "(value) => void", "—", "Called as you type."], ...MAT],
    a11y: ["A real input with a visible label.", "The clear button is labelled Clear and returns focus to the field."],
  },
  search: {
    name: "Search", cls: "GlassSearch", blurb: "A drop that opens into a field; cancel buds off it.",
    lead: "A round drop with a magnifier that opens into a search field. As it opens, a cancel button buds off its end as a separate drop, joined to it by a neck of glass at first.",
    use: ["Search that should stay out of the way until needed."],
    not: ["Search that is the point of the page: show the full field from the start."],
    code: `new GlassSearch(stage, { placeholder: "Search photos", onSearch: (q) => console.log(q) });`,
    props: [["placeholder", "string", "'Search'", "Placeholder."], ["label", "string", "'Search'", "Accessible name."], ["onSearch", "(query) => void", "—", "Called as you type."], ...MAT],
    a11y: ["The drop is focusable and opens with Enter or Space; Escape closes it."],
  },
  "slide-to-confirm": {
    name: "Slide to Confirm", cls: "GlassSlideToConfirm", blurb: "Drag the glass thumb to the end to confirm.",
    lead: "For actions that should not happen by accident. Drag the thumb along the track; the label fades as you go, the thumb stretches with your speed, and at the end it turns green and confirms. Let go early and it springs back.",
    use: ["Payments, deletions, unlocking.", "The start of a sweep: confirm, then turn the page."],
    not: ["Everyday actions: a slide is slower than a press."],
    code: `const slide = new GlassSlideToConfirm(stage, {
  label: "Slide to pay",
  doneLabel: "Paid",
  onConfirm: () => setTimeout(() => slide.reset(), 1600),
});`,
    props: [["label / doneLabel", "string", "'Slide to confirm' / 'Confirmed'", "Text before and after."], ["onConfirm", "(thumb) => void", "—", "Called at the end."], ["onProgress", "(0..1) => void", "—", "While dragging."], ["width", "number", "300", "Width in px."], ["tint", "string", "'#30d158'", "Thumb colour once confirmed."], ["reset()", "method", "—", "Back to the start."]],
    a11y: ["The thumb is role=slider with aria-valuenow.", "Keyboard: Right arrow steps, Enter or End confirms at once."],
  },
  "dropdown-menu": {
    name: "Dropdown Menu", cls: "GlassDropdownMenu", blurb: "Actions pour out of the button as one body.",
    lead: "A menu of actions that pours out of its button as one body of glass, with icons, a separator and a destructive item in red.",
    use: ["Secondary actions for an item: edit, duplicate, share, delete."],
    not: ["Choosing a value: use Select.", "One or two actions: show them as buttons."],
    code: `new GlassDropdownMenu(stage, {
  label: "Actions",
  items: [
    { label: "Edit", icon: "edit" },
    { label: "Duplicate", icon: "copy" },
    { label: "Share", icon: "share" },
    "-",
    { label: "Delete", icon: "trash", danger: true },
  ],
  onSelect: (label) => console.log(label),
});`, layout: CENTER + ";align-items:flex-start;padding-top:50px",
    props: [["label", "string", "'Actions'", "Button text."], ["items", "({label, icon, danger} | '-')[]", "five", "Menu items; '-' is a separator."], ["onSelect", "(label) => void", "—", "Called on choice."], ...MAT],
    a11y: ["role=menu with menuitem buttons; arrow keys move, Escape closes and returns focus."],
  },
  popover: {
    name: "Popover", cls: "GlassPopover", blurb: "The button unfolds into a panel of your content.",
    lead: "A button that unfolds into a panel of glass holding your own content, joined to the button as it grows and melting back when closed.",
    use: ["A little extra detail or a short form next to its trigger."],
    not: ["Content that needs the whole screen's attention: use Dialog."],
    code: `new GlassPopover(stage, {
  label: "Opening hours",
  width: 240,
  html: "<b>Today</b><br>9:00 to 18:00<br><br><b>Weekend</b><br>10:00 to 16:00",
});`, layout: CENTER + ";align-items:flex-start;padding-top:50px",
    props: [["label", "string", "'Details'", "Button text."], ["html", "string", "—", "Panel content."], ["width", "number", "260", "Panel width in px."], ["title", "string", "label", "Accessible name of the panel."], ...MAT],
    a11y: ["The panel is role=dialog; Escape closes it and returns focus to the button."],
  },
  tooltip: {
    name: "Tooltip", cls: "GlassTooltip", blurb: "A small bead of glass pops up above any element.",
    lead: "A short hint in a bead of glass that pops up above its target on hover or focus, with a springy scale from its bottom edge.",
    use: ["Naming icon-only buttons.", "One short line of help."],
    not: ["Anything people must read to continue: show it on the page."],
    code: `const like = new GlassIconButton(stage, { icon: "heart", ariaLabel: "Like", size: "lg" });
new GlassTooltip(stage, { target: like.root, text: "Add to favourites" });
const share = new GlassIconButton(stage, { icon: "share", ariaLabel: "Share", size: "lg" });
new GlassTooltip(stage, { target: share.root, text: "Share a link" });`,
    props: [["target", "Element", "—", "The element it describes."], ["text", "string", "'Tooltip'", "The hint."], ["delay", "number", "250", "Hover delay in ms."], ...MAT],
    a11y: ["role=tooltip, linked with aria-describedby.", "Shows on focus as well as hover; Escape hides it."],
  },
  dialog: {
    name: "Dialog", cls: "GlassDialog", blurb: "A pane of glass rises over a dimmed stage.",
    lead: "A modal pane of glass that rises over a dimmed backdrop, with its own glass actions. Focus moves into it and stays there until it closes.",
    use: ["Confirming something destructive.", "A short decision that blocks the task."],
    not: ["Information that can wait: use Toast.", "Extra detail beside a control: use Popover."],
    code: `new GlassDialog(stage, {
  trigger: "Delete photo",
  title: "Delete this photo?",
  body: "It will be removed from all your devices. You can restore it for 30 days.",
  actions: [
    { label: "Cancel" },
    { label: "Delete", tint: "#ff453a", tintAmount: 0.8, onClick: () => console.log("deleted") },
  ],
});`,
    props: [["trigger", "string", "'Delete photo'", "Text of the button that opens it."], ["title / body", "string", "—", "Content."], ["actions", "ButtonOptions[]", "Cancel, Delete", "Buttons in the pane."], ["open() / close()", "methods", "—", "Open or close from code."], ...MAT],
    a11y: ["role=dialog with aria-modal and a labelled title.", "Focus moves to the first action, Tab cycles inside, Escape or the scrim closes it."],
  },
  toast: {
    name: "Toast", cls: "GlassToast", blurb: "Drops in from the top while the content leans in.",
    lead: "A short notice that drops in from the top on a spring. While it shows, the content behind it leans back a little, so the eye goes to it, then everything settles.",
    use: ["Confirming something that just happened: saved, sent, copied."],
    not: ["Errors that need action: show them where they happened.", "Questions: use Dialog."],
    code: `const toast = new GlassToast(stage, { lean: stage.ui.querySelector(".demo-content") });
new GlassButton(stage, { label: "Save to library", tint: "#0a84ff", tintAmount: 0.6,
  onClick: () => toast.show("Saved to your library") });`,
    pre: `<div class="demo-content"><div class="demo-art"></div><b>Evening Light</b><span>Photo · 4.2 MB</span></div>`, layout: COLUMN,
    props: [["text", "string", "'Saved to your library'", "Default message."], ["icon", "string", "'check'", "Icon in the green dot."], ["duration", "number", "2600", "How long it stays, in ms."], ["lean", "Element", "—", "Content to lean back while it shows."], ["show(text?, ms?)", "method", "—", "Show it."]],
    a11y: ["role=status with aria-live=polite, so it is announced without stealing focus."],
  },
  card: {
    name: "Card", cls: "GlassCard", blurb: "Holds your content; drag it and it wobbles into place.",
    lead: "A slab of glass for your own content. Drag it: it follows on a loose spring, bulges along the direction it moves and settles with a wobble.",
    use: ["Now playing, weather, a summary over imagery."],
    not: ["Long-form reading: plain panels read better than glass."],
    code: `new GlassCard(stage, {
  width: 290,
  html: \`<div class="demo-card">
    <div class="demo-art"></div>
    <small>Now playing</small>
    <h3>Glass Harbour</h3>
    <p>Low Tide Choir</p>
  </div>\`,
});`,
    props: [["html", "string", "—", "Card content."], ["width", "number", "auto", "Width in px."], ["radius", "number", "28", "Corner radius."], ["draggable", "boolean", "true", "Drag with pointer or arrow keys."], ...MAT],
    a11y: ["Focusable; arrow keys move it when draggable."],
  },
  accordion: {
    name: "Accordion", cls: "GlassAccordion", blurb: "Glass panels that follow their content as they open.",
    lead: "Questions in panels of glass. Opening one grows its panel with a springy height, and the glass follows the panel's edge every frame.",
    use: ["FAQs and settings groups people scan, then open one at a time."],
    not: ["Content everyone needs: show it open."],
    code: `new GlassAccordion(stage, {
  items: [
    { title: "What is liquid glass?", body: "A material that bends what is behind it at the rim and catches light on its edge." },
    { title: "Does it work without WebGL?", body: "Yes. Every stage falls back to CSS, and the controls are real HTML." },
    { title: "Can I use it in React?", body: "Create the stage on mount and destroy it on unmount." },
  ],
});`,
    props: [["items", "{title, body}[]", "three", "The panels."], ["single", "boolean", "true", "Only one open at a time."], ...MAT],
    a11y: ["Each header is a button with aria-expanded and aria-controls."],
  },
  badge: {
    name: "Badge", cls: "GlassBadge", blurb: "Small pills of glass, and a count that bumps.",
    lead: "Small pills of clear or tinted glass for status and labels, plus GlassCount, a bubble on any element that bumps when its number changes.",
    use: ["Status, categories, unread counts."],
    not: ["Actions: badges are not buttons."],
    code: `new GlassBadge(stage, { text: "New" });
new GlassBadge(stage, { text: "Live", dot: true, tint: "#ff453a", tintAmount: 0.75 });
new GlassBadge(stage, { text: "Pro", tint: "#bf5af2", tintAmount: 0.7 });
const bell = new GlassIconButton(stage, { icon: "bell", ariaLabel: "Notifications", size: "lg" });
const count = new GlassCount(stage, { target: bell.root, value: 3 });
let n = 3;
new GlassButton(stage, { label: "+1", size: "sm", onClick: () => (count.value = ++n) });`,
    props: [["text", "string", "'New'", "Badge text."], ["dot", "boolean", "false", "A coloured dot before the text."], ["GlassCount.target", "Element", "—", "Where the count sits."], ["GlassCount.value", "number", "1", "Set it to bump."], ...MAT],
    a11y: ["Counts are aria-live; give the target an aria-label that also states the count when it matters."],
  },
  progress: {
    name: "Progress", cls: "GlassProgress", blurb: "A glass track with a springy tinted fill.",
    lead: "A thin track of glass with a tinted fill that moves on a spring, or slides back and forth when the duration is unknown.",
    use: ["Uploads, downloads, steps of a setup."],
    not: ["Waits under a second: show nothing, or use Action Button."],
    code: `const p = new GlassProgress(stage, { label: "Uploading", value: 20, width: 300 });
new GlassProgress(stage, { label: "Preparing", indeterminate: true, width: 300, tint: "#bf5af2" });
setInterval(() => (p.value = p.value >= 100 ? 10 : p.value + 15), 900);`, layout: COLUMN,
    props: [["value", "number", "40", "0 to 100; set it to animate."], ["indeterminate", "boolean", "false", "Unknown duration."], ["label", "string", "'Uploading'", "Shown above and used as the accessible name."], ["width", "number", "300", "Width in px."], ["tint", "string", "'#0a84ff'", "Fill colour."]],
    a11y: ["role=progressbar with aria-valuenow (left out when indeterminate)."],
  },
  surface: {
    name: "Surface", cls: "GlassSurface", blurb: "Put glass on any element you already have.",
    lead: "The building block under most components: glass that follows any element's on-screen box, corner radius and opacity, including CSS transitions and transforms. Add wobble to give it the springy hover and press.",
    use: ["Your own components: a nav bar, a chip, a panel.", "Anything you animate with CSS: the glass follows."],
    not: ["More than about ten pieces of glass on one stage: group them."],
    code: `const chip = document.createElement("div");
chip.textContent = "Any element";
chip.style.cssText = "padding:14px 22px;border-radius:18px;font-weight:600;transition:transform .5s cubic-bezier(.3,1.4,.5,1)";
stage.ui.append(chip);
new GlassSurface(stage, chip, { refraction: 24, frost: 3, wobble: true });
chip.onclick = () => (chip.style.transform = chip.style.transform ? "" : "rotate(-8deg) translateY(-20px)");`,
    props: [["el", "Element", "—", "The element to follow (second argument)."], ["wobble", "boolean | {hover, press, pull}", "false", "Springy hover and press on the element."], ["group / merge", "string / number", "—", "Shapes in one group melt together."], ["radius", "number", "from CSS", "Override the corner radius."], ...MAT],
    a11y: ["Adds no semantics: your element keeps its own role and focus."],
  },
  lens: {
    name: "Lens", cls: "GlassLens", blurb: "A free lens to drag over anything.",
    lead: "A free piece of glass you drag over the backdrop: refraction at the rim, magnification in the middle and a colour fringe at the edge. The playground uses it to tune every parameter.",
    use: ["Heroes and playful moments.", "Tuning the material before you use it elsewhere."],
    not: ["Controls: a lens does nothing on its own."],
    code: `new GlassLens(stage, { width: 240, height: 130, radius: 65, refraction: 34, magnify: 0.14, chroma: 2.5 });`,
    props: [["width / height / radius", "number", "220 / 120 / 999", "Size."], ["at", "[x, y]", "[0.5, 0.5]", "Start position as fractions of the stage."], ["magnify / chroma", "number", "0.12 / 2.5", "Centre magnification and colour fringe."], ...MAT],
    a11y: ["Decorative: aria-hidden."],
  },
  droplets: {
    name: "Droplets", cls: "GlassDroplets", blurb: "A drop that splits and merges through a smooth minimum.",
    lead: "A drop of glass that splits into beads and melts back together. Move the pointer and a bead follows it out of the drop, joined by a neck until it lets go.",
    use: ["Loading and idle states, playful heroes."],
    not: ["Anything functional: it is decoration."],
    code: `new GlassDroplets(stage, {
  count: 4,     // beads around the drop
  merge: 40,    // smooth-minimum width in px: bigger means a softer neck
  onToggle: (split) => console.log(split),
});`, layout: "",
    props: [["count", "number", "4", "Beads around the drop (up to 10)."], ["merge", "number", "34", "Smooth-minimum width in px."], ["size", "number", "auto", "Radius of the drop."], ["spread", "number", "1.95", "How far beads go, in drop radii."]],
    a11y: ["role=button: Enter or Space splits and merges."],
  },
  sweep: {
    name: "Sweep", cls: "sweepPage", blurb: "A wave of colour turns the page behind it.",
    lead: "A page transition, from Liquid Glass UI (MIT) and used here unchanged. While the work runs the page leans in towards the control, then it is struck: a ring opens from under the control, or a wave from a side, and the next page is already there behind it. The wave carries its colours and specks of light, bends the page at its crest, and leaves its colour on the edges of the screen as it goes.",
    use: ["The one step that changes the whole screen: signing in, paying, opening the app from its landing page.", "The end of a Slide to Confirm."],
    not: ["Every link and tab: it takes the whole screen for a second.", "Changes to part of a page: Dialog, Popover or Accordion open in place."],
    custom: true,
    props: [["at", "{ x, y }", "—", "What the page leans in towards. sweepFrom(control, from) fills in at, keep, under, span and from."],
      ["from", "'top' | 'bottom' | 'left' | 'right' | 'center'", "SWEEP.from ('top')", "A side of the screen, or 'center': a ring that opens from the control."],
      ["work", "Promise", "—", "What the page waits on. It leans for as long as this takes, SWEEP.gather ms at the least."],
      ["change", "() => unknown", "—", "Turns the page. It runs inside the view transition."],
      ["colors", "[deep, vivid, light, pale] | null", "null", "Four hex colours from the back of the wake to its front; null is the kit's own palette."],
      ["tune", "Partial<typeof SWEEP>", "—", "Any of SWEEP's numbers for this turn alone: edge, linger, tones, beat, sink, …"],
      ["returns", "boolean", "—", "false when nothing plays (reduced motion, no WebGL2, no view transitions, a sweep already playing); change is not called then."]],
    a11y: ["Under prefers-reduced-motion nothing plays: sweepPage returns false and you turn the page yourself.", "The transition ends at once on any pointer, wheel or key press."],
  },
};

export const GUIDES = [
  ["introduction", "Introduction"],
  ["installation", "Installation"],
  ["building-a-screen", "Building a screen"],
  ["playground", "Playground"],
  ["three-d", "Glass in 3D"],
  ["skill", "The Claude skill"],
];

export const ORDER = [...GUIDES.map(([s]) => s), ...GROUPS.flatMap(([, list]) => list)];

