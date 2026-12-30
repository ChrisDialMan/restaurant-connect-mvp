import type { RewardLevelId } from "@rc/shared";

interface Props {
  levelId: RewardLevelId;
  levelName: string;
  showPremiumSubtext?: boolean;
}

export function RewardBadge({ levelId, levelName, showPremiumSubtext = false }: Props) {
  const styleByLevel: Record<RewardLevelId, string> = {
    ny: "border border-slate-300 bg-slate-50 text-slate-700",
    aktiv: "border border-emerald-400 bg-emerald-50 text-emerald-900",
    solid: "border border-sky-400 bg-sky-50 text-sky-900",
    erfaren: "border border-indigo-400 bg-indigo-50 text-indigo-900",
    // UX-design: rektangulært mærke, mørkeblå baggrund, dobbelt tynd kant, hvid tekst "Premium"
    premium: "border-2 border-double border-blue-200 bg-blue-950 text-white shadow-xs",
    top: "border-2 border-amber-300 bg-slate-900 text-amber-200 shadow-xs",
  };

  return (
    <span className="inline-flex flex-col items-start gap-0.5">
      <span
        className={
          "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold tracking-wide " +
          styleByLevel[levelId]
        }
      >
        {levelName}
      </span>
      {showPremiumSubtext && (levelId === "premium" || levelId === "top") && (
        <span className="text-[11px] text-slate-600">
          Premium – opnået gennem bekræftede vagter
        </span>
      )}
    </span>
  );
}
