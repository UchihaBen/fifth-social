import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paginationMeta, serializeComment } from "@/lib/serializers";
import { saveUpload } from "@/lib/uploads";

type RouteParams = { params: Promise<{ id: string; commentId: string }> };

export async function GET(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id: postId, commentId } = await params;
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? 1));
  const limit = Math.min(50, Number(req.nextUrl.searchParams.get("limit") ?? 10));
  const skip = (page - 1) * limit;

  const [total, replies] = await Promise.all([
    prisma.comment.count({ where: { postId, parentId: commentId } }),
    prisma.comment.findMany({
      where: { postId, parentId: commentId },
      orderBy: { createdAt: "asc" },
      skip,
      take: limit,
      include: { author: true, likes: true },
    }),
  ]);

  return NextResponse.json({
    message: "OK",
    data: { replies: replies.map(serializeComment) },
    meta: paginationMeta(page, limit, total),
  });
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id: postId, commentId } = await params;
  const parent = await prisma.comment.findFirst({
    where: { id: commentId, postId },
  });
  if (!parent) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const contentType = req.headers.get("content-type") ?? "";
  let content = "";
  let imageUrl: string | undefined;

  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    content = String(formData.get("content") ?? "");
    const imageFile = formData.get("image");
    if (imageFile instanceof File && imageFile.size > 0) {
      imageUrl = await saveUpload(imageFile, "comment");
    }
  } else {
    const body = await req.json();
    content = body.content ?? body.body ?? "";
  }

  const reply = await prisma.comment.create({
    data: {
      content,
      image: imageUrl,
      postId,
      authorId: authUser.id,
      parentId: commentId,
    },
    include: { author: true, likes: true },
  });

  return NextResponse.json({
    message: "OK",
    data: { comment: serializeComment(reply) },
  });
}
