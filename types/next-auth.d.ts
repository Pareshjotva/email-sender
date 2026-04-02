import NextAuth from "next-auth";

declare module "next-auth" {
  interface User {
    role: string;
    tenantId: string;
  }
  interface Session {
    user: User & { id: string };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: string;
    tenantId: string;
    id: string;
  }
}
