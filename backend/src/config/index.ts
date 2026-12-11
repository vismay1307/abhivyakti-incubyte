import "dotenv/config";
import { validateEnv } from "./env.js";

export const env = validateEnv(process.env);