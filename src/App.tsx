/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue } from 'motion/react';
import { 
  Save, 
  RotateCcw, 
  Trash2, 
  MousePointer2, 
  Type, 
  Minus, 
  Circle as CircleIcon, 
  Undo2, 
  Redo2,
  Eraser,
  XCircle,
  RotateCw,
  ArrowRight,
  Square,
  Circle as LucideCircle,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { toPng } from 'html-to-image';

// --- Types ---

interface MarkerData {
  id: string;
  type: 'player' | 'ball' | 'dot' | 'equipment' | 'illustration';
  equipmentType?: 'goal' | 'ladder' | 'cone' | 'disc' | 'pole' | 'mannequin' | 'hoop';
  illustrationType?: 'line' | 'dotted-line' | 'arrow' | 'rect' | 'circle' | 'text';
  color: string;
  team?: 'home' | 'away';
  label?: string;
  x: number;
  y: number;
  rotation: number;
  width?: number;
  height?: number;
}

// --- Constants ---

const HOME_COLOR = '#ef4444';
const AWAY_COLOR = '#3b82f6';

const MARKER_COLORS = [
  HOME_COLOR,
  AWAY_COLOR,
  '#FFFF00', // Yellow
  '#8A2BE2', // Purple
  '#00FF00', // Lime
  '#FFFFFF', // White
  '#333333', // Dark Gray
];

const DOT_COLORS = [
  '#FFD700', // Gold
  '#FF0000', // Red
  '#00008B', // Dark Blue
  '#000000', // Black
];

const TEAM_COLORS = [
  '#ef4444', // Red
  '#3b82f6', // Blue
  '#22c55e', // Green
  '#eab308', // Yellow
  '#f97316', // Orange
  '#a855f7', // Purple
  '#ffffff', // White
  '#000000', // Black
];

// --- Components ---

const Pitch = ({ children, pitchRef }: { children: React.ReactNode; pitchRef: React.RefObject<HTMLDivElement | null> }) => {
  return (
    <div 
      ref={pitchRef}
      className="relative w-full aspect-[1.4/1] bg-[var(--accent-color)] overflow-hidden shadow-[0_20px_40px_rgba(0,0,0,0.4)] border-4 border-[var(--pitch-line)] rounded-lg"
    >
      {/* Pitch Lines (SVG) */}
      <svg 
        viewBox="0 0 1000 714" 
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <g fill="none" stroke="var(--pitch-line)" strokeWidth="2">
          {/* Halfway Line */}
          <line x1="500" y1="0" x2="500" y2="714" />
          
          {/* Center Circle */}
          <circle cx="500" cy="357" r="70" />
          <circle cx="500" cy="357" r="2" fill="var(--pitch-line)" />
          
          {/* Penalty Area Left */}
          <rect x="0" y="214" width="150" height="286" />
          <circle cx="110" cy="357" r="2" fill="var(--pitch-line)" />
          
          {/* Penalty Area Right */}
          <rect x="850" y="214" width="150" height="286" />
          <circle cx="890" cy="357" r="2" fill="var(--pitch-line)" />
        </g>
      </svg>

      {/* Markers Layer */}
      <div className="absolute inset-0">
        {children}
      </div>
    </div>
  );
};

interface DraggableMarkerProps {
  marker: MarkerData;
  onUpdate: (id: string, updates: Partial<MarkerData>) => void;
  onRemove: (id: string) => void;
  key?: string;
}

const DraggableMarker = ({ 
  marker, 
  onUpdate, 
  onRemove 
}: DraggableMarkerProps) => {
  const [isRotating, setIsRotating] = useState(false);
  const controlsRef = useRef<HTMLDivElement>(null);

  // Use MotionValues for high-performance dragging and to prevent "lag" on re-renders
  const x = useMotionValue(marker.x);
  const y = useMotionValue(marker.y);

  // Sync MotionValues when marker state changes (e.g., via Undo/Redo)
  useEffect(() => {
    x.set(marker.x);
    y.set(marker.y);
  }, [marker.x, marker.y, x, y]);

  const handleRotate = (direction: 'left' | 'right') => {
    const step = 15; // Smaller steps for finer control
    const delta = direction === 'right' ? step : -step;
    onUpdate(marker.id, { rotation: (marker.rotation + delta + 360) % 360 });
  };

  const renderEquipment = () => {
    const w = marker.width || (marker.equipmentType === 'goal' ? 96 : (marker.equipmentType === 'ladder' ? 128 : (marker.equipmentType === 'hoop' ? 48 : 24)));
    const h = marker.height || (marker.equipmentType === 'goal' ? 48 : (marker.equipmentType === 'ladder' ? 32 : (marker.equipmentType === 'hoop' ? 48 : 24)));
    
    const commonStyle = {
      marginLeft: -w / 2,
      marginTop: -h / 2
    };

    switch (marker.equipmentType) {
      case 'goal':
        return (
          <div 
            style={{ ...commonStyle, width: w, height: h }}
            className="border-2 border-white/80 relative flex items-center justify-center bg-white/5 backdrop-blur-[1px]"
          >
            <div className="absolute inset-0 grid grid-cols-6 grid-rows-3 opacity-20">
              {Array.from({ length: 18 }).map((_, i) => (
                <div key={i} className="border-[0.5px] border-white" />
              ))}
            </div>
            <div className="w-full h-full border-b-4 border-white/40" />
            {/* Goal mouth indicator */}
            <div className="absolute -bottom-1 left-0 right-0 h-0.5 bg-white/60" />
          </div>
        );
      case 'ladder':
        return (
          <div 
            style={{ ...commonStyle, width: w, height: h }}
            className="border-x-2 border-white/60 flex justify-between px-1 bg-white/5"
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="w-px h-full bg-white/60" />
            ))}
          </div>
        );
      case 'cone':
        return (
          <div style={commonStyle} className="w-6 h-6 relative flex items-center justify-center">
            <div className="w-6 h-2 bg-white/40 rounded-full absolute bottom-0" />
            <div className="w-3 h-5 bg-white rounded-t-full" />
          </div>
        );
      case 'disc':
        return (
          <div style={commonStyle} className="w-6 h-3 bg-white rounded-full border border-black/10 shadow-sm" />
        );
      case 'pole':
        return (
          <div style={commonStyle} className="w-1 h-12 bg-white rounded-full shadow-md relative">
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3 h-1 bg-white/40 rounded-full" />
          </div>
        );
      case 'mannequin':
        return (
          <div style={commonStyle} className="w-6 h-12 border-2 border-white/80 rounded-t-xl flex flex-col items-center p-0.5 bg-white/5">
            <div className="w-3 h-3 rounded-full border border-white/80 mb-0.5" />
            <div className="w-full flex-1 border-t border-white/80" />
          </div>
        );
      case 'hoop':
        return (
          <div style={commonStyle} className="w-12 h-12 rounded-full border-2 border-white/80 bg-white/5" />
        );
      default:
        return null;
    }
  };

  const renderIllustration = () => {
    const color = marker.color;
    const w = marker.width || 100;
    const h = marker.height || 4;

    const commonStyle = {
      marginLeft: -w / 2,
      marginTop: -h / 2
    };

    switch (marker.illustrationType) {
      case 'line':
        return (
          <div 
            style={{ ...commonStyle, width: w, height: h, backgroundColor: color }} 
            className="rounded-full opacity-60"
          />
        );
      case 'dotted-line':
        return (
          <div 
            style={{ 
              ...commonStyle,
              width: w, 
              height: h, 
              borderTop: `${h}px dotted ${color}`,
              background: 'transparent'
            }} 
            className="opacity-60"
          />
        );
      case 'arrow':
        return (
          <div style={{ ...commonStyle, width: w, height: h }} className="relative flex items-center opacity-60 pointer-events-none">
            <div style={{ backgroundColor: color }} className="flex-1 h-full rounded-full" />
            <div 
              style={{ 
                borderLeft: `${h * 3}px solid ${color}`,
                borderTop: `${h * 2}px solid transparent`,
                borderBottom: `${h * 2}px solid transparent`,
              }} 
              className="ml-[-2px]"
            />
          </div>
        );
      case 'rect':
        return (
          <div 
            style={{ ...commonStyle, width: w, height: marker.height || 60, backgroundColor: color }} 
            className="opacity-20 border-2 border-dashed border-white/20"
          />
        );
      case 'circle':
        return (
          <div 
            style={{ ...commonStyle, width: w, height: w, backgroundColor: color }} 
            className="opacity-20 rounded-full border-2 border-dashed border-white/20"
          />
        );
      case 'text':
        return (
          <div 
            style={{ ...commonStyle, width: w, height: marker.height || 60 }}
            className="flex items-center justify-center"
          >
            <textarea
              value={marker.label || ''}
              onChange={(e) => onUpdate(marker.id, { label: e.target.value })}
              onMouseDown={(e) => e.stopPropagation()}
              placeholder="Type note..."
              className="w-full h-full bg-black/40 text-white text-[11px] p-2 rounded border border-white/20 resize-none focus:outline-none focus:border-white/40 placeholder:text-white/20"
              style={{ color: marker.color }}
            />
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <motion.div
      drag={!isRotating}
      dragMomentum={false}
      onDragEnd={() => {
        onUpdate(marker.id, { 
          x: x.get(), 
          y: y.get() 
        });
      }}
      initial={false}
      animate={{ 
        rotate: marker.rotation 
      }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      style={{ 
        position: 'absolute',
        left: 0,
        top: 0,
        x,
        y,
        zIndex: marker.type === 'ball' ? 20 : 10,
        transformOrigin: 'center center'
      }}
      className="cursor-grab active:cursor-grabbing group"
    >
      {marker.type === 'player' && (
        <div 
          style={{ 
            backgroundColor: marker.color,
            width: marker.width || 48,
            height: marker.width || 48,
            marginLeft: -(marker.width || 48) / 2,
            marginTop: -(marker.width || 48) / 2,
            fontSize: (marker.width || 48) > 40 ? '0.875rem' : '0.6rem'
          }}
          className="rounded-full flex items-center justify-center text-white font-bold shadow-[0_4px_10px_rgba(0,0,0,0.3)] border-2 border-white/20 relative"
        >
          {marker.label}
          {/* Direction Indicator */}
          <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-1.5 h-3 bg-white rounded-full opacity-80 shadow-sm" />
        </div>
      )}
      {marker.type === 'dot' && (
        <div 
          className="w-4 h-4 rounded-full shadow-md border border-white/30"
          style={{ 
            backgroundColor: marker.color,
            marginLeft: -8,
            marginTop: -8
          }}
        />
      )}
      {marker.type === 'ball' && (
        <div 
          className="w-6 h-6 bg-white rounded-full flex items-center justify-center shadow-md border border-black/20"
          style={{
            marginLeft: -12,
            marginTop: -12
          }}
        >
          <div className="w-full h-full rounded-full border-[3px] border-black/10 flex items-center justify-center">
             <div className="w-1.5 h-1.5 bg-black rounded-full" />
          </div>
        </div>
      )}
      {marker.type === 'equipment' && renderEquipment()}
      {marker.type === 'illustration' && renderIllustration()}
      
      {/* Controls Overlay */}
      <div 
        ref={controlsRef}
        className="absolute -top-12 left-1/2 -translate-x-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/90 p-1.5 rounded-xl border border-white/20 shadow-2xl backdrop-blur-md z-50 scale-90 group-hover:scale-100 origin-bottom"
      >
        <button 
          onClick={(e) => {
            e.stopPropagation();
            handleRotate('left');
          }}
          onMouseDown={(e) => e.stopPropagation()}
          className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-colors active:scale-90"
          title="Rotate Left (15°)"
        >
          <RotateCcw size={14} />
        </button>
        <button 
          onClick={(e) => {
            e.stopPropagation();
            handleRotate('right');
          }}
          onMouseDown={(e) => e.stopPropagation()}
          className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-colors active:scale-90"
          title="Rotate Right (15°)"
        >
          <RotateCw size={14} />
        </button>
        
        {marker.type === 'illustration' && marker.illustrationType !== 'text' && marker.illustrationType !== 'arrow' && (
          <>
            <div className="w-px h-4 bg-white/10 self-center mx-1" />
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onUpdate(marker.id, { width: (marker.width || 100) + 20 });
              }}
              onMouseDown={(e) => e.stopPropagation()}
              className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-colors active:scale-90"
              title="Increase Size"
            >
              <Maximize2 size={14} />
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onUpdate(marker.id, { width: Math.max(20, (marker.width || 100) - 20) });
              }}
              onMouseDown={(e) => e.stopPropagation()}
              className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-colors active:scale-90"
              title="Decrease Size"
            >
              <Minimize2 size={14} />
            </button>
          </>
        )}

        <div className="w-px h-4 bg-white/10 self-center mx-1" />
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onRemove(marker.id);
          }}
          onMouseDown={(e) => e.stopPropagation()}
          className="p-1.5 hover:bg-red-500/20 rounded-lg text-red-400 hover:text-red-300 transition-colors active:scale-90"
          title="Delete"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Rotation Handle (Visual only for now, buttons are more precise) */}
      <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-0.5 h-4 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

      {/* Resize Handle */}
      {(marker.type === 'player' || marker.type === 'illustration' || marker.equipmentType === 'goal') && (
        <motion.div
          drag
          dragMomentum={false}
          onDragStart={() => setIsRotating(true)}
          onDragEnd={(_, info) => {
            setIsRotating(false);
            // Update state only on drag end to prevent lag during resizing
            if (marker.type === 'player') {
              const newSize = Math.max(24, (marker.width || 48) + info.offset.x);
              onUpdate(marker.id, { width: newSize });
            } else if (marker.type === 'illustration') {
              if (marker.illustrationType === 'arrow') {
                const currentWidth = marker.width || 100;
                const newWidth = Math.max(40, currentWidth + info.offset.x);
                const rotationDelta = info.offset.y * 0.5; // Scaled down for better control
                const newRotation = (marker.rotation + rotationDelta + 360) % 360;
                onUpdate(marker.id, { width: newWidth, rotation: newRotation });
              } else {
                const newWidth = Math.max(20, (marker.width || 100) + info.offset.x);
                const updates: Partial<MarkerData> = { width: newWidth };
                if (marker.illustrationType === 'rect' || marker.illustrationType === 'text') {
                  updates.height = Math.max(20, (marker.height || 80) + info.offset.y);
                }
                onUpdate(marker.id, updates);
              }
            } else if (marker.equipmentType === 'goal') {
              const newWidth = Math.max(40, (marker.width || 96) + info.offset.x);
              const newHeight = Math.max(20, (marker.height || 48) + info.offset.y);
              onUpdate(marker.id, { width: newWidth, height: newHeight });
            }
          }}
          className={`absolute w-4 h-4 bg-white/20 hover:bg-white/40 border border-white/40 rounded-sm opacity-0 group-hover:opacity-100 transition-opacity z-50 flex items-center justify-center ${
            marker.illustrationType === 'arrow' ? '-right-6 top-1/2 -translate-y-1/2 cursor-crosshair' : '-bottom-2 -right-2 cursor-nwse-resize'
          }`}
        >
          <div className="w-1 h-1 bg-white/60 rounded-full" />
        </motion.div>
      )}
    </motion.div>
  );
};

