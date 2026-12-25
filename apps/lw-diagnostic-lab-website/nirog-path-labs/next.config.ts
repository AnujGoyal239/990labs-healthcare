import { baseConfig } from "@990labs/core/next-config";
import path from "node:path";

export default baseConfig(path.join(import.meta.dirname, "../../.."));
