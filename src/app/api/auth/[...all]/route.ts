import { authHandler } from "@/lib/auth-server";

export async function GET(req: Request) { return authHandler(req); }
export async function POST(req: Request) { return authHandler(req); }
