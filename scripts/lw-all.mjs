// Starts all three lab websites together: node scripts/lw-all.mjs dev
import { spawn } from "node:child_process";

const script = process.argv[2] ?? "dev";
const sites = ["nirog-path-labs", "nakshatra-diagnostics", "suvarna-home-lab"];
const running = sites.map((s) => spawn(`npm run ${script} -w lw-${s}`, { stdio: "inherit", shell: true }));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => running.forEach((c) => c.kill(sig)));
for (const c of running) c.on("exit", (code) => { if (code) process.exitCode = code; });
