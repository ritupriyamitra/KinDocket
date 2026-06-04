import { AppShell } from "@/components/app-shell";
import { createCaseAction, requireSession } from "@/lib/actions";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";

export default async function NewCasePage() {
  const user = await requireSession();
  if (!isAdmin(user)) redirect("/cases");

  return (
    <AppShell user={user}>
      <h1 className="text-2xl font-semibold">New case</h1>
      <form action={createCaseAction} className="mt-8 max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-sm">
        <div>
          <label className="block text-sm font-medium">Case title</label>
          <input
            name="title"
            required
            placeholder="e.g. Smith v. Smith — Divorce"
            className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">State / jurisdiction</label>
          <input
            name="state"
            placeholder="e.g. California"
            className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Description</label>
          <textarea name="description" rows={3} className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2" />
        </div>
        <button type="submit" className="btn-primary">
          Create case
        </button>
      </form>
    </AppShell>
  );
}
