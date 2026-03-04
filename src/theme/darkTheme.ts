export const darkTheme = {
  colors: {
    PrimarySurface: '#1A1A1A',
    Accent: '#FF6B35',
    InterfaceBG: '#121212',
    TextPrimary: '#FFFFFF',
    TextSecondary: '#B0B0B0',
    TextTertiary: '#808080',
    Background: '#000000',
    Surface: '#1E1E1E',
    Border: '#333333',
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
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 3,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.4,
      shadowRadius: 8,
      elevation: 6,
    },
    large: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.5,
      shadowRadius: 12,
      elevation: 10,
    },
  },
} as const;
