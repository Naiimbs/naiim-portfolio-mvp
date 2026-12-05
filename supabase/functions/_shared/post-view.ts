export function isValidPublicBlogSlug(value: unknown): value is string {
  return typeof value === "string"
    && value.length > 0
    && value.length <= 200
    && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}
