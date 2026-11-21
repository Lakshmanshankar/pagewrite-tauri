import { Button } from "@pagewrite/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@pagewrite/ui/components/ui/dialog";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { mergeRegister } from "@lexical/utils";
import {
  $createParagraphNode,
  $getNodeByKey,
  $insertNodes,
  $isParagraphNode,
  COMMAND_PRIORITY_EDITOR,
  createCommand,
  type LexicalCommand,
  type LexicalEditor,
} from "lexical";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { type ImageMetadata, ImageSourceSelector } from "./../components/image-selector";
import { getEditorContentMaxWidthNumber } from "../config/editor-width";
import { $createImageNode, $isImageNode, ImageNode, type ImagePayload } from "./../nodes/image/image-node";

export type InsertImagePayload = Readonly<ImagePayload>;

export type Dimensions = {
  width: number;
  height: number;
};

export const INSERT_IMAGE_COMMAND: LexicalCommand<InsertImagePayload> = createCommand("INSERT_IMAGE_COMMAND");

export const SHOW_IMAGE_MODAL: LexicalCommand<{ show: boolean; nodeKey?: string }> = createCommand("SHOW_IMAGE_MODAL");

export const FOCUS_IMAGE_NEXT_PARAGRAPH_COMMAND: LexicalCommand<{ nodeKey: string }> = createCommand(
  "FOCUS_IMAGE_NEXT_PARAGRAPH_COMMAND",
);

export function focusNextParagraphOfImage(editor: LexicalEditor, nodeKey: string): void {
  editor.update(() => {
    const node = $getNodeByKey(nodeKey);
    if (!$isImageNode(node)) return;

    const parent = node.getParent();
    const isParentParagraph = $isParagraphNode(parent);
    const targetNode = isParentParagraph && parent ? parent : node;

    const nextSibling = targetNode.getNextSibling();
    if ($isParagraphNode(nextSibling)) {
      nextSibling.selectEnd();
    } else {
      const newParagraph = $createParagraphNode();
      targetNode.insertAfter(newParagraph);
      newParagraph.selectEnd();
    }
  });

  editor.focus();
}

export function ImagesPlugin() {
  const [editor] = useLexicalComposerContext();
  const [open, setOpen] = useState<boolean>(false);
  const [selectedImageSource, setSelectedImageSource] = useState<string | null>(null);
  const [selectedDarkModeSource, setSelectedDarkModeSource] = useState<string | null>(null);
  const [selectedCaption, setSelectedCaption] = useState<string>("");
  const [selectedAltText, setSelectedAltText] = useState<string>("");
  const [imageDimensions, setImageDimensions] = useState<Dimensions>({
    width: 400,
    height: 400,
  });
  const [editNodeKey, setEditNodeKey] = useState<string | null>(null);

  useEffect(() => {
    if (!editor.hasNodes([ImageNode])) {
      throw new Error("ImagesPlugin: ImageNode not registered on editor");
    }

    mergeRegister(
      editor.registerCommand<{ show: boolean; nodeKey?: string }>(
        SHOW_IMAGE_MODAL,
        (payload) => {
          setOpen(payload.show);
          setEditNodeKey(payload.nodeKey ?? null);
          return true;
        },
        COMMAND_PRIORITY_EDITOR,
      ),
      editor.registerCommand<InsertImagePayload>(
        INSERT_IMAGE_COMMAND,
        (payload) => {
          const imageNode = $createImageNode(payload);
          $insertNodes([imageNode]);
          return true;
        },
        COMMAND_PRIORITY_EDITOR,
      ),
      editor.registerCommand<{ nodeKey: string }>(
        FOCUS_IMAGE_NEXT_PARAGRAPH_COMMAND,
        (payload) => {
          focusNextParagraphOfImage(editor, payload.nodeKey);
          return true;
        },
        COMMAND_PRIORITY_EDITOR,
      ),
    );
  }, [editor]);

  const handleImageSelect = (lightUrl: string, darkUrl?: string, metadata?: ImageMetadata) => {
    setSelectedImageSource(lightUrl);
    setSelectedDarkModeSource(darkUrl || null);
    setSelectedCaption(metadata?.caption || "");
    setSelectedAltText(metadata?.altText || "");
    const img = new Image();
    img.src = lightUrl;
    img.onload = () => {
      setImageDimensions({
        width: img.width,
        height: img.height,
      });
    };
  };

  const handleInsert = () => {
    if (!selectedImageSource) {
      toast.error("Please select an image.");
      return;
    }

    const contentMaxWidth = getEditorContentMaxWidthNumber();

    if (editNodeKey) {
      // Replace existing image
      editor.update(() => {
        const node = $getNodeByKey(editNodeKey);
        if ($isImageNode(node)) {
          node.updateImageProperties({
            src: selectedImageSource,
            darkModeSrc: selectedDarkModeSource || selectedImageSource,
            width: imageDimensions.width,
            height: imageDimensions.height,
            maxWidth: contentMaxWidth,
            altText: selectedAltText || node.getAltText(),
            caption: selectedCaption || node.getCaption(),
          });
        }
      });
    } else {
      // Insert new image
      editor.dispatchCommand(INSERT_IMAGE_COMMAND, {
        src: selectedImageSource,
        darkModeSrc: selectedDarkModeSource || selectedImageSource,
        width: imageDimensions.width,
        height: imageDimensions.height,
        maxWidth: contentMaxWidth,
        altText: selectedAltText || "",
        caption: selectedCaption || undefined,
      });
    }

    setOpen(false);
    setSelectedImageSource(null);
    setSelectedDarkModeSource(null);
    setSelectedCaption("");
    setSelectedAltText("");
    setEditNodeKey(null);
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      setSelectedImageSource(null);
      setSelectedDarkModeSource(null);
      setSelectedCaption("");
      setSelectedAltText("");
      setEditNodeKey(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[720px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="sr-only">{editNodeKey ? "Replace Image" : "Insert Image"}</DialogTitle>
          <DialogDescription className="sr-only">
            {editNodeKey ? "Replace the selected image" : "Insert a new image"}
          </DialogDescription>
        </DialogHeader>

        <ImageSourceSelector onImageSelect={handleImageSelect} />

        <DialogFooter>
          <Button onClick={handleInsert} disabled={!selectedImageSource}>
            {editNodeKey ? "Replace" : "Insert"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
