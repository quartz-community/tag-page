import { describe, expect, it } from "vitest";
import type { ProcessedContent } from "@quartz-community/types";
import { TagPage } from "../src/pageType";
import { resolveRelative } from "../src/util/path";
import { tagPageSlug } from "../src/util/tags";

function makeProcessedContent(
  slug: string,
  opts: { tags?: string[]; unlisted?: boolean } = {},
): ProcessedContent {
  const data: Record<string, unknown> = {
    slug,
    relativePath: `${slug}.md`,
    frontmatter: { title: slug, tags: opts.tags ?? [] },
  };
  if (opts.unlisted) data.unlisted = true;
  const vfile = { data } as unknown as ProcessedContent[1];
  return [{ type: "root", children: [] }, vfile];
}

function generate(
  plugin: ReturnType<typeof TagPage>,
  content: ProcessedContent[],
  virtualPages: ProcessedContent[] = [],
): { slug: string; title: string }[] {
  const generateFn = plugin.generate;
  if (!generateFn) throw new Error("TagPage.generate is undefined");
  const pages = generateFn({
    content,
    cfg: { locale: "en-US" } as never,
    ctx: { virtualPages } as never,
  });
  // `generate` may return a promise (types 1.2); TagPage's is synchronous
  if (pages instanceof Promise) throw new Error("TagPage.generate returned a promise");
  return pages.map((p) => ({ slug: String(p.slug), title: p.title }));
}

describe("TagPage pageType generate", () => {
  it("discovers tags from the pages of page types that ran before it (canvas text nodes)", () => {
    const virtualPages = generate(
      TagPage(),
      [makeProcessedContent("notes/a", { tags: ["public"] })],
      [
        makeProcessedContent("board.canvas", { tags: ["canvastag/nested"] }),
        makeProcessedContent("hidden.canvas", { tags: ["secret"], unlisted: true }),
      ],
    );
    const slugs = virtualPages.map((p) => p.slug);
    expect(slugs).toContain("tags/canvastag/index");
    expect(slugs).toContain("tags/canvastag/nested");
    expect(slugs).not.toContain("tags/secret");
  });

  it("discovers tags from listed pages", () => {
    const plugin = TagPage();
    const virtualPages = generate(plugin, [
      makeProcessedContent("notes/a", { tags: ["public", "alpha"] }),
      makeProcessedContent("notes/b", { tags: ["public"] }),
    ]);
    const slugs = virtualPages.map((p) => p.slug);
    expect(slugs).toContain("tags/public");
    expect(slugs).toContain("tags/alpha");
    expect(slugs).toContain("tags/index");
  });

  it("does NOT discover tags from unlisted pages", () => {
    const plugin = TagPage();
    const virtualPages = generate(plugin, [
      makeProcessedContent("notes/public", { tags: ["visible"] }),
      makeProcessedContent("notes/secret", { tags: ["hidden"], unlisted: true }),
    ]);
    const slugs = virtualPages.map((p) => p.slug);
    expect(slugs).toContain("tags/visible");
    expect(slugs).not.toContain("tags/hidden");
  });

  it("discovers tag only for listed pages even when the unlisted page shares a tag", () => {
    const plugin = TagPage();
    const virtualPages = generate(plugin, [
      makeProcessedContent("notes/a", { tags: ["shared"] }),
      makeProcessedContent("notes/b", { tags: ["shared"], unlisted: true }),
    ]);
    const slugs = virtualPages.map((p) => p.slug);
    expect(slugs).toContain("tags/shared");
  });

  it("ignores a tag that only exists on unlisted pages", () => {
    const plugin = TagPage();
    const virtualPages = generate(plugin, [
      makeProcessedContent("notes/public", { tags: ["listed"] }),
      makeProcessedContent("notes/secret", { tags: ["secret-only"], unlisted: true }),
    ]);
    const slugs = virtualPages.map((p) => p.slug);
    expect(slugs).toContain("tags/listed");
    expect(slugs).not.toContain("tags/secret-only");
  });

  it("emits tags with child tags as tags/<tag>/index (jackyzha0/quartz#2556)", () => {
    const plugin = TagPage();
    const slugs = generate(plugin, [
      makeProcessedContent("notes/a", { tags: ["kubernetes/k3s"] }),
      makeProcessedContent("notes/b", { tags: ["kubernetes/kubectl", "solo"] }),
    ]).map((p) => p.slug);
    expect(slugs).toContain("tags/kubernetes/index");
    expect(slugs).not.toContain("tags/kubernetes");
    expect(slugs).toContain("tags/kubernetes/k3s");
    expect(slugs).toContain("tags/kubernetes/kubectl");
    expect(slugs).toContain("tags/solo");
    expect(slugs).toContain("tags/index");
  });

  it("skips tags that have a user-authored page at either slug", () => {
    const plugin = TagPage();
    const slugs = generate(plugin, [
      makeProcessedContent("notes/a", { tags: ["parent/child", "leaf"] }),
      makeProcessedContent("tags/parent/index"),
      makeProcessedContent("tags/leaf"),
    ]).map((p) => p.slug);
    expect(slugs).not.toContain("tags/parent/index");
    expect(slugs).not.toContain("tags/parent");
    expect(slugs).not.toContain("tags/leaf");
    expect(slugs).toContain("tags/parent/child");
  });
});

