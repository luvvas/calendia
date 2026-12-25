import { AppSheetFooter } from "@/components/layout/app-sheet";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Repeat } from "lucide-react";
import { i18n } from "@/i18n";
import { dateFormat } from "@/i18n/format";
import { logger } from "@/lib/logger";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ReminderSettings } from "@/components/reminder-settings";
import { reminderLabel } from "@/lib/reminder";
import {
    createAppointmentSchema,
    SESSION_TYPE_OPTIONS,
    STATUS_OPTIONS,
    toFormDefaultValues,
    TYPE_OPTIONS,
    type AppointmentFormInitialData,
    type AppointmentFormValues,
    type ReminderDefaults,
} from "../appointment-schema";
import { useFeatureFlag } from "@/lib/feature-flags";
import { useSlotAvailability } from "../hooks/use-slot-availability";
import { defaultTimeRange, hasVideoCallEnded, isVideoCallAvailable } from "../lib/time";
import { DateTimeFields } from "./date-time-fields";
import { FieldError, FormSelectField } from "./form-select-field";
import { LocationFields } from "./location-fields";
import { MoreOptions } from "./more-options";
import { PatientVideoLink } from "./patient-video-link";
import { FreeSlotsPicker } from "./free-slots-picker";
import { RoomWarning, ScheduleWarning } from "./slot-warnings";
import { useMarkSheetChanged } from "@/components/layout/app-sheet-context";
import { PatientPicker } from "./patient-picker";
import { RepeatFields } from "./repeat-fields";
import { VideoCallButton } from "./video-call-button";

interface NewAppointmentFormProps {
    onSave: (data: AppointmentFormValues) => Promise<void>;
    onCancel: () => void;
    initialData?: AppointmentFormInitialData;
    onDelete?: () => Promise<void>;
    readOnly?: boolean;
}

type SlotError = { key: string; kind: "room" | "confirm" };

