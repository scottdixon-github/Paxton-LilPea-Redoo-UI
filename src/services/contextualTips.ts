import {
  PlantInstance,
  PlantSpecies,
  GardenSpace,
  PlacementFeedback,
  LayoutPlan,
} from '../types/gardenPlanner';

export interface PlacementTip {
  type: 'spacing' | 'sun' | 'companion' | 'water' | 'general';
  severity: 'info' | 'warning' | 'error';
  message: string;
  icon?: string;
}

export interface SpacingFeedback {
  feedback: PlacementFeedback;
  color: string;
  message: string;
  minRadius: number;
  idealRadius: number;
}

export class ContextualTipsService {
  private plantSpeciesMap: Map<string, PlantSpecies>;

  constructor(plantSpecies: PlantSpecies[]) {
    this.plantSpeciesMap = new Map(plantSpecies.map(p => [p.id, p]));
  }

  /**
   * Get contextual tips when placing a plant
   */
  getPlacementTips(
    species: PlantSpecies,
    position: { x: number; y: number },
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace
  ): PlacementTip[] {
    const tips: PlacementTip[] = [];

    // Spacing tip
    const spacingTip = this.getSpacingTip(species);
    if (spacingTip) tips.push(spacingTip);

    // Sun exposure tip
    const sunTip = this.getSunTip(species, position, gardenSpace);
    if (sunTip) tips.push(sunTip);

    // Companion planting tip
    const companionTip = this.getCompanionTip(species, position, layoutPlan);
    if (companionTip) tips.push(companionTip);

    // Water needs tip
    const waterTip = this.getWaterTip(species, position, layoutPlan);
    if (waterTip) tips.push(waterTip);

    return tips;
  }

  /**
   * Get spacing feedback for a plant at a position
   */
  getSpacingFeedback(
    species: PlantSpecies,
    position: { x: number; y: number },
    existingPlants: PlantInstance[]
  ): SpacingFeedback {
    const nearbyPlants = this.findNearbyPlants(position, existingPlants, species.spacingIdeal * 2);
    
    if (nearbyPlants.length === 0) {
      return {
        feedback: 'good',
        color: '#4CAF50',
        message: 'Good spacing - no conflicts',
        minRadius: species.spacingMin,
        idealRadius: species.spacingIdeal,
      };
    }

    const minDistance = Math.min(
      ...nearbyPlants.map(plant =>
        Math.sqrt(Math.pow(position.x - plant.x, 2) + Math.pow(position.y - plant.y, 2))
      )
    );

    if (minDistance < species.spacingMin) {
      return {
        feedback: 'overcrowded',
        color: '#F44336',
        message: `Too close! Needs ${species.spacingMin}ft minimum spacing`,
        minRadius: species.spacingMin,
        idealRadius: species.spacingIdeal,
      };
    } else if (minDistance < species.spacingIdeal) {
      return {
        feedback: 'tight',
        color: '#FF9800',
        message: `Tight spacing - ${species.spacingIdeal}ft recommended`,
        minRadius: species.spacingMin,
        idealRadius: species.spacingIdeal,
      };
    }

    // Check for companion conflicts
    const hasConflict = nearbyPlants.some(plant => {
      const plantSpecies = this.plantSpeciesMap.get(plant.speciesId);
      return plantSpecies && species.conflictList.includes(plantSpecies.id);
    });

    if (hasConflict) {
      return {
        feedback: 'conflict',
        color: '#F44336',
        message: 'Conflicting companion plant nearby!',
        minRadius: species.spacingMin,
        idealRadius: species.spacingIdeal,
      };
    }

    return {
      feedback: 'good',
      color: '#4CAF50',
      message: 'Optimal spacing',
      minRadius: species.spacingMin,
      idealRadius: species.spacingIdeal,
    };
  }

  /**
   * Get planting density tip
   */
  private getSpacingTip(species: PlantSpecies): PlacementTip | null {
    const perSqFt = species.plantsPerSquareFoot;
    
    if (perSqFt >= 4) {
      return {
        type: 'spacing',
        severity: 'info',
        message: `Plant ${perSqFt} per square foot for baby greens or ${Math.floor(perSqFt / 2)} for larger heads`,
        icon: '📏',
      };
    } else if (perSqFt === 1) {
      return {
        type: 'spacing',
        severity: 'info',
        message: `Plant 1 per square foot for full-size plants`,
        icon: '📏',
      };
    } else if (perSqFt < 1) {
      return {
        type: 'spacing',
        severity: 'info',
        message: `Give ${species.spacingIdeal}ft spacing - these need room to spread`,
        icon: '📏',
      };
    }

    return null;
  }

  /**
   * Get sun exposure tip
   */
  private getSunTip(
    species: PlantSpecies,
    position: { x: number; y: number },
    gardenSpace: GardenSpace
  ): PlacementTip | null {
    const cellSun = gardenSpace.sunProfile;
    
    if (!species.sunNeeds.includes(cellSun)) {
      const needsText = species.sunNeeds.join(' or ');
      return {
        type: 'sun',
        severity: 'warning',
        message: `This spot is ${cellSun}, but ${species.commonName} prefers ${needsText}`,
        icon: '☀️',
      };
    }

    return {
      type: 'sun',
      severity: 'info',
      message: `Perfect sun exposure for ${species.commonName}`,
      icon: '☀️',
    };
  }

