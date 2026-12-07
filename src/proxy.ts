import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { stagingSkipLogin } from "@/lib/staging-user";

const PROTECTED_PREFIXES = ["/watchlist"];
// The Signals lab itself needs a sign-in; its indicator guide and unsubscribe page don't.
const PROTECTED_EXACT = ["/signals"];

/** Pages a signed-out visitor is sent to /login from. */
export const isProtectedPath = (path: string) => PROTECTED_EXACT.includes(path) || PROTECTED_PREFIXES.some((p) => path.startsWith(p));

export async function proxy(request: NextRequest) {
  // Staging test mode: everyone is the test user, so there's no session to refresh or check.
  if (stagingSkipLogin()) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    }
  );

  // Refreshes the session token if needed — required on every request per
  // @supabase/ssr's Next.js App Router pattern, or sessions silently expire. getClaims() refreshes
  // an expired token the same way getUser() does, then checks the JWT's signature locally against
  // the project's cached public keys (asymmetric signing keys), so a signed-in page costs no Auth
  // round trip. With a legacy HS256 secret it falls back to getUser() by itself.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub ? data.claims : null;

  const path = request.nextUrl.pathname;
  if (isProtectedPath(path) && !user) {
    const loginUrl = new URL("/login", request.url);
    // The whole path with its query, so a deep link (a stock's signals, a watchlist tab) survives the sign-in.
    loginUrl.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

// Not run on the public, cached content pages and the public read-only APIs: they read no session
// on the server (the header reads it in the browser, and the browser's Supabase client refreshes
// the token), and a session check there would add a Supabase Auth round trip before every cached
// page. Every other page and API still runs it, so sessions stay fresh where the server reads them.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|company/|sector/|companies(?:/|$)|connections(?:/|$)|docs/|baskets/industry/|signals/indicators|api/stock/|api/episodes|robots\\.txt|sitemap\\.xml|llms\\.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
