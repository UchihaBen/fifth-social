import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paginationMeta, serializeUser } from "@/lib/serializers";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id: postId } = await params;
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? 1));
  const limit = Math.min(50, Number(req.nextUrl.searchParams.get("limit") ?? 20));
  const skip = (page - 1) * limit;

  const [total, likes] = await Promise.all([
    prisma.postLike.count({ where: { postId } }),
    prisma.postLike.findMany({
      where: { postId },
      skip,
      take: limit,
      include: { user: true },
      orderBy: { id: "desc" },
    }),
  ]);

  return NextResponse.json({
    message: "OK",
    data: { users: likes.map((l) => serializeUser(l.user)) },
    meta: paginationMeta(page, limit, total),
  });
}
