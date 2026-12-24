import type { Job, Look } from "./looks";
import { label, scrap, snip } from "./paint/scraps";
import { page, panel, slot, strip } from "./paint/sheets";
import { shirt } from "./paint/shirt";
import { burst, clock } from "./paint/special";

/** Prints one look. */
export function paint(job: Job, look: Look): void {
  switch (look.kind) {
    case "panel": return panel(job, look);
    case "strip": return strip(job, look);
    case "scrap": return scrap(job, look);
    case "label": return label(job, look);
    case "snip": return snip(job, look);
    case "slot": return slot(job);
    case "page": return page(job, look);
    case "clock": return clock(job, look);
    case "burst": return burst(job, look);
    case "shirt": return shirt(job, look);
  }
}
