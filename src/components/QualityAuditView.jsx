import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Download, ExternalLink } from 'lucide-react';
import { exportToXlsx, formatDuration, getMetaStatus } from '../utils/formatters';

export default function QualityAuditView({ rows, onInspect }) {
  const auditRows = useMemo(() => {
    return rows
      .map((r) => ({ ...r, metaStatus: getMetaStatus(r) }))
      .filter((r) => r.metaStatus !== '완비');
  }, [rows]);

  const missingDurationCount = auditRows.filter(
    (r) => r.길이_초 === null || r.길이_초 === undefined || r.길이_초 === '' || Number(r.길이_초) <= 0
  ).length;
  const missingTagCount = auditRows.filter(
    (r) => !r.태그 || String(r.태그).trim().length === 0
  ).length;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD4C3] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-[#1A1416]">
              메타데이터 품질 점검 ({auditRows.length}건)
            </h2>
            <p className="text-[12.5px] text-[#57534E] mt-0.5 tabular-nums">
              재생시간(길이_초) 누락/0초: <strong className="text-[#A50034]">{missingDurationCount}건</strong> ·
              연관 태그 누락: <strong className="text-[#A50034]">{missingTagCount}건</strong>
            </p>
          </div>
        </div>

        {auditRows.length > 0 && (
          <button
            type="button"
            onClick={() => exportToXlsx(auditRows, '배움마당_메타누락_점검리스트.xlsx')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl lg-gradient-bg text-white text-[12.5px] font-semibold shadow-xs hover:opacity-95 transition-opacity"
          >
            <Download className="w-3.5 h-3.5" />
            누락 건 엑셀 다운로드
          </button>
        )}
      </div>

      {auditRows.length === 0 ? (
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD4C3] p-10 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
          <p className="text-[14px] font-bold text-[#1A1416]">모든 콘텐츠의 메타데이터가 완비되어 있습니다.</p>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD4C3] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F3ECE0] border-b border-[#E6DDD0] text-[12px] font-bold text-[#2D2427]">
                  <th className="px-4 py-3">콘텐츠ID</th>
                  <th className="px-4 py-3">제품군 / 세부제품</th>
                  <th className="px-4 py-3">제목</th>
                  <th className="px-4 py-3">업로드일</th>
                  <th className="px-4 py-3">길이</th>
                  <th className="px-4 py-3">점검 사유</th>
                  <th className="px-4 py-3 text-right">링크</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DDD0] text-[13px]">
                {auditRows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => onInspect(row)}
                    className="hover:bg-[#F3ECE0]/60 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-mono-code text-[12px] text-[#57534E] tabular-nums">
                      {row.콘텐츠ID}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-[#1A1416]">{row.제품군}</span>
                      <span className="text-[#57534E] text-[12px]"> · {row.세부제품}</span>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#1A1416] max-w-md truncate">
                      {row.제목}
                    </td>
                    <td className="px-4 py-3 text-[#57534E] tabular-nums whitespace-nowrap">
                      {row.업로드일}
                    </td>
                    <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                      {formatDuration(row.길이_초) || (
                        <span className="text-amber-700 font-semibold">누락</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        {row.metaStatus}
                      </span>
                    </td>
                    <td
                      className="px-4 py-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {row.URL && (
                        <a
                          href={row.URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#A50034] hover:underline"
                        >
                          열기 <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
