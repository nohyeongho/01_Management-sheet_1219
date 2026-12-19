import { Clock, FileCheck2, Film, Layers } from 'lucide-react';
import { formatDurationKorean } from '../utils/formatters';

export default function KpiCards({ filteredRows, totalRows }) {
  const totalCount = totalRows.length;
  const filteredCount = filteredRows.length;
  const countRatio = totalCount > 0 ? Math.round((filteredCount / totalCount) * 100) : 0;

  const uniqueGroups = new Set(filteredRows.map((r) => r.제품군).filter(Boolean)).size;
  const totalGroups = new Set(totalRows.map((r) => r.제품군).filter(Boolean)).size;
  const uniqueSubs = new Set(filteredRows.map((r) => r.세부제품).filter(Boolean)).size;
  const groupRatio = totalGroups > 0 ? Math.round((uniqueGroups / totalGroups) * 100) : 0;

  const validDurations = filteredRows
    .map((r) => r.길이_초)
    .filter((d) => d !== null && d !== undefined && d !== '' && Number(d) > 0)
    .map(Number);
  const totalDurationSec = validDurations.reduce((acc, cur) => acc + cur, 0);
  const avgDurationSec = validDurations.length > 0 ? Math.round(totalDurationSec / validDurations.length) : 0;
  const durationCoverage = filteredCount > 0 ? Math.round((validDurations.length / filteredCount) * 100) : 0;

  const completeMetaCount = filteredRows.filter((r) => {
    const hasDur = r.길이_초 !== null && r.길이_초 !== undefined && r.길이_초 !== '' && Number(r.길이_초) > 0;
    const hasTag = Boolean(r.태그 && String(r.태그).trim().length > 0);
    return hasDur && hasTag;
  }).length;
  const metaRatio = filteredCount > 0 ? Math.round((completeMetaCount / filteredCount) * 100) : 0;
  const missingMetaCount = filteredCount - completeMetaCount;

  const cards = [
    {
      title: '조회 콘텐츠 건수',
      value: `${filteredCount.toLocaleString()}건`,
      sub: `전체 ${totalCount.toLocaleString()}건 중 ${countRatio}% 표시`,
      progress: countRatio,
      icon: Film,
      badge: filteredCount === totalCount ? '전체' : '필터됨',
    },
    {
      title: '제품군 / 세부제품 커버리지',
      value: `${uniqueGroups}개군`,
      sub: `세부제품 ${uniqueSubs}종 · 전체 ${totalGroups}개 제품군 중 ${groupRatio}%`,
      progress: groupRatio,
      icon: Layers,
      badge: `${uniqueSubs}종`,
    },
    {
      title: '총 재생시간 / 평균 길이',
      value: formatDurationKorean(totalDurationSec),
      sub: `평균 ${formatDurationKorean(avgDurationSec)} · 길이 보유율 ${durationCoverage}%`,
      progress: durationCoverage,
      icon: Clock,
      badge: `${validDurations.length}건 측정`,
    },
    {
      title: '메타데이터 완성도',
      value: `${metaRatio}%`,
      sub:
        missingMetaCount > 0
          ? `완비 ${completeMetaCount}건 · 점검 필요 ${missingMetaCount}건`
          : `전체 ${completeMetaCount}건 길이·태그 완비`,
      progress: metaRatio,
      icon: FileCheck2,
      badge: missingMetaCount > 0 ? `${missingMetaCount}건 누락` : '완벽',
    },
  ];

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="lg-gradient-border rounded-2xl p-4 sm:p-5 shadow-xs hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#F3ECE0] flex items-center justify-center text-[#A50034] shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[12px] font-bold text-[#57534E]">{card.title}</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F3ECE0] text-[#A50034] tabular-nums shrink-0">
                {card.badge}
              </span>
            </div>

            <div>
              <div className="text-3xl font-extrabold text-[#1A1416] tabular-nums tracking-tight leading-tight">
                {card.value}
              </div>
              <p className="mt-1 text-[12px] text-[#57534E] tabular-nums">{card.sub}</p>
            </div>

            <div className="space-y-1">
              <div className="h-1.5 w-full rounded-full bg-[#F3ECE0] overflow-hidden">
                <div
                  className="h-full rounded-full lg-gradient-bg transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(4, card.progress))}%` }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
