/**
 * Full MXH feature smoke test — run: npx tsx scripts/smoke-test.ts
 */
const BASE = "http://localhost:3001/api";

async function req(
  method: string,
  path: string,
  token?: string,
  body?: unknown,
) {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body
      ? body instanceof FormData
        ? body
        : JSON.stringify(body)
      : undefined,
  });
  const text = await res.text();
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    json = { _raw: text.slice(0, 80) };
  }
  return { status: res.status, ok: res.ok, json };
}

type Result = { feature: string; status: "ok" | "fail" | "skip"; note?: string };

async function main() {
  const results: Result[] = [];

  const check = (feature: string, ok: boolean, note?: string) => {
    results.push({ feature, status: ok ? "ok" : "fail", note });
  };

  // Auth
  const signin = await req("POST", "/users/signin", undefined, {
    email: "minh@fifth.local",
    password: "123456",
  });
  const token = (signin.json as { data?: { token?: string } })?.data?.token;
  check("Đăng nhập", signin.ok && !!token, `HTTP ${signin.status}`);
  if (!token) {
    console.log(JSON.stringify(results, null, 2));
    process.exit(1);
  }

  // Feed
  const feed = await req("GET", "/posts/feed?only=following&limit=5&page=1", token);
  const posts = (feed.json as { data?: { posts?: { id: string }[] } })?.data?.posts ?? [];
  check("Feed bài viết", feed.ok && posts.length > 0);

  const feedMe = await req("GET", "/posts/feed?only=me&limit=5&page=1", token);
  check("Bài của tôi (filter)", feedMe.ok);

  const feedAll = await req("GET", "/posts/feed?only=all&limit=5&page=1", token);
  check("Feed cộng đồng (public)", feedAll.ok);

  const bookmarks = await req("GET", "/users/bookmarks?page=1&limit=5", token);
  check("Danh sách bookmark", bookmarks.ok);

  // Post CRUD
  const createPost = await req("POST", "/posts", token, {
    body: "Smoke test post " + Date.now(),
    privacy: "public",
  } as never);
  // create uses FormData in real app — try form
  const fd = new FormData();
  fd.append("body", `Smoke test ${Date.now()}`);
  fd.append("privacy", "public");
  const createPost2 = await req("POST", "/posts", token, fd);
  const newPostId = (createPost2.json as { data?: { post?: { id: string } } })
    ?.data?.post?.id;
  check("Tạo bài viết", createPost2.ok && !!newPostId);

  const postId = newPostId ?? posts[0]?.id;
  const getPost = await req("GET", `/posts/${postId}`, token);
  check("Chi tiết bài viết", getPost.ok);

  const editPost = await req("PUT", `/posts/${postId}`, token, {
    body: "Edited smoke test",
  });
  check("Sửa bài viết", editPost.ok);

  const likePost = await req("PUT", `/posts/${postId}/like`, token);
  check("Like bài viết", likePost.ok);

  const bookmarkToggle = await req("PUT", `/posts/${postId}/bookmark`, token);
  check("Toggle bookmark", bookmarkToggle.ok);

  const sharePost = await req("POST", `/posts/${postId}/share`, token, {
    body: "Chia sẻ test",
  });
  check("Chia sẻ bài", sharePost.ok);

  const postLikes = await req("GET", `/posts/${postId}/likes?page=1&limit=5`, token);
  check("Danh sách like", postLikes.ok);

  // Comments
  const createComment = await req("POST", `/posts/${postId}/comments`, token, {
    content: "Comment smoke test",
  });
  const commentId = (
    createComment.json as { data?: { comment?: { _id: string } } }
  )?.data?.comment?._id;
  check("Tạo comment", createComment.ok && !!commentId);

  const getComments = await req(
    "GET",
    `/posts/${postId}/comments?page=1&limit=5`,
    token,
  );
  check("Lấy danh sách comment", getComments.ok);

  if (commentId) {
    const reply = await req(
      "POST",
      `/posts/${postId}/comments/${commentId}/replies`,
      token,
      { content: "Reply test" },
    );
    check("Trả lời comment", reply.ok);

    const getReplies = await req(
      "GET",
      `/posts/${postId}/comments/${commentId}/replies?page=1&limit=5`,
      token,
    );
    check("Lấy replies", getReplies.ok);

    const likeComment = await req(
      "PUT",
      `/posts/${postId}/comments/${commentId}/like`,
      token,
    );
    check("Like comment", likeComment.ok);

    const editComment = await req(
      "PUT",
      `/posts/${postId}/comments/${commentId}`,
      token,
      { content: "Edited comment" },
    );
    check("Sửa comment", editComment.ok);
  }

  // Users
  const profile = await req("GET", "/users/profile-data", token);
  check("Profile của mình", profile.ok);

  const suggestions = await req("GET", "/users/suggestions?limit=5", token);
  const otherUsers = (suggestions.json as { data?: { users?: { id: string }[] } })
    ?.data?.users ?? [];
  check("Gợi ý bạn bè", suggestions.ok && otherUsers.length > 0);

  const search = await req("GET", "/users/search?q=lan&page=1&limit=5", token);
  check("Tìm kiếm user", search.ok);

  const otherId = otherUsers[0]?.id;
  if (otherId) {
    const otherProfile = await req("GET", `/users/${otherId}/profile`, token);
    check("Profile người khác", otherProfile.ok);

    const otherPosts = await req(
      "GET",
      `/users/${otherId}/posts?page=1&limit=5`,
      token,
    );
    check("Bài viết người khác", otherPosts.ok);

    const follow = await req("PUT", `/users/${otherId}/follow`, token);
    check("Follow/Unfollow", follow.ok);
  }

  // Notifications
  const notifs = await req("GET", "/notifications?page=1&limit=10", token);
  check("Danh sách thông báo", notifs.ok);

  const unread = await req("GET", "/notifications/unread-count", token);
  const unreadCount = (unread.json as { data?: { unreadCount?: number } })?.data
    ?.unreadCount;
  check("Đếm thông báo chưa đọc", unread.ok && typeof unreadCount === "number");

  const notifList = (notifs.json as { data?: { notifications?: { _id: string }[] } })
    ?.data?.notifications ?? [];
  if (notifList[0]) {
    const readOne = await req(
      "PATCH",
      `/notifications/${notifList[0]._id}/read`,
      token,
    );
    check("Đánh dấu đã đọc", readOne.ok);
  } else {
    results.push({ feature: "Đánh dấu đã đọc", status: "skip", note: "Chưa có thông báo" });
  }

  const readAll = await req("PATCH", "/notifications/read-all", token);
  check("Đọc tất cả thông báo", readAll.ok);

  // Messages
  const convs = await req("GET", "/conversations", token);
  const conversations = (convs.json as { data?: { conversations?: { id: string }[] } })
    ?.data?.conversations ?? [];
  check("Danh sách hội thoại", convs.ok);

  if (conversations[0]) {
    const convId = conversations[0].id;
    const msgs = await req(
      "GET",
      `/conversations/${convId}/messages?page=1&limit=20`,
      token,
    );
    check("Lấy tin nhắn", msgs.ok);

    const send = await req("POST", `/conversations/${convId}/messages`, token, {
      body: `Smoke test message ${Date.now()}`,
    });
    check("Gửi tin nhắn", send.ok);
  }

  if (otherId) {
    const dm = await req("POST", "/conversations", token, {
      type: "DIRECT",
      memberIds: [otherId],
    });
    check("Tạo chat 1-1", dm.ok);

    const group = await req("POST", "/conversations", token, {
      type: "GROUP",
      name: "Smoke Group",
      memberIds: [otherId],
    });
    check("Tạo nhóm chat", group.ok);
  }

  // Change password — skip to avoid breaking demo account
  results.push({
    feature: "Đổi mật khẩu",
    status: "skip",
    note: "API có, không test để giữ mật khẩu demo",
  });
  results.push({
    feature: "Upload avatar/cover",
    status: "skip",
    note: "API có, cần test thủ công qua UI",
  });

  // Cleanup: delete comment before post
  if (commentId) {
    const delComment = await req(
      "DELETE",
      `/posts/${postId}/comments/${commentId}`,
      token,
    );
    check("Xóa comment", delComment.ok);
  }

  if (newPostId) {
    const del = await req("DELETE", `/posts/${newPostId}`, token);
    check("Xóa bài viết", del.ok);
  }

  const ok = results.filter((r) => r.status === "ok").length;
  const fail = results.filter((r) => r.status === "fail");
  const skip = results.filter((r) => r.status === "skip").length;

  console.log("\n========== KẾT QUẢ KIỂM TRA MXH ==========\n");
  for (const r of results) {
    const icon = r.status === "ok" ? "✅" : r.status === "skip" ? "⏭️" : "❌";
    console.log(`${icon} ${r.feature}${r.note ? ` — ${r.note}` : ""}`);
  }
  console.log(`\nTổng: ${ok} OK | ${fail.length} LỖI | ${skip} bỏ qua`);
  if (fail.length) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
