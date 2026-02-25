import { registerCommand } from "../core/cli";
import { mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import type { BflConfig } from "../core/config-loader";
import {
  loadConfig,
  getConfigPaths,
  getActiveConfigPath,
  DEFAULTS,
} from "../core/config-loader";

function setNestedValue(obj: Record<string, unknown>, path: string, value: string): void {
  const parts = path.split(".");
  let current: Record<string, unknown> = obj;
  
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i]!;
    if (!(part in current) || typeof current[part] !== "object") {
      current[part] = {};
    }
    current = current[part] as Record<string, unknown>;
  }
  
  const lastKey = parts[parts.length - 1]!;
  if (lastKey === "width" || lastKey === "height") {
    current[lastKey] = parseInt(value, 10);
  } else {
    current[lastKey] = value;
  }
}

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split(".");
  let current: unknown = obj;
  
  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  
  return current;
}

async function writeConfig(path: string, config: BflConfig): Promise<void> {
  const dir = join(path, "..");
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  await Bun.write(path, JSON.stringify(config, null, 2));
}

function printUsage(): void {
  console.log(`bfl-cli config <command> [options]

Commands:
  list              Show all config values
  get <key>         Get a specific config value (e.g., apiKey, region, defaults.model)
  set <key> <value> Set a config value (e.g., apiKey bfl_xxx, defaults.model flux-2-pro)
  path              Show the active config file path
  init              Create a global config file with defaults

Keys:
  apiKey            Your BFL API key
  region            API region: global, us, or eu
  defaults.model    Default model for generation
  defaults.width    Default image width
  defaults.height   Default image height
  defaults.output   Default output filename pattern

Examples:
  bfl-cli config set apiKey bfl_xxx
  bfl-cli config set region us
  bfl-cli config set defaults.model flux-2-pro
  bfl-cli config get apiKey
  bfl-cli config list
  bfl-cli config path`);
}

async function run(args: string[]): Promise<void> {
  const [subcommand, key, ...rest] = args;
  const value = rest.join(" ");
  
  if (!subcommand || ["-h", "--help"].includes(subcommand)) {
    printUsage();
    return;
  }
  
  switch (subcommand) {
    case "list": {
      const config = loadConfig();
      console.log(JSON.stringify(config, null, 2));
      break;
    }
    
    case "get": {
      if (!key) {
        console.error("Error: Key required. Usage: bfl-cli config get <key>");
        process.exit(1);
      }
      const config = loadConfig();
      const val = getNestedValue(config as Record<string, unknown>, key);
      if (val === undefined) {
        const defaultVal = getNestedValue(DEFAULTS as Record<string, unknown>, key);
        if (defaultVal !== undefined) {
          console.log(defaultVal);
        } else {
          console.error(`Key "${key}" not found`);
          process.exit(1);
        }
      } else {
        console.log(val);
      }
      break;
    }
    
    case "set": {
      if (!key || !value) {
        console.error("Error: Key and value required. Usage: bfl-cli config set <key> <value>");
        process.exit(1);
      }
      
      const paths = getConfigPaths();
      const targetPath = paths.project || paths.global;
      
      let existingConfig: BflConfig = {};
      if (targetPath && existsSync(targetPath)) {
        try {
          const file = Bun.file(targetPath);
          existingConfig = JSON.parse(await file.text());
        } catch {
          existingConfig = {};
        }
      }
      
      const finalPath = targetPath || paths.global;
      setNestedValue(existingConfig as Record<string, unknown>, key, value);
      await writeConfig(finalPath, existingConfig);
      console.log(`Set ${key} in ${finalPath}`);
      break;
    }
    
    case "path": {
      const activePath = getActiveConfigPath();
      if (activePath) {
        console.log(activePath);
      } else {
        const paths = getConfigPaths();
        console.log(`No config file found. Run "bfl-cli config init" to create one at ${paths.global}`);
      }
      break;
    }
    
    case "init": {
      const paths = getConfigPaths();
      const targetPath = paths.global;
      
      if (existsSync(targetPath)) {
        console.log(`Config file already exists at ${targetPath}`);
        return;
      }
      
      const initialConfig: BflConfig = {
        apiKey: "",
        region: "global",
        defaults: {
          model: DEFAULTS.defaults.model,
          width: DEFAULTS.defaults.width,
          height: DEFAULTS.defaults.height,
          output: DEFAULTS.defaults.output,
        },
      };
      
      await writeConfig(targetPath, initialConfig);
      console.log(`Created config file at ${targetPath}`);
      console.log("Edit the file to add your API key.");
      break;
    }
    
    default:
      console.error(`Unknown subcommand: ${subcommand}`);
      printUsage();
      process.exit(1);
  }
}

registerCommand({
  name: "config",
  description: "Manage CLI configuration",
  instructions: `bfl-cli config <command> [options]

Commands:
  list              Show all config values
  get <key>         Get a specific config value
  set <key> <value> Set a config value
  path              Show the active config file path
  init              Create a global config file

Run "bfl-cli config" for more details.`,
  run,
});