describe("TagPage pageType generate without earlier page types", () => {
  const content = [
    makeProcessedContent("notes/a", { tags: ["alpha", "beta/gamma"] }),
    makeProcessedContent("notes/b", { tags: ["alpha"] }),
  ];
  const expected = [
    { slug: "tags/alpha", title: "alpha" },
    { slug: "tags/beta/index", title: "beta" },
    { slug: "tags/beta/gamma", title: "beta/gamma" },
    { slug: "tags/index", title: "Tag Index" },
  ];

  function generateWithCtx(ctx: unknown) {
    const pages = TagPage().generate!({
      content,
      cfg: { locale: "en-US" } as never,
      ctx: ctx as never,
    });
    if (pages instanceof Promise) throw new Error("TagPage.generate returned a promise");
    return pages.map((p) => ({ slug: String(p.slug), title: p.title }));
  }

  it("generates the content-only tag pages when ctx has no virtualPages", () => {
    expect(generateWithCtx({})).toEqual(expected);
    expect(generate(TagPage(), content)).toEqual(expected);
  });

  it("does not throw when ctx itself is undefined", () => {
    expect(generateWithCtx(undefined)).toEqual(expected);
  });
});

describe("TagPage pageType generate with a tag on a note and a canvas", () => {
  it("emits exactly one page for the shared tag", () => {
    const slugs = generate(
      TagPage(),
      [makeProcessedContent("notes/a", { tags: ["shared"] })],
      [makeProcessedContent("board.canvas", { tags: ["shared"] })],
    ).map((p) => p.slug);
    expect(slugs.filter((s) => s === "tags/shared")).toHaveLength(1);
    expect(slugs).toEqual(["tags/shared", "tags/index"]);
  });
});

describe("tagPageSlug", () => {
  const all = ["a", "a/b", "a/b/c", "ab", "index"];
  it("uses a directory index only for tags with children", () => {
    expect(tagPageSlug("a", all)).toBe("tags/a/index");
    expect(tagPageSlug("a/b", all)).toBe("tags/a/b/index");
    expect(tagPageSlug("a/b/c", all)).toBe("tags/a/b/c");
    expect(tagPageSlug("ab", all)).toBe("tags/ab");
    expect(tagPageSlug("index", all)).toBe("tags/index");
  });
  it("links to parent tags with a trailing slash", () => {
    expect(resolveRelative("tags/index" as never, tagPageSlug("a", all) as never)).toBe(
      "../tags/a/",
    );
    expect(resolveRelative("tags/index" as never, tagPageSlug("ab", all) as never)).toBe(
      "../tags/ab",
    );
  });
});

