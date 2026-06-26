import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paginationMeta, serializeNotification } from "@/lib/serializers";

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? 1));
  const limit = Math.min(50, Number(req.nextUrl.searchParams.get("limit") ?? 10));
  const skip = (page - 1) * limit;
  const unreadParam = req.nextUrl.searchParams.get("unread");

  const where = {
    userId: authUser.id,
    ...(unreadParam === "false" ? { read: false } : {}),
  };

  const [total, notifications] = await Promise.all([
    prisma.notification.count({ where }),
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: { actor: true },
    }),
  ]);

  return NextResponse.json({
    message: "OK",
    data: { notifications: notifications.map(serializeNotification) },
    meta: paginationMeta(page, limit, total),
  });
}
