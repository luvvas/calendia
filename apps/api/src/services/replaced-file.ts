import { and, eq } from "drizzle-orm";
import { db } from "../db";
import { clinicalRecord, document } from "../db/schema";
import { storageService } from "./storage.service";

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function isStorageKeyInUse(psychologistId: string, storageKey: string, executor: Transaction | typeof db = db): Promise<boolean> {
    const [documents, records] = await Promise.all([
        executor
            .select({ id: document.id })
            .from(document)
            .where(and(eq(document.psychologistId, psychologistId), eq(document.storageKey, storageKey)))
            .limit(1),
        executor
            .select({ id: clinicalRecord.id })
            .from(clinicalRecord)
            .where(and(eq(clinicalRecord.psychologistId, psychologistId), eq(clinicalRecord.storageKey, storageKey)))
            .limit(1),
    ]);
    return documents.length > 0 || records.length > 0;
}

export async function deleteUnusedFile(tx: Transaction, psychologistId: string, storageKey: string): Promise<void> {
    if (await isStorageKeyInUse(psychologistId, storageKey, tx)) return;
    await storageService.deleteObject(storageKey, psychologistId);
}

export async function deleteReplacedFile(psychologistId: string, previousKey: string, newKey: string): Promise<void> {
    try {
        if (await isStorageKeyInUse(psychologistId, previousKey)) return;
        if (!(await storageService.objectExists(newKey, psychologistId))) {
            console.error(`[arquivo] O arquivo novo não está no armazenamento; o anterior foi mantido: ${previousKey}`);
            return;
        }
        await storageService.deleteObject(previousKey, psychologistId);
    } catch (error) {
        console.error(`[arquivo] O arquivo substituído não foi apagado do armazenamento: ${previousKey}`, error);
    }
}
