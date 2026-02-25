import { registerCommand } from "../core/cli";
import { generateWithPoll, downloadImage } from "../api/client";
import { getDefaults, getApiKey } from "../core/config-loader";

interface ParsedArgs {
  prompt: string;
  model: string;
  width: number;
  height: number;
  seed?: number;
  input?: string;
  output?: string;
  steps?: number;
  guidance?: number;
  json: boolean;
}

function parseArgs(args: string[]): ParsedArgs {
  const defaults = getDefaults();
  const result: ParsedArgs = {
    prompt: "",
    model: defaults.model,
    width: defaults.width,
    height: defaults.height,
    json: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    
    if (arg === "--model" || arg === "-m") {
      const val = args[++i];
      if (val) result.model = val;
    } else if (arg === "--width" || arg === "-W") {
      const val = args[++i];
      if (val) result.width = parseInt(val, 10);
    } else if (arg === "--height" || arg === "-H") {
      const val = args[++i];
      if (val) result.height = parseInt(val, 10);
    } else if (arg === "--seed" || arg === "-s") {
      const val = args[++i];
      if (val) result.seed = parseInt(val, 10);
    } else if (arg === "--input" || arg === "-i") {
      result.input = args[++i];
    } else if (arg === "--output" || arg === "-o") {
      result.output = args[++i];
    } else if (arg === "--steps") {
      const val = args[++i];
      if (val) result.steps = parseInt(val, 10);
    } else if (arg === "--guidance" || arg === "-g") {
      const val = args[++i];
      if (val) result.guidance = parseFloat(val);
    } else if (arg === "--json" || arg === "-j") {
      result.json = true;
    } else if (!arg.startsWith("-") && !result.prompt) {
      result.prompt = arg;
    }
  }

  return result;
}

function generateOutputFilename(): string {
  const now = new Date();
  const timestamp = now.toISOString().replace(/[-:T]/g, "").slice(0, 15);
  return `flux-${timestamp}.png`;
}

function outputJson(data: object): void {
  console.log(JSON.stringify(data));
}

function outputError(message: string, json: boolean): void {
  if (json) {
    console.log(JSON.stringify({ error: message }));
  } else {
    console.error(`Error: ${message}`);
  }
  process.exit(1);
}

async function run(args: string[]): Promise<void> {
  const opts = parseArgs(args);
  
  if (!opts.prompt) {
    outputError("Prompt is required", opts.json);
    return;
  }

  if (!getApiKey()) {
    outputError("API key not configured. Set BFL_API_KEY env var or run 'bfl-cli config set apiKey <key>'", opts.json);
    return;
  }

  const inputImages = opts.input?.split(",").map((s) => s.trim()).filter(Boolean);
  const outputPath = opts.output || generateOutputFilename();

  try {
    const { imageUrl, seed } = await generateWithPoll(
      {
        prompt: opts.prompt,
        model: opts.model,
        width: opts.width,
        height: opts.height,
        seed: opts.seed,
        inputImage: inputImages?.[0],
        inputImages,
        steps: opts.steps,
        guidance: opts.guidance,
      },
      opts.json ? undefined : (msg) => console.error(msg)
    );

    await downloadImage(imageUrl, outputPath);

    if (opts.json) {
      outputJson({
        success: true,
        output: outputPath,
        model: opts.model,
        seed,
        width: opts.width,
        height: opts.height,
      });
    } else {
      console.log(outputPath);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    outputError(message, opts.json);
  }
}

registerCommand({
  name: "generate",
  description: "Generate an image using BFL FLUX API",
  instructions: `bfl-cli generate "prompt" [options]

Options:
  --model, -m      Model to use (default: flux-2-klein-4b)
  --width, -W      Image width (default: 1024)
  --height, -H     Image height (default: 1024)
  --seed, -s       Seed for reproducibility
  --input, -i      Input image URL(s), comma-separated for multiple
  --output, -o     Output file path (default: flux-YYYYMMDD-HHMMSS.png)
  --steps          Steps (for flex model)
  --guidance, -g   Guidance (for flex model)
  --json, -j       Output in JSON format

Models: flux-2-klein-4b, flux-2-klein-9b, flux-2-pro, flux-2-max, flux-2-flex,
        flux-1.1-pro, flux-1.1-pro-ultra, flux-1.1-pro-raw, flux-kontext,
        flux-kontext-max, flux-fill

Examples:
  bfl-cli generate "A sunset over mountains"
  bfl-cli generate "A cat" --model flux-2-pro --width 1920 --height 1080
  bfl-cli generate "Edit this" --input https://example.com/img.jpg --model flux-kontext
  bfl-cli generate "A dog" --seed 12345 --json`,
  run,
});
