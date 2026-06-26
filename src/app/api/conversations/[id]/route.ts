import { NextRequest, NextResponse } from "next/server";
import { assertConversationMember } from "@/lib/chat";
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

  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: conversationInclude,
  });

  if (!conversation) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    message: "OK",
    data: { conversation: serializeConversation(conversation, authUser.id) },
  });
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const member = await assertConversationMember(id, authUser.id);
  if (!member || member.role !== "admin") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const name = (body.name as string | undefined)?.trim();

  const conversation = await prisma.conversation.update({
    where: { id },
    data: { ...(name ? { name } : {}) },
    include: conversationInclude,
  });

  return NextResponse.json({
    message: "Updated",
    data: { conversation: serializeConversation(conversation, authUser.id) },
  });
}
