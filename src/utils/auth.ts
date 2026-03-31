export type UserRole = "admin" | "user";

const ADMIN_ROLE_VALUES = ["0", "admin"] as const;
const USER_ROLE_VALUE = "1" as const;
const AUTH_EXPIRE_AT_KEY = "authExpireAt";

function readAuthValue(key: string): string {
  return localStorage.getItem(key) || sessionStorage.getItem(key) || "";
}

function clearAuthStorage() {
  const keys = ["token", "refreshToken", "isLoggedIn", "username", "userRole", "userId", AUTH_EXPIRE_AT_KEY];
  keys.forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
}

function isAuthExpired(): boolean {
  const rawExpireAt = readAuthValue(AUTH_EXPIRE_AT_KEY);
  if (!rawExpireAt) {
    return false;
  }
  const expireAt = Number(rawExpireAt);
  if (!Number.isFinite(expireAt)) {
    return false;
  }
  return Date.now() > expireAt;
}

export function getUserRole(): UserRole {
  const role = readAuthValue("userRole").toLowerCase();
  return ADMIN_ROLE_VALUES.includes(role as (typeof ADMIN_ROLE_VALUES)[number]) ? "admin" : "user";
}

export function isAdmin(): boolean {
  const role = readAuthValue("userRole").toLowerCase();
  return ADMIN_ROLE_VALUES.includes(role as (typeof ADMIN_ROLE_VALUES)[number]);
}

export function setUserRole(role: UserRole): void {
  const roleValue = role === "admin" ? ADMIN_ROLE_VALUES[0] : USER_ROLE_VALUE;
  localStorage.setItem("userRole", roleValue);
  sessionStorage.setItem("userRole", roleValue);
  window.location.reload();
}

export function clearUserRole(): void {
  localStorage.removeItem("userRole");
  sessionStorage.removeItem("userRole");
  window.location.reload();
}

export function isLoggedIn(): boolean {
  if (isAuthExpired()) {
    clearAuthStorage();
    return false;
  }

  const isLogged = readAuthValue("isLoggedIn") === "true";
  const token = readAuthValue("token");
  return isLogged && !!token;
}

export function logout(): void {
  clearAuthStorage();
  window.location.href = "/#/login";
}
