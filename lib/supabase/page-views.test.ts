import { describe, expect, it } from "vitest";

import { isVisit } from "./page-views";

const SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

function visit(headers: Record<string, string>) {
  return isVisit(new Headers(headers));
}

describe("isVisit", () => {
  it("counts a person opening the page", () => {
    expect(visit({ "user-agent": SAFARI })).toBe(true);
  });

  it("skips link previews and crawlers", () => {
    for (const ua of [
      "WhatsApp/2.23.20.0",
      "facebookexternalhit/1.1",
      "Twitterbot/1.0",
      "TelegramBot (like TwitterBot)",
      "Mozilla/5.0 (compatible; Googlebot/2.1)",
      "Mozilla/5.0 HeadlessChrome/140.0",
      "curl/8.7.1",
      "",
    ]) {
      expect(visit({ "user-agent": ua }), ua).toBe(false);
    }
  });

  it("skips prefetches", () => {
    expect(visit({ "user-agent": SAFARI, "sec-purpose": "prefetch" })).toBe(
      false,
    );
    expect(visit({ "user-agent": SAFARI, "next-router-prefetch": "1" })).toBe(
      false,
    );
  });
});
