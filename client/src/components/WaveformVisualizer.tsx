import { useRef, useEffect } from "react";

interface Props {
  gForce: number;
  isSimulating: boolean;
  barCount?: number;
}

export function WaveformVisualizer({ gForce, isSimulating, barCount = 100 }: Props) {
  const barsRef = useRef<number[]>(new Array(barCount).fill(0));

  useEffect(() => {
    const newBars = [...barsRef.current.slice(1)];
    const normalized = Math.min(gForce / 10, 1);
    const jitter = isSimulating ? (Math.random() * 0.3 + normalized) : (normalized + Math.random() * 0.05);
    newBars.push(Math.min(jitter, 1));
    barsRef.current = newBars;
  }, [gForce, isSimulating]);

  const bars = barsRef.current;

  return (
    <div className="flex items-end gap-px h-20 w-full">
      {bars.map((val, i) => {
        const height = Math.max(2, val * 80);
        const isHigh = val > 0.5;
        const bgColor = isHigh ? "bg-crimson" : isSimulating ? "bg-yellow-400/60" : "bg-cyan/40";
        return (
          <div
            key={i}
            className={`waveform-bar flex-1 rounded-t-sm ${bgColor}`}
            style={{ height: `${height}px` }}
          />
        );
      })}
    </div>
  );
}
