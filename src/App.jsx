import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  LayoutGrid,
  ListFilter,
  PanelRightOpen,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import initialData from './data/baeummadang.json';
import EditToolbar from './components/EditToolbar';
import KpiCards from './components/KpiCards';
import MultiSelectDropdown from './components/MultiSelectDropdown';
import ProductBreakdownView from './components/ProductBreakdownView';
import QualityAuditView from './components/QualityAuditView';
import SlideInspector from './components/SlideInspector';
import {
  exportToXlsx,
  formatDuration,
  getMetaStatus,
  parseExcelFile,
  parseTags,
} from './utils/formatters';

const STORAGE_KEY = 'baeummadang_rows_v1';

const NAV_ITEMS = [
  { id: 'overview', label: '전체 콘텐츠', icon: ListFilter },
  { id: 'breakdown', label: '제품군별 현황', icon: LayoutGrid },
  { id: 'quality', label: '데이터 품질 점검', icon: AlertTriangle },
];

const META_CHIP_OPTIONS = ['완비', '길이 누락', '태그 누락'];

function loadSavedRows() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to bundled initialData
  }
  return initialData;
}

export default function App() {
  const [rows, setRows] = useState(loadSavedRows);
  const [dataSourceLabel, setDataSourceLabel] = useState('배움마당.xlsx');
  const [activeNav, setActiveNav] = useState('overview');

  // Edit Mode states
  const [editMode, setEditMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [savedAt, setSavedAt] = useState(null);
  const [editingCell, setEditingCell] = useState(null); // { id, field }
  const [cellValue, setCellValue] = useState('');
  const [isAddingRow, setIsAddingRow] = useState(false);
  const [newRowDraft, setNewRowDraft] = useState(null);

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [selectedSubs, setSelectedSubs] = useState([]);
  const [selectedYears, setSelectedYears] = useState([]);
  const [selectedMetaStatuses, setSelectedMetaStatuses] = useState([]);

  // Sort & Pagination states
  const [sortConfig, setSortConfig] = useState({ key: '업로드일', direction: 'desc' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Slide Inspector state
  const [inspectedItem, setInspectedItem] = useState(null);

  const fileInputRef = useRef(null);

  // Persist rows to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
      const now = new Date();
      setSavedAt(
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(
          2,
          '0'
        )}:${String(now.getSeconds()).padStart(2, '0')}`
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [rows]);

  const commitRows = (nextRows) => {
    setHistory((prev) => [...prev.slice(-29), rows]);
    setFuture([]);
    setRows(nextRows);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setFuture((prev) => [rows, ...prev]);
    setRows(previous);
    setEditingCell(null);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((prev) => prev.slice(1));
    setHistory((prev) => [...prev, rows]);
    setRows(next);
    setEditingCell(null);
  };

  // Global Ctrl+Z / Ctrl+Y in Edit Mode
  useEffect(() => {
    if (!editMode) return;
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Derived option lists, cascading maps & counts
  const {
    groupOptions,
    groupCounts,
    subOptions,
    subCounts,
    subsByGroup,
    modelsByGroup,
    subCodeBySub,
    yearOptions,
  } = useMemo(() => {
    const gCounts = {};
    const sCounts = {};
    const sByGroup = {};
    const mByGroup = {};
    const sCodeMap = {};
    const ySet = new Set();

    for (const r of rows) {
      if (r.제품군) {
        gCounts[r.제품군] = (gCounts[r.제품군] || 0) + 1;
        if (!sByGroup[r.제품군]) sByGroup[r.제품군] = new Set();
        if (r.세부제품) sByGroup[r.제품군].add(r.세부제품);
        if (!mByGroup[r.제품군]) mByGroup[r.제품군] = new Set();
        if (r.모델코드) mByGroup[r.제품군].add(r.모델코드);
      }
      if (r.세부제품 && r.세부제품코드 && !sCodeMap[r.세부제품]) {
        sCodeMap[r.세부제품] = r.세부제품코드;
      }
      if (
        r.세부제품 &&
        (selectedGroups.length === 0 || selectedGroups.includes(r.제품군))
      ) {
        sCounts[r.세부제품] = (sCounts[r.세부제품] || 0) + 1;
      }
      if (r.업로드일 && r.업로드일.length >= 4) {
        ySet.add(r.업로드일.slice(0, 4));
      }
    }

    const subsMap = {};
    for (const [g, set] of Object.entries(sByGroup)) {
      subsMap[g] = Array.from(set).sort((a, b) => a.localeCompare(b, 'ko'));
    }
    const modelsMap = {};
    for (const [g, set] of Object.entries(mByGroup)) {
      modelsMap[g] = Array.from(set).sort((a, b) => a.localeCompare(b, 'ko'));
    }

    return {
      groupOptions: Object.keys(gCounts).sort((a, b) => gCounts[b] - gCounts[a]),
      groupCounts: gCounts,
      subOptions: Object.keys(sCounts).sort((a, b) => sCounts[b] - sCounts[a]),
      subCounts: sCounts,
      subsByGroup: subsMap,
      modelsByGroup: modelsMap,
      subCodeBySub: sCodeMap,
      yearOptions: Array.from(ySet).sort((a, b) => b.localeCompare(a)),
    };
  }, [rows, selectedGroups]);

  // 제품군 필터를 제외한 나머지 조건(검색어, 세부제품, 연도, 메타 상태)을 먼저 적용한다.
  // 제품군 요약 칩에서 특정 제품군을 선택하더라도 다른 제품군의 건수를 계속 비교·다중 선택할 수 있게 하기 위함이다.
  const filteredWithoutGroup = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return rows.filter((r) => {
      if (selectedSubs.length > 0 && !selectedSubs.includes(r.세부제품)) return false;
      if (selectedYears.length > 0) {
        const y = r.업로드일 ? r.업로드일.slice(0, 4) : '';
        if (!selectedYears.includes(y)) return false;
      }
      if (selectedMetaStatuses.length > 0) {
        const status = getMetaStatus(r);
        const matchesMeta = selectedMetaStatuses.some((sel) => {
          if (sel === '완비') return status === '완비';
          if (sel === '길이 누락') return status === '길이 누락' || status === '길이·태그 누락';
          if (sel === '태그 누락') return status === '태그 누락' || status === '길이·태그 누락';
          return false;
        });
        if (!matchesMeta) return false;
      }

      if (q) {
        const haystack = [
          r.제품군,
          r.세부제품,
          r.제목,
          r.모델코드,
          r.콘텐츠ID,
          r.세부제품코드,
          r.태그,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [rows, searchQuery, selectedSubs, selectedYears, selectedMetaStatuses]);

  // 현재 조건에 맞는 제품군별 건수 및 누락 건수 요약
  const groupSummaryList = useMemo(() => {
    const map = new Map();
    for (const r of filteredWithoutGroup) {
      const group = r.제품군 || '미분류';
      const entry = map.get(group) || { group, count: 0, issueCount: 0 };
      entry.count += 1;
      if (getMetaStatus(r) !== '완비') {
        entry.issueCount += 1;
      }
      map.set(group, entry);
    }

    return Array.from(map.values()).sort(
      (a, b) => b.count - a.count || a.group.localeCompare(b.group, 'ko')
    );
  }, [filteredWithoutGroup]);

  // Filtered & sorted rows + live telemetry (ms)
  const { filteredRows, queryTimeMs } = useMemo(() => {
    const t0 = performance.now();

    const matched =
      selectedGroups.length > 0
        ? filteredWithoutGroup.filter((r) => selectedGroups.includes(r.제품군))
        : filteredWithoutGroup;

    const sorted = [...matched].sort((a, b) => {
      const { key, direction } = sortConfig;
      const mult = direction === 'asc' ? 1 : -1;

      if (key === '길이_초') {
        const va =
          a.길이_초 !== null && a.길이_초 !== undefined && a.길이_초 !== ''
            ? Number(a.길이_초)
            : -1;
        const vb =
          b.길이_초 !== null && b.길이_초 !== undefined && b.길이_초 !== ''
            ? Number(b.길이_초)
            : -1;
        return (va - vb) * mult;
      }
      if (key === '콘텐츠ID') {
        const va = Number(a.콘텐츠ID) || 0;
        const vb = Number(b.콘텐츠ID) || 0;
        return (va - vb) * mult;
      }

      const sa = String(a[key] ?? '');
      const sb = String(b[key] ?? '');
      return sa.localeCompare(sb, 'ko') * mult;
    });

    const elapsed = Math.max(0.1, performance.now() - t0).toFixed(1);
    return { filteredRows: sorted, queryTimeMs: elapsed };
  }, [filteredWithoutGroup, selectedGroups, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, safePage, pageSize]);

  const qualityIssueCount = useMemo(
    () => rows.filter((r) => getMetaStatus(r) !== '완비').length,
    [rows]
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedGroups.length > 0 ||
    selectedSubs.length > 0 ||
    selectedYears.length > 0 ||
    selectedMetaStatuses.length > 0;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedGroups([]);
    setSelectedSubs([]);
    setSelectedYears([]);
    setSelectedMetaStatuses([]);
    setPage(1);
  };

  const toggleChip = (list, setList, value) => {
    setPage(1);
    if (list.includes(value)) {
      setList(list.filter((v) => v !== value));
    } else {
      setList([...list, value]);
    }
  };

  const handleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: key === '업로드일' || key === '길이_초' ? 'desc' : 'asc' };
    });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseExcelFile(file);
      if (parsed.length > 0) {
        commitRows(parsed);
        setDataSourceLabel(file.name);
        setSelectedIds([]);
        resetFilters();
      }
    } catch (err) {
      console.error('Excel parse error:', err);
    } finally {
      e.target.value = '';
    }
  };

  // Editing handlers
  const openQuickAddRow = () => {
    const today = new Date().toISOString().slice(0, 10);
    const defaultGroup = selectedGroups[0] || groupOptions[0] || 'TV';
    const matchingSubs = subsByGroup[defaultGroup] || [];
    const defaultSub = selectedSubs[0] || matchingSubs[0] || '올레드 TV';
    setNewRowDraft({
      제품군: defaultGroup,
      세부제품: defaultSub,
      제목: '',
      모델코드: '',
      업로드일: today,
      길이_초: '',
      태그: '',
      콘텐츠ID: String(Math.floor(245500 + Math.random() * 4000)),
      URL: '',
      세부제품코드: subCodeBySub[defaultSub] || '',
    });
    setActiveNav('overview');
    setPage(1);
    setIsAddingRow(true);
  };

  const handleConfirmAddRow = (e) => {
    e?.preventDefault();
    if (!newRowDraft) return;
    const maxId = rows.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0);
    const created = {
      id: maxId + 1,
      제품군: newRowDraft.제품군.trim() || '기타',
      세부제품: newRowDraft.세부제품.trim() || '기타',
      제목: newRowDraft.제목.trim() || '새 배움마당 콘텐츠',
      URL: newRowDraft.URL.trim(),
      업로드일: newRowDraft.업로드일 || new Date().toISOString().slice(0, 10),
      길이_초: newRowDraft.길이_초 !== '' ? Math.max(0, Number(newRowDraft.길이_초) || 0) : null,
      모델코드: newRowDraft.모델코드.trim(),
      태그: newRowDraft.태그.trim() ? newRowDraft.태그.trim() : null,
      콘텐츠ID: newRowDraft.콘텐츠ID.trim() || String(maxId + 1),
      제품군코드: null,
      세부제품코드: newRowDraft.세부제품코드.trim(),
    };
    commitRows([created, ...rows]);
    setIsAddingRow(false);
    setNewRowDraft(null);
  };

  const handleAddRow = () => {
    openQuickAddRow();
  };

  const handleDuplicateSelected = () => {
    if (selectedIds.length === 0) return;
    let nextId = rows.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1;
    const duplicates = rows
      .filter((r) => selectedIds.includes(r.id))
      .map((r) => ({
        ...r,
        id: nextId++,
        제목: `${r.제목} (복사본)`,
      }));
    commitRows([...duplicates, ...rows]);
    setSelectedIds([]);
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    const next = rows.filter((r) => !selectedIds.includes(r.id));
    if (inspectedItem && selectedIds.includes(inspectedItem.id)) {
      setInspectedItem(null);
    }
    commitRows(next);
    setSelectedIds([]);
  };

  const handleFindReplace = (findText, replaceText, targetField) => {
    let changedCount = 0;
    const fields =
      targetField === 'all'
        ? ['제목', '제품군', '세부제품', '모델코드', '태그']
        : [targetField];

    const nextRows = rows.map((row) => {
      let updated = false;
      const copy = { ...row };
      for (const f of fields) {
        const val = copy[f];
        if (typeof val === 'string' && val.includes(findText)) {
          copy[f] = val.split(findText).join(replaceText);
          updated = true;
        }
      }
      if (updated) changedCount += 1;
      return copy;
    });

    if (changedCount > 0) {
      commitRows(nextRows);
    }
    return changedCount;
  };

  const handleResetOriginal = () => {
    commitRows(initialData);
    setDataSourceLabel('배움마당.xlsx');
    setSelectedIds([]);
    setInspectedItem(null);
  };

  const handleSaveItem = (updatedItem) => {
    const next = rows.map((r) => (r.id === updatedItem.id ? updatedItem : r));
    commitRows(next);
    setInspectedItem(updatedItem);
  };

  const handleDeleteItem = (id) => {
    commitRows(rows.filter((r) => r.id !== id));
    setSelectedIds((prev) => prev.filter((sid) => sid !== id));
    setInspectedItem(null);
  };

  // Inline cell editing
  const startCellEdit = (e, row, field) => {
    if (!editMode) return;
    e.stopPropagation();
    setEditingCell({ id: row.id, field });
    setCellValue(row[field] ?? '');
  };

  const commitCellEdit = () => {
    if (!editingCell) return;
    const { id, field } = editingCell;
    const nextRows = rows.map((r) => {
      if (r.id !== id) return r;
      let nextVal = cellValue;
      if (field === '길이_초') {
        nextVal = cellValue === '' ? null : Math.max(0, Number(cellValue) || 0);
      } else if (field === '태그') {
        nextVal = cellValue.trim() ? cellValue.trim() : null;
      }
      return { ...r, [field]: nextVal };
    });
    commitRows(nextRows);
    if (inspectedItem?.id === id) {
      setInspectedItem(nextRows.find((r) => r.id === id) || null);
    }
    setEditingCell(null);
  };

  const toggleSelectRow = (e, id) => {
    e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allPageSelected =
    paginatedRows.length > 0 && paginatedRows.every((r) => selectedIds.includes(r.id));

  const toggleSelectAllPage = () => {
    const pageIds = paginatedRows.map((r) => r.id);
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleDrillDownGroup = (groupName) => {
    setSelectedGroups([groupName]);
    setSelectedSubs([]);
    setPage(1);
    setActiveNav('overview');
  };

  const inspectedIndex = inspectedItem
    ? filteredRows.findIndex((r) => r.id === inspectedItem.id)
    : -1;

  const handleNavigateInspector = (dir) => {
    if (inspectedIndex < 0) return;
    const nextIdx = dir === 'prev' ? inspectedIndex - 1 : inspectedIndex + 1;
    if (nextIdx >= 0 && nextIdx < filteredRows.length) {
      setInspectedItem(filteredRows[nextIdx]);
    }
  };

  const renderSortIcon = (key) => {
    if (sortConfig.key !== key) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-[#57534E]/60" />;
    }
    return sortConfig.direction === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-[#A50034]" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[#A50034]" />
    );
  };

  return (
    <div className="min-h-screen bg-[#F6F1E7] text-[#1A1416] flex flex-col">
      {/* Top Sticky Translucent Header + 2.5px Signature Gradient Line */}
      <header className="sticky top-0 z-30 bg-[#FAF7F0]/95 backdrop-blur-sm">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl lg-gradient-bg flex items-center justify-center text-white shadow-xs shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-[16px] sm:text-[18px] font-extrabold text-[#1A1416] truncate">
                  LG 배움마당 콘텐츠 관리 시트
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F3ECE0] border border-[#DFD4C3] text-[11px] font-semibold text-[#A50034]">
                  <Sparkles className="w-3 h-3" />
                  Executive UI
                </span>
              </div>
              <p className="text-[11.5px] text-[#57534E] truncate tabular-nums">
                데이터 소스: <strong className="text-[#2D2427]">{dataSourceLabel}</strong> · 총{' '}
                {rows.length.toLocaleString()}건
                {editMode && (
                  <span className="ml-2 text-[#A50034] font-semibold">
                    · 편집 모드 활성 (셀 클릭 시 직접 입력)
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Live Telemetry (ms) Badge */}
            <div
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFFDF9] border border-[#DFD4C3] text-[11.5px] font-mono-code text-[#2D2427] tabular-nums"
              title="실시간 필터/정렬 응답 속도"
            >
              <Activity className="w-3.5 h-3.5 text-[#A50034]" />
              <span>{queryTimeMs} ms</span>
            </div>

            {/* Edit Mode Toggle (Top-Right) */}
            <button
              type="button"
              onClick={() => {
                setEditMode((prev) => !prev);
                setEditingCell(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12.5px] font-semibold transition-all ${
                editMode
                  ? 'lg-gradient-bg text-white shadow-xs'
                  : 'bg-[#FFFDF9] border border-[#DFD4C3] hover:border-[#A50034]/60 text-[#1A1416]'
              }`}
              title="편집 모드 켜기/끄기"
            >
              {editMode ? <Check className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5 text-[#A50034]" />}
              <span>{editMode ? '편집 완료' : '편집 모드'}</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFDF9] border border-[#DFD4C3] hover:border-[#A50034]/60 text-[12.5px] font-semibold text-[#1A1416] transition-colors"
              title="새 배움마당 엑셀 파일 불러오기"
            >
              <Upload className="w-3.5 h-3.5 text-[#A50034]" />
              <span className="hidden sm:inline">엑셀 업로드</span>
            </button>

            <button
              type="button"
              onClick={() => exportToXlsx(filteredRows, '배움마당_관리시트_내보내기.xlsx')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl lg-gradient-bg text-white text-[12.5px] font-semibold shadow-xs hover:opacity-95 transition-opacity"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">엑셀 내보내기</span>
            </button>
          </div>
        </div>
        <div className="h-[2.5px] w-full lg-gradient-bg" />
      </header>

      {/* Main Fluid Workspace */}
      <div className="w-full px-4 sm:px-6 lg:px-8 py-5 flex-1 flex flex-col lg:flex-row gap-5">
        {/* Left Fixed Sidebar (lg:w-56) */}
        <aside className="lg:w-56 shrink-0 space-y-4">
          <nav className="lg-gradient-border-soft rounded-2xl p-2.5 space-y-1 shadow-xs">
            <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#57534E]">
              워크스페이스
            </div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all ${
                    isActive
                      ? 'lg-gradient-bg text-white shadow-xs'
                      : 'text-[#2D2427] hover:bg-[#F3ECE0]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#A50034]'}`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'quality' && qualityIssueCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums ${
                        isActive ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {qualityIssueCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Sidebar Summary Card */}
          <div className="rounded-2xl bg-[#FAF7F0] border border-[#E6DDD0] p-3.5 space-y-2.5">
            <div className="text-[12px] font-bold text-[#2D2427]">빠른 요약</div>
            <div className="space-y-1.5 text-[12px] text-[#57534E] tabular-nums">
              <div className="flex justify-between">
                <span>표시 중인 행</span>
                <strong className="text-[#1A1416]">{filteredRows.length}건</strong>
              </div>
              <div className="flex justify-between">
                <span>전체 등록 행</span>
                <strong className="text-[#1A1416]">{rows.length}건</strong>
              </div>
              <div className="flex justify-between">
                <span>품질 점검 대상</span>
                <strong className="text-[#A50034]">{qualityIssueCount}건</strong>
              </div>
            </div>
            <p className="text-[11px] text-[#57534E] pt-1 border-t border-[#E6DDD0] leading-relaxed">
              {editMode
                ? '편집 모드에서는 셀을 클릭해 직접 수정하거나, 좌측 체크박스로 행을 선택해 복제/삭제할 수 있습니다.'
                : '테이블 행을 클릭하면 우측 인스펙터에서 상세 정보와 원클릭 복사를 이용할 수 있습니다.'}
            </p>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 space-y-5">
          {/* 4-Column Apple Bento KPI Cards */}
          <KpiCards filteredRows={filteredRows} totalRows={rows} />

          {/* Basic Editing Toolbar (visible when Edit Mode is ON) */}
          {editMode && (
            <EditToolbar
              selectedCount={selectedIds.length}
              canUndo={history.length > 0}
              canRedo={future.length > 0}
              onAddRow={handleAddRow}
              onDuplicateSelected={handleDuplicateSelected}
              onDeleteSelected={handleDeleteSelected}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onFindReplace={handleFindReplace}
              onResetOriginal={handleResetOriginal}
              savedAt={savedAt}
            />
          )}

          {activeNav === 'breakdown' && (
            <ProductBreakdownView rows={rows} onDrillDown={handleDrillDownGroup} />
          )}

          {activeNav === 'quality' && (
            <QualityAuditView rows={rows} onInspect={(item) => setInspectedItem(item)} />
          )}

          {activeNav === 'overview' && (
            <>
              {/* Multi-Select Filter Panel */}
              <section className="rounded-2xl bg-[#FFFDF9] border border-[#DFD4C3] p-4 space-y-3 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-[#1A1416]">
                    <Filter className="w-4 h-4 text-[#A50034]" />
                    <span>다중 조건 필터</span>
                    {hasActiveFilters && (
                      <span className="px-2 py-0.5 rounded-full bg-[#F3ECE0] text-[#A50034] text-[11px] font-bold tabular-nums">
                        {filteredRows.length}건 매칭
                      </span>
                    )}
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#A50034] hover:underline"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      필터 초기화
                    </button>
                  )}
                </div>

                {/* Row 1: Search + MultiSelectDropdowns */}
                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-4 h-4 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setPage(1);
                      }}
                      placeholder="제목, 모델코드, 콘텐츠ID, #태그 통합 검색..."
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] text-[13px] text-[#1A1416] placeholder-[#57534E]/75 focus:outline-none focus:border-[#A50034]"
                    />
                  </div>

                  <MultiSelectDropdown
                    label="제품군"
                    options={groupOptions}
                    counts={groupCounts}
                    selected={selectedGroups}
                    onChange={(next) => {
                      setSelectedGroups(next);
                      setSelectedSubs([]);
                      setPage(1);
                    }}
                    placeholder="전체 제품군"
                  />

                  <MultiSelectDropdown
                    label="세부제품"
                    options={subOptions}
                    counts={subCounts}
                    selected={selectedSubs}
                    onChange={(next) => {
                      setSelectedSubs(next);
                      setPage(1);
                    }}
                    placeholder="전체 세부제품"
                  />
                </div>

                {/* Row 2: Chip Multi-Select (Upload Year + Meta Status) */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 border-t border-[#E6DDD0]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11.5px] font-bold text-[#57534E] mr-1">업로드 연도</span>
                    {yearOptions.map((year) => {
                      const active = selectedYears.includes(year);
                      return (
                        <button
                          key={year}
                          type="button"
                          onClick={() => toggleChip(selectedYears, setSelectedYears, year)}
                          className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold tabular-nums transition-all ${
                            active
                              ? 'lg-gradient-bg text-white shadow-xs'
                              : 'bg-[#FAF7F0] border border-[#DFD4C3] text-[#2D2427] hover:bg-[#F3ECE0]'
                          }`}
                        >
                          {year}년
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11.5px] font-bold text-[#57534E] mr-1">메타 상태</span>
                    {META_CHIP_OPTIONS.map((status) => {
                      const active = selectedMetaStatuses.includes(status);
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() =>
                            toggleChip(selectedMetaStatuses, setSelectedMetaStatuses, status)
                          }
                          className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold transition-all ${
                            active
                              ? 'lg-gradient-bg text-white shadow-xs'
                              : 'bg-[#FAF7F0] border border-[#DFD4C3] text-[#2D2427] hover:bg-[#F3ECE0]'
                          }`}
                        >
                          {status}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 3: 제품군별 요약 (클릭 시 제품군 필터 토글) */}
                <div className="pt-2.5 border-t border-[#E6DDD0] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11.5px] font-bold text-[#57534E]">제품군별 요약</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F3ECE0] text-[#2D2427] text-[11px] font-semibold tabular-nums">
                        {groupSummaryList.length}개군 · {filteredWithoutGroup.length}건
                      </span>
                    </div>
                    {selectedGroups.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedGroups([]);
                          setSelectedSubs([]);
                          setPage(1);
                        }}
                        className="text-[11px] font-semibold text-[#A50034] hover:underline"
                      >
                        제품군 선택 해제 ({selectedGroups.length})
                      </button>
                    )}
                  </div>

                  {groupSummaryList.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {groupSummaryList.map(({ group, count, issueCount }) => {
                        const active = selectedGroups.includes(group);
                        return (
                          <button
                            key={group}
                            type="button"
                            title={
                              issueCount > 0
                                ? `${group}: 총 ${count}건 (메타 누락 ${issueCount}건)`
                                : `${group}: 총 ${count}건`
                            }
                            onClick={() => {
                              const next = active
                                ? selectedGroups.filter((g) => g !== group)
                                : [...selectedGroups, group];
                              setSelectedGroups(next);
                              setSelectedSubs([]);
                              setPage(1);
                            }}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold transition-all ${
                              active
                                ? 'lg-gradient-bg text-white shadow-xs'
                                : 'bg-[#FAF7F0] border border-[#DFD4C3] text-[#2D2427] hover:bg-[#F3ECE0]'
                            }`}
                          >
                            <span>{group}</span>
                            <span
                              className={`px-1.5 py-0.2 rounded-full text-[10.5px] font-bold tabular-nums ${
                                active
                                  ? 'bg-white/20 text-white'
                                  : 'bg-[#EFE6D8] text-[#A50034]'
                              }`}
                            >
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[12px] text-[#57534E]">
                      현재 필터 조건에 해당하는 제품군이 없습니다.
                    </p>
                  )}
                </div>
              </section>

              {/* Sortable & Paginated Data Table */}
              <section className="rounded-2xl bg-[#FFFDF9] border border-[#DFD4C3] overflow-hidden shadow-xs">
                {/* Table Top Action Bar with Always-Accessible + 행 추가 */}
                <div className="px-4 py-2.5 bg-[#FAF7F0] border-b border-[#E6DDD0] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[12.5px] font-bold text-[#1A1416]">
                    <span>콘텐츠 시트</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#F3ECE0] text-[#A50034] text-[11px] font-bold tabular-nums">
                      {filteredRows.length}건
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={openQuickAddRow}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl lg-gradient-bg text-white text-[12px] font-semibold shadow-xs hover:opacity-95 transition-opacity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    행 추가
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F3ECE0] border-b border-[#E6DDD0] text-[12px] font-bold text-[#2D2427] select-none">
                        {editMode && (
                          <th className="pl-4 pr-2 py-3 w-10">
                            <input
                              type="checkbox"
                              checked={allPageSelected}
                              onChange={toggleSelectAllPage}
                              className="w-4 h-4 accent-[#A50034] rounded cursor-pointer"
                              title="현재 페이지 전체 선택"
                            />
                          </th>
                        )}
                        <th
                          onClick={() => handleSort('콘텐츠ID')}
                          className="px-4 py-3 cursor-pointer hover:text-[#A50034] whitespace-nowrap"
                        >
                          <div className="inline-flex items-center gap-1">
                            <span>콘텐츠ID</span>
                            {renderSortIcon('콘텐츠ID')}
                          </div>
                        </th>
                        <th
                          onClick={() => handleSort('제품군')}
                          className="px-4 py-3 cursor-pointer hover:text-[#A50034] whitespace-nowrap"
                        >
                          <div className="inline-flex items-center gap-1">
                            <span>제품군 / 세부제품</span>
                            {renderSortIcon('제품군')}
                          </div>
                        </th>
                        <th
                          onClick={() => handleSort('제목')}
                          className="px-4 py-3 cursor-pointer hover:text-[#A50034]"
                        >
                          <div className="inline-flex items-center gap-1">
                            <span>제목 / 모델코드</span>
                            {renderSortIcon('제목')}
                          </div>
                        </th>
                        <th
                          onClick={() => handleSort('업로드일')}
                          className="px-4 py-3 cursor-pointer hover:text-[#A50034] whitespace-nowrap"
                        >
                          <div className="inline-flex items-center gap-1">
                            <span>업로드일</span>
                            {renderSortIcon('업로드일')}
                          </div>
                        </th>
                        <th
                          onClick={() => handleSort('길이_초')}
                          className="px-4 py-3 cursor-pointer hover:text-[#A50034] whitespace-nowrap text-right"
                        >
                          <div className="inline-flex items-center justify-end gap-1">
                            <span>재생시간</span>
                            {renderSortIcon('길이_초')}
                          </div>
                        </th>
                        <th className="px-4 py-3 whitespace-nowrap">태그</th>
                        <th className="px-4 py-3 whitespace-nowrap text-right">
                          {editMode ? '상세' : '영상'}
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#E6DDD0] text-[13px]">
                      {isAddingRow && newRowDraft && (
                        <tr className="bg-[#FAF7F0] border-b-2 border-[#A50034]/40">
                          {editMode && <td className="pl-4 pr-2 py-2.5 w-10" />}
                          <td className="px-3 py-2.5">
                            <input
                              type="text"
                              value={newRowDraft.콘텐츠ID}
                              onChange={(e) =>
                                setNewRowDraft({ ...newRowDraft, 콘텐츠ID: e.target.value })
                              }
                              placeholder="ID"
                              className="w-20 px-2 py-1.5 rounded-md bg-[#FFFDF9] border border-[#DFD4C3] font-mono-code text-[12px] text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                            />
                          </td>
                          <td className="px-3 py-2.5 space-y-1">
                            <select
                              value={newRowDraft.제품군}
                              onChange={(e) => {
                                const nextGroup = e.target.value;
                                const nextSubs = subsByGroup[nextGroup] || [];
                                const nextSub = nextSubs[0] || '';
                                setNewRowDraft({
                                  ...newRowDraft,
                                  제품군: nextGroup,
                                  세부제품: nextSub,
                                  세부제품코드: subCodeBySub[nextSub] || '',
                                });
                              }}
                              className="w-32 px-2 py-1 rounded-md bg-[#FFFDF9] border border-[#DFD4C3] text-[12px] font-semibold text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                            >
                              {groupOptions.map((g) => (
                                <option key={g} value={g}>
                                  {g}
                                </option>
                              ))}
                            </select>
                            <select
                              value={newRowDraft.세부제품}
                              onChange={(e) => {
                                const nextSub = e.target.value;
                                setNewRowDraft({
                                  ...newRowDraft,
                                  세부제품: nextSub,
                                  세부제품코드: subCodeBySub[nextSub] || '',
                                });
                              }}
                              className="w-32 px-2 py-1 rounded-md bg-[#FFFDF9] border border-[#DFD4C3] text-[11.5px] text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                            >
                              {(subsByGroup[newRowDraft.제품군] || subOptions).map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-2.5 space-y-1 min-w-[240px]">
                            <input
                              type="text"
                              autoFocus
                              value={newRowDraft.제목}
                              onChange={(e) =>
                                setNewRowDraft({ ...newRowDraft, 제목: e.target.value })
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleConfirmAddRow(e);
                                if (e.key === 'Escape') setIsAddingRow(false);
                              }}
                              placeholder="콘텐츠 제목을 입력하세요..."
                              className="w-full px-2.5 py-1 rounded-md bg-[#FFFDF9] border border-[#A50034]/60 text-[12.5px] font-semibold text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                            />
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                list="quick-add-model-list"
                                value={newRowDraft.모델코드}
                                onChange={(e) =>
                                  setNewRowDraft({ ...newRowDraft, 모델코드: e.target.value })
                                }
                                placeholder="모델코드 선택/입력"
                                className="w-36 px-2 py-1 rounded-md bg-[#FFFDF9] border border-[#DFD4C3] font-mono-code text-[11px] text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                              />
                              <datalist id="quick-add-model-list">
                                {(modelsByGroup[newRowDraft.제품군] || []).map((m) => (
                                  <option key={m} value={m} />
                                ))}
                              </datalist>
                              <input
                                type="url"
                                value={newRowDraft.URL}
                                onChange={(e) =>
                                  setNewRowDraft({ ...newRowDraft, URL: e.target.value })
                                }
                                placeholder="영상 URL (선택)"
                                className="flex-1 px-2 py-1 rounded-md bg-[#FFFDF9] border border-[#DFD4C3] font-mono-code text-[11px] text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                              />
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <input
                              type="date"
                              value={newRowDraft.업로드일}
                              onChange={(e) =>
                                setNewRowDraft({ ...newRowDraft, 업로드일: e.target.value })
                              }
                              className="w-32 px-2 py-1.5 rounded-md bg-[#FFFDF9] border border-[#DFD4C3] text-[12px] tabular-nums text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <input
                              type="number"
                              min="0"
                              value={newRowDraft.길이_초}
                              onChange={(e) =>
                                setNewRowDraft({ ...newRowDraft, 길이_초: e.target.value })
                              }
                              placeholder="초"
                              className="w-20 px-2 py-1.5 rounded-md bg-[#FFFDF9] border border-[#DFD4C3] text-[12px] text-right tabular-nums text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                            />
                          </td>
                          <td className="px-3 py-2.5">
                            <input
                              type="text"
                              value={newRowDraft.태그}
                              onChange={(e) =>
                                setNewRowDraft({ ...newRowDraft, 태그: e.target.value })
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleConfirmAddRow(e);
                              }}
                              placeholder="#태그1#태그2"
                              className="w-36 px-2 py-1.5 rounded-md bg-[#FFFDF9] border border-[#DFD4C3] text-[12px] text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={handleConfirmAddRow}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg lg-gradient-bg text-white text-[11.5px] font-semibold shadow-xs"
                                title="저장 (Enter)"
                              >
                                <Check className="w-3.5 h-3.5" />
                                저장
                              </button>
                              <button
                                type="button"
                                onClick={() => setIsAddingRow(false)}
                                className="p-1.5 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] text-[#57534E] hover:text-[#A50034]"
                                title="취소 (Esc)"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                      {paginatedRows.length === 0 && !isAddingRow ? (
                        <tr>
                          <td
                            colSpan={editMode ? 8 : 7}
                            className="px-4 py-12 text-center text-[#57534E]"
                          >
                            조건에 맞는 콘텐츠가 없습니다. 필터를 조정하거나 초기화해 보세요.
                          </td>
                        </tr>
                      ) : (
                        paginatedRows.map((row) => {
                          const tags = parseTags(row.태그);
                          const dur = formatDuration(row.길이_초);
                          const isSelected = inspectedItem?.id === row.id;
                          const isChecked = selectedIds.includes(row.id);

                          const renderInlineInput = (field, type = 'text', extraClass = '') => (
                            <input
                              type={type}
                              autoFocus
                              value={cellValue}
                              onChange={(e) => setCellValue(e.target.value)}
                              onBlur={commitCellEdit}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitCellEdit();
                                if (e.key === 'Escape') setEditingCell(null);
                              }}
                              onClick={(e) => e.stopPropagation()}
                              className={`w-full px-2 py-1 rounded bg-[#FFFDF9] border border-[#A50034] text-[12.5px] text-[#1A1416] focus:outline-none ${extraClass}`}
                            />
                          );

                          return (
                            <tr
                              key={row.id}
                              onClick={() => {
                                if (!editMode) setInspectedItem(row);
                              }}
                              className={`transition-colors ${
                                editMode ? '' : 'cursor-pointer'
                              } ${
                                isSelected || isChecked ? 'bg-[#F3ECE0]' : 'hover:bg-[#F3ECE0]/60'
                              }`}
                            >
                              {editMode && (
                                <td className="pl-4 pr-2 py-3 w-10">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={(e) => toggleSelectRow(e, row.id)}
                                    onClick={(e) => e.stopPropagation()}
                                    className="w-4 h-4 accent-[#A50034] rounded cursor-pointer"
                                  />
                                </td>
                              )}

                              {/* 콘텐츠ID */}
                              <td
                                onClick={(e) => startCellEdit(e, row, '콘텐츠ID')}
                                className={`px-4 py-3 font-mono-code text-[12px] text-[#57534E] tabular-nums whitespace-nowrap ${
                                  editMode ? 'cursor-text hover:bg-[#FAF7F0]' : ''
                                }`}
                              >
                                {editingCell?.id === row.id && editingCell.field === '콘텐츠ID'
                                  ? renderInlineInput('콘텐츠ID', 'text', 'w-20 font-mono-code')
                                  : row.콘텐츠ID}
                              </td>

                              {/* 제품군 / 세부제품 */}
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div
                                  onClick={(e) => startCellEdit(e, row, '제품군')}
                                  className={`font-semibold text-[#1A1416] ${
                                    editMode ? 'cursor-pointer hover:underline decoration-[#A50034]/40' : ''
                                  }`}
                                >
                                  {editingCell?.id === row.id && editingCell.field === '제품군' ? (
                                    <select
                                      autoFocus
                                      value={cellValue}
                                      onChange={(e) => {
                                        const nextGroup = e.target.value;
                                        const nextSubs = subsByGroup[nextGroup] || [];
                                        const nextSub = nextSubs[0] || row.세부제품;
                                        const nextRows = rows.map((r) =>
                                          r.id === row.id
                                            ? {
                                                ...r,
                                                제품군: nextGroup,
                                                세부제품: nextSub,
                                                세부제품코드: subCodeBySub[nextSub] || r.세부제품코드,
                                              }
                                            : r
                                        );
                                        commitRows(nextRows);
                                        setEditingCell(null);
                                      }}
                                      onBlur={() => setEditingCell(null)}
                                      onClick={(e) => e.stopPropagation()}
                                      className="w-28 px-1.5 py-1 rounded bg-[#FFFDF9] border border-[#A50034] text-[12px] text-[#1A1416] focus:outline-none"
                                    >
                                      {groupOptions.map((g) => (
                                        <option key={g} value={g}>
                                          {g}
                                        </option>
                                      ))}
                                    </select>
                                  ) : (
                                    row.제품군 || '-'
                                  )}
                                </div>
                                <div
                                  onClick={(e) => startCellEdit(e, row, '세부제품')}
                                  className={`text-[11.5px] text-[#57534E] ${
                                    editMode ? 'cursor-pointer hover:underline decoration-[#A50034]/40' : ''
                                  }`}
                                >
                                  {editingCell?.id === row.id && editingCell.field === '세부제품' ? (
                                    <select
                                      autoFocus
                                      value={cellValue}
                                      onChange={(e) => {
                                        const nextSub = e.target.value;
                                        const nextRows = rows.map((r) =>
                                          r.id === row.id
                                            ? {
                                                ...r,
                                                세부제품: nextSub,
                                                세부제품코드: subCodeBySub[nextSub] || r.세부제품코드,
                                              }
                                            : r
                                        );
                                        commitRows(nextRows);
                                        setEditingCell(null);
                                      }}
                                      onBlur={() => setEditingCell(null)}
                                      onClick={(e) => e.stopPropagation()}
                                      className="w-28 mt-0.5 px-1.5 py-1 rounded bg-[#FFFDF9] border border-[#A50034] text-[11.5px] text-[#1A1416] focus:outline-none"
                                    >
                                      {(subsByGroup[row.제품군] || subOptions).map((s) => (
                                        <option key={s} value={s}>
                                          {s}
                                        </option>
                                      ))}
                                    </select>
                                  ) : (
                                    <>
                                      {row.세부제품 || '-'}
                                      {row.세부제품코드 && (
                                        <span className="ml-1 font-mono-code text-[10.5px] text-[#57534E]/80">
                                          ({row.세부제품코드})
                                        </span>
                                      )}
                                    </>
                                  )}
                                </div>
                              </td>

                              {/* 제목 / 모델코드 */}
                              <td className="px-4 py-3 min-w-[240px] max-w-[360px]">
                                <div
                                  onClick={(e) => startCellEdit(e, row, '제목')}
                                  className={`font-semibold text-[#1A1416] truncate ${
                                    editMode ? 'cursor-text hover:underline decoration-[#A50034]/40' : ''
                                  }`}
                                  title={row.제목}
                                >
                                  {editingCell?.id === row.id && editingCell.field === '제목'
                                    ? renderInlineInput('제목')
                                    : row.제목}
                                </div>
                                <div
                                  onClick={(e) => startCellEdit(e, row, '모델코드')}
                                  className="mt-0.5 flex items-center gap-1.5 min-w-0"
                                >
                                  {editingCell?.id === row.id && editingCell.field === '모델코드' ? (
                                    renderInlineInput('모델코드', 'text', 'font-mono-code')
                                  ) : row.모델코드 ? (
                                    <span
                                      title={row.모델코드}
                                      className={`inline-block max-w-full truncate px-1.5 py-0.5 rounded bg-[#FAF7F0] border border-[#DFD4C3] font-mono-code text-[11px] text-[#A50034] font-semibold ${
                                        editMode ? 'cursor-text' : ''
                                      }`}
                                    >
                                      {row.모델코드}
                                    </span>
                                  ) : (
                                    editMode && (
                                      <span className="text-[11px] text-[#57534E]/60 cursor-text">
                                        + 모델코드 입력
                                      </span>
                                    )
                                  )}
                                </div>
                              </td>

                              {/* 업로드일 */}
                              <td
                                onClick={(e) => startCellEdit(e, row, '업로드일')}
                                className={`px-4 py-3 text-[#2D2427] tabular-nums whitespace-nowrap ${
                                  editMode ? 'cursor-text hover:bg-[#FAF7F0]' : ''
                                }`}
                              >
                                {editingCell?.id === row.id && editingCell.field === '업로드일'
                                  ? renderInlineInput('업로드일', 'date', 'w-32')
                                  : row.업로드일}
                              </td>

                              {/* 재생시간 */}
                              <td
                                onClick={(e) => startCellEdit(e, row, '길이_초')}
                                className={`px-4 py-3 text-right tabular-nums whitespace-nowrap ${
                                  editMode ? 'cursor-text hover:bg-[#FAF7F0]' : ''
                                }`}
                              >
                                {editingCell?.id === row.id && editingCell.field === '길이_초' ? (
                                  renderInlineInput('길이_초', 'number', 'w-20 text-right')
                                ) : dur && Number(row.길이_초) > 0 ? (
                                  <span className="font-medium text-[#1A1416]">{dur}</span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                                    누락
                                  </span>
                                )}
                              </td>

                              {/* 태그 */}
                              <td
                                onClick={(e) => startCellEdit(e, row, '태그')}
                                className={`px-4 py-3 whitespace-nowrap ${
                                  editMode ? 'cursor-text hover:bg-[#FAF7F0]' : ''
                                }`}
                              >
                                {editingCell?.id === row.id && editingCell.field === '태그' ? (
                                  renderInlineInput('태그', 'text', 'w-40')
                                ) : tags.length > 0 ? (
                                  <div className="flex items-center gap-1">
                                    {tags.slice(0, 2).map((t) => (
                                      <span
                                        key={t}
                                        className="px-2 py-0.5 rounded-full bg-[#FAF7F0] border border-[#E6DDD0] text-[11px] text-[#57534E]"
                                      >
                                        #{t}
                                      </span>
                                    ))}
                                    {tags.length > 2 && (
                                      <span className="text-[11px] text-[#57534E] font-semibold tabular-nums">
                                        +{tags.length - 2}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-[11.5px] text-amber-700 font-semibold">
                                    태그 없음
                                  </span>
                                )}
                              </td>

                              {/* 우측 액션 */}
                              <td
                                className="px-4 py-3 text-right whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {editMode ? (
                                  <button
                                    type="button"
                                    onClick={() => setInspectedItem(row)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#DFD4C3] text-[11.5px] font-semibold text-[#A50034] transition-colors"
                                  >
                                    <PanelRightOpen className="w-3 h-3" />
                                    편집
                                  </button>
                                ) : (
                                  row.URL && (
                                    <a
                                      href={row.URL}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#DFD4C3] text-[11.5px] font-semibold text-[#A50034] transition-colors"
                                    >
                                      재생 <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Footer */}
                <div className="px-4 py-3 bg-[#FAF7F0] border-t border-[#E6DDD0] flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#57534E] tabular-nums">
                  <div className="flex items-center gap-2">
                    <span>
                      총 <strong className="text-[#1A1416]">{filteredRows.length}</strong>건 중{' '}
                      <strong className="text-[#1A1416]">
                        {filteredRows.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
                        {Math.min(safePage * pageSize, filteredRows.length)}
                      </strong>
                      건 표시
                    </span>
                    <select
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setPage(1);
                      }}
                      className="ml-2 px-2 py-1 rounded-md bg-[#FFFDF9] border border-[#DFD4C3] text-[12px] text-[#1A1416] focus:outline-none focus:border-[#A50034]"
                    >
                      {[15, 30, 50, 100].map((size) => (
                        <option key={size} value={size}>
                          {size}개씩 보기
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="p-1.5 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] text-[#2D2427] hover:bg-[#F3ECE0] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-3 font-semibold text-[#1A1416]">
                      {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="p-1.5 rounded-lg bg-[#FFFDF9] border border-[#DFD4C3] text-[#2D2427] hover:bg-[#F3ECE0] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      {/* Right-Side Slide Inspector */}
      <SlideInspector
        item={inspectedItem}
        editMode={editMode}
        groupOptions={groupOptions}
        subsByGroup={subsByGroup}
        modelsByGroup={modelsByGroup}
        subCodeBySub={subCodeBySub}
        onClose={() => setInspectedItem(null)}
        onSelectTag={(tag) => {
          setSearchQuery(tag);
          setActiveNav('overview');
          setPage(1);
        }}
        onNavigate={handleNavigateInspector}
        onSaveItem={handleSaveItem}
        onDeleteItem={handleDeleteItem}
        hasPrev={inspectedIndex > 0}
        hasNext={inspectedIndex >= 0 && inspectedIndex < filteredRows.length - 1}
      />
    </div>
  );
}
