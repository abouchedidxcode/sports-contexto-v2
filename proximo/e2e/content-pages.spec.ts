import { expect, test } from "@playwright/test";

test("a player page answers the search and links onward", async ({ page }) => {
  await page.goto("/hoops/players/rodney-stuckey");
  await expect(page.getByRole("heading", { level: 1, name: "Rodney Stuckey" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Indiana Pacers" })).toBeVisible();
  await page.getByRole("link", { name: "Player pages" }).click();
  await expect(page.getByRole("link", { name: "Zach LaVine" })).toBeVisible();
});

test("old player addresses still land somewhere useful", async ({ page }) => {
  await page.goto("/hoops/players/jermaine-o'neal");
  await expect(page).toHaveURL(/\/hoops\/players\/jermaine-o-neal$/);
  await page.goto("/hoops/players/lebron-james");
  await expect(page).toHaveURL(/\/$/);
});

test("the Poeltl page links into the game", async ({ page }) => {
  await page.goto("/games-like-poeltl");
  await expect(page.getByRole("heading", { level: 1, name: "Games like Poeltl" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Proximo Hoops", exact: true })).toHaveAttribute("href", "/");
});

test("the home footer and player pages credit the data sources", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("navigation", { name: "Site pages" });
  for (const name of ["How to play", "Players", "Games like Poeltl", "Legal"]) await expect(footer.getByRole("link", { name, exact: true })).toBeVisible();
  await expect(page.getByText("Sources: NBA.com, Basketball-Reference.")).toBeVisible();
  await page.goto("/hoops/players/zach-lavine");
  await expect(page.getByText("Sources: NBA.com, Basketball-Reference.")).toBeVisible();
});
