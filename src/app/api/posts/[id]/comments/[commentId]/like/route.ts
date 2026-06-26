import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteParams = { params: Promise<{ id: string; commentId: string }> };

export async function PUT(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id: postId, commentId } = await params;
  const comment = await prisma.comment.findFirst({
    where: { id: commentId, postId },
  });
  if (!comment) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const existing = await prisma.commentLike.findUnique({
    where: { commentId_userId: { commentId, userId: authUser.id } },
  });

  if (existing) {
    await prisma.commentLike.delete({ where: { id: existing.id } });
  } else {
    await prisma.commentLike.create({
      data: { commentId, userId: authUser.id },
    });
  }

  return NextResponse.json({ message: "OK" });
}
