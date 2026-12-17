"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import type { ToastTone } from "@/lib/client";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

export function Toast({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ message: string; tone?: ToastTone }>).detail;
      if (!detail?.message) return;
      counter.current += 1;
      const id = counter.current;
      setItems((current) => [...current.slice(-3), { id, message: detail.message, tone: detail.tone ?? "success" }]);
      window.setTimeout(() => {
        setItems((current) => current.filter((item) => item.id !== id));
      }, detail.tone === "error" ? 6000 : 3800);
    };
    window.addEventListener("cachrist:toast", handler);
    return () => window.removeEventListener("cachrist:toast", handler);
  }, []);

  return (
    <>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {items.map((item) => (
          <div key={item.id} className={`toast ${item.tone}`} role="status">
            <Icon name={item.tone === "error" ? "error" : item.tone === "info" ? "info" : "check_circle"} />
            <span>{item.message}</span>
          </div>
        ))}
      </div>
    </>
  );
}
