import type { StageContext, World } from "../contract";
import type { Teller } from "./moments";
import type { Casting } from "./people";
import type { PrintQueue } from "./queue";

/** What everybody in the cast works with. */
export interface Hands { stage: StageContext; world: World; teller: Teller; casting: Casting; queue: PrintQueue }
