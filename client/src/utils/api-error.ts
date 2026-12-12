import { isAxiosError } from "axios";
export function getHttpStatus(
  error: unknown
): number | undefined {
  if (
    typeof error !== "object" ||
    error === null ||
    !("response" in error)
  ) {
    return undefined;
  }

  const response = error.response;

  if (
    typeof response !== "object" ||
    response === null ||
    !("status" in response)
  ) {
    return undefined;
  }

  return typeof response.status === "number"
    ? response.status
    : undefined;
}
export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (!isAxiosError(error)) {
    return fallback;
  }

  if (error.code === "ECONNABORTED") {
    return "The request timed out. Please try again.";
  }

  if (!error.response) {
    return "Unable to connect to the server. Please try again.";
  }

  const status = error.response.status;

  // Do not expose internal server error details.
  if (status >= 500) {
    return "The server is temporarily unavailable. Please try again.";
  }

  const data = error.response.data;

  if (
    data &&
    typeof data.error?.message === "string" &&
    data.error.message.trim()
  ) {
    return data.error.message;
  }

  return fallback;
}