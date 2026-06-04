import { Type, type FunctionDeclaration } from "@google/genai";

export const askUserDeclaration: FunctionDeclaration = {
  name: "ask_user",
  description:
    "Call this when the room has reached a question only the builder can answer — a clarification, or a confirmation on a feature the room is converging on. Do NOT call for chitchat or to greet the builder. The room will pause until the builder responds.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      question: {
        type: Type.STRING,
        description: "The specific question you want to ask the builder.",
      },
    },
    required: ["question"],
  },
};
