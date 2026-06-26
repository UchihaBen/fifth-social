import { prisma } from "./prisma";

type NotificationType = "like_post" | "comment_post" | "follow_user" | "share_post";

export async function createNotification(params: {
  userId: string;
  actorId: string;
  type: NotificationType;
  entityId: string;
  entityType?: string;
}) {
  if (params.userId === params.actorId) return;

  await prisma.notification.create({
    data: {
      userId: params.userId,
      actorId: params.actorId,
      type: params.type,
      entityId: params.entityId,
      entityType: params.entityType ?? "post",
    },
  });
}
