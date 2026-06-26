"use client";

import { cn } from "@/core";
import { Button, Skeleton } from "@/shared";
import { MessageSquarePlus, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useUserData } from "@/shared/hooks";
import { useConversations, useMessages } from "../hooks";
import { ChatPanel } from "./chat-panel";
import { ConversationList } from "./conversation-list";
import { CreateGroupDialog } from "./create-group-dialog";
import { NewDmDialog } from "./new-dm-dialog";

export function MessengerView() {
  const t = useTranslations("pages.messages");
  const { user } = useUserData();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showDm, setShowDm] = useState(false);
  const [showGroup, setShowGroup] = useState(false);
  const [mobileShowChat, setMobileShowChat] = useState(false);

  const { data, isLoading } = useConversations();
  const conversations = data?.data?.conversations ?? [];

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  );

  const { data: messagesData, isLoading: messagesLoading } =
    useMessages(activeId);
  const messages = messagesData?.data?.messages ?? [];

  const selectConversation = (id: string) => {
    setActiveId(id);
    setMobileShowChat(true);
  };

  return (
    <div className="flex h-[calc(100dvh-4.5rem)] overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <aside
        className={cn(
          "flex w-full flex-col border-e border-border md:w-80 lg:w-96",
          mobileShowChat && "hidden md:flex",
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <h1 className="text-lg font-bold">{t("title")}</h1>
          <div className="flex gap-1">
            <Button
              size="icon"
              variant="ghost"
              title={t("new_message")}
              onClick={() => setShowDm(true)}
            >
              <MessageSquarePlus className="size-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              title={t("create_group")}
              onClick={() => setShowGroup(true)}
            >
              <Users className="size-4" />
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : (
          <ConversationList
            conversations={conversations}
            activeId={activeId}
            onSelect={selectConversation}
          />
        )}
      </aside>

      <section
        className={cn(
          "flex min-w-0 flex-1 flex-col",
          !mobileShowChat && "hidden md:flex",
        )}
      >
        {mobileShowChat && (
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden m-2 w-fit"
            onClick={() => setMobileShowChat(false)}
          >
            ← {t("back")}
          </Button>
        )}
        <ChatPanel
          conversation={activeConversation}
          messages={messages}
          isLoading={messagesLoading}
          currentUserId={user?.id ?? user?._id}
        />
      </section>

      <NewDmDialog
        open={showDm}
        onOpenChange={setShowDm}
        onCreated={selectConversation}
      />
      <CreateGroupDialog
        open={showGroup}
        onOpenChange={setShowGroup}
        onCreated={selectConversation}
      />
    </div>
  );
}
