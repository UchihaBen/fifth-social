import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("123456", 10);

  const users = await Promise.all(
    [
      { email: "minh@fifth.local", name: "Minh" },
      { email: "lan@fifth.local", name: "Lan" },
      { email: "tuan@fifth.local", name: "Tuấn" },
      { email: "ha@fifth.local", name: "Hà" },
    ].map((u) =>
      prisma.user.upsert({
        where: { email: u.email },
        update: {},
        create: {
          email: u.email,
          name: u.name,
          passwordHash,
          gender: "male",
        },
      })
    )
  );

  for (let i = 0; i < users.length; i++) {
    for (let j = 0; j < users.length; j++) {
      if (i !== j) {
        await prisma.follow.upsert({
          where: {
            followerId_followingId: {
              followerId: users[i].id,
              followingId: users[j].id,
            },
          },
          update: {},
          create: {
            followerId: users[i].id,
            followingId: users[j].id,
          },
        });
      }
    }
  }

  const postCount = await prisma.post.count();
  if (postCount === 0) {
    await prisma.post.createMany({
      data: [
        {
          body: "Chào cả nhóm! Đây là bài đầu trên Fifth Social 🎉",
          privacy: "public",
          authorId: users[0].id,
        },
        {
          body: "Cuối tuần đi chơi không mọi người?",
          privacy: "public",
          authorId: users[1].id,
        },
        {
          body: "Mình vote đi cafe nhé ☕",
          privacy: "public",
          authorId: users[2].id,
        },
      ],
    });
  }

  let squad = await prisma.conversation.findFirst({
    where: { type: "GROUP", name: "Nhóm bạn Fifth" },
  });

  if (!squad) {
    squad = await prisma.conversation.create({
      data: {
        type: "GROUP",
        name: "Nhóm bạn Fifth",
        createdById: users[0].id,
        members: {
          create: users.map((u, i) => ({
            userId: u.id,
            role: i === 0 ? "admin" : "member",
          })),
        },
        messages: {
          create: [
            {
              senderId: users[0].id,
              body: "Chào cả nhóm! Đây là phòng chat chung 🎉",
            },
            {
              senderId: users[1].id,
              body: "Hay quá, mình nhắn tin ở đây nhé!",
            },
          ],
        },
      },
    });
  }

  console.log("Seed OK — demo: minh@fifth.local / 123456 (và lan, tuan, ha)");
  console.log(`Squad chat id: ${squad.id}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
