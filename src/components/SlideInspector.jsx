import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Hash,
  Layers,
  Pencil,
  Save,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { formatDuration, formatDurationKorean, getMetaStatus, parseTags } from '../utils/formatters';

export default function SlideInspector({
  item,
  editMode,
  groupOptions = [],
  subsByGroup = {},
  modelsByGroup = {},
  subCodeBySub = {},
  onClose,
  onSelectTag,
  onNavigate,
  onSaveItem,
  onDeleteItem,
  hasPrev,
  hasNext,
}) {
  const [copiedKey, setCopiedKey] = useState(null);
  const [isEditingLocal, setIsEditingLocal] = useState(false);
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    if (item) {
      setDraft({
        ...item,
        길이_초: item.길이_초 ?? '',
        태그: item.태그 ?? '',
      });
      setIsEditingLocal(Boolean(editMode));
    } else {
      setDraft(null);
      setIsEditingLocal(false);
    }
  }, [item, editMode]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!item) return;
      if (e.key === 'Escape') onClose();
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft' && hasPrev) onNavigate('prev');
      if (e.key === 'ArrowRight' && hasNext) onNavigate('next');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose, onNavigate, hasPrev, hasNext]);

  if (!item || !draft) return null;

  const tags = parseTags(item.태그);
  const metaStatus = getMetaStatus(item);
  const durationFormatted = formatDuration(item.길이_초);
  const durationKorean = formatDurationKorean(item.길이_초);

  const handleCopy = async (key, value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(String(value));
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Fallback ignored
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    const cleaned = {
      ...draft,
      길이_초: draft.길이_초 === '' || draft.길이_초 === null ? null : Number(draft.길이_초),
      태그: draft.태그?.trim() ? draft.태그.trim() : null,
    };
    onSaveItem(cleaned);
    if (!editMode) {
      setIsEditingLocal(false);
    }
  };

  const fullSummary = [
    `[배움마당 콘텐츠] ${item.제목}`,
    `제품군: ${item.제품군} > ${item.세부제품} (${item.세부제품코드 || '-'})`,
    `모델코드: ${item.모델코드 || '-'} | 콘텐츠ID: ${item.콘텐츠ID || '-'}`,
    `업로드일: ${item.업로드일 || '-'} | 길이: ${durationKorean}`,
    `URL: ${item.URL || '-'}`,
    `태그: ${item.태그 || '없음'}`,
  ].join('\n');

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#1A1416]/25 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      {/* Slide Panel */}
      <aside className="relative z-10 w-full max-w-lg bg-[#FFFDF9] h-full shadow-2xl border-l border-[#DFD4C3] flex flex-col overflow-hidden">
        <div className="h-1 w-full lg-gradient-bg shrink-0" />

        {/* Drawer Header */}
        <div className="px-5 py-4 bg-[#FAF7F0] border-b border-[#E6DDD0] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold lg-gradient-bg text-white font-mono-code tabular-nums">
              #{item.콘텐츠ID || 'NEW'}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                metaStatus === '완비'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              {metaStatus}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsEditingLocal((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold border transition-colors ${
                isEditingLocal
                  ? 'lg-gradient-bg text-white border-transparent'
                  : 'bg-[#FFFDF9] border-[#DFD4C3] text-[#2D2427] hover:bg-[#F3ECE0]'
              }`}
              title="상세 내용 편집"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{isEditingLocal ? '편집 중' : '편집'}</span>
            </button>

            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => onNavigate('prev')}
              className="p-1.5 rounded-lg border border-[#DFD4C3] bg-[#FFFDF9] text-[#2D2427] hover:bg-[#F3ECE0] disabled:opacity-35 disabled:cursor-not-allowed"
              title="이전 항목 (←)"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!hasNext}
              onClick={() => onNavigate('next')}
              className="p-1.5 rounded-lg border border-[#DFD4C3] bg-[#FFFDF9] text-[#2D2427] hover:bg-[#F3ECE0] disabled:opacity-35 disabled:cursor-not-allowed"
              title="다음 항목 (→)"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ml-1 p-1.5 rounded-lg border border-[#DFD4C3] bg-[#FFFDF9] text-[#57534E] hover:text-[#A50034] hover:bg-[#F3ECE0]"
              title="닫기 (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        {isEditingLocal ? (
          <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11.5px] font-bold text-[#57534E] mb-1">제품군</label>
                <select
                  value={draft.제품군 || ''}
                  onChange={(e) => {
                    const nextGroup = e.target.value;
                    const nextSubs = subsByGroup[nextGroup] || [];
                    const nextSub = nextSubs[0] || '';
                    setDraft({
                      ...draft,
                      제품군: nextGroup,
                      세부제품: nextSub,
                      세부제품코드: subCodeBySub[nextSub] || draft.세부제품코드 || '',
                    });
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] text-[13px] text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                >
                  {!groupOptions.includes(draft.제품군) && draft.제품군 && (
                    <option value={draft.제품군}>{draft.제품군}</option>
                  )}
                  {groupOptions.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] font-bold text-[#57534E] mb-1">세부제품</label>
                <select
                  value={draft.세부제품 || ''}
                  onChange={(e) => {
                    const nextSub = e.target.value;
                    setDraft({
                      ...draft,
                      세부제품: nextSub,
                      세부제품코드: subCodeBySub[nextSub] || draft.세부제품코드 || '',
                    });
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] text-[13px] text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                >
                  {!(subsByGroup[draft.제품군] || []).includes(draft.세부제품) &&
                    draft.세부제품 && <option value={draft.세부제품}>{draft.세부제품}</option>}
                  {(subsByGroup[draft.제품군] || []).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11.5px] font-bold text-[#57534E] mb-1">제목</label>
              <input
                type="text"
                value={draft.제목 || ''}
                onChange={(e) => setDraft({ ...draft, 제목: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] text-[13px] font-semibold text-[#1A1416] focus:outline-none focus:border-[#A50034]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11.5px] font-bold text-[#57534E] mb-1">콘텐츠 ID</label>
                <input
                  type="text"
                  value={draft.콘텐츠ID || ''}
                  onChange={(e) => setDraft({ ...draft, 콘텐츠ID: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] font-mono-code text-[12.5px] text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-bold text-[#57534E] mb-1">세부제품 코드</label>
                <input
                  type="text"
                  value={draft.세부제품코드 || ''}
                  onChange={(e) => setDraft({ ...draft, 세부제품코드: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] font-mono-code text-[12.5px] text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11.5px] font-bold text-[#57534E] mb-1">모델 코드</label>
              <input
                type="text"
                list="inspector-model-list"
                value={draft.모델코드 || ''}
                onChange={(e) => setDraft({ ...draft, 모델코드: e.target.value })}
                placeholder="모델코드 선택 또는 직접 입력"
                className="w-full px-3 py-2 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] font-mono-code text-[12.5px] text-[#1A1416] focus:outline-none focus:border-[#A50034]"
              />
              <datalist id="inspector-model-list">
                {(modelsByGroup[draft.제품군] || []).map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11.5px] font-bold text-[#57534E] mb-1">업로드일</label>
                <input
                  type="date"
                  value={draft.업로드일 || ''}
                  onChange={(e) => setDraft({ ...draft, 업로드일: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] text-[13px] tabular-nums text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-bold text-[#57534E] mb-1">재생 시간 (초)</label>
                <input
                  type="number"
                  min="0"
                  value={draft.길이_초}
                  onChange={(e) => setDraft({ ...draft, 길이_초: e.target.value })}
                  placeholder="예: 390"
                  className="w-full px-3 py-2 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] text-[13px] tabular-nums text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11.5px] font-bold text-[#57534E] mb-1">플레이어 URL</label>
              <input
                type="url"
                value={draft.URL || ''}
                onChange={(e) => setDraft({ ...draft, URL: e.target.value })}
                placeholder="https://cms-xclass.lge.com/player/..."
                className="w-full px-3 py-2 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] font-mono-code text-[12px] text-[#1A1416] focus:outline-none focus:border-[#A50034]"
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-bold text-[#57534E] mb-1">
                연관 태그 (#으로 구분)
              </label>
              <textarea
                rows={3}
                value={draft.태그 || ''}
                onChange={(e) => setDraft({ ...draft, 태그: e.target.value })}
                placeholder="#태그1#태그2#태그3"
                className="w-full px-3 py-2 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] text-[12.5px] text-[#1A1416] focus:outline-none focus:border-[#A50034]"
              />
            </div>

            <div className="pt-2 flex items-center justify-between gap-2 border-t border-[#E6DDD0]">
              <button
                type="button"
                onClick={() => onDeleteItem(item.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[12.5px] font-semibold transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                행 삭제
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingLocal(false)}
                  className="px-3.5 py-2 rounded-xl border border-[#DFD4C3] bg-[#FAF7F0] text-[#2D2427] text-[12.5px] font-semibold hover:bg-[#F3ECE0]"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl lg-gradient-bg text-white text-[12.5px] font-semibold shadow-xs hover:opacity-95"
                >
                  <Save className="w-4 h-4" />
                  저장 적용
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {/* Title & Hierarchy */}
            <div>
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#A50034] mb-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>{item.제품군 || '-'}</span>
                <span className="text-[#57534E]">/</span>
                <span>{item.세부제품 || '-'}</span>
                {item.세부제품코드 && (
                  <span className="ml-1 px-1.5 py-0.5 rounded bg-[#F3ECE0] text-[#57534E] font-mono-code text-[11px]">
                    {item.세부제품코드}
                  </span>
                )}
              </div>
              <h2 className="text-[17px] font-bold text-[#1A1416] leading-snug">
                {item.제목 || '(제목 없음)'}
              </h2>
            </div>

            {/* Primary Action Bar */}
            <div className="flex flex-wrap items-center gap-2">
              {item.URL && (
                <a
                  href={item.URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl lg-gradient-bg text-white font-semibold text-[13px] shadow-xs hover:opacity-95 transition-opacity"
                >
                  <ExternalLink className="w-4 h-4" />
                  배움마당 영상 열기
                </a>
              )}
              <button
                type="button"
                onClick={() => handleCopy('summary', fullSummary)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#DFD4C3] bg-[#FAF7F0] hover:bg-[#F3ECE0] text-[#1A1416] font-semibold text-[12.5px] transition-colors"
              >
                {copiedKey === 'summary' ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>요약 복사됨</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#A50034]" />
                    <span>전체 요약 복사</span>
                  </>
                )}
              </button>
            </div>

            {/* Metadata Grid with One-Click Copy */}
            <div className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F0]/60 divide-y divide-[#E6DDD0]">
              {[
                {
                  key: '콘텐츠ID',
                  label: '콘텐츠 ID',
                  value: item.콘텐츠ID || '-',
                  icon: Hash,
                  mono: true,
                  copyable: Boolean(item.콘텐츠ID),
                },
                {
                  key: '모델코드',
                  label: '모델 코드',
                  value: item.모델코드 || '-',
                  icon: Tag,
                  mono: true,
                  copyable: Boolean(item.모델코드),
                },
                {
                  key: '업로드일',
                  label: '업로드일',
                  value: item.업로드일 || '-',
                  icon: Calendar,
                  mono: false,
                  copyable: Boolean(item.업로드일),
                },
                {
                  key: '길이_초',
                  label: '재생 시간',
                  value:
                    item.길이_초 !== null && item.길이_초 !== undefined && item.길이_초 !== ''
                      ? `${durationKorean} (${durationFormatted} · ${item.길이_초}초)`
                      : '미등록 (길이 누락)',
                  icon: Clock,
                  mono: false,
                  copyable: false,
                  warn: !durationFormatted || Number(item.길이_초) === 0,
                },
              ].map((field) => {
                const Icon = field.icon;
                return (
                  <div key={field.key} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-[#57534E] text-[12px] font-semibold shrink-0">
                      <Icon className="w-3.5 h-3.5 text-[#A50034]" />
                      <span>{field.label}</span>
                    </div>
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-[13px] truncate tabular-nums ${
                          field.warn
                            ? 'text-amber-700 font-semibold flex items-center gap-1'
                            : 'text-[#1A1416] font-medium'
                        } ${field.mono ? 'font-mono-code' : ''}`}
                      >
                        {field.warn && <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
                        {field.value}
                      </span>
                      {field.copyable && (
                        <button
                          type="button"
                          onClick={() => handleCopy(field.key, field.value)}
                          className="p-1 rounded hover:bg-[#F3ECE0] text-[#57534E] hover:text-[#A50034] transition-colors shrink-0"
                          title={`${field.label} 복사`}
                        >
                          {copiedKey === field.key ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* URL Copy Box */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-bold text-[#2D2427]">플레이어 URL</span>
                <button
                  type="button"
                  onClick={() => handleCopy('URL', item.URL)}
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#A50034] hover:underline"
                >
                  {copiedKey === 'URL' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span className="text-emerald-700">복사됨</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>URL 복사</span>
                    </>
                  )}
                </button>
              </div>
              <div className="p-2.5 rounded-lg bg-[#F3ECE0]/70 border border-[#DFD4C3] font-mono-code text-[11.5px] text-[#2D2427] break-all select-all">
                {item.URL || '-'}
              </div>
            </div>

            {/* Tags */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-bold text-[#2D2427]">
                  연관 태그 ({tags.length}개)
                </span>
                {tags.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleCopy('태그', item.태그)}
                    className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#A50034] hover:underline"
                  >
                    {copiedKey === '태그' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700">복사됨</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>태그 원문 복사</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {tags.length === 0 ? (
                <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 text-amber-800 text-[12px] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>등록된 태그가 없습니다. 검색 노출을 위해 태그 보완이 필요합니다.</span>
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        onSelectTag(tag);
                        onClose();
                      }}
                      className="px-2.5 py-1 rounded-full bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#DFD4C3] hover:border-[#A50034]/50 text-[12px] text-[#2D2427] hover:text-[#A50034] transition-colors"
                      title={`"${tag}" 태그로 필터링`}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
