import { Button } from "@/components/ui/button";
import { ALL_SPACES } from "./workspace";
import { useWorkspace } from "./use-workspace";

export function ShowAllButton() {
    const { setActive } = useWorkspace();
    return (
        <Button variant="outline" size="sm" className="mt-4" onClick={() => setActive(ALL_SPACES)}>
            Ver todos os espaços
        </Button>
    );
}
