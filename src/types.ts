export type ChartType = "metric" | "line" | "bar" | "sankey" | "analysis" | "ranking";

export type MetricConfig = {
  key: string;
  name: string;
  unit: string;
  color: string;
  heatmap: boolean;
  defaultChart: ChartType;
};

export type DailyRecord = {
  date: string;
  metrics: Record<string, number>;
  note?: string;
  tags?: string[];
};

export type TagConfig = {
  id: string;
  label: string;
  color: string;
  textColor?: string;
};

export type DashboardWidget = {
  id: string;
  title: string;
  type: ChartType;
  metricKey?: string;
};

export type UiTextConfig = {
  mainTitle: string;
  calendarTitle: string;
  filterTitle: string;
  editorTitle: string;
  dashboardTitle: string;
  calendarFont: string;
  showCalendarComparisons: boolean;
};

export type AppState = {
  records: DailyRecord[];
  metrics: MetricConfig[];
  widgets: DashboardWidget[];
  uiText: UiTextConfig;
  tags: TagConfig[];
};

export type Comparison = {
  dayYoY?: number;
  weekYoY?: number;
  monthYoY?: number;
};
