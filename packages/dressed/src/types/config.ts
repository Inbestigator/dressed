import type {
  APIInteraction,
  APIWebhookEventBody,
  ApplicationCommandType,
  ApplicationWebhookEventType,
  InteractionContextType,
  PermissionFlagsBits,
  RESTPostAPIBaseApplicationCommandsJSONBody,
  RESTPostAPIChatInputApplicationCommandsJSONBody,
  RESTPostAPIContextMenuApplicationCommandsJSONBody,
  RESTPostAPIPrimaryEntryPointApplicationCommandJSONBody,
  Snowflake,
} from "discord-api-types/v10";
import type { createServer } from "../server/server.ts";
import type { botEnv } from "../utils/env.ts";
import type { Event } from "./event.ts";
import type { CommandHandler, ComponentHandler, EventHandler } from "./handlers.ts";
import type {
  CommandAutocompleteInteraction,
  CommandInteraction,
  ComponentInteraction,
  Interaction,
  ModalInteraction,
} from "./interaction.ts";
import type { Promisable } from "./utilities.ts";

/** Optional extra config for the layer before fetch. */
export interface CallConfig {
  /**
   * The authorization string to use.
   * Shorthand for the `Authorization` key in {@link CallConfig.headers}.
   * @default `Bot {botEnv.DISCORD_TOKEN}`
   */
  authorization?: string;
  /**
   * Delay in seconds before old ratelimit buckets are purged from the cache, set to `-1` to disable.
   * @default 1,800 // 30 minutes
   */
  bucketTTL?: number;
  /**
   * Environment variables to use.
   * @default {botEnv}
   */
  env?: Partial<typeof botEnv>;
  /**
   * Manually set headers for the request. Overwrites on conflict with default headers.
   */
  headers?: HeadersInit;
  /**
   * Shorthand for the `X-Audit-Log-Reason` key in {@link CallConfig.headers}.
   * @info This header is only available for certain requests.
   */
  reason?: string;
  /**
   * Whether to redact the token in Discord webhook URLs in errors.
   * @default true
   */
  redactWebhookURL?: boolean;
  /**
   * The location which endpoints branch off from.
   * @default "https://discord.com/api/v10"
   */
  routeBase?: string;
  /**
   * Immediately fire the request instead of checking for ratelimits, also bypasses batching.
   * @important Unless you're checking elsewhere, this *will* attract ratelimit errors
   */
  skipQueue?: boolean;
  /**
   * Number of retries when rate limited before the caller gives up.
   * @default 3
   */
  tries?: number;
  hooks?: {
    /**
     * Executed before calling the API, this runs before ratelimit delays happen.
     * @important The return value of this function will be used as the {@link Request} object in the {@link fetch}.
     * @tip If you don't want to modify the request, either directly return the input or `undefined`.
     */
    onBeforeFetch?: (req: Readonly<Request>) => Promisable<Request | undefined>;
    /** Executed before calling the API. {@link res} will resolve with the API response upon completion. */
    onFetch?: (req: Readonly<Request>, res: Readonly<Promise<Response>>) => unknown;
  };
}

/** Configuration for {@link createServer}. */
export interface ServerConfig {
  /**
   * The endpoint to listen on.
   * @default "/"
   */
  endpoint?: string;
  /**
   * The port to listen on.
   * @default 3000
   */
  port?: number;
  hooks?: {
    /**
     * A layer before your command handlers are executed.
     * @important The return values of this function will be the props passed to your handler.
     * @tip If you don't want to modify the handler's props, either directly return the input props or `undefined`.
     */
    onBeforeCommand?: (...p: Parameters<CommandHandler>) => Promisable<unknown[] | undefined>;
    /**
     * A layer before your component handlers are executed.
     * @important The return values of this function will be the props passed to your handler.
     * @tip If you don't want to modify the handler's props, either directly return the input props or `undefined`.
     */
    onBeforeComponent?: (...p: Parameters<ComponentHandler>) => Promisable<unknown[] | undefined>;
    /**
     * A layer before your event handlers are executed.
     * @important The return values of this function will be the props passed to your handler.
     * @tip If you don't want to modify the handler's props, either directly return the input props or `undefined`.
     */
    onBeforeEvent?: (...p: Parameters<EventHandler>) => Promisable<unknown[] | undefined>;
    /** Executed when no command/component handler is found for the incoming interaction. */
    onUnknownInteraction?: (interaction: NonNullable<Interaction<APIInteraction>>) => unknown;
    /** Executed when no event handler is found for the incoming event. */
    onUnknownEvent?: (event: APIWebhookEventBody) => unknown;
    /** Executed before an incoming request to the bot server is handled. {@link res} will resolve with the server's response upon handling. */
    onServerRequest?: (req: Readonly<Request>, res: Readonly<Promise<Response>>) => unknown;
  };
}

