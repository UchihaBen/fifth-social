import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { password, newPassword } = await req.json();
  const user = await prisma.user.findUnique({ where: { id: authUser.id } });
  if (!user) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  if (!(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json(
      { message: "Mật khẩu hiện tại không đúng" },
      { status: 400 },
    );
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: authUser.id },
    data: { passwordHash },
  });

  return NextResponse.json({ message: "Đổi mật khẩu thành công" });
}
