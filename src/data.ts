import { AppState, DailyRecord, DashboardWidget, MetricConfig } from "./types";
import { dateKey, daysInMonth } from "./utils";

export const storageKey = "cpt-dashboard-state-v1";

export const defaultMetrics: MetricConfig[] = [
  { key: "amount", name: "成交金额", unit: "元", color: "#365f91", heatmap: true, defaultChart: "line" },
  { key: "leads", name: "线索量", unit: "条", color: "#2f7d74", heatmap: false, defaultChart: "bar" },
  { key: "cost", name: "投放成本", unit: "元", color: "#b76e2b", heatmap: false, defaultChart: "line" },
  { key: "conversion", name: "转化率", unit: "%", color: "#6f5aa8", heatmap: false, defaultChart: "bar" }
];

export const defaultWidgets: DashboardWidget[] = [
  { id: "metric-summary", title: "核心指标", type: "metric", metricKey: "amount" },
  { id: "trend-line", title: "月度趋势", type: "line", metricKey: "amount" },
  { id: "daily-bar", title: "日数据对比", type: "bar", metricKey: "leads" },
  { id: "flow-sankey", title: "流量路径示例", type: "sankey", metricKey: "amount" },
  { id: "yoy-analysis", title: "同比分析", type: "analysis", metricKey: "amount" },
  { id: "ranking", title: "日期排行", type: "ranking", metricKey: "amount" }
];

export const defaultUiText = {
  mainTitle: "用户使用场景分析",
  calendarTitle: "数据日历",
  filterTitle: "筛选与数据配置",
  editorTitle: "数据编辑表",
  dashboardTitle: "数据看板",
  calendarFont: "system",
  showCalendarComparisons: true
};

export const defaultTags = [
  { id: "key-node", label: "重要节点", color: "#1f6ed4", textColor: "#ffffff" },
  { id: "external-info", label: "外部信息", color: "#c76f12", textColor: "#ffffff" },
  { id: "key-action", label: "重要操作", color: "#6f46df", textColor: "#ffffff" },
  { id: "risk-note", label: "风险提示", color: "#9a4b5b", textColor: "#ffffff" }
];

export function createDemoRecords(): DailyRecord[] {
  const records: DailyRecord[] = [];
  const seedMonths = [
    { year: 2025, month: 7, factor: 0.74 },
    { year: 2026, month: 6, factor: 0.82 },
    { year: 2026, month: 7, factor: 1 }
  ];

  seedMonths.forEach(({ year, month, factor }) => {
    for (let day = 1; day <= daysInMonth(year, month); day += 1) {
      const current = new Date(year, month - 1, day);
      const dow = current.getDay();
      if (dow === 0 || dow === 6) continue;

      const wave = 1 + Math.sin(day / 3) * 0.18 + Math.cos(day / 5) * 0.12;
      const fridayBoost = dow === 5 ? 1.16 : 1;
      const amount = Math.round((6200 + day * 230) * wave * fridayBoost * factor);
      const leads = Math.round((58 + day * 2.2) * wave * factor);
      const cost = Math.round(amount * (0.32 + (dow === 1 ? 0.04 : 0)));
      const conversion = Number(Math.min(18, (leads / Math.max(cost / 120, 1)) * 100).toFixed(1));

      records.push({
        date: dateKey(year, month, day),
        metrics: { amount, leads, cost, conversion },
        note: "",
        tags: []
      });
    }
  });

  return records;
}

export const defaultState: AppState = {
  records: createDemoRecords(),
  metrics: defaultMetrics,
  widgets: defaultWidgets,
  uiText: defaultUiText,
  tags: defaultTags
};

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as AppState;
    if (!Array.isArray(parsed.records) || !Array.isArray(parsed.metrics)) return defaultState;
    const records = parsed.records.map((record) => ({
      ...record,
      note: record.note === "重点投放日" ? "" : record.note,
      tags: (record.tags ?? []).filter((tagId) => tagId !== "legacy-note")
    }));
    return {
      ...defaultState,
      ...parsed,
      records,
      uiText: { ...defaultUiText, ...(parsed.uiText ?? {}), mainTitle: "用户使用场景分析" },
      tags: Array.isArray(parsed.tags) ? parsed.tags : defaultTags
    };
  } catch {
    return defaultState;
  }
}

export function saveState(state: AppState) {
  localStorage.setItem(storageKey, JSON.stringify(state));
}
