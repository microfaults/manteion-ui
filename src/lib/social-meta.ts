/**
 * Open Graph and Twitter card tags for the public demo, injected into
 * index.html by `vite.config.ts`. Only a mock build that knows its own
 * address (`VITE_SITE_URL`) gets them: the tags need absolute URLs, and an
 * operator build has no public page to preview. The image is
 * `public/og-image.png`, a 1200 × 630 capture of the landing page.
 *
 * Kept free of `@/` imports and of Vite itself, so the config can import it
 * and a unit test can pin it.
 */

export interface SocialTag {
  tag: "meta";
  attrs: Record<string, string>;
  injectTo: "head";
}

export const SOCIAL_TITLE = "Manteion: fault-injection experiments for microservices";
/** The landing hero's lead, verbatim. */
export const SOCIAL_DESCRIPTION =
  "Manteion is the control plane of faults-lab. It injects a fault into one service of a running microservice application, keeps identical load arriving, and compares what each phase measured.";
export const SOCIAL_IMAGE_ALT =
  "The Manteion landing page: Change one thing. Hold the traffic. Measure what moved.";

export function socialMetaTags(env: Record<string, string | undefined>): SocialTag[] {
  const site = env.VITE_SITE_URL?.replace(/\/+$/, "");
  if (env.VITE_USE_MOCK !== "true" || !site) return [];
  const property = (p: string, content: string): SocialTag => ({
    tag: "meta",
    attrs: { property: p, content },
    injectTo: "head",
  });
  const name = (n: string, content: string): SocialTag => ({
    tag: "meta",
    attrs: { name: n, content },
    injectTo: "head",
  });
  const image = `${site}/og-image.png`;
  return [
    property("og:type", "website"),
    property("og:site_name", "Manteion"),
    property("og:title", SOCIAL_TITLE),
    property("og:description", SOCIAL_DESCRIPTION),
    property("og:url", `${site}/`),
    property("og:image", image),
    property("og:image:width", "1200"),
    property("og:image:height", "630"),
    property("og:image:type", "image/png"),
    property("og:image:alt", SOCIAL_IMAGE_ALT),
    name("twitter:card", "summary_large_image"),
    name("twitter:title", SOCIAL_TITLE),
    name("twitter:description", SOCIAL_DESCRIPTION),
    name("twitter:image", image),
    name("twitter:image:alt", SOCIAL_IMAGE_ALT),
  ];
}
