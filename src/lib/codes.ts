import { randomInt } from "crypto";
import { db } from "./db";

/** A 4-digit kiosk check-in code that's unique within the studio. */
export async function newCheckinCode(studioId: string): Promise<string> {
  for (let i = 0; i < 50; i++) {
    const code = String(randomInt(1000, 10000));
    const taken = await db.student.findUnique({ where: { studioId_checkinCode: { studioId, checkinCode: code } } });
    if (!taken) return code;
  }
  throw new Error("Could not find a free check-in code");
}
