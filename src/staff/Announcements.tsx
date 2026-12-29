/** «الإعلانات»: a teacher writes to their class; the school's lead or the administrator also to the whole school. */
import { useSuspenseQuery } from "@tanstack/react-query";
import { Megaphone, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Card, Pill, ask, inputClass, primaryButton, quietButton } from "@/components/ui";
import { deleteAnnouncement, saveAnnouncement } from "@/lib/actions";
import { classAnnouncementsQueryOptions } from "@/lib/data";
import type { ClassSummary, SirajAnnouncement } from "@/lib/domain";
import { useMessages } from "@/lib/messages";
import { useAction } from "@/lib/use-action";

const DAY = 86_400_000;
const dateLabel = (iso: string) =>
  new Intl.DateTimeFormat("ar-AE", { dateStyle: "medium", timeZone: "Asia/Dubai" }).format(new Date(iso));
/** The last moment of a date in Dubai, as an instant. */
const endOfDay = (date: string) => new Date(`${date}T23:59:59+04:00`).toISOString();
const dateInput = (iso: string) => new Date(new Date(iso).getTime() + 4 * 3_600_000).toISOString().slice(0, 10);

export function AnnouncementsPage({
  klass,
  canSchool,
  canClass,
}: {
  klass: ClassSummary;
  /** The school's lead or the administrator: may write to the whole school. */
  canSchool: boolean;
  /** Teaches or leads this class. */
  canClass: boolean;
}) {
  const m = useMessages().announcements;
  const { data } = useSuspenseQuery(classAnnouncementsQueryOptions(klass));
  const [editing, setEditing] = useState<SirajAnnouncement | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [toSchool, setToSchool] = useState(false);
  const [until, setUntil] = useState("");
  const invalidate = [["siraj-announcements", klass.workspaceId]] as const;
  const clear = () => {
    setEditing(null);
    setTitle("");
    setBody("");
    setUntil("");
    setToSchool(false);
  };
  const save = useAction(saveAnnouncement, { invalidate, success: editing ? m.saved : m.published, onSuccess: clear });
  const remove = useAction(deleteAnnouncement, { invalidate, success: m.removed });
  const now = Date.now();
  const mayEdit = (item: SirajAnnouncement) => (item.classId ? canClass || canSchool : canSchool);
  const ready = title.trim().length >= 2 && body.trim().length >= 1 && (canClass || (canSchool && toSchool));

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_1.2fr]">
      {canClass || canSchool ? (
        <Card className="space-y-4 self-start">
          <h3 className="flex items-center gap-2 text-xl font-bold">
            <Megaphone className="h-6 w-6 text-violet-600" />
            {editing ? m.edit : m.write}
          </h3>
          <label className="block space-y-1">
            <span className="text-sm font-semibold">{m.title}</span>
            <input className={inputClass} maxLength={80} value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-semibold">{m.body}</span>
            <textarea rows={4} className={inputClass} maxLength={600} value={body} onChange={(event) => setBody(event.target.value)} />
            <span className="block text-end text-xs text-gray-400">{body.length}/600</span>
          </label>
          {!editing && canSchool && klass.schoolId ? (
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-semibold">{m.audience}</legend>
              {canClass ? (
                <label className="flex items-center gap-2">
                  <input type="radio" checked={!toSchool} onChange={() => setToSchool(false)} />
                  {m.toClass(klass.name)}
                </label>
              ) : null}
              <label className="flex items-center gap-2">
                <input type="radio" checked={toSchool} onChange={() => setToSchool(true)} />
                {m.toSchool(klass.schoolName ?? "")}
              </label>
            </fieldset>
          ) : null}
          <label className="block space-y-1">
            <span className="text-sm font-semibold">{m.until}</span>
            <input
              type="date"
              className={inputClass}
              value={until}
              min={dateInput(new Date(now + DAY).toISOString())}
              max={dateInput(new Date(now + 119 * DAY).toISOString())}
              onChange={(event) => setUntil(event.target.value)}
            />
            <span className="block text-xs text-gray-500">{m.untilNote}</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={primaryButton}
              disabled={!ready || save.isPending}
              onClick={() =>
                save.mutate({
                  id: editing?.id,
                  workspaceId: klass.workspaceId,
                  classId: toSchool ? null : klass.id,
                  schoolId: toSchool ? klass.schoolId : null,
                  title,
                  body,
                  endsAt: until ? endOfDay(until) : new Date((editing ? new Date(editing.startsAt).getTime() : now) + 30 * DAY).toISOString(),
                })
              }
            >
              {editing ? m.save : m.publish}
            </button>
            {editing ? (
              <button type="button" className={quietButton} onClick={clear}>
                {m.cancelEdit}
              </button>
            ) : null}
          </div>
        </Card>
      ) : null}

      <Card className="space-y-3">
        <h3 className="text-xl font-bold">{m.list}</h3>
        {data.length === 0 ? (
          <p className="py-6 text-center text-gray-500">{m.empty}</p>
        ) : (
          <ul className="space-y-3">
            {data.map((item) => {
              const ended = item.endsAt !== null && new Date(item.endsAt).getTime() <= now;
              return (
                <li key={item.id} className={`rounded-2xl border border-violet-100 p-4 ${ended ? "opacity-60" : ""}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="flex-1 font-bold text-indigo-950">{item.title}</h4>
                    <Pill tone={item.classId ? "blue" : "orange"}>{item.classId ? m.forClass : m.forSchool}</Pill>
                    <Pill tone={ended ? "gray" : "green"}>{ended ? m.ended : m.current}</Pill>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-700">{item.body}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                    <span>
                      {dateLabel(item.startsAt)}
                      {item.endsAt ? ` · ${m.until2(dateLabel(item.endsAt))}` : ""}
                    </span>
                    {mayEdit(item) ? (
                      <span className="flex gap-2">
                        <button
                          type="button"
                          className="flex items-center gap-1 text-violet-700 hover:underline"
                          onClick={() => {
                            setEditing(item);
                            setTitle(item.title);
                            setBody(item.body);
                            setUntil(item.endsAt ? dateInput(item.endsAt) : "");
                            setToSchool(item.classId === null);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          {m.edit}
                        </button>
                        <button
                          type="button"
                          className="flex items-center gap-1 text-rose-600 hover:underline"
                          disabled={remove.isPending}
                          onClick={() => {
                            void ask(m.removeConfirm(item.title)).then((ok) => {
                              if (ok) remove.mutate(item.id);
                            });
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {m.remove}
                        </button>
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
