"use client";

import { cn } from "@/core";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { useLocale, useTranslations } from "next-intl";
import type { Conversation } from "../models";
import { Avatar, AvatarFallback, AvatarImage, Badge } from "@/shared";

interface ConversationListProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

export function ConversationList({
  conversations,
  activeId,
  onSelect,
}: ConversationListProps) {
  const t = useTranslations("pages.messages");
  const locale = useLocale();

  if (conversations.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-muted-foreground">
        {t("empty_list")}
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {conversations.map((conversation) => {
        const isActive = conversation.id === activeId;
        const preview = conversation.lastMessage?.body ?? t("no_messages");

        return (
          <button
            key={conversation.id}
            type="button"
            onClick={() => onSelect(conversation.id)}
            className={cn(
              "flex w-full items-center gap-3 border-b border-border/60 px-4 py-3 text-start transition-colors hover:bg-muted/50",
              isActive && "bg-muted",
            )}
          >
            <Avatar className="size-12 shrink-0">
              <AvatarImage src={conversation.photo} alt={conversation.name} />
              <AvatarFallback>{conversation.name[0]}</AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate font-semibold">{conversation.name}</p>
                {conversation.lastMessage && (
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatDistanceToNow(
                      new Date(conversation.lastMessage.createdAt),
                      {
                        addSuffix: true,
                        locale: locale === "vi" ? vi : undefined,
                      },
                    )}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm text-muted-foreground">
                  {preview}
                </p>
                {conversation.unreadCount > 0 && (
                  <Badge className="shrink-0">{conversation.unreadCount}</Badge>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
