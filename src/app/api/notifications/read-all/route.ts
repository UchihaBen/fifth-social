import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  await prisma.notification.updateMany({
    where: { userId: authUser.id, read: false },
    data: { read: true },
  });

  return NextResponse.json({ message: "OK" });
}
