import { describe, expect, it } from "vitest";
import { rebaseUrl } from "../src/util/rebase";

describe("rebaseUrl", () => {
  it("moves a link one folder deeper (tags/plugin → tags/plugin/index)", () => {
    expect(rebaseUrl("../notes/a", "tags/plugin", "tags/plugin/index")).toBe("../../notes/a");
    expect(rebaseUrl("./b", "tags/plugin", "tags/plugin/index")).toBe("../b");
    expect(rebaseUrl("./plugin/b", "tags/plugin", "tags/plugin/index")).toBe("./b");
  });

  it("moves a link one folder up (tags/solo/index → tags/solo)", () => {
    expect(rebaseUrl("../../notes/a", "tags/solo/index", "tags/solo")).toBe("../notes/a");
    expect(rebaseUrl("./x.png", "tags/solo/index", "tags/solo")).toBe("./solo/x.png");
  });

  it("keeps #anchors, queries and trailing slashes", () => {
    expect(rebaseUrl("../notes/a#h", "tags/plugin", "tags/plugin/index")).toBe("../../notes/a#h");
    expect(rebaseUrl("../folder/?q=1", "tags/plugin", "tags/plugin/index")).toBe(
      "../../folder/?q=1",
    );
  });

  it("leaves absolute URLs, root paths and same-page anchors alone", () => {
    for (const url of ["https://x.org/a", "mailto:a@b", "/static/x.png", "#h", "?q", ""]) {
      expect(rebaseUrl(url, "tags/plugin", "tags/plugin/index")).toBe(url);
    }
  });

  it("gives a normalized path, which stays inside a site under a base path", () => {
    const url = rebaseUrl("../../notes/a", "tags/solo/index", "tags/solo");
    expect(url).not.toMatch(/[^.]\/\.\./);
    expect(new URL(url, "https://x.org/garden/tags/solo").pathname).toBe("/garden/notes/a");
  });
});
