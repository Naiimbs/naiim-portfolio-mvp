// Edge function: cms-mcp
// MCP server (Streamable HTTP / JSON-RPC) exposing the blog CMS as tools, with
// BOTH a static bearer token (for curl / n8n) AND a minimal OAuth 2.1 + PKCE
// flow (for MCP clients like Manus / Claude that require OAuth).
//
// OAuth endpoints are served under the function path (issuer = .../cms-mcp):
//   GET  /cms-mcp/.well-known/oauth-protected-resource
//   GET  /cms-mcp/.well-known/oauth-authorization-server
//   POST /cms-mcp/register        (dynamic client registration)
//   GET  /cms-mcp/authorize        (owner enters the admin token to approve)
//   POST /cms-mcp/authorize
//   POST /cms-mcp/token            (authorization_code + PKCE -> access_token)
//
// Deploy:  supabase functions deploy cms-mcp --no-verify-jwt --project-ref <ref>
// Secret:  MCP_CMS_TOKEN = <long random token> (admin token; also HMAC key)

import { escapeHtml, isValidPkce, isValidPkceVerifier, validateRedirectUris } from "../_shared/oauth-security.ts";
import { getTrustedClientIp, hashRateLimitIdentifier } from "../_shared/rate-limit.ts";
import { parseBoundedFormData, parseBoundedJson } from "../_shared/http-body.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const MCP_TOKEN = Deno.env.get("MCP_CMS_TOKEN") ?? "";
const SITE_ORIGIN = "https://naiimbsili.com";
const ISSUER = "https://btrrvoalqzapnmvqygnp.functions.supabase.co/cms-mcp";
const BUCKET = "portfolio-media";

// House style guide surfaced to connected agents (via initialize.instructions
// and the get_style_guide tool) so generated articles match Naïm's voice.
const STYLE_GUIDE = `You are a writing assistant for Naïm Bsili's blog (naiimbsili.com), a Senior UX/UI Designer & AI Product Builder.

VOICE
- First person, calm, practical, senior. Systems- and product-thinking. No hype, no buzzword stuffing, no "revolutionary".
- Clear, concrete, honest about trade-offs. Short paragraphs. Plain English (write in the language the user asks for; default English).

STRUCTURE (markdown)
- Open with a 1–2 sentence italic hook that frames the idea.
- Use "## " section headings (6–8 sections for a long article). Use bold for key takeaways, and bullet/numbered lists for steps or criteria.
- Where relevant, include practical examples (e.g. n8n, Make, APIs, LLMs) and a short checklist.
- End with a one-line principle in bold, then the signature:
  *I think, I design, I experiment.*
  *Follow my work on [naiimbsili.com](https://naiimbsili.com/) for more on UX/UI, low-code development, AI workflows, and building better digital products.*
- Do NOT repeat the title as an H1 at the top of the body (the site renders the title separately).

METADATA (always provide)
- excerpt (1–2 sentences), category, 5–8 tags, seo_title (<= 60 chars), seo_description (<= 155 chars), og_title, og_description.

IMAGE
- Always set a featured image: generate or find a relevant 1200×630 image, upload it with upload_image, and pass the returned public_url as featured_image_url.

WORKFLOW (important)
- ALWAYS create articles as DRAFT (status "draft"). NEVER publish automatically.
- Propose a clean slug. After creating, share the admin_url and the public preview URL and ask Naïm to review before you call publish_article.
- Prefer split_by_heading = true so each section is an editable block.`;

const SRV_HEADERS = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` };
const JSON_HEADERS = { ...SRV_HEADERS, "Content-Type": "application/json" };
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, mcp-session-id, mcp-protocol-version, x-api-key",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};
const enc = new TextEncoder();

// ---------- crypto (stateless HMAC tokens) ----------
function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlToBytes(str: string): Uint8Array {
  const s = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(MCP_TOKEN), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return b64url(new Uint8Array(sig));
}
async function signToken(payload: Record<string, unknown>): Promise<string> {
  const p = b64url(enc.encode(JSON.stringify(payload)));
  return `${p}.${await hmac(p)}`;
}
async function verifyToken(token: string): Promise<any | null> {
  const [p, s] = (token || "").split(".");
  if (!p || !s) return null;
  if (s !== (await hmac(p))) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(p)));
    if (payload.exp && Date.now() / 1000 > payload.exp) return null;
    return payload;
  } catch { return null; }
}
async function sha256b64url(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return b64url(new Uint8Array(d));
}


async function getRegisteredClient(clientId: string): Promise<{ redirect_uris: string[] } | null> {
  const client = await verifyToken(clientId);
  if (!client || client.typ !== "client" || !Array.isArray(client.redirect_uris)) return null;
  const redirectUris = validateRedirectUris(client.redirect_uris);
  if (!redirectUris || client.iss !== ISSUER) return null;
  return { redirect_uris: redirectUris };
}

// ---------- helpers ----------
function slugify(s: string): string {
  return String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80);
}
function stripLeadingH1(body: string): string { return String(body || "").replace(/^\s*#\s+.*\r?\n+/, "").trimStart(); }
function splitSections(body: string): Array<{ title: string; body: string }> {
  const lines = String(body || "").split(/\r?\n/);
  const out: Array<{ title: string; body: string }> = [];
  let cur = { title: "", lines: [] as string[] };
  const flush = () => { if (cur.title || cur.lines.join("").trim()) out.push({ title: cur.title, body: cur.lines.join("\n").trim() }); };
  for (const line of lines) { const h2 = line.match(/^##\s+(.*)$/); if (h2) { flush(); cur = { title: h2[1].trim(), lines: [] }; } else cur.lines.push(line); }
  flush();
  return out;
}
function buildSections(body: string, split: boolean) {
  const base = Date.now();
  const clean = stripLeadingH1(body);
  if (!split) return [{ id: `sec-mcp-${base}`, section_type: "rich_text", label: "Article Body", sort_order: 10, is_visible: true, config: { eyebrow: "", title: "", body: clean, alignment: "left" } }];
  return splitSections(clean).map((p, i) => ({ id: `sec-mcp-${base}-${i}`, section_type: "rich_text", label: (p.title ? `Body · ${p.title}` : "Intro").slice(0, 60), sort_order: (i + 1) * 10, is_visible: true, config: { eyebrow: "", title: p.title || "", body: p.body, alignment: "left" } }));
}
function stats(text: string) { const words = String(text || "").trim().split(/\s+/).filter(Boolean).length; return { wordCount: words, readingTime: `${Math.max(1, Math.round(words / 200))} min read` }; }
async function sbSelect(path: string): Promise<any[]> {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: SRV_HEADERS });
  if (!r.ok) throw new Error(`select failed: ${r.status} ${await r.text()}`);
  return await r.json();
}

async function sbWrite(path: string, method: string, body?: unknown): Promise<any[]> {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: { ...JSON_HEADERS, Prefer: "return=representation" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!r.ok) throw new Error(`${method.toLowerCase()} failed: ${r.status} ${await r.text()}`);
  const text = await r.text();
  return text ? JSON.parse(text) : [];
}

async function storeOAuthAuthorizationCode(input: {
  codeId: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  expiresAt: string;
}): Promise<boolean> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/store_cms_oauth_authorization_code`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({
      p_code_id: input.codeId,
      p_client_id: input.clientId,
      p_redirect_uri: input.redirectUri,
      p_code_challenge: input.codeChallenge,
      p_expires_at: input.expiresAt,
    }),
  });
  if (!response.ok) throw new Error(`OAuth code storage failed: ${response.status}`);
  return await response.json() === true;
}

