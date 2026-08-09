import { api } from "./api";

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
}

export async function loginUser(email: string, password: string): Promise<TokenResponse> {
  const data = await api.post<TokenResponse>("/auth/login", { email, password });
  localStorage.setItem("rb_access_token", data.access_token);
  return data;
}

export function logout() {
  localStorage.removeItem("rb_access_token");
  if (typeof window !== "undefined") {
    window.location.href = "/login";
  }
}

export function isLoggedIn(): boolean {
  return typeof window !== "undefined" && !!localStorage.getItem("rb_access_token");
}
