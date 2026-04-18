import { DefaultSession } from "next-auth";
import "next-auth";
import "next-auth/jwt";

type AppUserRole = "admin" | "faculty" | "enrollment_officer";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      role: AppUserRole;
    };
  }

  interface User {
    role: AppUserRole;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: AppUserRole;
  }
}
