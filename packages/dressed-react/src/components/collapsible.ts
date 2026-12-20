import type { APICollapsibleComponent, APICollapsibleItem, APIComponentInCollapsibleItem } from "discord-api-types/v10";
import { CollapsibleItem as DressedCollapsibleItem, Collapsible as DressedComponent } from "dressed";
import { createElement, type PropsWithChildren, type ReactElement } from "react";
import type { Node } from "../react/node.ts";
import { parseNode } from "../react/renderer.ts";

export function Collapsible({
  children,
  ...rest
}: PropsWithChildren<Omit<APICollapsibleComponent, "items" | "type">>): ReactElement<APICollapsibleComponent> {
  const props = DressedComponent([], rest);
  return createElement("dressed-node", props, children);
}

export function parseCollapsible<T extends APICollapsibleComponent>(props: T, children: Node<APICollapsibleItem>[]): T {
  return {
    ...props,
    items: children.map((p) => parseCollapsibleItem(p.props, p.children as Node<APIComponentInCollapsibleItem>[])),
  };
}

export function CollapsibleItem({ children, ...rest }: PropsWithChildren<Omit<APICollapsibleItem, "components">>) {
  const props = DressedCollapsibleItem(rest.label, [], rest);
  return createElement("dressed-node", props, children);
}

function parseCollapsibleItem<T extends APICollapsibleItem>(
  props: T,
  children: Node<APIComponentInCollapsibleItem>[],
): T {
  return { ...props, components: children.map(parseNode) };
}
