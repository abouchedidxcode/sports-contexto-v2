import fs from "node:fs";
import type { Page } from "@playwright/test";
import { axeViolations } from "./lineup-helpers";

export const EVIDENCE_DIR = "/home/user/sports-contexto/proximo/docs/launch-readiness";

export interface Finding { screen: string; kind: string; detail: string }

/** True when the page can scroll sideways. */
export const overflowsX = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);

/** Visible, enabled controls smaller than 44x44 CSS px. When a modal dialog is open only its controls count. */
export function smallTargets(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const open = document.querySelector("dialog[open]");
    const root: ParentNode = open ?? document;
    const selector = 'button, a[href], [role="button"], [role="menuitem"], [role="menuitemcheckbox"], [role="option"], input, select, textarea, summary';
    root.querySelectorAll<HTMLElement>(selector).forEach((el) => {
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (rect.width === 0 || rect.height === 0 || style.visibility === "hidden" || style.display === "none") return;
      if ((el as HTMLButtonElement).disabled || el.closest("[aria-hidden='true']")) return;
      if (rect.width < 44 || rect.height < 44) out.push(`${(el.getAttribute("aria-label") ?? el.textContent ?? el.tagName).trim().slice(0, 40)} ${Math.round(rect.width)}x${Math.round(rect.height)}`);
    });
    return out;
  });
}

/** Visible text rendered below 12 CSS px, including SVG text after the SVG scale. */
export function tinyText(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out = new Set<string>();
    document.querySelectorAll<HTMLElement | SVGElement>("body *").forEach((el) => {
      const own = Array.from(el.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim().length > 0);
      if (own.length === 0) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      let size = parseFloat(getComputedStyle(el).fontSize);
      if (el instanceof SVGElement) {
        const svg = el.ownerSVGElement;
        const box = svg?.viewBox.baseVal;
        if (svg && box && box.width > 0) size *= svg.getBoundingClientRect().width / box.width;
      }
      if (size < 12) out.add(`${(el.textContent ?? "").trim().slice(0, 30)} ${size.toFixed(1)}px`);
    });
    return [...out];
  });
}

/** Records scroll, tap-target, tiny-text and axe results for the current screen. */
export async function inspect(page: Page, screen: string, findings: Finding[], options: { axe?: boolean; shotTag?: string } = {}): Promise<void> {
  if (await overflowsX(page)) findings.push({ screen, kind: "horizontal-scroll", detail: "document is wider than the viewport" });
  for (const item of await smallTargets(page)) findings.push({ screen, kind: "tap-target<44", detail: item });
  for (const item of await tinyText(page)) findings.push({ screen, kind: "text<12px", detail: item });
  if (options.axe !== false) for (const line of await axeViolations(page, screen)) findings.push({ screen, kind: "axe", detail: line });
  if (options.shotTag) await page.screenshot({ path: `${EVIDENCE_DIR}/shots/launch-${options.shotTag}-${screen}.png` });
}

export function saveFindings(tag: string, findings: Finding[]): void {
  fs.writeFileSync(`${EVIDENCE_DIR}/ux-${tag}.json`, JSON.stringify(findings, null, 1));
}
