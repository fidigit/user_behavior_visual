import { Download, RotateCcw, Upload } from "lucide-react";
import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { CalendarHeatmap } from "./components/CalendarHeatmap";
import { DashboardGrid } from "./components/DashboardGrid";
import { DataEditor } from "./components/DataEditor";
import { DateDetailModal } from "./components/DateDetailModal";
import { EditableTitle } from "./components/EditableTitle";
import { defaultState, loadState, saveState } from "./data";
import { AppState, DailyRecord } from "./types";
import { dateKey, daysInMonth, formatNumber, monthRecords, monthTotal, recordsByDate } from "./utils";

const current = new Date(2026, 6, 1);

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [year, setYear] = useState(current.getFullYear());
  const [month, setMonth] = useState(current.getMonth() + 1);
  const [metricKey, setMetricKey] = useState("amount");
  const [selectedDate, setSelectedDate] = useState(dateKey(current.getFullYear(), current.getMonth() + 1, 1));
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailOrigin, setDetailOrigin] = useState({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const [newTagLabel, setNewTagLabel] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    document.title = state.uiText.mainTitle || "用户使用场景分析";
  }, [state.uiText.mainTitle]);

  useEffect(() => {
    if (!detailOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDetailOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [detailOpen]);

  const activeMetric = state.metrics.find((metric) => metric.key === metricKey) ?? state.metrics[0];
  const visibleRecords = useMemo(() => monthRecords(state.records, year, month), [state.records, year, month]);
  const dateMap = useMemo(() => recordsByDate(state.records), [state.records]);
  const selectedRecord = dateMap.get(selectedDate);
  const monthValue = monthTotal(state.records, year, month, metricKey);
  const activeDays = visibleRecords.filter((record) => (record.metrics[metricKey] ?? 0) > 0).length;
  const avgValue = activeDays ? monthValue / activeDays : 0;

  function upsertRecord(next: DailyRecord) {
    setState((previous) => {
      const exists = previous.records.some((record) => record.date === next.date);
      const records = exists
        ? previous.records.map((record) => (record.date === next.date ? next : record))
        : [...previous.records, next];
      return { ...previous, records };
    });
  }

  function patchMetric(date: string, key: string, value: number) {
    const existing = dateMap.get(date);
    upsertRecord({
      date,
      metrics: { ...(existing?.metrics ?? {}), [key]: value },
      note: existing?.note ?? ""
    });
  }

  function updateNote(date: string, note: string) {
    const existing = dateMap.get(date);
    upsertRecord({
      date,
      metrics: existing?.metrics ?? {},
      note
    });
  }

  function toggleTag(date: string, tagId: string) {
    const existing = dateMap.get(date);
    const currentTags = existing?.tags ?? [];
    const nextTags = currentTags.includes(tagId) ? currentTags.filter((id) => id !== tagId) : [...currentTags, tagId];
    upsertRecord({
      date,
      metrics: existing?.metrics ?? {},
      note: existing?.note ?? "",
      tags: nextTags
    });
  }

  function addTag() {
    const label = newTagLabel.trim();
    if (!label) return;
    const palette = ["#315f8f", "#2f7d74", "#a7621b", "#6d4bc2", "#8d3f52", "#52606d"];
    const tag = {
      id: `tag-${Date.now()}`,
      label,
      color: palette[state.tags.length % palette.length],
      textColor: "#ffffff"
    };
    setState((previous) => ({ ...previous, tags: [...previous.tags, tag] }));
    setNewTagLabel("");
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `cpt-dashboard-${year}-${String(month).padStart(2, "0")}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (Array.isArray(parsed.records) && Array.isArray(parsed.metrics)) {
          setState({ ...defaultState, ...parsed });
        }
      } catch {
        alert("JSON 文件无法解析，请检查格式。");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  }

  function resetDemo() {
    setState(defaultState);
  }

  function updateUiText<K extends keyof AppState["uiText"]>(key: K, value: AppState["uiText"][K]) {
    setState((previous) => ({ ...previous, uiText: { ...previous.uiText, [key]: value } }));
  }

  const years = [2024, 2025, 2026, 2027, 2028];
  const calendarFonts = [
    { value: "system", label: "系统黑体" },
    { value: "noto", label: "思源黑体 / Noto Sans SC" },
    { value: "alibaba", label: "阿里巴巴普惠体" },
    { value: "harmony", label: "HarmonyOS Sans" },
    { value: "din", label: "DIN 数字风" },
    { value: "kaiti", label: "霞鹜文楷 / 楷体" }
  ];

  return (
    <main className="min-h-screen bg-[#f5f7fa] text-slate-900">
      <div className="mx-auto w-[min(1460px,calc(100%-64px))] py-9 max-lg:w-[min(100%-28px,760px)]">
        <header className="flex items-start justify-between gap-6 max-lg:block">
          <div>
            <EditableTitle
              value={state.uiText.mainTitle}
              onChange={(value) => updateUiText("mainTitle", value)}
              className="text-[34px] font-extrabold leading-tight max-lg:text-[28px]"
              fallback="CPT 数据表现可编辑看板"
            />
            <p className="mt-2 text-sm font-semibold text-slate-500">
              保持原页面布局；支持月份筛选、日期编辑、同比分析和可配置可视化看板
            </p>
          </div>
          <div className="grid h-10 min-w-[260px] place-items-center rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-500 max-lg:mt-4">
            记录时间：2026-06-26
          </div>
        </header>

        <div className="my-6 flex flex-wrap gap-x-12 gap-y-4 text-xs font-bold text-slate-700">
          {state.metrics.map((metric) => (
            <span key={metric.key} className="inline-flex items-center gap-2">
              <span className="h-4 w-4 rounded-sm" style={{ background: metric.color }} />
              {metric.name}
            </span>
          ))}
          <span className="inline-flex items-center gap-2">
            <span className="h-4 w-4 rounded-sm bg-slate-300" />
            无数据 / 周末
          </span>
        </div>

        <section className="grid grid-cols-[7fr_3fr] items-start gap-6 max-xl:grid-cols-1">
          <div>
            <div className="flex items-end justify-between gap-4 max-sm:block">
              <div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-xl font-extrabold">{year}年{month}月</span>
                  <EditableTitle
                    value={state.uiText.calendarTitle}
                    onChange={(value) => updateUiText("calendarTitle", value)}
                    className="text-xl font-extrabold"
                    fallback="数据日历"
                  />
                </div>
                <p className="mt-1 text-xs font-bold text-slate-500">
                  点击日期编辑数据；颜色按“{activeMetric.name}”数值自动渐变。
                </p>
              </div>
              <div className="text-right text-xs font-bold text-slate-500 max-sm:mt-3 max-sm:text-left">
                本月合计 <span className="text-base text-slate-900">{formatNumber(monthValue, activeMetric.unit)}</span>
              </div>
            </div>
            <CalendarHeatmap
              year={year}
              month={month}
              metric={activeMetric}
              records={state.records}
              tags={state.tags}
              selectedDate={selectedDate}
              onSelectDate={(date, origin) => {
                setSelectedDate(date);
                if (origin) setDetailOrigin(origin);
                setDetailOpen(true);
              }}
              fontKey={state.uiText.calendarFont}
              showComparisons={state.uiText.showCalendarComparisons}
            />
          </div>

          <aside className="rounded-md border border-slate-200 bg-white p-6 shadow-sm">
            <EditableTitle
              value={state.uiText.filterTitle}
              onChange={(value) => updateUiText("filterTitle", value)}
              className="text-xl font-extrabold"
              fallback="筛选与数据配置"
            />
            <div className="mt-5 grid grid-cols-2 gap-3">
              <label className="control-label">
                年份
                <select className="select-input" value={year} onChange={(event) => setYear(Number(event.target.value))}>
                  {years.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label className="control-label">
                月份
                <select className="select-input" value={month} onChange={(event) => setMonth(Number(event.target.value))}>
                  {Array.from({ length: 12 }, (_, index) => index + 1).map((item) => (
                    <option key={item} value={item}>{item}月</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="control-label mt-4">
              日历指标
              <select className="select-input" value={metricKey} onChange={(event) => setMetricKey(event.target.value)}>
                {state.metrics.map((metric) => <option key={metric.key} value={metric.key}>{metric.name}</option>)}
              </select>
            </label>

            <label className="control-label mt-4">
              日历字体
              <select
                className="select-input"
                value={state.uiText.calendarFont}
                onChange={(event) => updateUiText("calendarFont", event.target.value)}
              >
                {calendarFonts.map((font) => <option key={font.value} value={font.value}>{font.label}</option>)}
              </select>
            </label>

            <label className="mt-4 flex items-center justify-between gap-4 rounded-md border border-slate-200 bg-slate-50 p-3">
              <span>
                <span className="block text-xs font-extrabold text-slate-600">显示同比数据</span>
                <span className="mt-1 block text-[11px] font-bold text-slate-400">控制日历格中的日/周/月同比</span>
              </span>
              <input
                className="toggle-input"
                type="checkbox"
                checked={state.uiText.showCalendarComparisons}
                onChange={(event) => updateUiText("showCalendarComparisons", event.target.checked)}
              />
            </label>

            <div className="mt-5 rounded-md border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>低值</span>
                <span>高值</span>
              </div>
              <div
                className="mt-2 h-4 rounded"
                style={{ background: `linear-gradient(90deg, rgba(40,120,255,.12), ${activeMetric.color})` }}
              />
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="text-xs font-bold text-slate-400">活跃天数</div>
                  <div className="mt-1 text-xl font-extrabold">{activeDays}</div>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-400">日均</div>
                  <div className="mt-1 text-xl font-extrabold">{formatNumber(avgValue, activeMetric.unit)}</div>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-400">本月天数</div>
                  <div className="mt-1 text-xl font-extrabold">{daysInMonth(year, month)}</div>
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-md border border-blue-100 bg-blue-50 p-4">
              <div className="text-sm font-extrabold text-blue-700">当前日期：{selectedDate}</div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {state.metrics.map((metric) => (
                  <label key={metric.key} className="text-xs font-bold text-slate-500">
                    {metric.name}
                    <input
                      className="number-input"
                      type="number"
                      value={selectedRecord?.metrics[metric.key] ?? ""}
                      onChange={(event) => patchMetric(selectedDate, metric.key, Number(event.target.value))}
                    />
                  </label>
                ))}
              </div>
              <label className="mt-3 block text-xs font-bold text-slate-500">
                备注
                <input
                  className="number-input"
                  value={selectedRecord?.note ?? ""}
                  onChange={(event) => updateNote(selectedDate, event.target.value)}
                  placeholder="可选"
                />
              </label>
            </div>

            <div className="mt-5 rounded-md border border-slate-200 bg-white p-4">
              <div className="text-sm font-extrabold text-slate-700">单元格标签配置</div>
              <p className="mt-1 text-[11px] font-semibold text-slate-400">为当前日期选择多个标签，标签会显示在日历单元格底部。</p>
              <div className="mt-3 grid gap-2">
                {state.tags.map((tag) => {
                  const active = selectedRecord?.tags?.includes(tag.id) ?? false;
                  return (
                    <button
                      key={tag.id}
                      className={`tag-config-button ${active ? "is-active" : ""}`}
                      onClick={() => toggleTag(selectedDate, tag.id)}
                      type="button"
                    >
                      <span className="h-3 w-3 rounded-full" style={{ background: tag.color }} />
                      <span>{tag.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  className="number-input"
                  value={newTagLabel}
                  onChange={(event) => setNewTagLabel(event.target.value)}
                  placeholder="新增标签名称"
                />
                <button className="add-tag-button" type="button" onClick={addTag}>添加</button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3">
              <button className="action-button" onClick={handleExport}><Download size={15} />导出</button>
              <button className="action-button" onClick={() => fileRef.current?.click()}><Upload size={15} />导入</button>
              <button className="action-button" onClick={resetDemo}><RotateCcw size={15} />重置</button>
            </div>
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleImport} />
          </aside>
        </section>

        <DataEditor
          year={year}
          month={month}
          records={state.records}
          metrics={state.metrics}
          title={state.uiText.editorTitle}
          onTitleChange={(value) => updateUiText("editorTitle", value)}
          onPatchMetric={patchMetric}
          onUpdateNote={updateNote}
        />

        <DashboardGrid
          year={year}
          month={month}
          state={state}
          metricKey={metricKey}
          title={state.uiText.dashboardTitle}
          onTitleChange={(value) => updateUiText("dashboardTitle", value)}
          onChangeWidget={(widgetId, next) => {
            setState((previous) => ({
              ...previous,
              widgets: previous.widgets.map((widget) => (widget.id === widgetId ? { ...widget, ...next } : widget))
            }));
          }}
        />

        {detailOpen ? (
          <DateDetailModal
            date={selectedDate}
            record={dateMap.get(selectedDate)}
            metrics={state.metrics}
            records={state.records}
            tags={state.tags}
            origin={detailOrigin}
            onClose={() => setDetailOpen(false)}
          />
        ) : null}
      </div>
    </main>
  );
}
