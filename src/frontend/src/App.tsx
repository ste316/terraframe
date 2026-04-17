import { Toaster } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { ColorLegend } from "./components/ColorLegend";
import { FeatureDetailsPanel } from "./components/FeatureDetailsPanel";
import { LayerToolbar } from "./components/LayerToolbar";
import { NewPinDialog } from "./components/NewPinDialog";
import { OverlaysPanel } from "./components/OverlaysPanel";
import { PinManagerPanel } from "./components/PinManagerPanel";
import { TopBar } from "./components/TopBar";
import { GlobeScene } from "./components/globe/GlobeScene";

import type { Pin } from "./backend.d";
import {
  useCreatePin,
  useDeletePin,
  useListPins,
  useUpdatePin,
} from "./hooks/useQueries";
import type { ActiveLayer, ToolMode } from "./types/globe";

const queryClient = new QueryClient();

function GlobeApp() {
  const [activeLayers, setActiveLayers] = useState<ActiveLayer[]>([]);
  const [mode, setMode] = useState<ToolMode>("globe");
  const [selectedPin, setSelectedPin] = useState<Pin | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [pendingPin, setPendingPin] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  const { data: pins = [] } = useListPins();
  const createPin = useCreatePin();
  const updatePin = useUpdatePin();
  const deletePin = useDeletePin();

  const handlePinClick = useCallback((pin: Pin) => {
    setSelectedPin(pin);
    setDetailsOpen(true);
  }, []);

  const handleGlobeClick = useCallback(
    (lat: number, lng: number) => {
      if (mode !== "pin") return;
      setPendingPin({ lat, lng });
    },
    [mode],
  );

  const handleDropPin = useCallback(
    (title: string, description: string) => {
      if (!pendingPin) return;
      createPin.mutate(
        {
          latitude: pendingPin.lat,
          longitude: pendingPin.lng,
          title,
          description,
        },
        {
          onSuccess: () => toast.success("Pin dropped!"),
          onError: () => toast.error("Failed to create pin"),
        },
      );
      setPendingPin(null);
      setMode("globe");
    },
    [pendingPin, createPin],
  );

  const handleUpdatePin = useCallback(
    (id: bigint, title: string, description: string) => {
      if (!selectedPin) return;
      updatePin.mutate(
        {
          id,
          input: {
            latitude: selectedPin.latitude,
            longitude: selectedPin.longitude,
            title,
            description,
          },
        },
        {
          onSuccess: () => toast.success("Pin updated!"),
          onError: () => toast.error("Failed to update pin"),
        },
      );
    },
    [selectedPin, updatePin],
  );

  const handleDeletePin = useCallback(
    (id: bigint) => {
      deletePin.mutate(id, {
        onSuccess: () => {
          toast.success("Pin deleted");
          if (selectedPin?.id === id) {
            setSelectedPin(null);
            setDetailsOpen(false);
          }
        },
        onError: () => toast.error("Failed to delete pin"),
      });
    },
    [selectedPin, deletePin],
  );

  const handleModeChange = useCallback((newMode: ToolMode) => {
    setMode(newMode);
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden star-bg">
      {/* Globe canvas fills everything */}
      <div
        className="absolute inset-0"
        style={{ cursor: mode === "pin" ? "crosshair" : "default" }}
      >
        <GlobeScene
          activeLayers={activeLayers}
          pins={pins}
          selectedPin={selectedPin}
          mode={mode}
          onPinClick={handlePinClick}
          onDropPin={handleGlobeClick}
        />
      </div>

      {/* Top bar */}
      <TopBar />

      {/* Left sidepanels — scrollable column so both panels are always visible */}
      <div
        className="fixed left-4 top-[72px] z-40 flex flex-col gap-3 overflow-y-auto"
        style={{ maxHeight: "calc(100vh - 80px)", paddingBottom: 16 }}
      >
        <OverlaysPanel activeLayers={activeLayers} onChange={setActiveLayers} />
        <PinManagerPanel
          pins={pins}
          selectedPin={selectedPin}
          mode={mode}
          onDropPin={() => setMode("pin")}
          onEditPin={() => selectedPin && setDetailsOpen(true)}
          onDeletePin={handleDeletePin}
          onSelectPin={(pin) => {
            setSelectedPin(pin);
            setDetailsOpen(true);
          }}
        />
      </div>

      {/* Right details panel */}
      <FeatureDetailsPanel
        pin={selectedPin}
        isOpen={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        onUpdate={handleUpdatePin}
        onDelete={handleDeletePin}
      />

      {/* Bottom toolbar */}
      <LayerToolbar mode={mode} onChange={handleModeChange} />

      {/* Color legend */}
      <ColorLegend activeLayers={activeLayers} />

      {/* New pin dialog */}
      <NewPinDialog
        open={!!pendingPin}
        lat={pendingPin?.lat ?? 0}
        lng={pendingPin?.lng ?? 0}
        onConfirm={handleDropPin}
        onCancel={() => {
          setPendingPin(null);
          setMode("globe");
        }}
      />

      {/* Footer */}
      <div
        className="fixed bottom-2 left-1/2 z-30"
        style={{ transform: "translateX(-50%)", pointerEvents: "none" }}
      >
        <p className="text-[9px]" style={{ color: "rgba(170,180,195,0.4)" }}>
          © {new Date().getFullYear()}. Built with love using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
            style={{ color: "rgba(58,135,255,0.6)", pointerEvents: "auto" }}
          >
            caffeine.ai
          </a>
        </p>
      </div>

      <Toaster />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <GlobeApp />
    </QueryClientProvider>
  );
}
