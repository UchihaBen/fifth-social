import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { postInclude, serializePost } from "@/lib/serializers";
import { saveUpload } from "@/lib/uploads";

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData();
  const body = String(formData.get("body") ?? "");
  const privacy = String(formData.get("privacy") ?? "public");
  const imageFile = formData.get("image");

  let imageUrl: string | undefined;

  if (imageFile && imageFile instanceof File && imageFile.size > 0) {
    imageUrl = await saveUpload(imageFile, "post");
  }

  const post = await prisma.post.create({
    data: {
      body,
      image: imageUrl,
      privacy,
      authorId: authUser.id,
    },
    include: postInclude,
  });

  return NextResponse.json({
    message: "Đăng bài thành công",
    data: { post: serializePost(post) },
  });
}
