import { NextRequest, NextResponse } from "next/server";
import {
  assertConversationMember,
  canMessageUser,
} from "@/lib/chat";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serializeConversation } from "@/lib/serializers";

type RouteParams = { params: Promise<{ id: string }> };

const conversationInclude = {
  members: { include: { user: true } },
  messages: {
    orderBy: { createdAt: "desc" as const },
    take: 1,
    include: { sender: true },
  },
};

export async function POST(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const member = await assertConversationMember(id, authUser.id);
  if (!member) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const conversation = await prisma.conversation.findUnique({ where: { id } });
  if (!conversation || conversation.type !== "GROUP") {
    return NextResponse.json(
      { message: "Chỉ thêm thành viên vào nhóm" },
      { status: 400 },
    );
  }

  if (member.role !== "admin") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const memberIds = (body.memberIds as string[] | undefined) ?? [];

  for (const userId of memberIds) {
    if (userId === authUser.id) continue;
    if (!(await canMessageUser(authUser.id, userId))) {
      return NextResponse.json(
        { message: "Chỉ mời được bạn bè đã follow" },
        { status: 403 },
      );
    }

    await prisma.conversationMember.upsert({
      where: {
        conversationId_userId: { conversationId: id, userId },
      },
      update: {},
      create: {
        conversationId: id,
        userId,
        role: "member",
      },
    });
  }

  const updated = await prisma.conversation.update({
    where: { id },
    data: { updatedAt: new Date() },
    include: conversationInclude,
  });

  return NextResponse.json({
    message: "OK",
    data: { conversation: serializeConversation(updated, authUser.id) },
  });
}
