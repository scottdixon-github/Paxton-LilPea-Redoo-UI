import {
  LayoutPlan,
  PlantInstance,
  PlantSpecies,
  GardenSpace,
  EfficiencyScore,
  SuggestedChange,
  SunLevel,
  WaterNeeds,
} from '../types/gardenPlanner';

export class EfficiencyEngine {
  private plantSpeciesMap: Map<string, PlantSpecies>;

  constructor(plantSpecies: PlantSpecies[]) {
    this.plantSpeciesMap = new Map(plantSpecies.map(p => [p.id, p]));
  }

  /**
   * Calculate comprehensive efficiency score for a layout plan
   */
  calculateEfficiencyScore(
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace
  ): EfficiencyScore {
    const densityScore = this.calculateDensityScore(layoutPlan, gardenSpace);
    const sunScore = this.calculateSunMatchScore(layoutPlan, gardenSpace);
    const companionScore = this.calculateCompanionScore(layoutPlan);
    const accessScore = this.calculateAccessScore(layoutPlan, gardenSpace);

    const overall = (densityScore.score + sunScore.score + companionScore.score + accessScore.score) / 4;

    return {
      overall: Math.round(overall * 100) / 100,
      density: Math.round(densityScore.score * 100) / 100,
      sunMatch: Math.round(sunScore.score * 100) / 100,
      companionPlanting: Math.round(companionScore.score * 100) / 100,
      accessPath: Math.round(accessScore.score * 100) / 100,
      breakdown: {
        densityDetails: densityScore.details,
        sunDetails: sunScore.details,
        companionDetails: companionScore.details,
        accessDetails: accessScore.details,
      },
    };
  }

  /**
   * Calculate density score based on spacing efficiency
   */
  private calculateDensityScore(
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace
  ): { score: number; details: string } {
    const totalArea = gardenSpace.width * gardenSpace.height;
    let usedArea = 0;
    let overcrowdedCount = 0;
    let optimalCount = 0;

    layoutPlan.plantInstances.forEach(plant => {
      const species = this.plantSpeciesMap.get(plant.speciesId);
      if (!species) return;

      const idealArea = Math.PI * Math.pow(species.spacingIdeal / 2, 2);
      usedArea += idealArea;

      const neighbors = this.findNeighbors(plant, layoutPlan.plantInstances, species.spacingMin * 2);
      const actualSpacing = this.getMinSpacing(plant, neighbors);

      if (actualSpacing < species.spacingMin) {
        overcrowdedCount++;
      } else if (actualSpacing >= species.spacingMin && actualSpacing <= species.spacingIdeal * 1.2) {
        optimalCount++;
      }
    });

    const utilizationRatio = Math.min(usedArea / totalArea, 1);
    const spacingQuality = layoutPlan.plantInstances.length > 0
      ? optimalCount / layoutPlan.plantInstances.length
      : 0;
    const overcrowdingPenalty = layoutPlan.plantInstances.length > 0
      ? overcrowdedCount / layoutPlan.plantInstances.length
      : 0;

    const score = (utilizationRatio * 0.4 + spacingQuality * 0.4) * (1 - overcrowdingPenalty * 0.5);

    const details = `Space utilization: ${Math.round(utilizationRatio * 100)}%. ${optimalCount} plants optimally spaced, ${overcrowdedCount} overcrowded.`;

    return { score, details };
  }

  /**
   * Calculate sun match score
   */
  private calculateSunMatchScore(
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace
  ): { score: number; details: string } {
    let matchCount = 0;
    let mismatchCount = 0;

    layoutPlan.plantInstances.forEach(plant => {
      const species = this.plantSpeciesMap.get(plant.speciesId);
      if (!species) return;

      const cellSun = this.getCellSunLevel(plant.x, plant.y, gardenSpace);
      if (species.sunNeeds.includes(cellSun)) {
        matchCount++;
      } else {
        mismatchCount++;
      }
    });

    const total = matchCount + mismatchCount;
    const score = total > 0 ? matchCount / total : 1;
    const details = `${matchCount} plants in correct sun exposure, ${mismatchCount} mismatched.`;

    return { score, details };
  }

