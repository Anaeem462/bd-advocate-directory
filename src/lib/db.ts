/**
 * [বাংলা নোট] প্রিজমা (Prisma) ডেটাবেজ ক্লায়েন্ট সিঙ্গেলটন। সার্ভারলেস ও ডেভ রিলোডে বাড়তি কানেকশন তৈরি হওয়া রোধ করে।
 */

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
