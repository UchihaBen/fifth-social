import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { postInclude, serializePost } from "@/lib/serializers";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id: sharedPostId } = await params;
  const original = await prisma.post.findUnique({ where: { id: sharedPostId } });
  if (!original) {
    return NextResponse.json({ message: "Không tìm thấy bài viết" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const text = String(body.body ?? "");

  const post = await prisma.post.create({
    data: {
      body: text,
      privacy: "public",
      authorId: authUser.id,
      sharedPostId,
    },
    include: postInclude,
  });

  await createNotification({
    userId: original.authorId,
    actorId: authUser.id,
    type: "share_post",
    entityId: sharedPostId,
  });

  return NextResponse.json({
    message: "Chia sẻ thành công",
    data: { post: serializePost(post) },
  });
}
