import { getFullImageUrl } from "@/utils/image";

export type UserRole = "admin" | "user";

const ADMIN_ROLE_VALUES = ["0", "admin"] as const;
const USER_ROLE_VALUE = "1" as const;
const AUTH_EXPIRE_AT_KEY = "authExpireAt";

function readAuthValue(key: string): string {
  return localStorage.getItem(key) || sessionStorage.getItem(key) || "";
}

export function getAuthValue(key: string): string {
  return readAuthValue(key);
}

function clearAuthStorage() {
  const keys = [
    "token",
    "refreshToken",
    "isLoggedIn",
    "username",
    "displayName",
    "avatarUrl",
    "userRole",
    "userId",
    "userAppKey",
    AUTH_EXPIRE_AT_KEY,
  ];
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

export function getCurrentUserId(): string {
  return readAuthValue("userId");
}

export function getCurrentUsername(): string {
  return readAuthValue("username");
}

export function getCurrentDisplayName(): string {
  return readAuthValue("displayName") || readAuthValue("username");
}

export function getCurrentAvatarUrl(): string {
  return getFullImageUrl(readAuthValue("avatarUrl"));
}

export function syncCurrentUserProfile(profile: {
  userId?: string;
  username?: string;
  displayName?: string;
  avatarUrl?: string;
}): void {
  const entries: Array<[string, string | undefined]> = [
    ["userId", profile.userId],
    ["username", profile.username],
    ["displayName", profile.displayName],
    ["avatarUrl", profile.avatarUrl],
  ];

  entries.forEach(([key, value]) => {
    if (typeof value === "string" && value.trim() !== "") {
      localStorage.setItem(key, value);
      sessionStorage.setItem(key, value);
      return;
    }

    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("auth:profile-updated"));
  }
}

export function logout(): void {
  clearAuthStorage();
  // 使用 replace 避免返回按钮回到之前的页面，并强制重新加载
  window.location.replace("/#/login");
}
