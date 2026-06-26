import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paginationMeta, serializeUser } from "@/lib/serializers";

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? 1));
  const limit = Math.min(50, Number(req.nextUrl.searchParams.get("limit") ?? 20));
  const skip = (page - 1) * limit;

  if (!q) {
    return NextResponse.json({
      message: "OK",
      data: { users: [] },
      meta: paginationMeta(page, limit, 0),
    });
  }

  const where = {
    id: { not: authUser.id },
    OR: [
      { name: { contains: q, mode: "insensitive" as const } },
      { email: { contains: q, mode: "insensitive" as const } },
    ],
  };

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({ where, skip, take: limit, orderBy: { name: "asc" } }),
  ]);

  return NextResponse.json({
    message: "OK",
    data: { users: users.map(serializeUser) },
    meta: paginationMeta(page, limit, total),
  });
}
