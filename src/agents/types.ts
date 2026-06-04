import { CreateChatParameters } from "@google/genai";

export interface Agent extends CreateChatParameters {
  name: string;
  role: string;
}
