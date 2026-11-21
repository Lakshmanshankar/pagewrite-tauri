import { EllipsisVertical } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";

type ElementPopoverTriggerOptions = {
  ariaLabel: string;
  nodeType: string;
};

const TRIGGER_ICON_MARKUP = renderToStaticMarkup(<EllipsisVertical size={14} strokeWidth={2.5} />);

export function ensureElementPopoverTrigger(
  container: HTMLElement,
  options: ElementPopoverTriggerOptions,
): HTMLSpanElement {
  container.setAttribute("data-element-popover-root", options.nodeType);

  let trigger = container.querySelector("[data-element-popover-trigger]") as HTMLSpanElement | null;

  if (!trigger) {
    trigger = document.createElement("span");
    trigger.classList.add("editor-element-popover-trigger");
    trigger.setAttribute("data-element-popover-trigger", "true");
    trigger.setAttribute("contenteditable", "false");
    trigger.setAttribute("draggable", "false");
    container.appendChild(trigger);
  }

  trigger.setAttribute("aria-label", options.ariaLabel);
  trigger.setAttribute("contenteditable", "false");
  trigger.setAttribute("draggable", "false");
  trigger.innerHTML = TRIGGER_ICON_MARKUP;

  return trigger;
}
