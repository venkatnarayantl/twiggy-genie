import type { User } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/db";
import { AppError } from "../lib/errors";

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16) throw new Error("JWT_SECRET must be set (16+ characters)");
  return s;
}

export const assertAuthConfig = () => void secret();

export const signToken = (userId: string) =>
  jwt.sign({}, secret(), { subject: userId, expiresIn: "7d", algorithm: "HS256" });

/** Loads the user fresh on every request; nothing is cached between requests. */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const [scheme, token] = (req.headers.authorization ?? "").split(" ");
    let userId: string | undefined;
    if (scheme?.toLowerCase() === "bearer" && token) {
      try {
        userId = (jwt.verify(token, secret(), { algorithms: ["HS256"] }) as jwt.JwtPayload).sub;
      } catch {
        userId = undefined;
      }
    }
    const user = userId ? await prisma.user.findUnique({ where: { id: userId } }) : null;
    if (!user) {
      res.setHeader("WWW-Authenticate", "Bearer");
      throw new AppError("UNAUTHORIZED", "Missing or invalid bearer token.", 401);
    }
    req.user = user;
    next();
  } catch (e) {
    next(e);
  }
}
