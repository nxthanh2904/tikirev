import { createCallerFactory, createTRPCRouter } from "~/server/api/trpc";
import { userRouter } from "./routers/user";
import { adminRouter } from "./routers/admin";
import { itemRouter } from "./routers/item";
import { pricingRouter } from "./routers/pricing";
import { cloudbedsRouter } from "./routers/cloudbeds";

export const appRouter = createTRPCRouter({
  user: userRouter,
  admin: adminRouter,
  item: itemRouter,
  pricing: pricingRouter,
  cloudbeds: cloudbedsRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
