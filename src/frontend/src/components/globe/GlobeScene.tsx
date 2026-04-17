import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Pin } from "../../backend.d";
import { generateLayerCanvas } from "../../lib/textureGenerator";
import type { ActiveLayer, LayerId, ToolMode } from "../../types/globe";

// Pre-rendered overlay textures (equirectangular projection, 2048x1024)
const LAYER_TEXTURES: Partial<Record<LayerId, string>> = {
  terrain: "/assets/generated/overlay-terrain.dim_2048x1024.jpg",
  elevation: "/assets/generated/overlay-elevation.dim_2048x1024.jpg",
  temperature: "/assets/generated/overlay-temperature.dim_2048x1024.jpg",
  rainfall: "/assets/generated/overlay-rainfall.dim_2048x1024.jpg",
  population: "/assets/generated/overlay-population.dim_2048x1024.jpg",
  vegetation: "/assets/generated/overlay-vegetation.dim_2048x1024.jpg",
  gdp: "/assets/generated/overlay-gdp.dim_2048x1024.jpg",
  lights: "/assets/generated/overlay-lights.dim_2048x1024.jpg",
};

// Cache loaded textures by URL
const textureCache = new Map<string, THREE.Texture>();

// Cache procedural CanvasTextures by layerId
const layerTextureCache = new Map<string, THREE.Texture>();

function loadTexture(url: string): Promise<THREE.Texture> {
  if (textureCache.has(url)) {
    return Promise.resolve(textureCache.get(url)!);
  }
  return new Promise((resolve) => {
    new THREE.TextureLoader().load(url, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      textureCache.set(url, tex);
      resolve(tex);
    });
  });
}

function useLayerTexture(layerId: LayerId): THREE.Texture | null {
  const [texture, setTexture] = useState<THREE.Texture | null>(() => {
    const cached = layerTextureCache.get(layerId);
    return cached ?? null;
  });

  useEffect(() => {
    let cancelled = false;

    const cached = layerTextureCache.get(layerId);
    if (cached) {
      setTexture(cached);
      return;
    }

    const imageUrl = LAYER_TEXTURES[layerId];
    if (imageUrl) {
      loadTexture(imageUrl).then((tex) => {
        if (cancelled) return;
        layerTextureCache.set(layerId, tex);
        setTexture(tex);
      });
    } else {
      const canvas = generateLayerCanvas(layerId, 1024, 512);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      layerTextureCache.set(layerId, tex);
      setTexture(tex);
    }

    return () => {
      cancelled = true;
    };
  }, [layerId]);

  return texture;
}

// --- Stars ---
function StarField() {
  const [geometry] = useState(() => {
    const geo = new THREE.BufferGeometry();
    const count = 2000;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 80 + Math.random() * 20;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  });

  return (
    <points geometry={geometry}>
      <pointsMaterial
        color="#ffffff"
        size={0.15}
        sizeAttenuation
        transparent
        opacity={0.8}
      />
    </points>
  );
}

// --- Atmosphere glow ---
function Atmosphere() {
  return (
    <mesh scale={[1.08, 1.08, 1.08]}>
      <sphereGeometry args={[2, 64, 64]} />
      <meshBasicMaterial
        color="#67D5FF"
        transparent
        opacity={0.06}
        side={THREE.BackSide}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

function AtmosphereOuter() {
  return (
    <mesh scale={[1.15, 1.15, 1.15]}>
      <sphereGeometry args={[2, 64, 64]} />
      <meshBasicMaterial
        color="#3A87FF"
        transparent
        opacity={0.025}
        side={THREE.BackSide}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

// --- Pin marker ---
interface PinMarkerProps {
  pin: Pin;
  isSelected: boolean;
  onClick: (pin: Pin) => void;
}

function PinMarker({ pin, isSelected, onClick }: PinMarkerProps) {
  const ref = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const position = useMemo(() => {
    const lat = (pin.latitude * Math.PI) / 180;
    const lng = (pin.longitude * Math.PI) / 180;
    const r = 2.05;
    return new THREE.Vector3(
      r * Math.cos(lat) * Math.cos(lng),
      r * Math.sin(lat),
      -r * Math.cos(lat) * Math.sin(lng),
    );
  }, [pin.latitude, pin.longitude]);

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.5;
    }
  });

  const color = isSelected ? "#67D5FF" : hovered ? "#FFFDE7" : "#FF5C7A";

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Three.js 3D object, not a DOM element
    <group
      ref={ref}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onClick(pin);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "default";
      }}
    >
      <mesh position={[0, 0.08, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.04, 0.12, 8]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.6}
        />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <sphereGeometry args={[0.04, 12, 12]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.0}
        />
      </mesh>
      {(isSelected || hovered) && (
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.06, 0.1, 24]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.5}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      )}
    </group>
  );
}

