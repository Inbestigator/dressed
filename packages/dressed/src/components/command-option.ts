import { type APIApplicationCommandOption, ApplicationCommandOptionType, ChannelType } from "discord-api-types/v10";

type CommandOptionMap = {
  [Key in keyof typeof ApplicationCommandOptionType]: Extract<
    APIApplicationCommandOption,
    { type: (typeof ApplicationCommandOptionType)[Key] }
  >;
};

type SubcommandKey = "Subcommand" | "SubcommandGroup";
type FocusableKey = "String" | "Integer" | "Number";

/**
 * A parameter available for users to fill in chat input commands
 * @see https://discord.com/developers/docs/interactions/application-commands#application-command-object-application-command-option-structure
 */
export function CommandOption<
  K extends keyof typeof ApplicationCommandOptionType,
  N extends string,
  R extends boolean,
  O extends K extends SubcommandKey ? CommandOptionMap[K]["options"] : never,
  const C extends K extends "String" ? CommandOptionMap[K]["choices"] : never,
  A extends K extends FocusableKey ? boolean : never,
>(
  config: Omit<CommandOptionMap[K], "type" | "channel_types"> & {
    type: K;
    name: N;
    required?: R;
  } & (K extends SubcommandKey
      ? { options?: O }
      : K extends FocusableKey
        ? { autocomplete?: A } & (K extends "String" ? { choices?: C } : object)
        : K extends "Channel"
          ? { channel_types?: Exclude<keyof typeof ChannelType, "DM" | "GroupDM" | "GuildDirectory">[] }
          : object),
): CommandOptionMap[K] & { name: N; required: R; options: O; choices: C; autocomplete: A } {
  if (config.type === "Channel" && "channel_types" in config) {
    // @ts-expect-error
    config.channel_types = config.channel_types?.map((t) => (typeof t === "string" ? ChannelType[t] : t));
  }
  return { ...config, type: ApplicationCommandOptionType[config.type] } as unknown as ReturnType<
    typeof CommandOption<K, N, R, O, C, A>
  >;
}
