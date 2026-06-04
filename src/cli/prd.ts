import * as fs from "node:fs";

export type PRDSection =
  | "problem"
  | "users"
  | "features"
  | "out_of_scope"
  | "metrics"
  | "open_questions";

export type Proposal = {
  section: PRDSection;
  title: string;
  description: string;
};

const SECTION_TITLES: Record<PRDSection, string> = {
  problem: "Problem Statement",
  users: "Target Users",
  features: "Core Features",
  out_of_scope: "Out of Scope",
  metrics: "Success Metrics",
  open_questions: "Open Questions",
};

const SECTION_ORDER: PRDSection[] = [
  "problem",
  "users",
  "features",
  "out_of_scope",
  "metrics",
  "open_questions",
];

const proposals: Proposal[] = [];

export const addProposal = (p: Proposal): void => {
  proposals.push(p);
};

export const proposalCount = (): number => proposals.length;

export const renderMarkdown = (): string => {
  const lines: string[] = ["# Product Requirements Document", ""];

  for (const section of SECTION_ORDER) {
    lines.push(`## ${SECTION_TITLES[section]}`);
    lines.push("");
    const sectionProposals = proposals.filter((p) => p.section === section);
    if (sectionProposals.length === 0) {
      lines.push("_Not yet defined._");
    } else {
      for (const p of sectionProposals) {
        lines.push(`- **${p.title}**`);
        lines.push(`  ${p.description}`);
      }
    }
    lines.push("");
  }

  return lines.join("\n");
};

export const saveMarkdown = (filepath: string = "prd-output.md"): void => {
  fs.writeFileSync(filepath, renderMarkdown(), "utf-8");
};
