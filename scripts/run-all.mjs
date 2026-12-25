// Starts every website of one product together: node scripts/run-all.mjs lw dev
import { spawn } from "node:child_process";

const all = {
  lw: ["lw-nirog-path-labs", "lw-nakshatra-diagnostics", "lw-suvarna-home-lab"],
  dw: ["dw-muskan-dental-studio", "dw-neelam-dental-care"],
};
const [product, script = "dev"] = process.argv.slice(2);
if (!all[product]) throw new Error(`Choose a product: ${Object.keys(all).join(", ")}`);
const running = all[product].map((s) => spawn(`npm run ${script} -w ${s}`, { stdio: "inherit", shell: true }));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => running.forEach((c) => c.kill(sig)));
for (const c of running) c.on("exit", (code) => { if (code) process.exitCode = code; });
