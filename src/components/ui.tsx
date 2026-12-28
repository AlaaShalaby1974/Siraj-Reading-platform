/** Small building blocks in Siraj's look. */
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

export const gradientText = "bg-gradient-to-l from-orange-600 to-blue-600 bg-clip-text text-transparent";
export const primaryButton =
  "rounded-xl bg-gradient-to-l from-orange-600 to-orange-500 px-4 py-3 font-semibold text-white transition-all hover:scale-[1.02] hover:shadow-lg disabled:opacity-50 disabled:hover:scale-100";
export const continueButton =
  "rounded-xl bg-gradient-to-l from-orange-500 to-blue-500 px-4 py-3 font-semibold text-white transition-all hover:scale-[1.02] hover:shadow-lg";
export const quietButton =
  "rounded-xl border-2 border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:border-orange-300 hover:text-orange-700 disabled:opacity-50";
export const inputClass =
  "w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-3 outline-none transition-all focus:border-orange-500 focus:ring-2 focus:ring-orange-200";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border-2 border-gray-100 bg-white p-6 shadow-lg ${className}`}>{children}</div>;
}

export function Spinner() {
  return (
    <div className="flex justify-center py-20">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
    </div>
  );
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-3xl font-bold text-gray-900">{children}</h2>
      {aside}
    </div>
  );
}

export function Pill({ children, tone = "blue" }: { children: ReactNode; tone?: "blue" | "orange" | "green" | "red" | "gray" }) {
  const tones = {
    blue: "bg-blue-100 text-blue-700",
    orange: "bg-orange-100 text-orange-700",
    green: "bg-green-100 text-green-700",
    red: "bg-red-100 text-red-700",
    gray: "bg-gray-100 text-gray-600",
  };
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function Modal({
  title,
  onClose,
  children,
  footer,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className={`flex max-h-[90vh] w-full flex-col rounded-3xl bg-white shadow-2xl ${wide ? "max-w-3xl" : "max-w-lg"}`}>
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-6 py-4">
          <h3 className="text-xl font-bold">{title}</h3>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-gray-500 hover:bg-gray-100" aria-label="إغلاق">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">{children}</div>
        {footer ? <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 px-6 py-4">{footer}</div> : null}
      </div>
    </div>
  );
}

/* ---------- Confirmation (in the page, instead of the browser's blocking dialog) ---------- */

type Ask = { message: string; resolve: (ok: boolean) => void };
let showAsk: ((ask: Ask) => void) | null = null;

/** Asks the person to confirm a step; resolves true on «تأكيد». */
export function ask(message: string): Promise<boolean> {
  return new Promise((resolve) => (showAsk ? showAsk({ message, resolve }) : resolve(window.confirm(message))));
}

/** Mounted once in the app: shows the questions `ask` sends. */
export function ConfirmHost() {
  const [current, setCurrent] = useState<Ask | null>(null);
  useEffect(() => {
    showAsk = setCurrent;
    return () => {
      showAsk = null;
    };
  }, []);
  if (!current) return null;
  const close = (ok: boolean) => {
    current.resolve(ok);
    setCurrent(null);
  };
  return (
    <Modal
      title="تأكيد"
      onClose={() => close(false)}
      footer={
        <>
          <button type="button" className={quietButton} onClick={() => close(false)}>
            إلغاء
          </button>
          <button type="button" className={primaryButton} autoFocus onClick={() => close(true)}>
            تأكيد
          </button>
        </>
      }
    >
      <p className="leading-relaxed text-gray-700">{current.message}</p>
    </Modal>
  );
}
