/** «حذف بيانات طالب»: an admin or lead requests it, another approves it, then it is executed (Siraj included). */
import { useQuery } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react";
import { useState } from "react";
import { Card, ask, inputClass, primaryButton, quietButton } from "@/components/ui";
import { decideErasure, executeErasure, requestErasure } from "@/lib/actions";
import { erasureRequestsQueryOptions } from "@/lib/data";
import type { ClassRoster } from "@/lib/domain";
import { useMessages } from "@/lib/messages";
import { useAction } from "@/lib/use-action";

const REASONS = ["guardian_request", "institution_request", "retention_expired", "correction"] as const;
const TONE: Record<string, string> = {
  requested: "bg-amber-100 text-amber-800",
  approved: "bg-violet-100 text-violet-800",
  executed: "bg-gray-200 text-gray-700",
  rejected: "bg-gray-100 text-gray-500",
};

export function ErasureCard({ roster, userId }: { roster: ClassRoster; userId: string }) {
  const m = useMessages().siraj.erasure;
  const workspaceId = roster.klass.workspaceId;
  const invalidate = [["erasure-requests", workspaceId], ["roster", workspaceId], ["student-accounts", workspaceId]];
  const { data: requests = [] } = useQuery(erasureRequestsQueryOptions(workspaceId));
  const [studentId, setStudentId] = useState("");
  const [reason, setReason] = useState<string>(REASONS[0]);
  const request = useAction(requestErasure, { invalidate, success: m.requested, onSuccess: () => setStudentId("") });
  const decide = useAction(decideErasure, { invalidate });
  const execute = useAction(executeErasure, { invalidate, success: m.done });

  const nameOf = (id: string) => roster.students.find((s) => s.id === id)?.displayName ?? m.erasedStudent;
  const inClass = new Set(roster.students.map((s) => s.id));
  const mine = requests.filter((r) => inClass.has(r.studentId));
  const open = new Set(mine.filter((r) => r.status === "requested" || r.status === "approved").map((r) => r.studentId));
  const date = (iso: string) => new Intl.DateTimeFormat("ar-AE", { dateStyle: "medium", timeZone: "Asia/Dubai" }).format(new Date(iso));

  return (
    <Card className="space-y-4">
      <div>
        <h3 className="flex items-center gap-2 text-2xl font-bold">
          <ShieldAlert className="h-6 w-6 text-rose-600" />
          {m.title}
        </h3>
        <p className="mt-1 text-gray-600">{m.description}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_14rem_auto] sm:items-end">
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{m.student}</span>
          <select className={inputClass} value={studentId} onChange={(event) => setStudentId(event.target.value)}>
            <option value="">{m.choose}</option>
            {roster.students
              .filter((s) => !open.has(s.id))
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.displayName}
                </option>
              ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{m.reason}</span>
          <select className={inputClass} value={reason} onChange={(event) => setReason(event.target.value)}>
            {REASONS.map((key) => (
              <option key={key} value={key}>
                {m.reasons[key]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={primaryButton}
          disabled={!studentId || request.isPending}
          onClick={async () => {
            if (await ask(m.confirmRequest(nameOf(studentId)))) request.mutate({ studentId, reason });
          }}
        >
          {m.request}
        </button>
      </div>

      <div className="space-y-2">
        <h4 className="font-bold">{m.list}</h4>
        {mine.length === 0 ? (
          <p className="text-sm text-gray-500">{m.none}</p>
        ) : (
          <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-100">
            {mine.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{nameOf(r.studentId)}</p>
                  <p className="text-sm text-gray-500">
                    {m.reasons[r.reason] ?? r.reason} · {m.on(date(r.executedAt ?? r.createdAt))}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${TONE[r.status]}`}>{m.statuses[r.status]}</span>
                {r.status === "requested" && r.requestedBy === userId ? (
                  <span className="text-xs text-gray-500">{m.waiting}</span>
                ) : null}
                {r.status === "requested" && r.requestedBy !== userId ? (
                  <>
                    <button type="button" className={quietButton} disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, approve: true })}>
                      {m.approve}
                    </button>
                    <button type="button" className={quietButton} disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, approve: false })}>
                      {m.reject}
                    </button>
                  </>
                ) : null}
                {r.status === "approved" ? (
                  <button
                    type="button"
                    className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                    disabled={execute.isPending}
                    onClick={async () => {
                      if (await ask(m.confirmExecute(nameOf(r.studentId)))) execute.mutate(r.id);
                    }}
                  >
                    {m.execute}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
