import { notFound } from "next/navigation";
import { WorldLab } from "@/collage/world/lab/WorldLab";

/** Every spread, the cover, the opening, the page turn and all band states, alone on the stage. `?round=4&view=home&reach=rim&state=cover&clock=manual` */
export default function WorldLabPage(): React.ReactElement {
  if (process.env.NODE_ENV === "production") notFound();
  return <WorldLab />;
}
