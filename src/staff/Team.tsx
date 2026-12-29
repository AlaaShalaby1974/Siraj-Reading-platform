/**
 * The team tab (the platform administrator only; owner decision, 28 Dec 2026): add teachers, school
 * leadership and administrators with a temporary password shown once, choose a teacher's classes,
 * give a new temporary password, suspend or restore. The server and the database check each step again.
 */
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Copy, KeyRound, Printer, UserPlus, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  addClassTeacher,
  attachStaff,
  createStaff,
  removeFromSchool,
  removeClassTeacher,
  resetStaffPassword,
  setMemberActive,
} from "@/lib/actions";
import { teamQueryOptions } from "@/lib/data";
import type {
  Membership,
  StaffCredential,
  StaffRole,
  TeamData,
  TeamMember,
} from "@/lib/domain";
import { useMessages } from "@/lib/messages";
import { useAction } from "@/lib/use-action";
import {
  Card,
  Modal,
  Pill,
  inputClass,
  primaryButton,
  quietButton,
} from "@/components/ui";
import { ask } from "@/components/ui";

const ROLES: StaffRole[] = ["teacher", "school_lead", "institution_admin"];

const roleOf = (member: TeamMember): StaffRole =>
  member.isAdmin
    ? "institution_admin"
    : member.schools.some((s) => s.role === "school_lead" && s.active)
      ? "school_lead"
      : "teacher";