  /**
   * Get companion planting tip
   */
  private getCompanionTip(
    species: PlantSpecies,
    position: { x: number; y: number },
    layoutPlan: LayoutPlan
  ): PlacementTip | null {
    const nearbyPlants = this.findNearbyPlants(
      position,
      layoutPlan.plantInstances,
      species.spacingIdeal * 3
    );

    const companions: string[] = [];
    const conflicts: string[] = [];

    nearbyPlants.forEach(plant => {
      const plantSpecies = this.plantSpeciesMap.get(plant.speciesId);
      if (!plantSpecies) return;

      if (species.companionList.includes(plantSpecies.id)) {
        companions.push(plantSpecies.commonName);
      }
      if (species.conflictList.includes(plantSpecies.id)) {
        conflicts.push(plantSpecies.commonName);
      }
    });

    if (conflicts.length > 0) {
      return {
        type: 'companion',
        severity: 'error',
        message: `⚠️ Avoid planting near ${conflicts.join(', ')}`,
        icon: '🚫',
      };
    }

    if (companions.length > 0) {
      return {
        type: 'companion',
        severity: 'info',
        message: `Great! ${companions.join(', ')} nearby will help this plant thrive`,
        icon: '🤝',
      };
    }

    if (species.companionList.length > 0) {
      const companionSpecies = species.companionList
        .map(id => this.plantSpeciesMap.get(id))
        .filter(Boolean)
        .map(s => s!.commonName)
        .slice(0, 3);

      return {
        type: 'companion',
        severity: 'info',
        message: `💡 Consider planting near ${companionSpecies.join(', ')}`,
        icon: '💡',
      };
    }

    return null;
  }

  /**
   * Get water needs tip
   */
  private getWaterTip(
    species: PlantSpecies,
    position: { x: number; y: number },
    layoutPlan: LayoutPlan
  ): PlacementTip | null {
    const nearbyPlants = this.findNearbyPlants(
      position,
      layoutPlan.plantInstances,
      species.spacingIdeal * 2
    );

    const differentWaterNeeds = nearbyPlants.filter(plant => {
      const plantSpecies = this.plantSpeciesMap.get(plant.speciesId);
      return plantSpecies && plantSpecies.waterNeeds !== species.waterNeeds;
    });

    if (differentWaterNeeds.length > 0) {
      return {
        type: 'water',
        severity: 'warning',
        message: `Nearby plants have different water needs - may complicate irrigation`,
        icon: '💧',
      };
    }

    return null;
  }

  /**
   * Get general planting tips for a species
   */
  getGeneralTips(species: PlantSpecies): PlacementTip[] {
    const tips: PlacementTip[] = [];

    // Height class tip
    if (species.heightClass === 'tall' || species.heightClass === 'climbing') {
      tips.push({
        type: 'general',
        severity: 'info',
        message: `Plant on north side to avoid shading shorter plants`,
        icon: '🌱',
      });
    }

    // Days to maturity tip
    if (species.daysToMaturity < 30) {
      tips.push({
        type: 'general',
        severity: 'info',
        message: `Fast-growing! Ready to harvest in ${species.daysToMaturity} days`,
        icon: '⚡',
      });
    } else if (species.daysToMaturity > 90) {
      tips.push({
        type: 'general',
        severity: 'info',
        message: `Long season crop - plan for ${species.daysToMaturity} days to maturity`,
        icon: '⏳',
      });
    }

    return tips;
  }

  /**
   * Get succession planting tip
   */
  getSuccessionTip(species: PlantSpecies): PlacementTip | null {
    if (species.daysToMaturity < 45) {
      return {
        type: 'general',
        severity: 'info',
        message: `💡 Plant every 2-3 weeks for continuous harvest`,
        icon: '🔄',
      };
    }
    return null;
  }

  /**
   * Find nearby plants within a radius
   */
  private findNearbyPlants(
    position: { x: number; y: number },
    plants: PlantInstance[],
    radius: number
  ): PlantInstance[] {
    return plants.filter(plant => {
      const distance = Math.sqrt(
        Math.pow(position.x - plant.x, 2) + Math.pow(position.y - plant.y, 2)
      );
      return distance <= radius;
    });
  }

  /**
   * Get color for spacing feedback
   */
  getSpacingColor(feedback: PlacementFeedback): string {
    const colors: Record<PlacementFeedback, string> = {
      good: '#4CAF50',
      tight: '#FF9800',
      overcrowded: '#F44336',
      conflict: '#F44336',
    };
    return colors[feedback];
  }

  /**
   * Get emoji for tip type
   */
  getTipEmoji(type: PlacementTip['type']): string {
    const emojis: Record<PlacementTip['type'], string> = {
      spacing: '📏',
      sun: '☀️',
      companion: '🤝',
      water: '💧',
      general: '💡',
    };
    return emojis[type];
  }
}
