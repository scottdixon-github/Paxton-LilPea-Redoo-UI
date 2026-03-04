export const theme = {
  colors: {
    PrimarySurface: '#2E4036',
    Accent: '#CC5833',
    InterfaceBG: '#F2F0E9',
    TextPrimary: '#1A1A1A',
    TextSecondary: '#666666',
    TextTertiary: '#999999',
    Background: '#FFFFFF',
    Surface: '#FFFFFF',
    Border: '#E0E0E0',
    Success: '#4CAF50',
    Warning: '#FF9800',
    Error: '#F44336',
    Info: '#2196F3',
  },
  radii: {
    global: 48,
  },
  fonts: {
    headings: {
      family: 'PlusJakartaSans_700Bold',
    },
    editorialAccent: {
      family: 'CormorantGaramond_600SemiBold_Italic',
    },
    telemetry: {
      family: 'IBMPlexMono_500Medium',
    },
  },
  shadows: {
    small: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 2,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 4,
    },
    large: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 12,
      elevation: 8,
    },
  },
} as const;
