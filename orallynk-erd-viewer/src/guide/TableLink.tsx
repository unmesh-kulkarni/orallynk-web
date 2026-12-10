export function TableLink({ name, onSelect }: { name: string; onSelect: (n: string) => void }) {
  return (
    <button
      onClick={() => onSelect(name)}
      className="font-mono font-semibold text-sky-700 hover:underline dark:text-sky-400"
    >
      {name}
    </button>
  );
}
