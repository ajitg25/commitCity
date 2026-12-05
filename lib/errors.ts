/** A temporary failure (database, GitHub, rate limit). Never means "does not exist". */
export class TemporarilyUnavailableError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "TemporarilyUnavailableError";
  }
}
