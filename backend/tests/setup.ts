import dotenv from "dotenv";
import { resolve } from "node:path";

dotenv.config({
  path: resolve(process.cwd(), ".env"),
});


process.env.NODE_ENV = "test";