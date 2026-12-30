export function ok<T>(data: T, message = "OK") {
  return { success: true as const, message, data };
}

export function fail(message: string, code: string | null = null) {
  return { success: false as const, message, code, data: null };
}
