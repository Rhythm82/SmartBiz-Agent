import { Bell, LogOut, Menu } from "lucide-react";

export default function Navbar({ user = "John", onLogout, onMenuClick, notifCount = 3 }) {
  const shortName = user?.split(" ")[0] || "User";

  const handleLogout = async () => {
    await onLogout?.();
    window.location.href = "/"; // ✅ go to landing page
  };

  return (
    <header className="px-4 md:px-8 pt-5">
      <div className="cardPro rounded-3xl px-4 md:px-6 py-3 flex items-center justify-between border border-black/5">
        <div className="flex items-center gap-3">
          <button onClick={onMenuClick} className="p-2 rounded-2xl btnPro">
            <Menu className="w-5 h-5 text-zinc-800/80" />
          </button>
          <div className="font-bold text-zinc-950">Business Dashboard</div>
        </div>

        <div className="flex items-center gap-3">
          <button className="relative p-2 rounded-2xl btnPro">
            <Bell className="w-5 h-5 text-zinc-800/80" />
            {notifCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 text-[11px] grid place-items-center rounded-full bg-rose-500 text-white">
                {notifCount}
              </span>
            )}
          </button>

          <div className="hidden md:flex items-center gap-2 btnPro rounded-2xl px-3 py-2">
            <span className="text-sm text-zinc-900/70">Hello,</span>
            <span className="text-sm font-semibold text-zinc-950">{shortName}</span>
          </div>

          <button
            onClick={handleLogout}
            className="btnDanger rounded-2xl px-3 py-2 flex items-center gap-2 hover:scale-[1.02] transition"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-sm font-semibold">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
