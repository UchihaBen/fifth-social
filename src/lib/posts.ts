import { prisma } from "./prisma";
import { postInclude } from "./serializers";

export async function findPostWithBookmark(postId: string, userId?: string) {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: postInclude,
  });
  if (!post) return null;

  let bookmarked = false;
  if (userId) {
    const bookmark = await prisma.bookmark.findUnique({
      where: { userId_postId: { userId, postId } },
    });
    bookmarked = Boolean(bookmark);
  }

  return { post, bookmarked };
}
