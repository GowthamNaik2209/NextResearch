// The NextResearch "N" mark (the header logo's badge). The brand colour in light and dark, whatever
// section it sits in. `inverted` is for a mark on an accent fill (the selected stock tab): the colours swap.
export function NrMark({ className = "h-7 w-7 text-sm rounded-md", inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span aria-hidden="true" className={"flex flex-none items-center justify-center font-display font-bold " + (inverted ? "bg-bg text-brand " : "bg-brand text-bg ") + className}>
      N
    </span>
  );
}
