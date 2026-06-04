import { Type, type FunctionDeclaration } from "@google/genai";

export const openRoomDeclaration: FunctionDeclaration = {
  name: "open_room",
  description:
    "Call this when the idea is anchored and you're ready to bring in the rest of the room. Only call after the builder has answered your clarifying questions and you've produced a 1–2 line synthesis of the idea. Do not call before then.",
  parameters: {
    type: Type.OBJECT,
    properties: {},
  },
};
