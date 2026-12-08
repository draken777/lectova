import { logout } from "@/app/(auth)/actions";

export default function LogoutButton() {
  return (
    <form action={logout}>
      <button type="submit" className="text-sm font-semibold text-gray-500 underline">
        Log out
      </button>
    </form>
  );
}
