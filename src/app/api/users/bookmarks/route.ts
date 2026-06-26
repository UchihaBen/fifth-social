import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { paginationMeta, postInclude, serializePost } from "@/lib/serializers";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? 1));
  const limit = Math.min(50, Number(req.nextUrl.searchParams.get("limit") ?? 10));
  const skip = (page - 1) * limit;

  const [total, bookmarks] = await Promise.all([
    prisma.bookmark.count({ where: { userId: authUser.id } }),
    prisma.bookmark.findMany({
      where: { userId: authUser.id },
      orderBy: { id: "desc" },
      skip,
      take: limit,
      include: {
        post: {
          include: postInclude,
        },
      },
    }),
  ]);

  return NextResponse.json({
    message: "OK",
    data: {
      posts: bookmarks.map((b) => serializePost(b.post, true)),
    },
    meta: paginationMeta(page, limit, total),
  });
}
