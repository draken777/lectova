import { logout } from "@/app/(auth)/actions";

export default function LogoutButton() {
  return (
    <form action={logout}>
      <button type="submit" className="inline-flex h-11 items-center rounded-full border border-black/10 bg-white px-5 text-sm font-semibold text-red-600 transition active:scale-95">
        Log out
      </button>
    </form>
  );
}
