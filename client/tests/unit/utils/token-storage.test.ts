import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  getToken,
  saveToken,
  removeToken,
  TOKEN_STORAGE_KEY,
} from "../../../src/utils/token-storage";

describe("Token Storage", () => {
  it("should return null when no token exists", () => {
    expect(getToken()).toBeNull();
  });

  it("should save the authentication token", () => {
    saveToken("mock-jwt-token");

    expect(
      sessionStorage.getItem(TOKEN_STORAGE_KEY)
    ).toBe("mock-jwt-token");
  });

  it("should retrieve a stored token", () => {
    sessionStorage.setItem(
      TOKEN_STORAGE_KEY,
      "mock-jwt-token"
    );

    expect(getToken()).toBe("mock-jwt-token");
  });

  it("should replace an existing token", () => {
    saveToken("old-token");

    saveToken("new-token");

    expect(getToken()).toBe("new-token");
  });

  it("should remove the authentication token", () => {
    saveToken("mock-jwt-token");

    removeToken();

    expect(getToken()).toBeNull();
  });

  it("should not remove unrelated session data", () => {
    sessionStorage.setItem(
      "unrelated-key",
      "some-value"
    );

    saveToken("mock-jwt-token");

    removeToken();

    expect(
      sessionStorage.getItem("unrelated-key")
    ).toBe("some-value");
  });

  it.each(["", " ", "   "])(
    "should treat blank stored tokens as missing",
    (token) => {
      sessionStorage.setItem(
        TOKEN_STORAGE_KEY,
        token
      );

      expect(getToken()).toBeNull();
    }
  );

  it("should reject saving an empty token", () => {
    expect(() => saveToken("")).toThrow(
      "Authentication token cannot be empty"
    );
  });

  it("should reject saving a whitespace-only token", () => {
    expect(() => saveToken("   ")).toThrow(
      "Authentication token cannot be empty"
    );
  });

  it("should return null if storage cannot be read", () => {
    vi.spyOn(
      Storage.prototype,
      "getItem"
    ).mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    expect(getToken()).toBeNull();
  });

  it("should report failure if storage cannot be written", () => {
    vi.spyOn(
      Storage.prototype,
      "setItem"
    ).mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    expect(() => saveToken("mock-token")).toThrow(
      "Storage unavailable"
    );
  });

  it("should report failure if the token cannot be removed", () => {
    vi.spyOn(
      Storage.prototype,
      "removeItem"
    ).mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    expect(() => removeToken()).toThrow(
      "Storage unavailable"
    );
  });
  it("should block token retrieval after failed removal", () => {
  saveToken("old-token");

  const removeSpy = vi.spyOn(
    Storage.prototype,
    "removeItem"
  ).mockImplementation(() => {
    throw new Error("Storage unavailable");
  });

  try {
    expect(() => removeToken()).toThrow(
      "Storage unavailable"
    );

    expect(getToken()).toBeNull();
  } finally {
    removeSpy.mockRestore();

    removeToken();
  }
});

it("should allow a new session after successful token storage", () => {
  saveToken("old-token");

  const removeSpy = vi.spyOn(
    Storage.prototype,
    "removeItem"
  ).mockImplementation(() => {
    throw new Error("Storage unavailable");
  });

  try {
    expect(() => removeToken()).toThrow();
  } finally {
    removeSpy.mockRestore();
  }

  saveToken("new-token");

  expect(getToken()).toBe("new-token");
});
});