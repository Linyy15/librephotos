/**
 * The clustering's names in Chinese (1.6.0.47): "Unknown 01" reads as
 * "未命名 01", and the catch-all grouping as "未命名人物"; a real name is left
 * alone. Display only: what is stored, renamed and searched keeps the server's
 * word.
 */
import { describe, expect, it } from "vitest";
import { personLabel } from "./personLabel";

describe("personLabel", () => {
  it("names a numbered cluster in Chinese", () => {
    expect(personLabel("Unknown 01", "zh_Hans")).toBe("未命名 01");
    expect(personLabel("Unknown 12", "zh-Hans")).toBe("未命名 12");
  });

  it("names the catch-all grouping", () => {
    expect(personLabel("Unknown", "zh_Hans")).toBe("未命名人物");
    expect(personLabel("unknown", "zh_Hans")).toBe("未命名人物");
  });

  it("leaves a real name as it is", () => {
    expect(personLabel("Anna", "zh_Hans")).toBe("Anna");
    expect(personLabel("Unknown person", "zh_Hans")).toBe("Unknown person");
  });

  it("does nothing on another language's interface", () => {
    expect(personLabel("Unknown 03", "en")).toBe("Unknown 03");
  });
});
