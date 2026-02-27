# Garden Efficiency System

## Overview

The Garden Efficiency System is a comprehensive redesign of the virtual garden planner that treats the phone screen as a mini "floor plan editor" with an efficiency engine underneath. It provides intelligent layout optimization, companion planting suggestions, and real-time feedback on garden design decisions.

## Architecture

### Domain Model

#### Core Types (`src/types/gardenPlanner.ts`)

- **GardenSpace**: Represents a physical garden area with dimensions, orientation, and sun profile
- **PlantSpecies**: Defines plant characteristics including spacing requirements, sun/water needs, and companion relationships
- **PlantInstance**: A specific plant placed in the garden at coordinates (x, y)
- **LayoutPlan**: A complete garden layout with plant instances and efficiency metrics
- **EfficiencyScore**: Multi-dimensional scoring (density, sun match, companion planting, access paths)
- **SuggestedChange**: AI-generated recommendations for improving the layout
- **LayoutVariant**: Pre-generated layout patterns (square-foot, triangular, companion-optimized)

### Services

#### EfficiencyEngine (`src/services/efficiencyEngine.ts`)

Calculates comprehensive efficiency scores across four dimensions:

1. **Density Score** (40% weight)
   - Space utilization ratio
   - Optimal spacing vs actual spacing
   - Overcrowding penalties

2. **Sun Match Score** (25% weight)
   - Plants placed in appropriate sun exposure zones
   - Matches species sun requirements to garden orientation

3. **Companion Planting Score** (25% weight)
   - Beneficial plant pairings (e.g., tomatoes + basil)
   - Conflict detection (e.g., tomatoes + potatoes)
   - Proximity-based scoring

4. **Access Path Score** (10% weight)
   - Ensures adequate space for maintenance
   - Minimum 1.5ft path width recommendations

**Key Methods:**
- `calculateEfficiencyScore()`: Computes overall score and breakdown
- `generateSuggestions()`: Creates actionable improvement recommendations
- `suggestSpacingImprovements()`: Identifies overcrowding issues
- `suggestSunOptimizations()`: Recommends plant swaps for better sun exposure
- `suggestCompanionPairings()`: Detects conflicts and suggests beneficial groupings

#### LayoutService (`src/services/layoutService.ts`)

Manages garden layout CRUD operations with undo/redo support:

**Features:**
- AsyncStorage persistence for offline-first operation
- Undo/redo stack (50 action history)
- Layout variant generation:
  - **Square Foot Intensive**: 1ft grid with high-density planting
  - **Triangular High-Density**: Offset rows for 15% more plants
  - **Companion-Optimized**: Clusters beneficial plant combinations

**Key Methods:**
- `addPlantInstance()`, `removePlantInstance()`, `movePlantInstance()`
- `undo()`, `redo()`
- `computeEfficiency()`: Integrates with EfficiencyEngine
- `generateSquareFootLayout()`, `generateTriangularLayout()`, `generateCompanionLayout()`

### UI Components

#### VirtualGardenScreen (`src/screens/VirtualGardenScreen.tsx`)

Canvas-based garden planner with floor-plan editor interaction pattern:

**Features:**
1. **Canvas View**
   - Pinch-to-zoom (0.5x - 3x)
   - Two-finger pan for viewport control
   - Toggle square-foot grid overlay
   - Real-time placement feedback (green/yellow/red halos)

2. **Plant Palette Drawer**
   - Horizontal scrolling plant tiles
   - Shows icon, name, and spacing hint (plants per sq ft)
   - Tap to select, tap grid to place

3. **Smart Placement Feedback**
   - **Green halo**: Good spacing, no conflicts
   - **Yellow halo**: Tight spacing (within tolerance)
   - **Red halo**: Overcrowded (below minimum spacing)
   - **Purple halo**: Companion conflict detected

4. **Suggestions Panel**
   - Priority-sorted recommendations (high/medium/low)
   - One-tap application of suggestions
   - Shows expected impact on efficiency metrics

5. **Layout Variants**
   - Generate 3 alternative layouts instantly
   - Compare plant counts and patterns
   - Swap entire layouts with one tap

6. **Efficiency Score Badge**
   - Real-time overall score (0-100%)
   - Tap to view detailed breakdown

### Data

#### Plant Species Library (`src/data/plantSpeciesData.ts`)

12 common garden plants with complete metadata:
- Tomato, Basil, Lettuce, Carrot, Pepper, Cucumber
- Marigold, Spinach, Radish, Bean, Onion, Zucchini

Each species includes:
- Spacing requirements (min and ideal)
- Sun and water needs
- Companion and conflict lists
- Days to maturity
- Plants per square foot
- Visual icon and color

## Usage Patterns

### Creating a Garden Space

```typescript
const newSpace: GardenSpace = {
  id: `space-${Date.now()}`,
  name: 'Backyard Raised Bed',
  width: 10,  // feet
  height: 8,  // feet
  orientation: 'south',
  sunProfile: 'full-sun',
  createdAt: new Date(),
  updatedAt: new Date(),
};
```

### Placing Plants

1. Open plant palette
2. Select plant species (e.g., Tomato)
3. Tap grid cells to place
4. Observe real-time spacing feedback
5. View efficiency score updates

### Optimizing Layout

1. Tap "💡 Hints" to view suggestions
2. Review priority-sorted recommendations
3. Tap "Apply" to implement suggestion
4. Or tap "⚡ Optimize" to generate layout variants
5. Compare variants and select best option

### Efficiency Scoring Example

```
Overall: 78%
├─ Density: 85% (Space utilization: 72%, 8 plants optimally spaced, 2 overcrowded)
├─ Sun Match: 90% (9 plants in correct sun exposure, 1 mismatched)
├─ Companion: 65% (3 beneficial pairs, 1 conflicting pair)
└─ Access: 72% (28% of space accessible for maintenance)
```

## Design Patterns Applied

### Floor Plan Editor Pattern
- Familiar drag-and-drop interaction
- Zoom and pan for detailed work
- Grid snapping for alignment
- Visual rulers and measurements

### Efficiency Engine Pattern
- Background scoring computation
- Debounced updates (avoid lag)
- Multi-dimensional metrics
- Actionable suggestions

### Layout Variants Pattern
- Pre-computed alternatives
- Side-by-side comparison
- One-tap application
- Pattern-based generation (square, triangular, companion)

## Future Enhancements

1. **Advanced Algorithms**
   - Genetic algorithm for optimal layouts
   - Seasonal rotation planning
   - Succession planting schedules

2. **Additional Metrics**
   - Water usage optimization
   - Harvest timeline visualization
   - Pest management zones

3. **Collaboration Features**
   - Share layouts with friends
   - Community layout library
   - Expert-reviewed templates

4. **AR Integration**
   - Overlay virtual plants on camera view
   - Real-world measurements
   - Sun path visualization

## Technical Notes

- **Performance**: Efficiency calculations are O(n²) for companion scoring but optimized with early exits
- **Storage**: Uses AsyncStorage for offline-first operation
- **Gestures**: React Native Reanimated for smooth 60fps interactions
- **State Management**: Local state with useMemo for derived values

## Integration with Existing App

The Virtual Garden Screen is a standalone feature that can be accessed from the main navigation. It complements the existing GardenPlannerScreen by providing:
- More sophisticated efficiency analysis
- Real-time optimization suggestions
- Scientific companion planting data
- Professional layout patterns

Both screens can coexist, with VirtualGardenScreen focused on planning and optimization, while GardenPlannerScreen handles day-to-day garden management and tracking.
