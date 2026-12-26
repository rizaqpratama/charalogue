export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** First value of each parameter, dropping blanks. */
export async function readParams(searchParams: SearchParams): Promise<Record<string, string | undefined>> {
  return Object.fromEntries(
    Object.entries(await searchParams).map(([key, value]) => [key, (Array.isArray(value) ? value[0] : value) || undefined]),
  );
}

/** Narrows a parameter to a known set, ignoring anything else. */
export const oneOf = <T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined =>
  allowed.find((option) => option === value);

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export const uuidOrUndefined = (value: string | undefined) => (value && UUID.test(value) ? value : undefined);
