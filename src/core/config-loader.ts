import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

export interface BflConfig {
  apiKey?: string;
  region?: "global" | "us" | "eu";
  defaults?: {
    model?: string;
    width?: number;
    height?: number;
    output?: string;
  };
}

const PROJECT_CONFIG_NAMES = [".bfrc", ".bfrc.json"];
const GLOBAL_CONFIG_DIR = "bfl-cli";
const GLOBAL_CONFIG_NAME = "config.json";

function getProjectConfigPath(): string | null {
  const cwd = process.cwd();
  for (const name of PROJECT_CONFIG_NAMES) {
    const path = join(cwd, name);
    if (existsSync(path)) return path;
  }
  return null;
}

function getGlobalConfigPath(): string | null {
  const xdgConfigHome = process.env.XDG_CONFIG_HOME || join(homedir(), ".config");
  const path = join(xdgConfigHome, GLOBAL_CONFIG_DIR, GLOBAL_CONFIG_NAME);
  return existsSync(path) ? path : null;
}

function loadConfigFile(path: string): BflConfig {
  try {
    const text = readFileSync(path, "utf-8");
    return JSON.parse(text) as BflConfig;
  } catch {
    return {};
  }
}

export async function loadConfigFileAsync(path: string): Promise<BflConfig> {
  try {
    const file = Bun.file(path);
    const text = await file.text();
    return JSON.parse(text) as BflConfig;
  } catch {
    return {};
  }
}

export function getActiveConfigPath(): string | null {
  return getProjectConfigPath() || getGlobalConfigPath();
}

export function getConfigPaths(): { project: string | null; global: string } {
  const xdgConfigHome = process.env.XDG_CONFIG_HOME || join(homedir(), ".config");
  return {
    project: getProjectConfigPath(),
    global: join(xdgConfigHome, GLOBAL_CONFIG_DIR, GLOBAL_CONFIG_NAME),
  };
}

function mergeConfigs(...configs: BflConfig[]): BflConfig {
  const result: BflConfig = {};
  
  for (const config of configs) {
    if (config.apiKey) result.apiKey = config.apiKey;
    if (config.region) result.region = config.region;
    if (config.defaults) {
      result.defaults = { ...result.defaults, ...config.defaults };
    }
  }
  
  return result;
}

function envConfig(): BflConfig {
  const config: BflConfig = {};
  
  if (process.env.BFL_API_KEY) {
    config.apiKey = process.env.BFL_API_KEY;
  }
  
  if (process.env.BFL_REGION) {
    const region = process.env.BFL_REGION.toLowerCase();
    if (["global", "us", "eu"].includes(region)) {
      config.region = region as "global" | "us" | "eu";
    }
  }
  
  return config;
}

export function loadConfig(): BflConfig {
  const configs: BflConfig[] = [];
  
  const globalPath = getGlobalConfigPath();
  if (globalPath) {
    configs.push(loadConfigFile(globalPath));
  }
  
  const projectPath = getProjectConfigPath();
  if (projectPath) {
    configs.push(loadConfigFile(projectPath));
  }
  
  configs.push(envConfig());
  
  return mergeConfigs(...configs);
}

export async function loadConfigAsync(): Promise<BflConfig> {
  const configs: BflConfig[] = [];
  
  const globalPath = getGlobalConfigPath();
  if (globalPath) {
    configs.push(await loadConfigFileAsync(globalPath));
  }
  
  const projectPath = getProjectConfigPath();
  if (projectPath) {
    configs.push(await loadConfigFileAsync(projectPath));
  }
  
  configs.push(envConfig());
  
  return mergeConfigs(...configs);
}

export const DEFAULTS = {
  region: "global" as const,
  defaults: {
    model: "flux-2-klein-4b",
    width: 1024,
    height: 1024,
    output: "flux-{timestamp}.png",
  },
};

export function getConfigValue<K extends keyof BflConfig>(key: K): BflConfig[K] {
  const config = loadConfig();
  return config[key];
}

export function getApiKey(): string | undefined {
  return loadConfig().apiKey;
}

export function getRegion(): "global" | "us" | "eu" {
  return loadConfig().region || DEFAULTS.region;
}

export interface DefaultsConfig {
  model: string;
  width: number;
  height: number;
  output: string;
}

export function getDefaults(): DefaultsConfig {
  const config = loadConfig();
  return {
    model: config.defaults?.model || DEFAULTS.defaults.model,
    width: config.defaults?.width || DEFAULTS.defaults.width,
    height: config.defaults?.height || DEFAULTS.defaults.height,
    output: config.defaults?.output || DEFAULTS.defaults.output,
  };
}
