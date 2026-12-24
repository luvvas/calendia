import type { RouterInputs, RouterOutputs } from "@/lib/trpc";

export type FormListItem = RouterOutputs["form"]["list"][number];
export type FormInput = RouterInputs["form"]["create"];
export type FormQuestion = RouterOutputs["form"]["getById"]["questions"][number];
export type FormAnswers = RouterInputs["publicForm"]["answer"]["answers"];
