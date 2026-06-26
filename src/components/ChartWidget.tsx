import ReactECharts from "echarts-for-react";
import { DailyRecord, DashboardWidget, MetricConfig } from "../types";
import { comparisonText, dateKey, daysInMonth, formatNumber, getComparisons, monthRecords, monthTotal, recordsByDate } from "../utils";

type Props = {
  widget: DashboardWidget;
  year: number;
  month: number;
  records: DailyRecord[];
  metrics: MetricConfig[];
  fallbackMetricKey: string;
};

export function ChartWidget({ widget, year, month, records, metrics, fallbackMetricKey }: Props) {
  const metricKey = widget.metricKey ?? fallbackMetricKey;
  const metric = metrics.find((item) => item.key === metricKey) ?? metrics[0];
  const days = Array.from({ length: daysInMonth(year, month) }, (_, index) => index + 1);
  const map = recordsByDate(records);
  const series = days.map((day) => map.get(dateKey(year, month, day))?.metrics[metric.key] ?? 0);
  const monthValue = monthTotal(records, year, month, metric.key);

  if (widget.type === "metric") {
    const monthItems = monthRecords(records, year, month)
      .map((record) => record.metrics[metric.key] ?? 0)
      .filter((value) => value > 0);
    const max = monthItems.length ? Math.max(...monthItems) : 0;
    const min = monthItems.length ? Math.min(...monthItems) : 0;
    const avg = monthItems.length ? monthValue / monthItems.length : 0;
    return (
      <div className="grid min-h-[280px] grid-cols-2 gap-4 max-sm:grid-cols-1">
        <MetricTile label="本月合计" value={formatNumber(monthValue, metric.unit)} color={metric.color} />
        <MetricTile label="日均表现" value={formatNumber(avg, metric.unit)} color="#101828" />
        <MetricTile label="单日峰值" value={formatNumber(max, metric.unit)} color="#fb6a2a" />
        <MetricTile label="单日低值" value={formatNumber(min, metric.unit)} color="#667085" />
      </div>
    );
  }

  if (widget.type === "analysis") {
    const selectedDate = dateKey(year, month, Math.min(new Date().getDate(), daysInMonth(year, month)));
    const comparisons = getComparisons(records, selectedDate, metric.key);
    const previousMonth = month === 1 ? 12 : month - 1;
    const previousYear = month === 1 ? year - 1 : year;
    const previousMonthTotal = monthTotal(records, previousYear, previousMonth, metric.key);
    const mom = previousMonthTotal ? ((monthValue - previousMonthTotal) / previousMonthTotal) * 100 : undefined;
    return (
      <div className="grid min-h-[280px] gap-4">
        <MetricTile label="当前月合计" value={formatNumber(monthValue, metric.unit)} color={metric.color} />
        <div className="grid grid-cols-4 gap-3 max-sm:grid-cols-2">
          <AnalysisTile label="日同比" value={comparisonText(comparisons.dayYoY)} />
          <AnalysisTile label="周同比" value={comparisonText(comparisons.weekYoY)} />
          <AnalysisTile label="月同比" value={comparisonText(comparisons.monthYoY)} />
          <AnalysisTile label="月环比" value={comparisonText(mom)} />
        </div>
        <p className="rounded-md bg-slate-50 p-4 text-sm font-semibold leading-7 text-slate-600">
          当前模块使用 {metric.name} 作为分析指标。若上年同期或上月缺少数据，对比值会显示为 --，看板仍保持可用。
        </p>
      </div>
    );
  }

  if (widget.type === "ranking") {
    const ranking = monthRecords(records, year, month)
      .map((record) => ({ date: record.date, value: record.metrics[metric.key] ?? 0 }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
    return (
      <div className="min-h-[280px] space-y-3">
        {ranking.map((item, index) => (
          <div key={item.date} className="flex items-center gap-3 rounded-md bg-slate-50 p-3">
            <div className="grid h-7 w-7 place-items-center rounded bg-white text-xs font-extrabold text-slate-500">{index + 1}</div>
            <div className="flex-1">
              <div className="text-sm font-extrabold text-slate-700">{item.date}</div>
              <div className="mt-1 h-2 rounded bg-slate-200">
                <div className="h-2 rounded" style={{ width: `${Math.max(6, (item.value / Math.max(ranking[0]?.value ?? 1, 1)) * 100)}%`, background: metric.color }} />
              </div>
            </div>
            <div className="text-sm font-extrabold text-slate-900">{formatNumber(item.value, metric.unit)}</div>
          </div>
        ))}
      </div>
    );
  }

  if (widget.type === "sankey") {
    return <ReactECharts className="h-[300px]" option={sankeyOption(monthValue, metric)} notMerge lazyUpdate />;
  }

  const option = widget.type === "bar" ? barOption(days, series, metric) : lineOption(days, series, metric);
  return <ReactECharts className="h-[300px]" option={option} notMerge lazyUpdate />;
}

function MetricTile({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
      <div className="text-xs font-extrabold text-slate-400">{label}</div>
      <div className="mt-3 text-3xl font-extrabold" style={{ color }}>{value}</div>
    </div>
  );
}

function AnalysisTile({ label, value }: { label: string; value: string }) {
  const positive = value.startsWith("+");
  const negative = value.startsWith("-");
  return (
    <div className="rounded-md border border-slate-200 bg-white p-4 text-center">
      <div className="text-xs font-extrabold text-slate-400">{label}</div>
      <div className={`mt-2 text-xl font-extrabold ${positive ? "text-emerald-600" : negative ? "text-orange-600" : "text-slate-700"}`}>{value}</div>
    </div>
  );
}

function baseGrid() {
  return {
    grid: { left: 42, right: 18, top: 34, bottom: 36 },
    tooltip: { trigger: "axis" },
    xAxis: { type: "category", axisTick: { show: false }, axisLine: { lineStyle: { color: "#d0d5dd" } } },
    yAxis: { type: "value", splitLine: { lineStyle: { color: "#eef2f6" } }, axisLine: { show: false } }
  };
}

function lineOption(days: number[], series: number[], metric: MetricConfig) {
  return {
    ...baseGrid(),
    color: [metric.color],
    xAxis: { ...baseGrid().xAxis, data: days.map((day) => `${day}日`) },
    series: [
      {
        name: metric.name,
        type: "line",
        smooth: true,
        symbolSize: 6,
        areaStyle: { opacity: 0.12 },
        data: series
      }
    ]
  };
}

function barOption(days: number[], series: number[], metric: MetricConfig) {
  return {
    ...baseGrid(),
    color: [metric.color],
    xAxis: { ...baseGrid().xAxis, data: days.map((day) => `${day}日`) },
    series: [
      {
        name: metric.name,
        type: "bar",
        barMaxWidth: 18,
        itemStyle: { borderRadius: [4, 4, 0, 0] },
        data: series
      }
    ]
  };
}

function sankeyOption(total: number, metric: MetricConfig) {
  const base = Math.max(total, 100);
  return {
    tooltip: { trigger: "item", triggerOn: "mousemove" },
    color: ["#2878ff", "#18a999", "#fb6a2a", "#8793a0", "#8b5cf6"],
    series: [
      {
        type: "sankey",
        emphasis: { focus: "adjacency" },
        nodeAlign: "justify",
        data: [
          { name: "自然流量" },
          { name: "付费投放" },
          { name: "品牌搜索" },
          { name: "有效访问" },
          { name: "咨询线索" },
          { name: "成交转化" }
        ],
        links: [
          { source: "自然流量", target: "有效访问", value: Math.round(base * 0.28) },
          { source: "付费投放", target: "有效访问", value: Math.round(base * 0.44) },
          { source: "品牌搜索", target: "有效访问", value: Math.round(base * 0.18) },
          { source: "有效访问", target: "咨询线索", value: Math.round(base * 0.36) },
          { source: "咨询线索", target: "成交转化", value: Math.round(base * 0.18) }
        ],
        label: { color: "#344054", fontWeight: 700 },
        lineStyle: { color: "gradient", curveness: 0.5 },
        name: metric.name
      }
    ]
  };
}
