/**
 * GitHub usernames: 1 to 39 characters, letters, digits and single hyphens,
 * not starting or ending with a hyphen. Checking this before calling the API
 * saves a request and keeps anything odd out of the URL we build.
 */
const USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export function isValidUsername(value: string): boolean {
  return USERNAME.test(value);
}

/** Trims input from the search box and accepts a pasted profile URL or "@name". */
export function normalizeUsername(input: string): string {
  let value = input.trim();
  const fromUrl = value.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#\s]+)/i);
  if (fromUrl) value = fromUrl[1];
  if (value.startsWith("@")) value = value.slice(1);
  return value.trim();
}
