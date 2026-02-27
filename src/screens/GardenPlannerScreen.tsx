import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  GestureResponderEvent,
  Image,
  Modal,
  PanResponder,
  PanResponderGestureState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import {
  ChevronRight,
  Plus,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
} from 'lucide-react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  addGardenBed,
  addPlantToBed,
  deleteGardenBed,
  Garden,
  GardenBed,
  getCompanionStatus,
  getGardens,
  getPlantById,
  Plant,
  PlantedItem,
  PlantType,
  plantLibrary,
  removePlantFromBed,
  updateGardenBed,
  updatePlantedItem,
} from '../services/gardenPlannerStorage';
import {
  fetchPlantsByCategory,
  searchPlants as searchPlantsApi,
  mapApiPlantToGrid,
  PLANT_CATEGORIES,
} from '../services/plantApi';
import { getCurrentWeather } from '../services/weatherService';
import { EfficiencyEngine } from '../services/efficiencyEngine';
import { PLANT_SPECIES_DATA } from '../data/plantSpeciesData';
import { EfficiencyScore, SuggestedChange } from '../types/gardenPlanner';
import { theme } from '../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_SIZE = 40; // pixels per grid cell
const MIN_GRID_CELLS = 8;
const MAX_GRID_CELLS = 24;



export function GardenPlannerScreen({ onBack, onNavigate }: { onBack: () => void; onNavigate?: (tab: string) => void }) {
  const [isImmersive, setIsImmersive] = useState(false);
  const [efficiencyScore, setEfficiencyScore] = useState<EfficiencyScore | null>(null);
  const [, setSuggestions] = useState<SuggestedChange[]>([]);

  // Create service instances once using useMemo
  const efficiencyEngine = useMemo(() => new EfficiencyEngine(PLANT_SPECIES_DATA), []);

  useSafeAreaInsets();
  // Garden state
  const [gardens, setGardens] = useState<Garden[]>([]);
  const [selectedGardenId, setSelectedGardenId] = useState<string | null>(null);
  // Keep only the selected bed ID; the full bed object is derived via memo
  const [selectedBedId, setSelectedBedId] = useState<string | null>(null);
  // Dropdown selection from API plants
  const [dropdownPlant, setDropdownPlant] = useState<Plant | null>(null);
  const [showDropdownModal, setShowDropdownModal] = useState(false);
  const [isEditing] = useState(false);
  // Placement mode: tap a grid cell to place this plant
  const [plantToPlace, setPlantToPlace] = useState<Plant | null>(null);

  // Duplicate state block removed – using the single source of truth defined earlier.

  // UI state
  const [showPlantLibrary, setShowPlantLibrary] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showBedModal, setShowBedModal] = useState(false);
  const [showSunlightOverlay] = useState(false);
  const [scale] = useState(1);
  const [selectedPlant, setSelectedPlant] = useState<Plant | null>(null);
  const [showPlantDetails, setShowPlantDetails] = useState(false);
  const [showCompanionSuggestions, setShowCompanionSuggestions] = useState(false);
  const [showHarvestTimeline, setShowHarvestTimeline] = useState(false);
  const [showSeasonalPlan, setShowSeasonalPlan] = useState(false);
  const [currentWeather, setCurrentWeather] = useState<any>(null);
  // API plant library state
  const [apiPlants, setApiPlants] = useState<Plant[]>([]);
  const [isLoadingPlants, setIsLoadingPlants] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // New bed form
  const [newBedName, setNewBedName] = useState('');
  const [newBedWidth, setNewBedWidth] = useState('8');
  const [newBedHeight, setNewBedHeight] = useState('6');

  const [activeTheme, setActiveTheme] = useState<'dark-soil' | 'light-soil' | 'grass'>('dark-soil');
  const [showThemePicker, setShowThemePicker] = useState(false);

  // Plant Library panel position for dragging
  const libraryPanX = useRef(new Animated.Value(0)).current;
  const libraryPanY = useRef(new Animated.Value(0)).current;
  const [libraryOffset, setLibraryOffset] = useState({ x: 0, y: 0 });


  const [, setIsDragging] = useState(false);
  const [, setDraggingItemId] = useState<string | null>(null);

  const [isResizing, setIsResizing] = useState(false);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const translateXAnim = useRef(new Animated.Value(0)).current;
  const translateYAnim = useRef(new Animated.Value(0)).current;
  // Pinch/pan saved origins
  const savedScale = useRef(1);
  const savedTranslateX = useRef(0);
  const savedTranslateY = useRef(0);

  const fadeAnim = useMemo(() => new Animated.Value(0), []);

  const matchesCategory = useCallback((plant: Plant, categoryId: string) => {
    const name = plant.name.toLowerCase();
    const sciName = plant.scientificName?.toLowerCase() ?? '';
    const nameMatches = (pattern: RegExp) => pattern.test(name) || pattern.test(sciName);
    const typeIn = (...types: PlantType[]) => types.includes(plant.type);

    switch (categoryId) {
      case 'all':
        return true;
      case 'vegetable':
        return typeIn('vegetable', 'root', 'vine');
      case 'herb':
        return typeIn('herb');
      case 'fruit':
        return typeIn('fruit');
      case 'flower':
        return typeIn('flower');
      case 'shrub':
        return typeIn('shrub');
      case 'roots':
        return typeIn('root') || nameMatches(/carrot|beet|radish|turnip|parsnip|rutabaga|potato|yam|ginger|turmeric/);
      case 'leafy':
        return typeIn('vegetable') && nameMatches(/lettuce|spinach|kale|chard|greens|cabbage|arugula|bok choy|collard|mustard/);
      case 'fruiting':
        return (typeIn('vegetable', 'vine') && nameMatches(/tomato|pepper|eggplant|cucumber|squash|pumpkin|okra|bean|pea|melon|zucchini|corn/));
      case 'culinary':
        return typeIn('herb') && nameMatches(/basil|parsley|cilantro|mint|rosemary|thyme|sage|oregano|dill|chive|tarragon|lemongrass/);
      case 'medicinal':
        return typeIn('herb') && nameMatches(/lavender|echinacea|chamomile|lemongrass|sage|mint|aloe|calendula|comfrey|yarrow|ginseng|valerian/);
      default:
        return plant.type === categoryId;
    }
  }, []);

  // Plant Library drag gesture using PanResponder
  const libraryPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        libraryPanX.setOffset(libraryOffset.x);
        libraryPanY.setOffset(libraryOffset.y);
        libraryPanX.setValue(0);
        libraryPanY.setValue(0);
      },
      onPanResponderMove: Animated.event(
        [null, { dx: libraryPanX, dy: libraryPanY }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: (_: GestureResponderEvent, gesture: PanResponderGestureState) => {
        libraryPanX.flattenOffset();
        libraryPanY.flattenOffset();
        setLibraryOffset({
          x: libraryOffset.x + gesture.dx,
          y: libraryOffset.y + gesture.dy,
        });
      },
    })
  ).current;

  const selectedGarden = useMemo(() => {
    return gardens.find((g: Garden) => g.id === selectedGardenId);
  }, [gardens, selectedGardenId]);

  const selectedBed = useMemo(() => {
    if (!selectedGarden) return null;
    return selectedGarden.beds.find((b: GardenBed) => b.id === selectedBedId);
  }, [selectedGarden, selectedBedId]);

  useEffect(() => {
    loadGardens();
    loadWeatherData();
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    if (selectedBed) {
      // Map GardenBed to LayoutPlan for the engine
      const layoutPlan = {
        id: selectedBed.id,
        versionId: '1',
        gardenSpaceId: selectedBed.id,
        name: selectedBed.name,
        plantInstances: selectedBed.plants.map((p: PlantedItem) => ({
          id: p.id,
          speciesId: p.plantId,
          x: p.x,
          y: p.y
        })),
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const gardenSpace = {
        id: selectedBed.id,
        name: selectedBed.name,
        width: selectedBed.width,
        height: selectedBed.height,
        orientation: (selectedBed.sunlightDirection || 'south') as any,
        sunProfile: 'full-sun' as any,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const score = efficiencyEngine.calculateEfficiencyScore(layoutPlan, gardenSpace);
      const newSuggestions = efficiencyEngine.generateSuggestions(layoutPlan, gardenSpace);

      setEfficiencyScore(score);
      setSuggestions(newSuggestions);
    }
  }, [selectedBed?.plants, selectedBedId]);

  // Load plants from Perenual API when category changes (only when library is open)
  useEffect(() => {
    if (!showPlantLibrary) return;
    if (searchQuery.trim()) return; // let search handler manage this
    loadApiPlants(selectedCategory);
  }, [selectedCategory, showPlantLibrary]);

  const loadApiPlants = async (category: string) => {
    setIsLoadingPlants(true);
    try {
      const results = await fetchPlantsByCategory(category);
      const mappedPlants = results.map(mapApiPlantToGrid);
      console.log(`[GardenPlanner] Mapped ${mappedPlants.length} plants for category: ${category}`);
      console.log(`[GardenPlanner] First plant:`, mappedPlants[0]);
      setApiPlants(mappedPlants);
    } catch (error) {
      console.error('[GardenPlanner] Error loading plants:', error);
      setApiPlants([]);
    } finally {
      setIsLoadingPlants(false);
    }
  };

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (!text.trim()) {
      loadApiPlants(selectedCategory);
      return;
    }
    searchTimerRef.current = setTimeout(async () => {
      setIsLoadingPlants(true);
      try {
        const results = await searchPlantsApi(text.trim());
        setApiPlants(results.map(mapApiPlantToGrid));
      } catch {
        setApiPlants([]);
      } finally {
        setIsLoadingPlants(false);
      }
    }, 500);
  };

  const loadWeatherData = async () => {
    try {
      const weather = await getCurrentWeather();
      setCurrentWeather(weather);
    } catch (error) {
      console.log('Weather data unavailable');
    }
  };

  const loadGardens = async () => {
    const loaded = await getGardens();
    setGardens(loaded);

    if (loaded.length > 0 && !selectedGardenId) {
      setSelectedGardenId(loaded[0].id);
      if (loaded[0].beds.length > 0) {
        setSelectedBedId(loaded[0].beds[0].id);
      }
    }
  };



  // Plants come from Perenual API; apiPlants is kept in state

  const handleCreateBed = async () => {
    if (!selectedGardenId || !newBedName.trim()) return;

    const width = parseInt(newBedWidth) || 8;
    const height = parseInt(newBedHeight) || 6;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    await addGardenBed(selectedGardenId, {
      name: newBedName.trim(),
      width: Math.min(Math.max(width, MIN_GRID_CELLS), MAX_GRID_CELLS),
      height: Math.min(Math.max(height, MIN_GRID_CELLS), MAX_GRID_CELLS),
      plants: [],
      sunlightDirection: 'south',
    });

    await loadGardens();
    setShowBedModal(false);
    setNewBedName('');
    setNewBedWidth('8');
    setNewBedHeight('6');
  };

  const handleDeleteBed = async (bedId: string) => {
    if (!selectedGardenId) return;

    Alert.alert(
      'Delete Bed',
      'Are you sure you want to delete this garden bed? All plants in it will be removed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            await deleteGardenBed(selectedGardenId, bedId);
            await loadGardens();
            if (selectedBedId === bedId) {
              const garden = gardens.find((g: Garden) => g.id === selectedGardenId);
              const remainingBeds = garden?.beds.filter((b: GardenBed) => b.id !== bedId);
              setSelectedBedId(remainingBeds?.[0]?.id || null);
            }
          },
        },
      ]
    );
  };

  const handleAddPlant = async (plant: Plant, x: number, y: number) => {
    if (!selectedGardenId || !selectedBedId) return;

    // Check if position is valid (within bounds and no overlap)
    const bed = selectedBed;
    if (!bed) return;

    if (x < 0 || y < 0 || x + plant.width > bed.width || y + plant.height > bed.height) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    // Check for overlap with existing plants
    const hasOverlap = bed.plants.some((p: PlantedItem) => {
      const pPlant = getPlantById(p.plantId);
      if (!pPlant) return false;
      return !(
        x + plant.width <= p.x ||
        x >= p.x + pPlant.width ||
        y + plant.height <= p.y ||
        y >= p.y + pPlant.height
      );
    });

    if (hasOverlap) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    await addPlantToBed(selectedGardenId, selectedBedId, {
      plantId: plant.id,
      x,
      y,
      growthStage: 'seed',
      health: 'healthy',
    });

    await loadGardens();
  };

  // Tap a grid cell to place the selected plant
  const handleGridCellTap = (cellX: number, cellY: number) => {
    if (!plantToPlace || !selectedBed) return;
    handleAddPlant(plantToPlace, cellX, cellY);
    // Stay in placement mode so user can place multiple of the same plant
  };

  // Combine built-in library with API plants for the sidebar
  const allPlants = useMemo(() => {
    const builtIn = plantLibrary.filter(p => {
      if (!matchesCategory(p, selectedCategory)) return false;
      return !apiPlants.some((ap: Plant) => ap.id === p.id);
    });
    const combined = [...builtIn, ...apiPlants];
    console.log(`[GardenPlanner] allPlants: ${combined.length} total (${builtIn.length} built-in + ${apiPlants.length} API)`);
    return combined;
  }, [apiPlants, matchesCategory, plantLibrary, selectedCategory]);

  const handleMovePlant = async (plantedItemId: string, newX: number, newY: number) => {
    if (!selectedGardenId || !selectedBedId) return;

    const bed = selectedBed;
    if (!bed) return;

    const plantedItem = bed.plants.find((p: PlantedItem) => p.id === plantedItemId);
    if (!plantedItem) return;

    const plant = getPlantById(plantedItem.plantId);
    if (!plant) return;

    // Check bounds
    if (newX < 0 || newY < 0 || newX + plant.width > bed.width || newY + plant.height > bed.height) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    // Check overlap with other plants
    const hasOverlap = bed.plants.some((p: PlantedItem) => {
      if (p.id === plantedItemId) return false;
      const pPlant = getPlantById(p.plantId);
      if (!pPlant) return false;
      return !(
        newX + plant.width <= p.x ||
        newX >= p.x + pPlant.width ||
        newY + plant.height <= p.y ||
        newY >= p.y + pPlant.height
      );
    });

    if (hasOverlap) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    await updatePlantedItem(selectedGardenId, selectedBedId, plantedItemId, {
      x: newX,
      y: newY,
    });

    await loadGardens();
  };

  const handleRemovePlant = async (plantedItemId: string) => {
    if (!selectedGardenId || !selectedBedId) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await removePlantFromBed(selectedGardenId, selectedBedId, plantedItemId);
    await loadGardens();
  };

  // Enlarge bed by 5 feet in each direction and persist to storage
  const handleEnlargeBed = async () => {
    if (!selectedBed || !selectedGardenId) return;
    const newWidth = selectedBed.width + 5;
    const newHeight = selectedBed.height + 5;
    await updateGardenBed(selectedGardenId, selectedBed.id, { width: newWidth, height: newHeight });
    await loadGardens();
  };

  // Shrink bed by 5 feet in each direction (min 4ft)
  const handleShrinkBed = async () => {
    if (!selectedBed || !selectedGardenId) return;
    const newWidth = Math.max(4, selectedBed.width - 5);
    const newHeight = Math.max(4, selectedBed.height - 5);
    await updateGardenBed(selectedGardenId, selectedBed.id, { width: newWidth, height: newHeight });
    await loadGardens();
  };

  // Resize bed to exact dimensions (from drag handles)
  const handleResizeBed = async (newWidth: number, newHeight: number) => {
    if (!selectedBed || !selectedGardenId) return;
    const w = Math.max(4, Math.min(100, Math.round(newWidth)));
    const h = Math.max(4, Math.min(100, Math.round(newHeight)));
    await updateGardenBed(selectedGardenId, selectedBed.id, { width: w, height: h });
    await loadGardens();
  };


  // Animated style for the pinch/pan transform on the grid
  const gridAnimatedStyle = {
    transform: [
      { translateX: translateXAnim },
      { translateY: translateYAnim },
      { scale: scaleAnim },
    ],
  };

  // Pinch gesture for zooming the grid
  const pinchGesture = Gesture.Pinch()
    .onStart(() => {
      // @ts-ignore - accessing private _value for immediate read
      savedScale.current = scaleAnim._value;
    })
    .onUpdate((e) => {
      scaleAnim.setValue(savedScale.current * e.scale);
    })
    .onEnd(() => {
      // Snap to nearest nice value if close
      // @ts-ignore - accessing private _value for immediate read
      const snapped = Math.round(scaleAnim._value * 4) / 4;
      const finalScale = Math.min(3, Math.max(0.3, snapped));
      Animated.spring(scaleAnim, {
        toValue: finalScale,
        useNativeDriver: true,
      }).start();
    });

  // Two-finger pan gesture for moving the grid viewport
  const panViewGesture = Gesture.Pan()
    .minPointers(2)
    .onStart(() => {
      // @ts-ignore - accessing private _value for immediate read
      savedTranslateX.current = translateXAnim._value;
      // @ts-ignore - accessing private _value for immediate read
      savedTranslateY.current = translateYAnim._value;
    })
    .onUpdate((e) => {
      translateXAnim.setValue(savedTranslateX.current + e.translationX);
      translateYAnim.setValue(savedTranslateY.current + e.translationY);
    });

  // Compose pinch and pan together
  const gridViewGesture = Gesture.Simultaneous(pinchGesture, panViewGesture);

  const renderThemePicker = () => (
    <Modal visible={showThemePicker} animationType="fade" transparent>
      <Pressable style={styles.modalOverlay} onPress={() => setShowThemePicker(false)}>
        <View style={styles.themePickerContent}>
          <Text style={styles.modalTitle}>Select Terrain</Text>
          <View style={styles.themeOptions}>
            {(['dark-soil', 'light-soil', 'grass'] as const).map(t => (
              <Pressable
                key={t}
                style={[styles.themeOption, activeTheme === t && styles.themeOptionSelected]}
                onPress={() => {
                  setActiveTheme(t);
                  setShowThemePicker(false);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <View style={[styles.themePreview, {
                  backgroundColor: t === 'dark-soil' ? '#5D4037' : t === 'light-soil' ? '#8D6E63' : '#4CAF50'
                }]} />
                <Text style={styles.themeOptionText}>{t.replace('-', ' ').toUpperCase()}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Pressable>
    </Modal>
  );

  const handleResetView = () => {
    Animated.parallel([
      Animated.spring(translateXAnim, { toValue: 0, useNativeDriver: true }),
      Animated.spring(translateYAnim, { toValue: 0, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }),
    ]).start();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleFitToScreen = () => {
    if (!selectedBed) return;
    const padding = 40;
    const availableWidth = SCREEN_WIDTH - padding;
    const availableHeight = Dimensions.get('window').height - 300;
    const gardenWidth = selectedBed.width * GRID_SIZE;
    const gardenHeight = selectedBed.height * GRID_SIZE;

    const scaleX = availableWidth / gardenWidth;
    const scaleY = availableHeight / gardenHeight;
    const newScale = Math.min(scaleX, scaleY, 2);

    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: newScale, useNativeDriver: true }),
      Animated.spring(translateXAnim, { toValue: 0, useNativeDriver: true }),
      Animated.spring(translateYAnim, { toValue: 0, useNativeDriver: true }),
    ]).start();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };


  const renderGrid = () => {
    if (!selectedBed) {
      return (
        <View style={styles.emptyGridState}>
          <Text style={styles.emptyGridIcon}>🌱</Text>
          <Text style={styles.emptyGridTitle}>No Garden Bed Selected</Text>
          <Text style={styles.emptyGridText}>
            Create a garden bed to start planning your layout
          </Text>
          <Pressable
            style={styles.createBedButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowBedModal(true);
            }}
          >
            <Text style={styles.createBedButtonText}>Create Garden Bed</Text>
          </Pressable>
        </View>
      );
    }

    const bed = selectedBed;
    const cellSize = GRID_SIZE * scale;
    const gridWidth = bed.width * cellSize;
    const gridHeight = bed.height * cellSize;
    const RULER_SIZE = 24;

    // Resize handle gestures
    const rightResizeGesture = Gesture.Pan()
      .onBegin(() => {
        setIsResizing(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      })
      .onEnd((e) => {
        const deltaCells = Math.round(e.translationX / cellSize);
        handleResizeBed(bed.width + deltaCells, bed.height);
        setIsResizing(false);
      });

    const bottomResizeGesture = Gesture.Pan()
      .onBegin(() => {
        setIsResizing(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      })
      .onEnd((e) => {
        const deltaCells = Math.round(e.translationY / cellSize);
        handleResizeBed(bed.width, bed.height + deltaCells);
        setIsResizing(false);
      });

    const cornerResizeGesture = Gesture.Pan()
      .onBegin(() => {
        setIsResizing(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      })
      .onEnd((e) => {
        const deltaX = Math.round(e.translationX / cellSize);
        const deltaY = Math.round(e.translationY / cellSize);
        handleResizeBed(bed.width + deltaX, bed.height + deltaY);
        setIsResizing(false);
      });

    const themeColors = {
      'dark-soil': '#5D4037',
      'light-soil': '#8D6E63',
      'grass': '#4CAF50',
    };

    return (
      <View style={styles.gridContainer}>
        {/* Bed info bar */}
        {!isImmersive && (
          <View style={styles.bedInfoBar}>
            <Text style={styles.bedInfoText}>{bed.name}</Text>
            <Text style={styles.bedInfoDim}>{bed.width}ft × {bed.height}ft</Text>
            <Text style={styles.bedInfoPlants}>{bed.plants.length} plants</Text>
            <View style={[styles.bedSunBadge]}>
              <Text style={styles.bedSunText}>☀ {bed.sunlightDirection?.toUpperCase()}</Text>
            </View>
            <Pressable style={styles.resetViewButton} onPress={handleResetView}>
              <RotateCcw size={14} color={theme.colors.TextPrimary} style={{ opacity: 0.7, marginRight: 4 }} />
              <Text style={styles.resetViewText}>Reset</Text>
            </Pressable>
          </View>
        )}

        {/* Canvas wrapper with rulers */}
        <View style={{ flexDirection: 'row' }}>
          {/* Left vertical ruler */}
          {!isImmersive && (
            <View style={[styles.ruler, { width: RULER_SIZE, height: gridHeight + RULER_SIZE }]}>
              <View style={{ height: RULER_SIZE }} />
              {Array.from({ length: bed.height }).map((_, i) => (
                <View key={i} style={[styles.rulerCell, { height: cellSize, width: RULER_SIZE }]}>
                  {i % 2 === 0 && (
                    <Text style={styles.rulerLabel}>{i + 1}</Text>
                  )}
                  <View style={styles.rulerTick} />
                </View>
              ))}
            </View>
          )}

          <View>
            {/* Top horizontal ruler */}
            {!isImmersive && (
              <View style={[styles.ruler, { height: RULER_SIZE, flexDirection: 'row', width: gridWidth }]}>
                {Array.from({ length: bed.width }).map((_, i) => (
                  <View key={i} style={[styles.rulerCell, { width: cellSize, height: RULER_SIZE, flexDirection: 'column', justifyContent: 'flex-end' }]}>
                    {i % 2 === 0 && (
                      <Text style={styles.rulerLabel}>{i + 1}ft</Text>
                    )}
                    <View style={[styles.rulerTick, { width: 1, height: 6, alignSelf: 'flex-start', marginLeft: 0 }]} />
                  </View>
                ))}
              </View>
            )}

            {/* Main grid canvas */}
            <View style={[
              styles.grid,
              {
                width: gridWidth,
                height: gridHeight,
                backgroundColor: themeColors[activeTheme as keyof typeof themeColors]
              }
            ]}>
              {/* Grid lines */}
              {showSunlightOverlay && (
                <View
                  style={[
                    styles.gridLineVertical,
                    { left: 0, width: gridWidth, height: gridHeight, backgroundColor: 'rgba(255,255,255,0.05)' }
                  ]}
                />
              )}

              {/* Tappable grid cell overlays for placing plants */}
              {plantToPlace && Array.from({ length: bed.height }).map((_, row) =>
                Array.from({ length: bed.width }).map((_, col) => (
                  <Pressable
                    key={`cell-${row}-${col}`}
                    style={{
                      position: 'absolute',
                      left: col * cellSize,
                      top: row * cellSize,
                      width: cellSize,
                      height: cellSize,
                      zIndex: 10,
                    }}
                    onPress={() => handleGridCellTap(col, row)}
                  >
                    <View style={{
                      flex: 1,
                      borderWidth: 1,
                      borderColor: 'rgba(255, 255, 255, 0.2)',
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    }} />
                  </Pressable>
                ))
              )}

              {/* Minor grid lines (every cell) */}
              {Array.from({ length: bed.width + 1 }).map((_, i) => (
                <View
                  key={`v-${i}`}
                  style={[
                    styles.gridLineVertical,
                    {
                      left: i * cellSize,
                      height: gridHeight,
                      backgroundColor: i % 4 === 0
                        ? 'rgba(255,255,255,0.3)'
                        : 'rgba(255,255,255,0.1)',
                      width: i % 4 === 0 ? 1.5 : 1,
                    },
                  ]}
                />
              ))}
              {Array.from({ length: bed.height + 1 }).map((_, i) => (
                <View
                  key={`h-${i}`}
                  style={[
                    styles.gridLineHorizontal,
                    {
                      top: i * cellSize,
                      width: gridWidth,
                      backgroundColor: i % 4 === 0
                        ? 'rgba(255,255,255,0.3)'
                        : 'rgba(255,255,255,0.1)',
                      height: i % 4 === 0 ? 1.5 : 1,
                    },
                  ]}
                />
              ))}

              {/* Sunlight overlay */}
              {showSunlightOverlay && (
                <View style={styles.sunlightOverlay} pointerEvents="none">
                  <View style={[styles.shadeZone, { top: 0, height: gridHeight * 0.25, width: gridWidth }]} />
                  <View style={[styles.sunZone, { top: gridHeight * 0.25, height: gridHeight * 0.75, width: gridWidth }]} />
                  <View style={styles.sunIndicator}>
                    <Text style={styles.sunEmoji}>☀</Text>
                    <Text style={styles.sunText}>Sun from {bed.sunlightDirection}</Text>
                  </View>
                </View>
              )}

              {/* Compass rose */}
              <View style={styles.compassRose} pointerEvents="none">
                <Text style={styles.compassN}>N</Text>
                <View style={styles.compassCross}>
                  <Text style={styles.compassDir}>W</Text>
                  <View style={styles.compassDot} />
                  <Text style={styles.compassDir}>E</Text>
                </View>
                <Text style={styles.compassN}>S</Text>
              </View>

              {/* Planted items */}
              {bed.plants.map((plantedItem: PlantedItem) => {
                const plant = getPlantById(plantedItem.plantId) ||
                  apiPlants.find((p: Plant) => p.id === plantedItem.plantId);
                if (!plant) return null;

                const itemWidth = plant.width * cellSize;
                const itemHeight = plant.height * cellSize;
                const itemX = plantedItem.x * cellSize;
                const itemY = plantedItem.y * cellSize;

                const companionStatuses = bed.plants
                  .filter((p: PlantedItem) => p.id !== plantedItem.id)
                  .map((p: PlantedItem) => {
                    const op = getPlantById(p.plantId);
                    return op ? getCompanionStatus(plant.id, op.id) : 'neutral';
                  });
                const hasCompanions = companionStatuses.includes('companion');
                const hasAntagonists = companionStatuses.includes('antagonist');

                const dragGesture = Gesture.Pan()
                  .enabled(isEditing)
                  .onBegin(() => {
                    setIsDragging(true);
                    setDraggingItemId(plantedItem.id);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  })
                  .onUpdate(() => { })
                  .onEnd((event) => {
                    const newX = plantedItem.x + Math.round(event.translationX / cellSize);
                    const newY = plantedItem.y + Math.round(event.translationY / cellSize);
                    handleMovePlant(plantedItem.id, newX, newY);
                    setIsDragging(false);
                    setDraggingItemId(null);
                  });

                const ringColor = hasAntagonists ? '#FF4444' : hasCompanions ? '#44FF88' : 'transparent';

                return (
                  <View key={plantedItem.id}>
                    <GestureDetector gesture={dragGesture}>
                      <View
                        style={[
                          styles.plantedItem,
                          {
                            left: itemX,
                            top: itemY,
                            width: itemWidth,
                            height: itemHeight,
                            borderColor: ringColor,
                            borderWidth: (hasCompanions || hasAntagonists) ? 2 : 1,
                          },
                        ]}
                      >
                        <Pressable
                          style={styles.plantedItemInner}
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            setSelectedPlant(plant);
                            setShowPlantDetails(true);
                          }}
                          onLongPress={() => {
                            if (isEditing) {
                              Alert.alert('Remove Plant', `Remove ${plant.name}?`, [
                                { text: 'Cancel', style: 'cancel' },
                                { text: 'Remove', style: 'destructive', onPress: () => handleRemovePlant(plantedItem.id) },
                              ]);
                            }
                          }}
                        >
                          {/* Thumbnail or color circle */}
                          {plant.thumbnailUrl ? (
                            <Image
                              source={{ uri: plant.thumbnailUrl }}
                              style={[styles.plantedThumb, { width: Math.min(itemWidth - 8, 40 * scale), height: Math.min(itemHeight - 20, 40 * scale) }]}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={[styles.plantedIconCircle, { backgroundColor: plant.color }]}>
                              <Text style={{ fontSize: Math.min(16 * scale, 22) }}>{plant.icon}</Text>
                            </View>
                          )}
                          {/* Name */}
                          <Text style={[styles.plantedItemName, { fontSize: Math.max(8, 9 * scale) }]} numberOfLines={1}>
                            {plant.name}
                          </Text>
                          {/* Badge strip */}
                          <View style={styles.plantedBadgeRow}>
                            <View style={[styles.plantedTypeDot, { backgroundColor: plant.color }]} />
                            {plant.daysToHarvest && (
                              <Text style={styles.plantedBadgeTxt}>{plant.daysToHarvest}d</Text>
                            )}
                          </View>
                        </Pressable>
                        {/* Size label */}
                        <View style={styles.plantedSizeLabel} pointerEvents="none">
                          <Text style={styles.plantedSizeTxt}>{plant.width}×{plant.height}ft</Text>
                        </View>
                      </View>
                    </GestureDetector>
                  </View>
                );
              })}

              {/* Right edge resize handle */}
              <GestureDetector gesture={rightResizeGesture}>
                <View style={[styles.resizeHandleRight, { left: gridWidth - 4, height: gridHeight }]}>
                  <View style={styles.resizeHandleLine} />
                  <Text style={styles.resizeHandleIcon}>⇔</Text>
                  <View style={styles.resizeHandleLine} />
                </View>
              </GestureDetector>

              {/* Bottom edge resize handle */}
              <GestureDetector gesture={bottomResizeGesture}>
                <View style={[styles.resizeHandleBottom, { top: gridHeight - 4, width: gridWidth }]}>
                  <View style={styles.resizeHandleLineH} />
                  <Text style={styles.resizeHandleIcon}>⇕</Text>
                  <View style={styles.resizeHandleLineH} />
                </View>
              </GestureDetector>

              {/* Corner resize handle */}
              <GestureDetector gesture={cornerResizeGesture}>
                <View style={[styles.resizeHandleCorner, { left: gridWidth - 18, top: gridHeight - 18 }]}>
                  <Text style={styles.resizeCornerIcon}>⤡</Text>
                </View>
              </GestureDetector>
            </View>
          </View>
        </View>

        {/* Resize indicator */}
        {isResizing && (
          <View style={styles.resizeIndicator}>
            <Text style={styles.resizeIndicatorText}>Drag to resize • {bed.width}ft × {bed.height}ft</Text>
          </View>
        )}
      </View>
    );
  };

  // Dropdown modal for adding a plant from the API list
  const renderDropdownModal = () => (
    <Modal visible={showDropdownModal} animationType="slide" transparent={true} onRequestClose={() => setShowDropdownModal(false)}>
      <View style={styles.dropdownOverlay}>
        <View style={styles.dropdownContainer}>
          <Text style={styles.dropdownTitle}>Select Plant to Place</Text>
          <ScrollView style={{ maxHeight: 200 }}>
            {allPlants.map((pl: Plant) => (
              <Pressable
                key={pl.id}
                style={{
                  padding: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(0,0,0,0.1)',
                  backgroundColor: dropdownPlant?.id === pl.id ? theme.colors.Accent + '20' : 'transparent',
                }}
                onPress={() => setDropdownPlant(pl)}
              >
                <Text style={{
                  fontSize: 15,
                  color: theme.colors.TextPrimary,
                  fontFamily: theme.fonts.telemetry.family,
                }}>{pl.icon} {pl.name}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <View style={styles.dropdownButtons}>
            <Pressable style={styles.dropdownButton} onPress={() => setShowDropdownModal(false)}>
              <Text style={styles.dropdownButtonText}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.dropdownButton} onPress={() => {
              if (dropdownPlant) {
                setPlantToPlace(dropdownPlant);
              }
              setShowDropdownModal(false);
            }}>
              <Text style={styles.dropdownButtonText}>Place on Grid</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
  const renderPlantLibrary = () => (
    <View style={styles.plantLibraryContainer}>
      {/* Header */}
      <View style={styles.plantLibraryHeader}>
        <View>
          <Text style={styles.plantLibraryTitle}>Plant Library</Text>
          <Text style={styles.plantLibrarySubtitle}>via Perenual</Text>
        </View>
        <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setShowPlantLibrary(false); }}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search plants..."
          placeholderTextColor="rgba(0,0,0,0.35)"
          value={searchQuery}
          onChangeText={handleSearchChange}
          returnKeyType="search"
        />
        {isLoadingPlants && <ActivityIndicator size="small" color={theme.colors.Accent} style={{ marginRight: 12 }} />}
      </View>

      {/* Category tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
        <View style={styles.categoryContainer}>
          {PLANT_CATEGORIES.filter(cat => !cat.parent).map((cat) => (
            <Pressable
              key={cat.id}
              style={[styles.categoryButton, selectedCategory === cat.id && styles.categoryButtonSelected]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedCategory(cat.id);
              }}
            >
              <Text style={styles.categoryIcon}>{cat.icon}</Text>
              <Text style={[styles.categoryLabel, selectedCategory === cat.id && styles.categoryLabelSelected]}>
                {cat.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {/* Subcategory tabs - show when parent category has subcategories */}
      {(() => {
        const selectedCat = PLANT_CATEGORIES.find(c => c.id === selectedCategory);
        if (selectedCat?.subcategories && selectedCat.subcategories.length > 0) {
          return (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subcategoryScroll}>
              <View style={styles.categoryContainer}>
                {selectedCat.subcategories.map((subId) => {
                  const subCat = PLANT_CATEGORIES.find(c => c.id === subId);
                  if (!subCat) return null;
                  return (
                    <Pressable
                      key={subCat.id}
                      style={[styles.subcategoryButton, selectedCategory === subCat.id && styles.categoryButtonSelected]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setSelectedCategory(subCat.id);
                      }}
                    >
                      <Text style={styles.categoryIcon}>{subCat.icon}</Text>
                      <Text style={[styles.subcategoryLabel, selectedCategory === subCat.id && styles.categoryLabelSelected]}>
                        {subCat.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          );
        }
        return null;
      })()}

      {/* Plant list */}
      <ScrollView style={styles.plantList} showsVerticalScrollIndicator={false}>
        {(() => {
          const plantsToShow = searchQuery.length === 0 ? allPlants : apiPlants;
          console.log(`[PlantLibrary] Rendering plant list:`, {
            isLoadingPlants,
            searchQuery,
            apiPlantsCount: apiPlants.length,
            allPlantsCount: allPlants.length,
            plantsToShowCount: plantsToShow.length,
            selectedCategory
          });
          return null;
        })()}
        {isLoadingPlants ? (
          Array.from({ length: 5 }).map((_, i) => (
            <View key={i} style={styles.skeletonCard}>
              <View style={styles.skeletonThumb} />
              <View style={styles.skeletonInfo}>
                <View style={styles.skeletonLine} />
                <View style={[styles.skeletonLine, { width: '60%', marginTop: 6 }]} />
                <View style={[styles.skeletonLine, { width: '40%', marginTop: 6 }]} />
              </View>
            </View>
          ))
        ) : (searchQuery.length === 0 ? allPlants : apiPlants).length === 0 ? (
          <Text style={styles.emptyLibraryText}>No plants found. Try a different search.</Text>
        ) : (
          (searchQuery.length === 0 ? allPlants : apiPlants).map((plant: Plant) => (
            <Pressable
              key={plant.id}
              style={[styles.plantCard, plantToPlace?.id === plant.id && { borderColor: theme.colors.Accent, borderWidth: 2 }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedPlant(plant);
                setShowPlantDetails(true);
              }}
            >
              {plant.thumbnailUrl ? (
                <Image source={{ uri: plant.thumbnailUrl }} style={styles.plantThumb} resizeMode="cover" />
              ) : (
                <View style={[styles.plantThumb, styles.plantThumbFallback, { backgroundColor: plant.color + '30' }]}>
                  <Text style={{ fontSize: 22 }}>{plant.icon}</Text>
                </View>
              )}
              <View style={styles.plantInfo}>
                <Text style={styles.plantName} numberOfLines={1}>{plant.name}</Text>
                <Text style={styles.plantScientific} numberOfLines={1}>{plant.scientificName ?? '—'}</Text>
                <View style={styles.plantBadgeRow}>
                  <View style={[styles.plantTypePill, { backgroundColor: plant.color + '25' }]}>
                    <Text style={[styles.plantTypeText, { color: plant.color }]}>{plant.type}</Text>
                  </View>
                  <Text style={styles.plantMetaBadge}>
                    {plant.sun === 'full' ? '☀' : plant.sun === 'partial' ? '⛅' : '🌥'}
                  </Text>
                  <Text style={styles.plantMetaBadge}>
                    {plant.water === 'high' ? '💧💧' : plant.water === 'medium' ? '💧' : '〰'}
                  </Text>
                </View>
                {plant.watering && (
                  <Text style={styles.plantCycleText} numberOfLines={1}>{plant.watering} water • {plant.cycle ?? ''}</Text>
                )}
              </View>
              <Pressable
                style={[styles.addPlantButton, plantToPlace?.id === plant.id && { backgroundColor: theme.colors.Accent }]}
                onPress={() => {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  setPlantToPlace(plant);
                }}
              >
                <Text style={[styles.addPlantButtonText, plantToPlace?.id === plant.id && { color: '#FFF' }]}>{plantToPlace?.id === plant.id ? '✓' : '+'}</Text>
              </Pressable>
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );

  const renderBedSelector = () => (
    <View style={styles.bedSelectorContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.bedTabs}>
          {selectedGarden?.beds.map((bed: GardenBed) => (
            <Pressable
              key={bed.id}
              style={[
                styles.bedTab,
                selectedBedId === bed.id && styles.bedTabSelected,
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedBedId(bed.id);
              }}
            >
              <Text style={[styles.bedTabText, selectedBedId === bed.id && styles.bedTabTextSelected]}>
                {bed.name}
              </Text>
              {isEditing && (
                <Pressable
                  style={styles.deleteBedButton}
                  onPress={() => handleDeleteBed(bed.id)}
                >
                  <Text style={styles.deleteBedText}>×</Text>
                </Pressable>
              )}
            </Pressable>
          ))}

          <Pressable
            style={styles.addBedTab}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowBedModal(true);
            }}
          >
            <Text style={styles.addBedText}>+ New Bed</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );

  const getCompanionSuggestions = () => {
    if (!selectedBed) return [];

    const plantedPlants = selectedBed.plants.map((p: PlantedItem) => getPlantById(p.plantId)).filter((x): x is Plant => Boolean(x));
    const suggestions: { plant: Plant; reason: string; benefit: string }[] = [];

    // Simple companion planting logic based on common pairings
    const companionPairs: { [key: string]: string[] } = {
      'tomato': ['basil', 'marigold', 'lettuce'],
      'basil': ['tomato', 'pepper', 'oregano'],
      'carrot': ['lettuce', 'onion', 'tomato'],
      'lettuce': ['carrot', 'radish', 'strawberry'],
      'pepper': ['basil', 'onion', 'spinach'],
    };

    plantedPlants.forEach(currentPlant => {
      const companions = companionPairs[currentPlant.id] || [];
      companions.forEach(companionId => {
        const companion = getPlantById(companionId);
        if (companion && !plantedPlants.find(p => p.id === companion.id)) {
          suggestions.push({
            plant: companion,
            reason: `Good companion for ${currentPlant.name}`,
            benefit: 'Improves growth and health'
          });
        }
      });
    });

    return suggestions.slice(0, 6);
  };

  const getHarvestTimeline = () => {
    if (!selectedBed) return [];

    const timeline = selectedBed.plants.map((planted: PlantedItem) => {
      const plant = getPlantById(planted.plantId);
      if (!plant) return null;

      const plantedDate = new Date(planted.plantedDate || new Date());
      const daysToHarvest = plant.daysToHarvest || 60;
      const harvestDate = new Date(plantedDate);
      harvestDate.setDate(harvestDate.getDate() + daysToHarvest);

      const today = new Date();
      const daysUntilHarvest = Math.ceil((harvestDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

      return {
        plant,
        plantedDate,
        harvestDate,
        daysUntilHarvest,
        status: (daysUntilHarvest < 0 ? 'ready' : daysUntilHarvest < 7 ? 'soon' : 'growing') as 'ready' | 'soon' | 'growing'
      };
    }).filter((x): x is { plant: Plant; plantedDate: Date; harvestDate: Date; daysUntilHarvest: number; status: 'ready' | 'soon' | 'growing' } => Boolean(x));

    return timeline.sort((a, b) => a.daysUntilHarvest - b.daysUntilHarvest);
  };

  const getSeasonalRecommendations = () => {
    const currentMonth = new Date().getMonth();
    const season = currentMonth >= 2 && currentMonth <= 4 ? 'spring' :
      currentMonth >= 5 && currentMonth <= 7 ? 'summer' :
        currentMonth >= 8 && currentMonth <= 10 ? 'fall' : 'winter';

    const recommendations = {
      spring: [
        'Plant cool-season crops: lettuce, spinach, peas',
        'Start warm-season seeds indoors',
        'Prepare beds with fresh compost',
        'Watch for last frost dates'
      ],
      summer: [
        'Plant heat-loving crops: tomatoes, peppers, eggplant',
        'Water deeply and consistently',
        'Mulch to retain moisture',
        'Monitor for pests and diseases'
      ],
      fall: [
        'Plant fall crops: broccoli, carrots, kale',
        'Harvest remaining summer crops',
        'Plant garlic and onions for next year',
        'Clean up beds and add compost'
      ],
      winter: [
        'Plan next year\'s garden layout',
        'Order seeds for spring',
        'Maintain tools and equipment',
        'Protect perennial plants'
      ]
    };

    return recommendations[season as keyof typeof recommendations] || [];
  };

  const renderCompanionSuggestions = () => {
    if (!showCompanionSuggestions) return null;

    const suggestions = getCompanionSuggestions();

    return (
      <View style={styles.overlayPanel}>
        <View style={styles.overlayHeader}>
          <Text style={styles.overlayTitle}>Companion Planting</Text>
          <Pressable onPress={() => setShowCompanionSuggestions(false)}>
            <Text style={styles.overlayClose}>×</Text>
          </Pressable>
        </View>
        <ScrollView style={styles.overlayContent}>
          {suggestions.length === 0 ? (
            <Text style={styles.overlayEmpty}>No companion suggestions available. Try planting some vegetables first!</Text>
          ) : (
            suggestions.map((suggestion, index) => (
              <View key={index} style={styles.suggestionCard}>
                <View style={styles.suggestionHeader}>
                  <Text style={styles.suggestionPlant}>{suggestion.plant.name}</Text>
                  <Text style={styles.suggestionEmoji}>🌱</Text>
                </View>
                <Text style={styles.suggestionReason}>{suggestion.reason}</Text>
                <Text style={styles.suggestionBenefit}>{suggestion.benefit}</Text>
                <Pressable
                  style={styles.suggestionButton}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    // Add plant to bed logic here
                  }}
                >
                  <Text style={styles.suggestionButtonText}>Add to Bed</Text>
                </Pressable>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    );
  };

  const renderHarvestTimeline = () => {
    if (!showHarvestTimeline) return null;

    const timeline = getHarvestTimeline();

    return (
      <View style={styles.overlayPanel}>
        <View style={styles.overlayHeader}>
          <Text style={styles.overlayTitle}>Harvest Timeline</Text>
          <Pressable onPress={() => setShowHarvestTimeline(false)}>
            <Text style={styles.overlayClose}>×</Text>
          </Pressable>
        </View>
        <ScrollView style={styles.overlayContent}>
          {timeline.length === 0 ? (
            <Text style={styles.overlayEmpty}>No plants in this bed yet!</Text>
          ) : (
            timeline.map((item, index) => {
              if (!item) return null;
              const statusColors = {
                ready: '#4CAF50',
                soon: '#FF9800',
                growing: '#2196F3'
              };

              return (
                <View key={index} style={styles.timelineCard}>
                  <View style={styles.timelineHeader}>
                    <Text style={styles.timelinePlant}>{item.plant.name}</Text>
                    <View style={[styles.timelineStatus, { backgroundColor: statusColors[item.status] }]}>
                      <Text style={styles.timelineStatusText}>{item.status}</Text>
                    </View>
                  </View>
                  <Text style={styles.timelineDate}>
                    {item.status === 'ready' ? 'Ready to harvest!' :
                      item.status === 'soon' ? `${item.daysUntilHarvest} days` :
                        `${item.daysUntilHarvest} days`}
                  </Text>
                  <Text style={styles.timelineHarvestDate}>
                    Harvest by: {item.harvestDate.toLocaleDateString()}
                  </Text>
                </View>
              );
            })
          )}
        </ScrollView>
      </View>
    );
  };

  const renderSeasonalPlan = () => {
    if (!showSeasonalPlan) return null;

    const recommendations = getSeasonalRecommendations();

    return (
      <View style={styles.overlayPanel}>
        <View style={styles.overlayHeader}>
          <Text style={styles.overlayTitle}>Seasonal Planning</Text>
          <Pressable onPress={() => setShowSeasonalPlan(false)}>
            <Text style={styles.overlayClose}>×</Text>
          </Pressable>
        </View>
        <ScrollView style={styles.overlayContent}>
          <View style={styles.weatherCard}>
            {currentWeather ? (
              <>
                <Text style={styles.weatherTemp}>{currentWeather.temperature}°F</Text>
                <Text style={styles.weatherDesc}>{currentWeather.description}</Text>
              </>
            ) : (
              <Text style={styles.weatherDesc}>Weather data unavailable</Text>
            )}
          </View>
          {recommendations.map((rec, index) => (
            <View key={index} style={styles.recommendationCard}>
              <Text style={styles.recommendationText}>• {rec}</Text>
            </View>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderPlantDetailsModal = () => {
    if (!selectedPlant || !showPlantDetails) return null;

    const plant = selectedPlant;

    return (
      <Modal
        visible={showPlantDetails}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPlantDetails(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={[styles.modalIconContainer, { backgroundColor: plant.color + '30' }]}>
                <Text style={styles.modalIcon}>{plant.icon}</Text>
              </View>
              <View style={styles.modalTitleContainer}>
                <Text style={styles.modalTitle}>{plant.name}</Text>
                <Text style={styles.modalSubtitle}>{plant.scientificName}</Text>
              </View>
              <Pressable
                onPress={() => setShowPlantDetails(false)}
                style={styles.modalCloseButton}
              >
                <Text style={styles.modalCloseText}>✕</Text>
              </Pressable>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <View style={styles.detailSection}>
                <Text style={styles.detailLabel}>Size</Text>
                <Text style={styles.detailValue}>
                  {plant.width} × {plant.height} feet • Spacing: {plant.spacing}ft
                </Text>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.detailLabel}>Requirements</Text>
                <View style={styles.requirementRow}>
                  <Text style={styles.requirementItem}>
                    {plant.sun === 'full' ? '☀️' : plant.sun === 'partial' ? '⛅' : '🌥️'} {plant.sun} sun
                  </Text>
                  <Text style={styles.requirementItem}>
                    💧 {plant.water} water
                  </Text>
                </View>
              </View>

              {plant.daysToGermination && plant.daysToHarvest && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Timeline</Text>
                  <Text style={styles.detailValue}>
                    🌱 {plant.daysToGermination} days to sprout{'\n'}
                    🌾 {plant.daysToHarvest} days to harvest
                  </Text>
                </View>
              )}

              <View style={styles.detailSection}>
                <Text style={styles.detailLabel}>Growing Season</Text>
                <View style={styles.seasonContainer}>
                  {plant.season.map((s: string) => (
                    <View key={s} style={styles.seasonBadge}>
                      <Text style={styles.seasonText}>{s}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {plant.companions.length > 0 && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>✅ Good Companions</Text>
                  <View style={styles.companionList}>
                    {plant.companions.map((companionId: string) => {
                      const companion = getPlantById(companionId);
                      return companion ? (
                        <View key={companionId} style={styles.companionBadge}>
                          <Text>{companion.icon} {companion.name}</Text>
                        </View>
                      ) : null;
                    })}
                  </View>
                </View>
              )}

              {plant.antagonists.length > 0 && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>❌ Avoid Planting Near</Text>
                  <View style={styles.companionList}>
                    {plant.antagonists.map((antagonistId: string) => {
                      const antagonist = getPlantById(antagonistId);
                      return antagonist ? (
                        <View key={antagonistId} style={[styles.companionBadge, styles.antagonistBadge]}>
                          <Text>{antagonist.icon} {antagonist.name}</Text>
                        </View>
                      ) : null;
                    })}
                  </View>
                </View>
              )}

              {plant.careTips && plant.careTips.length > 0 && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Care Tips</Text>
                  {plant.careTips.map((tip: string, idx: number) => (
                    <View key={idx} style={styles.tipItem}>
                      <Text style={styles.tipBullet}>•</Text>
                      <Text style={styles.tipText}>{tip}</Text>
                    </View>
                  ))}
                </View>
              )}

              <Pressable
                style={styles.addToGardenButton}
                onPress={() => {
                  if (selectedBed) {
                    const centerX = Math.floor((selectedBed.width - plant.width) / 2);
                    const centerY = Math.floor((selectedBed.height - plant.height) / 2);
                    handleAddPlant(plant, centerX, centerY);
                    setShowPlantDetails(false);
                  }
                }}
              >
                <Text style={styles.addToGardenText}>Add to Garden Bed</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.mainContainer}>
          {/* Professional Header */}
          {!isImmersive && (
            <View style={styles.professionalHeader}>
              <BlurView intensity={80} style={styles.headerBlur} tint="light" />
              <Pressable onPress={onBack} style={styles.backButtonProf}>
                <ChevronRight size={24} color={theme.colors.TextPrimary} style={{ transform: [{ rotate: '180deg' }] }} />
              </Pressable>
              <View style={styles.headerTitleContainer}>
                <View>
                  <Text style={styles.headerTitleProf}>Garden Planner</Text>
                  <Text style={styles.headerSubtitleProf}>{selectedGarden?.name || 'Create Layout'}</Text>
                </View>
              </View>
              <View style={styles.headerRightProf}>
                {onNavigate && (
                  <Pressable 
                    style={styles.seasonalGuideButton} 
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      onNavigate('seasonal');
                    }}
                  >
                    <Text style={styles.seasonalGuideText}>📅</Text>
                  </Pressable>
                )}
                <Pressable style={styles.iconButtonProf} onPress={handleFitToScreen}>
                  <Maximize2 size={20} color={theme.colors.TextPrimary} />
                </Pressable>
                <Pressable style={styles.iconButtonProf} onPress={() => setShowThemePicker(true)}>
                  <Layers size={20} color={theme.colors.TextPrimary} />
                </Pressable>
                {efficiencyScore && (
                  <Pressable
                    style={styles.efficiencyBadgeProf}
                    onPress={() => {
                      Alert.alert(
                        'Efficiency Breakdown',
                        `Overall Score: ${Math.round(efficiencyScore.overall * 100)}%\n\n` +
                        `• Density: ${efficiencyScore.breakdown.densityDetails}\n` +
                        `• Sun Match: ${efficiencyScore.breakdown.sunDetails}\n` +
                        `• Companions: ${efficiencyScore.breakdown.companionDetails}\n` +
                        `• Access Path: ${efficiencyScore.breakdown.accessDetails}`
                      );
                    }}
                  >
                    <Text style={styles.efficiencyTextProf}>{Math.round(efficiencyScore.overall * 100)}%</Text>
                  </Pressable>
                )}
              </View>
            </View>
          )}

          {/* Immersive Toggle */}
          <Pressable
            style={[styles.immersiveToggleProf, isImmersive && { top: 20 }]}
            onPress={() => {
              setIsImmersive(!isImmersive);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }}
          >
            <View>
              {isImmersive ? <Maximize2 size={20} color="white" /> : <Minimize2 size={20} color="white" />}
            </View>
          </Pressable>

          {/* Bed Selector */}
          {!isImmersive && renderBedSelector()}

          {/* Main Content Area */}
          <ScrollView
            style={styles.contentArea}
            contentContainerStyle={styles.contentAreaScrollContent}
            showsVerticalScrollIndicator={true}
            bounces={true}
          >
            {/* Placement mode banner */}
            {plantToPlace && (
              <View style={styles.placementBannerProf}>
                <Text style={styles.placementBannerIconProf}>{plantToPlace.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.placementBannerTitleProf}>Placing {plantToPlace.name}</Text>
                  <Text style={styles.placementBannerHintProf}>Tap grid to plant</Text>
                </View>
                <Pressable
                  style={styles.placementBannerCancelProf}
                  onPress={() => setPlantToPlace(null)}
                >
                  <Text style={styles.placementBannerCancelTextProf}>✕</Text>
                </Pressable>
              </View>
            )}

            {/* Canvas */}
            <GestureDetector gesture={gridViewGesture}>
              <Animated.View style={[styles.gridScroll, gridAnimatedStyle]}>
                <View style={styles.gridScrollContent}>
                  {renderGrid()}
                </View>
              </Animated.View>
            </GestureDetector>
          </ScrollView>

          {/* Plant Library Sidebar — outside ScrollView so it overlays properly */}
          {showPlantLibrary && !isImmersive && (
            <Animated.View
              {...libraryPanResponder.panHandlers}
              style={[
                styles.librarySidebarProf,
                {
                  transform: [
                    { translateX: libraryPanX },
                    { translateY: libraryPanY },
                  ],
                },
              ]}
            >
              <BlurView intensity={80} tint="light" style={{ flex: 1 }}>
                {renderPlantLibrary()}
              </BlurView>
            </Animated.View>
          )}

          {/* Floating Toolbar */}
          {!isImmersive && (
            <View style={styles.floatingToolbarProf}>
              <Pressable
                style={[styles.toolButtonProf, showPlantLibrary && styles.toolButtonActiveProf]}
                onPress={() => setShowPlantLibrary(!showPlantLibrary)}
              >
                <Plus size={20} color={showPlantLibrary ? '#FFF' : theme.colors.TextPrimary} />
                <Text style={[styles.toolButtonLabelProf, showPlantLibrary && { color: '#FFF' }]}>Plants</Text>
              </Pressable>

              <Pressable style={styles.toolButtonProf} onPress={handleEnlargeBed}>
                <Maximize2 size={20} color={theme.colors.TextPrimary} />
                <Text style={styles.toolButtonLabelProf}>Grow</Text>
              </Pressable>

              <Pressable style={styles.toolButtonProf} onPress={handleShrinkBed}>
                <Minimize2 size={20} color={theme.colors.TextPrimary} />
                <Text style={styles.toolButtonLabelProf}>Shrink</Text>
              </Pressable>

              <Pressable style={styles.toolButtonProf} onPress={() => setShowThemePicker(true)}>
                <Layers size={20} color={theme.colors.TextPrimary} />
                <Text style={styles.toolButtonLabelProf}>Terrain</Text>
              </Pressable>

              <Pressable style={styles.toolButtonProf} onPress={handleResetView}>
                <RotateCcw size={20} color={theme.colors.TextPrimary} />
                <Text style={styles.toolButtonLabelProf}>Reset</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Modals */}
        <Modal visible={showBedModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.bedModalContent}>
              <Text style={styles.modalTitle}>New Garden Bed</Text>
              <TextInput
                style={styles.bedInput}
                placeholder="Bed name"
                value={newBedName}
                onChangeText={setNewBedName}
              />
              <View style={styles.dimensionRow}>
                <View style={styles.dimensionInput}>
                  <Text style={styles.dimensionLabel}>Width (ft)</Text>
                  <TextInput
                    style={styles.bedDimensionInput}
                    value={newBedWidth}
                    onChangeText={setNewBedWidth}
                    keyboardType="numeric"
                  />
                </View>
                <Text style={styles.dimensionX}>×</Text>
                <View style={styles.dimensionInput}>
                  <Text style={styles.dimensionLabel}>Height (ft)</Text>
                  <TextInput
                    style={styles.bedDimensionInput}
                    value={newBedHeight}
                    onChangeText={setNewBedHeight}
                    keyboardType="numeric"
                  />
                </View>
              </View>
              <View style={styles.modalButtons}>
                <Pressable style={[styles.modalButton, styles.modalButtonSecondary]} onPress={() => setShowBedModal(false)}>
                  <Text style={styles.modalButtonSecondaryText}>Cancel</Text>
                </Pressable>
                <Pressable style={[styles.modalButton, styles.modalButtonPrimary]} onPress={handleCreateBed}>
                  <Text style={styles.modalButtonPrimaryText}>Create</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        {renderPlantDetailsModal()}
        {renderDropdownModal()}
        {renderCompanionSuggestions()}
        {renderHarvestTimeline()}
        {renderSeasonalPlan()}
        {renderThemePicker()}
      </SafeAreaView>
    </GestureHandlerRootView>
  );
};

export default GardenPlannerScreen;
const styles = StyleSheet.create({
  professionalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    zIndex: 100,
  },
  headerBlur: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  backButtonProf: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitleProf: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.telemetry.family,
    letterSpacing: -0.5,
  },
  headerSubtitleProf: {
    fontSize: 12,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    fontFamily: theme.fonts.telemetry.family,
  },
  headerRightProf: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButtonProf: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  seasonalGuideButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  seasonalGuideText: {
    fontSize: 18,
  },
  efficiencyBadgeProf: {
    backgroundColor: theme.colors.Accent,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    marginLeft: 4,
  },
  efficiencyTextProf: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: theme.fonts.telemetry.family,
  },
  immersiveToggleProf: {
    position: 'absolute',
    right: 20,
    zIndex: 1000,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.Accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  placementBannerProf: {
    position: 'absolute',
    top: 20,
    left: 20,
    right: 20,
    zIndex: 500,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 16,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
    gap: 12,
  },
  placementBannerIconProf: {
    fontSize: 24,
  },
  placementBannerTitleProf: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.telemetry.family,
  },
  placementBannerHintProf: {
    fontSize: 11,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    fontFamily: theme.fonts.telemetry.family,
  },
  placementBannerCancelProf: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placementBannerCancelTextProf: {
    fontSize: 14,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
  },
  librarySidebarProf: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 300,
    backgroundColor: 'transparent',
    zIndex: 400,
    shadowColor: '#000',
    shadowOffset: { width: -4, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
    overflow: 'hidden',
  },
  floatingToolbarProf: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 24,
    padding: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 100,
  },
  toolButtonProf: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 4,
    borderRadius: 16,
  },
  toolButtonActiveProf: {
    backgroundColor: theme.colors.Accent,
  },
  toolButtonAccent: {
    backgroundColor: theme.colors.Accent,
  },
  toolButtonLabelProf: {
    fontSize: 10,
    fontWeight: '600',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.telemetry.family,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.InterfaceBG,
  },
  safeArea: {
    flex: 1,
  },
  mainContainer: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 16,
  },
  backText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
    letterSpacing: -0.3,
  },
  largeTitle: {
    fontSize: 28,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  bedSelectorContainer: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  bedTabs: {
    flexDirection: 'row',
    gap: 8,
  },
  bedTab: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    // Adjust width for larger beds if needed
    minWidth: 80,
  },
  // Scroll containers for the grid
  gridScrollVertical: {
    flex: 1,
  },
  gridScrollHorizontal: {
    flexGrow: 1,
  },
  // Dropdown modal styles
  dropdownOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownContainer: {
    width: '80%',
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    padding: 16,
  },
  dropdownTitle: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    marginBottom: 8,
    color: theme.colors.TextPrimary,
  },
  dropdownButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
    gap: 12,
  },
  dropdownButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: theme.colors.Accent,
    borderRadius: 6,
  },
  dropdownButtonText: {
    color: '#FFF',
    fontFamily: theme.fonts.telemetry.family,
  },

  bedTabSelected: {
    backgroundColor: theme.colors.Accent,
  },
  bedTabText: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.2,
  },
  bedTabTextSelected: {
    color: '#FFFFFF',
  },
  addBedTab: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: theme.colors.Accent,
    borderStyle: 'dashed',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  addBedText: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
    letterSpacing: -0.2,
  },
  deleteBedButton: {
    marginLeft: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBedText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    lineHeight: 18,
  },
  contentArea: {
    flex: 1,
  },
  contentAreaScrollContent: {
    flexGrow: 1,
    paddingBottom: 200,
  },
  gridScrollContainer: {
    flex: 1,
  },
  gridScrollContentContainer: {
    flexGrow: 1,
    paddingBottom: 120,
  },
  gridScroll: {
    flex: 1,
  },
  gridScrollContent: {
    flexGrow: 1,
    padding: 20,
  },
  gridScrollContentVertical: {
    flexGrow: 1,
  },
  gridContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 400,
  },
  emptyGridState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyGridIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyGridTitle: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  emptyGridText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    textAlign: 'center',
    marginBottom: 20,
  },
  createBedButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  createBedButtonText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  grid: {
    backgroundColor: 'rgba(139, 119, 101, 0.25)',
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(160, 140, 120, 0.35)',
  },
  gridLineVertical: {
    position: 'absolute',
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  gridLineHorizontal: {
    position: 'absolute',
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  sunlightOverlay: {
    ...StyleSheet.absoluteFillObject,
    pointerEvents: 'none',
  },
  sunIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  sunEmoji: {
    fontSize: 16,
    marginRight: 4,
  },
  sunText: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  sunZone: {
    backgroundColor: 'rgba(255,215,0,0.15)',
  },
  shadeZone: {
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  plantedItem: {
    position: 'absolute',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    overflow: 'hidden',
  },
  plantedItemIcon: {
    marginBottom: 2,
  },
  plantedItemName: {
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    textAlign: 'center',
    paddingHorizontal: 2,
  },
  companionIndicator: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plantLibraryContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  plantLibraryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  plantLibraryTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
  },
  closeText: {
    fontSize: 20,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
  },
  searchInput: {
    margin: 16,
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  categoryScroll: {
    maxHeight: 60,
  },
  subcategoryScroll: {
    maxHeight: 50,
    marginTop: 8,
  },
  categoryContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 4,
  },
  subcategoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  categoryButtonSelected: {
    backgroundColor: theme.colors.Accent,
  },
  categoryIcon: {
    fontSize: 14,
  },
  categoryLabel: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  subcategoryLabel: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  categoryLabelSelected: {
    color: '#FFFFFF',
  },
  plantList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  plantCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  plantIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  plantIcon: {
    fontSize: 24,
  },
  plantInfo: {
    flex: 1,
  },
  plantName: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 2,
  },
  plantScientific: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    marginBottom: 4,
  },
  plantMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  plantMetaText: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  addPlantButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.Accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPlantButtonText: {
    fontSize: 24,
    color: '#FFFFFF',
    lineHeight: 28,
  },
  toolbarScroll: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 4,
  },
  toolButton: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  toolButtonActive: {
    backgroundColor: theme.colors.InterfaceBG,
  },
  toolButtonIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  toolButtonLabel: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  bedModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 20,
    textAlign: 'center',
  },
  bedInput: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    marginBottom: 16,
  },
  dimensionRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginBottom: 24,
    gap: 12,
  },
  dimensionInput: {
    alignItems: 'center',
  },
  dimensionLabel: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 6,
  },
  bedDimensionInput: {
    width: 70,
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    padding: 12,
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
  },
  dimensionX: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    marginBottom: 12,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonPrimary: {
    backgroundColor: theme.colors.Accent,
  },
  modalButtonPrimaryText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  modalButtonSecondary: {
    backgroundColor: theme.colors.InterfaceBG,
  },
  modalButtonSecondaryText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxHeight: '80%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  modalIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  modalIcon: {
    fontSize: 32,
  },
  modalTitleContainer: {
    flex: 1,
  },
  modalSubtitle: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    fontStyle: 'italic',
  },
  modalCloseButton: {
    padding: 4,
  },
  modalCloseText: {
    fontSize: 20,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
  },
  modalBody: {
    padding: 20,
  },
  detailSection: {
    marginBottom: 16,
  },
  detailLabel: {
    fontSize: 12,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 22,
  },
  requirementRow: {
    flexDirection: 'row',
    gap: 16,
  },
  requirementItem: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  seasonContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  seasonBadge: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  seasonText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    textTransform: 'capitalize',
  },
  companionList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  companionBadge: {
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  antagonistBadge: {
    backgroundColor: '#FFEBEE',
  },
  tipItem: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  tipBullet: {
    fontSize: 14,
    color: theme.colors.Accent,
    marginRight: 8,
    lineHeight: 20,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 20,
  },
  addToGardenButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  addToGardenText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  // Overlay panel styles
  overlayPanel: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 80,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  overlayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  overlayTitle: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
  },
  overlayClose: {
    fontSize: 24,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    padding: 4,
  },
  overlayContent: {
    flex: 1,
    paddingHorizontal: 20,
  },
  overlayEmpty: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    textAlign: 'center',
    marginTop: 40,
    lineHeight: 22,
  },
  // Companion suggestions styles
  suggestionCard: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  suggestionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  suggestionPlant: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.2,
  },
  suggestionEmoji: {
    fontSize: 24,
  },
  suggestionReason: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
    marginBottom: 4,
  },
  suggestionBenefit: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    marginBottom: 12,
    fontStyle: 'italic',
  },
  suggestionButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignSelf: 'flex-start',
  },
  suggestionButtonText: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  // Timeline styles
  timelineCard: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  timelineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  timelinePlant: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.2,
  },
  timelineStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  timelineStatusText: {
    fontSize: 11,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
  timelineDate: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 4,
  },
  timelineHarvestDate: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  // Seasonal planning styles
  weatherCard: {
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  weatherTemp: {
    fontSize: 24,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
  },
  weatherDesc: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
    textAlign: 'center',
  },
  recommendationCard: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  recommendationText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 20,
  },
  // ─── Technical grid canvas styles ─────────────────────────────────────────
  bedInfoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
    paddingBottom: 6,
  },
  bedInfoText: {
    fontSize: 13,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.2,
  },
  bedInfoDim: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.55,
  },
  bedInfoPlants: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    opacity: 0.8,
  },
  bedSunBadge: {
    backgroundColor: '#FFF8E1',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#FFD54F',
  },
  bedSunText: {
    fontSize: 10,
    fontFamily: theme.fonts.headings.family,
    color: '#F57F17',
    letterSpacing: 0.3,
  },
  ruler: {
    backgroundColor: '#2C2416',
    overflow: 'hidden',
  },
  rulerCell: {
    position: 'relative',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  rulerLabel: {
    fontSize: 8,
    fontFamily: theme.fonts.telemetry.family,
    color: 'rgba(255,255,255,0.55)',
    paddingHorizontal: 2,
  },
  rulerTick: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 6,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  soilRow: {
    position: 'absolute',
    height: 3,
    backgroundColor: 'rgba(120, 100, 80, 0.12)',
  },
  compassRose: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 20,
    padding: 4,
  },
  compassN: {
    fontSize: 9,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  compassCross: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  compassDir: {
    fontSize: 8,
    fontFamily: theme.fonts.headings.family,
    color: 'rgba(255,255,255,0.7)',
  },
  compassDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.Accent,
  },
  // ─── Plant token styles ────────────────────────────────────────────────────
  plantedItemInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  plantedThumb: {
    borderRadius: 4,
    marginBottom: 2,
  },
  plantedIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  plantedBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  plantedTypeDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  plantedBadgeTxt: {
    fontSize: 7,
    fontFamily: theme.fonts.telemetry.family,
    color: 'rgba(255,255,255,0.8)',
  },
  plantedSizeLabel: {
    position: 'absolute',
    bottom: 1,
    left: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 3,
    paddingHorizontal: 3,
    paddingVertical: 1,
  },
  plantedSizeTxt: {
    fontSize: 6,
    fontFamily: theme.fonts.telemetry.family,
    color: 'rgba(255,255,255,0.8)',
  },
  // ─── Plant library new styles ──────────────────────────────────────────────
  plantLibrarySubtitle: {
    fontSize: 10,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    opacity: 0.7,
    letterSpacing: 0.2,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 4,
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 10,
  },
  plantThumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
    marginRight: 12,
  },
  plantThumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  plantBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  plantTypePill: {
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  plantTypeText: {
    fontSize: 10,
    fontFamily: theme.fonts.headings.family,
    letterSpacing: 0.2,
    textTransform: 'capitalize',
  },
  plantMetaBadge: {
    fontSize: 12,
  },
  plantCycleText: {
    fontSize: 10,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    marginTop: 3,
    textTransform: 'capitalize',
  },
  emptyLibraryText: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    paddingHorizontal: 20,
  },
  // ─── Skeleton loading styles ───────────────────────────────────────────────
  skeletonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  skeletonThumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.08)',
    marginRight: 12,
  },
  skeletonInfo: {
    flex: 1,
  },
  skeletonLine: {
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(0,0,0,0.08)',
    width: '80%',
  },
  // Reset view button
  resetViewButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(0,0,0,0.06)',
    borderRadius: 8,
    marginLeft: 'auto',
  },
  resetViewText: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
  // Resize handles
  resizeHandleRight: {
    position: 'absolute',
    top: 0,
    width: 20,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 50,
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  resizeHandleLine: {
    width: 2,
    height: 20,
    backgroundColor: theme.colors.Accent,
    borderRadius: 1,
    opacity: 0.6,
  },
  resizeHandleIcon: {
    fontSize: 14,
    color: theme.colors.Accent,
    marginVertical: 2,
  },
  resizeHandleBottom: {
    position: 'absolute',
    left: 0,
    height: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 50,
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  },
  resizeHandleLineH: {
    width: 20,
    height: 2,
    backgroundColor: theme.colors.Accent,
    borderRadius: 1,
    opacity: 0.6,
  },
  resizeHandleCorner: {
    position: 'absolute',
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 60,
    backgroundColor: theme.colors.Accent,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  resizeCornerIcon: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  resizeIndicator: {
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 6,
  },
  resizeIndicatorText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
  },
  // Placement mode banner
  placementBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.3)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    gap: 10,
  },
  placementBannerIcon: {
    fontSize: 28,
  },
  placementBannerTitle: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    fontWeight: '600',
  },
  placementBannerHint: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  placementBannerCancel: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: 'rgba(0,0,0,0.06)',
    borderRadius: 8,
  },
  placementBannerCancelText: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  themePickerContent: {
    backgroundColor: 'white',
    padding: 24,
    borderRadius: 24,
    width: SCREEN_WIDTH - 60,
  },
  themeOptions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 20,
  },
  themeOption: {
    alignItems: 'center',
    gap: 8,
  },
  themeOptionSelected: {
    opacity: 1,
  },
  themePreview: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  themeOptionText: {
    fontSize: 10,
    fontWeight: '700',
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  immersiveToggle: {
    position: 'absolute',
    top: 100,
    right: 20,
    zIndex: 1000,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.Accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  suggestionsList: {
    marginTop: 12,
  },
  suggestionCardEfficiency: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  suggestionHeaderEfficiency: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  suggestionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.headings.family,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  priorityText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  suggestionDescription: {
    fontSize: 14,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    fontFamily: theme.fonts.telemetry.family,
    marginBottom: 12,
  },
  applyButton: {
    backgroundColor: theme.colors.Accent,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: theme.fonts.headings.family,
  },
});

