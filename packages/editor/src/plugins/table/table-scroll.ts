import type { LexicalEditor } from "lexical";

export function getTableScrollContainer(editor: LexicalEditor, nodeKey: string): HTMLElement | null {
  const dom = editor.getElementByKey(nodeKey);
  if (!dom) return null;

  if (dom.classList.contains("editor-table-scrollable-wrapper")) {
    return dom;
  }

  const scrollWrapper = dom.closest(".editor-table-scrollable-wrapper") as HTMLElement | null;
  if (scrollWrapper) {
    return scrollWrapper;
  }

  const parent = dom.parentElement;
  if (
    parent &&
    (parent.classList.contains("editor-table-scrollable-wrapper") || parent.scrollWidth > parent.clientWidth)
  ) {
    return parent;
  }

  return dom;
}

export function resetScrollLeft(scrollContainer: HTMLElement) {
  scrollContainer.scrollTo({ left: 0, behavior: "smooth" });
  setTimeout(() => {
    if (scrollContainer.scrollLeft !== 0) {
      scrollContainer.scrollLeft = 0;
    }
    // WebKitGTK reflow to unstick visually shifted scroll containers
    const prevOverflow = scrollContainer.style.overflowX;
    scrollContainer.style.overflowX = "hidden";
    void scrollContainer.offsetWidth;
    scrollContainer.style.overflowX = prevOverflow;
  }, 150);
}

export function scrollTableLeft(editor: LexicalEditor, nodeKey: string) {
  const scrollContainer = getTableScrollContainer(editor, nodeKey);
  if (!scrollContainer) return;

  const step = Math.max(250, Math.round(scrollContainer.clientWidth * 0.75));
  const targetLeft = Math.max(0, scrollContainer.scrollLeft - step);
  if (targetLeft === 0) {
    resetScrollLeft(scrollContainer);
  } else {
    scrollContainer.scrollTo({
      left: targetLeft,
      behavior: "smooth",
    });
  }
}
