export { cn } from "cn"

/** Treats user input literally inside a SQL LIKE pattern. */
export const escapeLike = (value: string) => value.replace(/[\\%_*]/g, (c) => (c === "*" ? "_" : `\\${c}`));

export const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(value));

export const formatBytes = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export const plural = (count: number, one: string, many = `${one}s`) => `${count.toLocaleString("en")} ${count === 1 ? one : many}`;
