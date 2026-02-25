import { getApiKey, getRegion } from "../core/config-loader";

const BASE_URLS = {
  global: "https://api.bfl.ai",
  us: "https://api.us.bfl.ai",
  eu: "https://api.eu.bfl.ai",
} as const;

function getBaseUrl(): string {
  const region = getRegion();
  return BASE_URLS[region] ?? BASE_URLS.global;
}

function requireApiKey(): string {
  const key = getApiKey();
  if (!key) {
    console.error(JSON.stringify({ error: "API key not configured. Set BFL_API_KEY env var or run 'bfl-cli config set apiKey <key>'" }));
    process.exit(1);
  }
  return key;
}

export interface GenerateOptions {
  prompt: string;
  model: string;
  width: number;
  height: number;
  seed?: number;
  inputImage?: string;
  inputImages?: string[];
  steps?: number;
  guidance?: number;
}

export interface PollResult {
  status: "Pending" | "Ready" | "Error";
  result?: {
    sample: string;
    seed?: number;
  };
  error?: string;
}

function getEndpoint(model: string): string {
  const endpoints: Record<string, string> = {
    "flux-2-klein-4b": "/v1/flux-2-klein-4b",
    "flux-2-klein-9b": "/v1/flux-2-klein-9b",
    "flux-2-klein": "/v1/flux-2-klein-4b",
    "flux-2-pro": "/v1/flux-2-pro",
    "flux-2-max": "/v1/flux-2-max",
    "flux-2-flex": "/v1/flux-2-flex",
    "flux-1.1-pro": "/v1/flux-pro-1.1",
    "flux-1.1-pro-ultra": "/v1/flux-pro-1.1-ultra",
    "flux-1.1-pro-raw": "/v1/flux-pro-1.1-raw",
    "flux-kontext": "/v1/flux-kontext",
    "flux-kontext-max": "/v1/flux-kontext-max",
    "flux-fill": "/v1/flux-pro-1.0-fill",
    "kontext": "/v1/flux-kontext",
    "kontext-max": "/v1/flux-kontext-max",
    "fill": "/v1/flux-pro-1.0-fill",
  };
  return endpoints[model] || `/v1/${model}`;
}

export async function submitGeneration(options: GenerateOptions): Promise<{ id: string; polling_url: string }> {
  const baseUrl = getBaseUrl();
  const apiKey = requireApiKey();
  const endpoint = getEndpoint(options.model);
  
  const body: Record<string, unknown> = {
    prompt: options.prompt,
    width: options.width,
    height: options.height,
  };

  if (options.seed !== undefined) {
    body.seed = options.seed;
  }

  if (options.inputImages && options.inputImages.length > 0) {
    options.inputImages.forEach((img, i) => {
      if (i === 0) body.input_image = img;
      else body[`input_image_${i + 1}`] = img;
    });
  } else if (options.inputImage) {
    body.input_image = options.inputImage;
  }

  if (options.steps !== undefined) {
    body.steps = options.steps;
  }

  if (options.guidance !== undefined) {
    body.guidance = options.guidance;
  }

  const response = await fetch(`${baseUrl}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-key": apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = `API error: ${response.status}`;
    try {
      const errorJson = JSON.parse(errorText);
      errorMessage = errorJson.error || errorJson.message || errorMessage;
    } catch {
      errorMessage = errorText || errorMessage;
    }
    throw new Error(errorMessage);
  }

  return response.json() as Promise<{ id: string; polling_url: string }>;
}

export async function pollForResult(pollingUrl: string): Promise<PollResult> {
  const apiKey = requireApiKey();
  
  const response = await fetch(pollingUrl, {
    headers: {
      "x-key": apiKey,
    },
  });

  if (!response.ok) {
    throw new Error(`Polling error: ${response.status}`);
  }

  return response.json() as Promise<PollResult>;
}

export async function downloadImage(url: string, outputPath: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Download error: ${response.status}`);
  }
  
  const buffer = await response.arrayBuffer();
  await Bun.write(outputPath, buffer);
}

export async function generateWithPoll(
  options: GenerateOptions,
  onProgress?: (message: string) => void
): Promise<{ imageUrl: string; seed?: number }> {
  onProgress?.(`Submitting request to ${options.model}...`);
  
  const { polling_url } = await submitGeneration(options);
  
  onProgress?.("Polling for result...");
  
  const maxAttempts = 120;
  const delayMs = 1000;
  
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const result = await pollForResult(polling_url);
    
    if (result.status === "Ready" && result.result) {
      return {
        imageUrl: result.result.sample,
        seed: result.result.seed,
      };
    }
    
    if (result.status === "Error") {
      throw new Error(result.error || "Generation failed");
    }
    
    onProgress?.(`Polling... (attempt ${attempt + 1}/${maxAttempts})`);
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  
  throw new Error("Generation timed out");
}

export const MODEL_ALIASES = [
  { name: "flux-2-klein-4b", alias: "flux-2-klein", description: "FLUX.2 [klein] 4B - Fastest, lowest cost" },
  { name: "flux-2-klein-9b", alias: "", description: "FLUX.2 [klein] 9B - Balanced quality/speed" },
  { name: "flux-2-pro", alias: "", description: "FLUX.2 [pro] - Production balanced" },
  { name: "flux-2-max", alias: "", description: "FLUX.2 [max] - Maximum quality" },
  { name: "flux-2-flex", alias: "", description: "FLUX.2 [flex] - Typography, adjustable controls" },
  { name: "flux-1.1-pro", alias: "", description: "FLUX1.1 [pro] - Standard T2I, fast & reliable" },
  { name: "flux-1.1-pro-ultra", alias: "", description: "FLUX1.1 [pro] Ultra - Ultra high-resolution" },
  { name: "flux-1.1-pro-raw", alias: "", description: "FLUX1.1 [pro] Raw - Candid photography feel" },
  { name: "flux-kontext", alias: "kontext", description: "FLUX.1 Kontext [pro] - Image editing with context" },
  { name: "flux-kontext-max", alias: "kontext-max", description: "FLUX.1 Kontext [max] - Max quality editing" },
  { name: "flux-fill", alias: "fill", description: "FLUX.1 Fill [pro] - Inpainting" },
];
