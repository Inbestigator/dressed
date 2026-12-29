import {
  type APIActionRowComponent,
  type APIComponentInActionRow,
  type APIComponentInMessageActionRow,
  type APIComponentInModalActionRow,
  type APISelectMenuComponent,
  ComponentType,
} from "discord-api-types/v10";
import { Button } from "./button.ts";
import { OverflowMenu } from "./overflow-menu.ts";
import { SelectMenu } from "./select-menu.ts";

/**
 * A top-level layout component.
 * @param components Up to 5 contextually grouped {@link Button}s and {@link OverflowMenu}s *or* a single {@link SelectMenu} component
 * @example
 * ActionRow(
 *   Button({ custom_id: "click_yes", label: "Accept" }),
 *   Button({ url: "http://watchanimeattheoffice.com", label: "Learn More" }),
 *   Button({ custom_id: "click_no", label: "Decline", style: "Danger" }),
 * )
 * @see https://discord.com/developers/docs/components/reference#action-row
 */
export function ActionRow<T extends APISelectMenuComponent | APIComponentInModalActionRow>(
  component: T,
): APIActionRowComponent<T>;

export function ActionRow<T extends Exclude<APIComponentInMessageActionRow, APISelectMenuComponent>[]>(
  ...components: T
): APIActionRowComponent<T[number]>;

export function ActionRow(...components: APIComponentInActionRow[]) {
  return { components, type: ComponentType.ActionRow };
}
