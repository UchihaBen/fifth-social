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
  Input,
  Label,
} from "@/shared";
import { Loader2, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useCreateConversation } from "../hooks";

interface CreateGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (conversationId: string) => void;
}

export function CreateGroupDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateGroupDialogProps) {
  const t = useTranslations("pages.messages");
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const { data, isLoading } = useGetSuggestedUsers({ limit: 20 });
  const { mutate: createGroup, isPending } = useCreateConversation();

  const friends: SuggestedFriend[] = data?.users ?? [];

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleCreate = () => {
    createGroup(
      { type: "GROUP", memberIds: selected, name: name || t("default_group_name") },
      {
        onSuccess: (res) => {
          onCreated(res.data.conversation.id);
          onOpenChange(false);
          setName("");
          setSelected([]);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("create_group")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="group-name">{t("group_name")}</Label>
            <Input
              id="group-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("group_name_placeholder")}
            />
          </div>

          <div className="space-y-2">
            <Label>{t("invite_friends")}</Label>
            <div className="max-h-60 space-y-2 overflow-y-auto rounded-lg border p-2">
              {isLoading ? (
                <p className="text-sm text-muted-foreground">{t("loading")}</p>
              ) : friends.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("no_friends")}
                </p>
              ) : (
                friends.map((friend) => {
                  const checked = selected.includes(friend._id);
                  return (
                    <button
                      key={friend._id}
                      type="button"
                      onClick={() => toggle(friend._id)}
                      className="flex w-full items-center gap-3 rounded-lg p-2 hover:bg-muted"
                    >
                      <Avatar className="size-9">
                        <AvatarImage src={friend.photo} alt={friend.name} />
                        <AvatarFallback>{friend.name[0]}</AvatarFallback>
                      </Avatar>
                      <span className="flex-1 text-start text-sm font-medium">
                        {friend.name}
                      </span>
                      <span
                        className={`size-4 rounded-full border ${checked ? "bg-primary" : ""}`}
                      />
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <Button
            className="w-full"
            onClick={handleCreate}
            disabled={selected.length === 0 || isPending}
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <>
                <UserPlus className="size-4" />
                {t("create_group")}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
