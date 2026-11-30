"use client";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { ResponsiveContainer } from "recharts";

/** Recharts mounts only after its panel has measurable dimensions, including tabs. */
export default function MeasuredChart(props: ComponentProps<typeof ResponsiveContainer>) {
  const element = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const node = element.current;
    if (!node) return;
    const observer = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      setSize(previous => previous.width === width && previous.height === height ? previous : { width, height });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={element} style={{ width: typeof props.width === "number" ? props.width : "100%", height: typeof props.height === "number" ? props.height : "100%", minWidth: 0 }}>
    {size.width > 0 && size.height > 0 && <ResponsiveContainer {...props} width={size.width} height={size.height} />}
  </div>;
}
