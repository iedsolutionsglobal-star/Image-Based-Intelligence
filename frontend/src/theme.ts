/**
 * NXLP GRID Design System Theme
 * Strategic Industrial Intelligence aesthetic
 */
export const theme = {
  colors: {
    bg: '#0A1128',
    surface: '#121A2F',
    surfaceAlt: '#0F1626',
    graphite: '#1A1D24',
    border: '#1E293B',
    borderBright: '#2A3654',
    steel: '#475569',
    steelLight: '#64748B',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    cyan: '#00E5FF',
    cyanDim: '#00B8CC',
    saffron: '#FFB800',
    saffronDim: '#CC9300',
    positive: '#10B981',
    warning: '#F59E0B',
    critical: '#EF4444',
    overlay: 'rgba(10,17,40,0.85)',
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  radius: { none: 0, sm: 2, md: 4 },
  font: {
    serif: 'CormorantGaramond_500Medium',
    serifSemi: 'CormorantGaramond_600SemiBold',
    serifBold: 'CormorantGaramond_700Bold',
    sans: 'IBMPlexSans_400Regular',
    sansMed: 'IBMPlexSans_500Medium',
    sansSemi: 'IBMPlexSans_600SemiBold',
    mono: 'IBMPlexSans_500Medium', // fallback (no mono google)
  },
};

export const STAGES = [
  { key: 'signed', label: 'Signed' },
  { key: 'discussion_initiated', label: 'Discussion Initiated' },
  { key: 'working_group_formed', label: 'Working Group' },
  { key: 'pilot_project_started', label: 'Pilot Project' },
  { key: 'commercial_evaluation', label: 'Commercial Eval' },
  { key: 'production_integration', label: 'Production Integration' },
  { key: 'export_outcome', label: 'Export Outcome' },
  { key: 'strategic_partnership', label: 'Strategic Partnership' },
];

export const ROLES = [
  { key: 'chamber_admin', label: 'Chamber Admin' },
  { key: 'government_official', label: 'Government Official' },
  { key: 'industry', label: 'Industry' },
  { key: 'msme', label: 'MSME' },
  { key: 'startup', label: 'Startup' },
  { key: 'academia', label: 'Academia' },
  { key: 'investor', label: 'Investor' },
  { key: 'foreign_delegate', label: 'Foreign Delegate' },
  { key: 'strategic_partner', label: 'Strategic Partner' },
];
