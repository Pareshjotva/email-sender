import type { NextAuthConfig } from "next-auth";

// Edge-safe config: no Node.js imports (no mongoose, bcrypt, etc.)
export const authConfig: NextAuthConfig = {
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.tenantId = user.tenantId;
        token.id = user.id!;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.role = String(token.role);
        session.user.tenantId = String(token.tenantId);
        session.user.id = String(token.id);
      }
      return session;
    },
    authorized({ auth }) {
      return !!auth?.user;
    },
  },
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
};
