import { z } from "zod";
import { router, protectedProcedure } from "../trpc/index";
import { homeService } from "../services/home.service";

export const homeRouter = router({
    summary: protectedProcedure
        .input(z.object({ today: z.iso.date(), monthStart: z.date(), monthEnd: z.date() }))
        .query(async ({ ctx, input }) => {
            return homeService.summary(ctx.session.user.id, input);
        }),
});
