import { describe, expect, it } from "vitest";
import { splitByNames } from "@/lib/client/nameSplit";

const joined = (text: string, names: string[]): string => splitByNames(text, names).map((segment) => segment.text).join("");

describe("splitByNames", () => {
  it("marks both players in a link sentence and leaves the rest plain", () => {
    const segments = splitByNames("Kenyon Martin shared a roster with J.R. Smith (Nuggets 2006–11)", ["Kenyon Martin", "J.R. Smith"]);
    expect(segments.filter((segment) => segment.name).map((segment) => segment.text)).toEqual(["Kenyon Martin", "J.R. Smith"]);
    expect(segments.find((segment) => !segment.name)?.text).toBe(" shared a roster with ");
  });

  it("never changes the characters, so text content and wording stay identical", () => {
    const text = "The next player went to Georgia Tech, like Stephon Marbury";
    expect(joined(text, ["Stephon Marbury"])).toBe(text);
    expect(joined(text, [])).toBe(text);
  });

  it("returns a sentence with no name as one plain segment", () => {
    expect(splitByNames("A new mystery player.", ["Chris Dudley"])).toEqual([{ text: "A new mystery player.", name: false }]);
  });

  it("treats regex characters in a name literally and prefers the longer name", () => {
    expect(splitByNames("Is Nene (Hilario)'s teammate", ["Nene (Hilario)"]).filter((segment) => segment.name)).toHaveLength(1);
    const nested = splitByNames("Penny Hardaway and Anfernee Hardaway", ["Hardaway", "Anfernee Hardaway"]);
    expect(nested.filter((segment) => segment.name).map((segment) => segment.text)).toEqual(["Hardaway", "Anfernee Hardaway"]);
  });
});
