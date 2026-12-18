import { ComponentType, InteractionType } from "discord-api-types/v10";
import type { Category, ComponentData } from "../../types/config.ts";
import type { ComponentInteraction, ModalInteraction } from "../../types/interaction.ts";
import { createHandlerSetup } from "./index.ts";

type Data = ComponentInteraction | ModalInteraction;
type CategoryHandlerSetup = typeof createHandlerSetup<
  ComponentData<Category>,
  Data,
  [Data, Record<string, string>],
  { [K in Category]?: Record<string, ComponentData<K>> }
>;

function getCategory(interaction: Data) {
  if (interaction.type === InteractionType.ModalSubmit) return "modals";
  switch (interaction.data.component_type) {
    case ComponentType.Button:
      return "buttons";
    case ComponentType.MenuActionItem:
      return "actions";
    default:
      return "selects";
  }
}

/**
 * Creates the component handler
 * @returns A function that runs a component
 */
export const setupComponents: ReturnType<CategoryHandlerSetup> = (createHandlerSetup as CategoryHandlerSetup)({
  itemMessages(interaction) {
    const category = getCategory(interaction).slice(0, -1);
    return {
      noItem: `No ${category} component handler for "${interaction.data.custom_id}"`,
      pending(item, props) {
        const withArgs = ` with args: ${JSON.stringify(props[1])}`;
        return `Running ${category} "${item.name}"${Object.keys(props[1]).length > 0 ? withArgs : ""}`;
      },
    };
  },
  findItem(interaction, items, key) {
    const category = items[getCategory(interaction)] ?? {};
    for (const regex in category ?? {}) {
      const match = new RegExp(regex).exec(interaction.data.custom_id);
      if (match) {
        const item = category[regex];
        item.name ??= regex;
        return [item, item[key] as ComponentData<Category>[typeof key], [interaction, match.groups ?? {}]];
      }
    }
  },
});
