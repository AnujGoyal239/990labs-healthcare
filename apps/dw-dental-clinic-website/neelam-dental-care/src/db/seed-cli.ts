import { runSeed } from "@990labs/core/db/seed-cli";
import { sites } from "../../sites/index.ts";
import { connect } from "./client.ts";
import { DEMO_PASSWORD, demoEmail, seed } from "./seed.ts";

await runSeed({ connect, seed, sites, password: DEMO_PASSWORD, email: demoEmail });
