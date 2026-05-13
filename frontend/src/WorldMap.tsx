import React from 'react';
import { View } from 'react-native';
import Svg, { Path, Circle, Defs, RadialGradient, Stop, Line, G } from 'react-native-svg';
import { theme } from './theme';

// Simplified world map silhouettes (very stylized, not geographic). Approximates G20 visual map.
// Includes pulse dots over delegation source countries.

type Pulse = { x: number; y: number; color?: string; label?: string };

export function WorldMap({ width = 360, height = 200, pulses = [] }: { width?: number; height?: number; pulses?: Pulse[] }) {
  // Coordinate space: 360x200
  // Stylized landmass paths (abstract, not geographic accuracy).
  return (
    <Svg width={width} height={height} viewBox="0 0 360 200">
      <Defs>
        <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={theme.colors.cyan} stopOpacity="0.7" />
          <Stop offset="100%" stopColor={theme.colors.cyan} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      {/* Background latitude lines */}
      {[40, 80, 120, 160].map((y) => (
        <Line key={y} x1="0" y1={y} x2="360" y2={y} stroke={theme.colors.border} strokeWidth="0.5" strokeDasharray="2,4" />
      ))}
      {/* Longitude lines */}
      {[60, 120, 180, 240, 300].map((x) => (
        <Line key={x} x1={x} y1="0" x2={x} y2="200" stroke={theme.colors.border} strokeWidth="0.5" strokeDasharray="2,4" />
      ))}
      {/* North America */}
      <Path
        d="M30 50 Q50 40 70 45 L85 55 L90 75 L80 95 L60 100 L45 90 L35 75 Z"
        fill={theme.colors.border}
        stroke={theme.colors.steel}
        strokeWidth="0.5"
      />
      {/* South America */}
      <Path
        d="M75 110 L90 105 L95 130 L88 155 L80 170 L72 160 L70 135 Z"
        fill={theme.colors.border}
        stroke={theme.colors.steel}
        strokeWidth="0.5"
      />
      {/* Europe */}
      <Path
        d="M160 45 L185 42 L195 55 L188 68 L170 70 L158 60 Z"
        fill={theme.colors.border}
        stroke={theme.colors.steel}
        strokeWidth="0.5"
      />
      {/* Africa */}
      <Path
        d="M170 80 L195 78 L205 105 L200 140 L185 155 L175 140 L168 110 Z"
        fill={theme.colors.border}
        stroke={theme.colors.steel}
        strokeWidth="0.5"
      />
      {/* Middle East / India */}
      <Path
        d="M210 75 L235 70 L245 85 L240 100 L225 105 L215 95 Z"
        fill={theme.colors.border}
        stroke={theme.colors.steel}
        strokeWidth="0.5"
      />
      {/* India highlight */}
      <Path
        d="M232 90 L245 88 L250 105 L242 115 L235 108 Z"
        fill={theme.colors.cyan}
        fillOpacity="0.15"
        stroke={theme.colors.cyan}
        strokeWidth="0.8"
      />
      {/* Asia */}
      <Path
        d="M240 50 L295 45 L315 60 L310 80 L285 85 L255 78 L245 65 Z"
        fill={theme.colors.border}
        stroke={theme.colors.steel}
        strokeWidth="0.5"
      />
      {/* SE Asia / Japan */}
      <Path
        d="M295 75 L320 70 L325 88 L310 95 L298 90 Z"
        fill={theme.colors.border}
        stroke={theme.colors.steel}
        strokeWidth="0.5"
      />
      {/* Australia */}
      <Path
        d="M295 140 L325 138 L335 155 L320 170 L298 165 L290 152 Z"
        fill={theme.colors.border}
        stroke={theme.colors.steel}
        strokeWidth="0.5"
      />

      {/* Gujarat anchor */}
      <Circle cx="238" cy="100" r="2.5" fill={theme.colors.saffron} />
      <Circle cx="238" cy="100" r="6" fill="url(#glow)" />

      {/* Trade corridor arcs from Gujarat */}
      {pulses.map((p, i) => (
        <Path
          key={`arc-${i}`}
          d={`M238 100 Q ${(238 + p.x) / 2} ${Math.min(p.y, 100) - 30} ${p.x} ${p.y}`}
          stroke={theme.colors.saffron}
          strokeOpacity="0.35"
          strokeWidth="0.8"
          fill="none"
          strokeDasharray="3,3"
        />
      ))}

      {/* Pulse dots */}
      {pulses.map((p, i) => (
        <G key={`pulse-${i}`}>
          <Circle cx={p.x} cy={p.y} r="7" fill={p.color || theme.colors.cyan} fillOpacity="0.15" />
          <Circle cx={p.x} cy={p.y} r="3" fill={p.color || theme.colors.cyan} />
        </G>
      ))}
    </Svg>
  );
}

// Mapping: country -> x,y on our 360x200 stylized grid
export const COUNTRY_COORDS: Record<string, { x: number; y: number }> = {
  Japan: { x: 318, y: 80 },
  UAE: { x: 220, y: 95 },
  Germany: { x: 180, y: 55 },
  Taiwan: { x: 305, y: 88 },
  France: { x: 170, y: 60 },
  'South Korea': { x: 310, y: 78 },
  Israel: { x: 205, y: 80 },
  Singapore: { x: 290, y: 115 },
  USA: { x: 60, y: 70 },
  UK: { x: 165, y: 50 },
  Australia: { x: 310, y: 155 },
};
