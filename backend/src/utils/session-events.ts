type SessionExpirationListener = () => void;

const listeners =
  new Set<SessionExpirationListener>();

export function subscribeToSessionExpiration(
  listener: SessionExpirationListener
): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function notifySessionExpiration(): void {
  for (const listener of [...listeners]) {
    listener();
  }
}