/** Configuration for various Dressed services. */
export interface DressedConfig {
  /** Callbacks executed at various parts of the bot lifecycle. */
  hooks?: CallConfig["hooks"] &
    ServerConfig["hooks"] & {
      /** Executed when an error is encountered. */
      onError?: (error: unknown) => unknown;
    };
  /**
   * Suppress log levels
   * @example
   * "Warn" // Emit warnings and errors
   * "Error" // Only emit errors
   * false // Emit nothing
   */
  logger?: "Warn" | "Error" | false;
  /** Configuration for all API requests. */
  requests?: Omit<CallConfig, "hooks">;
  /** Configuration for {@link createServer}. */
  server?: Omit<ServerConfig, "hooks">;
}

interface BaseCommandConfig {
  /**
   * Type of the command
   * @default "ChatInput"
   */
  type?: keyof typeof ApplicationCommandType;
  /**
   * Interaction context(s) where the command can be used, only for globally-scoped commands
   * @default ["Guild", "BotDM", "PrivateChannel"]
   */
  contexts?: (keyof typeof InteractionContextType)[];
  /**
   * Where a command can be installed, also called its supported installation context.
   * @default "Guild" & "User"
   */
  integration_type?: "Guild" | "User";
  /** The guilds this command is available in, this prop will cause the command to become guild-scoped */
  guilds?: Snowflake[];
  /** An array of permissions */
  default_member_permissions?: (keyof typeof PermissionFlagsBits)[] | string;
}

type CommandTypeConfig<T extends RESTPostAPIBaseApplicationCommandsJSONBody, K extends PropertyKey, A> = Omit<
  T,
  keyof BaseCommandConfig | "name" | K
> &
  A &
  Partial<Pick<T, "name">> &
  BaseCommandConfig;

export type ChatInputConfig = CommandTypeConfig<
  RESTPostAPIChatInputApplicationCommandsJSONBody,
  0,
  { type?: "ChatInput" }
>;

type ContextMenuConfig = CommandTypeConfig<
  RESTPostAPIContextMenuApplicationCommandsJSONBody,
  "options",
  { type: "Message" | "User" }
>;

type PrimaryEntryPointConfig = CommandTypeConfig<
  RESTPostAPIPrimaryEntryPointApplicationCommandJSONBody,
  "options",
  { type: "PrimaryEntryPoint" }
>;

/** Configuration for a specific command. */
export type CommandConfig = ChatInputConfig | ContextMenuConfig | PrimaryEntryPointConfig;

export type BaseData<D extends CallableFunction> = { default: D };

/** A standard command data object. */
export interface CommandData extends BaseData<(interaction: CommandInteraction) => unknown> {
  // Methods, so each handler can take its own command type (method parameters are bivariant)
  default(interaction: CommandInteraction<keyof typeof ApplicationCommandType>): unknown;
  autocomplete?(interaction: CommandAutocompleteInteraction): unknown;
  config?: CommandConfig;
}

export type Category = "buttons" | "modals" | "selects";

/** A standard component data object. */
export interface ComponentData<T extends Category = Category>
  extends BaseData<
    (interaction: T extends "modals" ? ModalInteraction : ComponentInteraction, args: Record<string, string>) => unknown
  > {
  /** In the component object, the key of this item is actually the regex that will be parsed, the name param is a human-readable version that's used when logging
   *
   * @example const components = { buttons: { "^foo-(.+)$": { name: "foo", default() {} } } }
   */
  name?: string;
  pattern?: string | RegExp;
}

type EventType = keyof typeof ApplicationWebhookEventType;

/** A standard event data object. */
export type EventData<T extends EventType = EventType> = BaseData<(event: Event<T>) => unknown>;
