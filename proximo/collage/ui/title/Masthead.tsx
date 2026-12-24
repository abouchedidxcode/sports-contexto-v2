import { memo } from "react";
import { Letters } from "../marks/Letters";

/** The name of the magazine, every letter from another issue. */
export const Masthead = memo(function Masthead(): React.ReactElement {
  return (
    <p className="cg-masthead">
      <span className="cg-sr">Proximo Hoops</span>
      <Letters word="PROXIMO" seed="masthead one" className="is-first" />
      <Letters word="HOOPS" seed="masthead two" className="is-second" />
    </p>
  );
});
