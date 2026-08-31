import { cookies } from "next/headers";

export async function POST() {
  try {
    const cookieStore = cookies();
    (await cookieStore).delete("token");
    return new Response(JSON.stringify({ message: "Logged out successfully" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "An error occurred during logout" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}