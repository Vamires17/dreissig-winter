import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// GitHub Pages liefert das Projekt unter /dreissig-winter/ aus.
// Lokal und in Tests wird relativ gebaut, damit beides funktioniert.
export default defineConfig({
  base: "./",
  plugins: [react()],
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
  },
});
