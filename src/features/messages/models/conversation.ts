export interface ChatUser {
  id: string;
  _id: string;
  name: string;
  email: string;
  photo: string;
  username: string;
}

export interface ChatMessage {
  id: string;
  body: string;
  image?: string;
  isAgent: boolean;
  sender: ChatUser;
  createdAt: string;
}

export interface ConversationMember {
  id: string;
  role: string;
  joinedAt: string;
  user: ChatUser;
}

export interface Conversation {
  id: string;
  type: "DIRECT" | "GROUP";
  name: string;
  photo: string;
  members: ConversationMember[];
  lastMessage: ChatMessage | null;
  unreadCount: number;
  updatedAt: string;
}