function formatSentAt(value: Date | string): string {
    return dateFormat({
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(value));
}

function reminderStatus(initialData: AppointmentFormInitialData): string {
    if (initialData.reminderSentAt) {
        return i18n.t("agendamento:reminder.sentAt", { date: formatSentAt(initialData.reminderSentAt) });
    }
    const minutes = initialData.reminderMinutesBefore;
    return minutes
        ? i18n.t("agendamento:reminder.scheduledWhen", { when: reminderLabel(minutes) })
        : i18n.t("agendamento:reminder.scheduled");
}

function videoCallAppointmentId(initialData: AppointmentFormInitialData | undefined): string | null {
    if (!initialData?.id || initialData.sessionType !== "online" || !initialData.isMine) return null;
    if (initialData.status === "cancelled") return null;
    if (!initialData.date || !initialData.startTime || !initialData.endTime) return null;
    const available = isVideoCallAvailable(new Date(initialData.date), initialData.startTime, initialData.endTime);
    return available ? initialData.id : null;
}

function canSharePatientLink(initialData: AppointmentFormInitialData | undefined): boolean {
    if (!initialData?.id || !initialData.isMine || initialData.sessionType !== "online" || initialData.meetingUrl) return false;
    if (initialData.status !== "pending" && initialData.status !== "confirmed") return false;
    if (!initialData.date || !initialData.endTime) return false;
    return !hasVideoCallEnded(new Date(initialData.date), initialData.endTime);
}

export function NewAppointmentForm(props: NewAppointmentFormProps) {
    const isNew = !props.initialData?.id;
    const { data: me, isPending } = trpc.psychologist.me.useQuery(undefined, { enabled: isNew });

    if (isNew && isPending) {
        return (
            <div className="flex justify-center py-12">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    const reminderDefaults = me
        ? { enabled: me.reminderDefaultEnabled, minutesBefore: me.reminderDefaultMinutesBefore }
        : undefined;
    return <AppointmentFormFields {...props} reminderDefaults={reminderDefaults} />;
}

function AppointmentFormFields({
    onSave,
    onCancel,
    initialData,
    onDelete,
    readOnly = false,
    reminderDefaults,
}: NewAppointmentFormProps & { reminderDefaults?: ReminderDefaults }) {
    const { t } = useTranslation(["agendamento", "common"]);
    const schema = useMemo(() => createAppointmentSchema(t), [t]);
    const markSheetChanged = useMarkSheetChanged();
    const paymentsEnabled = useFeatureFlag("pagamentos");
    const videoAppointmentId = videoCallAppointmentId(initialData);

    const { data: patients } = trpc.patient.list.useQuery();
    const patientOptions = useMemo(
        () => (patients ?? []).map((p) => ({ value: p.id, label: p.nome })),
        [patients]
    );

    const [defaultValues] = useState(() =>
        toFormDefaultValues(
            initialData,
            defaultTimeRange(),
            reminderDefaults
        )
    );
    const {
        register,
        handleSubmit,
        control,
        setValue,
        getValues,
        formState: { errors, isSubmitting },
    } = useForm<AppointmentFormValues>({
        resolver: zodResolver(schema),
        defaultValues,
    });

    const [reminderEnabled, reminderMinutesBefore, patientId, type, notes, meetingUrl] = useWatch({
        control,
        name: ["reminderEnabled", "reminderMinutesBefore", "patientId", "type", "notes", "meetingUrl"],
    });
    const patient = patients?.find((p) => p.id === patientId);
    const savedPatient = patients?.find((p) => p.id === initialData?.patientId);
    const patientWithoutEmail = !!patientId && !!patients && !patient?.email;
    const [showsMore, setShowsMore] = useState(readOnly || !!initialData?.notes || !!initialData?.meetingUrl);

    const slot = useSlotAvailability({ control, setValue, getValues, appointmentId: initialData?.id, readOnly });
    const { startTime, endTime, status, sessionType, activeCheck, hasWarning, roomBlocked, needsRoom, slotKey } = slot;

    const [confirmedFor, setConfirmedFor] = useState<string | null>(null);
    const [errorFor, setErrorFor] = useState<SlotError | null>(null);
    const confirmed = confirmedFor === slotKey;
    const roomError = errorFor?.key === slotKey && errorFor.kind === "room";
    const confirmError = errorFor?.key === slotKey && errorFor.kind === "confirm";
    const disabled = isSubmitting || readOnly;
    const showsMissedHint =
        paymentsEnabled && !!initialData?.id && !readOnly && status === "missed" && initialData.status !== "missed";

    const isNew = !initialData?.id;
    const showsPatientLink = sessionType === "online" && patientId === initialData?.patientId && canSharePatientLink(initialData);
    const moreSummary =
        [
            type !== "individual" && t(TYPE_OPTIONS.find((option) => option.value === type)!.labelKey),
            reminderEnabled && t("reminder.title"),
            notes?.trim() && t("form.notes"),
            sessionType === "online" && meetingUrl?.trim() && t("form.ownVideoLink"),
        ]
            .filter(Boolean)
            .join(" · ") || t("form.moreOptionsHint");

    const onInvalid = (invalid: typeof errors) => {
        if (invalid.meetingUrl) setShowsMore(true);
    };

    const onSubmitForm = async (data: AppointmentFormValues) => {
        if (status !== "cancelled" && (needsRoom || roomBlocked)) {
            setErrorFor({ key: slotKey, kind: "room" });
            return;
        }
        if (hasWarning && !confirmed) {
            setErrorFor({ key: slotKey, kind: "confirm" });
            return;
        }
        try {
            await onSave({
                ...data,
                roomId: slot.selectedRoomId ?? "",
                allowScheduleConflicts: hasWarning && confirmed,
            });
        } catch (error) {
            logger.error("Erro ao salvar o agendamento", error);
        }
    };

    return (
        <form noValidate onSubmit={handleSubmit(onSubmitForm, onInvalid)} className="flex flex-col h-full space-y-4">
            <div className="flex-1 space-y-4">
                <div className="grid grid-cols-2 items-end gap-3 sm:items-start sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
                    <div className="col-span-2 grid min-w-0 gap-2 sm:col-span-1">
                        <Label htmlFor="patientId">{t("form.patient")}</Label>
                        <Controller
                            control={control}
                            name="patientId"
                            render={({ field }) => (
                                <PatientPicker
                                    id="patientId"
                                    value={field.value}
                                    options={patientOptions}
                                    disabled={disabled}
                                    onChange={field.onChange}
                                />
                            )}
                        />
                        <FieldError message={errors.patientId?.message} />
                    </div>
                    <FormSelectField
                        control={control}
                        name="sessionType"
                        label={t("form.channel")}
                        placeholder={t("form.channelPlaceholder")}
                        options={SESSION_TYPE_OPTIONS.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))}
                        disabled={disabled}
                    />
                    <FormSelectField
                        control={control}
                        name="status"
                        label={t("form.status")}
                        placeholder={t("form.status")}
                        options={STATUS_OPTIONS.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))}
                        disabled={disabled}
                    />
                </div>
                {showsMissedHint && <p className="text-xs text-muted-foreground">{t("form.missedHint")}</p>}

                <div className="grid grid-cols-1 gap-3">
                    <DateTimeFields
                        control={control}
                        errors={errors}
                        disabled={disabled}
                        onStartChange={slot.handleStartChange}
                        onEndChange={slot.handleEndChange}
                    />

                    {slot.clinicsWithRooms.length > 0 && (
                        <LocationFields
                            control={control}
                            sessionType={sessionType}
                            clinics={slot.clinicsWithRooms}
                            selectedClinic={slot.selectedClinic}
                            disabled={disabled}
                            onClinicChange={slot.handleClinicChange}
                        />
                    )}

                    {!readOnly && slot.free && (
                        <FreeSlotsPicker
                            free={slot.free}
                            inClinic={slot.inClinic}
                            hasSelectedRoom={!!slot.selectedRoomId}
                            startTime={startTime}
                            endTime={endTime}
                            disabled={isSubmitting}
                            onPick={(picked) => {
                                markSheetChanged();
                                slot.pickSlot(picked);
                            }}
                        />
                    )}

                    {!readOnly && slot.inClinic && activeCheck && (roomBlocked || needsRoom) && (
                        <RoomWarning
                            check={activeCheck}
                            startTime={startTime}
                            roomBlocked={roomBlocked}
                            showError={roomError}
                            disabled={isSubmitting}
                            onPickRoom={(roomId) => {
                                markSheetChanged();
                                setValue("roomId", roomId);
                            }}
                        />
                    )}

                    {hasWarning && activeCheck && (
                        <ScheduleWarning
                            check={activeCheck}
                            startTime={startTime}
                            confirmed={confirmed}
                            showError={confirmError}
                            disabled={isSubmitting}
                            onConfirmedChange={(v) => {
                                setConfirmedFor(v ? slotKey : null);
                                if (confirmError) setErrorFor(null);
                            }}
                        />
                    )}
                </div>

                {isNew && !readOnly && <RepeatFields control={control} errors={errors} disabled={disabled} />}

                {initialData?.seriesId && (
                    <p className="flex items-center gap-2 rounded-lg border p-3 text-sm text-muted-foreground">
                        <Repeat className="size-4 text-primary/70" />
                        {t("form.seriesHint")}
                    </p>
                )}

                <MoreOptions open={showsMore} onOpenChange={setShowsMore} summary={moreSummary}>
                    <FormSelectField
                        control={control}
                        name="type"
                        label={t("form.type")}
                        placeholder={t("form.typePlaceholder")}
                        options={TYPE_OPTIONS.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))}
                        disabled={disabled}
                    />
                    {!readOnly && (
                        <ReminderSettings
                            idPrefix="reminder"
                            title={t("reminder.title")}
                            description={t("reminder.description")}
                            enabled={reminderEnabled}
                            minutesBefore={reminderMinutesBefore}
                            onEnabledChange={(v) => setValue("reminderEnabled", v, { shouldDirty: true })}
                            onMinutesBeforeChange={(v) => setValue("reminderMinutesBefore", v, { shouldDirty: true })}
                            disabled={disabled}
                        >
                            {reminderEnabled && sessionType === "online" && !patientWithoutEmail && !initialData?.reminderSentAt && (
                                <p className="text-xs text-muted-foreground">{t("reminder.withLink")}</p>
                            )}
                            {showsMore && reminderEnabled && patientWithoutEmail && (
                                <p className="text-xs text-amber-600">
                                    {t("reminder.noEmail")}
                                </p>
                            )}
                            {reminderEnabled && initialData?.reminderSentAt && (
                                <p className="text-xs text-muted-foreground">{reminderStatus(initialData)}</p>
                            )}
                        </ReminderSettings>
                    )}

                    {readOnly && initialData?.reminderEnabled && (
                        <p className="rounded-lg border p-3 text-sm text-muted-foreground">{reminderStatus(initialData)}</p>
                    )}

                    <div className="grid gap-2">
                        <Label htmlFor="notes">{t("form.notes")}</Label>
                        <Textarea
                            id="notes"
                            placeholder={t("form.notesPlaceholder")}
                            className="resize-none"
                            rows={2}
                            disabled={disabled}
                            {...register("notes")}
                        />
                    </div>

                    {sessionType === "online" && (
                        <div className="grid gap-2">
                            <Label htmlFor="meetingUrl">{t("form.meetingUrl")}</Label>
                            <Input
                                id="meetingUrl"
                                type="url"
                                placeholder={t("form.meetingUrlPlaceholder")}
                                disabled={disabled}
                                {...register("meetingUrl")}
                            />
                            <FieldError message={errors.meetingUrl?.message} />
                            <p className="text-xs text-muted-foreground">
                                {t("form.meetingUrlHint")}
                            </p>
                        </div>
                    )}
                </MoreOptions>
                {!showsMore && reminderEnabled && patientWithoutEmail && (
                    <p className="text-xs text-amber-600">{t("reminder.noEmail")}</p>
                )}
            </div>

            {showsPatientLink && initialData?.id && initialData.date && initialData.startTime && (
                <PatientVideoLink
                    appointmentId={initialData.id}
                    patientName={savedPatient?.nome ?? ""}
                    patientPhone={savedPatient?.telefone}
                    date={new Date(initialData.date)}
                    startTime={initialData.startTime}
                />
            )}
            {videoAppointmentId && (
                <VideoCallButton appointmentId={videoAppointmentId} meetingUrl={initialData?.meetingUrl} />
            )}
            <AppSheetFooter>
                    {onDelete && !readOnly && (
                        <Button type="button" variant="destructive" onClick={onDelete} className="mr-auto">
                            {t("actions.delete")}
                        </Button>
                    )}
                    <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                        {readOnly ? t("common:close") : t("actions.cancel")}
                    </Button>
                    {!readOnly && (
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                            {t("actions.save")}
                        </Button>
                    )}
            </AppSheetFooter>
        </form>
    );
}
