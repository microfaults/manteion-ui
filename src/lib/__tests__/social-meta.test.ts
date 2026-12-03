import { SOCIAL_DESCRIPTION, socialMetaTags } from "@/lib/social-meta";
import { describe, expect, it } from "vitest";

const attr = (tags: ReturnType<typeof socialMetaTags>, key: string) =>
  tags.find((t) => t.attrs.property === key || t.attrs.name === key)?.attrs.content;

describe("socialMetaTags (C1)", () => {
  it("gives a mock build with VITE_SITE_URL the 15 Open Graph and Twitter tags", () => {
    const tags = socialMetaTags({
      VITE_USE_MOCK: "true",
      VITE_SITE_URL: "https://manteion.pages.dev/",
    });
    expect(tags).toHaveLength(15);
    expect(tags.every((t) => t.tag === "meta" && t.injectTo === "head")).toBe(true);
    expect(attr(tags, "og:url")).toBe("https://manteion.pages.dev/");
    expect(attr(tags, "og:image")).toBe("https://manteion.pages.dev/og-image.png");
    expect(attr(tags, "twitter:image")).toBe("https://manteion.pages.dev/og-image.png");
    expect(attr(tags, "og:image:width")).toBe("1200");
    expect(attr(tags, "og:image:height")).toBe("630");
    expect(attr(tags, "twitter:card")).toBe("summary_large_image");
    expect(attr(tags, "og:description")).toBe(SOCIAL_DESCRIPTION);
  });

  it("gives operator builds none", () => {
    expect(socialMetaTags({ VITE_SITE_URL: "https://manteion.pages.dev" })).toEqual([]);
    expect(
      socialMetaTags({ VITE_USE_MOCK: "false", VITE_SITE_URL: "https://manteion.pages.dev" }),
    ).toEqual([]);
  });

  it("gives a mock build without VITE_SITE_URL none", () => {
    expect(socialMetaTags({ VITE_USE_MOCK: "true" })).toEqual([]);
    expect(socialMetaTags({ VITE_USE_MOCK: "true", VITE_SITE_URL: "" })).toEqual([]);
  });
});
