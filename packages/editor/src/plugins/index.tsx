import { AutoFocusPlugin } from "@lexical/react/LexicalAutoFocusPlugin";
import { CheckListPlugin } from "@lexical/react/LexicalCheckListPlugin";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { MarkdownShortcutPlugin } from "@lexical/react/LexicalMarkdownShortcutPlugin";
import { TabIndentationPlugin } from "@lexical/react/LexicalTabIndentationPlugin";
import { CalloutPlugin } from "./callout/plugin";
import { CodeBlockPlugin } from "./code-block/plugin";
import { CodeHighlightCustomPlugin } from "./code-highlight";
import { ColumnPlugin } from "./column/plugin";
import { ContactFormPlugin } from "./contact-form/plugin";
import { ContextMenuPlugin } from "./context-menu";
import { DebugDockPlugin } from "./debug-dock";
import { DraggableBlockPlugin } from "./drag-and-drop-plugin";
import { ElementPopoverPlugin } from "./element-popover/plugin";
import { EmojiPickerPlugin } from "./emoji/emoji-picker-plugin";
import { EmptyParagraphHintPlugin } from "./empty-paragraph-hint-plugin";
import { GsapScrollPlugin } from "./gsap-scroll-plugin";
import { ImagesPlugin } from "./image-node-plugin";
import { InlineMathPlugin } from "./inline-math-plugin";
import { MD_TRANSFORMERS } from "./markdown-plugin";
import { SlashMenuPlugin } from "./slash-menu/slash-menu-plugin";
import { TablePlugin } from "./table/plugin";
import { FloatMenu } from "./text/floating-toolbar";
import { TextFormattingPlugin } from "./text/text-formating-plugin";
import EnsureLastParagraphPlugin from "./trailing-paragraph-plugin";
import { VariantStatePlugin } from "./variants/variant";
import { CountCharacterPlugin } from "./word-count";

export function LexicalPlugins({ floatingAnchorElem }: { floatingAnchorElem: HTMLDivElement | null }) {
  return (
    <>
      <VariantStatePlugin />
      <HistoryPlugin />
      <ListPlugin />
      <TablePlugin hasCellMerge={false} hasCellBackgroundColor={false} hasHorizontalScroll />
      <MarkdownShortcutPlugin transformers={MD_TRANSFORMERS} />
      <CheckListPlugin />
      <TabIndentationPlugin />
      <AutoFocusPlugin />
      <EnsureLastParagraphPlugin />
      <SlashMenuPlugin />
      <EmptyParagraphHintPlugin anchorElem={floatingAnchorElem} />
      <ImagesPlugin />
      <CountCharacterPlugin />
      <CalloutPlugin />
      <ElementPopoverPlugin />
      <DraggableBlockPlugin anchorElem={floatingAnchorElem} />
      <ContextMenuPlugin />
      <CodeBlockPlugin />
      <CodeHighlightCustomPlugin />
      <ColumnPlugin />
      <FloatMenu>
        <TextFormattingPlugin />
      </FloatMenu>
      <ContactFormPlugin />
      <EmojiPickerPlugin />
      <InlineMathPlugin />
      <GsapScrollPlugin />
      <DebugDockPlugin />
    </>
  );
}
