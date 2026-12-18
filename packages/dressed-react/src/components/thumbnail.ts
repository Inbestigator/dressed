import type { APIThumbnailComponent, ThumbnailSize } from "discord-api-types/v10";
import { Thumbnail as DressedComponent } from "dressed";
import { createElement, type ReactElement } from "react";

interface ThumbnailProps extends Omit<APIThumbnailComponent, "media" | "size" | "type"> {
  media: APIThumbnailComponent["media"] | string;
  size?: keyof typeof ThumbnailSize;
}

export function Thumbnail({ media, ...rest }: ThumbnailProps): ReactElement<APIThumbnailComponent> {
  const props = DressedComponent(media, rest);
  return createElement("dressed-node", props);
}
