import { useState } from 'react';
import {
  Check,
  CopyPlus,
  Plus,
  Redo2,
  Replace,
  RotateCcw,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';

export default function EditToolbar({
  selectedCount,
  canUndo,
  canRedo,
  onAddRow,
  onDuplicateSelected,
  onDeleteSelected,
  onUndo,
  onRedo,
  onFindReplace,
  onResetOriginal,
  savedAt,
}) {
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [targetField, setTargetField] = useState('all');
  const [replaceFeedback, setReplaceFeedback] = useState(null);

  const handleApplyReplace = (e) => {
    e.preventDefault();
    if (!findText) return;
    const count = onFindReplace(findText, replaceText, targetField);
    setReplaceFeedback(`${count}건 변경됨`);
    setTimeout(() => setReplaceFeedback(null), 2000);
  };

  return (
    <div className="rounded-2xl lg-gradient-border-soft p-3 shadow-xs space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onAddRow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl lg-gradient-bg text-white text-[12px] font-semibold shadow-xs hover:opacity-95 transition-opacity"
          >
            <Plus className="w-3.5 h-3.5" />
            새 행 추가
          </button>

          <button
            type="button"
            disabled={selectedCount === 0}
            onClick={onDuplicateSelected}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FAF7F0] border border-[#DFD4C3] hover:bg-[#F3ECE0] text-[12px] font-semibold text-[#1A1416] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="선택한 행 복제"
          >
            <CopyPlus className="w-3.5 h-3.5 text-[#A50034]" />
            복제 {selectedCount > 0 && `(${selectedCount})`}
          </button>

          <button
            type="button"
            disabled={selectedCount === 0}
            onClick={onDeleteSelected}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FAF7F0] border border-[#DFD4C3] hover:bg-rose-50 hover:border-rose-300 text-[12px] font-semibold text-[#A50034] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="선택한 행 삭제"
          >
            <Trash2 className="w-3.5 h-3.5" />
            삭제 {selectedCount > 0 && `(${selectedCount})`}
          </button>

          <div className="h-5 w-px bg-[#DFD4C3] mx-1 hidden sm:block" />

          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FAF7F0] border border-[#DFD4C3] hover:bg-[#F3ECE0] text-[12px] font-semibold text-[#2D2427] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="실행 취소 (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">실행 취소</span>
          </button>

          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FAF7F0] border border-[#DFD4C3] hover:bg-[#F3ECE0] text-[12px] font-semibold text-[#2D2427] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="다시 실행 (Ctrl+Y)"
          >
            <Redo2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">다시 실행</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFindReplace((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[12px] font-semibold transition-colors ${
              showFindReplace
                ? 'bg-[#F3ECE0] border-[#A50034]/60 text-[#A50034]'
                : 'bg-[#FAF7F0] border-[#DFD4C3] hover:bg-[#F3ECE0] text-[#2D2427]'
            }`}
          >
            <Replace className="w-3.5 h-3.5 text-[#A50034]" />
            <span>찾기/바꾸기</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11.5px]">
          {savedAt && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold tabular-nums">
              <Check className="w-3 h-3" />
              자동 저장됨 ({savedAt})
            </span>
          )}
          <button
            type="button"
            onClick={onResetOriginal}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FAF7F0] border border-[#DFD4C3] hover:bg-[#F3ECE0] text-[#57534E] hover:text-[#1A1416] font-semibold transition-colors"
            title="원본 배움마당.xlsx 데이터로 초기화"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            원본 복원
          </button>
        </div>
      </div>

      {showFindReplace && (
        <form
          onSubmit={handleApplyReplace}
          className="pt-2.5 border-t border-[#E6DDD0] flex flex-wrap items-center gap-2 text-[12px]"
        >
          <select
            value={targetField}
            onChange={(e) => setTargetField(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] text-[#1A1416] focus:outline-none focus:border-[#A50034]"
          >
            <option value="all">전체 필드</option>
            <option value="제목">제목</option>
            <option value="제품군">제품군</option>
            <option value="세부제품">세부제품</option>
            <option value="모델코드">모델코드</option>
            <option value="태그">태그</option>
          </select>
          <input
            type="text"
            value={findText}
            onChange={(e) => setFindText(e.target.value)}
            placeholder="찾을 내용..."
            className="px-2.5 py-1.5 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] text-[#1A1416] w-40 sm:w-48 focus:outline-none focus:border-[#A50034]"
          />
          <input
            type="text"
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            placeholder="바꿀 내용..."
            className="px-2.5 py-1.5 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] text-[#1A1416] w-40 sm:w-48 focus:outline-none focus:border-[#A50034]"
          />
          <button
            type="submit"
            disabled={!findText}
            className="px-3 py-1.5 rounded-lg lg-gradient-bg text-white font-semibold disabled:opacity-40"
          >
            모두 바꾸기
          </button>
          {replaceFeedback && (
            <span className="text-emerald-700 font-semibold">{replaceFeedback}</span>
          )}
          <button
            type="button"
            onClick={() => setShowFindReplace(false)}
            className="ml-auto p-1 text-[#57534E] hover:text-[#1A1416]"
          >
            <X className="w-4 h-4" />
          </button>
        </form>
      )}
    </div>
  );
}
