import { join } from "node:path";

export interface WatchConfig {
	name: string;
	type: "dir" | "file";
	sourcePath: string;
	outputPath: string;
}

type Config = {
	about_text: string;
	more_info_text: string;
	watchConfigs: WatchConfig[];
}
export const config: Config = {
		about_text:
	"A CLI tool for using Black Forest Labs for image generation from the CLI",
		more_info_text:
	"See https://github.com/mackenziebowes/mkcmd for more details.",
	watchConfigs: [
		{
			name: "core",
			type: "dir",
			sourcePath: join(".", "src", "core"),
			outputPath: join(".", "src", "data", "core.ts"),
		},
	],
};