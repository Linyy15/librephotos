/**
 * The tagger's English words in Chinese (1.6.0.45): collection titles are stored
 * as the model named them, and these are the display names only.
 */
import { describe, expect, it } from "vitest";
import { categoryLabel } from "./categoryLabels";

describe("categoryLabel", () => {
  it("names a known word in Chinese", () => {
    expect(categoryLabel("beach", "zh_Hans")).toBe("海滩");
    expect(categoryLabel("Sky", "zh-Hans")).toBe("天空");
    expect(categoryLabel("christmas", "zh_Hant")).toBe("圣诞节");
  });

  it("knows multi-word labels", () => {
    expect(categoryLabel("street art", "zh_Hans")).toBe("街头艺术");
    expect(categoryLabel("train station", "zh_Hans")).toBe("火车站");
  });

  it("keeps a word it does not know, capitalised", () => {
    expect(categoryLabel("borobudur", "zh_Hans")).toBe("Borobudur");
    expect(categoryLabel("  beach ", "zh_Hans")).toBe("海滩");
  });

  it("leaves another language's names as they are, only capitalised", () => {
    expect(categoryLabel("beach", "en")).toBe("Beach");
    expect(categoryLabel("street art", "de")).toBe("Street art");
  });
});
