import { API_BASE_URL, API_ENDPOINTS, clientApiFetch } from "@/core";
import type { Conversation, ChatMessage } from "../models";

export async function getConversationsService() {
  const data = await clientApiFetch(
    `${API_BASE_URL}${API_ENDPOINTS.MESSAGES.GET_CONVERSATIONS}`,
  );
  return data as { data: { conversations: Conversation[] } };
}

export async function createConversationService(payload: {
  type: "DIRECT" | "GROUP";
  memberIds: string[];
  name?: string;
}) {
  const data = await clientApiFetch(
    `${API_BASE_URL}${API_ENDPOINTS.MESSAGES.CREATE_CONVERSATION}`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  return data as { data: { conversation: Conversation } };
}

export async function addMembersService(
  conversationId: string,
  memberIds: string[],
) {
  const data = await clientApiFetch(
    `${API_BASE_URL}${API_ENDPOINTS.MESSAGES.ADD_MEMBERS(conversationId)}`,
    {
      method: "POST",
      body: JSON.stringify({ memberIds }),
    },
  );
  return data as { data: { conversation: Conversation } };
}

export async function getMessagesService(
  conversationId: string,
  page = 1,
  limit = 30,
) {
  const data = await clientApiFetch(
    `${API_BASE_URL}${API_ENDPOINTS.MESSAGES.GET_MESSAGES(conversationId, page, limit)}`,
  );
  return data as { data: { messages: ChatMessage[] } };
}

export async function sendMessageService(
  conversationId: string,
  body: string,
) {
  const data = await clientApiFetch(
    `${API_BASE_URL}${API_ENDPOINTS.MESSAGES.SEND_MESSAGE(conversationId)}`,
    {
      method: "POST",
      body: JSON.stringify({ body }),
    },
  );
  return data as { data: { message: ChatMessage } };
}
