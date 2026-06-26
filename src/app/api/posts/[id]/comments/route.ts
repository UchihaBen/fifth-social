import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { paginationMeta, serializeComment } from "@/lib/serializers";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? 1));
  const limit = Math.min(50, Number(req.nextUrl.searchParams.get("limit") ?? 10));
  const skip = (page - 1) * limit;

  const [total, comments] = await Promise.all([
    prisma.comment.count({ where: { postId: id, parentId: null } }),
    prisma.comment.findMany({
      where: { postId: id, parentId: null },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: { author: true, likes: true, _count: { select: { replies: true } } },
    }),
  ]);

  return NextResponse.json({
    message: "OK",
    data: { comments: comments.map(serializeComment) },
    meta: paginationMeta(page, limit, total),
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const contentType = req.headers.get("content-type") ?? "";
  let content = "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    content = String(formData.get("content") ?? "");
  } else {
    const body = await req.json();
    content = body.content ?? body.body ?? "";
  }

  const comment = await prisma.comment.create({
    data: {
      content,
      postId: id,
      authorId: authUser.id,
    },
    include: { author: true, likes: true, _count: { select: { replies: true } } },
  });

  const post = await prisma.post.findUnique({ where: { id } });
  if (post) {
    await createNotification({
      userId: post.authorId,
      actorId: authUser.id,
      type: "comment_post",
      entityId: id,
    });
  }

  return NextResponse.json({
    message: "OK",
    data: { comment: serializeComment(comment) },
  });
}
