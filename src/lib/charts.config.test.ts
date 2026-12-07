import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildEmbedPath,
  buildIframeSnippet,
  CHART_SLUGS,
  getChartDefinition,
  parseEmbedSearchParams,
  resolveRangesFromViewMode,
} from "./charts.config";
import { COMPARISON_YEARS } from "./data";

describe("charts.config", () => {
  it("exposes definitions for all 7 chart slugs", () => {
    assert.equal(CHART_SLUGS.length, 7);
    for (const slug of CHART_SLUGS) {
      const def = getChartDefinition(slug);
      assert.ok(def, `Missing definition for ${slug}`);
      assert.equal(def.slug, slug);
    }
    assert.equal(getChartDefinition("unknown"), null);
  });

  it("serializes and parses embed query params accurately", () => {
    const hidden = new Set<number>(
      COMPARISON_YEARS.filter((y) => y !== 2027 && y !== 2026 && y !== 2023)
    );
    const path = buildEmbedPath("pontos", {
      viewMode: "second-half",
      zoomXAxis: true,
      hiddenYears: hidden,
    });
    assert.equal(path, "/embed/pontos?recorte=second-half&anos=2027%2C2026%2C2023");

    const qs = new URLSearchParams(path.split("?")[1]);
    const parsed = parseEmbedSearchParams(qs, false);
    assert.equal(parsed.viewMode, "second-half");
    assert.equal(parsed.zoomXAxis, true);
    assert.equal(parsed.hiddenYears.has(2023), false);
    assert.equal(parsed.hiddenYears.has(2021), true);
  });

  it("omits default params for clean URLs and handles invalid params safely", () => {
    const clean = buildEmbedPath("elo", {
      viewMode: "full",
      zoomXAxis: false,
      hiddenYears: new Set(),
    });
    assert.equal(clean, "/embed/elo");

    const parsed = parseEmbedSearchParams(
      new URLSearchParams("recorte=invalid&anos=1999,abc&zoom=0"),
      false
    );
    assert.equal(parsed.viewMode, "full");
    assert.equal(parsed.zoomXAxis, false);
    assert.equal(parsed.hiddenYears.size, 0);
  });

  it("resolves ranges for 2nd half and builds valid iframe snippet", () => {
    const { compareRange, chartRange } = resolveRangesFromViewMode(
      "second-half",
      true,
      0
    );
    assert.deepEqual(compareRange, { start: 20, end: 38 });
    assert.deepEqual(chartRange, { start: 20, end: 38 });

    const def = getChartDefinition("elo")!;
    const snippet = buildIframeSnippet(
      "https://gremio-performance.netlify.app/embed/elo",
      def,
      520
    );
    assert.ok(snippet.includes('src="https://gremio-performance.netlify.app/embed/elo"'));
    assert.ok(snippet.includes('height="520"'));
    assert.ok(snippet.includes('loading="lazy"'));
  });
});
