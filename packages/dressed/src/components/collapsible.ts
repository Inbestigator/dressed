import {
  type APICollapsibleComponent,
  type APICollapsibleItem,
  type APIComponentInCollapsibleItem,
  ComponentType,
} from "discord-api-types/v10";

/**
 * A top-level layout component that groups components into one or more items.
 * Each item has a label and an optional description, and users can click an item to show or hide its components.
 * @param items 1 to 10 {@link CollapsibleItem}s
 * @important In order to use this component, you must add the `IsComponentsV2` flag to your message.
 * @example
 * Collapsible(
 *   CollapsibleItem(
 *     "New Content!",
 *     [TextDisplay("**👤 Bort:** a hoarder type hero - collects trash from the battlefield turning it into ammo")],
 *     { expanded: true },
 *   ),
 *   CollapsibleItem("Fixes", TextDisplay("- Cows can't stack anymore\n- Fixed archer's speed bug")),
 * )
 * @see https://discord.com/developers/docs/components/reference#collapsible
 */
export function Collapsible(
  items: APICollapsibleItem[],
  config: Omit<APICollapsibleComponent, "items" | "type">,
): APICollapsibleComponent;

export function Collapsible(...items: APICollapsibleItem[]): APICollapsibleComponent;

export function Collapsible(
  ...args: [APICollapsibleItem[], Omit<APICollapsibleComponent, "items" | "type">] | APICollapsibleItem[]
): APICollapsibleComponent {
  if (Array.isArray(args[0]) && args.length === 2) {
    const [items, config] = args as [APICollapsibleItem[], Omit<APICollapsibleComponent, "items" | "type">];
    return { ...config, items, type: ComponentType.Collapsible };
  } else {
    const items = args as APICollapsibleItem[];
    return { items, type: ComponentType.Collapsible };
  }
}

/**
 * An item to be used in a {@link Collapsible}
 * @param label Text displayed for the item; 1-100 characters
 * @param components Components shown when the item is expanded; at least 1
 */
export function CollapsibleItem(
  label: string,
  components: APIComponentInCollapsibleItem[],
  config: Omit<APICollapsibleItem, "label" | "components">,
): APICollapsibleItem;

export function CollapsibleItem(label: string, ...components: APIComponentInCollapsibleItem[]): APICollapsibleItem;

export function CollapsibleItem(
  label: string,
  ...args:
    | [components: APIComponentInCollapsibleItem[], config: Omit<APICollapsibleItem, "label" | "components">]
    | APIComponentInCollapsibleItem[]
) {
  if (!Array.isArray(args[0]) && args.length === 2) {
    const [components, config] = args as [
      APIComponentInCollapsibleItem[],
      Omit<APICollapsibleItem, "label" | "components">,
    ];
    return { ...config, components, label };
  } else {
    const components = args as APIComponentInCollapsibleItem[];
    return { components, label };
  }
}
