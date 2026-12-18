import type {
  QuartzPageTypePlugin,
  PageMatcher,
  FullSlug,
  VirtualPage,
  ProcessedContent,
} from "@quartz-community/types";
import TagContentComponent from "./components/TagContent";
import { i18n } from "./i18n";
import type { Root } from "hast";
import { getAllSegmentPrefixes, joinSegments } from "./util/path";
import { tagPageSlug } from "./util/tags";
import { rebaseTree } from "./util/rebase";
import type { SortFn } from "./components/PageList";

export interface TagPageOptions {
  sort?: SortFn;
  numPages?: number;
  /** Show "Tag: " prefix before tag name in generated titles. Default: false */
  prefixTags?: boolean;
}

const tagMatcher: PageMatcher = ({ slug }) => {
  return slug.startsWith("tags/") || slug === "tags";
};

export const TagPage: QuartzPageTypePlugin<TagPageOptions> = (opts) => ({
  name: "TagPage",
  priority: 10,
  match: tagMatcher,
  generate({ content, cfg, ctx }) {
    // Pages of the page types that ran before this one (Quartz runs them by priority, tag pages
    // last) have tags too, e.g. a canvas's text nodes' `#tags` (canvas-page): their tags get
    // pages as well, which list them (the listing sees every page).
    const earlierPages =
      (ctx as { virtualPages?: ProcessedContent[] } | undefined)?.virtualPages ?? [];
    const allFiles = [...content, ...earlierPages]
      .map((c) => c[1].data)
      .filter((d) => (d as { unlisted?: unknown } | undefined)?.unlisted !== true);
    const locale = (cfg as { locale?: string } | undefined)?.locale ?? "en-US";

    const tags: Set<string> = new Set(
      (allFiles as { frontmatter?: { tags?: string[] } }[])
        .flatMap((data) => data.frontmatter?.tags ?? [])
        .flatMap(getAllSegmentPrefixes),
    );

    tags.add("index");

    // Notes under `tags/` hold the text of a tag's page: `tags/<tag>.md`, or `tags/<tag>/index.md`
    // (as for folders), for the tag `<tag>`
    const tagNotes = new Map<string, ProcessedContent>();
    for (const item of content) {
      const slug = (item[1].data as { slug?: string } | undefined)?.slug;
      if (slug && slug.startsWith("tags/")) tagNotes.set(slug, item);
    }

    const virtualPages: VirtualPage[] = [];
    for (const tag of tags) {
      const slug = tagPageSlug(tag, tags) as unknown as FullSlug;
      // a note at the page's own address is that page: this page type renders it (`match`)
      if (tagNotes.has(slug)) continue;

      const defaultTitle =
        tag === "index"
          ? i18n(locale).pages.tagContent.tagIndex
          : opts?.prefixTags
            ? `${i18n(locale).pages.tagContent.tag}: ${tag}`
            : tag;

      // A note at the tag's other address (`tags/<tag>.md` for a tag with child tags, whose page
      // is `tags/<tag>/index`; `tags/<tag>/index.md` for one without) gives the page its text,
      // title and frontmatter. The note's own page stays too: links that name it still work.
      const note =
        tag === "index"
          ? undefined
          : (tagNotes.get(joinSegments("tags", tag)) ??
            tagNotes.get(joinSegments("tags", tag, "index")));
      virtualPages.push(
        note ? tagNotePage(slug, note, defaultTitle) : { slug, title: defaultTitle, data: {} },
      );
    }

    return virtualPages;
  },
  layout: "tag",
  // Quartz calls body(undefined): pass this plugin's options through, or numPages and sort
  // never reach the tag listing
  body: () => TagContentComponent(opts),
});

/**
 * The page of a tag at `slug` with the text of `note`, a note at the tag's other address: its
 * rendered content (links rebased from the note's address to the page's), title, `cssclasses`,
 * description and table of contents.
 */
function tagNotePage(slug: FullSlug, note: ProcessedContent, defaultTitle: string): VirtualPage {
  const [tree, file] = note;
  const data = file.data as {
    slug?: string;
    frontmatter?: { title?: unknown } & Record<string, unknown>;
    description?: string;
  };
  const noteSlug = (data.slug ?? slug) as FullSlug;
  const rebased = rebaseTree(tree as unknown as Root, noteSlug, slug);
  const title = typeof data.frontmatter?.title === "string" ? data.frontmatter.title : defaultTitle;
  // only what the page shows: the note's tags or aliases would list or redirect the page as well
  const cssclasses = Array.isArray(data.frontmatter?.cssclasses)
    ? (data.frontmatter.cssclasses as unknown[]).filter((c): c is string => typeof c === "string")
    : undefined;
  return {
    slug,
    title,
    data: {
      frontmatter: { title, ...(cssclasses !== undefined ? { cssclasses } : {}) },
      ...(data.description !== undefined ? { description: data.description } : {}),
      // the note's table of contents, for the table-of-contents component (its anchors are the
      // ids of the note's headings, which the page keeps)
      ...Object.fromEntries(
        (["toc", "collapseToc"] as const)
          .filter((key) => (data as Record<string, unknown>)[key] !== undefined)
          .map((key) => [key, (data as Record<string, unknown>)[key]]),
      ),
      tagNoteTree: rebased,
    },
  };
}
