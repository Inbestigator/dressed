import type { Server } from "node:http";
import {
  type APIInteraction,
  type APIWebhookEvent,
  ApplicationWebhookType,
  InteractionType,
} from "discord-api-types/v10";
import type { DressedConfig, ServerConfig } from "../types/config.ts";
import type { CommandRunner, ComponentRunner, EventRunner } from "../types/handlers.ts";
import { config as dressedConfig } from "../utils/env.ts";
import logger from "../utils/log.ts";
import { createInteraction } from "./extenders/interaction.ts";
import { setupCommands } from "./handlers/commands.ts";
import { setupComponents } from "./handlers/components.ts";
import { setupEvents } from "./handlers/events.ts";
import { verifySignature } from "./signature.ts";

type Commands = CommandRunner | Parameters<typeof setupCommands>[0];
type Components = ComponentRunner | Parameters<typeof setupComponents>[0];
type Events = EventRunner | Parameters<typeof setupEvents>[0];

/**
 * Starts a server to handle interactions.
 * @returns The server instance
 */
export function createServer(
  commands: Commands,
  components: Components,
  events: Events,
  config: ServerConfig = {},
): Server {
  config = { ...dressedConfig.server, ...config };
  const hooks = { ...dressedConfig.hooks, ...config.hooks };
  const port = config.port ?? 3000;
  const endpoint = new URL(config.endpoint ?? "/", `http://localhost:${port}`);
  // Not a static import, so serverless bots that only use handleRequest never load node:http
  const server = process.getBuiltinModule("node:http").createServer(async (req, res) => {
    if (new URL(req.url ?? "/", endpoint).pathname !== endpoint.pathname) {
      return res.writeHead(404).end();
    } else if (req.method !== "POST") {
      return res.writeHead(405).end();
    }

    const stdReq = new Request(endpoint, {
      method: "POST",
      // @ts-expect-error Headers will init from an object, the type is just weird
      headers: req.headers,
      // @ts-expect-error The node:http req reads to a body
      body: req,
      duplex: "half", // Undici throws if this isn't present when body is a stream -inb
    });

    let observeRes: ((r: Response) => void) | undefined;
    hooks.onServerRequest?.(stdReq.clone(), new Promise<Response>((r) => (observeRes = r)));

    const handlerRes = await handleRequest(stdReq, commands, components, events, hooks).catch((error) => {
      logger.error(error);
      return new Response(null, { status: 500 });
    });

    observeRes?.(handlerRes.clone());

    res.writeHead(handlerRes.status, { "Content-Type": "application/json" }).end(await handlerRes.text());
  });

  server.listen(port, "0.0.0.0", () => logger.succeed("Bot is now listening on", endpoint.href));

  return server;
}

/**
 * Handles a request from Discord.
 * @param req The incoming request
 * @param commands A list of commands or the function to run a command
 * @param components A list of components or the function to run a component
 * @param events A list of events or the function to run an event
 * @returns The response to send back
 */
export async function handleRequest(
  req: Request,
  commands: Commands,
  components: Components,
  events: Events,
  hooks: Parameters<typeof handleInteraction>[3] & Parameters<typeof handleEvent>[2] = dressedConfig.hooks ?? {},
): Promise<Response> {
  const body = await req.text();
  const verified = await verifySignature(
    body,
    req.headers.get("x-signature-ed25519"),
    req.headers.get("x-signature-timestamp"),
  );

  if (!verified) {
    logger.error(new Error("Invalid signature"));
    return new Response(null, { status: 401 });
  }

  try {
    const json = JSON.parse(body);
    let status: number;
    // The interaction response token
    if ("token" in json) {
      status = await handleInteraction(commands, components, json, hooks);
    } else {
      status = await handleEvent(events, json, hooks);
    }
    return new Response(status === 200 ? '{"type":1}' : null, { status });
  } catch (error) {
    logger.error(new Error("Failed to process request", { cause: error }));
    return new Response(null, { status: 500 });
  }
}

/**
 * Runs an interaction, takes functions to run commands/components and the interaction body.
 */
export async function handleInteraction(
  commands: Commands,
  components: Components,
  interaction: APIInteraction,
  hooks: Pick<
    NonNullable<ServerConfig["hooks"]>,
    "onBeforeCommand" | "onBeforeComponent" | "onUnknownInteraction"
  > = dressedConfig.hooks ?? {},
): Promise<200 | 202 | 404> {
  const unknown = hooks.onUnknownInteraction;
  switch (interaction.type) {
    case InteractionType.Ping: {
      logger.succeed("Received ping test");
      return 200;
    }
    case InteractionType.ApplicationCommand: {
      const runCommand = typeof commands === "function" ? commands : setupCommands(commands);
      await runCommand(createInteraction(interaction), { before: hooks.onBeforeCommand as never, unknown }, "default");
      return 202;
    }
    case InteractionType.ApplicationCommandAutocomplete: {
      const runCommand = typeof commands === "function" ? commands : setupCommands(commands);
      await runCommand(createInteraction(interaction), { unknown }, "autocomplete");
      return 202;
    }
    case InteractionType.MessageComponent:
    case InteractionType.ModalSubmit: {
      const runComponent = typeof components === "function" ? components : setupComponents(components);
      await runComponent(createInteraction(interaction), { before: hooks.onBeforeComponent, unknown }, "default");
      return 202;
    }
    default: {
      logger.error(new Error("Received invalid interaction", { cause: interaction }));
      return 404;
    }
  }
}

/**
 * Runs an event, takes a function to run events and the event body.
 */
export async function handleEvent(
  events: Events,
  event: APIWebhookEvent,
  hooks: Pick<NonNullable<DressedConfig["hooks"]>, "onBeforeEvent" | "onUnknownEvent"> = dressedConfig.hooks ?? {},
): Promise<204 | 404> {
  switch (event.type) {
    case ApplicationWebhookType.Ping: {
      logger.succeed("Received ping test");
      return 204;
    }
    case ApplicationWebhookType.Event: {
      const runEvent = typeof events === "function" ? events : setupEvents(events);
      await runEvent(event.event, { before: hooks.onBeforeEvent, unknown: hooks.onUnknownEvent }, "default");
      return 204;
    }
    default: {
      logger.error(new Error("Received invalid event", { cause: event }));
      return 404;
    }
  }
}