// --- Single overlay mesh ---
interface OverlayMeshProps {
  layerId: LayerId;
  opacity: number;
  index: number;
  rotation: React.MutableRefObject<number>;
}

function OverlayMesh({ layerId, opacity, index, rotation }: OverlayMeshProps) {
  const texture = useLayerTexture(layerId);
  const meshRef = useRef<THREE.Mesh>(null);

  // Keep in sync with globe rotation
  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y = rotation.current;
    }
  });

  if (!texture) return null;

  const radius = 2.001 + index * 0.001;

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[radius, 96, 96]} />
      <meshBasicMaterial
        map={texture}
        transparent
        opacity={opacity}
        blending={THREE.NormalBlending}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

// --- Globe base sphere ---
interface GlobeProps {
  mode: ToolMode;
  onGlobeClick: (lat: number, lng: number) => void;
  rotationRef: React.MutableRefObject<number>;
}

function Globe({ mode, onGlobeClick, rotationRef }: GlobeProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const isRotating = useRef(true);
  const lastInteraction = useRef(0);

  useFrame((_, delta) => {
    if (meshRef.current) {
      const now = Date.now();
      if (now - lastInteraction.current > 3000) {
        isRotating.current = true;
      }
      if (isRotating.current) {
        meshRef.current.rotation.y += delta * 0.05;
        rotationRef.current = meshRef.current.rotation.y;
      }
    }
  });

  // biome-ignore lint/suspicious/noExplicitAny: R3F event type
  const handleClick = useCallback(
    (e: any) => {
      if (mode !== "pin") return;
      const point = e.point as THREE.Vector3;
      const normalized = point.clone().normalize();
      const lat = (Math.asin(normalized.y) * 180) / Math.PI;
      const lng = (Math.atan2(-normalized.z, normalized.x) * 180) / Math.PI;
      onGlobeClick(lat, lng);
    },
    [mode, onGlobeClick],
  );

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Three.js 3D mesh, not a DOM element
    <mesh
      ref={meshRef}
      onClick={handleClick}
      onPointerDown={() => {
        isRotating.current = false;
        lastInteraction.current = Date.now();
      }}
    >
      <sphereGeometry args={[2, 96, 96]} />
      <meshPhongMaterial
        color={new THREE.Color(0xf2ede4)}
        specular={new THREE.Color(0xffffff)}
        shininess={30}
      />
    </mesh>
  );
}

// --- Inner canvas content (needs to be inside Canvas) ---
interface SceneContentProps {
  activeLayers: ActiveLayer[];
  pins: Pin[];
  selectedPin: Pin | null;
  mode: ToolMode;
  onPinClick: (pin: Pin) => void;
  onDropPin: (lat: number, lng: number) => void;
}

function SceneContent({
  activeLayers,
  pins,
  selectedPin,
  mode,
  onPinClick,
  onDropPin,
}: SceneContentProps) {
  const rotationRef = useRef(0);

  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[5, 3, 5]} intensity={1.2} color="#ffffff" />
      <directionalLight
        position={[-5, -2, -3]}
        intensity={0.2}
        color="#4488ff"
      />
      <StarField />
      <Globe mode={mode} onGlobeClick={onDropPin} rotationRef={rotationRef} />
      {/* Overlay layers stacked on top of globe */}
      {activeLayers.map((layer, index) => (
        <OverlayMesh
          key={layer.id}
          layerId={layer.id}
          opacity={layer.opacity}
          index={index}
          rotation={rotationRef}
        />
      ))}
      <Atmosphere />
      <AtmosphereOuter />
      {pins.map((pin) => (
        <PinMarker
          key={pin.id.toString()}
          pin={pin}
          isSelected={selectedPin?.id === pin.id}
          onClick={onPinClick}
        />
      ))}
      <OrbitControls
        enablePan={mode === "pan"}
        enableZoom={mode === "zoom" || mode === "globe"}
        enableRotate={mode !== "pin"}
        minDistance={3}
        maxDistance={12}
        autoRotate={false}
        dampingFactor={0.05}
        enableDamping
      />
    </>
  );
}

// --- Main Scene ---
interface GlobeSceneProps {
  activeLayers: ActiveLayer[];
  pins: Pin[];
  selectedPin: Pin | null;
  mode: ToolMode;
  onPinClick: (pin: Pin) => void;
  onDropPin: (lat: number, lng: number) => void;
}

export function GlobeScene({
  activeLayers,
  pins,
  selectedPin,
  mode,
  onPinClick,
  onDropPin,
}: GlobeSceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, 6], fov: 45 }}
      style={{ background: "transparent" }}
      gl={{ antialias: true, alpha: true }}
    >
      <SceneContent
        activeLayers={activeLayers}
        pins={pins}
        selectedPin={selectedPin}
        mode={mode}
        onPinClick={onPinClick}
        onDropPin={onDropPin}
      />
    </Canvas>
  );
}
