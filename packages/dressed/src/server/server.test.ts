import { beforeAll, expect, test } from "bun:test";
import { ApplicationWebhookType } from "discord-api-types/v10";
import { botEnv } from "../utils/env.ts";
import { handleEvent, handleRequest } from "./server.ts";

const keys = (await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"])) as CryptoKeyPair;
const publicKey = Buffer.from(await crypto.subtle.exportKey("raw", keys.publicKey)).toString("hex");
beforeAll(() => (botEnv.DISCORD_PUBLIC_KEY = publicKey));

/** Signs `body` for timestamp "0", then lets `headers` override the signature headers */
async function post(body: string, headers: Record<string, string> = {}) {
  const signature = await crypto.subtle.sign("Ed25519", keys.privateKey, new TextEncoder().encode(`0${body}`));
  const signed = { "x-signature-ed25519": Buffer.from(signature).toString("hex"), "x-signature-timestamp": "0" };
  return handleRequest(
    new Request("http://localhost", { method: "POST", body, headers: { ...signed, ...headers } }),
    {},
    {},
    {},
  );
}

test("answers a signed interaction ping with a pong", async () => {
  const res = await post('{"type":1,"token":"t"}');
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ type: 1 });
});

test("answers webhook events with 204", async () => {
  expect((await post('{"type":0}')).status).toBe(204);
  expect(await handleEvent(async () => {}, { type: ApplicationWebhookType.Event, event: {} } as never)).toBe(204);
  expect(await handleEvent({}, { type: 2 } as never)).toBe(404);
});

test("answers 401 to missing or wrong signatures", async () => {
  expect(
    (await handleRequest(new Request("http://localhost", { method: "POST", body: "{}" }), {}, {}, {})).status,
  ).toBe(401);
  expect((await post("{}", { "x-signature-timestamp": "" })).status).toBe(401);
  expect((await post("{}", { "x-signature-timestamp": "1" })).status).toBe(401);
});
