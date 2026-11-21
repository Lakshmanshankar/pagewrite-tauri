/**
 * Normalizes a path string to use forward slashes and eliminates redundant dots/separators.
 */
export function normalizePath(path: string): string {
  if (!path) return "";
  const replaced = path.replace(/\\/g, "/");
  const segments = replaced.split("/").filter(Boolean);
  const resolved: string[] = [];

  for (const seg of segments) {
    if (seg === ".") continue;
    if (seg === "..") {
      resolved.pop();
    } else {
      resolved.push(seg);
    }
  }

  const prefix = replaced.startsWith("/") ? "/" : "";
  return prefix + resolved.join("/");
}

/**
 * Checks whether a target path is safely contained within a root path.
 */
export function isPathInside(targetPath: string, rootPath: string): boolean {
  const normTarget = normalizePath(targetPath);
  const normRoot = normalizePath(rootPath);

  if (normTarget === normRoot) return true;
  const withTrailingSlash = normRoot.endsWith("/") ? normRoot : `${normRoot}/`;
  return normTarget.startsWith(withTrailingSlash);
}

/**
 * Extracts the file extension (excluding the dot).
 */
export function getExtension(path: string): string {
  const norm = normalizePath(path);
  const lastSlash = norm.lastIndexOf("/");
  const fileName = lastSlash === -1 ? norm : norm.slice(lastSlash + 1);
  const dotIndex = fileName.lastIndexOf(".");
  if (dotIndex <= 0) return "";
  return fileName.slice(dotIndex + 1).toLowerCase();
}

/**
 * Gets the base name of a file or directory.
 */
export function getBaseName(path: string): string {
  const norm = normalizePath(path);
  const lastSlash = norm.lastIndexOf("/");
  return lastSlash === -1 ? norm : norm.slice(lastSlash + 1);
}

/**
 * Converts a title to a URL/filename-friendly slug.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
