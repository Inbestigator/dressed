import { createHash } from "node:crypto";
import {
  type APIActionRowComponent,
  type APICheckboxGroupOption,
  type APICollapsibleItem,
  type APIComponentInActionRow,
  type APIComponentInContainer,
  type APIComponentInLabel,
  type APIMediaGalleryItem,
  type APIMessageComponent,
  type APIMessageTopLevelComponent,
  type APIModalComponent,
  type APIModalInteractionResponseCallbackComponent,
  type APIOverflowMenuGroup,
  type APIRadioGroupOption,
  type APISectionAccessoryComponent,
  type APISelectMenuOption,
  type APITextDisplayComponent,
  ComponentType,
} from "discord-api-types/v10";
import { TextDisplay } from "dressed";
import type { ReactElement } from "react";
import { parseActionRow } from "../components/action-row.ts";
import { parseButton } from "../components/button.ts";
import { parseCheckboxGroup } from "../components/checkbox.ts";
import { parseCollapsible } from "../components/collapsible.ts";
import { parseContainer } from "../components/container.ts";
import { parseLabel } from "../components/label.ts";
import { parseMediaGallery } from "../components/media-gallery.ts";
import { parseMenuActionItem, parseOverflowMenu } from "../components/overflow-menu.ts";
import { parseRadioGroup } from "../components/radio-group.ts";
import { parseSection } from "../components/section.ts";
import { parseSelectMenu } from "../components/select-menu.ts";
import { parseTextDisplay } from "../components/text-display.ts";
import type { Node } from "./node.ts";
import { createTextNode, type TextNode } from "./text-node.ts";

export interface Renderer {
  nodes: Node<unknown>[];
  render: () => void;
}

export type ComponentNode = Node<APIMessageComponent | APIModalComponent, APIMessageComponent | APIModalComponent>;

export function mergeTextNodes<T>(nodes: Node<T>[]): Node<T>[] {
  const merged = [];
  let content = "";

  function pushText() {
    if (content.length) {
      merged.push(createTextNode(content));
      content = "";
    }
  }

  for (const node of nodes) {
    if (typeof node.props === "string") {
      content += node.props;
    } else {
      pushText();
      merged.push({ ...node, children: mergeTextNodes(node.children) });
    }
  }

  pushText();
  return merged;
}

type ComponentFn<T = unknown> = (...p: never[]) => ReactElement<T>;
type ResolveComponent<T> = T extends ComponentFn<infer C> ? C : T;

export type RenderExclusionOption = "Message" | "Modal" | (APIMessageComponent | APIModalComponent | ComponentFn)[];
export type RendererCallback<T extends RenderExclusionOption> = (
  components: T extends "Message"
    ? APIMessageTopLevelComponent[]
    : T extends "Modal"
      ? APIModalInteractionResponseCallbackComponent[]
      : T extends readonly unknown[]
        ? { [K in keyof T]: ResolveComponent<T[K]> }
        : T,
) => unknown;

export function createRenderer<T extends RenderExclusionOption>(callback: RendererCallback<T>) {
  let prevHash = "";
  const renderer: Renderer = {
    nodes: [],
    render() {
      const components = mergeTextNodes(renderer.nodes as ComponentNode[]).map(parseNode);
      const hash = createHash("sha256").update(JSON.stringify(components)).digest("hex");
      if (hash === prevHash) return;
      prevHash = hash;
      callback?.(components as Parameters<RendererCallback<T>>[0]);
    },
  };

  return renderer;
}

export function parseNode(node: ComponentNode | TextNode): APIMessageComponent | APIModalComponent {
  if (typeof node.props === "string") {
    return TextDisplay(node.text());
  }
  switch (node.props.type) {
    case ComponentType.ActionRow:
      return parseActionRow(node.props, node.children as Node<APIComponentInActionRow>[]);
    case ComponentType.Button:
      return parseButton(node.id, node.props);
    case ComponentType.StringSelect:
    case ComponentType.UserSelect:
    case ComponentType.RoleSelect:
    case ComponentType.MentionableSelect:
    case ComponentType.ChannelSelect:
      return parseSelectMenu(node.id, node.props, node.children as Node<APISelectMenuOption>[]);
    case ComponentType.TextInput:
    case ComponentType.Thumbnail:
    case ComponentType.File:
    case ComponentType.Separator:
    case ComponentType.FileUpload:
    case ComponentType.Checkbox:
    case ComponentType.ColorPicker:
      return node.props;
    case ComponentType.Section:
      return parseSection(
        node.props,
        node.children as [Node<APISectionAccessoryComponent>, ...Node<APITextDisplayComponent>[]],
      );
    case ComponentType.TextDisplay:
      return parseTextDisplay(node.props, node.text());
    case ComponentType.MediaGallery:
      return parseMediaGallery(node.props, node.children as Node<APIMediaGalleryItem>[]);
    case ComponentType.Container:
      return parseContainer(node.props, node.children as Node<APIComponentInContainer>[]);
    case ComponentType.Label:
      return parseLabel(node.props, node.children as Node<APIComponentInLabel>[]);
    case ComponentType.RadioGroup:
      return parseRadioGroup(node.props, node.children as Node<APIRadioGroupOption>[]);
    case ComponentType.CheckboxGroup:
      return parseCheckboxGroup(node.props, node.children as Node<APICheckboxGroupOption>[]);
    case ComponentType.OverflowMenu:
      return parseOverflowMenu(node.props, node.children as Node<APIOverflowMenuGroup>[]);
    case ComponentType.Collapsible:
      return parseCollapsible(node.props, node.children as Node<APICollapsibleItem>[]);
    case ComponentType.MenuActionItem:
      return parseMenuActionItem(node.id, node.props);
    default: {
      throw new Error(`Unknown node type: ${(node.props as unknown as { type: string }).type}`);
    }
  }
}
