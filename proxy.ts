import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

type Role = "USAGER" | "CHAUFFEUR" | "ADMIN";

type JwtPayload = {
  id: number;
  role: Role;
  email: string;
};

const ROLE_HOME: Record<Role, string> = {
  USAGER: "/user",
  CHAUFFEUR: "/chauffeur",
  ADMIN: "/dashboard",
};

const PROTECTED: { prefix: string; roles: Role[] }[] = [
  { prefix: "/user", roles: ["USAGER"] },
  { prefix: "/chauffeur", roles: ["CHAUFFEUR"] },
  { prefix: "/dashboard", roles: ["ADMIN"] },
];

async function decode(token: string): Promise<JwtPayload | null> {
  try {
    if (!process.env.JWT_SECRET) return null;
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as JwtPayload;
  } catch {
    return null;
  }
}

function clearAndRedirect(request: NextRequest, path: string) {
  const res = NextResponse.redirect(new URL(path, request.url));
  res.cookies.delete("token");
  return res;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("token")?.value;
  const payload = token ? await decode(token) : null;

  // -----------------------------
  // 1. PAGES PUBLIQUES (login / accueil)
  // -----------------------------
  // Utilisateur deja connecte -> on le renvoie vers son espace.
  if (pathname === "/login" || pathname === "/") {
    if (payload) {
      return NextResponse.redirect(new URL(ROLE_HOME[payload.role], request.url));
    }
    return NextResponse.next();
  }

  // -----------------------------
  // 2. ROUTES PROTEGEES
  // -----------------------------
  const matched = PROTECTED.find((p) => pathname.startsWith(p.prefix));

  if (matched) {
    // Pas de token -> login
    if (!payload) {
      return clearAndRedirect(request, "/login");
    }

    // Mauvais role -> espace correspondant a son role
    if (!matched.roles.includes(payload.role)) {
      return NextResponse.redirect(new URL(ROLE_HOME[payload.role], request.url));
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/user/:path*", "/chauffeur/:path*", "/dashboard/:path*"],
};
