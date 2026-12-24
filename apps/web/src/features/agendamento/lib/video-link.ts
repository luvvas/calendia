interface VideoLinkMessage {
    patientName: string;
    psychologistName: string;
    date: Date;
    startTime: string;
    url: string;
}

export function buildVideoLinkMessage({ patientName, psychologistName, date, startTime, url }: VideoLinkMessage) {
    const day = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" }).format(date);
    return [
        `Olá, ${patientName.split(" ")[0]}! Tudo bem?`,
        `Nossa sessão online é ${day}, às ${startTime}.`,
        "",
        "Na hora, é só abrir este link:",
        url,
        "",
        psychologistName,
    ].join("\n");
}
