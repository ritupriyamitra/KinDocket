import { AppShell } from "@/components/app-shell";
import { inviteUserAction, grantAccessAction, requireSession } from "@/lib/actions";
import { isAdmin } from "@/lib/auth";
import { USER_ROLES } from "@/lib/constants";
import { getAllUsers, getAccessGrantsForUser, getCasesForUser } from "@/lib/queries";
import { redirect } from "next/navigation";

export default async function TeamPage() {
  const user = await requireSession();
  if (!isAdmin(user)) redirect("/dashboard");

  const users = getAllUsers();
  const cases = getCasesForUser(user);

  return (
    <AppShell user={user}>
      <h1 className="text-2xl font-semibold">Team & access</h1>
      <p className="mt-1 text-stone-600">
        Invite family helpers and lawyers. Lawyers only see documents or cases you explicitly share.
      </p>

      <form
        action={inviteUserAction}
        className="mt-8 grid max-w-2xl gap-4 rounded-2xl border border-stone-200 bg-white p-6 md:grid-cols-2"
      >
        <h2 className="md:col-span-2 text-lg font-semibold">Invite user</h2>
        <input name="name" required placeholder="Full name" className="rounded-lg border px-3 py-2" />
        <input name="email" type="email" required placeholder="Email" className="rounded-lg border px-3 py-2" />
        <select name="role" className="rounded-lg border px-3 py-2">
          {USER_ROLES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
        <input
          name="password"
          placeholder="Temporary password"
          defaultValue="changeme"
          className="rounded-lg border px-3 py-2"
        />
        <button
          type="submit"
          className="btn-primary md:col-span-2"
        >
          Create account
        </button>
      </form>

      <ul className="mt-10 space-y-6">
        {users.map((u) => {
          const grants = getAccessGrantsForUser(u.id);
          return (
            <li key={u.id} className="rounded-xl border border-stone-200 bg-white p-5">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{u.name}</h3>
                  <p className="text-sm text-stone-500">
                    {u.email} · {u.role}
                  </p>
                </div>
              </div>
              {grants.length > 0 && (
                <p className="mt-2 text-sm text-stone-600">
                  Access: {grants.map((g) => `${g.resource_type}:${g.resource_id.slice(0, 8)}…`).join(", ")}
                </p>
              )}
              {u.role !== "admin" && cases[0] && (
                <form action={grantAccessAction} className="mt-3 flex items-center gap-2 text-sm">
                  <input type="hidden" name="userId" value={u.id} />
                  <input type="hidden" name="resourceType" value="case" />
                  <input type="hidden" name="resourceId" value={cases[0].id} />
                  <span>Grant whole case &quot;{cases[0].title}&quot;</span>
                  <button type="submit" className="brand-link text-sm hover:underline">
                    Grant
                  </button>
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </AppShell>
  );
}
