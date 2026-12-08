import { logout } from "@/app/(auth)/actions";
import { getT } from "@/lib/i18n/server";

export default async function LogoutButton() {
  const t = await getT();
  return (
    <form action={logout}>
      <button type="submit" className="inline-flex h-11 items-center rounded-full border border-black/10 bg-white px-5 text-sm font-semibold text-red-600 transition active:scale-95">
        {t.auth.logout}
      </button>
    </form>
  );
}
