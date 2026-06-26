import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serializeProfileUser } from "@/lib/serializers";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          posts: true,
          followers: true,
          following: true,
          bookmarks: true,
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ message: "Không tìm thấy user" }, { status: 404 });
  }

  const follow = await prisma.follow.findUnique({
    where: {
      followerId_followingId: {
        followerId: authUser.id,
        followingId: id,
      },
    },
  });

  return NextResponse.json({
    message: "OK",
    data: {
      isFollowing: Boolean(follow),
      user: serializeProfileUser(user),
    },
  });
}
