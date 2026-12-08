/** Exit code 2: bad command line or config. */
export class UsageError extends Error {
  override readonly name = "UsageError";
}

/** Exit code 3: an input could not be read. */
export class InputError extends Error {
  override readonly name = "InputError";
}
