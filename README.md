# bfl-cli

![hero](hero.png)
```bash
bfl-cli generate "A sleek dark terminal interface with glowing neon purple and cyan pixels coalescing into a beautiful photorealistic landscape image, digital art, cinematic lighting, futuristic CLI tool aesthetic, minimalist, high contrast" --model flux-2-pro --width 1920 --height 1080 --output hero.png
```

A CLI tool for generating images using Black Forest Labs FLUX models. Designed for agent use with args/flags.

## Installation

### Prerequisites

- [Bun](https://bun.sh) runtime
- BFL API key (get one at https://dashboard.bfl.ai/get-started)

### Build from Source

```bash
# Clone and install dependencies
bun install

# Build binary
bun build src/index.ts --compile --outfile bfl-cli

# Move to PATH (optional)
sudo mv bfl-cli /usr/local/bin/
```

### Alternative: Run Directly

```bash
bun run src/index.ts generate "your prompt"
```

## Configuration

### Option 1: Config File (Recommended)

Create a config file to store your settings:

```bash
# Initialize global config
bfl-cli config init

# Set your API key
bfl-cli config set apiKey bfl_your_key_here

# Optionally set region
bfl-cli config set region us  # Options: global (default), us, eu
```

**Config file locations (priority order):**

1. `./.bfrc` or `./.bfrc.json` — project-local
2. `~/.config/bfl-cli/config.json` — user global (XDG)

**Example config file:**

```json
{
  "apiKey": "bfl_your_key_here",
  "region": "us",
  "defaults": {
    "model": "flux-2-pro",
    "width": 1024,
    "height": 1024,
    "output": "flux-{timestamp}.png"
  }
}
```

### Option 2: Environment Variables

Environment variables can be used as a fallback or override:

**Linux:**
```bash
export BFL_API_KEY=bfl_your_key_here
export BFL_REGION=us  # Options: global (default), us, eu
```

**Mac:**
```bash
echo 'export BFL_API_KEY="bfl_your_key_here"' >> ~/.zshrc && source ~/.zshrc
echo 'export BFL_REGION="us"' >> ~/.zshrc && source ~/.zshrc
```

### Config Priority

Settings are resolved in this order (highest priority first):

1. CLI flags (e.g., `--model`, `--region`)
2. Project config (`./.bfrc`)
3. Global config (`~/.config/bfl-cli/config.json`)
4. Environment variables (`BFL_API_KEY`, `BFL_REGION`)
5. Hardcoded defaults

## Commands

### `generate`

Generate an image using BFL FLUX API.

```bash
bfl-cli generate "prompt" [options]
```

**Options:**

| Flag | Short | Description | Default |
|------|-------|-------------|---------|
| `--model` | `-m` | Model to use | `flux-2-klein-4b` |
| `--width` | `-W` | Image width | `1024` |
| `--height` | `-H` | Image height | `1024` |
| `--seed` | `-s` | Seed for reproducibility | random |
| `--input` | `-i` | Input image URL(s), comma-separated | - |
| `--output` | `-o` | Output file path | `flux-TIMESTAMP.png` |
| `--steps` | - | Steps (for flex model) | - |
| `--guidance` | `-g` | Guidance (for flex model) | - |
| `--json` | `-j` | Output in JSON format | `false` |

**Models:**

| Model | Alias | Description |
|-------|-------|-------------|
| `flux-2-klein-4b` | `flux-2-klein` | FLUX.2 [klein] 4B - Fastest, lowest cost |
| `flux-2-klein-9b` | - | FLUX.2 [klein] 9B - Balanced quality/speed |
| `flux-2-pro` | - | FLUX.2 [pro] - Production balanced |
| `flux-2-max` | - | FLUX.2 [max] - Maximum quality |
| `flux-2-flex` | - | FLUX.2 [flex] - Typography, adjustable controls |
| `flux-1.1-pro` | - | FLUX1.1 [pro] - Standard T2I |
| `flux-1.1-pro-ultra` | - | FLUX1.1 [pro] Ultra - Ultra high-res |
| `flux-1.1-pro-raw` | - | FLUX1.1 [pro] Raw - Candid photography |
| `flux-kontext` | `kontext` | FLUX.1 Kontext [pro] - Image editing |
| `flux-kontext-max` | `kontext-max` | FLUX.1 Kontext [max] - Max quality editing |
| `flux-fill` | `fill` | FLUX.1 Fill [pro] - Inpainting |

### `models`

List available models.

```bash
bfl-cli models [--json]
```

### `config`

Manage CLI configuration.

```bash
bfl-cli config <command> [options]
```

**Subcommands:**

| Command | Description |
|---------|-------------|
| `init` | Create a global config file with defaults |
| `list` | Show all current config values |
| `get <key>` | Get a specific config value |
| `set <key> <value>` | Set a config value |
| `path` | Show the active config file path |

**Config keys:**

| Key | Description |
|-----|-------------|
| `apiKey` | Your BFL API key |
| `region` | API region: `global`, `us`, or `eu` |
| `defaults.model` | Default model for generation |
| `defaults.width` | Default image width |
| `defaults.height` | Default image height |
| `defaults.output` | Default output filename pattern |

**Examples:**

```bash
# Initialize config
bfl-cli config init

# Set API key
bfl-cli config set apiKey bfl_xxx

# Set region
bfl-cli config set region us

# Set default model
bfl-cli config set defaults.model flux-2-pro

# Get a value
bfl-cli config get apiKey

# Show all config
bfl-cli config list

# Show which config file is active
bfl-cli config path
```

## Usage Examples

### Basic Text-to-Image

```bash
# Simple generation with defaults
bfl-cli generate "A serene mountain landscape at sunset"

# Specify output file
bfl-cli generate "A cat wearing a hat" --output cat.png

# Use a specific model
bfl-cli generate "A futuristic city" --model flux-2-pro
```

### Custom Dimensions

```bash
# Landscape format
bfl-cli generate "A panoramic ocean view" --width 1920 --height 1080

# Portrait format
bfl-cli generate "A tall tower" --width 768 --height 1344
```

### Reproducible Results

```bash
# Use seed for reproducibility
bfl-cli generate "A red sports car" --seed 42

# Same seed produces same image
bfl-cli generate "A red sports car" --seed 42 --model flux-2-pro
```

### Image-to-Image Editing

```bash
# Edit an existing image
bfl-cli generate "Change the background to a sunset" \
  --input https://example.com/photo.jpg \
  --model flux-kontext

# Multi-reference: combine elements from multiple images
bfl-cli generate "The person from image 1 in the environment from image 2" \
  --input "https://example.com/person.jpg,https://example.com/background.jpg" \
  --model flux-2-pro
```

### JSON Output (for Agents)

```bash
# Get structured output
bfl-cli generate "A dog" --json

# Output format:
# {
#   "success": true,
#   "output": "flux-20260224-123456.png",
#   "model": "flux-2-klein-4b",
#   "seed": 12345,
#   "width": 1024,
#   "height": 1024
# }
```

### FLUX.2 Flex with Custom Parameters

```bash
# Typography with custom steps and guidance
bfl-cli generate '"HELLO WORLD" in neon letters' \
  --model flux-2-flex \
  --steps 30 \
  --guidance 3.5
```

## Error Handling

Errors are output to stderr in human-readable format, or as JSON when `--json` is used:

```bash
# Human-readable error
bfl-cli generate
# Error: Prompt is required

# JSON error
bfl-cli generate --json
# {"error":"Prompt is required"}
```

## Environment Variables

Environment variables serve as a fallback when no config file is present:

| Variable | Required | Description |
|----------|----------|-------------|
| `BFL_API_KEY` | Yes* | Your BFL API key |
| `BFL_REGION` | No | API region: `global`, `us`, or `eu` |

*Required if not set in config file.

## License

MIT