export default function App() {
  const [markers, setMarkers] = useState<MarkerData[]>([]);
  const [homeColor, setHomeColor] = useState(HOME_COLOR);
  const [awayColor, setAwayColor] = useState(AWAY_COLOR);
  const [history, setHistory] = useState<MarkerData[][]>([[]]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const pitchRef = useRef<HTMLDivElement>(null);

  const pushToHistory = useCallback((newMarkers: MarkerData[]) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newMarkers);
    // Limit history to 50 steps
    if (newHistory.length > 50) newHistory.shift();
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setMarkers(newMarkers);
  }, [history, historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      setMarkers(history[prevIndex]);
    }
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      setMarkers(history[nextIndex]);
    }
  }, [history, historyIndex]);

  const addMarker = (
    type: 'player' | 'ball' | 'dot' | 'equipment' | 'illustration', 
    color: string, 
    label?: string, 
    equipmentType?: MarkerData['equipmentType'],
    illustrationType?: MarkerData['illustrationType'],
    team?: 'home' | 'away'
  ) => {
    const newMarker: MarkerData = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      equipmentType,
      illustrationType,
      color,
      team,
      label,
      x: 500 + (Math.random() * 20 - 10),
      y: 357 + (Math.random() * 20 - 10),
      rotation: 0,
      width: type === 'player' ? 48 : (type === 'equipment' && equipmentType === 'goal' ? 96 : (type === 'illustration' ? (illustrationType === 'circle' || illustrationType === 'rect' || illustrationType === 'text' ? 120 : 100) : undefined)),
      height: type === 'equipment' && equipmentType === 'goal' ? 48 : (type === 'illustration' ? (illustrationType === 'rect' || illustrationType === 'text' ? 80 : 4) : undefined),
    };
    pushToHistory([...markers, newMarker]);
  };

  const changeTeamColor = (team: 'home' | 'away', newColor: string) => {
    if (team === 'home') setHomeColor(newColor);
    else setAwayColor(newColor);

    const newMarkers = markers.map(m => 
      m.type === 'player' && m.team === team ? { ...m, color: newColor } : m
    );
    pushToHistory(newMarkers);
  };

  const removeMarker = (id: string) => {
    pushToHistory(markers.filter(m => m.id !== id));
  };

  const updateMarker = (id: string, updates: Partial<MarkerData>) => {
    pushToHistory(markers.map(m => m.id === id ? { ...m, ...updates } : m));
  };

  const handleSaveImage = useCallback(() => {
    if (pitchRef.current === null) return;

    toPng(pitchRef.current, { cacheBust: true })
      .then((dataUrl) => {
        const link = document.createElement('a');
        link.download = 'tactical-pitch.png';
        link.href = dataUrl;
        link.click();
      })
      .catch((err) => {
        console.error('oops, something went wrong!', err);
      });
  }, [pitchRef]);

  const clearBoard = () => {
    pushToHistory([]);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-color)] text-[var(--text-main)] flex flex-col font-sans selection:bg-blue-500/30">
      {/* Header */}
      <header className="h-20 px-10 flex justify-between items-center bg-[var(--surface-color)] border-bottom border-white/10">
        <div className="title-group">
          <h1 className="text-xl font-semibold uppercase tracking-tight">Canada Soccer Coach Education</h1>
          <p className="text-xs text-[var(--text-dim)] mt-1">Session Builder Tool</p>
        </div>
        <div className="flex gap-4">
          <div className="flex bg-white/5 rounded-lg border border-white/10 overflow-hidden">
            <button 
              onClick={undo}
              disabled={historyIndex === 0}
              className="p-2 hover:bg-white/10 disabled:opacity-20 disabled:cursor-not-allowed transition-colors border-r border-white/10"
              title="Undo"
            >
              <Undo2 size={18} />
            </button>
            <button 
              onClick={redo}
              disabled={historyIndex === history.length - 1}
              className="p-2 hover:bg-white/10 disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
              title="Redo"
            >
              <Redo2 size={18} />
            </button>
          </div>
          <button 
            onClick={clearBoard}
            className="px-4 py-2 bg-white/5 hover:bg-red-500/10 hover:text-red-400 rounded transition-all text-xs font-semibold border border-white/10 flex items-center gap-2"
          >
            <Trash2 size={14} />
            Reset Pitch
          </button>
          <button 
            onClick={handleSaveImage}
            className="px-6 py-2 bg-[var(--text-main)] text-[var(--bg-color)] hover:bg-white/90 rounded font-semibold text-xs uppercase tracking-widest transition-all active:scale-95"
          >
            Save as Image
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 flex p-10 gap-10 items-start overflow-hidden">
        {/* Pitch Canvas */}
        <div className="flex-1 relative">
          <Pitch pitchRef={pitchRef}>
            <AnimatePresence>
              {markers.map((marker) => (
                <DraggableMarker 
                  key={marker.id} 
                  marker={marker} 
                  onUpdate={updateMarker} 
                  onRemove={removeMarker}
                />
              ))}
            </AnimatePresence>
          </Pitch>
        </div>

        {/* Sidebar Toolbar */}
        <aside className="w-[220px] bg-[var(--surface-color)] rounded-xl p-6 flex flex-col gap-8 shadow-xl">
          <div className="tool-section">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-[11px] text-[var(--text-dim)] uppercase tracking-widest font-bold">Home Team</h3>
              <div className="flex gap-1 flex-wrap justify-end max-w-[80px]">
                {TEAM_COLORS.map(c => (
                  <button 
                    key={c} 
                    onClick={() => changeTeamColor('home', c)}
                    className={`w-3 h-3 rounded-full border border-white/20 ${homeColor === c ? 'ring-1 ring-white' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((num) => (
                <button
                  key={`home-${num}`}
                  onClick={() => addMarker('player', homeColor, num.toString(), undefined, undefined, 'home')}
                  className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shadow-lg border-2 border-white/20 hover:scale-110 transition-transform active:scale-90"
                  style={{ backgroundColor: homeColor }}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          <div className="tool-section">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-[11px] text-[var(--text-dim)] uppercase tracking-widest font-bold">Away Team</h3>
              <div className="flex gap-1 flex-wrap justify-end max-w-[80px]">
                {TEAM_COLORS.map(c => (
                  <button 
                    key={c} 
                    onClick={() => changeTeamColor('away', c)}
                    className={`w-3 h-3 rounded-full border border-white/20 ${awayColor === c ? 'ring-1 ring-white' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((num) => (
                <button
                  key={`away-${num}`}
                  onClick={() => addMarker('player', awayColor, num.toString(), undefined, undefined, 'away')}
                  className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shadow-lg border-2 border-white/20 hover:scale-110 transition-transform active:scale-90"
                  style={{ backgroundColor: awayColor }}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          <div className="tool-section">
            <h3 className="text-[11px] text-[var(--text-dim)] uppercase tracking-widest mb-4 font-bold">Equipment</h3>
            <div className="flex flex-col gap-4">
              <div className="flex gap-3 items-center">
                <button
                  onClick={() => addMarker('ball', '#fff')}
                  className="w-10 h-10 bg-white rounded-full flex items-center justify-center border border-black/10 hover:scale-110 transition-transform shadow-lg active:scale-90"
                  title="Ball"
                >
                  <div className="w-full h-full rounded-full border-[3px] border-black/10 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 bg-black rounded-full" />
                  </div>
                </button>
                <div className="flex gap-1.5">
                  {DOT_COLORS.map((color, idx) => (
                    <button
                      key={idx}
                      onClick={() => addMarker('dot', color)}
                      className="w-4 h-4 rounded-full border border-white/10 hover:scale-125 transition-all shadow-md"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
              
              <div className="grid grid-cols-4 gap-2">
                <button onClick={() => addMarker('equipment', '#fff', undefined, 'goal')} className="p-1 hover:bg-white/5 rounded border border-white/10 flex items-center justify-center" title="Goal">
                  <div className="w-8 h-4 border border-white/60 relative">
                    <div className="absolute inset-0 grid grid-cols-3 grid-rows-2 opacity-20"><div className="border-[0.1px] border-white" /><div className="border-[0.1px] border-white" /><div className="border-[0.1px] border-white" /><div className="border-[0.1px] border-white" /><div className="border-[0.1px] border-white" /><div className="border-[0.1px] border-white" /></div>
                  </div>
                </button>
                <button onClick={() => addMarker('equipment', '#fff', undefined, 'pole')} className="p-1 hover:bg-white/5 rounded border border-white/10 flex items-center justify-center" title="Pole">
                  <div className="w-0.5 h-6 bg-white rounded-full" />
                </button>
                <button onClick={() => addMarker('equipment', '#fff', undefined, 'mannequin')} className="p-1 hover:bg-white/5 rounded border border-white/10 flex items-center justify-center" title="Mannequin">
                  <div className="w-3 h-6 border border-white/60 rounded-t-lg" />
                </button>
              </div>
            </div>
          </div>

          <div className="tool-section">
            <h3 className="text-[11px] text-[var(--text-dim)] uppercase tracking-widest mb-4 font-bold">Illustration</h3>
            <div className="grid grid-cols-4 gap-2">
              <button 
                onClick={() => addMarker('illustration', '#ffffff', undefined, undefined, 'line')} 
                className="p-2 hover:bg-white/5 rounded border border-white/10 flex items-center justify-center" 
                title="Line"
              >
                <Minus size={18} />
              </button>
              <button 
                onClick={() => addMarker('illustration', '#ffffff', undefined, undefined, 'dotted-line')} 
                className="p-2 hover:bg-white/5 rounded border border-white/10 flex items-center justify-center" 
                title="Dotted Line"
              >
                <div className="flex gap-0.5">
                  <div className="w-1 h-0.5 bg-white" />
                  <div className="w-1 h-0.5 bg-white" />
                  <div className="w-1 h-0.5 bg-white" />
                </div>
              </button>
              <button 
                onClick={() => addMarker('illustration', '#ffffff', undefined, undefined, 'arrow')} 
                className="p-2 hover:bg-white/5 rounded border border-white/10 flex items-center justify-center" 
                title="Arrow"
              >
                <ArrowRight size={18} />
              </button>
              <button 
                onClick={() => addMarker('illustration', '#3b82f6', undefined, undefined, 'rect')} 
                className="p-2 hover:bg-white/5 rounded border border-white/10 flex items-center justify-center" 
                title="Shaded Area (Rect)"
              >
                <Square size={18} className="text-blue-400 opacity-60" />
              </button>
              <button 
                onClick={() => addMarker('illustration', '#ef4444', undefined, undefined, 'circle')} 
                className="p-2 hover:bg-white/5 rounded border border-white/10 flex items-center justify-center" 
                title="Shaded Area (Circle)"
              >
                <LucideCircle size={18} className="text-red-400 opacity-60" />
              </button>
              <button 
                onClick={() => addMarker('illustration', '#ffffff', undefined, undefined, 'text')} 
                className="p-2 hover:bg-white/5 rounded border border-white/10 flex items-center justify-center" 
                title="Text Box"
              >
                <Type size={18} />
              </button>
            </div>
          </div>

          <div className="tool-section mt-auto">
            <h3 className="text-[11px] text-[var(--text-dim)] uppercase tracking-widest mb-2 font-bold">Instructions</h3>
            <p className="text-[11px] text-[var(--text-dim)] leading-relaxed">
              Drag players from the list and drop them anywhere on the green pitch to set your formation.
            </p>
          </div>
        </aside>
      </main>

      {/* Footer */}
      <footer className="px-10 py-4 flex justify-center items-center text-[var(--text-dim)] text-[9px] uppercase tracking-[0.3em] font-medium border-t border-white/5">
        <span>© 2026 Canada Soccer</span>
      </footer>
    </div>
  );
}
