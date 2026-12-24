import { notFound } from "next/navigation";
import { PaperLab } from "./PaperLab";

/** The paper stream's bench. Never part of a production build. */
export default function PaperLabPage(): React.ReactElement {
  if (process.env.NODE_ENV === "production") notFound();
  return <PaperLab />;
}