  /**
   * Calculate companion planting score
   */
  private calculateCompanionScore(layoutPlan: LayoutPlan): { score: number; details: string } {
    let beneficialPairs = 0;
    let conflictPairs = 0;

    layoutPlan.plantInstances.forEach(plant => {
      const species = this.plantSpeciesMap.get(plant.speciesId);
      if (!species) return;

      const neighbors = this.findNeighbors(plant, layoutPlan.plantInstances, species.spacingIdeal * 3);

      neighbors.forEach(neighbor => {
        const neighborSpecies = this.plantSpeciesMap.get(neighbor.speciesId);
        if (!neighborSpecies) return;

        if (species.companionList.includes(neighborSpecies.id)) {
          beneficialPairs++;
        }
        if (species.conflictList.includes(neighborSpecies.id)) {
          conflictPairs++;
        }
      });
    });

    beneficialPairs = beneficialPairs / 2;
    conflictPairs = conflictPairs / 2;

    const totalPairs = beneficialPairs + conflictPairs;
    const score = totalPairs > 0
      ? (beneficialPairs - conflictPairs * 2) / (totalPairs + beneficialPairs)
      : 0.5;

    const normalizedScore = Math.max(0, Math.min(1, (score + 1) / 2));
    const details = `${beneficialPairs} beneficial companion pairs, ${conflictPairs} conflicting pairs.`;

    return { score: normalizedScore, details };
  }

  /**
   * Calculate access path score
   */
  private calculateAccessScore(
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace
  ): { score: number; details: string } {
    const minPathWidth = 1.5;
    const gridSize = 0.5;
    const grid: boolean[][] = [];

    for (let x = 0; x < gardenSpace.width / gridSize; x++) {
      grid[x] = [];
      for (let y = 0; y < gardenSpace.height / gridSize; y++) {
        grid[x][y] = false;
      }
    }

    layoutPlan.plantInstances.forEach(plant => {
      const species = this.plantSpeciesMap.get(plant.speciesId);
      if (!species) return;

      const radius = species.spacingIdeal / 2;
      const gridX = Math.floor(plant.x / gridSize);
      const gridY = Math.floor(plant.y / gridSize);
      const gridRadius = Math.ceil(radius / gridSize);

      for (let dx = -gridRadius; dx <= gridRadius; dx++) {
        for (let dy = -gridRadius; dy <= gridRadius; dy++) {
          const x = gridX + dx;
          const y = gridY + dy;
          if (x >= 0 && x < grid.length && y >= 0 && y < grid[0].length) {
            const dist = Math.sqrt(dx * dx + dy * dy) * gridSize;
            if (dist <= radius) {
              grid[x][y] = true;
            }
          }
        }
      }
    });

    let accessibleCells = 0;
    let totalCells = 0;

    for (let x = 0; x < grid.length; x++) {
      for (let y = 0; y < grid[0].length; y++) {
        totalCells++;
        if (!grid[x][y]) {
          accessibleCells++;
        }
      }
    }

    const accessRatio = totalCells > 0 ? accessibleCells / totalCells : 1;
    const score = Math.min(1, accessRatio / 0.3);

    const details = `${Math.round(accessRatio * 100)}% of space accessible for maintenance.`;

    return { score, details };
  }

  /**
   * Generate suggestions for improving layout
   */
  generateSuggestions(
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace
  ): SuggestedChange[] {
    const suggestions: SuggestedChange[] = [];

    suggestions.push(...this.suggestSpacingImprovements(layoutPlan, gardenSpace));
    suggestions.push(...this.suggestSunOptimizations(layoutPlan, gardenSpace));
    suggestions.push(...this.suggestCompanionPairings(layoutPlan));

    return suggestions.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }

  private suggestSpacingImprovements(
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace
  ): SuggestedChange[] {
    const suggestions: SuggestedChange[] = [];

    layoutPlan.plantInstances.forEach(plant => {
      const species = this.plantSpeciesMap.get(plant.speciesId);
      if (!species) return;

      const neighbors = this.findNeighbors(plant, layoutPlan.plantInstances, species.spacingMin * 2);
      const minSpacing = this.getMinSpacing(plant, neighbors);

      if (minSpacing < species.spacingMin) {
        const emptySpots = this.findEmptySpots(layoutPlan, gardenSpace, species.spacingIdeal);
        if (emptySpots.length > 0) {
          suggestions.push({
            id: `spacing-${plant.id}`,
            type: 'move',
            priority: 'high',
            title: 'Reduce overcrowding',
            description: `Move ${species.commonName} to reduce crowding (current spacing: ${minSpacing.toFixed(1)}ft, needs ${species.spacingMin}ft)`,
            plantInstanceIds: [plant.id],
            changes: [{
              plantInstanceId: plant.id,
              newX: emptySpots[0].x,
              newY: emptySpots[0].y,
            }],
            expectedImpact: {
              densityDelta: 0.15,
              sunDelta: 0,
              companionDelta: 0,
            },
          });
        }
      }
    });

    return suggestions;
  }

