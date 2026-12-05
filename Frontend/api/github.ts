import type { IncomingMessage, ServerResponse } from "node:http";
import { getGitHubActivity } from "../server/github.ts";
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
  const result = await getGitHubActivity(process.env.GITHUB_TOKEN);
  response.statusCode = result.status;
  response.setHeader(
    "Cache-Control",
    result.status === 200
      ? "public, max-age=60, s-maxage=1800, stale-while-revalidate=3600"
      : "no-store",
  );
  response.end(JSON.stringify(result.body));
}
