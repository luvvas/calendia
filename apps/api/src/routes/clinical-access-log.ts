import { z } from "zod";
import { router, protectedProcedure } from "../trpc/index";
import { clinicalAccessLogService } from "../services/clinical-access-log.service";

export const clinicalAccessLogRouter = router({
    list: protectedProcedure
        .input(
            z.object({
                patientId: z.string().min(1),
                cursor: z.object({ createdAt: z.date(), id: z.string().min(1) }).nullish(),
            })
        )
        .query(async ({ ctx, input }) => {
            return clinicalAccessLogService.list(ctx.session.user.id, input.patientId, input.cursor);
        }),
});
