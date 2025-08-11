import { db } from "~/server/lib/db";

const SESSION_EXPIRY_TIME_MINUTES = 45;

export const getActiveBrowserSession = async (userId: string) => {
  const session = await db.browserSession.findUnique({
    where: {
      userId,
    },
  });

  if (!session) return null;

  const isExpired =
    session.createdAt.getTime() + SESSION_EXPIRY_TIME_MINUTES * 60 * 1000 <
    Date.now();

  if (isExpired) {
    await db.browserSession.delete({
      where: {
        id: session.id,
      },
    });

    return null;
  }

  return session;
};
