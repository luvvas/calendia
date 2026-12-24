const PUBLIC_URL = process.env.PUBLIC_URL || "http://localhost:5173";

export const patientJoinUrl = (patientToken: string) => `${PUBLIC_URL}/consulta/entrar/${patientToken}`;
