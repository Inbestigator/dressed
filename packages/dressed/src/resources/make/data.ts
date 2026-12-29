import { routes } from "./data.json";

export default routes as Record<
  string,
  {
    params: `${"data" | "params" | `url.${string}` | `var.${string}`}${"?" | ""}`[];
    overrides?: {
      apiRoute?: string;
      dangerousExtraLogic?: string | string[];
      dangerousReturnLogic?: string | string[];
      dataKey?: string;
      dataType?: string;
      fetchOptions?: Record<string, unknown>;
      fileKey?: string;
      generic?: string;
      imports?: string[];
      messageKey?: string;
      name?: string;
      paramsType?: string;
      returnType?: string;
      keyNameStart?: number;
    };
    flags?: ("deprecated" | "form" | "hasFiles" | "isMessage" | "returnVoid" | "singlefile")[];
    docs: {
      description: string;
      params?: Record<string, string>;
      infos?: string[];
      warns?: string[];
      dangers?: string[];
      see: string;
    };
  }
>;

export function routeKeyToMethodName(method: string, key: string, keyNameStart = 1) {
  const routeKey = key.slice(method.length).replace("API", "");
  const prefix = {
    Get: routeKey.endsWith("s") ? "list" : "get",
    Post: "create",
    Put: "add",
    Patch: "modify",
    Delete: "delete",
  }[method];
  const splitRoutes = routeKey.match(/[A-Z][a-z]+/g) ?? [];
  return (
    prefix +
    (splitRoutes.length > 1 ? splitRoutes.slice(keyNameStart) : splitRoutes)
      .join("")
      .slice(0, routeKey.endsWith("s") && method !== "Get" ? -1 : undefined)
  );
}
