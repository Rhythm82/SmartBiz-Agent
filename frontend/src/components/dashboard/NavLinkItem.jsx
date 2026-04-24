export default function NavLinkItem({ label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left glass gloss rounded-2xl px-4 py-3
      text-zinc-950/90 font-semibold hover:scale-[1.01] transition"
    >
      {label}
    </button>
  );
}
