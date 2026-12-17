const KEY = 'adminSession';

export const DEMO_ADMIN = { email: 'admin@admin.com', password: '12345678' };

export const ADMIN_PROFILE = { name: 'Admin', role: 'Master Admin', avatar: '/admin/uploads/admin/2022-11-19-6379d3493297b.png' };

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function signIn(email, password, remember) {
  if (email.trim().toLowerCase() !== DEMO_ADMIN.email || password !== DEMO_ADMIN.password) return null;
  const session = { email: DEMO_ADMIN.email, at: Date.now() };
  (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(session));
  return session;
}

export function signOut() {
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
}