export function TeamPage({
  membership,
  userId,
}: {
  membership: Membership;
  userId: string;
}) {
  const all = useMessages();
  const m = all.team;
  const { data } = useSuspenseQuery(teamQueryOptions(membership.workspaceId));
  const [adding, setAdding] = useState(false);
  const [credential, setCredential] = useState<StaffCredential | null>(null);
  const [classesOf, setClassesOf] = useState<TeamMember | null>(null);
  const [removingOf, setRemovingOf] = useState<TeamMember | null>(null);
  const invalidate = [["siraj-team", membership.workspaceId]] as const;
  const reset = useAction(resetStaffPassword, {
    onSuccess: (result) => setCredential(result),
  });
  const status = useAction(setMemberActive, { invalidate });
  const active = data.members.filter((member) => member.active);
  const count = (role: StaffRole) =>
    active.filter((member) => roleOf(member) === role).length;
  const className = (id: string) =>
    data.classes.find((klass) => klass.id === id)?.name ?? "—";
  const schoolName = (id: string) =>
    data.schools.find((school) => school.id === id)?.name ?? "—";

  return (
    <section className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold">
              <Users className="h-5 w-5 text-violet-600" />
              {all.shell.nav.team}
            </h3>
            <p className="text-sm text-gray-500">
              {m.counts(
                count("teacher"),
                count("school_lead"),
                count("institution_admin"),
              )}
            </p>
          </div>
          <button
            type="button"
            className={`${primaryButton} flex items-center gap-2`}
            onClick={() => setAdding(true)}
          >
            <UserPlus className="h-5 w-5" />
            {m.add}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-gray-500">
              <tr>
                {(["name", "role", "classes", "state", "actions"] as const).map(
                  (key) => (
                    <th key={key} className="py-2 text-start font-medium">
                      {m.head[key]}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.members.map((member) => {
                const role = roleOf(member);
                const self = member.userId === userId;
                return (
                  <tr
                    key={member.memberId}
                    className={member.active ? "" : "opacity-60"}
                  >
                    <td className="py-3 font-semibold">
                      {member.fullName}
                      {self ? (
                        <span className="ms-2 text-xs font-normal text-gray-400">
                          ({m.you})
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3">
                      {m.roles[role]}
                      {member.schools.some((s) => s.active) ? (
                        <span className="block text-xs text-gray-500">
                          {member.schools
                            .filter((s) => s.active)
                            .map((s) => schoolName(s.schoolId))
                            .join("، ")}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3 text-gray-600">
                      {role === "teacher"
                        ? member.classIds.length === 0
                          ? "—"
                          : member.classIds.map(className).join("، ")
                        : "—"}
                    </td>
                    <td className="py-3">
                      {!member.active ? (
                        <Pill tone="gray">{m.suspended}</Pill>
                      ) : member.mustChangePassword ? (
                        <Pill tone="orange">{m.waiting}</Pill>
                      ) : (
                        <Pill tone="green">{m.signedIn}</Pill>
                      )}
                    </td>
                    <td className="py-3">
                      {self ? null : (
                        <div className="flex flex-wrap justify-end gap-2">
                          {role === "teacher" && member.active ? (
                            <button
                              type="button"
                              className={quietButton}
                              onClick={() => setClassesOf(member)}
                            >
                              {m.editClasses}
                            </button>
                          ) : null}
                          {member.active &&
                          !member.isAdmin &&
                          member.schools.some((s) => s.active) ? (
                            <button
                              type="button"
                              className={quietButton}
                              onClick={() => setRemovingOf(member)}
                            >
                              {m.removeSchool}
                            </button>
                          ) : null}
                          {member.active &&
                          member.mustChangePassword !== null ? (
                            <button
                              type="button"
                              className={`${quietButton} flex items-center gap-1`}
                              disabled={reset.isPending}
                              onClick={() => {
                                void ask(m.resetConfirm(member.fullName)).then(
                                  (ok) => {
                                    if (ok)
                                      reset.mutate({
                                        workspaceId: membership.workspaceId,
                                        userId: member.userId,
                                        fullName: member.fullName,
                                      });
                                  },
                                );
                              }}
                            >
                              <KeyRound className="h-4 w-4" />
                              {m.reset}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className={quietButton}
                            disabled={status.isPending}
                            onClick={() => {
                              void (
                                member.active
                                  ? ask(m.suspendConfirm(member.fullName))
                                  : Promise.resolve(true)
                              ).then((ok) => {
                                if (ok)
                                  status.mutate({
                                    memberId: member.memberId,
                                    active: !member.active,
                                  });
                              });
                            }}
                          >
                            {member.active ? m.suspend : m.restore}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {data.members.length === 0 ? (
            <p className="py-6 text-center text-gray-500">{m.empty}</p>
          ) : null}
        </div>
        <p className="text-xs leading-relaxed text-gray-500">{m.note}</p>
      </Card>

      {adding ? (
        <AddMember
          workspaceId={membership.workspaceId}
          data={data}
          onClose={() => setAdding(false)}
          onCreated={(created) => {
            setAdding(false);
            setCredential(created);
          }}
        />
      ) : null}
      {credential ? (
        <CredentialCard
          credential={credential}
          onClose={() => setCredential(null)}
        />
      ) : null}
      {removingOf ? (
        <RemoveFromSchool
          workspaceId={membership.workspaceId}
          member={removingOf}
          data={data}
          onClose={() => setRemovingOf(null)}
        />
      ) : null}
      {classesOf ? (
        <ClassesEditor
          workspaceId={membership.workspaceId}
          member={classesOf}
          data={data}
          onClose={() => setClassesOf(null)}
        />
      ) : null}
    </section>
  );
}

function AddMember({
  workspaceId,
  data,
  onClose,
  onCreated,
}: {
  workspaceId: string;
  data: TeamData;
  onClose: () => void;
  onCreated: (credential: StaffCredential) => void;
}) {
  const m = useMessages().team;
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffRole>("teacher");
  const [schoolId, setSchoolId] = useState(data.schools[0]?.id ?? "");
  const [classIds, setClassIds] = useState<string[]>([]);
  const create = useAction(createStaff, {
    invalidate: [["siraj-team", workspaceId]],
    onSuccess: (result) => onCreated(result),
  });
  const attach = useAction(attachStaff, {
    invalidate: [["siraj-team", workspaceId]],
    onSuccess: (result) => {
      toast.success(m.attached(result.fullName));
      onClose();
    },
  });
  const schoolClasses = data.classes.filter(
    (klass) => klass.schoolId === schoolId,
  );
  const needsSchool = role !== "institution_admin";
  const busy = create.isPending || attach.isPending;
  const ready =
    (mode === "existing" || fullName.trim().length >= 2) &&
    email.includes("@") &&
    (!needsSchool || schoolId !== "");

  return (
    <Modal
      title={m.addTitle}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={quietButton} onClick={onClose}>
            {m.cancel}
          </button>
          <button
            type="button"
            className={primaryButton}
            disabled={!ready || busy}
            onClick={() => {
              const place = {
                workspaceId,
                email,
                role,
                schoolId: needsSchool ? schoolId : null,
                classIds: role === "teacher" ? classIds : [],
              };
              if (mode === "existing") attach.mutate(place);
              else create.mutate({ ...place, fullName });
            }}
          >
            {mode === "existing"
              ? attach.isPending
                ? m.attaching
                : m.attach
              : create.isPending
                ? m.creating
                : m.create}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
        {(["new", "existing"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setMode(key)}
            className={`rounded-lg px-3 py-2 text-sm font-bold ${mode === key ? "bg-white text-violet-700 shadow" : "text-gray-600"}`}
          >
            {key === "new" ? m.modeNew : m.modeExisting}
          </button>
        ))}
      </div>
      {mode === "existing" ? (
        <p className="text-sm text-gray-600">{m.existingNote}</p>
      ) : (
        <label className="block space-y-1">
          <span className="text-sm font-medium text-gray-700">{m.name}</span>
          <input
            className={inputClass}
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
          />
        </label>
      )}
      <label className="block space-y-1">
        <span className="text-sm font-medium text-gray-700">{m.email}</span>
        <input
          className={inputClass}
          dir="ltr"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium text-gray-700">
          {m.role}
        </legend>
        {ROLES.map((item) => (
          <label
            key={item}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 px-4 py-3 ${role === item ? "border-violet-400 bg-violet-50" : "border-gray-100"}`}
          >
            <input
              type="radio"
              className="mt-1"
              checked={role === item}
              onChange={() => setRole(item)}
            />
            <span>
              <span className="block font-semibold">{m.roles[item]}</span>
              <span className="block text-xs text-gray-500">
                {m.roleNotes[item]}
              </span>
            </span>
          </label>
        ))}
      </fieldset>
      {needsSchool ? (
        <label className="block space-y-1">
          <span className="text-sm font-medium text-gray-700">{m.school}</span>
          <select
            className={inputClass}
            value={schoolId}
            onChange={(event) => {
              setSchoolId(event.target.value);
              setClassIds([]);
            }}
          >
            {data.schools.map((school) => (
              <option key={school.id} value={school.id}>
                {school.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {role === "teacher" ? (
        <ClassChecks
          classes={schoolClasses}
          selected={classIds}
          onChange={setClassIds}
        />
      ) : null}
    </Modal>
  );
}

function ClassChecks({
  classes,
  selected,
  onChange,
}: {
  classes: TeamData["classes"];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const m = useMessages().team;
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-gray-700">{m.classes}</p>
      {classes.length === 0 ? (
        <p className="text-sm text-gray-500">{m.noClasses}</p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {classes.map((klass) => (
            <label
              key={klass.id}
              className="flex items-center gap-2 rounded-lg border border-gray-100 px-3 py-2 text-sm"
            >
              <input
                type="checkbox"
                checked={selected.includes(klass.id)}
                onChange={(event) =>
                  onChange(
                    event.target.checked
                      ? [...selected, klass.id]
                      : selected.filter((id) => id !== klass.id),
                  )
                }
              />
              {klass.name}
            </label>
          ))}
        </div>
      )}
      <p className="text-xs text-gray-500">{m.classesNote}</p>
    </div>
  );
}

function ClassesEditor({
  workspaceId,
  member,
  data,
  onClose,
}: {
  workspaceId: string;
  member: TeamMember;
  data: TeamData;
  onClose: () => void;
}) {
  const m = useMessages().team;
  const schoolIds = member.schools
    .filter((s) => s.active)
    .map((s) => s.schoolId);
  const classes = data.classes.filter(
    (klass) => klass.schoolId !== null && schoolIds.includes(klass.schoolId),
  );
  const [selected, setSelected] = useState<string[]>(member.classIds);
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();
  const add = useAction(addClassTeacher);
  const remove = useAction(removeClassTeacher);

  return (
    <Modal
      title={m.classesTitle(member.fullName)}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={quietButton} onClick={onClose}>
            {m.cancel}
          </button>
          <button
            type="button"
            className={primaryButton}
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                for (const id of selected.filter(
                  (id) => !member.classIds.includes(id),
                ))
                  await add.mutateAsync({
                    workspaceId,
                    classId: id,
                    userId: member.userId,
                  });
                for (const id of member.classIds.filter(
                  (id) => !selected.includes(id),
                ))
                  await remove.mutateAsync({
                    workspaceId,
                    classId: id,
                    userId: member.userId,
                  });
                onClose();
              } catch {
                // the refusal is shown by useAction
              } finally {
                await queryClient.invalidateQueries({
                  queryKey: ["siraj-team", workspaceId],
                });
                await queryClient.invalidateQueries({ queryKey: ["classes"] });
                setSaving(false);
              }
            }}
          >
            {m.save}
          </button>
        </>
      }
    >
      <ClassChecks
        classes={classes}
        selected={selected}
        onChange={setSelected}
      />
    </Modal>
  );
}

function CredentialCard({
  credential,
  onClose,
}: {
  credential: StaffCredential;
  onClose: () => void;
}) {
  const m = useMessages().team;
  const [copied, setCopied] = useState(false);
  return (
    <Modal
      title={m.credentialTitle}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className={`${quietButton} flex items-center gap-1`}
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
            {m.print}
          </button>
          <button type="button" className={primaryButton} onClick={onClose}>
            {m.done}
          </button>
        </>
      }
    >
      <div className="space-y-3 rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50 p-5">
        {credential.fullName ? (
          <p className="text-lg font-bold text-indigo-950">
            {credential.fullName}
          </p>
        ) : null}
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="text-gray-500">{m.login}</span>
          <span dir="ltr" className="font-mono font-semibold">
            {credential.email}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="text-gray-500">{m.password}</span>
          <span className="flex items-center gap-2">
            <span
              dir="ltr"
              className="font-mono text-lg font-bold tracking-wider"
            >
              {credential.password}
            </span>
            <button
              type="button"
              className="rounded-lg p-1 text-violet-700 hover:bg-violet-100"
              aria-label={m.copy}
              onClick={() => {
                void navigator.clipboard?.writeText(credential.password);
                setCopied(true);
              }}
            >
              <Copy className="h-4 w-4" />
            </button>
            {copied ? (
              <span className="text-xs text-green-700">{m.copied}</span>
            ) : null}
          </span>
        </div>
      </div>
      <p className="text-sm leading-relaxed text-gray-600">
        {m.credentialNote}
      </p>
    </Modal>
  );
}

function RemoveFromSchool({
  workspaceId,
  member,
  data,
  onClose,
}: {
  workspaceId: string;
  member: TeamMember;
  data: TeamData;
  onClose: () => void;
}) {
  const m = useMessages().team;
  const remove = useAction(removeFromSchool, {
    invalidate: [["siraj-team", workspaceId]],
    success: m.removed,
    onSuccess: onClose,
  });
  const schools = member.schools.filter((s) => s.active);
  return (
    <Modal
      title={m.removeTitle(member.fullName)}
      onClose={onClose}
      footer={
        <button type="button" className={quietButton} onClick={onClose}>
          {m.cancel}
        </button>
      }
    >
      <p className="text-sm text-gray-600">{m.removeNote}</p>
      <div className="space-y-2">
        {schools.map((s) => {
          const name =
            data.schools.find((school) => school.id === s.schoolId)?.name ??
            "—";
          const classIds = member.classIds.filter(
            (id) =>
              data.classes.find((klass) => klass.id === id)?.schoolId ===
              s.schoolId,
          );
          return (
            <div
              key={s.schoolId}
              className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 px-4 py-3"
            >
              <span className="font-semibold">
                {name}
                <span className="ms-2 text-xs font-normal text-gray-500">
                  {m.roles[s.role]}
                </span>
              </span>
              <button
                type="button"
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                disabled={remove.isPending}
                onClick={() => {
                  void ask(m.removeConfirm(member.fullName, name)).then(
                    (ok) => {
                      if (ok)
                        remove.mutate({
                          workspaceId,
                          memberId: member.memberId,
                          userId: member.userId,
                          schoolId: s.schoolId,
                          classIds,
                        });
                    },
                  );
                }}
              >
                {m.removeFrom(name)}
              </button>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
