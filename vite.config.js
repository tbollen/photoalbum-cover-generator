import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages hosts project sites under https://USERNAME.github.io/REPOSITORY/
// so the production bundle must be built with the repository name as base path.
// The repository name is verified: https://github.com/tbollen/photoalbum-cover-generator
const REPO_NAME = "photoalbum-cover-generator";

export default defineConfig({
  plugins: [react()],
  base: process.env.NODE_ENV === "production" ? `/${REPO_NAME}/` : "/",
});
