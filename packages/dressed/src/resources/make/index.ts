import { writeFileSync } from "node:fs";
import { $ } from "bun";
import routeDefinitions, { routeKeyToMethodName } from "./data.ts";

writeFileSync(
  "./src/resources/generated.resources.ts",
  `
import {
  Routes,
  MessageFlags,
  ${Array.from(
    new Set(
      Object.entries(routeDefinitions)
        .flatMap(([key, { params, flags, overrides }]) => {
          const defaultDataType = `REST${key}${flags?.includes("form") ? "FormData" : "JSON"}Body`;
          const defaultReturnType = `REST${key}Result`;
          const defaultParamsType = `REST${key}Query`;
          return [
            params.some((p) => p.startsWith("data")) &&
            (!overrides?.dataType || overrides.dataType.includes(defaultDataType))
              ? defaultDataType
              : undefined,
            params.some((p) => p.startsWith("params")) &&
            (!overrides?.paramsType || overrides.paramsType.includes(defaultParamsType))
              ? defaultParamsType
              : undefined,
            params.some((p) => p.startsWith("url.") && !p.includes("<")) ? "Snowflake" : undefined,
            !flags?.includes("returnVoid") &&
            (!overrides?.returnType || overrides.returnType.includes(defaultReturnType))
              ? defaultReturnType
              : undefined,
            overrides?.imports,
          ];
        })
        .filter(Boolean),
    ),
  )}
} from "discord-api-types/v10";
import type { CallConfig } from "../types/config.ts";
import type { RawFile } from "../types/file.ts";
import { callDiscord } from "../utils/call-discord.ts";
import { botEnv } from "../utils/env.ts";

${Object.entries(routeDefinitions)
  .map(
    ([
      key,
      {
        docs,
        params,
        flags,
        overrides: {
          apiRoute,
          dataKey,
          dataType,
          dangerousExtraLogic,
          dangerousReturnLogic,
          name,
          keyNameStart,
          returnType,
          messageKey,
          fileKey,
          generic,
          paramsType,
        } = {},
      },
    ]) => {
      const method = (key.match(/[A-Z][a-z]+/) ?? [])[0] ?? "";
      const routeKey = key.slice(method.length).replace("API", "");

      apiRoute ??= routeKey;
      dangerousExtraLogic ??= "";
      fileKey ??= ".files";
      const fileGuaranteed = fileKey.endsWith("!");
      if (fileGuaranteed) fileKey = fileKey.slice(0, -1);
      const fileTypeLine = ` & { ${fileKey.slice(1)}${fileGuaranteed ? "" : "?"}: RawFile${flags?.includes("singlefile") ? "" : "[]"} }`;
      const messageFlagsLine = ` & { 
        /** Message flags, possibly combined as a bitfield */
        flags?: MessageFlags | (keyof typeof MessageFlags)[]
      }`;
      dataType ??= `${flags?.includes("isMessage") ? "string | Omit<" : ""}REST${key}${flags?.includes("form") ? "FormData" : "JSON"}Body${flags?.includes("isMessage") ? `, "flags"> ${messageFlagsLine}` : ""}${flags?.includes("hasFiles") ? fileTypeLine : ""}${dataKey ? `["${dataKey}"]` : ""}`;
      paramsType ??= `REST${key}Query`;
      messageKey ??= "";
      name ??= routeKeyToMethodName(method, key, keyNameStart);
      returnType ??= flags?.includes("returnVoid") ? "void" : `REST${key}Result`;
      const jsdocs = [
        ` * ${docs.description}`,
        docs.params && Object.entries(docs.params).map(([k, v]) => ` * @param ${k} ${v}`),
        docs.infos?.map((i) => ` * @info ${i}`),
        docs.warns?.map((w) => ` * @warn ${w}`),
        docs.dangers?.map((d) => ` * @danger ${d}`),
        `* @see ${docs.see}`,
        flags?.includes("deprecated") && " * @deprecated",
      ].filter(Boolean);
      const fileValue = flags?.includes("singlefile")
        ? `data${messageKey}${fileKey} ? [{ ...data${messageKey}${fileKey}, key: "${fileKey.slice(1)}" }] : undefined`
        : `data${messageKey}${fileKey}`;
      if (Array.isArray(dangerousExtraLogic)) dangerousExtraLogic = dangerousExtraLogic.join("\n");
      if (Array.isArray(dangerousReturnLogic)) dangerousReturnLogic = dangerousReturnLogic.join("\n");
      return (() =>
        `
/**
${jsdocs.flat().join("\n")}
 */
export async function ${name}${generic ? `<${generic}>` : ""}(${params
          .concat("var.$req?: CallConfig")
          .filter((p) => !p.includes("<"))
          .map((p) => {
            let paramType = "";
            if (p.startsWith("params")) paramType = `: ${paramsType}`;
            else if (p.startsWith("data")) paramType = `: ${dataType}${p.endsWith("?") ? " = {}" : ""}`;
            else if (!p.includes(":")) paramType = ": Snowflake";
            return `${/^(url|var)\./.test(p) ? p.slice(4) : p === "data?" ? "data" : (p === "data" && dataKey ? dataKey : p)}${paramType}`;
          })}): Promise<${returnType}> {
  ${dangerousExtraLogic}
  ${
    flags?.includes("isMessage")
      ? `if (typeof data${messageKey} !== "object") data${messageKey} = { content: String(data${messageKey}) };
         // @ts-expect-error
         else if (Array.isArray(data.flags)) data.flags = data.flags.reduce((p, f) => p | MessageFlags[f], 0);`
      : ""
  }
  const ${flags?.includes("returnVoid") ? "_res" : "res"} = await callDiscord(Routes${apiRoute.startsWith("[") ? apiRoute : `.${apiRoute[0].toLowerCase()}${apiRoute.slice(1)}`}(${params
    .filter((p) => p.startsWith("url."))
    .map((p) => (p.endsWith("?") ? p.slice(0, -1) : p))
    .map((p) => (p.includes("<") ? p.split("<")[1] : p.slice(4)))
    .map((p) => (p.includes(":") ? p.split(/[?:]/)[0] : p).replace(/botEnv\.([A-Z_]+)/, "$req?.env?.$1??$&"))}), {
      ${[`method: "${method.toUpperCase()}"`, params.some((p) => p.startsWith("data")) && `body: ${dataKey ? `{${dataKey}}` : "data"}`, params.some((p) => p.startsWith("params")) && "params", flags?.includes("hasFiles") && `files: ${fileValue}`].filter(Boolean)}
  }, $req);
  ${dangerousReturnLogic || (flags?.includes("returnVoid") ? "" : "return res.json()")}
}
`
          .trim()
          .replace(/\/docs/g, "https://docs.discord.com/developers"))();
    },
  )
  .join("\n\n")}
`.trim(),
);

await $`bun --bun biome check ./src/resources/generated.resources.ts --write --vcs-enabled=false`;
