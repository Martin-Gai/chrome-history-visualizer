import { PrismaAdapter } from "@next-auth/prisma-adapter";
import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { db } from "@/lib/db";

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

if (!googleClientId || !googleClientSecret) {
  console.warn("Missing Google OAuth env vars. Sign-in will fail until configured.");
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(db),
  session: {
    strategy: "database"
  },
  providers: [
    GoogleProvider({
      clientId: googleClientId ?? "MISSING_GOOGLE_CLIENT_ID",
      clientSecret: googleClientSecret ?? "MISSING_GOOGLE_CLIENT_SECRET"
    })
  ],
  pages: {
    signIn: "/signin"
  },
  callbacks: {
    session: async ({ session, user }) => {
      if (session.user) {
        session.user.id = user.id;
      }
      return session;
    }
  }
};

export const getAuthSession = () => getServerSession(authOptions);
