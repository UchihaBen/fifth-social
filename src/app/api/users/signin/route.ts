import { NextRequest, NextResponse } from "next/server";
import { signToken, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serializeUser } from "@/lib/serializers";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json(
        { message: "Email hoặc mật khẩu không đúng" },
        { status: 401 }
      );
    }

    const token = signToken(user.id);
    return NextResponse.json({
      message: "Đăng nhập thành công",
      data: { token, user: serializeUser(user) },
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ message: "Lỗi server" }, { status: 500 });
  }
}
