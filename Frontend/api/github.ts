import type { IncomingMessage, ServerResponse } from "node:http";
import { getGitHubActivity } from "../server/github.js";
export default async function handler(
  request: IncomingMessage,
  response: ServerResponse,
) {
  response.setHeader("Content-Type", "application/json");
  response.setHeader("X-Content-Type-Options", "nosniff");
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    response.statusCode = 405;
    response.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }
  const result = await getGitHubActivity(process.env.GITHUB_TOKEN, process.env.GITHUB_CONTRIBUTION_VISIBILITY);
  response.statusCode = result.status;
  response.setHeader(
    "Cache-Control",
    "no-store",
  );
  response.end(JSON.stringify(result.body));
}
