import { NextRequest } from "next/server";
import jwt from "jsonwebtoken";

export type AuthUser = {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: "USAGER" | "CHAUFFEUR" | "ADMIN";
};

export function getAuthUser(request: NextRequest): AuthUser | null {
  const token = request.cookies.get("token")?.value;

  if (!token || !process.env.JWT_SECRET) {
    return null;
  }

  try {
    return jwt.verify(token, process.env.JWT_SECRET) as AuthUser;
  } catch {
    return null;
  }
}