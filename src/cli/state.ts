import { Content, GoogleGenAI } from "@google/genai";
import * as readline from "node:readline/promises";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("GEMINI_API_KEY is not set. Add it to .env.local");
  process.exit(1);
}

export const ai = new GoogleGenAI({ apiKey });
export const history: Content[] = [];

export const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});
