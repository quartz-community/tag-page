import type { Element, Root, RootContent } from "hast";

const ABSOLUTE = /^(?:[a-z][a-z\d+.-]*:|\/|#|\?)/i;

/** The folder of a slug, as segments: `tags/plugin` → `["tags"]`, `tags/a/index` → `["tags", "a"]`. */
function folderOf(slug: string): string[] {
  return slug.split("/").slice(0, -1).filter(Boolean);
}

/**
 * A relative `href`/`src` written on the page at `from`, rewritten for the page at `to` so it
 * still points to the same place. Absolute URLs, root paths, `#anchors` and `?queries` stay as
 * they are. The result is normalized (no `x/..`), so it also holds under a base path.
 */
export function rebaseUrl(url: string, from: string, to: string): string {
  if (url === "" || ABSOLUTE.test(url)) return url;
  const cut = url.search(/[?#]/);
  const path = cut === -1 ? url : url.slice(0, cut);
  const rest = cut === -1 ? "" : url.slice(cut);

  const target = folderOf(from);
  const parts = path.split("/");
  for (const [i, part] of parts.entries()) {
    if (part === "..") target.pop();
    else if (part !== "." && (part !== "" || i === parts.length - 1)) target.push(part);
  }
  const trailingSlash = target[target.length - 1] === "";
  if (trailingSlash) target.pop();

  const base = folderOf(to);
  let common = 0;
  while (common < base.length && common < target.length && base[common] === target[common]) {
    common++;
  }
  const up = base.length - common;
  const down = target.slice(common).join("/");
  const relative =
    (up === 0 ? "./" : "../".repeat(up)) + down + (trailingSlash && down !== "" ? "/" : "");
  return relative + rest;
}

/** A copy of `root` with every relative `href` and `src` rebased from `from` to `to`. */
export function rebaseTree(root: Root, from: string, to: string): Root {
  const visit = <T extends Root | RootContent>(node: T): T => {
    const copy = { ...node } as T;
    if (copy.type === "element") {
      const el = copy as unknown as Element;
      el.properties = { ...el.properties };
      for (const attr of ["href", "src"] as const) {
        const value = el.properties[attr];
        if (typeof value === "string") el.properties[attr] = rebaseUrl(value, from, to);
      }
    }
    if ("children" in copy && Array.isArray(copy.children)) {
      (copy as { children: RootContent[] }).children = (copy.children as RootContent[]).map(
        (child) => visit(child),
      );
    }
    return copy;
  };
  return visit(root);
}
