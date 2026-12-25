import { z } from "zod";
import { router, protectedProcedure } from "../trpc/index";
import { feedbackService } from "../services/feedback.service";
import { SCREENSHOT_DATA_URL } from "../services/email.service";

export const feedbackRouter = router({
    submit: protectedProcedure
        .input(
            z.object({
                message: z.string().min(5).max(1000),
                page: z.string().max(255),
                category: z.enum(["confuso", "nao_funciona", "sugestao", "outro"]),
                screenshotBase64: z.string().max(1_500_000).regex(SCREENSHOT_DATA_URL).optional(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            const { id, name, email } = ctx.session.user;
            await feedbackService.submit({ id, name, email }, input);
        }),
});
