import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serializeUser } from "@/lib/serializers";
import { saveUpload } from "@/lib/uploads";

export async function PUT(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData();
  const cover = formData.get("cover");
  if (!(cover instanceof File) || cover.size === 0) {
    return NextResponse.json({ message: "Thiếu file ảnh bìa" }, { status: 400 });
  }

  const coverUrl = await saveUpload(cover, "cover");
  const user = await prisma.user.update({
    where: { id: authUser.id },
    data: { cover: coverUrl },
  });

  return NextResponse.json({
    message: "Cập nhật ảnh bìa thành công",
    data: { cover: coverUrl, user: serializeUser(user) },
  });
}
