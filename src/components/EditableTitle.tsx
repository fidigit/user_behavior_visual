type Props = {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  fallback?: string;
};

export function EditableTitle({ value, onChange, className = "", fallback = "未命名标题" }: Props) {
  return (
    <input
      className={`editable-title ${className}`}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onBlur={(event) => {
        if (!event.target.value.trim()) onChange(fallback);
      }}
      aria-label="可编辑标题"
    />
  );
}
