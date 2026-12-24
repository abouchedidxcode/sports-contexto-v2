import { notFound } from "next/navigation";
import { MotionLab } from "@/collage/director/lab/MotionLab";

export default function MotionLabPage(): React.ReactElement {
  if (process.env.NODE_ENV === "production") notFound();
  return <MotionLab />;
}
