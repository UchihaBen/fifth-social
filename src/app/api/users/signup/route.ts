import { NextRequest, NextResponse } from "next/server";
import { hashPassword, signToken, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serializeUser } from "@/lib/serializers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password, name, gender, dateOfBirth } = body;

    if (!email || !password || !name) {
      return NextResponse.json(
        { message: "Thiếu thông tin đăng ký" },
        { status: 400 }
      );
    }

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      return NextResponse.json(
        { message: "Email đã tồn tại" },
        { status: 400 }
      );
    }

    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash: await hashPassword(password),
        gender: gender ?? "male",
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
      },
    });

    const token = signToken(user.id);
    return NextResponse.json({
      message: "Đăng ký thành công",
      data: { token, user: serializeUser(user) },
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ message: "Lỗi server" }, { status: 500 });
  }
}
