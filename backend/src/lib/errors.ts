/**
 * One error type for the whole API. Anything thrown that is not an `ApiError`
 * is treated as a bug: logged with its stack and reported as a generic 500 so
 * internals never leak to the client.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  /** Set when the error is expected (bad input, wrong password) — not logged as a bug. */
  readonly expected: boolean;

  constructor(
    status: number,
    code: string,
    message: string,
    options: { details?: unknown; expected?: boolean } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = options.details;
    this.expected = options.expected ?? status < 500;
  }

  static badRequest(code: string, message: string, details?: unknown) {
    return new ApiError(400, code, message, { details });
  }

  static unauthorized(message = "You need to sign in to continue.") {
    return new ApiError(401, "UNAUTHORIZED", message);
  }

  static forbidden(message = "You do not have access to this resource.") {
    return new ApiError(403, "FORBIDDEN", message);
  }

  static notFound(message = "Not found.") {
    return new ApiError(404, "NOT_FOUND", message);
  }

  static conflict(code: string, message: string, details?: unknown) {
    return new ApiError(409, code, message, { details });
  }

  static tooMany(message = "Too many attempts. Try again later.") {
    return new ApiError(429, "RATE_LIMITED", message);
  }
}
