import { fail } from "$/lib/utils";
import Elysia from "elysia";

export class AppError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 413 | 415 | 422 | 429 | 502 | 503 | 504,
    message: string,
    readonly code: string | null = null,
  ) {
    super(message);
  }
}

export const errorHandler = new Elysia({ name: "error_handler" }).onError(
  { as: "global" },
  ({ error, code, path, request, status }) => {
    if (error instanceof AppError)
      return status(error.status, fail(error.message, error.code));
    if (code === "VALIDATION")
      return status(422, fail("Check the details and try again"));
    if (code === "PARSE")
      return status(400, fail("That upload didn't arrive in one piece"));
    if (code === "NOT_FOUND") return status(404, fail("Not found"));
    console.error(`${request.method} ${path}`, error);
    return status(500, fail("Something went wrong. Please try again."));
  },
);
