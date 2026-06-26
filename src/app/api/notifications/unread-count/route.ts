import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const unreadCount = await prisma.notification.count({
    where: { userId: authUser.id, read: false },
  });

  return NextResponse.json({
    message: "OK",
    data: { unreadCount, count: unreadCount },
  });
}
