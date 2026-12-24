import { and, eq } from "drizzle-orm";
import { db } from "../../db";
import { clinicalRecord, document, patient } from "../../db/schema";
import { storageService } from "../../services/storage.service";
import { cqrsEventStore, eventBus } from "../../lib/cqrs";
import { PatientAggregate } from "./patient.aggregate";
import { TRPCError } from "@trpc/server";
import { t } from "../../i18n";

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: t("notFound.patient") });

export interface CreatePatientCommand {
    nome: string;
    email?: string | null;
    telefone?: string | null;
    dataNascimento?: Date | null;
    cidade?: string | null;
    cpf?: string | null;
    psychologistId: string;
    valorSessao?: number | string | null;
    modeloCobranca?: string | null;
    nomeSocial?: string | null;
    rg?: string | null;
    profissao?: string | null;
    endereco?: string | null;
    cep?: string | null;
    uf?: string | null;
    contatoEmergencia?: string | null;
    respLegalNome?: string | null;
    respLegalParentesco?: string | null;
    respLegalCpf?: string | null;
    respLegalTelefone?: string | null;
    respLegalEmail?: string | null;
    servicoContratadoTipo?: string | null;
    dataInicioAcompanhamento?: Date | null;
    formaPagamento?: string | null;
    formaPagamentoDetalhe?: string | null;
    responsavelFinanceiroTipo?: string | null;
    responsavelFinanceiroDetalhe?: string | null;
    origemContato?: string | null;
    origemContatoDetalhe?: string | null;
}

export interface UpdatePatientCommand {
    id: string;
    nome: string;
    email?: string | null;
    telefone?: string | null;
    dataNascimento?: Date | null;
    cidade?: string | null;
    cpf?: string | null;
    psychologistId: string;
    valorSessao?: number | string | null;
    modeloCobranca?: string | null;
    nomeSocial?: string | null;
    rg?: string | null;
    profissao?: string | null;
    endereco?: string | null;
    cep?: string | null;
    uf?: string | null;
    contatoEmergencia?: string | null;
    respLegalNome?: string | null;
    respLegalParentesco?: string | null;
    respLegalCpf?: string | null;
    respLegalTelefone?: string | null;
    respLegalEmail?: string | null;
    servicoContratadoTipo?: string | null;
    dataInicioAcompanhamento?: Date | null;
    formaPagamento?: string | null;
    formaPagamentoDetalhe?: string | null;
    responsavelFinanceiroTipo?: string | null;
    responsavelFinanceiroDetalhe?: string | null;
    origemContato?: string | null;
    origemContatoDetalhe?: string | null;
}

export interface DeletePatientCommand {
    id: string;
    psychologistId: string;
}

async function patientStorageKeys({ id, psychologistId }: DeletePatientCommand): Promise<string[]> {
    const [documents, records] = await Promise.all([
        db
            .select({ storageKey: document.storageKey })
            .from(document)
            .where(and(eq(document.patientId, id), eq(document.psychologistId, psychologistId))),
        db
            .select({ storageKey: clinicalRecord.storageKey })
            .from(clinicalRecord)
            .where(and(eq(clinicalRecord.patientId, id), eq(clinicalRecord.psychologistId, psychologistId))),
    ]);
    return [...documents, ...records].map((row) => row.storageKey).filter((key): key is string => !!key);
}

async function deleteStoredFiles({ id, psychologistId }: DeletePatientCommand, storageKeys: string[]): Promise<void> {
    if (storageKeys.length === 0) return;
    const [remaining] = await db.select({ id: patient.id }).from(patient).where(eq(patient.id, id)).limit(1);
    if (remaining) return;
    const results = await Promise.allSettled(storageKeys.map((key) => storageService.deleteObject(key, psychologistId)));
    const failed = results.filter((result) => result.status === "rejected").length;
    if (failed > 0) console.error(`[paciente] ${failed} arquivo(s) do paciente ${id} não foram apagados do armazenamento.`);
}

export const patientCommands = {
    async create(command: CreatePatientCommand): Promise<string> {
        const id = crypto.randomUUID();
        const aggregate = new PatientAggregate();

        aggregate.create({
            id,
            ...command,
        });

        await cqrsEventStore.saveEvents(id, 0, aggregate.uncommittedEvents);

        await eventBus.publishAll(aggregate.uncommittedEvents);

        aggregate.clearUncommittedEvents();

        return id;
    },

    async update(command: UpdatePatientCommand): Promise<void> {
        const history = await cqrsEventStore.getEvents(command.id);
        if (history.length === 0) {
            throw notFound();
        }

        const aggregate = new PatientAggregate();
        
        aggregate.loadFromHistory(history);

        if (aggregate.state.psychologistId !== command.psychologistId) {
            throw notFound();
        }

        const expectedVersion = aggregate.version;

        aggregate.update({
            ...command,
        });

        await cqrsEventStore.saveEvents(command.id, expectedVersion, aggregate.uncommittedEvents);

        await eventBus.publishAll(aggregate.uncommittedEvents);

        aggregate.clearUncommittedEvents();
    },

    async setSessionPrice(command: { id: string; psychologistId: string; valorSessao: number }): Promise<void> {
        const history = await cqrsEventStore.getEvents(command.id);
        const aggregate = new PatientAggregate();
        aggregate.loadFromHistory(history);
        if (history.length === 0 || aggregate.state.isDeleted || aggregate.state.psychologistId !== command.psychologistId) {
            throw notFound();
        }
        const { isDeleted: _isDeleted, createdAt: _createdAt, updatedAt: _updatedAt, ...current } = aggregate.state;
        await this.update({ ...current, valorSessao: command.valorSessao });
    },

    async delete(command: DeletePatientCommand): Promise<void> {
        const history = await cqrsEventStore.getEvents(command.id);
        if (history.length === 0) {
            throw notFound();
        }

        const aggregate = new PatientAggregate();
        aggregate.loadFromHistory(history);

        if (aggregate.state.psychologistId !== command.psychologistId) {
            throw notFound();
        }

        const storageKeys = await patientStorageKeys(command);
        const expectedVersion = aggregate.version;

        aggregate.delete();

        await cqrsEventStore.saveEvents(command.id, expectedVersion, aggregate.uncommittedEvents);
        await eventBus.publishAll(aggregate.uncommittedEvents);
        aggregate.clearUncommittedEvents();

        await deleteStoredFiles(command, storageKeys);
    },
};
