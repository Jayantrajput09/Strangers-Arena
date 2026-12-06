import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

const ToastContext = createContext(null);

let nextId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (message, options = {}) => {
      const id = nextId++;
      const toast = {
        id,
        message,
        variant: options.variant ?? "info",
        duration: options.duration ?? 3200,
      };

      setToasts((current) => [...current, toast]);

      if (toast.duration > 0) {
        window.setTimeout(() => dismiss(id), toast.duration);
      }

      return id;
    },
    [dismiss],
  );

  const api = useMemo(
    () => ({
      push,
      dismiss,
      success: (msg, opts) => push(msg, { ...opts, variant: "success" }),
      error: (msg, opts) => push(msg, { ...opts, variant: "error" }),
      info: (msg, opts) => push(msg, { ...opts, variant: "info" }),
    }),
    [push, dismiss],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}

      <div className="toast-stack" role="region" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast toast-${toast.variant}`}
            role="status"
          >
            <span className="toast-icon" aria-hidden="true">
              {toast.variant === "success" ? "✓" : toast.variant === "error" ? "✕" : "•"}
            </span>
            <span className="toast-message">{toast.message}</span>
            <button
              type="button"
              className="toast-close"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>.");
  return ctx;
}