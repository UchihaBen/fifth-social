import { NextRequest, NextResponse } from "next/server";
import { assertConversationMember } from "@/lib/chat";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  paginationMeta,
  serializeMessage,
} from "@/lib/serializers";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const member = await assertConversationMember(id, authUser.id);
  if (!member) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? 1));
  const limit = Math.min(50, Number(req.nextUrl.searchParams.get("limit") ?? 30));
  const skip = (page - 1) * limit;

  const [total, messages] = await Promise.all([
    prisma.message.count({ where: { conversationId: id } }),
    prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: { sender: true },
    }),
  ]);

  await prisma.conversationMember.update({
    where: {
      conversationId_userId: { conversationId: id, userId: authUser.id },
    },
    data: { lastReadAt: new Date() },
  });

  return NextResponse.json({
    message: "OK",
    data: {
      messages: messages.reverse().map(serializeMessage),
    },
    meta: paginationMeta(page, limit, total),
  });
}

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

  const body = await req.json();
  const text = (body.body as string | undefined)?.trim();
  if (!text) {
    return NextResponse.json({ message: "Nội dung trống" }, { status: 400 });
  }

  const [message] = await prisma.$transaction([
    prisma.message.create({
      data: {
        conversationId: id,
        senderId: authUser.id,
        body: text.slice(0, 4000),
      },
      include: { sender: true },
    }),
    prisma.conversation.update({
      where: { id },
      data: { updatedAt: new Date() },
    }),
  ]);

  return NextResponse.json({
    message: "Created",
    data: { message: serializeMessage(message) },
  });
}
