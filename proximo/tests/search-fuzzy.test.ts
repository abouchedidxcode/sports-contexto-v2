import { describe, expect, it } from "vitest";
import { searchPlayers, searchPlayersWithMeta, type SearchItem } from "@/lib/shared/search";
import { editDistance, prefixEdits } from "@/lib/shared/fuzzy";

const item = (id: string, n: string, q: string, w = 50): SearchItem => ({ id, n, q, p: 1, y: [2000, 2010], t: "BOS", g: "G", w });
const ITEMS: SearchItem[] = [
  item("giannis", "Giannis Antetokounmpo", "giannis antetokounmpo|greek freak", 99),
  item("lebron", "LeBron James", "lebron james|lbj", 100),
  item("james-harden", "James Harden", "james harden", 90),
  item("mj", "Michael Jordan", "michael jordan|mj", 100),
  item("poole", "Jordan Poole", "jordan poole", 60),
  item("shaq", "Shaquille O'Neal", "shaquille oneal|shaquille o neal|shaq", 98),
  item("hakeem", "Hakeem Olajuwon", "hakeem olajuwon", 95),
  item("kawhi", "Kawhi Leonard", "kawhi leonard", 92),
];
const top = (q: string): string | undefined => searchPlayers(ITEMS, q, 3)[0]?.id;

describe("search forgives spelling (D48)", () => {
  it("finds players through common misspellings", () => {
    expect(top("antetokoumpo")).toBe("giannis");
    expect(top("lebrno")).toBe("lebron");
    expect(top("shaquile oneal")).toBe("shaq");
    expect(top("hakim olajuwon")).toBe("hakeem");
    expect(top("kawi leonard")).toBe("kawhi");
    expect(top("lebronjames")).toBe("lebron");
  });
  it("flags a list made only of corrections, and never ranks a correction above a real match", () => {
    expect(searchPlayersWithMeta(ITEMS, "antetokoumpo").fuzzy).toBe(true);
    expect(searchPlayersWithMeta(ITEMS, "giannis").fuzzy).toBe(false);
    expect(searchPlayers(ITEMS, "james")[0]?.id).toBe("lebron");
  });
  it("a complete surname finds the famous player before first names that start with it", () => {
    expect(top("jordan")).toBe("mj");
  });
  it("keeps short queries strict so two letters do not match half the league", () => {
    expect(prefixEdits("ko", "lebron")).toBeNull();
    expect(prefixEdits("kawi", "kawhi")).toBe(1);
    expect(editDistance("lebrno", "lebron", 2)).toBe(1);
    expect(searchPlayers(ITEMS, "zz")).toEqual([]);
  });
});
