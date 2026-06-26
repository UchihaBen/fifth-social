import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paginationMeta, postInclude, serializePost } from "@/lib/serializers";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id: userId } = await params;
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? 1));
  const limit = Math.min(50, Number(req.nextUrl.searchParams.get("limit") ?? 20));
  const skip = (page - 1) * limit;

  const where = { authorId: userId };
  const [total, posts] = await Promise.all([
    prisma.post.count({ where }),
    prisma.post.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: postInclude,
    }),
  ]);

  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: authUser.id, postId: { in: posts.map((p) => p.id) } },
    select: { postId: true },
  });
  const bookmarkSet = new Set(bookmarks.map((b) => b.postId));

  return NextResponse.json({
    message: "OK",
    data: {
      posts: posts.map((p) => serializePost(p, bookmarkSet.has(p.id))),
    },
    meta: paginationMeta(page, limit, total),
  });
}
