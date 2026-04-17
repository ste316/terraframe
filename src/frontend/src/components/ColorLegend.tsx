import { LAYERS } from "../lib/layerConfig";
import type { ActiveLayer } from "../types/globe";

interface ColorLegendProps {
  activeLayers: ActiveLayer[];
}

export function ColorLegend({ activeLayers }: ColorLegendProps) {
  const primaryLayerId = activeLayers[0]?.id;
  if (!primaryLayerId) return null;

  const layer = LAYERS.find((l) => l.id === primaryLayerId);
  if (!layer) return null;

  const gradientStyle = `linear-gradient(to right, ${layer.gradientColors.join(", ")})`;

  return (
    <div
      className="fixed bottom-28 right-4 z-40 glass-panel px-4 py-3"
      style={{ minWidth: 180 }}
      data-ocid="legend.panel"
    >
      <p
        className="text-[11px] font-semibold tracking-widest mb-1.5"
        style={{ color: "#AAB4C3" }}
      >
        {layer.label.toUpperCase()}
      </p>
      <div
        className="h-2.5 rounded-full mb-1"
        style={{ background: gradientStyle }}
      />
      <div className="flex justify-between">
        <span className="text-[11px] font-mono" style={{ color: "#AAB4C3" }}>
          {layer.minLabel}
        </span>
        <span className="text-[11px] font-mono" style={{ color: "#AAB4C3" }}>
          {layer.maxLabel}
        </span>
      </div>
      {activeLayers.length > 1 && (
        <p className="text-[10px] mt-1.5" style={{ color: "#4A5568" }}>
          +{activeLayers.length - 1} more layer
          {activeLayers.length > 2 ? "s" : ""}
        </p>
      )}
    </div>
  );
}
