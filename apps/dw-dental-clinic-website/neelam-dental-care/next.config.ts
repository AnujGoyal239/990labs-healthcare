import path from "node:path";
import { baseConfig } from "@990labs/core/next-config";

export default baseConfig(path.join(import.meta.dirname, "../../.."));
