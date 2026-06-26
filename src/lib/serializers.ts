import type {
  Comment,
  Conversation,
  ConversationMember,
  Message,
  Notification,
  Post,
  PostLike,
  User,
} from "@prisma/client";

type ConversationMemberWithUser = ConversationMember & { user: User };
type MessageWithSender = Message & { sender: User };
type ConversationWithRelations = Conversation & {
  members: ConversationMemberWithUser[];
  messages?: MessageWithSender[];
};

export const postInclude = {
  author: true,
  likes: true,
  sharedPost: {
    include: {
      author: true,
      likes: true,
      _count: { select: { comments: true } },
    },
  },
  _count: { select: { comments: true, sharedBy: true } },
} as const;

type PostWithRelations = Post & {
  author: User;
  likes: PostLike[];
  sharedPost?:
    | (Post & {
        author: User;
        likes: PostLike[];
        _count?: { comments: number };
      })
    | null;
  _count?: { comments: number; sharedBy?: number };
};

export function serializeUser(user: User) {
  return {
    _id: user.id,
    id: user.id,
    name: user.name,
    email: user.email,
    photo:
      user.photo ||
      `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.email)}`,
    username: user.email.split("@")[0],
  };
}

export function serializeProfileUser(
  user: User & {
    _count: {
      posts: number;
      followers: number;
      following: number;
      bookmarks: number;
    };
  }
) {
  return {
    ...serializeUser(user),
    cover: user.cover || "",
    createdAt: user.createdAt.toISOString(),
    followersCount: user._count.followers,
    followingCount: user._count.following,
    bookmarksCount: user._count.bookmarks,
    postsCount: user._count.posts,
    gender: user.gender,
    dateOfBirth: user.dateOfBirth?.toISOString() ?? "",
    following: [] as string[],
    followers: [] as string[],
  };
}

export function serializePost(post: PostWithRelations, bookmarked = false) {
  const sharedPost = post.sharedPost
    ? {
        _id: post.sharedPost.id,
        id: post.sharedPost.id,
        body: post.sharedPost.body,
        image: post.sharedPost.image ?? undefined,
        privacy: post.sharedPost.privacy,
        user: serializeUser(post.sharedPost.author),
        sharedPost: null,
        likes: post.sharedPost.likes.map((l) => l.userId),
        createdAt: post.sharedPost.createdAt.toISOString(),
        commentsCount: post.sharedPost._count?.comments ?? 0,
        topComment: null,
        sharesCount: 0,
        likesCount: post.sharedPost.likes.length,
        isShare: false,
      }
    : null;

  return {
    _id: post.id,
    id: post.id,
    body: post.body,
    image: post.image ?? undefined,
    privacy: post.privacy,
    user: serializeUser(post.author),
    sharedPost,
    likes: post.likes.map((l) => l.userId),
    createdAt: post.createdAt.toISOString(),
    commentsCount: post._count?.comments ?? 0,
    topComment: null,
    sharesCount: post._count?.sharedBy ?? 0,
    likesCount: post.likes.length,
    isShare: Boolean(post.sharedPostId),
    bookmarked,
  };
}

export function serializeComment(
  comment: Comment & {
    author: User;
    likes?: { userId: string }[];
    _count?: { replies: number };
  },
) {
  return {
    _id: comment.id,
    content: comment.content,
    image: comment.image ?? undefined,
    commentCreator: serializeUser(comment.author),
    post: comment.postId,
    parentComment: comment.parentId,
    likes: comment.likes?.map((l) => l.userId) ?? [],
    createdAt: comment.createdAt.toISOString(),
    repliesCount: comment._count?.replies ?? 0,
  };
}

export function serializeNotification(
  notification: Notification & { actor: User },
) {
  return {
    _id: notification.id,
    recipient: {
      _id: notification.userId,
      name: "",
      photo: "",
    },
    actor: serializeUser(notification.actor),
    type: notification.type,
    entityType: notification.entityType,
    entityId: notification.entityId,
    isRead: notification.read,
    createdAt: notification.createdAt.toISOString(),
    entity: {
      _id: notification.entityId,
      unavailable: false,
    },
  };
}

export function serializeMessage(message: MessageWithSender) {
  return {
    id: message.id,
    body: message.body,
    image: message.image ?? undefined,
    isAgent: message.isAgent,
    sender: serializeUser(message.sender),
    createdAt: message.createdAt.toISOString(),
  };
}

export function serializeConversationMember(member: ConversationMemberWithUser) {
  return {
    id: member.id,
    role: member.role,
    joinedAt: member.joinedAt.toISOString(),
    user: serializeUser(member.user),
  };
}

export function getConversationTitle(
  conversation: ConversationWithRelations,
  currentUserId: string,
) {
  if (conversation.type === "GROUP") {
    return conversation.name || "Nhóm chat";
  }

  const other = conversation.members.find((m) => m.userId !== currentUserId);
  return other?.user.name ?? "Tin nhắn";
}

export function getConversationPhoto(
  conversation: ConversationWithRelations,
  currentUserId: string,
) {
  if (conversation.type === "GROUP") {
    return conversation.photo || "";
  }

  const other = conversation.members.find((m) => m.userId !== currentUserId);
  return (
    other?.user.photo ||
    (other
      ? `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(other.user.email)}`
      : "")
  );
}

export function serializeConversation(
  conversation: ConversationWithRelations,
  currentUserId: string,
  unreadCount = 0,
) {
  const lastMessage = conversation.messages?.[0];

  return {
    id: conversation.id,
    type: conversation.type,
    name: getConversationTitle(conversation, currentUserId),
    photo: getConversationPhoto(conversation, currentUserId),
    members: conversation.members.map(serializeConversationMember),
    lastMessage: lastMessage ? serializeMessage(lastMessage) : null,
    unreadCount,
    updatedAt: conversation.updatedAt.toISOString(),
  };
}

export function paginationMeta(page: number, limit: number, total: number) {
  const totalPages = Math.ceil(total / limit) || 1;
  return {
    pagination: {
      page,
      limit,
      total,
      totalPages,
      nextPage: page < totalPages ? page + 1 : null,
      prevPage: page > 1 ? page - 1 : null,
    },
  };
}
