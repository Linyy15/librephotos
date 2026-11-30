/** 物体列表只放标签，不放描述句（1.6.0.74）。 */
import { describe, expect, it } from "vitest";
import { objectLabels } from "./ThingBadges";

describe("objectLabels", () => {
  it("keeps the model's short labels", () => {
    expect(objectLabels(["aurora", "street art", "christmas tree ornament"])).toEqual([
      "aurora",
      "street art",
      "christmas tree ornament",
    ]);
  });

  it("drops the caption model's sentences", () => {
    expect(
      objectLabels([
        "a girl in a red sweater and black leggings is lying on a blue couch",
        "balcony",
        "a person is sitting on a bed with their buttocks exposed",
      ])
    ).toEqual(["balcony"]);
  });

  it("ignores blanks", () => {
    expect(objectLabels(["   ", ""])).toEqual([]);
  });
});
