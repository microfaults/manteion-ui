/**
 * The environment the console points at, shown first in every breadcrumb and
 * under the brand. Kept apart from `@/lib/env`, which tests mock with only
 * `IS_MOCK`.
 */
export const ENV_NAME: string =
  (import.meta.env.VITE_DEFAULT_ENV as string | undefined) || "online-boutique";
