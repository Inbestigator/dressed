import { type APIColorPickerComponent, ComponentType } from "discord-api-types/v10";
import { Label } from "./label.ts";

/**
 * An interactive component that lets users select a color.
 * @important Color Pickers must be placed inside a {@link Label}.
 * @example
 * Label("Accent color", ColorPicker({ custom_id: "accent_color", default: 0x5865f2 }), "Used on your team's cards.")
 * @see https://discord.com/developers/docs/components/reference#color-picker
 */
export function ColorPicker(config: Omit<APIColorPickerComponent, "type">): APIColorPickerComponent {
  return { ...config, type: ComponentType.ColorPicker };
}
