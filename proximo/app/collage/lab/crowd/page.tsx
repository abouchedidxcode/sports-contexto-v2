import { notFound } from "next/navigation";
import { CrowdLab } from "@/collage/crowd/lab/CrowdLab";

/** The stands alone. Never part of a production build. */
export default function CrowdLabPage(): React.ReactElement {
  if (process.env.NODE_ENV === "production") notFound();
  return <CrowdLab />;
}
