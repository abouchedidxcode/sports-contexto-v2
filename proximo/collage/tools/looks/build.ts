import { writeFileSync } from "node:fs";
import { build, roster } from "./table";

writeFileSync("public/collage/looks.json", build(roster()));
