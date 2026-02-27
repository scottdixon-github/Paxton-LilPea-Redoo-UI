export type SunLevel = 'full-sun' | 'partial-sun' | 'partial-shade' | 'full-shade';
export type WaterNeeds = 'low' | 'medium' | 'high';
export type SoilType = 'clay' | 'loam' | 'sandy' | 'silty';
export type HeightClass = 'ground' | 'low' | 'medium' | 'tall' | 'climbing';
export type Orientation = 'north' | 'east' | 'south' | 'west';

export interface GardenSpace {
  id: string;
  name: string;
  width: number;
  height: number;
  orientation: Orientation;
  sunProfile: SunLevel;
  createdAt: Date;
  updatedAt: Date;
}

export interface Cell {
  x: number;
  y: number;
  width: number;
  height: number;
  soilType?: SoilType;
  shadeLevel: SunLevel;
  moistureLevel: WaterNeeds;
}

export interface PlantSpecies {
  id: string;
  name: string;
  commonName: string;
  spacingMin: number;
  spacingIdeal: number;
  heightClass: HeightClass;
  sunNeeds: SunLevel[];
  waterNeeds: WaterNeeds;
  companionList: string[];
  conflictList: string[];
  daysToMaturity: number;
  plantsPerSquareFoot: number;
  icon?: string;
  color?: string;
}

export interface PlantInstance {
  id: string;
  speciesId: string;
  x: number;
  y: number;
  plantingDate?: Date;
  notes?: string;
  rotation?: number;
}

export interface LayoutPlan {
  id: string;
  versionId: string;
  gardenSpaceId: string;
  name: string;
  plantInstances: PlantInstance[];
  efficiencyScore?: EfficiencyScore;
  yieldEstimate?: number;
  waterUseEstimate?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface EfficiencyScore {
  overall: number;
  density: number;
  sunMatch: number;
  companionPlanting: number;
  accessPath: number;
  breakdown: {
    densityDetails: string;
    sunDetails: string;
    companionDetails: string;
    accessDetails: string;
  };
}

export interface SuggestedChange {
  id: string;
  type: 'move' | 'swap' | 'remove' | 'add' | 'rotate';
  priority: 'low' | 'medium' | 'high';
  title: string;
  description: string;
  plantInstanceIds: string[];
  changes: {
    plantInstanceId: string;
    newX?: number;
    newY?: number;
    newSpeciesId?: string;
  }[];
  expectedImpact: {
    densityDelta: number;
    sunDelta: number;
    companionDelta: number;
  };
}

export interface LayoutVariant {
  id: string;
  name: string;
  description: string;
  layoutPlan: LayoutPlan;
  pattern: 'square-foot' | 'triangular' | 'companion-optimized' | 'custom';
}

export type SpacingPattern = 'square' | 'triangular' | 'row';
export type PlacementFeedback = 'good' | 'tight' | 'overcrowded' | 'conflict';
