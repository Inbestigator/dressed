import type { ComponentInteraction } from "dressed";

export default async function (interaction: ComponentInteraction<"UserSelect">) {
  console.log(interaction.values);
}
