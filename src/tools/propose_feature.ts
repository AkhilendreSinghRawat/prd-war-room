import { Type, type FunctionDeclaration } from "@google/genai";

export const proposeFeatureDeclaration: FunctionDeclaration = {
  name: "propose_feature",
  description:
    "Call when the room has converged on something concrete worth capturing in the PRD — a problem statement, a target user description, a feature, an out-of-scope decision, a success metric, or an open question. The builder will accept, reject, or edit each proposal. Use sparingly: only when there is real convergence in the discussion, not when ideas are still being explored.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      section: {
        type: Type.STRING,
        description: "Which PRD section this proposal belongs to.",
        enum: [
          "problem",
          "users",
          "features",
          "out_of_scope",
          "metrics",
          "open_questions",
        ],
      },
      title: {
        type: Type.STRING,
        description:
          "Short title for the proposal (one line, action-oriented).",
      },
      description: {
        type: Type.STRING,
        description:
          "1 to 3 sentence description of what is being proposed and the rationale.",
      },
    },
    required: ["section", "title", "description"],
  },
};
