import { globSync } from "node:fs";
import { spawnSync } from "node:child_process";
const files = [...globSync("src/**/*.test.mjs"), ...globSync("src/**/*.test.ts")];
const result = spawnSync(process.execPath, ["--import", "tsx", "--test", ...files], { stdio: "inherit" });
process.exitCode = result.status ?? 1;
