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

  const { id: followingId } = await params;
  if (followingId === authUser.id) {
    return NextResponse.json({ message: "Invalid" }, { status: 400 });
  }

  const existing = await prisma.follow.findUnique({
    where: {
      followerId_followingId: {
        followerId: authUser.id,
        followingId,
      },
    },
  });

  if (existing) {
    await prisma.follow.delete({ where: { id: existing.id } });
  } else {
    await prisma.follow.create({
      data: { followerId: authUser.id, followingId },
    });
    await createNotification({
      userId: followingId,
      actorId: authUser.id,
      type: "follow_user",
      entityId: authUser.id,
      entityType: "user",
    });
  }

  return NextResponse.json({ message: "OK" });
}
