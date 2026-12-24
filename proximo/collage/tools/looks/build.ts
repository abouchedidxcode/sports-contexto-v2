import { writeFileSync } from "node:fs";
import { build, roster } from "./table";
import { leftShots, readFacts, selected } from "./wikidata";

const players = roster();
const facts = readFacts(players, process.argv[2] ?? "../../art-src/looks/facts.json");
writeFileSync("public/collage/looks.json", build(players, selected(facts), leftShots(players)));
