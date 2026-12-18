import type { APIThumbnailComponent } from "discord-api-types/v10";
import { Thumbnail as DressedComponent } from "dressed";
import { createElement, type ReactElement } from "react";

type ThumbnailProps = Parameters<typeof DressedComponent>[1] & { media: APIThumbnailComponent["media"] | string };

export function Thumbnail({ media, ...rest }: ThumbnailProps): ReactElement<APIThumbnailComponent> {
  const props = DressedComponent(media, rest);
  return createElement("dressed-node", props);
}
