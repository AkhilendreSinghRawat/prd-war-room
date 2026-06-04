import { alex } from "./agents/alex";
import { casey } from "./agents/casey";
import { jordan } from "./agents/jordan";
import { morgan } from "./agents/morgan";
import { sam } from "./agents/sam";

export const MAX_ALEX_PRE_ROOM_TURNS = 4;
export const MAX_ROOM_TURNS = 30;
export const roomAgents = [alex, sam, jordan, casey, morgan];
// Gemini sometimes echoes the "[Name]: " tag format from history into its own
// response text. Strip a leading occurrence so we don't display "[Alex]: [Alex]: ...".
export const TAG_PREFIX_PATTERN = /^\[\w+\]:\s*/;