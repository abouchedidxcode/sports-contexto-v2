import type { BufferGeometry } from "three";
import type { Palette } from "../../contract";
import { PAGE_LENGTH, WING_X } from "../layout";
import { Card, type Layer } from "./card";
import { benches } from "./benches";
import { highway } from "./highway";
import { midnight } from "./midnight";
import { sunday } from "./sunday";
import { sherbet } from "./sherbet";
import { limeade } from "./limeade";
import { orchard } from "./orchard";
import { final } from "./final";
import type { Place } from "./press";

const layers: readonly Layer[] = ["wall","back","middle","front","sides"];
const places: Record<number, Place> = { 4: highway, 7: final, 5: orchard, 3: limeade, 2: sherbet, 1: sunday, 6: midnight };

export function* drawSpread(palette: Palette, round: number, low: boolean): Generator<void, BufferGeometry[]> {
  const pages: BufferGeometry[] = [];
  const inks = { a: parseInt(palette.spot1.slice(1),16), b: parseInt(palette.spot2.slice(1),16) };
  for (const name of layers) {
    if (name === "sides" && low) continue;
    const card = new Card(name,round*31 + layers.indexOf(name));
    if (name === "wall") {
      card.hinge(.016);
      card.box(0,-1,-WING_X,0,2*WING_X,PAGE_LENGTH);
      card.hinge(.045);
      yield;
    } else yield* benches(card,round,inks);
    const place = places[round];
    if (place) yield* place(card,inks);
    yield;
    pages.push(card.finish());
  }
  return pages;
}
