export const TOKEN_STORAGE_KEY =
  "abhivyakti-auth-token";

export function getToken(): string | null {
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
}

export function removeToken(): void {
  sessionStorage.removeItem(
    TOKEN_STORAGE_KEY
  );
}