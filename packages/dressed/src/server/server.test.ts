import { expect, test } from "bun:test";
import { ApplicationWebhookType } from "discord-api-types/v10";
import { botEnv } from "../utils/env.ts";
import { handleEvent, handleRequest } from "./server.ts";

test("answers webhook events with 204", async () => {
  expect(await handleEvent({}, { type: ApplicationWebhookType.Ping } as never)).toBe(204);
  expect(await handleEvent(async () => {}, { type: ApplicationWebhookType.Event, event: {} } as never)).toBe(204);
});

test("answers an unsigned request with 401", async () => {
  botEnv.DISCORD_PUBLIC_KEY = "66a27ecb1443a21f793f55fb80b2a9a8335bcd0b8421d1a5fa21491aeb1fe394";
  const res = await handleRequest(new Request("http://localhost", { method: "POST", body: "{}" }), {}, {}, {});
  expect(res.status).toBe(401);
});
