import { faker } from "@faker-js/faker/locale/pt_BR";

const CITIES = [
    { cidade: "São Paulo", uf: "SP", ddd: 11, weight: 8 },
    { cidade: "Santo André", uf: "SP", ddd: 11, weight: 3 },
    { cidade: "Guarulhos", uf: "SP", ddd: 11, weight: 2 },
    { cidade: "Osasco", uf: "SP", ddd: 11, weight: 2 },
    { cidade: "Campinas", uf: "SP", ddd: 19, weight: 1 },
    { cidade: "Santos", uf: "SP", ddd: 13, weight: 1 },
    { cidade: "Rio de Janeiro", uf: "RJ", ddd: 21, weight: 1 },
    { cidade: "Belo Horizonte", uf: "MG", ddd: 31, weight: 1 },
    { cidade: "Curitiba", uf: "PR", ddd: 41, weight: 1 },
];

const SESSION_PRICES = [150, 160, 180, 180, 200, 200, 220, 250, 280];

const slug = (text: string) =>
    text
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z]+/g, ".");

export const phoneFor = (ddd: number) => `(${ddd}) 90000-${faker.string.numeric(4)}`;

export function demoPerson() {
    const { ddd, cidade, uf } = faker.helpers.weightedArrayElement(CITIES.map((city) => ({ value: city, weight: city.weight })));
    const nome = `${faker.person.firstName()} ${faker.person.lastName()}`;
    return {
        nome,
        email: `${slug(nome)}@example.com`,
        telefone: phoneFor(ddd),
        cidade,
        uf,
        valorSessao: faker.helpers.arrayElement(SESSION_PRICES),
    };
}
