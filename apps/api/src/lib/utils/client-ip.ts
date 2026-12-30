type Server = { requestIP(r: Request): { address: string } | null } | null;

/** One IPv6 customer owns a whole /64, so that is what gets limited. */
export function limitKey(address: string) {
  const ip = address.replace(/^::ffff:(?=\d+\.)/, "");
  if (!ip.includes(":")) return ip;
  const [head = "", tail] = ip.split("::");
  const left = head.split(":").filter(Boolean);
  const right = tail?.split(":").filter(Boolean) ?? [];
  const zeros = tail === undefined ? 0 : 8 - left.length - right.length;
  return [...left, ...Array<string>(Math.max(0, zeros)).fill("0"), ...right]
    .slice(0, 4)
    .map((part) => part.replace(/^0+(?=.)/, ""))
    .join(":");
}

export function clientKey(request: Request, server: Server) {
  // Only nginx's X-Real-IP: a visitor can write X-Forwarded-For themselves.
  return limitKey(
    request.headers.get("x-real-ip") ||
      server?.requestIP(request)?.address ||
      "unknown",
  );
}
