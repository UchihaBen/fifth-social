import { NextRequest, NextResponse } from "next/server";
import {
  assertConversationMember,
  buildDmKey,
  canMessageUser,
} from "@/lib/chat";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serializeConversation } from "@/lib/serializers";

const conversationInclude = {
  members: { include: { user: true } },
  messages: {
    orderBy: { createdAt: "desc" as const },
    take: 1,
    include: { sender: true },
  },
};

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const memberships = await prisma.conversationMember.findMany({
    where: { userId: authUser.id },
    include: {
      conversation: { include: conversationInclude },
    },
    orderBy: { conversation: { updatedAt: "desc" } },
  });

  const conversations = await Promise.all(
    memberships.map(async (m) => {
      const lastRead = m.lastReadAt ?? new Date(0);
      const unreadCount = await prisma.message.count({
        where: {
          conversationId: m.conversationId,
          createdAt: { gt: lastRead },
          senderId: { not: authUser.id },
        },
      });

      return serializeConversation(
        m.conversation,
        authUser.id,
        unreadCount,
      );
    }),
  );

  return NextResponse.json({
    message: "OK",
    data: { conversations },
  });
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const type = body.type as "DIRECT" | "GROUP";
  const memberIds = (body.memberIds as string[] | undefined) ?? [];
  const name = (body.name as string | undefined)?.trim();

  if (type === "DIRECT") {
    const targetId = memberIds[0];
    if (!targetId) {
      return NextResponse.json(
        { message: "Chọn người để nhắn tin" },
        { status: 400 },
      );
    }

    if (!(await canMessageUser(authUser.id, targetId))) {
      return NextResponse.json(
        { message: "Bạn cần kết bạn (follow) trước khi nhắn tin" },
        { status: 403 },
      );
    }

    const dmKey = buildDmKey(authUser.id, targetId);
    const existing = await prisma.conversation.findUnique({
      where: { dmKey },
      include: conversationInclude,
    });

    if (existing) {
      return NextResponse.json({
        message: "OK",
        data: { conversation: serializeConversation(existing, authUser.id) },
      });
    }

    const conversation = await prisma.conversation.create({
      data: {
        type: "DIRECT",
        dmKey,
        createdById: authUser.id,
        members: {
          create: [
            { userId: authUser.id, role: "member" },
            { userId: targetId, role: "member" },
          ],
        },
      },
      include: conversationInclude,
    });

    return NextResponse.json({
      message: "Created",
      data: { conversation: serializeConversation(conversation, authUser.id) },
    });
  }

  if (type === "GROUP") {
    const uniqueIds = [...new Set([authUser.id, ...memberIds])];
    if (uniqueIds.length < 2) {
      return NextResponse.json(
        { message: "Nhóm cần ít nhất 2 thành viên" },
        { status: 400 },
      );
    }

    for (const id of memberIds) {
      if (id === authUser.id) continue;
      if (!(await canMessageUser(authUser.id, id))) {
        return NextResponse.json(
          { message: "Chỉ mời được bạn bè đã follow" },
          { status: 403 },
        );
      }
    }

    const conversation = await prisma.conversation.create({
      data: {
        type: "GROUP",
        name: name || "Nhóm mới",
        createdById: authUser.id,
        members: {
          create: uniqueIds.map((userId) => ({
            userId,
            role: userId === authUser.id ? "admin" : "member",
          })),
        },
      },
      include: conversationInclude,
    });

    return NextResponse.json({
      message: "Created",
      data: { conversation: serializeConversation(conversation, authUser.id) },
    });
  }

  return NextResponse.json({ message: "Invalid type" }, { status: 400 });
}
