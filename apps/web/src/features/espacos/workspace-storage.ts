const WORKSPACE_KEY = "espaco:ativo:v1";

export function readWorkspace(): string | null {
    try {
        return localStorage.getItem(WORKSPACE_KEY);
    } catch {
        return null;
    }
}

export function writeWorkspace(space: string) {
    try {
        localStorage.setItem(WORKSPACE_KEY, space);
    } catch {
        return;
    }
}

export function clearWorkspace() {
    try {
        localStorage.removeItem(WORKSPACE_KEY);
    } catch {
        return;
    }
}
