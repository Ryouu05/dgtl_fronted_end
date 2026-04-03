import { isAdmin } from '@/utils/auth';

export function getCurrentUserId(): string {
  return localStorage.getItem('userId') || sessionStorage.getItem('userId') || '';
}

export function isOwnedByCurrentUser(ownerId?: string | null): boolean {
  if (!ownerId) {
    return false;
  }
  return ownerId === getCurrentUserId();
}

export function canManageResource(ownerId?: string | null): boolean {
  if (isAdmin()) {
    return true;
  }
  return isOwnedByCurrentUser(ownerId);
}