  private suggestSunOptimizations(
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace
  ): SuggestedChange[] {
    const suggestions: SuggestedChange[] = [];
    const mismatched: PlantInstance[] = [];

    layoutPlan.plantInstances.forEach(plant => {
      const species = this.plantSpeciesMap.get(plant.speciesId);
      if (!species) return;

      const cellSun = this.getCellSunLevel(plant.x, plant.y, gardenSpace);
      if (!species.sunNeeds.includes(cellSun)) {
        mismatched.push(plant);
      }
    });

    for (let i = 0; i < mismatched.length; i++) {
      for (let j = i + 1; j < mismatched.length; j++) {
        const plant1 = mismatched[i];
        const plant2 = mismatched[j];
        const species1 = this.plantSpeciesMap.get(plant1.speciesId);
        const species2 = this.plantSpeciesMap.get(plant2.speciesId);

        if (!species1 || !species2) continue;

        const sun1 = this.getCellSunLevel(plant1.x, plant1.y, gardenSpace);
        const sun2 = this.getCellSunLevel(plant2.x, plant2.y, gardenSpace);

        if (species1.sunNeeds.includes(sun2) && species2.sunNeeds.includes(sun1)) {
          suggestions.push({
            id: `sun-swap-${plant1.id}-${plant2.id}`,
            type: 'swap',
            priority: 'medium',
            title: 'Optimize sun exposure',
            description: `Swap ${species1.commonName} and ${species2.commonName} for better sun match`,
            plantInstanceIds: [plant1.id, plant2.id],
            changes: [
              { plantInstanceId: plant1.id, newX: plant2.x, newY: plant2.y },
              { plantInstanceId: plant2.id, newX: plant1.x, newY: plant1.y },
            ],
            expectedImpact: {
              densityDelta: 0,
              sunDelta: 0.2,
              companionDelta: 0,
            },
          });
        }
      }
    }

    return suggestions;
  }

  private suggestCompanionPairings(layoutPlan: LayoutPlan): SuggestedChange[] {
    const suggestions: SuggestedChange[] = [];

    layoutPlan.plantInstances.forEach(plant => {
      const species = this.plantSpeciesMap.get(plant.speciesId);
      if (!species || species.conflictList.length === 0) return;

      const neighbors = this.findNeighbors(plant, layoutPlan.plantInstances, species.spacingIdeal * 3);

      neighbors.forEach(neighbor => {
        const neighborSpecies = this.plantSpeciesMap.get(neighbor.speciesId);
        if (!neighborSpecies) return;

        if (species.conflictList.includes(neighborSpecies.id)) {
          suggestions.push({
            id: `conflict-${plant.id}-${neighbor.id}`,
            type: 'move',
            priority: 'high',
            title: 'Separate conflicting plants',
            description: `${species.commonName} and ${neighborSpecies.commonName} should not be planted together`,
            plantInstanceIds: [plant.id, neighbor.id],
            changes: [],
            expectedImpact: {
              densityDelta: 0,
              sunDelta: 0,
              companionDelta: 0.25,
            },
          });
        }
      });
    });

    return suggestions;
  }

  private findNeighbors(
    plant: PlantInstance,
    allPlants: PlantInstance[],
    maxDistance: number
  ): PlantInstance[] {
    return allPlants.filter(other => {
      if (other.id === plant.id) return false;
      const distance = Math.sqrt(
        Math.pow(plant.x - other.x, 2) + Math.pow(plant.y - other.y, 2)
      );
      return distance <= maxDistance;
    });
  }

  private getMinSpacing(plant: PlantInstance, neighbors: PlantInstance[]): number {
    if (neighbors.length === 0) return Infinity;

    return Math.min(
      ...neighbors.map(neighbor =>
        Math.sqrt(Math.pow(plant.x - neighbor.x, 2) + Math.pow(plant.y - neighbor.y, 2))
      )
    );
  }

  private getCellSunLevel(x: number, y: number, gardenSpace: GardenSpace): SunLevel {
    return gardenSpace.sunProfile;
  }

  private findEmptySpots(
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace,
    minClearance: number
  ): { x: number; y: number }[] {
    const spots: { x: number; y: number }[] = [];
    const gridSize = 1;

    for (let x = minClearance; x < gardenSpace.width - minClearance; x += gridSize) {
      for (let y = minClearance; y < gardenSpace.height - minClearance; y += gridSize) {
        const isClear = layoutPlan.plantInstances.every(plant => {
          const species = this.plantSpeciesMap.get(plant.speciesId);
          if (!species) return true;

          const distance = Math.sqrt(Math.pow(x - plant.x, 2) + Math.pow(y - plant.y, 2));
          return distance >= species.spacingIdeal + minClearance;
        });

        if (isClear) {
          spots.push({ x, y });
        }
      }
    }

    return spots;
  }
}
