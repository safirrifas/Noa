import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const adminRouter = router({
  listUsers: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.email !== process.env.OWNER_OPEN_ID) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Solo el creador puede acceder a esta función",
      });
    }
    return db.getAllUsers();
  }),

  deleteUser: protectedProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.email !== process.env.OWNER_OPEN_ID) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Solo el creador puede eliminar usuarios",
        });
      }

      const userToDelete = await db.getUserById(input.userId);
      if (userToDelete?.email === process.env.OWNER_OPEN_ID) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "No puedes eliminar al creador",
        });
      }

      await db.deleteUser(input.userId);
      return { success: true };
    }),

  toggleUserRole: protectedProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.email !== process.env.OWNER_OPEN_ID) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Solo el creador puede cambiar roles",
        });
      }

      const user = await db.getUserById(input.userId);
      if (!user) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Usuario no encontrado" });
      }

      if (user.email === process.env.OWNER_OPEN_ID) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "No puedes cambiar el rol del creador",
        });
      }

      const newRole = user.role === "admin" ? "user" : "admin";
      await db.updateUserRole(input.userId, newRole);
      return { success: true };
    }),
});
