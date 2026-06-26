import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { findPostWithBookmark } from "@/lib/posts";
import { prisma } from "@/lib/prisma";
import { postInclude, serializePost } from "@/lib/serializers";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const result = await findPostWithBookmark(id, authUser.id);
  if (!result) {
    return NextResponse.json({ message: "Không tìm thấy bài viết" }, { status: 404 });
  }

  return NextResponse.json({
    message: "OK",
    data: { post: serializePost(result.post, result.bookmarked) },
  });
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.post.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ message: "Không tìm thấy bài viết" }, { status: 404 });
  }
  if (existing.authorId !== authUser.id) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const post = await prisma.post.update({
    where: { id },
    data: { body: String(body.body ?? existing.body) },
    include: postInclude,
  });

  return NextResponse.json({
    message: "Cập nhật thành công",
    data: { post: serializePost(post) },
  });
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.post.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ message: "Không tìm thấy bài viết" }, { status: 404 });
  }
  if (existing.authorId !== authUser.id) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  await prisma.post.delete({ where: { id } });
  return NextResponse.json({ message: "Đã xóa bài viết" });
}
