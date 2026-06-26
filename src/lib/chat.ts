import { prisma } from "./prisma";

export function buildDmKey(userIdA: string, userIdB: string) {
  return [userIdA, userIdB].sort().join("_");
}

export async function isFollowing(userId: string, targetId: string) {
  const follow = await prisma.follow.findUnique({
    where: {
      followerId_followingId: { followerId: userId, followingId: targetId },
    },
  });
  return Boolean(follow);
}

export async function canMessageUser(userId: string, targetId: string) {
  if (userId === targetId) return false;
  const [aFollowsB, bFollowsA] = await Promise.all([
    isFollowing(userId, targetId),
    isFollowing(targetId, userId),
  ]);
  return aFollowsB || bFollowsA;
}

export async function getConversationMember(
  conversationId: string,
  userId: string,
) {
  return prisma.conversationMember.findUnique({
    where: {
      conversationId_userId: { conversationId, userId },
    },
  });
}

export async function assertConversationMember(
  conversationId: string,
  userId: string,
) {
  const member = await getConversationMember(conversationId, userId);
  if (!member) return null;
  return member;
}
