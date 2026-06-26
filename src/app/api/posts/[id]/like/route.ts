import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.postLike.findUnique({
    where: { postId_userId: { postId: id, userId: authUser.id } },
  });

  if (existing) {
    await prisma.postLike.delete({ where: { id: existing.id } });
  } else {
    await prisma.postLike.create({
      data: { postId: id, userId: authUser.id },
    });
    const post = await prisma.post.findUnique({ where: { id } });
    if (post) {
      await createNotification({
        userId: post.authorId,
        actorId: authUser.id,
        type: "like_post",
        entityId: id,
      });
    }
  }

  return NextResponse.json({ message: "OK" });
}
