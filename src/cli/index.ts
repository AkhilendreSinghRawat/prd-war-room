import { runCli } from "./run_cli";

console.log("War Room");
console.log("Ctrl+C to quit.\n");

try {
  await runCli();
} catch (err) {
  type NodeError = Error & { code?: string };
  if ((err as NodeError)?.code === "ABORT_ERR") {
    console.log("\nGoodbye!\n");
    process.exit(0);
  }
  console.error(
    `\nError: ${err instanceof Error ? err.message : String(err)}\n`,
  );
}
