import { router } from "../trpc/index";
import { psychologistRouter } from "./psychologist";
import { patientRouter } from "./patient";
import { appointmentRouter } from "./appointment";
import { clinicRouter } from "./clinic";
import { financialRouter } from "./financial";
import { documentRouter } from "./document";
import { clinicalRecordRouter } from "./clinical-record";
import { videoSessionRouter } from "./video-session";
import { feedbackRouter } from "./feedback";
import { billingRouter } from "./billing";
import { featureFlagsRouter } from "./feature-flags";
import { homeRouter } from "./home";
import { formRequestRouter, formRouter, publicFormRouter } from "./form";
import { clinicalAccessLogRouter } from "./clinical-access-log";

export const appRouter = router({
    psychologist: psychologistRouter,
    patient: patientRouter,
    appointment: appointmentRouter,
    clinic: clinicRouter,
    financial: financialRouter,
    document: documentRouter,
    clinicalRecord: clinicalRecordRouter,
    clinicalAccessLog: clinicalAccessLogRouter,
    videoSession: videoSessionRouter,
    feedback: feedbackRouter,
    billing: billingRouter,
    featureFlags: featureFlagsRouter,
    home: homeRouter,
    form: formRouter,
    formRequest: formRequestRouter,
    publicForm: publicFormRouter,
});

export type AppRouter = typeof appRouter;
