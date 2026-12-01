import { existsSync, readFileSync } from "fs";
import { PrismaClient, type StudentStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { addDays, todayIn, weekdayOf } from "../src/lib/dates";

// Load .env ourselves so the seed works the same on every OS and shell. Tolerates files saved
// by Windows editors as UTF-16 or with a byte-order mark, which other .env loaders can't read.
function loadEnv() {
  if (process.env.DATABASE_URL || !existsSync(".env")) return;
  const raw = readFileSync(".env");
  const text = raw[0] === 0xff && raw[1] === 0xfe ? raw.toString("utf16le") : raw.toString("utf8");
  for (const line of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const m = /^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/i.exec(line);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
}
loadEnv();
if (!process.env.DATABASE_URL) {
  console.error(
    existsSync(".env")
      ? "Found .env but it has no DATABASE_URL line. Open it (notepad .env) and add DATABASE_URL=\"postgresql://...\"."
      : `No .env file in ${process.cwd()}. Run this from the project folder and create one: copy .env.example to .env.`,
  );
  process.exit(1);
}

const db = new PrismaClient();
const TZ = "America/Detroit";

// Deterministic pseudo-random so every seed produces the same studio.
let s = 42;
const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];

const BELTS: [string, string][] = [
  ["White", "#f1f5f9"], ["Yellow", "#facc15"], ["Orange", "#fb923c"], ["Green", "#22c55e"],
  ["Blue", "#3b82f6"], ["Purple", "#8b5cf6"], ["Brown", "#92400e"], ["Black", "#111827"],
];

const SURNAMES = ["Patel", "Kim", "Garcia", "Nguyen", "Johnson", "Martin", "Iyer", "Lopez", "Chen", "Brown", "Okafor",
  "Reddy", "Miller", "Davis", "Rao", "Wilson", "Khan", "Sato", "Moore", "Turner", "Walsh", "Becker", "Ortiz", "Green",
  "Anderson", "Mehta", "Thomas", "Silva", "Kumar", "Hughes"];
const KIDS = ["Aarav", "Mia", "Liam", "Ava", "Noah", "Lily", "Arjun", "Ella", "Leo", "Saanvi", "Owen", "Zara", "Lucas",
  "Chloe", "Ben", "Riya", "Mateo", "Sofia", "Kabir", "Grace", "Dev", "Nora", "Sam", "Isla", "Jack", "Maya", "Ethan",
  "Ana", "Theo", "Ruby"];
const ADULTS = ["Priya", "David", "Anita", "Michael", "Sarah", "James", "Wei", "Rachel", "Carlos", "Emily", "Vikram",
  "Megan", "Tom", "Aisha", "Kevin", "Hana", "Rosa", "Chidi", "Linh", "Olivia"];

async function main() {
  await db.studio.deleteMany({ where: { slug: "riverside-demo" } });
  const today = todayIn(TZ);
  const hash = await bcrypt.hash("demo12345", 10);

  const studio = await db.studio.create({
    data: {
      name: "Riverside Martial Arts",
      slug: "riverside-demo",
      timezone: TZ,
      phone: "(616) 555-0199",
      address: "214 River St, Grand Rapids, MI",
      classHours: "Mon–Fri 4–9pm · Sat 9am–1pm",
    },
  });
  const sid = studio.id;

  const mkUser = (name: string, email: string, role: "OWNER" | "ADMIN" | "INSTRUCTOR" | "FRONT_DESK", title?: string) =>
    db.user.create({ data: { studioId: sid, name, email, role, title, passwordHash: hash } });
  const owner = await mkUser("Maya Okonkwo", "owner@demo.dojodesk.app", "OWNER", "Head instructor");
  await mkUser("Jordan Lee", "admin@demo.dojodesk.app", "ADMIN", "Studio manager");
  const coach = await mkUser("Devon Price", "coach@demo.dojodesk.app", "INSTRUCTOR", "Instructor");
  await mkUser("Sam Rivera", "frontdesk@demo.dojodesk.app", "FRONT_DESK", "Front desk");

  const main = await db.location.create({ data: { studioId: sid, name: "Main mat" } });
  const studioA = await db.location.create({ data: { studioId: sid, name: "Studio A" } });

  const programDefs = [
    { name: "Little Tigers", minAge: 4, maxAge: 6, color: "#f59e0b", description: "Ages 4–6. Focus, balance and listening skills." },
    { name: "Juniors", minAge: 7, maxAge: 12, color: "#3b82f6", description: "Ages 7–12. Forms, sparring basics and confidence." },
    { name: "Teens & Adults", minAge: 13, maxAge: null, color: "#ef4444", description: "Ages 13 and up. Technique, conditioning and sparring." },
  ];
  const programs = [];
  for (const [pi, p] of programDefs.entries()) {
    const program = await db.program.create({
      data: {
        studioId: sid, ...p,
        ranks: { create: BELTS.map(([name, color], i) => ({ name, color, order: i, classesRequired: i === 0 ? 0 : 12 + i * 4 + pi * 2 })) },
      },
      include: { ranks: { orderBy: { order: "asc" } } },
    });
    programs.push(program);
  }
  const [tigers, juniors, adults] = programs;

  const classDefs = [
    { program: tigers, name: "Little Tigers", weekdays: [1, 3], start: 16 * 60 + 30, dur: 40, instructor: coach, loc: main },
    { program: tigers, name: "Little Tigers Saturday", weekdays: [6], start: 9 * 60, dur: 40, instructor: coach, loc: main },
    { program: juniors, name: "Juniors", weekdays: [1, 3, 5], start: 17 * 60 + 30, dur: 50, instructor: coach, loc: studioA },
    { program: juniors, name: "Juniors sparring", weekdays: [2, 4], start: 17 * 60 + 30, dur: 50, instructor: owner, loc: main },
    { program: adults, name: "Teens & Adults", weekdays: [2, 4], start: 19 * 60, dur: 60, instructor: owner, loc: studioA },
    { program: adults, name: "Open mat", weekdays: [6], start: 10 * 60, dur: 60, instructor: owner, loc: studioA },
  ];
  const classes = [];
  for (const c of classDefs) {
    classes.push(await db.classSlot.create({
      data: {
        studioId: sid, programId: c.program.id, name: c.name, weekdays: c.weekdays, startMinutes: c.start,
        durationMin: c.dur, capacity: 20, instructorId: c.instructor.id, locationId: c.loc.id,
      },
    }));
  }

  const usedCodes = new Set<string>();
  const code = () => { let c; do { c = String(1000 + Math.floor(rnd() * 9000)); } while (usedCodes.has(c)); usedCodes.add(c); return c; };

  let studentCount = 0;
  for (let f = 0; f < 30; f++) {
    const surname = SURNAMES[f];
    const parent = pick(ADULTS);
    const family = await db.family.create({
      data: {
        studioId: sid, name: `${surname} family`,
        guardians: {
          create: [
            { name: `${parent} ${surname}`, email: `${parent.toLowerCase()}.${surname.toLowerCase()}@example.com`, phone: `(616) 555-${String(1000 + f * 37).slice(-4)}`, primary: true },
            ...(rnd() < 0.4 ? [{ name: `${pick(ADULTS)} ${surname}` }] : []),
          ],
        },
      },
    });
    const kids = rnd() < 0.3 ? 2 : 1;
    for (let k = 0; k < kids; k++) {
      const age = 4 + Math.floor(rnd() * 14);
      const program = age <= 6 ? tigers : age <= 12 ? juniors : adults;
      const rankIdx = Math.min(program.ranks.length - 1, Math.floor(rnd() * (age <= 6 ? 3 : 7)));
      const r = rnd();
      const status: StudentStatus = r < 0.72 ? "ACTIVE" : r < 0.88 ? "TRIAL" : r < 0.95 ? "ON_HOLD" : "INACTIVE";
      const joinedDaysAgo = status === "TRIAL" ? Math.floor(rnd() * 25) : 60 + Math.floor(rnd() * 500);
      const rankSinceDaysAgo = Math.min(joinedDaysAgo, 40 + Math.floor(rnd() * 80));
      const birth = new Date(Date.UTC(new Date().getUTCFullYear() - age, Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 27)));
      const student = await db.student.create({
        data: {
          studioId: sid, familyId: family.id, firstName: KIDS[(f * 2 + k) % KIDS.length], lastName: surname,
          birthDate: birth, status, checkinCode: code(),
          rankId: status === "TRIAL" && rnd() < 0.5 ? null : program.ranks[rankIdx].id,
          rankSince: new Date(Date.now() - rankSinceDaysAgo * 86400000),
          joinedAt: new Date(Date.now() - joinedDaysAgo * 86400000),
          enrollments: { create: { programId: program.id } },
        },
      });
      studentCount++;

      // Attendance history for the last 10 weeks (not today: today's classes haven't happened yet).
      if (status === "INACTIVE") continue;
      const programClasses = classes.filter((c) => c.programId === program.id);
      const rate = status === "ON_HOLD" ? 0 : 0.35 + rnd() * 0.5;
      const lapsed = status === "ACTIVE" && rnd() < 0.2; // some students quietly stopped coming
      const rows = [];
      for (let d = Math.min(70, joinedDaysAgo); d >= 1; d--) {
        if (lapsed && d < 18) break;
        const date = addDays(today, -d);
        for (const c of programClasses) {
          if (c.weekdays.includes(weekdayOf(date)) && rnd() < rate) {
            rows.push({ studioId: sid, studentId: student.id, classId: c.id, date, source: rnd() < 0.7 ? "kiosk" : "staff" });
          }
        }
      }
      if (rows.length) await db.attendance.createMany({ data: rows });
    }
  }

  await db.activity.createMany({
    data: [
      { studioId: sid, actor: "Sam Rivera", message: "Added student Zara Rahman", createdAt: new Date(Date.now() - 3 * 3600e3) },
      { studioId: sid, actor: "Maya Okonkwo", message: "Marked Aarav Patel ready to test for Green", createdAt: new Date(Date.now() - 26 * 3600e3) },
      { studioId: sid, actor: "Devon Price", message: "Took attendance for Juniors", createdAt: new Date(Date.now() - 50 * 3600e3) },
    ],
  });

  console.log(`Seeded "${studio.name}" with ${studentCount} students. Sign in as owner@demo.dojodesk.app / demo12345`);
}

main().finally(() => db.$disconnect());
