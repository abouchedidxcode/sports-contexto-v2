import { notFound } from "next/navigation";
import { FigureLab } from "../../../../collage/figure-a/lab/FigureLab";

/** The figure maker's bench. Never part of a production build. */
export default function FigureLabPage(): React.ReactElement {
  if (process.env.NODE_ENV === "production") notFound();
  return <FigureLab />;
}
