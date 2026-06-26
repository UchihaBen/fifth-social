import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serializeUser } from "@/lib/serializers";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const limit = Number(req.nextUrl.searchParams.get("limit") ?? 20);
  const users = await prisma.user.findMany({
    where: { id: { not: authUser.id } },
    take: limit,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    message: "OK",
    data: { users: users.map(serializeUser) },
  });
}
