/** Template variables look like {{character.name}}. Whitespace inside the braces is allowed. */
const VARIABLE = /\{\{\s*([a-zA-Z][\w]*(?:\.[\w]+)*)\s*\}\}/g;

export type TemplateContext = Record<string, string | null | undefined>;

export function extractVariables(template: string): string[] {
  return [...new Set([...template.matchAll(VARIABLE)].map((match) => match[1]))];
}

/**
 * Replaces known variables with their values. Unknown or empty variables stay visible in the
 * output and are reported, so an incomplete prompt is never mistaken for a finished one.
 * Values are inserted literally: braces inside a value are not expanded again.
 */
export function resolveTemplate(template: string, context: TemplateContext): { text: string; missing: string[] } {
  const missing = new Set<string>();
  const text = template.replace(VARIABLE, (raw, name: string) => {
    const value = Object.hasOwn(context, name) ? context[name]?.trim() : undefined;
    if (value) return value;
    missing.add(name);
    return raw;
  });
  return { text, missing: [...missing] };
}
