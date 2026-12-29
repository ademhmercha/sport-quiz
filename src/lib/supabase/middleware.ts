import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  const lock = request.cookies.get("eleve_lock")?.value;
  const path = request.nextUrl.pathname;

  if (lock) {
    if (path !== "/eleve") {
      if (path.startsWith("/api/")) {
        const allowed =
          path === "/api/reponses" ||
          path === "/api/mode/exit" ||
          path.startsWith("/api/pin/");
        if (!allowed) return NextResponse.json({ error: "Mode élève actif" }, { status: 403 });
      } else {
        const url = request.nextUrl.clone();
        url.pathname = "/eleve";
        url.search = "";
        return NextResponse.redirect(url);
      }
    }
  }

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
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isApi = path.startsWith("/api/");
  const isLogin = path === "/login";

  if (!user) {
    if (isLogin) return response;
    if (isApi) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return response;
}
