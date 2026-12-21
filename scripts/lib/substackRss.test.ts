import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  estimateReadingTimeMinutes,
  hasFeedContentChanged,
  parseSubstackRss,
  shouldFetchFeedInBuild,
  slugFromSubstackUrl,
} from "./substackRss";

const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:content="http://purl.org/rss/1.0/modules/content/" version="2.0">
  <channel>
    <title><![CDATA[Felipe Barbosa]]></title>
    <description><![CDATA[Gr&#234;mio sob o sol e &#224; sombra]]></description>
    <link>https://gremismo.substack.com</link>
    <item>
      <title><![CDATA[Post antigo]]></title>
      <description><![CDATA[Resumo antigo]]></description>
      <link>https://gremismo.substack.com/p/post-antigo</link>
      <dc:creator><![CDATA[Felipe Barbosa]]></dc:creator>
      <pubDate>Sun, 01 Nov 2026 12:00:00 GMT</pubDate>
      <content:encoded><![CDATA[<p>Texto curto.</p>]]></content:encoded>
    </item>
    <item>
      <title><![CDATA[Que 2027 seja um recomeço para o Grêmio]]></title>
      <description><![CDATA[Uma hist&#243;ria sobre como as fases do Gr&#234;mio me fizeram escrever sobre o clube]]></description>
      <link>https://gremismo.substack.com/p/que-2027-seja-um-recomeco-para-o</link>
      <dc:creator><![CDATA[Felipe Barbosa]]></dc:creator>
      <pubDate>Mon, 07 Dec 2026 02:29:56 GMT</pubDate>
      <content:encoded><![CDATA[<p>${"palavra ".repeat(420)}</p>]]></content:encoded>
    </item>
  </channel>
</rss>`;

describe("substackRss", () => {
  it("parses Substack RSS XML, decodes HTML entities, computes reading time, and sorts newest first", () => {
    const feed = parseSubstackRss(SAMPLE_XML, {
      updatedAt: "2026-12-07T03:00:00.000Z",
    });

    assert.equal(feed.publicationTitle, "Felipe Barbosa");
    assert.equal(feed.publicationDescription, "Grêmio sob o sol e à sombra");
    assert.equal(feed.posts.length, 2);

    const first = feed.posts[0]!;
    assert.equal(first.slug, "que-2027-seja-um-recomeco-para-o");
    assert.equal(first.title, "Que 2027 seja um recomeço para o Grêmio");
    assert.equal(
      first.description,
      "Uma história sobre como as fases do Grêmio me fizeram escrever sobre o clube"
    );
    assert.equal(first.author, "Felipe Barbosa");
    assert.equal(first.publishedAt, "2026-12-07T02:29:56.000Z");
    assert.equal(first.readingTimeMinutes, 2);

    assert.equal(feed.posts[1]!.slug, "post-antigo");
  });

  it("extracts slugs safely and computes minimum 1 minute reading time", () => {
    assert.equal(
      slugFromSubstackUrl("https://gremismo.substack.com/p/meu-post-2027?r=abc", "Fallback"),
      "meu-post-2027"
    );
    assert.equal(estimateReadingTimeMinutes("<p>Oi</p>"), 1);
  });

  it("detects feed content changes while ignoring updatedAt", () => {
    const a = parseSubstackRss(SAMPLE_XML, {
      updatedAt: "2026-12-07T03:00:00.000Z",
    });
    const b = parseSubstackRss(SAMPLE_XML, {
      updatedAt: "2026-12-08T03:00:00.000Z",
    });
    assert.equal(hasFeedContentChanged(a, b), false);
    assert.equal(hasFeedContentChanged(null, b), true);

    const modified = {
      ...b,
      posts: b.posts.slice(0, 1),
    };
    assert.equal(hasFeedContentChanged(a, modified), true);
  });

  it("rejects non-RSS HTML responses (e.g. challenge/error pages with HTTP 200)", () => {
    assert.throws(
      () => parseSubstackRss("<!doctype html><html><body>Just a moment...</body></html>"),
      /XML RSS inválido/
    );
  });

  it("fetches in build mode only on CI/Netlify unless explicitly overridden", () => {
    assert.equal(shouldFetchFeedInBuild({}).shouldFetch, false);
    assert.equal(shouldFetchFeedInBuild({ NETLIFY: "true" }).shouldFetch, true);
    assert.equal(shouldFetchFeedInBuild({ CI: "true" }).shouldFetch, true);
    assert.equal(
      shouldFetchFeedInBuild({ NETLIFY: "true", SUBSTACK_FEED_FETCH: "off" }).shouldFetch,
      false
    );
    assert.equal(
      shouldFetchFeedInBuild({ SUBSTACK_FEED_FETCH: "on" }).shouldFetch,
      true
    );
  });
});
