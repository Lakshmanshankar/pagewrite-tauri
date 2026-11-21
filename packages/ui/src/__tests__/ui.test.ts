import { describe, expect, it } from "vitest";
import { buttonVariants } from "../components/button.js";
import { cn } from "../utils.js";

describe("UI utilities", () => {
  it("merges classes properly with tailwind-merge and clsx", () => {
    const result = cn("px-2 py-1", "px-4", { "text-red-500": true, "text-blue-500": false });
    expect(result).toBe("py-1 px-4 text-red-500");
  });

  it("computes button variant classes", () => {
    const classes = buttonVariants({ variant: "destructive", size: "sm" });
    expect(classes).toContain("bg-destructive");
    expect(classes).toContain("text-xs");
  });
});
