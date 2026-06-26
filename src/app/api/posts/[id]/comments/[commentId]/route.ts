import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serializeComment } from "@/lib/serializers";

type RouteParams = { params: Promise<{ id: string; commentId: string }> };

async function getComment(postId: string, commentId: string) {
  return prisma.comment.findFirst({
    where: { id: commentId, postId },
    include: { author: true },
  });
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id: postId, commentId } = await params;
  const comment = await getComment(postId, commentId);
  if (!comment) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  if (comment.authorId !== authUser.id) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const updated = await prisma.comment.update({
    where: { id: commentId },
    data: { content: String(body.content ?? comment.content) },
    include: { author: true, likes: true, _count: { select: { replies: true } } },
  });

  return NextResponse.json({
    message: "OK",
    data: { comment: serializeComment(updated) },
  });
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id: postId, commentId } = await params;
  const comment = await getComment(postId, commentId);
  if (!comment) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  if (comment.authorId !== authUser.id) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  await prisma.comment.delete({ where: { id: commentId } });
  return NextResponse.json({ message: "Đã xóa comment" });
}
