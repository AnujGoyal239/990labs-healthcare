// Runs the production build on this computer with the local PGlite database.
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const own = JSON.parse(fs.readFileSync("package.json", "utf8")).config.port;
const port = process.env.APP_PORT ?? own;
const child = spawn(process.execPath, [next, "start", "-p", port], { stdio: "inherit", env: { ...process.env, APP_LOCAL_DB: "1" } });
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => child.kill(s));
child.on("exit", (code) => process.exit(code ?? 0));
