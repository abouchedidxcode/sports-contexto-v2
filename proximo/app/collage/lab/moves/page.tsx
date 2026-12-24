import { notFound } from "next/navigation";
import { MovesLab } from "./MovesLab";

/** Every move on every body. Never part of a production build. */
export default function MovesLabPage(): React.ReactElement {
  if (process.env.NODE_ENV === "production") notFound();
  return <MovesLab />;
}
