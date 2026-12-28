/** «اشترك الآن للمدارس»: a school leaves its details; the request is saved in Siraj and emailed to the owner. */
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { submitSchoolRequest } from "@/lib/actions";
import type { SchoolRequestForm } from "@/lib/domain";
import { useMessages } from "@/lib/messages";
import { useAction } from "@/lib/use-action";
import { Modal, inputClass } from "./ui";

const EMPTY: SchoolRequestForm = {
  school_name: "", contact_name: "", job_title: "", email: "", phone: "", emirate: "", students_count: "", message: "", website: "",
};

export function SchoolRequestModal({ onClose }: { onClose: () => void }) {
  const m = useMessages().landing.request;
  const [form, setForm] = useState<SchoolRequestForm>(EMPTY);
  const [done, setDone] = useState(false);
  const send = useAction(submitSchoolRequest, { onSuccess: () => setDone(true) });
  const set = (key: keyof SchoolRequestForm) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  if (done) {
    return (
      <Modal title={m.title} onClose={onClose}>
        <div className="space-y-4 py-6 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
          <p className="text-lg font-semibold text-gray-800">{m.done}</p>
          <button type="button" onClick={onClose} className="rounded-xl bg-violet-700 px-6 py-2.5 font-bold text-white">
            {m.close}
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={m.title} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          send.mutate(form);
        }}
      >
        <p className="text-gray-600">{m.intro}</p>
        <Field label={m.school}>
          <input required maxLength={120} className={inputClass} value={form.school_name} onChange={set("school_name")} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={m.contact}>
            <input required maxLength={80} className={inputClass} value={form.contact_name} onChange={set("contact_name")} />
          </Field>
          <Field label={m.job}>
            <input maxLength={60} className={inputClass} value={form.job_title} onChange={set("job_title")} />
          </Field>
          <Field label={m.email}>
            <input required type="email" dir="ltr" maxLength={160} className={inputClass} value={form.email} onChange={set("email")} />
          </Field>
          <Field label={m.phone}>
            <input type="tel" dir="ltr" maxLength={20} className={inputClass} value={form.phone} onChange={set("phone")} />
          </Field>
          <Field label={m.emirate}>
            <select className={inputClass} value={form.emirate} onChange={set("emirate")}>
              <option value="">{m.emirateNone}</option>
              {Object.entries(m.emirates).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field label={m.students}>
            <input type="number" min={1} max={20000} className={inputClass} value={form.students_count} onChange={set("students_count")} />
          </Field>
        </div>
        <Field label={m.message}>
          <textarea rows={3} maxLength={1000} className={inputClass} value={form.message} onChange={set("message")} />
        </Field>
        {/* A field people never see: a form that fills it is not a person. */}
        <input tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={form.website} onChange={set("website")} />
        <p className="text-xs text-gray-500">{m.privacy}</p>
        <button
          type="submit"
          disabled={send.isPending}
          className="w-full rounded-xl bg-gradient-to-l from-amber-400 to-amber-300 px-4 py-3 text-lg font-bold text-indigo-950 shadow disabled:opacity-60"
        >
          {send.isPending ? m.sending : m.send}
        </button>
      </form>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-semibold text-gray-700">{label}</span>
      {children}
    </label>
  );
}
