import { Content } from "@google/genai";
import { rl, history, ai } from "./state";
import { alex } from "../agents/alex";
import { openRoomDeclaration } from "../tools/open_room";
import { askUserDeclaration } from "../tools/ask_user";
import { proposeFeatureDeclaration } from "../tools/propose_feature";
import { addProposal, saveMarkdown, type PRDSection } from "./prd";
import { compactHistory } from "./summarizer";
import {
  MAX_ALEX_PRE_ROOM_TURNS,
  MAX_ROOM_TURNS,
  roomAgents,
  TAG_PREFIX_PATTERN,
} from "../constant";

let phase: "pre-room" | "room" = "pre-room";
let alexTurns = 0;
let roomTurns = 0;

const runPreRoomPhase = async () => {
  console.log(
    "\n--- Welcome to the Product War Room. Alex, your PM, is here to help you anchor your idea. ---\n",
  );
  // we will put user and alex in same loop for pre room
  while (phase === "pre-room") {
    //take user message and push to history
    const userMsg = (await rl.question("you> ")).trim();
    if (!userMsg) {
      console.log("Please share your idea to get started.");
      continue;
    }
    history.push({ role: "user", parts: [{ text: userMsg }] });

    // get alex's response
    const response = await ai.models.generateContent({
      model: alex.model,
      config: {
        ...alex.config,
        tools: [{ functionDeclarations: [openRoomDeclaration] }],
      },
      contents: history,
    });

    const text = (response.text ?? "").replace(TAG_PREFIX_PATTERN, "");
    const fcs = response.functionCalls ?? [];

    // Push model turn — text + any function calls in same parts array in history.
    const modelParts: Array<{ text: string } | { functionCall: unknown }> = [];
    if (text) modelParts.push({ text: `[${alex.name}]: ${text}` });
    for (const fc of fcs) modelParts.push({ functionCall: fc });
    if (modelParts.length > 0) {
      history.push({
        role: "model",
        parts: modelParts as Content["parts"],
      });
    }

    // print on cli
    if (text) {
      console.log(`\n${alex.name} ${alex.role}> ${text}\n`);
    }

    // If Alex called open_room, satisfy the protocol with a functionResponse.
    const openRoomCall = fcs.find((fc) => fc.name === "open_room");
    if (openRoomCall) {
      history.push({
        role: "user",
        parts: [
          {
            functionResponse: {
              name: "open_room",
              response: { status: "ok" },
            },
          },
        ],
      });
    }

    alexTurns++;
    const signaled = Boolean(openRoomCall);
    const cappedOut = alexTurns >= MAX_ALEX_PRE_ROOM_TURNS;
    if (signaled || cappedOut) {
      phase = "room";
      const reason = signaled
        ? "Alex called open_room"
        : `safety cap at ${MAX_ALEX_PRE_ROOM_TURNS} turns`;
      console.log(`\n--- The room opens (${reason}). The team joins. ---\n`);
    }
  }
};

const runRoomPhase = async () => {
  console.log(
    "\n--- Alex, Sam, Jordan, Casey, and Morgan are now in the room debating your idea. ---\n",
  );
  // room phase: outer loop runs rounds until turn cap.
  // Alex can pause the loop via ask_user; the user's reply goes into history
  // as a functionResponse, then the loop resumes.
  while (roomTurns < MAX_ROOM_TURNS) {
    for (const agent of roomAgents) {
      const config =
        agent === alex
          ? {
              ...agent.config,
              tools: [
                {
                  functionDeclarations: [
                    askUserDeclaration,
                    proposeFeatureDeclaration,
                  ],
                },
              ],
            }
          : agent.config;

      const response = await ai.models.generateContent({
        model: agent.model,
        config,
        contents: history,
      });

      const rawText = response.text ?? "";
      const text = rawText.replace(TAG_PREFIX_PATTERN, "");
      const fcs = response.functionCalls ?? [];

      // Push model turn — text and any function calls go in the same parts array.
      const modelParts: Array<{ text: string } | { functionCall: unknown }> =
        [];
      if (text) modelParts.push({ text: `[${agent.name}]: ${text}` });
      for (const fc of fcs) modelParts.push({ functionCall: fc });
      if (modelParts.length > 0) {
        history.push({
          role: "model",
          parts: modelParts as Content["parts"],
        });
      }

      if (text) {
        console.log(`\n${agent.name} ${agent.role}> ${text}\n`);
      }

      // Handle function calls (only Alex should produce any).
      for (const fc of fcs) {
        if (fc.name === "ask_user") {
          const question = (fc.args as { question?: string })?.question ?? "";
          console.log(`\n${agent.name} asks the builder: ${question}\n`);
          const answer = (await rl.question("you> ")).trim();
          history.push({
            role: "user",
            parts: [
              {
                functionResponse: {
                  name: "ask_user",
                  response: { answer },
                },
              },
            ],
          });
        } else if (fc.name === "propose_feature") {
          const args = (fc.args ?? {}) as {
            section: PRDSection;
            title: string;
            description: string;
          };
          const { section, title, description } = args;

          console.log(`\n--- ${agent.name} proposes ---`);
          console.log(`Section:     ${section}`);
          console.log(`Title:       ${title}`);
          console.log(`Description: ${description}`);

          let choice = "";
          while (!["a", "r", "e"].includes(choice)) {
            const input = (
              await rl.question("(a)ccept / (r)eject / (e)dit > ")
            )
              .trim()
              .toLowerCase();
            choice = input[0] ?? "";
          }

          let result: {
            status: "accepted" | "rejected";
            title?: string;
            description?: string;
          };

          if (choice === "a") {
            addProposal({ section, title, description });
            saveMarkdown();
            result = { status: "accepted" };
            console.log("Added to PRD.\n");
          } else if (choice === "e") {
            const newTitle =
              (await rl.question("New title (Enter to keep): ")).trim() ||
              title;
            const newDescription =
              (
                await rl.question("New description (Enter to keep): ")
              ).trim() || description;
            addProposal({
              section,
              title: newTitle,
              description: newDescription,
            });
            saveMarkdown();
            result = {
              status: "accepted",
              title: newTitle,
              description: newDescription,
            };
            console.log("Added to PRD (edited).\n");
          } else {
            result = { status: "rejected" };
            console.log("Rejected.\n");
          }

          history.push({
            role: "user",
            parts: [
              {
                functionResponse: {
                  name: "propose_feature",
                  response: result,
                },
              },
            ],
          });
        }
      }

      roomTurns++;
      if (roomTurns > 0 && roomTurns % 5 === 0) {
        console.log("\n--- Compacting history... ---\n");
        await compactHistory(history);
      }
      if (roomTurns >= MAX_ROOM_TURNS) break;
    }
  }
  saveMarkdown();
  console.log(
    "\n--- The room has reached the turn cap. PRD saved to prd-output.md ---\n",
  );
  process.exit(0);
};

export const runCli = async () => {
  await runPreRoomPhase();
  await runRoomPhase();
};
