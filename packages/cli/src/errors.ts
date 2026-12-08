/** Exit code 2: bad command line or config. */
export class UsageError extends Error {
  override readonly name = "UsageError";
}

/** Exit code 3: an input could not be read. */
export class InputError extends Error {
  override readonly name = "InputError";
}

/** Exit code 4: reference data could not be downloaded or built. */
export class RefdataError extends Error {
  override readonly name = "RefdataError";
}
