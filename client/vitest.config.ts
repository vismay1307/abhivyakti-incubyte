import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  test: {
    environment: "jsdom",

environmentOptions: {
  jsdom: {
    url: "http://localhost:5000",
  },
},

 env: {
    VITE_API_URL: "http://localhost:5000/api",
  },

    setupFiles: ["./tests/setup.ts"],

    include: [
      "tests/**/*.test.ts",
      "tests/**/*.test.tsx",
    ],

    clearMocks: true,

    restoreMocks: true,

    coverage: {
      provider: "v8",

      reporter: [
        "text",
        "html",
        "json",
      ],

      reportsDirectory: "./coverage",

      include: [
        "src/**/*.ts",
        "src/**/*.tsx",
      ],

      exclude: [
        "src/main.tsx",
        "src/types/**",
        "src/**/*.d.ts",
      ],
    },
  },
});