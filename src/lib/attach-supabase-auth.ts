import { createMiddleware } from '@tanstack/react-start';

export const attachSupabaseAuth = createMiddleware({ type: 'function' }).client(async ({ next }) => {
  const { supabase } = await import('./supabase');
  const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
  const headers = new Headers();
  if (data.session?.access_token) headers.set('Authorization', `Bearer ${data.session.access_token}`);
  return next({ headers });
});
