import path from "node:path";
import { existsSync } from "node:fs";
import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

const envPath = [".env.local", ".env"]
  .map((file) => path.join(process.cwd(), file))
  .find((candidate) => existsSync(candidate));

if (envPath) {
  dotenv.config({ path: envPath });
}

export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  datasource: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  },
});