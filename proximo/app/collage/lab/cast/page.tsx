import { notFound } from "next/navigation";
import { CastLab } from "./CastLab";

/** The cast on a bare court: every pose, every zone, crowds, moods, solve, pass and line-up. Never part of a production build. */
export default function CastLabPage(): React.ReactElement {
  if (process.env.NODE_ENV === "production") notFound();
  return <CastLab />;
}
