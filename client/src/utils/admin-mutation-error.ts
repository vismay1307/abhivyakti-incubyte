import { getHttpStatus } from "./api-error";

export function isUncertainMutationOutcome(
  error: unknown
): boolean {
  const status = getHttpStatus(error);

  return status === undefined || status >= 500;
}

export function shouldRefreshEventsAfterError(
  error: unknown
): boolean {
  const status = getHttpStatus(error);

  return (
    isUncertainMutationOutcome(error) ||
    status === 404 ||
    status === 409
  );
}