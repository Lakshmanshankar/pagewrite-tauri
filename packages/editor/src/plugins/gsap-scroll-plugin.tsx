import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  COMMAND_PRIORITY_EDITOR,
  createCommand,
  type LexicalCommand,
  type NodeKey,
} from "lexical";
import { gsap } from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import type { JSX } from "react";
import { useEffect, useRef } from "react";

// Register ScrollToPlugin once with GSAP
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollToPlugin);
}

export type SmoothScrollTarget =
  | { nodeKey: NodeKey }
  | { element: HTMLElement }
  | { selector: string }
  | { y: number | "top" | "bottom" };

export type SmoothScrollPayload = {
  target: SmoothScrollTarget;
  duration?: number;
  offsetY?: number;
  ease?: string;
  onComplete?: () => void;
};

export const SMOOTH_SCROLL_COMMAND: LexicalCommand<SmoothScrollPayload> =
  createCommand("SMOOTH_SCROLL_COMMAND");

export type GsapScrollPluginProps = {
  scrollContainer?: HTMLElement | Window | null;
  defaultDuration?: number;
  defaultEase?: string;
  defaultOffsetY?: number;
};

export function findScrollContainer(element: HTMLElement | null): HTMLElement | Window {
  if (!element || typeof window === "undefined") {
    return typeof window !== "undefined" ? window : ({} as Window);
  }

  let parent = element.parentElement;
  while (parent && parent !== document.body && parent !== document.documentElement) {
    const style = window.getComputedStyle(parent);
    const overflowY = style.overflowY;
    if (overflowY === "auto" || overflowY === "scroll") {
      return parent;
    }
    parent = parent.parentElement;
  }

  return window;
}

export function GsapScrollPlugin({
  scrollContainer,
  defaultDuration = 0.6,
  defaultEase = "power2.out",
  defaultOffsetY = 24,
}: GsapScrollPluginProps = {}): JSX.Element | null {
  const [editor] = useLexicalComposerContext();
  const activeTweenRef = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    return editor.registerCommand<SmoothScrollPayload>(
      SMOOTH_SCROLL_COMMAND,
      (payload) => {
        if (typeof window === "undefined") return false;

        const rootElement = editor.getRootElement();
        const container = scrollContainer ?? findScrollContainer(rootElement);

        const duration = payload.duration ?? defaultDuration;
        const ease = payload.ease ?? defaultEase;
        const offsetY = payload.offsetY ?? defaultOffsetY;

        let target: HTMLElement | number | "max" | "min" | null = null;

        if ("nodeKey" in payload.target) {
          target = editor.getElementByKey(payload.target.nodeKey);
        } else if ("element" in payload.target) {
          target = payload.target.element;
        } else if ("selector" in payload.target) {
          target = document.querySelector<HTMLElement>(payload.target.selector);
        } else if ("y" in payload.target) {
          const y = payload.target.y;
          target = y === "top" ? 0 : y === "bottom" ? "max" : y;
        }

        if (target === null) {
          return false;
        }

        if (activeTweenRef.current) {
          activeTweenRef.current.kill();
        }

        activeTweenRef.current = gsap.to(container, {
          scrollTo: {
            y: target,
            offsetY,
            autoKill: true,
          },
          duration,
          ease,
          onComplete: () => {
            activeTweenRef.current = null;
            payload.onComplete?.();
          },
          overwrite: "auto",
        });

        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    );
  }, [editor, scrollContainer, defaultDuration, defaultEase, defaultOffsetY]);

  useEffect(() => {
    return () => {
      if (activeTweenRef.current) {
        activeTweenRef.current.kill();
        activeTweenRef.current = null;
      }
    };
  }, []);

  return null;
}
