/** «طلبات المدارس»: requests from the public page, for the platform editor to follow up. */
import { useSuspenseQuery } from "@tanstack/react-query";
import { Mail, Phone } from "lucide-react";
import { useState } from "react";
import { updateSchoolRequest } from "@/lib/actions";
import { schoolRequestsQueryOptions } from "@/lib/data";
import type { SchoolRequest } from "@/lib/domain";
import { useMessages } from "@/lib/messages";
import { useAction } from "@/lib/use-action";
import { inputClass } from "@/components/ui";

const STATUSES: SchoolRequest["status"][] = ["new", "contacted", "closed"];
const TONE = { new: "bg-amber-100 text-amber-800", contacted: "bg-violet-100 text-violet-800", closed: "bg-gray-100 text-gray-600" };

export function RequestsPage() {
  const all = useMessages();
  const m = all.requests;
  const { data } = useSuspenseQuery(schoolRequestsQueryOptions());
  const [filter, setFilter] = useState<SchoolRequest["status"] | "all">("all");
  const shown = filter === "all" ? data : data.filter((r) => r.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {(["all", ...STATUSES] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full px-4 py-1.5 text-sm font-bold ${filter === key ? "bg-violet-700 text-white" : "bg-white text-gray-700 ring-1 ring-gray-200"}`}
          >
            {key === "all" ? m.all : m.statuses[key]} ({key === "all" ? data.length : data.filter((r) => r.status === key).length})
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-violet-200 bg-white p-10 text-center text-gray-600">{m.empty}</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {shown.map((request) => (
            <RequestCard key={request.id} request={request} />
          ))}
        </div>
      )}
    </div>
  );
}

function RequestCard({ request }: { request: SchoolRequest }) {
  const all = useMessages();
  const m = all.requests;
  const emirates = all.landing.request.emirates;
  const [status, setStatus] = useState(request.status);
  const [notes, setNotes] = useState(request.notes ?? "");
  const save = useAction(updateSchoolRequest, { invalidate: [["siraj-school-requests"]], success: m.saved });
  const changed = status !== request.status || notes !== (request.notes ?? "");
  const date = new Intl.DateTimeFormat("ar-AE", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dubai" }).format(
    new Date(request.createdAt),
  );

  return (
    <article className="space-y-3 rounded-3xl border border-violet-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-indigo-950">{request.schoolName}</h3>
          <p className="text-sm text-gray-600">
            {request.contactName}
            {request.jobTitle ? ` — ${request.jobTitle}` : ""}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${TONE[request.status]}`}>{m.statuses[request.status]}</span>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-700">
        <a href={`mailto:${request.email}`} className="flex items-center gap-1.5 text-violet-700 hover:underline">
          <Mail className="h-4 w-4" />
          <bdi dir="ltr">{request.email}</bdi>
        </a>
        {request.phone ? (
          <a href={`tel:${request.phone.replace(/\s/g, "")}`} className="flex items-center gap-1.5 hover:underline">
            <Phone className="h-4 w-4" />
            <bdi dir="ltr">{request.phone}</bdi>
          </a>
        ) : null}
        {request.emirate ? <span>{emirates[request.emirate] ?? request.emirate}</span> : null}
        {request.studentsCount ? <span>{m.students(request.studentsCount)}</span> : null}
      </div>
      {request.message ? <p className="whitespace-pre-line rounded-2xl bg-violet-50 p-3 text-sm text-gray-800">{request.message}</p> : null}
      <p className="text-xs text-gray-500">{m.received(date)}</p>
      <div className="grid gap-2 sm:grid-cols-[10rem_1fr_auto] sm:items-end">
        <select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value as SchoolRequest["status"])}>
          {STATUSES.map((key) => (
            <option key={key} value={key}>
              {m.statuses[key]}
            </option>
          ))}
        </select>
        <input className={inputClass} maxLength={1000} placeholder={m.notes} value={notes} onChange={(event) => setNotes(event.target.value)} />
        <button
          type="button"
          disabled={!changed || save.isPending}
          onClick={() => save.mutate({ id: request.id, status, notes })}
          className="rounded-xl bg-violet-700 px-5 py-3 font-bold text-white disabled:opacity-40"
        >
          {m.save}
        </button>
      </div>
    </article>
  );
}
