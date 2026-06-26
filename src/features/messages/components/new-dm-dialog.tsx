"use client";

import { useGetSuggestedUsers } from "@/features/feed";
import type { SuggestedFriend } from "@/features/feed/models";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared";
import { Loader2, MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCreateConversation } from "../hooks";

interface NewDmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (conversationId: string) => void;
}

export function NewDmDialog({
  open,
  onOpenChange,
  onCreated,
}: NewDmDialogProps) {
  const t = useTranslations("pages.messages");
  const { data, isLoading } = useGetSuggestedUsers({ limit: 20 });
  const { mutate: createDm, isPending, variables } = useCreateConversation();

  const friends: SuggestedFriend[] = data?.users ?? [];

  const startDm = (userId: string) => {
    createDm(
      { type: "DIRECT", memberIds: [userId] },
      {
        onSuccess: (res) => {
          onCreated(res.data.conversation.id);
          onOpenChange(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("new_message")}</DialogTitle>
        </DialogHeader>

        <div className="max-h-72 space-y-2 overflow-y-auto">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">{t("loading")}</p>
          ) : friends.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("no_friends")}</p>
          ) : (
            friends.map((friend) => (
              <button
                key={friend._id}
                type="button"
                onClick={() => startDm(friend._id)}
                disabled={isPending}
                className="flex w-full items-center gap-3 rounded-lg p-2 hover:bg-muted"
              >
                <Avatar className="size-10">
                  <AvatarImage src={friend.photo} alt={friend.name} />
                  <AvatarFallback>{friend.name[0]}</AvatarFallback>
                </Avatar>
                <span className="flex-1 text-start font-medium">
                  {friend.name}
                </span>
                {isPending && variables?.memberIds?.[0] === friend._id ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <MessageCircle className="size-4 text-muted-foreground" />
                )}
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
