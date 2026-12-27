import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { loadDashboardBundle } from "../data";

const LOCAL_DATA_DIR = path.resolve(process.cwd(), "public", "data");

function readLocalJson(filename: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(LOCAL_DATA_DIR, filename), "utf-8"));
}

describe("loadDashboardBundle", () => {
  it("loads live data branch when baseUrl responds with valid JSON", async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      const filename = url.split("/").pop() ?? "";
      return new Response(JSON.stringify(readLocalJson(filename)), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    const bundle = await loadDashboardBundle({
      baseUrl: "https://raw.githubusercontent.com/example/repo/data/marts",
      fetcher: mockFetch,
      localDir: LOCAL_DATA_DIR,
    });

    expect(bundle.servingMeta.mode).toBe("live_data_branch");
    expect(bundle.servingMeta.fallbackReason).toBeNull();
    expect(bundle.overview.cities).toHaveLength(15);
  });

  it("falls back to bundled snapshot when remote data branch returns 503", async () => {
    const failingFetch: typeof fetch = async () =>
      new Response("Service Unavailable", { status: 503 });

    const bundle = await loadDashboardBundle({
      baseUrl: "https://raw.githubusercontent.com/example/repo/data/marts",
      fetcher: failingFetch,
      localDir: LOCAL_DATA_DIR,
    });

    expect(bundle.servingMeta.mode).toBe("bundled_snapshot");
    expect(bundle.servingMeta.fallbackReason).toContain("503");
    expect(bundle.overview.cities).toHaveLength(15);
  });

  it("falls back to bundled snapshot when remote returns malformed payload", async () => {
    const malformedFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ broken: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });

    const bundle = await loadDashboardBundle({
      baseUrl: "https://raw.githubusercontent.com/example/repo/data/marts",
      fetcher: malformedFetch,
      localDir: LOCAL_DATA_DIR,
    });

    expect(bundle.servingMeta.mode).toBe("bundled_snapshot");
    expect(bundle.servingMeta.fallbackReason).toBeTruthy();
    expect(bundle.overview.cities).toHaveLength(15);
  });

  it("loads bundled snapshot with 15 cities and zero em dashes", async () => {
    const bundle = await loadDashboardBundle({ localDir: LOCAL_DATA_DIR });
    expect(bundle.servingMeta.mode).toBe("bundled_snapshot");
    expect(bundle.overview.cities).toHaveLength(15);
    expect(bundle.pipelineStatus.city_count).toBe(15);
    expect(JSON.stringify(bundle.executiveBrief)).not.toContain("—");
  });

  it("falls back when remote cities array contains malformed element fields and passes AbortSignal", async () => {
    let sawSignal = false;
    const driftedFetch: typeof fetch = async (input, init) => {
      if (init?.signal) sawSignal = true;
      const url = String(input);
      const filename = url.split("/").pop() ?? "";
      const payload = readLocalJson(filename) as Record<string, unknown>;
      if (filename === "overview.json") {
        return new Response(
          JSON.stringify({ ...payload, cities: [{ city_id: "broken" }] }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    const bundle = await loadDashboardBundle({
      baseUrl: "https://raw.githubusercontent.com/example/repo/data/marts",
      fetcher: driftedFetch,
      localDir: LOCAL_DATA_DIR,
    });

    expect(sawSignal).toBe(true);
    expect(bundle.servingMeta.mode).toBe("bundled_snapshot");
    expect(bundle.overview.cities).toHaveLength(15);
  });
});
