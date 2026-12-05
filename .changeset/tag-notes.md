---
"@quartz-community/tag-page": minor
---

A note at `content/tags/<tag>.md` gives the page of `#<tag>` its text, title and `cssclasses`, also for a tag with child tags, whose page is `tags/<tag>/index`: that page used to be missing (the note's own page sat next to the `tags/<tag>/` folder, which static hosts that serve folders first can't reach). A note at `tags/<tag>/index.md` works the same way for a tag without child tags. Links in the note's text are rebased to the page's address. The tag index links each tag to that page.
