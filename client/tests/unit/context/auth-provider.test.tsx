import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  act,
  renderHook,
} from "@testing-library/react";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import type { ReactNode } from "react";

import { AuthProvider } from "../../../src/providers/AuthProvider";
import { useAuth } from "../../../src/hooks/useAuth";

import { loginUser } from "../../../src/api/auth.api";

import {
  getToken,
  saveToken,
} from "../../../src/utils/token-storage";

vi.mock("../../../src/api/auth.api", () => ({
  loginUser: vi.fn(),
  getCurrentUser: vi.fn(),
}));

const mockUser = {
  id: "user-123",
  name: "Test User",
  email: "test@example.com",
  role: "customer" as const,
};

const credentials = {
  email: "test@example.com",
  password: "Password123",
};

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  });

  function Wrapper({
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
  }

  return {
    Wrapper,
    queryClient,
  };
}

describe("AuthProvider", () => {
  it("should initially be anonymous without a token", () => {
    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: Wrapper }
    );

    expect(result.current.user).toBeNull();

    expect(
      result.current.isAuthenticated
    ).toBe(false);

    expect(result.current.status).toBe(
      "anonymous"
    );
  });

  it("should authenticate a user after successful login", async () => {
    vi.mocked(loginUser).mockResolvedValue({
      challengeId: "challenge-123",
      email: mockUser.email,
      purpose: "login",
    });

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: Wrapper }
    );

    await act(async () => {
      await result.current.login(credentials);
    });

    expect(result.current.user).toBeNull();
    act(() => result.current.completeLogin({ token: "mock-token", user: mockUser }));

    expect(result.current.user).toEqual(mockUser);

    expect(
      result.current.isAuthenticated
    ).toBe(true);

    expect(result.current.status).toBe(
      "authenticated"
    );
  });

  it("does not persist a JWT before OTP verification", async () => {
    vi.mocked(loginUser).mockResolvedValue({
      challengeId: "challenge-123",
      email: mockUser.email,
      purpose: "login",
    });

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: Wrapper }
    );

    await act(async () => {
      await result.current.login(credentials);
    });

    expect(getToken()).toBeNull();
  });

  it("should pass credentials to the login API", async () => {
    vi.mocked(loginUser).mockResolvedValue({
      challengeId: "challenge-123",
      email: mockUser.email,
      purpose: "login",
    });

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: Wrapper }
    );

    await act(async () => {
      await result.current.login(credentials);
    });

    expect(loginUser).toHaveBeenCalledWith(
      credentials
    );
  });

  it("should support admin authentication", async () => {
    vi.mocked(loginUser).mockResolvedValue({
      challengeId: "challenge-admin",
      email: mockUser.email,
      purpose: "login",
    });

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: Wrapper }
    );

    await act(async () => {
      await result.current.login(credentials);
    });

    act(() => result.current.completeLogin({ token: "admin-token", user: { ...mockUser, role: "admin" } }));

    expect(result.current.user?.role).toBe(
      "admin"
    );
  });

  it("should remain anonymous after failed login", async () => {
    vi.mocked(loginUser).mockRejectedValue(
      new Error("Invalid credentials")
    );

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: Wrapper }
    );

    await act(async () => {
      await expect(
        result.current.login(credentials)
      ).rejects.toThrow("Invalid credentials");
    });

    expect(result.current.user).toBeNull();

    expect(
      result.current.isAuthenticated
    ).toBe(false);

    expect(getToken()).toBeNull();
  });

  it("should clear authentication state during logout", async () => {
    vi.mocked(loginUser).mockResolvedValue({
      challengeId: "challenge-123",
      email: mockUser.email,
      purpose: "login",
    });

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: Wrapper }
    );

    await act(async () => {
      await result.current.login(credentials);
    });

    act(() => {
      result.current.logout();
    });

    expect(result.current.user).toBeNull();

    expect(
      result.current.isAuthenticated
    ).toBe(false);

    expect(result.current.status).toBe(
      "anonymous"
    );
  });

  it("should remove the stored token during logout", () => {
    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: Wrapper }
    );

    saveToken("mock-token");

    act(() => {
      result.current.logout();
    });

    expect(getToken()).toBeNull();
  });

  it("should clear cached private data during logout", () => {
    const { Wrapper, queryClient } =
      createWrapper();

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: Wrapper }
    );

    queryClient.setQueryData(
      ["my-bookings"],
      [{ id: "booking-123" }]
    );

    act(() => {
      result.current.logout();
    });

    expect(
      queryClient.getQueryData(["my-bookings"])
    ).toBeUndefined();
  });

  it("should allow repeated logout", () => {
    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: Wrapper }
    );

    act(() => {
      result.current.logout();
      result.current.logout();
    });

    expect(result.current.status).toBe(
      "anonymous"
    );
  });

  it("should not authenticate when token storage fails", async () => {
    vi.mocked(loginUser).mockResolvedValue({
      challengeId: "challenge-123",
      email: mockUser.email,
      purpose: "login",
    });

    vi.spyOn(
      Storage.prototype,
      "setItem"
    ).mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: Wrapper }
    );

    await act(async () => {
      await result.current.login(credentials);
      expect(() => result.current.completeLogin({ token: "mock-token", user: mockUser })).toThrow("Storage unavailable");
    });

    expect(result.current.user).toBeNull();

    expect(
      result.current.isAuthenticated
    ).toBe(false);
  });

  it("should throw when useAuth is used outside AuthProvider", () => {
    expect(() => {
      renderHook(() => useAuth());
    }).toThrow(
      "useAuth must be used within an AuthProvider"
    );
  });
});
