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
  const photo = formData.get("photo");
  if (!(photo instanceof File) || photo.size === 0) {
    return NextResponse.json({ message: "Thiếu file ảnh" }, { status: 400 });
  }

  const photoUrl = await saveUpload(photo, "avatar");
  const user = await prisma.user.update({
    where: { id: authUser.id },
    data: { photo: photoUrl },
  });

  return NextResponse.json({
    message: "Cập nhật ảnh đại diện thành công",
    data: { photo: photoUrl, user: serializeUser(user) },
  });
}
