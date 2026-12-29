import type { APIColorPickerComponent } from "discord-api-types/v10";
import { ColorPicker as DressedComponent } from "dressed";
import { createElement, type ReactElement } from "react";

export function ColorPicker(config: Omit<APIColorPickerComponent, "type">): ReactElement<APIColorPickerComponent> {
  const props = DressedComponent(config);
  return createElement("dressed-node", props);
}
