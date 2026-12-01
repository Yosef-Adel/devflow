import { describe, it, expect } from "vitest";
import ContextExtractor from "../contextExtractor";

const extractor = new ContextExtractor();

describe("ContextExtractor.inferDomainFromTitle (no tab URL, e.g. Windows)", () => {
  it.each([
    ["Google Chrome", "Never Gonna Give You Up - YouTube - Google Chrome", "youtube.com"],
    ["Microsoft Edge", "Pull requests · owner/repo · GitHub - Personal - Microsoft\u200B Edge", "github.com"],
    ["Microsoft Edge", "How to sort an array - Stack Overflow and 3 more pages - Work - Microsoft\u200B Edge", "stackoverflow.com"],
    ["Firefox", "Inbox (3) - me@gmail.com - Gmail \u2014 Mozilla Firefox", "mail.google.com"],
    ["Brave Browser", "localhost:3000/dashboard - Brave", "localhost"],
    ["Google Chrome", "Docs | vitest.dev - Google Chrome", "vitest.dev"],
    ["Google Chrome", "Home / X - Google Chrome", "x.com"],
  ])("%s: %s -> %s", (app, title, expected) => {
    expect(extractor.inferDomainFromTitle(app, title)).toBe(expected);
  });

  it("returns null for non-browser apps", () => {
    expect(extractor.inferDomainFromTitle("Windows Search", "Stack Overflow - YouTube")).toBeNull();
    expect(extractor.inferDomainFromTitle("Code", "index.ts - devflow - Visual Studio Code")).toBeNull();
  });

  it("does not treat filenames or unknown pages as domains", () => {
    expect(extractor.inferDomainFromTitle("Google Chrome", "README.md - Google Chrome")).toBeNull();
    expect(extractor.inferDomainFromTitle("Google Chrome", "New Tab - Google Chrome")).toBeNull();
  });

  it("populates domain in extract() when no URL is given", () => {
    const ctx = extractor.extract("Google Chrome", "Video - YouTube - Google Chrome", null);
    expect(ctx.domain).toBe("youtube.com");
    expect(ctx.browser?.domain).toBe("youtube.com");
  });

  it("prefers the real URL when available", () => {
    const ctx = extractor.extract("Google Chrome", "Video - YouTube", "https://www.example.com/x");
    expect(ctx.domain).toBe("example.com");
  });
});
