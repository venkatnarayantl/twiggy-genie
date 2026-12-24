import type { User } from "@prisma/client";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { Router } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "../lib/db";
import { AppError } from "../lib/errors";
import { requireAuth, signToken } from "../middleware/auth";
import { citySchema, dietSchema } from "../services/schemas";

export const authRouter = Router();

const profileShape = {
  name: z.string().trim().min(1).max(80),
  address: z.string().trim().max(200),
  city: citySchema,
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  diet: dietSchema,
  allergens: z.array(z.string().trim().min(1).max(40)).max(20),
  budget: z.number().int().positive().max(100_000),
};

const email = z.string().trim().toLowerCase().email();
const password = z.string().min(8).max(72);

const signupSchema = z.object({
  email, password,
  name: profileShape.name,
  city: citySchema,
  address: profileShape.address.default(""),
  lat: profileShape.lat.optional(),
  lng: profileShape.lng.optional(),
  diet: dietSchema.default("nonveg"),
  allergens: profileShape.allergens.default([]),
  budget: profileShape.budget.default(500),
});

const evalSchema = z.object({
  diet: dietSchema,
  allergens: profileShape.allergens.default([]),
  city: citySchema.default("Bengaluru"),
  budget: profileShape.budget.default(500),
  address: profileShape.address.optional(),
  lat: profileShape.lat.optional(),
  lng: profileShape.lng.optional(),
});

const publicUser = ({ passwordHash, ...user }: User) => user;

authRouter.post("/auth/signup", async (req, res) => {
  const { password, ...data } = signupSchema.parse(req.body);
  try {
    const user = await prisma.user.create({ data: { ...data, passwordHash: await bcrypt.hash(password, 10) } });
    res.status(201).json({ token: signToken(user.id), user: publicUser(user) });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      throw new AppError("EMAIL_TAKEN", "Email already registered.", 409);
    }
    throw e;
  }
});

authRouter.post("/auth/login", async (req, res) => {
  const body = z.object({ email, password: z.string().max(72) }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
    throw new AppError("INVALID_CREDENTIALS", "Wrong email or password.", 401);
  }
  res.json({ token: signToken(user.id), user: publicUser(user) });
});

authRouter.get("/auth/profile", requireAuth, (req, res) => {
  res.json(publicUser(req.user!));
});

authRouter.patch("/auth/profile", requireAuth, async (req, res) => {
  const data = z.object(profileShape).partial().strict().parse(req.body);
  const moved = data.city && data.city !== req.user!.city && data.lat === undefined;
  const user = await prisma.user.update({
    where: { id: req.user!.id },
    data: moved ? { ...data, lat: null, lng: null } : data,
  });
  res.json(publicUser(user));
});

/** Test contract: a fresh, isolated user per call. */
authRouter.post("/eval/token", async (req, res) => {
  const profile = evalSchema.parse(req.body);
  const id = randomUUID();
  const user = await prisma.user.create({
    data: {
      ...profile,
      id,
      email: `eval-${id}@eval.local`,
      name: "Eval User",
      passwordHash: await bcrypt.hash(randomUUID(), 4), // random and never disclosed
    },
  });
  res.json({ token: signToken(user.id) });
});
