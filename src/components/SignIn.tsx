import { useState } from "react";
import { signIn } from "@/lib/actions";
import { useMessages } from "@/lib/messages";
import { Card, inputClass, primaryButton } from "./ui";

/** One sign-in for everyone: a student types the user name from their card, staff their email. */
export function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const m = useMessages().site.signIn;
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div className="mx-auto max-w-md px-4">
      <div className="mb-8 text-center">
        <h2 className="mb-2 text-3xl font-bold text-gray-900">{m.title}</h2>
        <p className="text-gray-600">{m.intro}</p>
      </div>
      <Card>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setPending(true);
            setFailed(false);
            signIn({ login, password })
              .then(onSignedIn)
              .catch(() => setFailed(true))
              .finally(() => setPending(false));
          }}
        >
          <label className="block space-y-2">
            <span className="text-sm font-medium text-gray-700">{m.login}</span>
            <input
              className={inputClass}
              dir="ltr"
              autoComplete="username"
              required
              value={login}
              onChange={(event) => setLogin(event.target.value)}
            />
          </label>
          <label className="block space-y-2">
            <span className="text-sm font-medium text-gray-700">{m.password}</span>
            <input
              className={inputClass}
              dir="ltr"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {failed ? <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{m.invalid}</p> : null}
          <button type="submit" className={`w-full ${primaryButton}`} disabled={pending}>
            {pending ? m.pending : m.submit}
          </button>
          <p className="text-center text-xs text-gray-500">{m.forgot}</p>
        </form>
      </Card>
    </div>
  );
}
