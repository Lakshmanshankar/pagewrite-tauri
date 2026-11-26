import type { MdastNode } from "../../types/mdast";

export const convertToThematicBreakNode = (): MdastNode => {
  return {
    type: "thematicBreak",
  };
};
