export const TOKEN_STORAGE_KEY =
  "abhivyakti-auth-token";

// Prevent reuse of a token if its removal fails.
let tokenBlocked = false;

export function getToken(): string | null {
  if (tokenBlocked) {
    return null;
  }

  try {
    const token = sessionStorage.getItem(
      TOKEN_STORAGE_KEY
    );

    if (!token || !token.trim()) {
      return null;
    }

    return token;
  } catch {
    return null;
  }
}

export function saveToken(token: string): void {
  if (!token.trim()) {
    throw new Error(
      "Authentication token cannot be empty"
    );
  }

  sessionStorage.setItem(
    TOKEN_STORAGE_KEY,
    token
  );

  // Unblock only after successful storage.
  tokenBlocked = false;
}

export function removeToken(): void {
  // Block immediately, even if storage removal fails.
  tokenBlocked = true;

  sessionStorage.removeItem(
    TOKEN_STORAGE_KEY
  );

  tokenBlocked = false;
}