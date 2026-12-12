const GENERIC = "Further reading";

/** Name of the site a "Further reading" link really points to, or null when it is not a known source. */
export function sourceName(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  if (host === "developer.mozilla.org") return "MDN";
  if (host === "github.com" && /^\/getify\/you-dont-know-js(\/|$)/i.test(parsed.pathname)) {
    return "You Don't Know JS Yet";
  }
  return null;
}

/** Visible text of the link: "Further reading: MDN", or just "Further reading" for an unknown host. */
export function sourceLinkText(url: string): string {
  const name = sourceName(url);
  return name ? `${GENERIC}: ${name}` : GENERIC;
}
