import { registerCommand } from "../core/cli";
import { MODEL_ALIASES } from "../api/client";

function parseArgs(args: string[]): { json: boolean } {
  return {
    json: args.includes("--json") || args.includes("-j"),
  };
}

async function run(args: string[]): Promise<void> {
  const { json } = parseArgs(args);

  if (json) {
    console.log(
      JSON.stringify(
        MODEL_ALIASES.map((m) => ({
          name: m.name,
          alias: m.alias || undefined,
          description: m.description,
        })),
        null,
        2
      )
    );
    return;
  }

  console.log("Available models:\n");
  
  for (const model of MODEL_ALIASES) {
    const alias = model.alias ? ` (${model.alias})` : "";
    console.log(`  ${model.name}${alias}`);
    console.log(`    ${model.description}`);
    console.log();
  }
  
  console.log("Default: flux-2-klein-4b");
  console.log("\nUse --model <name> with the generate command to select a model.");
}

registerCommand({
  name: "models",
  description: "List available FLUX models",
  instructions: "bfl-cli models [--json]",
  run,
});
