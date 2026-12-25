import { handleEdgeRequest } from "../../src/edge-api.mjs";

export async function onRequest(context) {
  return handleEdgeRequest(context.request, { env: context.env });
}
