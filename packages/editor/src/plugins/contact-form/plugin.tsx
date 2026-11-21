import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { mergeRegister } from "@lexical/utils";
import { $insertNodes, COMMAND_PRIORITY_EDITOR, createCommand, type LexicalCommand } from "lexical";
import { useEffect } from "react";
import {
  $createContactFormNode,
  ContactFormNode,
  type ContactLinksConfig,
} from "../../nodes/contact-form/contact-form-node";

export type InsertContactFormPayload = Readonly<ContactLinksConfig>;

export const INSERT_CONTACT_FORM_COMMAND: LexicalCommand<InsertContactFormPayload> =
  createCommand("INSERT_CONTACT_FORM_COMMAND");

export function ContactFormPlugin() {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    if (!editor.hasNodes([ContactFormNode])) {
      throw new Error("ContactFormPlugin: ContactFormNode not registered on editor");
    }

    return mergeRegister(
      editor.registerCommand<InsertContactFormPayload>(
        INSERT_CONTACT_FORM_COMMAND,
        (payload) => {
          const contactFormNode = $createContactFormNode(payload);
          $insertNodes([contactFormNode]);
          return true;
        },
        COMMAND_PRIORITY_EDITOR,
      ),
    );
  }, [editor]);

  return null;
}
