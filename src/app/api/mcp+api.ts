import { mcpPreflight, mcpResponse } from '@/lib/server/mcp';

/**
 * Weight Class for AI assistants (AI-ASSISTANTS.md): the public, read-only MCP server (Streamable HTTP, stateless).
 * Claude, ChatGPT and other MCP clients connect to `<server>/api/mcp`; no account, no cookies.
 */
export const POST = (request: Request) => mcpResponse(request);
export const GET = (request: Request) => mcpResponse(request);
export const DELETE = (request: Request) => mcpResponse(request);
export const OPTIONS = () => mcpPreflight();
