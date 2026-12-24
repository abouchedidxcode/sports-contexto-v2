/**
 * Nothing on the page may ever slip: after any order of focus, typing, picking, passing, opening and closing, every box that is not a list has scroll offset 0,0.
 * Plays one round on a phone and on a desktop. After every step it also pushes: every single element is asked to scroll into view, and may only move its own list.
 * node collage/qa/slot.mjs -- node collage/ui/checks/still.mjs
 */
import { DESKTOP, guess, id, open, PHONE, ready } from "./player.mjs";

/** Boxes that are there to be scrolled, and only downwards. */
const LISTS = ".cg-lines, .cg-sheet, .cg-final-scroll";

const slipped = ({ lists, push }) => {
  const everything = [...document.querySelectorAll("html, body, .cg, .cg *")];
  const nameOf = (element) => `${element.tagName.toLowerCase()}.${[...element.classList].join(".")}`;
  const kept = everything.filter((element) => element.matches(lists)).map((element) => [element, element.scrollTop]);
  if (push) for (const element of everything) if (element.matches(".cg-ui *")) element.scrollIntoView({ block: "end", inline: "end" });
  const moved = everything.filter((element) => !element.matches("input") && (element.scrollLeft !== 0 || (element.scrollTop !== 0 && !element.matches(lists))));
  const said = moved.map((element) => `${nameOf(element)} ${element.scrollLeft},${element.scrollTop}`);
  if (window.scrollX || window.scrollY) said.push(`window ${window.scrollX},${window.scrollY}`);
  for (const element of moved) element.scrollTo(0, 0);
  for (const [element, top] of kept) element.scrollTop = top;
  return said;
};

async function play(device) {
  const { browser, page, trouble, touch, name } = await open(device);
  const faults = [];
  let looks = 0;
  const look = async (step) => {
    for (const push of [false, true]) { looks += 1; for (const box of await page.evaluate(slipped, { lists: LISTS, push })) faults.push(`${name}, ${step}${push ? " (pushed)" : ""}: ${box}`); }
  };
  const press = (selector) => page.locator(selector).first().click();
  const shut = async () => { await page.keyboard.press("Escape"); await page.waitForTimeout(320); };
  await page.waitForTimeout(1200);
  await look("cover");
  for (let i = 0; i < 8; i++) await page.keyboard.press("Tab");
  await look("cover after Tab");
  for (const door of ["How to play", "Menu"]) { await page.getByRole("button", { name: door, exact: true }).first().click(); await page.waitForTimeout(350); await look(door); await shut(); await look(`${door} closed`); }
  await press(id("cg-play-random"));
  await ready(page);
  await look("round open");
  await press(id("cg-input"));
  await look("input focused");
  await page.keyboard.type("bi", { delay: 20 });
  await look("typing");
  await page.keyboard.press("Escape");
  await page.fill(id("cg-input"), "");
  for (const who of ["Larry Bird", "Kobe Bryant", "Magic Johnson", "Dennis Rodman"]) { await guess(page, who); await page.waitForTimeout(350); await look(`guess ${who}`); }
  await page.waitForTimeout(3000);
  if (touch) { await press(".cg-latest-all"); await page.waitForTimeout(350); await look("guess list"); }
  await press(".cg-line-button");
  await look("a line of the list");
  if (touch) { await shut(); await look("guess list closed"); }
  await press(id("cg-hint"));
  await page.waitForTimeout(700);
  await look("a new hint");
  await press(".cg-hint-open");
  await page.waitForTimeout(350);
  await look("hints large");
  await shut();
  await look("hints closed");
  await press(id("cg-pass"));
  await page.waitForTimeout(300);
  await look("pass question");
  await press(id("cg-pass-keep"));
  await page.waitForTimeout(320);
  await look("kept guessing");
  await press(id("cg-pass"));
  await press(id("cg-pass-yes"));
  await page.waitForTimeout(500);
  await look("reveal");
  await page.waitForSelector(id("cg-next"), { timeout: 30_000 });
  await page.waitForTimeout(600);
  await look("passed");
  await page.getByRole("button", { name: "Details" }).click();
  await page.waitForTimeout(350);
  await look("look back");
  await shut();
  await press(id("cg-next"));
  await ready(page);
  await look("next round");
  await browser.close();
  return { faults: [...faults, ...[...trouble].map((text) => `${name}: ${text}`)], looks };
}

const found = [];
let looks = 0;
for (const device of [PHONE, DESKTOP]) { const result = await play(device); found.push(...result.faults); looks += result.looks; }
process.stdout.write(found.length ? `${found.join("\n")}\n` : `nothing slips (${looks} looks)\n`);
process.exit(found.length ? 1 : 0);
