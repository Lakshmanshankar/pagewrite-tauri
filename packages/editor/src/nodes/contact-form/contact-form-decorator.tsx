import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@pagewrite/ui/components/ui/dropdown-menu";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useLexicalEditable } from "@lexical/react/useLexicalEditable";
import { useLexicalNodeSelection } from "@lexical/react/useLexicalNodeSelection";
import { mergeRegister } from "@lexical/utils";
import { $getNodeByKey, type NodeKey } from "lexical";
import { ExternalLink, MoreVertical } from "lucide-react";
import type { SVGProps } from "react";
import { useCallback, useEffect, useState } from "react";

import {
  BlueSky,
  Facebook,
  Figma,
  Github,
  Instagram,
  Leetcode,
  LinkedIn,
  Mail,
  Medium,
  Reddit,
  Twitter,
} from "../../icons";
import { $isContactFormNode } from "./contact-form-node";

export const PLATFORM_ICONS: Record<string, React.FC<SVGProps<SVGSVGElement>>> = {
  github: Github,
  x: Twitter,
  leetcode: Leetcode,
  linkedin: LinkedIn,
  medium: Medium,
  bluesky: BlueSky,
  facebook: Facebook,
  reddit: Reddit,
  instagram: Instagram,
  figma: Figma,
  mail: Mail,
  email: Mail,
};

export const ALL_PLATFORMS = [
  "github",
  "x",
  "leetcode",
  "linkedin",
  "medium",
  "bluesky",
  "facebook",
  "reddit",
  "instagram",
  "figma",
  "mail",
];

const getContactUrl = (contacts: Record<string, string | undefined>, platform: string): string | undefined => {
  const lower = platform.toLowerCase();
  if (lower === "mail") {
    return contacts.mail || contacts.email;
  }
  if (lower === "email") {
    return contacts.email || contacts.mail;
  }
  return contacts[lower];
};

const getPlatformHref = (platform: string, url: string): string => {
  const lower = platform.toLowerCase();
  if (lower === "mail" || lower === "email") {
    return url.startsWith("mailto:") ? url : `mailto:${url}`;
  }
  return url;
};

type Props = {
  visibleLinks: string[];
  nodeKey: NodeKey;
};

export function ContactFormDecorator({ visibleLinks, nodeKey }: Props) {
  const [editor] = useLexicalComposerContext();
  const isEditable = useLexicalEditable();
  const [isSelected, setSelected, clearSelection] = useLexicalNodeSelection(nodeKey);
  const [selection, setSelectionState] = useState(false);

  useEffect(() => {
    return mergeRegister(
      editor.registerUpdateListener(({ editorState }) => {
        setSelectionState(editorState.read(() => isSelected));
      }),
    );
  }, [editor, isSelected]);

  const onSelect = useCallback(
    (e: React.MouseEvent) => {
      if (!isEditable) return;
      e.preventDefault();
      clearSelection();
      setSelected(true);
    },
    [clearSelection, setSelected, isEditable],
  );

  const toggleLink = useCallback(
    (platform: string) => {
      if (!isEditable) return;

      editor.update(() => {
        const node = $getNodeByKey(nodeKey);
        if ($isContactFormNode(node)) {
          const currentLinks = node.getVisibleLinks();
          const isMail = platform === "mail" || platform === "email";
          const isPresent = isMail
            ? currentLinks.some((p) => p.toLowerCase() === "mail" || p.toLowerCase() === "email")
            : currentLinks.some((p) => p.toLowerCase() === platform.toLowerCase());

          const next = isPresent
            ? currentLinks.filter((p) => {
                const lower = p.toLowerCase();
                return isMail ? lower !== "mail" && lower !== "email" : lower !== platform.toLowerCase();
              })
            : [...currentLinks, platform];
          node.updateVisibleLinks(next);
        }
      });
    },
    [editor, nodeKey, isEditable],
  );

  const contacts: Record<string, string | undefined> = {};
  const activeLinks = visibleLinks
    .map((platform) => [platform, getContactUrl(contacts, platform)] as const)
    .filter((entry): entry is [string, string] => Boolean(entry[1]));

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Auto-open when newly inserted (visibleLinks is empty)
  useEffect(() => {
    if (isEditable && visibleLinks.length === 0) {
      setIsDropdownOpen(true);
    }
  }, [isEditable, visibleLinks.length]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Node selection click handler
    <div
      className={`relative flex w-full flex-wrap items-center gap-2 rounded-md p-3 transition-colors ${selection && isEditable ? "bg-primary/10" : "bg-muted/50"}`}
      onClick={onSelect}
    >
      {activeLinks.length > 0 ? (
        activeLinks.map(([platform, url]) => {
          const Icon = PLATFORM_ICONS[platform.toLowerCase()];
          const href = getPlatformHref(platform, url);

          return (
            <a
              key={platform}
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={`${platform}: ${url}`}
              title={`${platform}: ${url}`}
              className={`inline-flex items-center justify-center rounded-md text-foreground hover:bg-accent/50 h-10 w-10 transition-colors ${isEditable ? "pointer-events-none" : ""}`}
            >
              {Icon ? (
                <Icon className="w-6 h-6 fill-current" />
              ) : (
                <span className="text-sm capitalize">{platform.substring(0, 1)}</span>
              )}
            </a>
          );
        })
      ) : (
        <span className="text-sm text-muted-foreground italic px-2">No links selected</span>
      )}

      {isEditable && (
        <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Contact links settings"
              title="Settings"
              className="inline-flex items-center justify-center rounded-md h-10 w-8 text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors ml-auto"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              <MoreVertical className="w-5 h-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-48 z-50"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <DropdownMenuLabel className="flex items-center justify-between">
              Show links
              <button
                type="button"
                className="text-xs text-primary hover:underline font-normal inline-flex items-center gap-1"
                onClick={() => {
                  setIsDropdownOpen(false);
                }}
              >
                Edit <ExternalLink className="w-3 h-3" />
              </button>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {ALL_PLATFORMS.map((platform) => {
              const isMail = platform === "mail" || platform === "email";
              const isChecked = isMail
                ? visibleLinks.some((p) => p.toLowerCase() === "mail" || p.toLowerCase() === "email")
                : visibleLinks.some((p) => p.toLowerCase() === platform.toLowerCase());

              return (
                <DropdownMenuCheckboxItem
                  key={platform}
                  checked={isChecked}
                  className="capitalize"
                  onCheckedChange={() => toggleLink(platform)}
                  onSelect={(e) => e.preventDefault()}
                >
                  {platform}
                </DropdownMenuCheckboxItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
