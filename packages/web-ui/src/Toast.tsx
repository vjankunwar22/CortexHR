import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Kind = "success" | "error";
type Item = { id: number; kind: Kind; message: string };

const ToastContext = createContext<(message: string, kind?: Kind) => void>(() => {});

export const useToast = () => useContext(ToastContext);

let nextId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const push = useCallback((message: string, kind: Kind = "success") => {
    const id = nextId++;
    setItems(s => [...s, { id, kind, message }]);
    setTimeout(() => setItems(s => s.filter(i => i.id !== id)), 4000);
  }, []);

  return (
    <ToastContext value={push}>
      {children}
      <div role="status" aria-live="polite" className="fixed right-4 bottom-4 flex flex-col gap-2">
        {items.map(i => (
          <div
            key={i.id}
            className={`rounded-ui px-4 py-2 text-sm text-white ${i.kind === "error" ? "bg-danger" : "bg-success"}`}>
            {i.message}
          </div>
        ))}
      </div>
    </ToastContext>
  );
}
