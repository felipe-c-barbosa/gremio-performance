import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import { getSiteUrl } from "./site";
import { createPageMetadata, DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_NAME } from "./seo";

const ENV_KEYS = ["NEXT_PUBLIC_SITE_URL", "URL", "DEPLOY_PRIME_URL"] as const;
const ORIGINAL_ENV: Record<string, string | undefined> = Object.fromEntries(
  ENV_KEYS.map((k) => [k, process.env[k]])
);

function restoreEnv() {
  for (const k of ENV_KEYS) {
    if (ORIGINAL_ENV[k] === undefined) delete process.env[k];
    else process.env[k] = ORIGINAL_ENV[k];
  }
}

describe("getSiteUrl", () => {
  afterEach(restoreEnv);

  it("prioritizes NEXT_PUBLIC_SITE_URL over Netlify URL and strips trailing slash", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://gremio.example.com/";
    process.env.URL = "https://gremio-performance.netlify.app";
    process.env.DEPLOY_PRIME_URL = "https://deploy-preview-1--gremio-performance.netlify.app";
    assert.equal(getSiteUrl(), "https://gremio.example.com");
  });

  it("falls back to Netlify URL then DEPLOY_PRIME_URL then localhost", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    process.env.URL = "https://gremio-performance.netlify.app/";
    assert.equal(getSiteUrl(), "https://gremio-performance.netlify.app");

    delete process.env.URL;
    process.env.DEPLOY_PRIME_URL = "https://preview.netlify.app/";
    assert.equal(getSiteUrl(), "https://preview.netlify.app");

    delete process.env.DEPLOY_PRIME_URL;
    assert.equal(getSiteUrl(), "http://localhost:3000");
  });
});

describe("createPageMetadata", () => {
  it("generates complete default OG/Twitter metadata when called without arguments", () => {
    const meta = createPageMetadata();
    assert.equal(meta.description, DEFAULT_DESCRIPTION);
    assert.equal(meta.alternates?.canonical, "/");
    assert.equal(meta.openGraph?.title, DEFAULT_TITLE);
    assert.equal(meta.openGraph?.siteName, SITE_NAME);
    assert.equal(meta.openGraph?.locale, "pt_BR");
    assert.equal(meta.openGraph?.url, "/");
    assert.equal(meta.twitter?.title, DEFAULT_TITLE);
  });

  it("generates route-specific OG/Twitter/canonical tags for new pages", () => {
    const meta = createPageMetadata({
      title: "Metodologia do Elo",
      description: "Como calculamos o rating Elo do Grêmio desde 2018.",
      path: "/metodologia",
      ogType: "article",
    });
    assert.equal(meta.title, "Metodologia do Elo");
    assert.equal(meta.alternates?.canonical, "/metodologia");
    assert.equal(meta.openGraph?.title, `Metodologia do Elo | ${SITE_NAME}`);
    assert.equal(meta.openGraph?.url, "/metodologia");
    assert.equal(meta.twitter?.title, `Metodologia do Elo | ${SITE_NAME}`);
  });
});
