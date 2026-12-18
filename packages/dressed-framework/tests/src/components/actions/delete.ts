import type { Params } from "@dressed/matcher";
import type { ComponentInteraction } from "dressed";

export const pattern = "delete_:arg";

export default async function (_: ComponentInteraction<"MenuActionItem">, { arg }: Params<typeof pattern>) {
  console.log("Deleting:", arg);
}
