import { networkInterfaces } from "node:os";
/** Resolve allowed development aliases without trusting arbitrary Host headers. */
export function requestOrigin(request: Request, configuredOrigin: string | undefined, development: boolean) {
  const requestUrl = new URL(request.url);
  const canonical = configuredOrigin ? new URL(configuredOrigin) : requestUrl;
  if (development) {
    const host = request.headers.get('host');
    const allowedHosts = new Set(['localhost', '127.0.0.1', '[::1]', ...Object.values(networkInterfaces()).flatMap(addresses=>(addresses??[]).filter(address=>address.family==='IPv4'&&!address.internal).map(address=>address.address)), ...(process.env.DEV_ALLOWED_ORIGINS?.split(',').map(value => value.trim()).filter(Boolean) ?? [])]);
    if (host) {
      try {
        const alias = new URL(`${requestUrl.protocol}//${host}`);
        // Browser origin must match the request host, scheme and application port.
        if (!alias.username && !alias.password && alias.host === host && allowedHosts.has(alias.hostname) && alias.port === canonical.port && alias.protocol === canonical.protocol && request.headers.get('origin') === alias.origin) return alias.origin;
      } catch { /* Invalid hosts fall through to the canonical origin check. */ }
    }
  }
  return canonical.origin;
}
