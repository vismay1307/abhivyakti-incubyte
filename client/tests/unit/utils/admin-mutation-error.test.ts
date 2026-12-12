import { describe, expect, it } from "vitest";

import {
  isUncertainMutationOutcome,
  shouldRefreshEventsAfterError,
} from "../../../src/utils/admin-mutation-error";

describe("Admin Mutation Error Handling", () => {
  describe("isUncertainMutationOutcome", () => {
    it("should identify network failures", () => {
      expect(
        isUncertainMutationOutcome(
          new Error("Network Error")
        )
      ).toBe(true);
    });

    it.each([500, 502, 503, 504])(
      "should identify HTTP %s as uncertain",
      (status) => {
        expect(
          isUncertainMutationOutcome({
            response: { status },
          })
        ).toBe(true);
      }
    );

    it.each([400, 401, 403, 404, 409, 422, 429])(
      "should not identify HTTP %s as uncertain",
      (status) => {
        expect(
          isUncertainMutationOutcome({
            response: { status },
          })
        ).toBe(false);
      }
    );
  });

  describe("shouldRefreshEventsAfterError", () => {
    it("should refresh events after network failure", () => {
      expect(
        shouldRefreshEventsAfterError(
          new Error("Network Error")
        )
      ).toBe(true);
    });

    it.each([404, 409, 500, 502, 503, 504])(
      "should refresh events after HTTP %s",
      (status) => {
        expect(
          shouldRefreshEventsAfterError({
            response: { status },
          })
        ).toBe(true);
      }
    );

    it.each([400, 401, 403, 422, 429])(
      "should not refresh events after HTTP %s",
      (status) => {
        expect(
          shouldRefreshEventsAfterError({
            response: { status },
          })
        ).toBe(false);
      }
    );
  });
});