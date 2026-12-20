import {
  type APIMenuActionItemComponent,
  type APIMenuActionItemComponentWithCustomId,
  type APIMenuActionItemComponentWithURL,
  type APIOverflowMenuComponent,
  type APIOverflowMenuGroup,
  ComponentType,
  MenuActionItemStyle,
} from "discord-api-types/v10";

type Group = APIOverflowMenuGroup | APIMenuActionItemComponent[];

/**
 * An interactive component that displays grouped {@link MenuActionItem}s.
 * @param groups {@link OverflowMenuGroup}s; max 8
 * @example
 * ActionRow(
 *   OverflowMenu(
 *     OverflowMenuGroup(
 *       "Manage",
 *       MenuActionItem({ custom_id: "edit", label: "Edit" }),
 *       MenuActionItem({ custom_id: "delete", label: "Delete", style: "Danger" }),
 *     ),
 *     [MenuActionItem({ url: "https://discord.com/developers/docs", label: "Learn More" })],
 *   ),
 * )
 * @see https://discord.com/developers/docs/components/reference#overflow-menu
 */
export function OverflowMenu(
  groups: Group[],
  config: Omit<APIOverflowMenuComponent, "groups" | "type">,
): APIOverflowMenuComponent;

export function OverflowMenu(...groups: Group[]): APIOverflowMenuComponent;

export function OverflowMenu(
  ...args: [Group[], Omit<APIOverflowMenuComponent, "groups" | "type">] | Group[]
): APIOverflowMenuComponent {
  if (!Array.isArray(args.at(-1)) && args.length === 2) {
    const [groups, config] = args as [Group[], Omit<APIOverflowMenuComponent, "groups" | "type">];
    return { ...config, groups: groups.map(transformGroup), type: ComponentType.OverflowMenu };
  } else {
    const groups = args as Group[];
    return { groups: groups.map(transformGroup), type: ComponentType.OverflowMenu };
  }
}

const transformGroup = (g: Group) => (Array.isArray(g) ? { components: g } : g);

interface MenuActionItemWithCustomId extends Omit<APIMenuActionItemComponentWithCustomId, "type" | "style"> {
  style?: Exclude<keyof typeof MenuActionItemStyle, "Link">;
}

/**
 * A group of {@link MenuActionItem}s to be used in an {@link OverflowMenu}.
 * @param label Header text displayed above the group; 1-80 characters
 * @param components 1 to 8 {@link MenuActionItem}
 */
export function OverflowMenuGroup(label: string, ...components: APIMenuActionItemComponent[]): APIOverflowMenuGroup;

export function OverflowMenuGroup(...components: APIMenuActionItemComponent[]): APIOverflowMenuGroup;

export function OverflowMenuGroup(...args: [string, ...APIMenuActionItemComponent[]] | APIMenuActionItemComponent[]) {
  return (
    typeof args[0] === "string" ? { label: args[0], components: args.slice(1) } : { components: args }
  ) as APIOverflowMenuGroup;
}

/**
 * An action in an {@link OverflowMenu}.
 */
export function MenuActionItem(config: MenuActionItemWithCustomId): APIMenuActionItemComponentWithCustomId;

export function MenuActionItem(
  config: Omit<APIMenuActionItemComponentWithURL, "type" | "style">,
): APIMenuActionItemComponentWithURL;

export function MenuActionItem(
  config: MenuActionItemWithCustomId | Omit<APIMenuActionItemComponentWithURL, "type" | "style">,
) {
  let style: keyof typeof MenuActionItemStyle = "Default";

  if ("style" in config && config.style) style = config.style;
  else if ("url" in config) style = "Link";

  return {
    ...config,
    style: MenuActionItemStyle[style],
    type: ComponentType.MenuActionItem,
  } as APIMenuActionItemComponent;
}
