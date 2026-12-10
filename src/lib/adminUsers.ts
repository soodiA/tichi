import { apiJson } from './api';

export interface AdminUsers {
  total: number;
  joined_today: number;
  joined_7d: number;
  joined_30d: number;
  active_7d: number;
  results: { name: string; username: string; school_name: string | null; phone: string | null; joined_at: string }[];
}

/** Returns null when the request failed. */
export async function fetchAdminUsers(key: string): Promise<AdminUsers | null> {
  try {
    return await apiJson<AdminUsers>('/api/v1/admin/users', { headers: { 'X-Admin-Key': key } });
  } catch (e) {
    console.error('[admin] users failed', e);
    return null;
  }
}
