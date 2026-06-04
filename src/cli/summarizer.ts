import { Content } from "@google/genai";
import { ai } from "./state";

const SUMMARIZER_MODEL = "gemini-2.0-flash-lite";

const SUMMARIZER_PROMPT = `You are a compression layer for a multi-agent product discussion. You receive a transcript of agents (Alex the PM, Sam the engineer, Jordan the devil's advocate, Casey the user voice, Morgan the business strategist) debating a product idea on behalf of a builder who is observing.

Compress the transcript into roughly 200 tokens. This compression becomes the agents' only memory of the prior discussion, so be ruthless about what to keep.

KEEP:
- The original product idea and any clarifications about it
- Decisions: what's been proposed for the PRD and accepted, what's been rejected
- Live disagreements or unresolved questions in the room
- Established constraints (target users, scope, must-haves)
- The most recent thread of debate (what they were arguing about at the end)

DROP:
- Pleasantries, hedging, repeated points
- Resolved disagreements
- Exact phrasing — focus on substance, not style
- Agent personality flair (they will be themselves again in their next turns)

Output format: a single dense paragraph, third person, no headers, no bullets.`;

const historyToText = (messages: Content[]): string => {
  return messages
    .map((m) => {
      const role = m.role ?? "unknown";
      const parts = m.parts ?? [];
      const rendered = parts
        .map((p) => {
          if ("text" in p && p.text) return p.text;
          if ("functionCall" in p && p.functionCall) {
            const fc = p.functionCall as { name?: string; args?: unknown };
            return `[CALL] ${fc.name}(${JSON.stringify(fc.args ?? {})})`;
          }
          if ("functionResponse" in p && p.functionResponse) {
            const fr = p.functionResponse as {
              name?: string;
              response?: unknown;
            };
            return `[RESPONSE] ${fr.name} → ${JSON.stringify(fr.response ?? {})}`;
          }
          return "";
        })
        .filter(Boolean)
        .join("\n");
      return `${role}: ${rendered}`;
    })
    .join("\n\n");
};

export const summarize = async (messages: Content[]): Promise<string> => {
  const text = historyToText(messages);
  const response = await ai.models.generateContent({
    model: SUMMARIZER_MODEL,
    config: {
      systemInstruction: SUMMARIZER_PROMPT,
      temperature: 0.2,
    },
    contents: [{ role: "user", parts: [{ text }] }],
  });
  return response.text ?? "";
};

// Compacts `history` in place: keeps the original user idea, summarizes the
// middle, keeps the last 3 raw messages. No-op if there's not enough history
// to compact.
export const compactHistory = async (history: Content[]): Promise<void> => {
  if (history.length <= 6) return;
  const idea = history[0];
  const recent = history.slice(-3);
  const old = history.slice(1, -3);
  if (old.length === 0) return;

  const summaryText = await summarize(old);

  history.length = 0;
  history.push(idea);
  history.push({
    role: "user",
    parts: [
      { text: `[SYSTEM SUMMARY of prior discussion] ${summaryText}` },
    ],
  });
  history.push(...recent);
};
