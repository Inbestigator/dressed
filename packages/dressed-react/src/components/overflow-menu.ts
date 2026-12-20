import type {
  APIMenuActionItemComponent,
  APIMenuActionItemComponentWithCustomId,
  APIMenuActionItemComponentWithURL,
  APIOverflowMenuComponent,
  APIOverflowMenuGroup,
  MenuActionItemStyle,
} from "discord-api-types/v10";
import {
  MenuActionItem as DressedActionItem,
  OverflowMenu as DressedComponent,
  OverflowMenuGroup as DressedOverflowMenuGroup,
} from "dressed";
import { createElement, type PropsWithChildren, type ReactElement } from "react";
import type { Node } from "../react/node.ts";
import { parseNode } from "../react/renderer.ts";
import { registerHandler } from "../rendering/callbacks.ts";
import type { ComponentInteraction } from "../rendering/interaction.ts";

export function OverflowMenu({
  children,
  ...rest
}: PropsWithChildren<Omit<APIOverflowMenuComponent, "groups" | "type">>): ReactElement<APIOverflowMenuComponent> {
  const props = DressedComponent([], rest);
  return createElement("dressed-node", props, children);
}

export function parseOverflowMenu<T extends APIOverflowMenuComponent>(
  props: T,
  children: Node<APIOverflowMenuGroup>[],
): T {
  return {
    ...props,
    groups: children.map((p) => parseOverflowMenuGroup(p.props, p.children as Node<APIMenuActionItemComponent>[])),
  };
}

export function OverflowMenuGroup({ children, ...rest }: PropsWithChildren<Omit<APIOverflowMenuGroup, "components">>) {
  const props = DressedOverflowMenuGroup(...(rest.label ? [rest.label as never] : []));
  return createElement("dressed-node", props, children);
}

function parseOverflowMenuGroup<T extends APIOverflowMenuGroup>(
  props: T,
  children: Node<APIMenuActionItemComponent>[],
): T {
  return { ...props, components: children.map(parseNode) };
}

interface MenuActionItemWithCustomId extends Omit<APIMenuActionItemComponentWithCustomId, "type" | "style"> {
  style?: Exclude<keyof typeof MenuActionItemStyle, "Link">;
}

interface MenuActionItemWithOnClick extends Omit<MenuActionItemWithCustomId, "custom_id"> {
  /**
   * Create a temporary handler callback, will not work in a serverless environment
   * @warn Callbacks are deleted after 30 minutes. If you wish to have a more permanent handler, it's strongly recommended to use the [traditional component system](https://dressed.js.org/docs/components).
   */
  onClick: (interaction: ComponentInteraction<"MenuActionItem">) => void;
  /** An additional handler identity defined in the callback setup which will run if the `onClick` is no longer registered */
  fallback?: string;
}

export function MenuActionItem(
  config: MenuActionItemWithCustomId,
): ReactElement<APIMenuActionItemComponentWithCustomId>;
export function MenuActionItem(config: MenuActionItemWithOnClick): ReactElement<APIMenuActionItemComponentWithCustomId>;
export function MenuActionItem(
  config: Omit<APIMenuActionItemComponentWithURL, "type" | "style">,
): ReactElement<APIMenuActionItemComponentWithURL>;

export function MenuActionItem(
  config:
    | MenuActionItemWithCustomId
    | MenuActionItemWithOnClick
    | Omit<APIMenuActionItemComponentWithURL, "type" | "style">,
): ReactElement<APIMenuActionItemComponent> {
  const props = DressedActionItem(config as never);
  return createElement("dressed-node", props);
}

export function parseMenuActionItem<
  T extends APIMenuActionItemComponent & (Pick<MenuActionItemWithOnClick, "onClick" | "fallback"> | object),
>(nodeId: string, props: T): T {
  return {
    ...props,
    ...("onClick" in props ? registerHandler(nodeId, props.onClick as never, props.fallback) : undefined),
  };
}
