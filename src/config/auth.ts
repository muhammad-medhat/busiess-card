const SESSION_KEY = "business_card_session";

export function getSessionToken(): string | null {
  return sessionStorage.getItem(SESSION_KEY);
}

export function setSessionToken(token: string): void {
  sessionStorage.setItem(SESSION_KEY, token);
}

export function clearSessionToken(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

export function getAuthHeaders(headers?: HeadersInit): Headers {
  const result = new Headers(headers);

  if (import.meta.env.PROD) {
    const token = getSessionToken();

    if (token) {
      result.set("Authorization", `Bearer ${token}`);
    }
  }

  return result;
}
