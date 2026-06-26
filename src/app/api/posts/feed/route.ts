import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paginationMeta, postInclude, serializePost } from "@/lib/serializers";

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const only = req.nextUrl.searchParams.get("only") ?? "following";
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? 1));
  const limit = Math.min(50, Number(req.nextUrl.searchParams.get("limit") ?? 10));
  const skip = (page - 1) * limit;

  let where = {};

  if (only === "me") {
    where = { authorId: authUser.id };
  } else if (only === "following") {
    const follows = await prisma.follow.findMany({
      where: { followerId: authUser.id },
      select: { followingId: true },
    });
    const ids = follows.map((f) => f.followingId);
    where = { authorId: { in: [...ids, authUser.id] } };
  } else {
    where = { privacy: "public" };
  }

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
