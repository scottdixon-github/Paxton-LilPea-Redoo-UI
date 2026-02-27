import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MotiView, AnimatePresence } from 'moti';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  TextInput,
  Dimensions,
  Alert,
  Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { 
  ChevronRight, 
  Settings, 
  Plus, 
  Sparkles, 
  Lightbulb, 
  Grid3X3, 
  Layers,
  Maximize2,
  Minimize2
} from 'lucide-react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import {
  GardenSpace,
  LayoutPlan,
  PlantInstance,
  PlantSpecies,
  SuggestedChange,
  LayoutVariant,
  PlacementFeedback,
} from '../types/gardenPlanner';
import { LayoutService } from '../services/layoutService';
import { EfficiencyEngine } from '../services/efficiencyEngine';
import { PLANT_SPECIES_DATA } from '../data/plantSpeciesData';
import { theme } from '../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_SIZE = 40;

export function VirtualGardenScreen({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const [gardenSpaces, setGardenSpaces] = useState<GardenSpace[]>([]);
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(null);
  const [layoutPlan, setLayoutPlan] = useState<LayoutPlan | null>(null);
  const [showSpaceModal, setShowSpaceModal] = useState(false);
  const [showPalette, setShowPalette] = useState(true);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showVariants, setShowVariants] = useState(false);
  const [showGridToggle, setShowGridToggle] = useState(true);
  const [selectedPlantSpecies, setSelectedPlantSpecies] = useState<PlantSpecies | null>(null);
  const [suggestions, setSuggestions] = useState<SuggestedChange[]>([]);
  const [variants, setVariants] = useState<LayoutVariant[]>([]);
  const [isImmersive, setIsImmersive] = useState(false);
  const [activeTheme, setActiveTheme] = useState<'dark-soil' | 'light-soil' | 'grass'>('dark-soil');
  const [showThemePicker, setShowThemePicker] = useState(false);

  const layoutServiceRef = useRef(new LayoutService(PLANT_SPECIES_DATA));
  const efficiencyEngineRef = useRef(new EfficiencyEngine(PLANT_SPECIES_DATA));

  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  useEffect(() => {
    loadGardenSpaces();
  }, []);

  const selectedSpace = useMemo(() => {
    return gardenSpaces.find(s => s.id === selectedSpaceId);
  }, [gardenSpaces, selectedSpaceId]);

  useEffect(() => {
    if (layoutPlan && selectedSpace) {
      updateEfficiencyScore();
      generateSuggestions();
    }
  }, [layoutPlan, selectedSpace]);

  const loadGardenSpaces = async () => {
    const spaces = await layoutServiceRef.current.getGardenSpaces();
    setGardenSpaces(spaces);
    if (spaces.length > 0) {
      setSelectedSpaceId(spaces[0].id);
      loadLayoutForSpace(spaces[0].id);
    }
  };

  const loadLayoutForSpace = async (spaceId: string) => {
    const plans = await layoutServiceRef.current.getLayoutPlans();
    const plan = plans.find(p => p.gardenSpaceId === spaceId);
    if (plan) {
      setLayoutPlan(plan);
    } else {
      const space = gardenSpaces.find(s => s.id === spaceId);
      if (space) {
        const newPlan: LayoutPlan = {
          id: `plan-${Date.now()}`,
          versionId: '1',
          gardenSpaceId: spaceId,
          name: `${space.name} Layout`,
          plantInstances: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        setLayoutPlan(newPlan);
      }
    }
  };

  const updateEfficiencyScore = async () => {
    if (!layoutPlan || !selectedSpace) return;
    const updated = await layoutServiceRef.current.computeEfficiency(layoutPlan, selectedSpace);
    setLayoutPlan(updated);
  };

  const generateSuggestions = () => {
    if (!layoutPlan || !selectedSpace) return;
    const newSuggestions = efficiencyEngineRef.current.generateSuggestions(layoutPlan, selectedSpace);
    setSuggestions(newSuggestions);
  };


  const handleCreateSpace = async (name: string, width: number, height: number) => {
    const newSpace: GardenSpace = {
      id: `space-${Date.now()}`,
      name,
      width,
      height,
      orientation: 'south',
      sunProfile: 'full-sun',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await layoutServiceRef.current.saveGardenSpace(newSpace);
    await loadGardenSpaces();
    setSelectedSpaceId(newSpace.id);
    setShowSpaceModal(false);
  };

  const handlePlacePlant = (x: number, y: number) => {
    if (!selectedPlantSpecies || !layoutPlan) return;

    const newPlant: PlantInstance = {
      id: `plant-${Date.now()}`,
      speciesId: selectedPlantSpecies.id,
      x,
      y,
    };

    const updated = layoutServiceRef.current.addPlantInstance(layoutPlan, newPlant);
    setLayoutPlan(updated);
    layoutServiceRef.current.saveLayoutPlan(updated);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleMovePlant = (plantId: string, newX: number, newY: number) => {
    if (!layoutPlan) return;
    const updated = layoutServiceRef.current.movePlantInstance(layoutPlan, plantId, newX, newY);
    setLayoutPlan(updated);
    layoutServiceRef.current.saveLayoutPlan(updated);
  };

  const handleRemovePlant = (plantId: string) => {
    if (!layoutPlan) return;
    const updated = layoutServiceRef.current.removePlantInstance(layoutPlan, plantId);
    setLayoutPlan(updated);
    layoutServiceRef.current.saveLayoutPlan(updated);
  };

  const handleApplySuggestion = (suggestion: SuggestedChange) => {
    if (!layoutPlan) return;

    let updated = { ...layoutPlan };
    suggestion.changes.forEach(change => {
      if (change.newX !== undefined && change.newY !== undefined) {
        updated = layoutServiceRef.current.movePlantInstance(
          updated,
          change.plantInstanceId,
          change.newX,
          change.newY
        );
      }
    });

    setLayoutPlan(updated);
    layoutServiceRef.current.saveLayoutPlan(updated);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleGenerateVariants = () => {
    if (!selectedSpace) return;
    const selectedSpecies = PLANT_SPECIES_DATA.slice(0, 6);
    const newVariants = layoutServiceRef.current.generateLayoutVariants(selectedSpace, selectedSpecies);
    setVariants(newVariants);
    setShowVariants(true);
  };

  const handleSelectVariant = (variant: LayoutVariant) => {
    setLayoutPlan(variant.layoutPlan);
    layoutServiceRef.current.saveLayoutPlan(variant.layoutPlan);
    setShowVariants(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const getPlacementFeedback = (x: number, y: number, species: PlantSpecies): PlacementFeedback => {
    if (!layoutPlan) return 'good';

    const neighbors = layoutPlan.plantInstances.filter(p => {
      const distance = Math.sqrt(Math.pow(p.x - x, 2) + Math.pow(p.y - y, 2));
      return distance < species.spacingIdeal * 2;
    });

    if (neighbors.length === 0) return 'good';

    const minDistance = Math.min(...neighbors.map(n =>
      Math.sqrt(Math.pow(n.x - x, 2) + Math.pow(n.y - y, 2))
    ));

    if (minDistance < species.spacingMin) return 'overcrowded';
    if (minDistance < species.spacingIdeal) return 'tight';

    const hasConflict = neighbors.some(n => {
      const neighborSpecies = PLANT_SPECIES_DATA.find(s => s.id === n.speciesId);
      return neighborSpecies && species.conflictList.includes(neighborSpecies.id);
    });

    return hasConflict ? 'conflict' : 'good';
  };

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.max(0.5, Math.min(3, e.scale));
    })
    .onEnd(() => {
      scale.value = withSpring(Math.max(0.5, Math.min(3, scale.value)));
    });

  const panGesture = Gesture.Pan()
    .minPointers(2)

  const handleResetView = () => {
    translateX.value = withSpring(0);
    translateY.value = withSpring(0);
    scale.value = withSpring(1);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleFitToScreen = () => {
    if (!selectedSpace) return;
    const padding = 40;
    const availableWidth = SCREEN_WIDTH - padding;
    const availableHeight = Dimensions.get('window').height - 300; // Account for header/toolbar/palette
    const gardenWidth = selectedSpace.width * GRID_SIZE;
    const gardenHeight = selectedSpace.height * GRID_SIZE;
    
    const scaleX = availableWidth / gardenWidth;
    const scaleY = availableHeight / gardenHeight;
    const newScale = Math.min(scaleX, scaleY, 2); // Max 2x scale
    
    scale.value = withSpring(newScale);
    translateX.value = withSpring(0);
    translateY.value = withSpring(0);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const composedGesture = Gesture.Simultaneous(pinchGesture, panGesture);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const renderCanvas = () => {
    if (!selectedSpace || !layoutPlan) {
      return (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🌱</Text>
          <Text style={styles.emptyTitle}>No Garden Space</Text>
          <Text style={styles.emptyText}>Create a garden space to start planning</Text>
          <Pressable style={styles.createButton} onPress={() => setShowSpaceModal(true)}>
            <Text style={styles.createButtonText}>Create Garden Space</Text>
          </Pressable>
        </View>
      );
    }

    const canvasWidth = selectedSpace.width * GRID_SIZE;
    const canvasHeight = selectedSpace.height * GRID_SIZE;

    const themeColors = {
      'dark-soil': '#5D4037',
      'light-soil': '#8D6E63',
      'grass': '#4CAF50',
    };

    return (
      <GestureDetector gesture={composedGesture}>
        <Animated.View style={[styles.canvas, animatedStyle]}>
          <View style={[
            styles.canvasInner, 
            { 
              width: canvasWidth, 
              height: canvasHeight,
              backgroundColor: themeColors[activeTheme]
            }
          ]}>
            {showGridToggle && (
              <>
                {Array.from({ length: selectedSpace.width + 1 }).map((_, i) => (
                  <View
                    key={`v-${i}`}
                    style={[
                      styles.gridLine,
                      {
                        left: i * GRID_SIZE,
                        height: canvasHeight,
                        width: 1,
                        backgroundColor: i % 4 === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)',
                      },
                    ]}
                  />
                ))}
                {Array.from({ length: selectedSpace.height + 1 }).map((_, i) => (
                  <View
                    key={`h-${i}`}
                    style={[
                      styles.gridLine,
                      {
                        top: i * GRID_SIZE,
                        width: canvasWidth,
                        height: 1,
                        backgroundColor: i % 4 === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)',
                      },
                    ]}
                  />
                ))}
              </>
            )}

            {layoutPlan.plantInstances.map(plant => {
              const species = PLANT_SPECIES_DATA.find(s => s.id === plant.speciesId);
              if (!species) return null;

              const radius = (species.spacingIdeal / 2) * GRID_SIZE;
              const feedback = getPlacementFeedback(plant.x, plant.y, species);

              const haloColor =
                feedback === 'good' ? 'rgba(76, 175, 80, 0.4)' :
                feedback === 'tight' ? 'rgba(255, 193, 7, 0.4)' :
                feedback === 'overcrowded' ? 'rgba(244, 67, 54, 0.4)' :
                'rgba(156, 39, 176, 0.4)';

              return (
                <MotiView
                  from={{ opacity: 0, scale: 0, translateY: -20 }}
                  animate={{ opacity: 1, scale: 1, translateY: 0 }}
                  transition={{ type: 'spring', damping: 15, stiffness: 150 }}
                  key={plant.id}
                  style={[
                    styles.plantInstance,
                    {
                      left: plant.x * GRID_SIZE - radius,
                      top: plant.y * GRID_SIZE - radius,
                      width: radius * 2,
                      height: radius * 2,
                    },
                  ]}
                >
                  <Pressable
                    style={styles.plantPressable}
                    onLongPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      handleRemovePlant(plant.id);
                    }}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      Alert.alert(
                        species.commonName,
                        `Spacing: ${species.spacingIdeal}ft\nSun: ${species.sunNeeds.join(', ')}\nWater: ${species.waterNeeds}`,
                        [
                          { text: 'OK', style: 'cancel' },
                          { text: 'Remove', style: 'destructive', onPress: () => handleRemovePlant(plant.id) },
                        ]
                      );
                    }}
                  >
                    <MotiView 
                      animate={{ 
                        scale: [1, 1.1, 1],
                        opacity: [0.4, 0.6, 0.4] 
                      }}
                      transition={{
                        loop: true,
                        duration: 2000,
                        type: 'timing'
                      }}
                      style={[styles.plantHalo, { borderColor: haloColor, borderWidth: 2 }]} 
                    />
                    <View style={[styles.plantCircle, { backgroundColor: species.color, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 4 }]}>
                      <Text style={styles.plantIcon}>{species.icon}</Text>
                    </View>
                    {!isImmersive && (
                      <Text style={styles.plantLabel} numberOfLines={1}>
                        {species.commonName}
                      </Text>
                    )}
                  </Pressable>
                </MotiView>
              );
            })}

            {selectedPlantSpecies && (
              <Pressable
                style={[styles.canvasOverlay, { width: canvasWidth, height: canvasHeight }]}
                onPress={(e) => {
                  const x = e.nativeEvent.locationX / GRID_SIZE;
                  const y = e.nativeEvent.locationY / GRID_SIZE;
                  handlePlacePlant(x, y);
                }}
              />
            )}
          </View>
        </Animated.View>
      </GestureDetector>
    );
  };

  const renderPalette = () => {
    return (
      <MotiView
        from={{ translateY: 200, opacity: 0 }}
        animate={{ translateY: 0, opacity: 1 }}
        exit={{ translateY: 200, opacity: 0 }}
        transition={{ type: 'spring', damping: 20, stiffness: 150 }}
        style={styles.palette}
      >
        <View style={styles.paletteHeader}>
          <View>
            <Text style={styles.paletteTitle}>Plant Palette</Text>
            <Text style={styles.paletteSubtitle}>Select a plant to place in your garden</Text>
          </View>
          <Pressable onPress={() => setShowPalette(false)} style={styles.paletteClose}>
            <Text style={styles.closeButton}>✕</Text>
          </Pressable>
        </View>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.paletteScrollContent}
        >
          {PLANT_SPECIES_DATA.map(species => (
            <Pressable
              key={species.id}
              style={[
                styles.paletteTile,
                selectedPlantSpecies?.id === species.id && styles.paletteTileSelected,
              ]}
              onPress={() => {
                setSelectedPlantSpecies(species === selectedPlantSpecies ? null : species);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <MotiView
                animate={{
                  scale: selectedPlantSpecies?.id === species.id ? 1.1 : 1,
                }}
                style={[styles.paletteIcon, { backgroundColor: species.color }]}
              >
                <Text style={styles.paletteEmoji}>{species.icon}</Text>
              </MotiView>
              <Text style={styles.paletteName} numberOfLines={1}>
                {species.commonName}
              </Text>
              <View style={styles.paletteBadge}>
                <Text style={styles.paletteSpacing}>{species.plantsPerSquareFoot}/sq ft</Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      </MotiView>
    );
  };

  const renderSuggestions = () => {
    if (!showSuggestions || suggestions.length === 0) return null;

    return (
      <Modal visible={showSuggestions} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>💡 Suggestions</Text>
              <Pressable onPress={() => setShowSuggestions(false)}>
                <Text style={styles.closeButton}>✕</Text>
              </Pressable>
            </View>
            <ScrollView>
              {suggestions.map(suggestion => (
                <View key={suggestion.id} style={styles.suggestionCard}>
                  <View style={styles.suggestionHeader}>
                    <Text style={styles.suggestionTitle}>{suggestion.title}</Text>
                    <View style={[
                      styles.priorityBadge,
                      { backgroundColor: suggestion.priority === 'high' ? '#E74C3C' : suggestion.priority === 'medium' ? '#F39C12' : '#95A5A6' }
                    ]}>
                      <Text style={styles.priorityText}>{suggestion.priority}</Text>
                    </View>
                  </View>
                  <Text style={styles.suggestionDescription}>{suggestion.description}</Text>
                  <Pressable
                    style={styles.applyButton}
                    onPress={() => handleApplySuggestion(suggestion)}
                  >
                    <Text style={styles.applyButtonText}>Apply</Text>
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  const renderVariants = () => {
    if (!showVariants) return null;

    return (
      <Modal visible={showVariants} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Layout Variants</Text>
              <Pressable onPress={() => setShowVariants(false)}>
                <Text style={styles.closeButton}>✕</Text>
              </Pressable>
            </View>
            <ScrollView>
              {variants.map(variant => (
                <Pressable
                  key={variant.id}
                  style={styles.variantCard}
                  onPress={() => handleSelectVariant(variant)}
                >
                  <Text style={styles.variantName}>{variant.name}</Text>
                  <Text style={styles.variantDescription}>{variant.description}</Text>
                  <Text style={styles.variantPlants}>
                    {variant.layoutPlan.plantInstances.length} plants
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  const renderSpaceModal = () => {
    const [name, setName] = useState('');
    const [width, setWidth] = useState('10');
    const [height, setHeight] = useState('10');

    return (
      <Modal visible={showSpaceModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create Garden Space</Text>
            <TextInput
              style={styles.input}
              placeholder="Garden name"
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Width (ft)"
              value={width}
              onChangeText={setWidth}
              keyboardType="numeric"
            />
            <TextInput
              style={styles.input}
              placeholder="Height (ft)"
              value={height}
              onChangeText={setHeight}
              keyboardType="numeric"
            />
            <View style={styles.modalButtons}>
              <Pressable style={styles.modalButton} onPress={() => setShowSpaceModal(false)}>
                <Text style={styles.modalButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={() => handleCreateSpace(name, parseInt(width) || 10, parseInt(height) || 10)}
              >
                <Text style={[styles.modalButtonText, styles.modalButtonTextPrimary]}>Create</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  const renderThemePicker = () => (
    <Modal visible={showThemePicker} animationType="fade" transparent>
      <Pressable style={styles.modalOverlay} onPress={() => setShowThemePicker(false)}>
        <MotiView 
          from={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          style={styles.themePickerContent}
        >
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
        </MotiView>
      </Pressable>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {!isImmersive && (
        <MotiView 
          from={{ translateY: -100 }}
          animate={{ translateY: 0 }}
          style={styles.header}
        >
          <BlurView intensity={80} style={styles.headerBlur} tint="light" />
          <Pressable onPress={onBack} style={styles.backButton}>
            <ChevronRight size={24} color={theme.colors.TextPrimary} style={{ transform: [{ rotate: '180deg' }] }} />
          </Pressable>
          <Text style={styles.headerTitle}>Virtual Garden Planner</Text>
          <View style={styles.headerRight}>
            <Pressable style={styles.iconButton} onPress={handleFitToScreen}>
              <Maximize2 size={20} color={theme.colors.TextPrimary} />
            </Pressable>
            <Pressable style={styles.iconButton} onPress={() => setShowThemePicker(true)}>
              <Layers size={20} color={theme.colors.TextPrimary} />
            </Pressable>
            <Pressable style={styles.iconButton} onPress={() => setShowSpaceModal(true)}>
              <Settings size={20} color={theme.colors.TextPrimary} />
            </Pressable>
            {layoutPlan?.efficiencyScore && (
              <Pressable 
                style={styles.scoreBadge}
                onPress={() => {
                  if (layoutPlan?.efficiencyScore) {
                    Alert.alert(
                      'Efficiency Breakdown',
                      `Overall: ${Math.round(layoutPlan.efficiencyScore.overall * 100)}%\n\n` +
                      `• Density: ${layoutPlan.efficiencyScore.breakdown.densityDetails}\n` +
                      `• Sun: ${layoutPlan.efficiencyScore.breakdown.sunDetails}\n` +
                      `• Companion: ${layoutPlan.efficiencyScore.breakdown.companionDetails}\n` +
                      `• Access: ${layoutPlan.efficiencyScore.breakdown.accessDetails}`
                    );
                  }
                }}
              >
                <Text style={styles.scoreText}>{Math.round(layoutPlan.efficiencyScore.overall * 100)}%</Text>
              </Pressable>
            )}
          </View>
        </MotiView>
      )}

      {!isImmersive && (
        <MotiView 
          from={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={styles.toolbar}
        >
          <Pressable style={styles.toolButton} onPress={() => setShowGridToggle(!showGridToggle)}>
            <Grid3X3 size={18} color={theme.colors.TextPrimary} />
            <Text style={styles.toolButtonText}>Grid</Text>
          </Pressable>
          <Pressable style={styles.toolButton} onPress={() => setShowPalette(!showPalette)}>
            <Layers size={18} color={theme.colors.TextPrimary} />
            <Text style={styles.toolButtonText}>Palette</Text>
          </Pressable>
          <Pressable style={styles.toolButton} onPress={() => setShowSuggestions(true)}>
            <Lightbulb size={18} color={theme.colors.TextPrimary} />
            <Text style={styles.toolButtonText}>Hints ({suggestions.length})</Text>
          </Pressable>
          <Pressable style={styles.toolButton} onPress={handleGenerateVariants}>
            <Sparkles size={18} color={theme.colors.TextPrimary} />
            <Text style={styles.toolButtonText}>Optimize</Text>
          </Pressable>
        </MotiView>
      )}

      <Pressable 
        style={styles.immersiveToggle} 
        onPress={() => {
          setIsImmersive(!isImmersive);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }}
      >
        <MotiView
          animate={{ rotate: isImmersive ? '180deg' : '0deg' }}
          style={styles.immersiveIcon}
        >
          {isImmersive ? <Maximize2 size={20} color="white" /> : <Minimize2 size={20} color="white" />}
        </MotiView>
      </Pressable>

      <ScrollView 
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        maximumZoomScale={3}
        minimumZoomScale={0.5}
      >
        {renderCanvas()}
      </ScrollView>

      <AnimatePresence>
        {showPalette && !isImmersive && renderPalette()}
      </AnimatePresence>
      {renderSuggestions()}
      {renderVariants()}
      {renderSpaceModal()}
      {renderThemePicker()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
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
  backButton: {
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
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.telemetry.family,
    letterSpacing: -0.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreBadge: {
    backgroundColor: theme.colors.Accent,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  scoreText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: theme.fonts.telemetry.family,
  },
  scrollContent: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100%',
    paddingVertical: 100,
  },
  toolbar: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
    gap: 12,
  },
  toolButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  toolButtonText: {
    fontSize: 10,
    fontWeight: '600',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.telemetry.family,
  },
  content: {
    flex: 1,
  },
  canvas: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  canvasInner: {
    backgroundColor: '#8B7355',
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  gridLine: {
    position: 'absolute',
  },
  plantInstance: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plantPressable: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plantHalo: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 1000,
    borderWidth: 2,
  },
  plantCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  plantIcon: {
    fontSize: 24,
  },
  plantLabel: {
    marginTop: 4,
    fontSize: 10,
    color: '#FFFFFF',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontFamily: theme.fonts.telemetry.family,
  },
  canvasOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  palette: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 24,
    paddingVertical: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  paletteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  paletteSubtitle: {
    fontSize: 12,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    fontFamily: theme.fonts.telemetry.family,
  },
  paletteClose: {
    padding: 8,
  },
  paletteScrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 12,
  },
  paletteBadge: {
    marginTop: 4,
    backgroundColor: 'rgba(0,0,0,0.05)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  paletteTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.telemetry.family,
    letterSpacing: -0.5,
  },
  closeButton: {
    fontSize: 24,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  paletteTile: {
    width: 90,
    alignItems: 'center',
    padding: 10,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  paletteTileSelected: {
    backgroundColor: theme.colors.Accent + '20',
    borderWidth: 2,
    borderColor: theme.colors.Accent,
  },
  paletteIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  paletteEmoji: {
    fontSize: 24,
  },
  paletteName: {
    fontSize: 11,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    fontFamily: theme.fonts.telemetry.family,
  },
  paletteSpacing: {
    fontSize: 9,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginTop: 2,
    fontFamily: theme.fonts.telemetry.family,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: theme.colors.TextPrimary,
    marginBottom: 8,
    fontFamily: theme.fonts.telemetry.family,
  },
  emptyText: {
    fontSize: 14,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    textAlign: 'center',
    marginBottom: 24,
    fontFamily: theme.fonts.telemetry.family,
  },
  createButton: {
    backgroundColor: theme.colors.Accent,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: theme.fonts.telemetry.family,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: SCREEN_WIDTH - 40,
    maxHeight: '80%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.telemetry.family,
  },
  suggestionCard: {
    backgroundColor: '#F5F5F5',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  suggestionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  suggestionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.TextPrimary,
    flex: 1,
    fontFamily: theme.fonts.telemetry.family,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  priorityText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
    fontFamily: theme.fonts.telemetry.family,
  },
  suggestionDescription: {
    fontSize: 14,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 12,
    fontFamily: theme.fonts.telemetry.family,
  },
  applyButton: {
    backgroundColor: theme.colors.Accent,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: theme.fonts.telemetry.family,
  },
  variantCard: {
    backgroundColor: '#F5F5F5',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  variantName: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.TextPrimary,
    marginBottom: 4,
    fontFamily: theme.fonts.telemetry.family,
  },
  variantDescription: {
    fontSize: 14,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 8,
    fontFamily: theme.fonts.telemetry.family,
  },
  variantPlants: {
    fontSize: 12,
    color: theme.colors.Accent,
    fontFamily: theme.fonts.telemetry.family,
  },
  input: {
    backgroundColor: '#F5F5F5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  modalButtonPrimary: {
    backgroundColor: theme.colors.Accent,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.telemetry.family,
  },
  modalButtonTextPrimary: {
    color: '#FFFFFF',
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
  immersiveIcon: {
    alignItems: 'center',
    justifyContent: 'center',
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
});
