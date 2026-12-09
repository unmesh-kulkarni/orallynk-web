import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { supabaseEnv } from '@/db/env';
import { safeNext } from '@/lib/auth/redirect';

function withSession(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach((cookie) => {
    to.cookies.set(cookie);
  });
  for (const name of ['cache-control', 'expires', 'pragma']) {
    const value = from.headers.get(name);
    if (value) to.headers.set(name, value);
  }
  return to;
}

function isPublic(pathname: string) {
  return pathname === '/signin' || pathname.startsWith('/auth/');
}

/** Refresh the auth cookie, then keep signed-out people off private pages and signed-in people off /signin. */
export async function updateSession(request: NextRequest) {
  const env = supabaseEnv();

  let supabaseResponse = NextResponse.next({ request });
  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([key, value]) => {
          supabaseResponse.headers.set(key, value);
        });
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const authed = typeof data?.claims?.sub === 'string';
  const { pathname } = request.nextUrl;

  if (!authed && !isPublic(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = '/signin';
    url.search = '';
    const next = `${pathname}${request.nextUrl.search}`;
    if (next !== '/') url.searchParams.set('next', next);
    return withSession(supabaseResponse, NextResponse.redirect(url));
  }

  if (authed && pathname === '/signin') {
    const next = safeNext(request.nextUrl.searchParams.get('next'));
    return withSession(
      supabaseResponse,
      NextResponse.redirect(new URL(next, request.url))
    );
  }

  return supabaseResponse;
}
