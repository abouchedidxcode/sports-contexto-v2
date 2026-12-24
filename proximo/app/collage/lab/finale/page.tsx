import { notFound } from "next/navigation";
import { FinaleLab } from "./FinaleLab";

/** The team photo on trial: `?who=a,b,c,d,e,f,g&how=ssspsps`, from the last court or with `&from=cover`. Never part of a production build. */
export default function FinaleLabPage(): React.ReactElement {
  if (process.env.NODE_ENV === "production") notFound();
  return <FinaleLab />;
}
