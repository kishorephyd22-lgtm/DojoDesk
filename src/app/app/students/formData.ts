import "server-only";
import { db } from "@/lib/db";

export async function studentFormOptions(studioId: string) {
  const [programs, families] = await Promise.all([
    db.program.findMany({
      where: { studioId },
      include: { ranks: { orderBy: { order: "asc" }, select: { id: true, name: true } } },
      orderBy: { name: "asc" },
    }),
    db.family.findMany({ where: { studioId }, include: { guardians: true }, orderBy: { name: "asc" } }),
  ]);
  return {
    programs: programs.map((p) => ({ id: p.id, name: p.name, ranks: p.ranks })),
    families: families.map((f) => ({ id: f.id, name: f.name, guardians: f.guardians.map((g) => g.name).join(", ") })),
  };
}
