"use client";
import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import type { Cue, TestId } from "../../contract";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { useTools } from "./tools";

export interface PressProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  onPress: () => void;
  /** The paper it is made of. Without one it is only words or a mark, with the same feel. */
  look?: Look;
  seed?: string;
  tilt?: number;
  cue?: Cue | null;
  testId?: TestId;
  buttonRef?: Ref<HTMLButtonElement>;
  children?: ReactNode;
}

/** Anything to press. It gives way under the finger at once, like paper on a table, and makes one small sound. */
export function Press({ onPress, look, seed, tilt, cue = "ui.tap", testId, buttonRef, className, children, type = "button", ...rest }: PressProps): React.ReactElement {
  const { play } = useTools();
  const press = (): void => { if (cue) play(cue); onPress(); };
  const shared = { ...rest, type, onClick: press, className: `cg-press${className ? ` ${className}` : ""}`, "data-testid": testId };
  if (!look) return <button {...shared} ref={buttonRef}>{children}</button>;
  return <Paper {...shared} as="button" look={look} seed={seed} tilt={tilt} paperRef={buttonRef as Ref<HTMLElement>}>{children}</Paper>;
}
