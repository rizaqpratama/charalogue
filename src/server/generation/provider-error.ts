import "server-only";

/** A failure whose message is safe and useful to show to the user. */
export class ProviderError extends Error {}

export const blocked = (label: string) =>
  new ProviderError(`${label}'s safety filter blocked this. Change the prompt or references and try again.`);

/** Turns an unsuccessful HTTP response into a readable error, logging the provider's own reason. */
export function httpError(label: string, status: number, code: string, message: string): ProviderError {
  console.error(`${label} image request failed`, { status, code, message: message.slice(0, 500) });
  if (status === 402 || code === "insufficient_quota" || code === "billing_hard_limit_reached")
    return new ProviderError(`The ${label} account is out of credit.`);
  if (status === 401 || status === 403 || /api key/i.test(message))
    return new ProviderError(`${label} refused the request. Check the API key and that the account can use image models.`);
  if (status === 404 || status === 410) return new ProviderError(`${label} doesn't offer the configured image model.`);
  if (status === 429) return new ProviderError(`${label} is limiting requests right now. Wait a minute and try again.`);
  if (status >= 500) return new ProviderError(`${label} is having trouble right now. Try again in a moment.`);
  return new ProviderError(`${label} couldn't process this request. Try a different prompt or fewer references.`);
}
