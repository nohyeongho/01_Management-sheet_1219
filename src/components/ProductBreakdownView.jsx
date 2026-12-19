import { useMemo } from 'react';
import { ArrowRight, Clock, Film, Layers } from 'lucide-react';
import { formatDurationKorean } from '../utils/formatters';

export default function ProductBreakdownView({ rows, onDrillDown }) {
  const groups = useMemo(() => {
    const map = new Map();
    for (const row of rows) {
      const groupName = row.제품군 || '미분류';
      if (!map.has(groupName)) {
        map.set(groupName, {
          name: groupName,
          count: 0,
          totalDuration: 0,
          durationCount: 0,
          missingMeta: 0,
          subs: new Map(),
        });
      }
      const entry = map.get(groupName);
      entry.count += 1;
      const dur = Number(row.길이_초);
      const hasDur = row.길이_초 !== null && row.길이_초 !== undefined && row.길이_초 !== '' && dur > 0;
      const hasTag = Boolean(row.태그 && String(row.태그).trim().length > 0);
      if (hasDur) {
        entry.totalDuration += dur;
        entry.durationCount += 1;
      }
      if (!hasDur || !hasTag) {
        entry.missingMeta += 1;
      }

      const subName = row.세부제품 || '기타';
      entry.subs.set(subName, (entry.subs.get(subName) || 0) + 1);
    }

    return Array.from(map.values())
      .map((g) => ({
        ...g,
        avgDuration: g.durationCount > 0 ? Math.round(g.totalDuration / g.durationCount) : 0,
        subList: Array.from(g.subs.entries()).sort((a, b) => b[1] - a[1]),
      }))
      .sort((a, b) => b.count - a.count);
  }, [rows]);

  const maxCount = groups[0]?.count || 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[16px] font-bold text-[#1A1416]">제품군별 콘텐츠 현황</h2>
          <p className="text-[12px] text-[#57534E]">
            카드를 클릭하면 해당 제품군으로 필터링된 콘텐츠 목록으로 바로 이동합니다.
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-[#FAF7F0] border border-[#DFD4C3] text-[12px] font-semibold text-[#57534E] tabular-nums">
          총 {groups.length}개 제품군
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {groups.map((g) => {
          const pct = Math.round((g.count / maxCount) * 100);
          return (
            <button
              key={g.name}
              type="button"
              onClick={() => onDrillDown(g.name)}
              className="text-left rounded-2xl bg-[#FFFDF9] border border-[#DFD4C3] hover:border-[#A50034]/60 p-4 shadow-xs hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3 group"
            >
              <div className="space-y-2.5 w-full">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-[#F3ECE0] flex items-center justify-center text-[#A50034] shrink-0">
                      <Layers className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[14px] font-bold text-[#1A1416] truncate">
                      {g.name}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[13px] font-extrabold text-[#A50034] tabular-nums shrink-0">
                    {g.count}건
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </span>
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#F3ECE0] overflow-hidden">
                  <div
                    className="h-full rounded-full lg-gradient-bg"
                    style={{ width: `${Math.max(6, pct)}%` }}
                  />
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {g.subList.map(([subName, subCount]) => (
                    <span
                      key={subName}
                      className="px-2 py-0.5 rounded-md bg-[#FAF7F0] border border-[#E6DDD0] text-[11.5px] text-[#2D2427] tabular-nums"
                    >
                      {subName} <strong className="text-[#A50034]">{subCount}</strong>
                    </span>
                  ))}
                </div>
              </div>

              <div className="w-full pt-2.5 border-t border-[#E6DDD0] flex items-center justify-between text-[11.5px] text-[#57534E] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#A50034]" />
                  총 {formatDurationKorean(g.totalDuration)} (평균 {formatDurationKorean(g.avgDuration)})
                </span>
                {g.missingMeta > 0 ? (
                  <span className="text-amber-700 font-semibold">점검 {g.missingMeta}건</span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <Film className="w-3 h-3" /> 완비
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