async function consumeOAuthAuthorizationCode(input: {
  codeId: string;
  clientId: string;
  redirectUri: string;
}): Promise<string | null> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/consume_cms_oauth_authorization_code`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({
      p_code_id: input.codeId,
      p_client_id: input.clientId,
      p_redirect_uri: input.redirectUri,
    }),
  });
  if (!response.ok) throw new Error(`OAuth code consumption failed: ${response.status}`);
  const rows = await response.json();
  return Array.isArray(rows) && rows.length === 1 &&
      typeof rows[0]?.code_challenge === "string"
    ? rows[0].code_challenge
    : null;
}

const RESOURCE_TYPES = ["skill", "template", "document", "figma", "guide", "prompt", "example", "spreadsheet", "file", "reference"];
const RESOURCE_STATUSES = ["draft", "in_review", "ready", "published", "archived"];

// Keep these fields aligned with src/config/resourceTypeDetails.js so MCP
// callers can populate the same type-specific details as the CMS editor.
const RESOURCE_DETAIL_PROPERTIES: Record<string, any> = {
  template_format: { type: "string", enum: ["Starter kit", "Boilerplate", "Checklist", "Document template", "Code template", "Design template"] },
  framework: { type: "string", description: "Framework or tool used by the template." },
  included_files: { type: "string", description: "Included files or sections." },
  setup_instructions: { type: "string", description: "Setup and customization instructions." },
  figma_url: { type: "string", description: "Figma file URL; required for Figma resources." },
  figma_embed: { type: "string", description: "Figma embed URL." },
  figma_file_key: { type: "string", description: "Optional Figma API file key." },
  design_scope: { type: "string", description: "Pages, components, tokens, and flows included in the Figma resource." },
  access_requirements: { type: "string", description: "View, duplicate, edit, or community access notes." },
  document_format: { type: "string", enum: ["PDF", "DOCX", "Markdown", "HTML", "Presentation", "Other"] },
  document_category: { type: "string", description: "Document category, such as audit report, whitepaper, or research note." },
  page_count: { type: "number", description: "Number of pages in the document." },
  publication_date: { type: "string", description: "Publication date in YYYY-MM-DD format." },
  citation: { type: "string", description: "Citation, source, client, edition, or attribution details." },
  audience: { type: "string", description: "Intended audience for a guide or playbook." },
  difficulty: { type: "string", enum: ["Beginner", "Intermediate", "Advanced", "Expert"] },
  estimated_time: { type: "string", description: "Estimated completion time." },
  prerequisites: { type: "string", description: "Prerequisites for using or following the guide." },
  learning_outcomes: { type: "string", description: "Expected learning outcomes." },
  prompt_format: { type: "string", enum: ["System prompt", "Agent instructions", "Workflow prompt", "Evaluation prompt", "Prompt template"] },
  model_compatibility: { type: "string", description: "Models or AI assistants compatible with the prompt." },
  variables: { type: "array", items: { type: "string" }, description: "Prompt variables or inputs; provide one string per variable." },
  example_input: { type: "string", description: "Concrete sample input for the prompt." },
  example_output: { type: "string", description: "Representative output produced by the prompt." },
  safety_notes: { type: "string", description: "Safety and usage boundaries for the prompt." },
  prompt: { type: "string", description: "Full copy-ready prompt text. Also used as a fallback for the public prompt preview." },
  workflow_usage: {
    type: "object",
    description: "Optional public workflow panel, including prompt preview, usage modes, flow, and copy labels.",
    properties: {
      enabled: { type: "boolean" }, title: { type: "string" }, subtitle: { type: "string" },
      prompt: { type: "string", description: "Full prompt text shown in the copy-ready prompt preview." },
      promptLabel: { type: "string" }, promptHelp: { type: "string" }, copyPromptLabel: { type: "string" },
      promptNote: { type: "string", description: "Prompt-specific note shown above the preview." },
      promptSteps: { type: "array", items: { type: "string" }, description: "Prompt-specific usage steps; overrides generic localized steps." },
      modes: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" }, badge: { type: "string" }, title: { type: "string" },
            description: { type: "string" }, icon: { type: "string" },
            tools: { type: "array", items: { type: "string" } },
            flow: { type: "array", items: { type: "string" } },
          },
          additionalProperties: true,
        },
      },
    },
    additionalProperties: true,
  },
  worked_example: {
    type: "object",
    description: "Optional public worked example with input, AI output, human decision, and result stages.",
    properties: {
      enabled: { type: "boolean" }, title: { type: "string" }, subtitle: { type: "string" },
      stages: {
        type: "array",
        items: {
          type: "object",
          properties: {
            title: { type: "string" }, visual_asset_id: { type: "string" },
            inputLabel: { type: "string" }, input: { type: "string" },
            aiLabel: { type: "string" }, ai: { type: "string" },
            humanLabel: { type: "string" }, human: { type: "string" },
            outputLabel: { type: "string" }, output: { type: "string" },
          },
          additionalProperties: true,
        },
      },
      i18n: { type: "object", additionalProperties: true },
    },
    additionalProperties: true,
  },
  demo_url: { type: "string", description: "Live demo URL for an example or artifact." },
  implementation_status: { type: "string", enum: ["Concept", "Prototype", "Beta", "Production", "Archived"] },
  stack: { type: "string", description: "Technology stack used by the example or artifact." },
  outcome: { type: "string", description: "Outcome demonstrated by the example or artifact." },
  spreadsheet_format: { type: "string", enum: ["XLSX", "CSV", "Google Sheets", "Airtable", "Other"] },
  compatible_tools: { type: "string", description: "Tools compatible with the spreadsheet." },
  sheet_names: { type: "string", description: "Workbook sheet names." },
  model_purpose: { type: "string", description: "Spreadsheet purpose, calculations, or tracked measures." },
  sample_data_notes: { type: "string", description: "Sample data and update notes." },
  file_format: { type: "string", description: "File or archive format." },
  platform: { type: "string", description: "Target platform for the file." },
  checksum: { type: "string", description: "Optional file checksum, such as SHA-256." },
  usage_notes: { type: "string", description: "File usage notes." },
  official_url: { type: "string", description: "Canonical or official URL; required for reference resources." },
  reference_type: { type: "string", enum: ["Official documentation", "Standard", "API reference", "Repository", "Article", "Tool", "Other"] },
  provider: { type: "string", description: "Publisher or provider of the reference." },
  reference_version: { type: "string", description: "Referenced version or edition." },
  access_notes: { type: "string", description: "Authentication, license, or access limitations for the reference." },
};

const RESOURCE_COMMON_METADATA_PROPERTIES: Record<string, any> = {
  resource_type: { type: "string", enum: RESOURCE_TYPES },
  short_description: { type: "string" },
  description: { type: "string" },
  purpose: { type: "string" },
  when_to_use: { type: "array", items: { type: "string" } },
  when_not_to_use: { type: "array", items: { type: "string" } },
  how_to_use: { type: "string" },
  installation: { type: "string" },
  compatibility: { type: "array", items: { type: "object", additionalProperties: true } },
  version: { type: "string" },
  author: { type: "string" },
  attribution: { type: "string" },
  license: { type: "string" },
  last_updated: { type: "string", description: "Last updated date or timestamp." },
  source_url: { type: "string" },
  source_name: { type: "string" },
  source_title: { type: "string" },
  repository_url: { type: "string" },
  documentation_url: { type: "string" },
  external_url: { type: "string" },
  bundle_download_url: { type: "string" },
  support_url: { type: "string" },
  support_title: { type: "string" },
  support_description: { type: "string" },
  support_label: { type: "string" },
  tags: { type: "array", items: { type: "string" } },
  related_projects: { type: "array", items: { type: "string" } },
  related_agents: { type: "array", items: { type: "string" } },
  related_case_studies: { type: "array", items: { type: "string" } },
  i18n: { type: "object", additionalProperties: true },
  type_details: { type: "object", additionalProperties: true },
  show_source_section: { type: "boolean" },
  show_source_links: { type: "boolean" },
  show_documentation_links: { type: "boolean" },
  show_support_card: { type: "boolean" },
};

const RESOURCE_ASSETS_SCHEMA = {
  type: "array",
  description: "Resource files and previews. Use upload_resource_asset for uploaded files or cover images.",
  items: {
    type: "object",
    properties: {
      id: { type: "string" }, name: { type: "string" }, file_url: { type: "string" },
      asset_type: { type: "string", enum: ["documentation", "script", "template", "screenshot", "example", "source", "attachment"] },
      description: { type: "string" }, caption: { type: "string" }, mime_type: { type: "string" },
      is_cover: { type: "boolean" }, is_gallery: { type: "boolean" }, is_required: { type: "boolean" },
      is_previewable: { type: "boolean" }, is_downloadable: { type: "boolean" }, sort_order: { type: "number" },
    },
    additionalProperties: true,
  },
};

const RESOURCE_METADATA_SCHEMA = {
  type: "object",
  description: "Resource metadata. Use the type-specific properties matching resource_type; these power the public details page.",
  properties: { ...RESOURCE_COMMON_METADATA_PROPERTIES, ...RESOURCE_DETAIL_PROPERTIES, assets: RESOURCE_ASSETS_SCHEMA },
  additionalProperties: true,
};

const RESOURCE_TOOL_PROPERTIES: Record<string, any> = {
  title: { type: "string" },
  slug: { type: "string" },
  ...RESOURCE_COMMON_METADATA_PROPERTIES,
  ...RESOURCE_DETAIL_PROPERTIES,
  assets: RESOURCE_ASSETS_SCHEMA,
  metadata: RESOURCE_METADATA_SCHEMA,
};

function resourceMeta(args: any, current: any = {}): Record<string, unknown> {
  const supplied = args.metadata && typeof args.metadata === "object" ? args.metadata : {};
  const fields = [...Object.keys(RESOURCE_COMMON_METADATA_PROPERTIES), "assets", ...Object.keys(RESOURCE_DETAIL_PROPERTIES)];
  const next: Record<string, unknown> = { ...(current || {}), ...supplied };
  for (const field of fields) if (args[field] !== undefined) next[field] = args[field];
  return next;
}

function normalizeResource(row: any) {
  return {
    ...row,
    ...(row.metadata || {}),
    metadata: row.metadata || {},
    resource_type: row.metadata?.resource_type || "file",
    public_url: `${SITE_ORIGIN}${row.public_route || `/resources/${row.slug}`}`,
  };
}

// ---------- tools ----------
const TOOLS = [
  { name: "list_articles", description: "List blog articles with their status.", inputSchema: { type: "object", properties: { status: { type: "string", enum: ["draft", "in_review", "ready", "published", "archived"] }, limit: { type: "number" } } } },
  { name: "get_article", description: "Get a blog article by slug (full content).", inputSchema: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"] } },
  { name: "create_article", description: "Create a new blog article (DRAFT by default). Body is markdown; headings can be split into sections.", inputSchema: { type: "object", properties: { title: { type: "string" }, slug: { type: "string" }, excerpt: { type: "string" }, category: { type: "string" }, author: { type: "string" }, tags: { type: "array", items: { type: "string" } }, body_markdown: { type: "string" }, seo_title: { type: "string" }, seo_description: { type: "string" }, og_title: { type: "string" }, og_description: { type: "string" }, featured_image_url: { type: "string" }, status: { type: "string", enum: ["draft", "published"] }, split_by_heading: { type: "boolean" } }, required: ["title", "body_markdown"] } },
  { name: "update_article", description: "Update fields of an existing article by slug (only provided fields change).", inputSchema: { type: "object", properties: { slug: { type: "string" }, title: { type: "string" }, excerpt: { type: "string" }, category: { type: "string" }, tags: { type: "array", items: { type: "string" } }, body_markdown: { type: "string" }, seo_title: { type: "string" }, seo_description: { type: "string" }, og_title: { type: "string" }, og_description: { type: "string" }, featured_image_url: { type: "string" }, split_by_heading: { type: "boolean" } }, required: ["slug"] } },
  { name: "publish_article", description: "Publish an article (status=published, public).", inputSchema: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"] } },
  { name: "unpublish_article", description: "Revert an article to draft.", inputSchema: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"] } },
  { name: "upload_image", description: "Upload an image (from a URL or base64) and return its public URL. Use for featured_image_url.", inputSchema: { type: "object", properties: { image_url: { type: "string" }, image_base64: { type: "string" }, filename: { type: "string" } } } },
  { name: "get_style_guide", description: "Return the house writing style guide and workflow rules for this blog. Read it before drafting an article.", inputSchema: { type: "object", properties: {} } },
  { name: "list_resources", description: "List resources from the portfolio resource catalog with optional type, status, visibility, featured, and search filters.", inputSchema: { type: "object", properties: { resource_type: { type: "string", enum: RESOURCE_TYPES }, status: { type: "string", enum: RESOURCE_STATUSES }, visibility: { type: "string", enum: ["public", "private"] }, featured: { type: "boolean" }, search: { type: "string" }, limit: { type: "number" } } } },
  { name: "get_resource", description: "Get a complete resource by slug, including metadata and downloadable assets.", inputSchema: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"] } },
  { name: "create_resource", description: "Create a resource in draft status by default. Provide the fields for its resource_type; type-specific details can be supplied directly or inside metadata and are stored for the public details page.", inputSchema: { type: "object", properties: { ...RESOURCE_TOOL_PROPERTIES, status: { type: "string", enum: ["draft", "published"] }, visibility: { type: "string", enum: ["public", "private"] }, featured: { type: "boolean" }, sort_order: { type: "number" } }, required: ["title", "resource_type"] } },
  { name: "update_resource", description: "Update resource metadata, assets, routing, or publishing fields by slug. Omitted fields remain unchanged. Supply type-specific details directly or inside metadata.", inputSchema: { type: "object", properties: { ...RESOURCE_TOOL_PROPERTIES, visibility: { type: "string", enum: ["public", "private"] }, featured: { type: "boolean" }, sort_order: { type: "number" } }, required: ["slug"] } },
  { name: "publish_resource", description: "Publish a resource and make it publicly visible at its resource route.", inputSchema: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"] } },
  { name: "unpublish_resource", description: "Move a resource back to draft without deleting its content or assets.", inputSchema: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"] } },
  { name: "upload_resource_asset", description: "Upload a file or cover image to a resource and append it to the resource's existing assets. Cover artwork should be text-free unless the caller explicitly requests text.", inputSchema: { type: "object", properties: { resource_slug: { type: "string" }, image_url: { type: "string" }, image_base64: { type: "string" }, filename: { type: "string" }, asset_type: { type: "string", enum: ["documentation", "script", "template", "screenshot", "example", "source", "attachment"] }, description: { type: "string" }, is_cover: { type: "boolean" }, is_previewable: { type: "boolean" }, is_downloadable: { type: "boolean" } }, required: ["resource_slug"] } },
  { name: "get_resource_download_stats", description: "Return download counts and recent download events for the resource catalog.", inputSchema: { type: "object", properties: { slug: { type: "string" }, limit: { type: "number" } } } },
];

async function callTool(name: string, args: any): Promise<any> {
  args = args || {};
  if (name === "get_style_guide") return STYLE_GUIDE;
  if (name === "list_resources") {
    const filters = ["content_type=eq.resource"];
    if (args.resource_type) filters.push(`metadata->>resource_type=eq.${encodeURIComponent(args.resource_type)}`);
    if (args.status) filters.push(`status=eq.${encodeURIComponent(args.status)}`);
    if (args.visibility) filters.push(`visibility=eq.${encodeURIComponent(args.visibility)}`);
    if (args.featured !== undefined) filters.push(`featured=eq.${args.featured ? "true" : "false"}`);
    const limit = Math.min(Math.max(Number(args.limit) || 50, 1), 100);
    const rows = await sbSelect(`content_registry?${filters.join("&")}&select=id,slug,title,status,visibility,featured,sort_order,public_route,metadata,created_at,updated_at&order=sort_order.asc,updated_at.desc&limit=${limit}`);
    const q = String(args.search || "").trim().toLowerCase();
    return rows.filter((r) => !q || [r.slug, r.title, r.metadata?.short_description, r.metadata?.resource_type, ...(r.metadata?.tags || [])].some((v) => String(v || "").toLowerCase().includes(q))).map(normalizeResource);
  }
  if (name === "get_resource") {
    const rows = await sbSelect(`content_registry?slug=eq.${encodeURIComponent(args.slug)}&content_type=eq.resource&select=*&limit=1`);
    if (!rows[0]) throw new Error(`Resource not found: ${args.slug}`);
    return normalizeResource(rows[0]);
  }
  if (name === "create_resource") {
    const title = String(args.title || "").trim();
    if (!title) throw new Error("title is required");
    if (!RESOURCE_TYPES.includes(args.resource_type)) throw new Error(`Invalid resource_type. Use one of: ${RESOURCE_TYPES.join(", ")}`);
    const slug = slugify(args.slug || title);
    if ((await sbSelect(`content_registry?slug=eq.${encodeURIComponent(slug)}&select=slug&limit=1`))[0]) throw new Error(`Slug already in use: ${slug}`);
    const status = args.status === "published" ? "published" : "draft";
    const row = { title, slug, content_type: "resource", status, visibility: args.visibility === "private" ? "private" : "public", featured: Boolean(args.featured), sort_order: Number(args.sort_order) || 0, public_route: `/resources/${slug}`, metadata: resourceMeta({ ...args, resource_type: args.resource_type }) };
    const created = (await sbWrite("content_registry", "POST", row))[0];
    return { id: created.id, slug, status, public_url: `${SITE_ORIGIN}/resources/${slug}`, admin_url: `${SITE_ORIGIN}/admin/resources/${created.id}`, resource: normalizeResource(created) };
  }
  if (name === "update_resource") {
    const cur = (await sbSelect(`content_registry?slug=eq.${encodeURIComponent(args.slug)}&content_type=eq.resource&select=*&limit=1`))[0];
    if (!cur) throw new Error(`Resource not found: ${args.slug}`);
    if (args.resource_type && !RESOURCE_TYPES.includes(args.resource_type)) throw new Error(`Invalid resource_type. Use one of: ${RESOURCE_TYPES.join(", ")}`);
    const patch: any = { metadata: resourceMeta(args, cur.metadata) };
    if (args.title !== undefined) patch.title = String(args.title).trim();
    if (args.visibility !== undefined) patch.visibility = args.visibility;
    if (args.featured !== undefined) patch.featured = Boolean(args.featured);
    if (args.sort_order !== undefined) patch.sort_order = Number(args.sort_order) || 0;
    const updated = (await sbWrite(`content_registry?id=eq.${encodeURIComponent(cur.id)}`, "PATCH", patch))[0];
    return { slug: updated.slug, updated: true, public_url: `${SITE_ORIGIN}${updated.public_route || `/resources/${updated.slug}`}`, resource: normalizeResource(updated) };
  }
  if (name === "publish_resource" || name === "unpublish_resource") {
    const rows = await sbSelect(`content_registry?slug=eq.${encodeURIComponent(args.slug)}&content_type=eq.resource&select=id,slug,metadata&limit=1`);
    if (!rows[0]) throw new Error(`Resource not found: ${args.slug}`);
    const published = name === "publish_resource";
    const updated = (await sbWrite(`content_registry?id=eq.${encodeURIComponent(rows[0].id)}`, "PATCH", { status: published ? "published" : "draft", visibility: published ? "public" : "private" }))[0];
    return { slug: updated.slug, status: updated.status, visibility: updated.visibility, public_url: `${SITE_ORIGIN}${updated.public_route || `/resources/${updated.slug}`}` };
  }
  if (name === "upload_resource_asset") {
    const rows = await sbSelect(`content_registry?slug=eq.${encodeURIComponent(args.resource_slug)}&content_type=eq.resource&select=id,slug,metadata&limit=1`);
    if (!rows[0]) throw new Error(`Resource not found: ${args.resource_slug}`);
    if (!args.image_url && !args.image_base64) throw new Error("Provide image_url or image_base64");
    let bytes: Uint8Array;
    let contentType = "application/octet-stream";
    let sourceName = String(args.filename || "resource-asset.bin");
    if (args.image_url) {
      const assetResponse = await fetch(args.image_url);
      if (!assetResponse.ok) throw new Error(`fetch asset failed: ${assetResponse.status}`);
      contentType = assetResponse.headers.get("content-type") || contentType;
      bytes = new Uint8Array(await assetResponse.arrayBuffer());
      try { sourceName = args.filename || new URL(args.image_url).pathname.split("/").pop() || sourceName; } catch { /* keep */ }
    } else {
      bytes = b64urlToBytes(String(args.image_base64).replace(/^data:[^;]+;base64,/, "").replace(/\+/g, "-").replace(/\//g, "_"));
    }
    if (bytes.length > 25 * 1024 * 1024) throw new Error("Asset exceeds the 25 MB upload limit");
    const safeName = sourceName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `resources/${rows[0].slug}/${Date.now()}_${safeName}`;
    const upload = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, { method: "POST", headers: { ...SRV_HEADERS, "Content-Type": contentType, "x-upsert": "true" }, body: new Blob([bytes.slice().buffer as ArrayBuffer]) });
    if (!upload.ok) throw new Error(`upload failed: ${upload.status} ${await upload.text()}`);
    const asset = { id: `asset-mcp-${Date.now()}`, name: sourceName, file_url: `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`, asset_type: args.asset_type || (contentType.startsWith("image/") ? "screenshot" : "attachment"), description: args.description || "", is_cover: Boolean(args.is_cover), is_previewable: args.is_previewable !== false, is_downloadable: args.is_downloadable !== false, mime_type: contentType, file_size: bytes.length };
    const metadata = { ...(rows[0].metadata || {}) };
    const assets = Array.isArray(metadata.assets) ? metadata.assets : [];
    metadata.assets = args.is_cover ? [...assets.map((item: any) => ({ ...item, is_cover: false })), asset] : [...assets, asset];
    const updated = (await sbWrite(`content_registry?id=eq.${encodeURIComponent(rows[0].id)}`, "PATCH", { metadata }))[0];
    return { slug: updated.slug, asset, asset_count: metadata.assets.length, public_url: asset.file_url };
  }
  if (name === "get_resource_download_stats") {
    const limit = Math.min(Math.max(Number(args.limit) || 100, 1), 500);
    const filter = args.slug ? `&resource_slug=eq.${encodeURIComponent(args.slug)}` : "";
    const events = await sbSelect(`resource_downloads?select=resource_slug,resource_type,asset_name,source,downloaded_at&order=downloaded_at.desc&limit=${limit}${filter}`);
    const counts: Record<string, number> = {};
    for (const event of events) counts[event.resource_slug] = (counts[event.resource_slug] || 0) + 1;
    return { total_events: events.length, by_resource: counts, recent_events: events };
  }
  if (name === "list_articles") {
    const status = args.status ? `&status=eq.${encodeURIComponent(args.status)}` : "";
    const limit = Number(args.limit) || 50;
    const rows = await sbSelect(`content_registry?content_type=eq.blog${status}&select=slug,title,status,visibility,updated_at,metadata&order=updated_at.desc&limit=${limit}`);
    return rows.map((r) => ({ slug: r.slug, title: r.title, status: r.status, category: r.metadata?.category || "", updated_at: r.updated_at, url: `${SITE_ORIGIN}/blog/${r.slug}` }));
  }
  if (name === "get_article") {
    const rows = await sbSelect(`content_registry?slug=eq.${encodeURIComponent(args.slug)}&content_type=eq.blog&select=*&limit=1`);
    if (!rows[0]) throw new Error(`Article not found: ${args.slug}`);
    return rows[0];
  }
  if (name === "create_article") {
    const title = String(args.title || "").trim();
    if (!title) throw new Error("title is required");
    if (!args.body_markdown) throw new Error("body_markdown is required");
    const slug = slugify(args.slug || title);
    if ((await sbSelect(`content_registry?slug=eq.${encodeURIComponent(slug)}&select=slug&limit=1`))[0]) throw new Error(`Slug already in use: ${slug}`);
    const split = args.split_by_heading !== false;
    const sections = buildSections(args.body_markdown, split);
    const { wordCount, readingTime } = stats([args.excerpt || "", ...sections.map((s: any) => s.config.body)].join(" "));
    const status = args.status === "published" ? "published" : "draft";
    const metadata = { excerpt: args.excerpt || "", author: args.author || "Naïm Bsili", category: args.category || "AI & Automation", tags: Array.isArray(args.tags) ? args.tags : [], featuredImage: args.featured_image_url || "", sections, readingTime, wordCount, publishedAt: status === "published" ? new Date().toISOString() : undefined, seo: { title: args.seo_title || "", description: args.seo_description || "", canonical: "" }, social: { ogTitle: args.og_title || "", ogDescription: args.og_description || "", ogImage: args.featured_image_url || "" }, relationships: [] };
    const row = { title, slug, content_type: "blog", status, visibility: "public", featured: false, sort_order: 0, public_route: `/blog/${slug}`, metadata };
    const r = await fetch(`${SUPABASE_URL}/rest/v1/content_registry`, { method: "POST", headers: { ...JSON_HEADERS, Prefer: "return=representation" }, body: JSON.stringify(row) });
    if (!r.ok) throw new Error(`create failed: ${r.status} ${await r.text()}`);
    const created = (await r.json())[0];
    return { id: created.id, slug, status, sections: sections.length, url: `${SITE_ORIGIN}/blog/${slug}`, admin_url: `${SITE_ORIGIN}/admin/content/blog/${created.id}` };
  }
  if (name === "update_article") {
    const cur = (await sbSelect(`content_registry?slug=eq.${encodeURIComponent(args.slug)}&content_type=eq.blog&select=*&limit=1`))[0];
    if (!cur) throw new Error(`Article not found: ${args.slug}`);
    const meta = { ...(cur.metadata || {}) };
    if (args.excerpt !== undefined) meta.excerpt = args.excerpt;
    if (args.category !== undefined) meta.category = args.category;
    if (Array.isArray(args.tags)) meta.tags = args.tags;
    if (args.featured_image_url !== undefined) { meta.featuredImage = args.featured_image_url; meta.social = { ...(meta.social || {}), ogImage: args.featured_image_url }; }
    if (args.seo_title !== undefined || args.seo_description !== undefined) meta.seo = { ...(meta.seo || {}), title: args.seo_title ?? meta.seo?.title ?? "", description: args.seo_description ?? meta.seo?.description ?? "" };
    if (args.og_title !== undefined || args.og_description !== undefined) meta.social = { ...(meta.social || {}), ogTitle: args.og_title ?? meta.social?.ogTitle ?? "", ogDescription: args.og_description ?? meta.social?.ogDescription ?? "" };
    if (args.body_markdown !== undefined) { meta.sections = buildSections(args.body_markdown, args.split_by_heading !== false); const s = stats([meta.excerpt || "", ...meta.sections.map((x: any) => x.config.body)].join(" ")); meta.wordCount = s.wordCount; meta.readingTime = s.readingTime; }
    const patch: any = { metadata: meta };
    if (args.title) patch.title = String(args.title).trim();
    const r = await fetch(`${SUPABASE_URL}/rest/v1/content_registry?slug=eq.${encodeURIComponent(args.slug)}`, { method: "PATCH", headers: { ...JSON_HEADERS, Prefer: "return=representation" }, body: JSON.stringify(patch) });
    if (!r.ok) throw new Error(`update failed: ${r.status} ${await r.text()}`);
    return { slug: args.slug, updated: true, url: `${SITE_ORIGIN}/blog/${args.slug}` };
  }
  if (name === "publish_article" || name === "unpublish_article") {
    const publish = name === "publish_article";
    const cur = (await sbSelect(`content_registry?slug=eq.${encodeURIComponent(args.slug)}&content_type=eq.blog&select=metadata&limit=1`))[0];
    if (!cur) throw new Error(`Article not found: ${args.slug}`);
    const meta = { ...(cur.metadata || {}) };
    if (publish && !meta.publishedAt) meta.publishedAt = new Date().toISOString();
    const patch = { status: publish ? "published" : "draft", visibility: "public", metadata: meta };
    const r = await fetch(`${SUPABASE_URL}/rest/v1/content_registry?slug=eq.${encodeURIComponent(args.slug)}`, { method: "PATCH", headers: { ...JSON_HEADERS, Prefer: "return=representation" }, body: JSON.stringify(patch) });
    if (!r.ok) throw new Error(`${name} failed: ${r.status} ${await r.text()}`);
    return { slug: args.slug, status: patch.status, url: `${SITE_ORIGIN}/blog/${args.slug}` };
  }
  if (name === "upload_image") {
    let bytes: Uint8Array; let contentType = "image/png"; let srcName = args.filename || "image.png";
    if (args.image_url) {
      const ir = await fetch(args.image_url);
      if (!ir.ok) throw new Error(`fetch image failed: ${ir.status}`);
      contentType = ir.headers.get("content-type") || contentType;
      bytes = new Uint8Array(await ir.arrayBuffer());
      try { srcName = args.filename || new URL(args.image_url).pathname.split("/").pop() || srcName; } catch { /* keep */ }
    } else if (args.image_base64) {
      bytes = b64urlToBytes(String(args.image_base64).replace(/^data:[^;]+;base64,/, "").replace(/\+/g, "-").replace(/\//g, "_"));
    } else throw new Error("Provide image_url or image_base64");
    const path = `blog/${Date.now()}_${String(srcName).replace(/[^a-zA-Z0-9.-]/g, "_")}`;
    const up = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, { method: "POST", headers: { ...SRV_HEADERS, "Content-Type": contentType, "x-upsert": "true" }, body: new Blob([bytes.slice().buffer as ArrayBuffer]) });
    if (!up.ok) throw new Error(`upload failed: ${up.status} ${await up.text()}`);
    return { public_url: `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`, bytes: bytes.length, content_type: contentType };
  }
  throw new Error(`Unknown tool: ${name}`);
}

// ---------- JSON-RPC ----------
const jhead = { ...CORS, "Content-Type": "application/json" };
function rpcResult(id: any, result: any) { return new Response(JSON.stringify({ jsonrpc: "2.0", id, result }), { headers: jhead }); }
function rpcError(id: any, code: number, message: string) { return new Response(JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } }), { headers: jhead }); }

async function isAuthorized(req: Request, url: URL): Promise<boolean> {
  if (!MCP_TOKEN) return false;
  const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const apikey = (req.headers.get("x-api-key") || "").trim();
  if (bearer === MCP_TOKEN || apikey === MCP_TOKEN) return true;
  if (bearer) { const p = await verifyToken(bearer); if (p && p.typ === "access") return true; }
  return false;
}

function authorizeForm(params: Record<string, string>, error = ""): Response {
  const hidden = Object.entries(params).map(([k, v]) => `<input type="hidden" name="${escapeHtml(k)}" value="${escapeHtml(v)}">`).join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Authorize NaiimB CMS</title>
<style>body{font-family:system-ui,sans-serif;max-width:420px;margin:12vh auto;padding:0 20px}h1{font-size:1.2rem}input[type=password]{width:100%;padding:10px;border:1px solid #ccc;border-radius:8px;margin:8px 0}button{width:100%;padding:10px;border:0;border-radius:8px;background:#087f66;color:#fff;font-weight:600;cursor:pointer}.e{color:#c0392b;font-size:.9rem}</style></head>
<body><h1>Authorize access to NaiimB CMS</h1><p>Enter your CMS admin token to let this client manage your blog.</p>
${error ? `<p class="e">${escapeHtml(error)}</p>` : ""}
<form method="POST"><input type="password" name="admin_token" placeholder="Admin token" autofocus required>${hidden}<button type="submit">Authorize</button></form></body></html>`;
  return new Response(html, { headers: { ...CORS, "Content-Type": "text/html; charset=utf-8" } });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

  const url = new URL(req.url);
  const idx = url.pathname.indexOf("/cms-mcp");
  let sub = (idx >= 0 ? url.pathname.slice(idx + "/cms-mcp".length) : "").replace(/\/+$/, "");

  // ---- OAuth discovery metadata (public) ----
  if (sub === "/.well-known/oauth-protected-resource") {
    return new Response(JSON.stringify({ resource: ISSUER, authorization_servers: [ISSUER] }), { headers: jhead });
  }
  if (sub === "/.well-known/oauth-authorization-server" || sub === "/.well-known/openid-configuration") {
    return new Response(JSON.stringify({
      issuer: ISSUER,
      authorization_endpoint: `${ISSUER}/authorize`,
      token_endpoint: `${ISSUER}/token`,
      registration_endpoint: `${ISSUER}/register`,
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code"],
      code_challenge_methods_supported: ["S256"],
      token_endpoint_auth_methods_supported: ["none"],
    }), { headers: jhead });
  }

  // ---- Dynamic client registration (public) ----
  if (sub === "/register" && req.method === "POST") {
    const parsed = await parseBoundedJson(req, 16 * 1024);
    if (!parsed.ok) {
      const status = parsed.reason === "too_large" ? 413 : 400;
      return new Response(JSON.stringify({ error: parsed.reason === "too_large" ? "request_too_large" : "invalid_request" }), { status, headers: jhead });
    }
    const body = parsed.value && typeof parsed.value === "object" && !Array.isArray(parsed.value)
      ? parsed.value as Record<string, unknown>
      : {};
    const redirectUris = validateRedirectUris(body.redirect_uris);
    if (!redirectUris) return new Response(JSON.stringify({ error: "invalid_redirect_uri" }), { status: 400, headers: jhead });
    const clientId = await signToken({
      typ: "client",
      iss: ISSUER,
      redirect_uris: redirectUris,
      nonce: b64url(crypto.getRandomValues(new Uint8Array(16))),
    });
    return new Response(JSON.stringify({
      client_id: clientId,
      client_id_issued_at: Math.floor(Date.now() / 1000),
      redirect_uris: redirectUris,
      grant_types: ["authorization_code"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    }), { status: 201, headers: jhead });
  }

  // ---- Authorization endpoint ----
  if (sub === "/authorize") {
    const p = (k: string) => url.searchParams.get(k) || "";
    if (req.method === "GET") {
      const clientId = p("client_id");
      const redirectUri = p("redirect_uri");
      const client = await getRegisteredClient(clientId);
      const codeChallenge = p("code_challenge");
      const codeChallengeMethod = p("code_challenge_method");
      if (!client || !client.redirect_uris.includes(redirectUri)) {
        return new Response(JSON.stringify({ error: "invalid_client", error_description: "Unregistered redirect_uri." }), { status: 400, headers: jhead });
      }
      if (!isValidPkce(codeChallenge, codeChallengeMethod)) {
        return new Response(JSON.stringify({ error: "invalid_request", error_description: "A valid S256 PKCE challenge is required." }), { status: 400, headers: jhead });
      }
      return authorizeForm({ client_id: clientId, redirect_uri: redirectUri, code_challenge: codeChallenge, code_challenge_method: codeChallengeMethod, state: p("state"), scope: p("scope"), resource: p("resource") });
    }
    if (req.method === "POST") {
      const clientIp = getTrustedClientIp(req);
      if (!clientIp || !SUPABASE_URL || !SERVICE_KEY || !MCP_TOKEN) {
        return new Response(JSON.stringify({ error: "rate_limit_unavailable" }), { status: 503, headers: jhead });
      }
      const ipHash = await hashRateLimitIdentifier(MCP_TOKEN, clientIp);
      const limitResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/check_rate_limit`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({
          p_key: `rl_cms_mcp_authorize_ip_${ipHash}`,
          p_limit: 5,
          p_window_minutes: 10,
        }),
      });
      if (!limitResponse.ok) {
        return new Response(JSON.stringify({ error: "rate_limit_unavailable" }), { status: 503, headers: jhead });
      }
      const withinLimit = await limitResponse.json();
      if (typeof withinLimit !== "boolean") {
        return new Response(JSON.stringify({ error: "rate_limit_unavailable" }), { status: 503, headers: jhead });
      }
      if (!withinLimit) {
        return new Response(JSON.stringify({ error: "rate_limited" }), {
          status: 429,
          headers: { ...jhead, "Retry-After": "600" },
        });
      }
      const parsedForm = await parseBoundedFormData(req, 16 * 1024);
      if (!parsedForm.ok) {
        const status = parsedForm.reason === "too_large" ? 413 : 400;
        return new Response(JSON.stringify({ error: parsedForm.reason === "too_large" ? "request_too_large" : "invalid_request" }), { status, headers: jhead });
      }
      const form = parsedForm.value;
      const g = (k: string) => String(form.get(k) || "");
      const redirect_uri = g("redirect_uri");
      const clientId = g("client_id");
      const client = await getRegisteredClient(clientId);
      if (!client || !client.redirect_uris.includes(redirect_uri)) {
        return new Response(JSON.stringify({ error: "invalid_client", error_description: "Unregistered redirect_uri." }), { status: 400, headers: jhead });
      }
      if (!isValidPkce(g("code_challenge"), g("code_challenge_method"))) {
        return new Response(JSON.stringify({ error: "invalid_request", error_description: "A valid S256 PKCE challenge is required." }), { status: 400, headers: jhead });
      }
      if (g("admin_token") !== MCP_TOKEN) {
        return authorizeForm({ client_id: clientId, redirect_uri, code_challenge: g("code_challenge"), code_challenge_method: g("code_challenge_method"), state: g("state"), scope: g("scope"), resource: g("resource") }, "Invalid admin token.");
      }
      const codeId = crypto.randomUUID();
      const codeExpiresAt = Math.floor(Date.now() / 1000) + 300;
      const codeChallenge = g("code_challenge");
      const stored = await storeOAuthAuthorizationCode({
        codeId,
        clientId,
        redirectUri: redirect_uri,
        codeChallenge,
        expiresAt: new Date(codeExpiresAt * 1000).toISOString(),
      });
      if (!stored) {
        return new Response(JSON.stringify({ error: "temporarily_unavailable" }), { status: 503, headers: jhead });
      }
      const code = await signToken({
        typ: "code",
        jti: codeId,
        cid: clientId,
        cc: codeChallenge,
        ru: redirect_uri,
        exp: codeExpiresAt,
      });
      const sep = redirect_uri.includes("?") ? "&" : "?";
      const loc = `${redirect_uri}${sep}code=${encodeURIComponent(code)}${g("state") ? `&state=${encodeURIComponent(g("state"))}` : ""}`;
      return new Response(null, { status: 302, headers: { ...CORS, Location: loc } });
    }
  }

  // ---- Token endpoint ----
  if (sub === "/token" && req.method === "POST") {
    let params: Record<string, string> = {};
    const ct = req.headers.get("content-type") || "";
    if (ct.toLowerCase().includes("application/json")) {
      const parsed = await parseBoundedJson(req, 16 * 1024);
      if (!parsed.ok) {
        const status = parsed.reason === "too_large" ? 413 : 400;
        return new Response(JSON.stringify({ error: parsed.reason === "too_large" ? "request_too_large" : "invalid_request" }), { status, headers: jhead });
      }
      if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) {
        return new Response(JSON.stringify({ error: "invalid_request" }), { status: 400, headers: jhead });
      }
      for (const [key, value] of Object.entries(parsed.value as Record<string, unknown>)) {
        if (typeof value === "string") params[key] = value;
      }
    } else {
      const parsed = await parseBoundedFormData(req, 16 * 1024);
      if (!parsed.ok) {
        const status = parsed.reason === "too_large" ? 413 : 400;
        return new Response(JSON.stringify({ error: parsed.reason === "too_large" ? "request_too_large" : "invalid_request" }), { status, headers: jhead });
      }
      for (const [key, value] of parsed.value.entries()) {
        if (typeof value !== "string") return new Response(JSON.stringify({ error: "invalid_request" }), { status: 400, headers: jhead });
        params[key] = value;
      }
    }
    if (params.grant_type !== "authorization_code") return new Response(JSON.stringify({ error: "unsupported_grant_type" }), { status: 400, headers: jhead });
    const codePayload = await verifyToken(params.code || "");
    if (!codePayload || codePayload.typ !== "code") return new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400, headers: jhead });
    const registeredClient = await getRegisteredClient(params.client_id || "");
    if (!registeredClient || codePayload.cid !== params.client_id || !params.redirect_uri || codePayload.ru !== params.redirect_uri || !registeredClient.redirect_uris.includes(params.redirect_uri)) {
      return new Response(JSON.stringify({ error: "invalid_grant", error_description: "client_id or redirect_uri mismatch" }), { status: 400, headers: jhead });
    }
    if (
      typeof codePayload.jti !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(codePayload.jti) ||
      typeof codePayload.cc !== "string" ||
      !/^[A-Za-z0-9_-]{43}$/.test(codePayload.cc)
    ) {
      return new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400, headers: jhead });
    }
    if (!isValidPkceVerifier(params.code_verifier || "")) {
      return new Response(JSON.stringify({ error: "invalid_grant", error_description: "Invalid PKCE verifier" }), { status: 400, headers: jhead });
    }
    const challenge = await sha256b64url(params.code_verifier);
    if (challenge !== codePayload.cc) {
      return new Response(JSON.stringify({ error: "invalid_grant", error_description: "PKCE failed" }), { status: 400, headers: jhead });
    }
    const consumedChallenge = await consumeOAuthAuthorizationCode({
      codeId: codePayload.jti,
      clientId: params.client_id,
      redirectUri: params.redirect_uri,
    });
    if (!consumedChallenge || consumedChallenge !== codePayload.cc) {
      return new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400, headers: jhead });
    }
    const access = await signToken({
      typ: "access",
      cid: params.client_id,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 90,
    });
    return new Response(JSON.stringify({ access_token: access, token_type: "Bearer", expires_in: 60 * 60 * 24 * 90 }), { headers: jhead });
  }

  // ---- MCP JSON-RPC endpoint (requires auth) ----
  if (!(await isAuthorized(req, url))) {
    return new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401,
      headers: { ...jhead, "WWW-Authenticate": `Bearer resource_metadata="${ISSUER}/.well-known/oauth-protected-resource"` },
    });
  }
  if (req.method === "GET") return new Response("Method Not Allowed", { status: 405, headers: CORS });

  const parsedMessage = await parseBoundedJson(req, 1024 * 1024);
  if (!parsedMessage.ok) {
    if (parsedMessage.reason === "too_large") {
      return new Response(JSON.stringify({ error: "request_too_large" }), { status: 413, headers: jhead });
    }
    if (parsedMessage.reason === "read_error") {
      return new Response(JSON.stringify({ error: "invalid_request_body" }), { status: 400, headers: jhead });
    }
    return rpcError(null, -32700, "Parse error");
  }
  const msg = parsedMessage.value;
  const { id, method, params } = msg && typeof msg === "object" && !Array.isArray(msg)
    ? msg as Record<string, unknown>
    : {};

  if (method && method.startsWith("notifications/")) return new Response(null, { status: 202, headers: CORS });
  if (method === "initialize") {
    return new Response(JSON.stringify({ jsonrpc: "2.0", id, result: { protocolVersion: params?.protocolVersion || "2025-03-26", capabilities: { tools: {} }, serverInfo: { name: "naiimbsili-cms", version: "1.2.0" }, instructions: STYLE_GUIDE } }), { headers: { ...jhead, "Mcp-Session-Id": crypto.randomUUID() } });
  }
  if (method === "ping") return rpcResult(id, {});
  if (method === "tools/list") return rpcResult(id, { tools: TOOLS });
  if (method === "tools/call") {
    try {
      const out = await callTool(params?.name, params?.arguments);
      return rpcResult(id, { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] });
    } catch (err) {
      return rpcResult(id, { content: [{ type: "text", text: `Error: ${err instanceof Error ? err.message : String(err)}` }], isError: true });
    }
  }
  return rpcError(id ?? null, -32601, `Method not found: ${method}`);
});
