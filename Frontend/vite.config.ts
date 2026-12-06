import { defineConfig, loadEnv, type Plugin } from "vite";
import { getGitHubActivity } from "./server/github";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

function githubApi(token: string | undefined, visibility: string | undefined): Plugin {
  return {
    name: "portfolio-github-api",
    configureServer(server) {
      server.middlewares.use("/api/github", async (request, response) => {
        response.setHeader("Content-Type", "application/json");
        if (request.method !== "GET") {
          response.statusCode = 405;
          response.setHeader("Allow", "GET");
          response.end(JSON.stringify({ error: "Method not allowed" }));
          return;
        }
        const result = await getGitHubActivity(token, visibility);
        response.statusCode = result.status;
        response.setHeader("Cache-Control", "no-store");
        response.end(JSON.stringify(result.body));
      });
    },
  };
}
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "GITHUB_");
  return {
    plugins: [react(), tailwindcss(), githubApi(env.GITHUB_TOKEN, env.GITHUB_CONTRIBUTION_VISIBILITY)],
  };
});
