/** A class's answers to the comprehension questions of one assignment: Claude's proposals, the teacher's
 *  reviews and the release. Only the class teacher writes; the lead and the administrator read. */
import { useSuspenseQuery } from "@tanstack/react-query";
import { CheckCheck, Send, Sparkles } from "lucide-react";
import { useState } from "react";
import { adoptAiReviews, evaluateAnswers, releaseResults, saveReview } from "@/lib/actions";
import { answerSheetQueryOptions } from "@/lib/data";
import type { ClassRoster, ReviewLevel, SirajAiReview, SirajAssignment, SirajReview } from "@/lib/domain";
import { useMessages } from "@/lib/messages";
import { useAction } from "@/lib/use-action";
import { LevelBadge, LevelPicker } from "@/components/Level";
import { Modal, inputClass, primaryButton, quietButton } from "@/components/ui";
import { ask } from "@/components/ui";

const key = (studentId: string, ordinal: number) => `${studentId}:${ordinal}`;

export function AnswersModal({
  assignment,
  roster,
  teaches,
  onClose,
}: {
  assignment: SirajAssignment;
  roster: ClassRoster;
  teaches: boolean;
  onClose: () => void;
}) {
  const m = useMessages().siraj.questions;
  const { data: sheet } = useSuspenseQuery(answerSheetQueryOptions(assignment.id, assignment.text.id));
  const invalidate = [["siraj-answers", assignment.id], ["siraj-class-reviews"]] as const;
  const [message, setMessage] = useState<string | null>(null);
  const evaluate = useAction(evaluateAnswers, { invalidate, onSuccess: (result) => setMessage(m.evaluated(result.evaluated)) });
  const adopt = useAction(adoptAiReviews, { invalidate, onSuccess: (n) => setMessage(n === 0 ? m.adoptNone : m.adopted(n)) });
  const release = useAction(releaseResults, { invalidate, success: m.releasedNote });

  const reviews = new Map(sheet.reviews.map((row) => [key(row.studentId, row.ordinal), row]));
  const ai = new Map(sheet.aiReviews.map((row) => [key(row.studentId, row.ordinal), row]));
  const students = roster.students.filter((student) => sheet.answers.some((row) => row.studentId === student.id));
  const pending = sheet.answers.filter((row) => !reviews.has(key(row.studentId, row.ordinal)));
  const adoptable = pending.flatMap((row) => {
    const proposal = ai.get(key(row.studentId, row.ordinal));
    return proposal && !proposal.stale ? [proposal] : [];
  });
  const canWrite = teaches && !sheet.released;

  return (
    <Modal title={m.answersTitle(assignment.text.title)} onClose={onClose} wide>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-blue-50 px-3 py-1 font-semibold text-blue-700">{m.answeredCount(students.length, roster.students.length)}</span>
        <span className="rounded-full bg-green-50 px-3 py-1 font-semibold text-green-700">
          {m.reviewedCount(sheet.answers.length - pending.length, sheet.answers.length)}
        </span>
        {sheet.released ? <span className="rounded-full bg-violet-100 px-3 py-1 font-semibold text-violet-700">{m.releasedNote}</span> : null}
      </div>
      <p className="rounded-xl bg-violet-50 px-4 py-2 text-xs text-violet-800">{teaches ? m.aiNote : m.onlyTeacher}</p>

      {canWrite && sheet.answers.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={quietButton} disabled={evaluate.isPending} onClick={() => evaluate.mutate({ assignmentId: assignment.id })}>
            <Sparkles className="me-1 inline h-4 w-4" />
            {evaluate.isPending ? "…" : m.evaluate}
          </button>
          <button
            type="button"
            className={quietButton}
            disabled={adopt.isPending}
            onClick={() => adopt.mutate({ workspaceId: assignment.workspaceId, assignmentId: assignment.id, items: adoptable })}
          >
            <CheckCheck className="me-1 inline h-4 w-4" />
            {m.adoptAll} ({adoptable.length})
          </button>
          <button
            type="button"
            className={`${primaryButton} !py-2 text-sm`}
            disabled={release.isPending || pending.length === sheet.answers.length}
            title={pending.length === sheet.answers.length ? m.releaseNeedsReview : undefined}
            onClick={() => void ask(m.releaseConfirm(pending.length)).then((ok) => ok && release.mutate({ assignmentId: assignment.id }))}
          >
            <Send className="me-1 inline h-4 w-4" />
            {m.release}
          </button>
        </div>
      ) : null}
      {message ? <p className="text-sm text-gray-600">{message}</p> : null}

      {students.length === 0 ? (
        <p className="py-6 text-center text-gray-600">{m.noAnswers}</p>
      ) : (
        <div className="space-y-4">
          {students.map((student) => (
            <details key={student.id} className="rounded-2xl border-2 border-gray-100 bg-white" open={students.length <= 3}>
              <summary className="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 font-bold">
                <span>{student.displayName}</span>
                <span className="text-xs font-normal text-gray-500">
                  {m.reviewedCount(
                    sheet.answers.filter((row) => row.studentId === student.id && reviews.has(key(row.studentId, row.ordinal))).length,
                    sheet.answers.filter((row) => row.studentId === student.id).length,
                  )}
                </span>
              </summary>
              <ol className="space-y-4 border-t border-gray-100 px-4 py-4">
                {sheet.questions.map((question) => {
                  const answer = sheet.answers.find((row) => row.studentId === student.id && row.ordinal === question.ordinal);
                  const k = key(student.id, question.ordinal);
                  return (
                    <li key={question.ordinal} className="space-y-2">
                      <p className="text-sm font-semibold text-gray-900">
                        {question.ordinal}. {question.prompt} <span className="font-normal text-gray-400">({question.skill})</span>
                      </p>
                      {answer ? (
                        <>
                          <p className="whitespace-pre-line rounded-xl bg-gray-50 px-3 py-2 text-sm leading-relaxed text-gray-800">{answer.answer}</p>
                          <AiBlock proposal={ai.get(k)} />
                          <ReviewEditor
                            key={`${k}:${reviews.get(k)?.level ?? ai.get(k)?.level ?? 0}`}
                            assignment={assignment}
                            studentId={student.id}
                            ordinal={question.ordinal}
                            review={reviews.get(k)}
                            proposal={ai.get(k)}
                            canWrite={canWrite}
                          />
                        </>
                      ) : (
                        <p className="text-xs text-gray-400">{m.notAnswered}</p>
                      )}
                    </li>
                  );
                })}
              </ol>
            </details>
          ))}
        </div>
      )}
    </Modal>
  );
}

