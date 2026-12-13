import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  act,
  renderHook,
  waitFor,
} from "@testing-library/react";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import type { ReactNode } from "react";

import { AuthProvider } from "../../../src/providers/AuthProvider";

import { useAuth } from "../../../src/hooks/useAuth";

import {
  getCurrentUser,
  loginUser,
} from "../../../src/api/auth.api";

import {
  getToken,
  saveToken,
} from "../../../src/utils/token-storage";

import type {
  User,
} from "../../../src/types/auth.types";

vi.mock("../../../src/api/auth.api", () => ({
  getCurrentUser: vi.fn(),
  loginUser: vi.fn(),
}));

const mockCustomer: User = {
  id: "user-123",
  name: "Test Customer",
  email: "customer@example.com",
  role: "customer",
};

const mockAdmin: User = {
  id: "admin-123",
  name: "System Admin",
  email: "admin@example.com",
  role: "admin",
};

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return function Wrapper({
    children,
  }: {
    children: ReactNode;
  }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </QueryClientProvider>
    );
  };
}

describe("Authentication Persistence", () => {
  it("should not verify a session when no token exists", async () => {
    vi.mocked(getCurrentUser).mockClear();

    renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    // Allow scheduled microtasks to complete.
    await act(async () => {
      await Promise.resolve();
    });

    expect(
      getCurrentUser
    ).not.toHaveBeenCalled();
  });

  it("should enter checking state when a stored token exists", () => {
    saveToken("stored-token");

    vi.mocked(getCurrentUser).mockImplementation(
      () => new Promise<User>(() => {})
    );

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: createWrapper() }
    );

    expect(result.current.status).toBe(
      "checking"
    );

    expect(result.current.isLoading).toBe(true);
  });

  it("should verify the stored token using the backend", async () => {
    saveToken("stored-token");

    vi.mocked(getCurrentUser).mockResolvedValue(
      mockCustomer
    );

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.status).toBe(
        "authenticated"
      );
    });

    expect(
      getCurrentUser
    ).toHaveBeenCalledWith("stored-token");
  });

  it("should restore the complete authenticated customer profile", async () => {
    saveToken("stored-token");

    vi.mocked(getCurrentUser).mockResolvedValue(
      mockCustomer
    );

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.user).toEqual(
        mockCustomer
      );
    });

    expect(
      result.current.isAuthenticated
    ).toBe(true);

    expect(result.current.status).toBe(
      "authenticated"
    );
  });

  it("should restore the complete authenticated admin profile", async () => {
    saveToken("admin-token");

    vi.mocked(getCurrentUser).mockResolvedValue(
      mockAdmin
    );

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.user).toEqual(
        mockAdmin
      );
    });

    expect(
      result.current.isAuthenticated
    ).toBe(true);

    expect(result.current.status).toBe(
      "authenticated"
    );
  });

  it("should remove an invalid or expired token", async () => {
    saveToken("expired-token");

    vi.mocked(getCurrentUser).mockRejectedValue({
      response: {
        status: 401,
      },
    });

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.status).toBe(
        "anonymous"
      );
    });

    expect(getToken()).toBeNull();

    expect(result.current.user).toBeNull();
  });

  it("should preserve the token after a network failure", async () => {
    saveToken("stored-token");

    vi.mocked(getCurrentUser).mockRejectedValue(
      new Error("Network error")
    );

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.status).toBe(
        "error"
      );
    });

    expect(getToken()).toBe("stored-token");

    expect(
      result.current.isAuthenticated
    ).toBe(false);
  });

  it("should preserve the token after a server error", async () => {
    saveToken("stored-token");

    vi.mocked(getCurrentUser).mockRejectedValue({
      response: {
        status: 500,
      },
    });

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.status).toBe(
        "error"
      );
    });

    expect(getToken()).toBe("stored-token");
  });

  it("should allow retrying session verification", async () => {
    saveToken("stored-token");

    vi.mocked(getCurrentUser).mockRejectedValueOnce(
      new Error("Network error")
    );

    vi.mocked(getCurrentUser).mockResolvedValueOnce(
      mockCustomer
    );

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.status).toBe(
        "error"
      );
    });

    await act(async () => {
      await result.current.retrySession();
    });

    expect(result.current.status).toBe(
      "authenticated"
    );

    expect(result.current.user).toEqual(
      mockCustomer
    );
  });

  it("should not restore a session after logout", async () => {
    saveToken("stored-token");

    let resolveSession!: (
      value: User
    ) => void;

    vi.mocked(getCurrentUser).mockImplementation(
      () =>
        new Promise<User>((resolve) => {
          resolveSession = resolve;
        })
    );

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: createWrapper() }
    );

    // Wait until session verification actually starts.
    await waitFor(() => {
      expect(
        getCurrentUser
      ).toHaveBeenCalledWith("stored-token");

      expect(typeof resolveSession).toBe(
        "function"
      );
    });

    // Logout while the old verification is pending.
    act(() => {
      result.current.logout();
    });

    expect(result.current.status).toBe(
      "anonymous"
    );

    expect(getToken()).toBeNull();

    // Complete the old verification request.
    await act(async () => {
      resolveSession(mockCustomer);
    });

    // The old response must not restore the session.
    expect(result.current.status).toBe(
      "anonymous"
    );

    expect(result.current.user).toBeNull();

    expect(getToken()).toBeNull();
  });

  it("should ignore an old session failure after a new login", async () => {
    saveToken("old-token");

    let rejectSession!: (
      reason: unknown
    ) => void;

    vi.mocked(getCurrentUser).mockImplementation(
      () =>
        new Promise<User>(
          (_, reject) => {
            rejectSession = reject;
          }
        )
    );

    vi.mocked(loginUser).mockResolvedValue({
      challengeId: "new-challenge",
      email: "new@example.com",
      purpose: "login",
    });

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: createWrapper() }
    );

    // Ensure the old verification request is pending
    // before starting a new login.
    await waitFor(() => {
      expect(
        getCurrentUser
      ).toHaveBeenCalledWith("old-token");

      expect(typeof rejectSession).toBe(
        "function"
      );
    });

    // Start a new authentication session.
    await act(async () => {
      await result.current.login({
        email: "new@example.com",
        password: "Password123",
      });

      result.current.completeLogin({
        token: "new-token",
        user: {
          id: "new-user",
          name: "New User",
          email: "new@example.com",
          role: "customer",
        },
      });
    });

    // Confirm that the new login succeeded.
    expect(getToken()).toBe("new-token");

    expect(result.current.user?.id).toBe(
      "new-user"
    );

    expect(result.current.status).toBe(
      "authenticated"
    );

    // The old verification request returns 401.
    await act(async () => {
      rejectSession({
        response: {
          status: 401,
        },
      });
    });

    // The old failure must not invalidate the new session.
    expect(getToken()).toBe("new-token");

    expect(result.current.user?.id).toBe(
      "new-user"
    );

    expect(result.current.status).toBe(
      "authenticated"
    );

    expect(
      result.current.isAuthenticated
    ).toBe(true);
  });

  it("should ignore a pending login response after logout", async () => {
    let resolveLogin!: (
      value: Awaited<ReturnType<typeof loginUser>>
    ) => void;

    vi.mocked(loginUser).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        })
    );

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: createWrapper() }
    );

    let pendingLogin!: Promise<
      Awaited<ReturnType<typeof loginUser>>
    >;

    act(() => {
      pendingLogin = result.current.login({
        email: "test@example.com",
        password: "Password123",
      });
    });

    act(() => {
      result.current.logout();
    });

    await act(async () => {
      resolveLogin({
        challengeId: "late-challenge",
        email: "test@example.com",
        purpose: "login",
      });

      await pendingLogin;
    });

    expect(getToken()).toBeNull();

    expect(result.current.status).toBe(
      "anonymous"
    );

    expect(result.current.user).toBeNull();

    expect(
      result.current.isAuthenticated
    ).toBe(false);
  });
});