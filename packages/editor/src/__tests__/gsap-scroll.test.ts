import { describe, expect, it, vi } from "vitest";
import { createEditor } from "lexical";
import {
  SMOOTH_SCROLL_COMMAND,
  type SmoothScrollPayload,
} from "../plugins/gsap-scroll-plugin.js";

describe("GsapScrollPlugin", () => {
  it("defines and registers SMOOTH_SCROLL_COMMAND", () => {
    const editor = createEditor();
    const handler = vi.fn();

    const unregister = editor.registerCommand(
      SMOOTH_SCROLL_COMMAND,
      (payload: SmoothScrollPayload) => {
        handler(payload);
        return true;
      },
      0
    );

    const payload: SmoothScrollPayload = {
      target: { y: "top" },
      duration: 0.5,
    };

    editor.dispatchCommand(SMOOTH_SCROLL_COMMAND, payload);

    expect(handler).toHaveBeenCalledWith(payload);
    unregister();
  });
});
