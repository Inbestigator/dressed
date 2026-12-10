import { expect, test } from "bun:test";
import { ApplicationWebhookType } from "discord-api-types/v10";
import { handleEvent } from "./server.ts";

test("answers webhook events with 204", async () => {
  expect(await handleEvent({}, { type: ApplicationWebhookType.Ping } as never)).toBe(204);
  expect(await handleEvent(async () => {}, { type: ApplicationWebhookType.Event, event: {} } as never)).toBe(204);
});
