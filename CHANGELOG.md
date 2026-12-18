# Changelog

## 1.1.1

### Patch Changes

- 33fad99: A tag page that takes its text from a note in content/tags/ shows that note's table of contents (with Quartz 5.6, whose default layout keeps the right sidebar on tag pages).

## 1.1.0

### Minor Changes

- 7643a55: A note at `content/tags/<tag>.md` gives the page of `#<tag>` its text, title and `cssclasses`, also for a tag with child tags, whose page is `tags/<tag>/index`: that page used to be missing (the note's own page sat next to the `tags/<tag>/` folder, which static hosts that serve folders first can't reach). A note at `tags/<tag>/index.md` works the same way for a tag without child tags. Links in the note's text are rebased to the page's address. The tag index links each tag to that page.

## 1.0.7

### Patch Changes

- bda630e: - Tags of pages from page types that run before tag pages (a canvas's text nodes' `#tags`, canvas-page 1.1.2+) get tag pages; their links were 404s.
  - On the tag index, each tag's pages are `h3` headings under the tag's `h2` (they were `h2`, the tag's level); they look the same.

## 1.0.6

### Patch Changes

- 41b968e: Page list entries are `h2` headings under the page's `h1`; they were `h3`, which skipped a level for screen readers. They keep the `h3` size, so lists look the same. Dates are at 80% opacity instead of 60%, the lowest that keeps 4.5:1 contrast (WCAG AA) in light and dark mode.

## 1.0.5

### Patch Changes

- 56dd9d8: The manifest declares the `prefixTags` option (default `false`), so option checks and Quartz Syncer know it.

## 1.0.4

### Patch Changes

- 4487502: The `numPages` and `sort` options take effect. Quartz builds a page type's body with `body(undefined)`, and the tag listing was passed in directly, so it never received the plugin's options and always used its defaults.

## 1.0.3

### Patch Changes

- 046168d: Uses Quartz's own `preact` instead of bundling a second copy (`noExternal` in the build overrode the externals). Components now share one Preact instance with Quartz and other plugins, so hooks and context work across them, and the bundle is smaller.

## 1.0.2

### Patch Changes

- 9c6c593: Bundles `@quartz-community/utils` 1.1.0: a short wikilink to an Obsidian folder note (`[[Topic]]` for `Topic/Topic.md`) reaches the folder page, and anchors to headings use the same slug as heading ids. `github-slugger` is no longer a dependency of this plugin.

## 1.0.1

### Patch Changes

- 6977c9a: On the tag index, a tag with child tags and a hand-written `tags/<tag>.md` page links to that page instead of the virtual `tags/<tag>/` page it replaces, which was never emitted (a broken link).
- d1bec5e: Tags that have child tags (e.g. `kubernetes` with `kubernetes/k3s`) are now emitted as `tags/<tag>/index.html` instead of `tags/<tag>.html`, so the parent tag page is reachable on static hosts that resolve the `tags/<tag>/` directory first (jackyzha0/quartz#2556). Leaf tag URLs are unchanged.

## 1.0.0

### Major Changes

- Stable 1.0 release. All `@quartz-community/*` dependencies now use `^1.0.0` ranges.

  Pre-1.0 caret ranges pinned the minor version (`^0.2.1` means `>=0.2.1 <0.3.0`), so
  published fixes to shared packages could never be resolved by dependents. Moving the
  ecosystem to 1.0 makes caret ranges behave conventionally.

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Respect the `file.data.unlisted` convention in tag discovery (virtual tag page generation) and tag listings (`TagContent.tsx`). Unlisted pages are never used to discover tags and never appear in any tag listing. A tag that exists only on unlisted pages will not cause a tag page to be generated.
- Unit tests for tag discovery covering the unlisted-filter behavior.

- Initial Quartz community plugin template.
