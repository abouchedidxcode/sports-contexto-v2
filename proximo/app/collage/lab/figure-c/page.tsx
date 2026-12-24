import { notFound } from "next/navigation";
import { FigureCLab } from "./FigureCLab";

/** The real cast, director and paper with the bodies and the exposed faces of figure C. Never part of a production build. */
export default function FigureCLabPage(): React.ReactElement {
  if (process.env.NODE_ENV === "production") notFound();
  return <FigureCLab />;
}
