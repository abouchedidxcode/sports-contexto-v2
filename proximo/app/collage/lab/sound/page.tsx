import { notFound } from "next/navigation";
import { SoundLab } from "./SoundLab";

/** A button for every sound, sliders for power and place, and the states of the music. Never part of a production build. */
export default function SoundLabPage(): React.ReactElement {
  if (process.env.NODE_ENV === "production") notFound();
  return <SoundLab />;
}
