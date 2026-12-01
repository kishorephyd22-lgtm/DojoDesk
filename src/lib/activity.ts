import { db } from "./db";

export async function logActivity(studioId: string, actor: string, message: string) {
  await db.activity.create({ data: { studioId, actor, message } });
}
