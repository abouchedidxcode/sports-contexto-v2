import { notFound } from "next/navigation";
import { HoopLab } from "./HoopLab";

export default function HoopLabPage(): React.ReactElement {
  if (process.env.NODE_ENV === "production") notFound();
  return <HoopLab />;
}
