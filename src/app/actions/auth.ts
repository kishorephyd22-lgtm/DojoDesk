"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { endSession, startSession } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export type FormState = { error?: string } | undefined;

function safeNext(next: unknown) {
  return typeof next === "string" && next.startsWith("/app") ? next : "/app";
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "That email and password don't match." };
  }
  await db.user.update({ where: { id: user.id }, data: { lastSignInAt: new Date() } });
  await logActivity(user.studioId, user.name, `${user.email} signed in`);
  await startSession(user.id, user.studioId, form.get("remember") === "on");
  redirect(safeNext(form.get("next")));
}

const SignupSchema = z.object({
  studio: z.string().trim().min(2, "Enter your studio's name."),
  name: z.string().trim().min(2, "Enter your name."),
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  password: z.string().min(8, "Use at least 8 characters for your password."),
  timezone: z.string().min(1),
});

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "studio";
}

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const parsed = SignupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { studio, name, email, password, timezone } = parsed.data;

  if (await db.user.findUnique({ where: { email } })) {
    return { error: "There's already an account with that email. Sign in instead." };
  }
  let slug = slugify(studio);
  if (await db.studio.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;

  const tz = Intl.supportedValuesOf("timeZone").includes(timezone) ? timezone : "America/New_York";
  const created = await db.studio.create({
    data: {
      name: studio,
      slug,
      timezone: tz,
      locations: { create: { name: "Main mat" } },
      users: { create: { name, email, role: "OWNER", passwordHash: await bcrypt.hash(password, 10), lastSignInAt: new Date() } },
    },
    include: { users: true },
  });
  await logActivity(created.id, name, `Studio "${studio}" created`);
  await startSession(created.users[0].id, created.id, true);
  redirect("/app");
}

export async function logout() {
  await endSession();
  redirect("/login");
}
