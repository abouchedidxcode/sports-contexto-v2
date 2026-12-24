import { notFound } from "next/navigation";
import { UiLab } from "./UiLab";
import "../../collage.css";

/** Every screen and state of the interface from fixed sample data. No server, no stage. */
export default function UiLabPage(): React.ReactElement {
  if (process.env.NODE_ENV === "production") notFound();
  return <UiLab />;
}
