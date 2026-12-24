import { notFound } from "next/navigation";
import { FigureLab } from "@/collage/qa/lab/FigureLab";

/** Sheets for blind judging, driven by collage/qa/bench.mjs figures. Never part of a production build. */
export default function BenchLabPage(): React.ReactElement {
  if (process.env.NODE_ENV === "production") notFound();
  return <FigureLab />;
}
