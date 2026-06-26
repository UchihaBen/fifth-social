"use client";

import { cn } from "@/core";
import { format } from "date-fns";
import { Loader2, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { ChatMessage, Conversation } from "../models";
import { useSendMessage } from "../hooks";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  Skeleton,
  Textarea,
} from "@/shared";

interface ChatPanelProps {
  conversation: Conversation | null;
  messages: ChatMessage[];
  isLoading: boolean;
  currentUserId?: string;
}

export function ChatPanel({
  conversation,
  messages,
  isLoading,
  currentUserId,
}: ChatPanelProps) {
  const t = useTranslations("pages.messages");
  const [text, setText] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const { mutate: send, isPending } = useSendMessage();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, conversation?.id]);

  if (!conversation) {
    return (
      <div className="flex flex-1 items-center justify-center bg-muted/20 p-8 text-center text-muted-foreground">
        <div>
          <p className="text-lg font-medium text-foreground">
            {t("select_conversation")}
          </p>
          <p className="mt-2 text-sm">{t("select_hint")}</p>
        </div>
      </div>
    );
  }

  const handleSend = () => {
    const body = text.trim();
    if (!body || isPending) return;
    send(
      { conversationId: conversation.id, body },
      { onSuccess: () => setText("") },
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-border px-4 py-3">
        <Avatar className="size-10">
          <AvatarImage src={conversation.photo} alt={conversation.name} />
          <AvatarFallback>{conversation.name[0]}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate font-semibold">{conversation.name}</p>
          <p className="text-xs text-muted-foreground">
            {conversation.type === "GROUP"
              ? t("group_members", { count: conversation.members.length })
              : t("direct_chat")}
          </p>
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="ms-auto h-12 w-1/2" />
            <Skeleton className="h-12 w-3/5" />
          </div>
        ) : messages.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">
            {t("start_chat")}
          </p>
        ) : (
          messages.map((message) => {
            const isMine = message.sender.id === currentUserId;
            const isAgent = message.isAgent;

            return (
              <div
                key={message.id}
                className={cn(
                  "flex gap-2",
                  isMine ? "flex-row-reverse" : "flex-row",
                )}
              >
                {!isMine && (
                  <Avatar className="size-8 shrink-0">
                    <AvatarImage
                      src={message.sender.photo}
                      alt={message.sender.name}
                    />
                    <AvatarFallback>
                      {isAgent ? "F" : message.sender.name[0]}
                    </AvatarFallback>
                  </Avatar>
                )}

                <div
                  className={cn(
                    "max-w-[75%] rounded-2xl px-4 py-2 text-sm",
                    isAgent && "bg-violet-100 text-violet-950 dark:bg-violet-950/40 dark:text-violet-50",
                    !isAgent &&
                      isMine &&
                      "bg-primary text-primary-foreground",
                    !isAgent &&
                      !isMine &&
                      "bg-muted text-foreground",
                  )}
                >
                  {!isMine && conversation.type === "GROUP" && (
                    <p className="mb-1 text-xs font-semibold opacity-80">
                      {message.sender.name}
                      {isAgent ? " · AI" : ""}
                    </p>
                  )}
                  <p className="whitespace-pre-wrap break-words">{message.body}</p>
                  <p
                    className={cn(
                      "mt-1 text-[10px] opacity-70",
                      isMine && !isAgent && "text-end",
                    )}
                  >
                    {format(new Date(message.createdAt), "HH:mm")}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <footer className="border-t border-border p-4">
        <div className="flex items-end gap-2">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("input_placeholder")}
            rows={1}
            className="min-h-10 max-h-32 resize-none"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!text.trim() || isPending}
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </Button>
        </div>
      </footer>
    </div>
  );
}
