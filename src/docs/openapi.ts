import { readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";

const openApiPath = path.join(
  import.meta.dirname,
  "..",
  "..",
  "docs",
  "openapi.yaml",
);

export function loadOpenApiDocument(): Record<string, unknown> {
  const parsed: unknown = parse(readFileSync(openApiPath, "utf8"));
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("docs/openapi.yaml must contain an OpenAPI object");
  }
  return parsed as Record<string, unknown>;
}
