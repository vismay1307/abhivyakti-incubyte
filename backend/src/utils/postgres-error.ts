/**
 * Checks a PostgreSQL error code on an error or its immediate wrapped cause.
 */
export const hasPostgresErrorCode = (
  error: unknown,
  expectedCode: string
): boolean => {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  if ("code" in error && error.code === expectedCode) {
    return true;
  }

  if ("cause" in error) {
    const cause = error.cause;
    return (
      typeof cause === "object" &&
      cause !== null &&
      "code" in cause &&
      cause.code === expectedCode
    );
  }

  return false;
};