describe("tag notes: the text of a tag's page from content/tags/", () => {
  type Page = { slug: string; title: string; data: Record<string, unknown> };
  const note = (slug: string, title: string, href = "../notes/a"): ProcessedContent => [
    {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "p",
          properties: {},
          children: [
            { type: "element", tagName: "a", properties: { href }, children: [] },
            { type: "text", value: `About ${title}` },
          ],
        },
      ],
    },
    {
      data: {
        slug,
        relativePath: `${slug}.md`,
        frontmatter: { title, tags: ["meta"], aliases: ["x"], cssclasses: ["wide"] },
        description: `About ${title}`,
      },
    } as unknown as ProcessedContent[1],
  ];
  const pages = (content: ProcessedContent[]) => {
    const result = TagPage().generate!({
      content,
      cfg: { locale: "en-US" } as never,
      ctx: { virtualPages: [] } as never,
    }) as Page[];
    return new Map(result.map((p) => [String(p.slug), p]));
  };
  const tagged = makeProcessedContent("notes/a", { tags: ["plugin/b", "solo"] });

  it("leaves a note at the page's own address to be that page (tags/<leaf>.md)", () => {
    const result = pages([tagged, note("tags/plugin/b", "About b")]);
    expect(result.has("tags/plugin/b")).toBe(false);
  });

  it("gives a tag with child tags the text of tags/<tag>.md, at tags/<tag>/index", () => {
    const page = pages([tagged, note("tags/plugin", "About plugin")]).get("tags/plugin/index")!;
    expect(page.title).toBe("About plugin");
    expect(page.data.description).toBe("About About plugin");
    const tree = page.data.tagNoteTree as { children: { children: { properties: object }[] }[] };
    // the link is rebased from tags/plugin to tags/plugin/index: one folder deeper
    expect(tree.children[0]!.children[0]!.properties).toEqual({ href: "../../notes/a" });
  });

  it("gives a tag without child tags the text of tags/<tag>/index.md, at tags/<tag>", () => {
    const page = pages([tagged, note("tags/solo/index", "About solo", "../../notes/a")]).get(
      "tags/solo",
    )!;
    expect(page.title).toBe("About solo");
    const tree = page.data.tagNoteTree as { children: { children: { properties: object }[] }[] };
    expect(tree.children[0]!.children[0]!.properties).toEqual({ href: "../notes/a" });
  });

  it("takes only the title and cssclasses of the note's frontmatter, not its tags or aliases", () => {
    const page = pages([tagged, note("tags/plugin", "About plugin")]).get("tags/plugin/index")!;
    expect(page.data.frontmatter).toEqual({ title: "About plugin", cssclasses: ["wide"] });
  });

  it("passes on the note's table of contents", () => {
    const n = note("tags/plugin", "About plugin");
    const toc = [{ depth: 1, text: "First", slug: "first" }];
    Object.assign(n[1].data, { toc, collapseToc: true });
    const page = pages([tagged, n]).get("tags/plugin/index")!;
    expect(page.data.toc).toEqual(toc);
    expect(page.data.collapseToc).toBe(true);
    // still not the note's tags or aliases
    expect(page.data.frontmatter).toEqual({ title: "About plugin", cssclasses: ["wide"] });
  });

  it("doesn't change the note it reads", () => {
    const n = note("tags/plugin", "About plugin");
    pages([tagged, n]);
    const link = (n[0] as { children: { children: { properties: object }[] }[] }).children[0]!
      .children[0]!;
    expect(link.properties).toEqual({ href: "../notes/a" });
  });

  it("titles tags without a note as before", () => {
    const result = pages([tagged]);
    expect(result.get("tags/plugin/index")?.title).toBe("plugin");
    expect(result.get("tags/solo")?.data).toEqual({});
  });
});