function AiBlock({ proposal }: { proposal: SirajAiReview | undefined }) {
  const m = useMessages().siraj.questions;
  if (!proposal) return <p className="text-xs text-gray-400">{m.aiNone}</p>;
  return (
    <div className="rounded-xl border border-violet-100 bg-violet-50/60 px-3 py-2 text-sm">
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-violet-700">
          <Sparkles className="me-1 inline h-3.5 w-3.5" />
          {m.ai}
        </span>
        <LevelBadge level={proposal.level} />
        {proposal.stale ? <span className="text-xs text-orange-600">{m.aiStale}</span> : null}
      </div>
      <p className="leading-relaxed text-gray-700">{proposal.comment}</p>
    </div>
  );
}

function ReviewEditor({
  assignment,
  studentId,
  ordinal,
  review,
  proposal,
  canWrite,
}: {
  assignment: SirajAssignment;
  studentId: string;
  ordinal: number;
  review: SirajReview | undefined;
  proposal: SirajAiReview | undefined;
  canWrite: boolean;
}) {
  const m = useMessages().siraj.questions;
  const [level, setLevel] = useState<ReviewLevel | null>(review?.level ?? proposal?.level ?? null);
  const [comment, setComment] = useState(review?.comment ?? (review ? "" : (proposal?.comment ?? "")));
  const save = useAction(saveReview, { invalidate: [["siraj-answers", assignment.id], ["siraj-class-reviews"]], success: m.reviewSaved });
  if (!canWrite) {
    return review ? (
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-xs font-bold text-gray-500">{m.yourReview}:</span>
        <LevelBadge level={review.level} />
        {review.comment ? <span className="text-gray-700">{review.comment}</span> : null}
      </div>
    ) : null;
  }
  const dirty = level !== (review?.level ?? null) || comment.trim() !== (review?.comment ?? "");
  return (
    <div className={`space-y-2 rounded-xl border px-3 py-3 ${review ? "border-green-200 bg-green-50/40" : "border-gray-200"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-gray-600">{m.yourReview}</span>
        <LevelPicker value={level} onChange={setLevel} />
      </div>
      <textarea
        className={`${inputClass} min-h-[60px] !py-2 text-sm`}
        placeholder={m.comment}
        maxLength={1000}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
      />
      <div className="flex justify-end">
        <button
          type="button"
          className={`${quietButton} !py-1.5`}
          disabled={save.isPending || level === null || !dirty}
          onClick={() =>
            level !== null &&
            save.mutate({
              workspaceId: assignment.workspaceId,
              assignmentId: assignment.id,
              studentId,
              ordinal,
              level,
              comment,
              exists: review !== undefined,
            })
          }
        >
          {m.saveReview}
        </button>
      </div>
    </div>
  );
}
