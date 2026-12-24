import { faker } from "@faker-js/faker/locale/pt_BR";

export type Payer = { id: string; valorSessao: number; startedAt: Date };
export type PlannedTransaction = {
    type: "income" | "expense";
    description: string;
    category: string;
    amount: number;
    date: Date;
    patientId: string | null;
};

const MONTHLY_EXPENSES = [
    { day: 5, description: "Aluguel do consultório", category: "Aluguel", amount: 1200 },
    { day: 8, description: "Internet e telefone", category: "Contas", amount: 129.9 },
    { day: 10, description: "Honorários do contador", category: "Contabilidade", amount: 250 },
    { day: 15, description: "Supervisão clínica", category: "Supervisão", amount: 300 },
];

const OCCASIONAL_EXPENSES = [
    { day: 12, description: "Material de escritório", category: "Material", min: 40, max: 160 },
    { day: 18, description: "Livros e testes", category: "Material", min: 80, max: 320 },
    { day: 22, description: "Anúncio em rede social", category: "Divulgação", min: 100, max: 250 },
];

const PREPAID_SHARE = 0.25;
const TAX_DAY = 20;
const TAX_RATE = 0.06;
const cents = (value: number) => Math.round(value * 100) / 100;

export function planTransactions(
    payers: Payer[],
    { now, months, payersPerMonth, incomeUntil, expenseScale = 1 }: { now: Date; months: number; payersPerMonth: number; incomeUntil: Date; expenseScale?: number }
): PlannedTransaction[] {
    const planned: PlannedTransaction[] = [];
    let previousIncome = 0;
    for (let back = months; back >= 0; back--) {
        const on = (day: number) => new Date(now.getFullYear(), now.getMonth() - back, day);
        const active = payers.filter(({ startedAt }) => startedAt <= on(1));
        const income = faker.helpers.arrayElements(active, Math.min(active.length, payersPerMonth)).map((payer, index) => {
            const isPrepaid = index < payersPerMonth * PREPAID_SHARE;
            const sessions = isPrepaid ? 4 : faker.number.int({ min: 2, max: 4 });
            return {
                type: "income" as const,
                isPrepaid,
                description: isPrepaid ? "Pacote mensal de 4 sessões" : `Pagamento de ${sessions} sessões`,
                category: "Sessão",
                amount: sessions * payer.valorSessao,
                date: on(faker.number.int(isPrepaid ? { min: 1, max: 4 } : { min: 5, max: 28 })),
                patientId: payer.id,
            };
        });
        const expense = (day: number, description: string, category: string, amount: number) => ({
            type: "expense" as const,
            description,
            category,
            amount: cents(amount),
            date: on(day),
            patientId: null,
        });
        planned.push(
            ...income.filter(({ date, isPrepaid }) => isPrepaid || date < incomeUntil).map(({ isPrepaid, ...row }) => row),
            ...MONTHLY_EXPENSES.map((e) => expense(e.day, e.description, e.category, e.amount * expenseScale)),
            ...faker.helpers
                .arrayElements(OCCASIONAL_EXPENSES, { min: 0, max: 2 })
                .map((e) => expense(e.day, e.description, e.category, faker.number.int({ min: e.min, max: e.max }) * expenseScale)),
            ...(previousIncome > 0 ? [expense(TAX_DAY, "Imposto do mês anterior", "Impostos", previousIncome * TAX_RATE)] : [])
        );
        previousIncome = income.reduce((total, { amount }) => total + amount, 0);
    }
    return planned.filter(({ date }) => date <= now);
}
