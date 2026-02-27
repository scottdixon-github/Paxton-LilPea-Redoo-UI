import {
  LayoutPlan,
  PlantInstance,
  PlantSpecies,
  GardenSpace,
  LayoutVariant,
  SpacingPattern,
} from '../types/gardenPlanner';
import { EfficiencyEngine } from './efficiencyEngine';

export type OptimizationGoal = 'maximize-yield' | 'minimize-watering' | 'easier-access' | 'companion-optimized';

export interface OptimizationOptions {
  goals: OptimizationGoal[];
  preserveExisting?: boolean;
  pattern?: SpacingPattern;
}

export class LayoutOptimizer {
  private efficiencyEngine: EfficiencyEngine;
  private plantSpeciesMap: Map<string, PlantSpecies>;

  constructor(plantSpecies: PlantSpecies[]) {
    this.efficiencyEngine = new EfficiencyEngine(plantSpecies);
    this.plantSpeciesMap = new Map(plantSpecies.map(p => [p.id, p]));
  }

  /**
   * Generate optimized layout variant based on goals
   */
  optimizeLayout(
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace,
    options: OptimizationOptions
  ): LayoutVariant {
    const optimizedPlan = { ...layoutPlan };
    optimizedPlan.plantInstances = [...layoutPlan.plantInstances];

    if (options.goals.includes('maximize-yield')) {
      this.applyDensityOptimization(optimizedPlan, gardenSpace, options.pattern || 'square');
    }

    if (options.goals.includes('companion-optimized')) {
      this.applyCompanionOptimization(optimizedPlan, gardenSpace);
    }

    if (options.goals.includes('minimize-watering')) {
      this.applyWaterOptimization(optimizedPlan, gardenSpace);
    }

    if (options.goals.includes('easier-access')) {
      this.applyAccessOptimization(optimizedPlan, gardenSpace);
    }

    optimizedPlan.efficiencyScore = this.efficiencyEngine.calculateEfficiencyScore(
      optimizedPlan,
      gardenSpace
    );

    const patternMapping: Record<SpacingPattern, 'square-foot' | 'triangular' | 'custom'> = {
      square: 'square-foot',
      triangular: 'triangular',
      row: 'custom',
    };

    return {
      id: `variant-${Date.now()}`,
      name: this.getVariantName(options.goals),
      description: this.getVariantDescription(options.goals),
      layoutPlan: optimizedPlan,
      pattern: options.pattern ? patternMapping[options.pattern] : 'custom',
    };
  }

  /**
   * Generate multiple layout variants for comparison
   */
  generateVariants(
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace
  ): LayoutVariant[] {
    const variants: LayoutVariant[] = [];

    // Square-foot intensive pattern
    variants.push(
      this.optimizeLayout(layoutPlan, gardenSpace, {
        goals: ['maximize-yield'],
        pattern: 'square',
      })
    );

    // Triangular high-density pattern
    variants.push(
      this.optimizeLayout(layoutPlan, gardenSpace, {
        goals: ['maximize-yield'],
        pattern: 'triangular',
      })
    );

    // Companion-optimized clustering
    variants.push(
      this.optimizeLayout(layoutPlan, gardenSpace, {
        goals: ['companion-optimized'],
      })
    );

    // Water-efficient layout
    variants.push(
      this.optimizeLayout(layoutPlan, gardenSpace, {
        goals: ['minimize-watering'],
      })
    );

    // Easy access layout
    variants.push(
      this.optimizeLayout(layoutPlan, gardenSpace, {
        goals: ['easier-access'],
      })
    );

    return variants;
  }

  /**
   * Apply density optimization using specified spacing pattern
   */
  private applyDensityOptimization(
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace,
    pattern: SpacingPattern
  ): void {
    const plantsBySpecies = this.groupBySpecies(layoutPlan.plantInstances);
    const newInstances: PlantInstance[] = [];

    Object.entries(plantsBySpecies).forEach(([speciesId, instances]) => {
      const species = this.plantSpeciesMap.get(speciesId);
      if (!species) return;

      const positions = this.generateOptimalPositions(
        instances.length,
        gardenSpace,
        species.spacingIdeal,
        pattern
      );

      instances.forEach((instance, index) => {
        if (positions[index]) {
          newInstances.push({
            ...instance,
            x: positions[index].x,
            y: positions[index].y,
          });
        }
      });
    });

    layoutPlan.plantInstances = newInstances;
  }

  /**
   * Apply companion planting optimization
   */
  private applyCompanionOptimization(
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace
  ): void {
    const clusters = this.createCompanionClusters(layoutPlan.plantInstances);
    const newInstances: PlantInstance[] = [];

    let currentX = 1;
    let currentY = 1;

    clusters.forEach(cluster => {
      const clusterWidth = Math.sqrt(cluster.length) * 1.5;
      
      cluster.forEach((instance, index) => {
        const species = this.plantSpeciesMap.get(instance.speciesId);
        if (!species) return;

        const row = Math.floor(index / Math.ceil(Math.sqrt(cluster.length)));
        const col = index % Math.ceil(Math.sqrt(cluster.length));

        const x = currentX + col * species.spacingIdeal;
        const y = currentY + row * species.spacingIdeal;

        if (x < gardenSpace.width - 1 && y < gardenSpace.height - 1) {
          newInstances.push({ ...instance, x, y });
        }
      });

      currentX += clusterWidth + 2;
      if (currentX >= gardenSpace.width - 2) {
        currentX = 1;
        currentY += clusterWidth + 2;
      }
    });

    layoutPlan.plantInstances = newInstances;
  }

  /**
   * Apply water-efficient optimization (group by water needs)
   */
  private applyWaterOptimization(
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace
  ): void {
    const byWaterNeeds = {
      low: [] as PlantInstance[],
      medium: [] as PlantInstance[],
      high: [] as PlantInstance[],
    };

    layoutPlan.plantInstances.forEach(instance => {
      const species = this.plantSpeciesMap.get(instance.speciesId);
      if (species) {
        byWaterNeeds[species.waterNeeds].push(instance);
      }
    });

    const newInstances: PlantInstance[] = [];
    let zoneY = 1;

    (['high', 'medium', 'low'] as const).forEach(waterLevel => {
      const plants = byWaterNeeds[waterLevel];
      if (plants.length === 0) return;

      const zoneHeight = gardenSpace.height / 3;
      let x = 1;
      let y = zoneY;

      plants.forEach(instance => {
        const species = this.plantSpeciesMap.get(instance.speciesId);
        if (!species) return;

        newInstances.push({ ...instance, x, y });

        x += species.spacingIdeal;
        if (x >= gardenSpace.width - 1) {
          x = 1;
          y += species.spacingIdeal;
        }
      });

      zoneY += zoneHeight;
    });

    layoutPlan.plantInstances = newInstances;
  }

  /**
   * Apply access path optimization (create corridors)
   */
  private applyAccessOptimization(
    layoutPlan: LayoutPlan,
    gardenSpace: GardenSpace
  ): void {
    const pathWidth = 2;
    const numPaths = Math.floor(gardenSpace.width / 4);
    const newInstances: PlantInstance[] = [];

    const pathPositions = new Set<number>();
    for (let i = 1; i <= numPaths; i++) {
      const pathX = (gardenSpace.width / (numPaths + 1)) * i;
      pathPositions.add(Math.floor(pathX));
    }

    layoutPlan.plantInstances.forEach(instance => {
      const species = this.plantSpeciesMap.get(instance.speciesId);
      if (!species) return;

      let isInPath = false;
      pathPositions.forEach(pathX => {
        if (Math.abs(instance.x - pathX) < pathWidth / 2) {
          isInPath = true;
        }
      });

      if (!isInPath) {
        newInstances.push(instance);
      } else {
        const nearestGap = this.findNearestGap(instance, pathPositions, pathWidth);
        if (nearestGap) {
          newInstances.push({ ...instance, x: nearestGap });
        }
      }
    });

    layoutPlan.plantInstances = newInstances;
  }

  /**
   * Generate optimal positions based on spacing pattern
   */
  private generateOptimalPositions(
    count: number,
    gardenSpace: GardenSpace,
    spacing: number,
    pattern: SpacingPattern
  ): { x: number; y: number }[] {
    const positions: { x: number; y: number }[] = [];
    const margin = spacing / 2;

    if (pattern === 'square') {
      const cols = Math.floor((gardenSpace.width - margin * 2) / spacing);
      const rows = Math.floor((gardenSpace.height - margin * 2) / spacing);

      for (let i = 0; i < count && positions.length < cols * rows; i++) {
        const row = Math.floor(i / cols);
        const col = i % cols;
        positions.push({
          x: margin + col * spacing,
          y: margin + row * spacing,
        });
      }
    } else if (pattern === 'triangular') {
      const rowSpacing = spacing * 0.866;
      const cols = Math.floor((gardenSpace.width - margin * 2) / spacing);
      const rows = Math.floor((gardenSpace.height - margin * 2) / rowSpacing);

      for (let row = 0; row < rows && positions.length < count; row++) {
        const offset = row % 2 === 1 ? spacing / 2 : 0;
        for (let col = 0; col < cols && positions.length < count; col++) {
          positions.push({
            x: margin + col * spacing + offset,
            y: margin + row * rowSpacing,
          });
        }
      }
    } else {
      for (let i = 0; i < count; i++) {
        const row = Math.floor(i / Math.ceil(Math.sqrt(count)));
        const col = i % Math.ceil(Math.sqrt(count));
        positions.push({
          x: margin + col * spacing * 1.5,
          y: margin + row * spacing,
        });
      }
    }

    return positions;
  }

  /**
   * Create companion planting clusters
   */
  private createCompanionClusters(instances: PlantInstance[]): PlantInstance[][] {
    const clusters: PlantInstance[][] = [];
    const assigned = new Set<string>();

    instances.forEach(instance => {
      if (assigned.has(instance.id)) return;

      const species = this.plantSpeciesMap.get(instance.speciesId);
      if (!species) return;

      const cluster: PlantInstance[] = [instance];
      assigned.add(instance.id);

      instances.forEach(other => {
        if (assigned.has(other.id)) return;

        const otherSpecies = this.plantSpeciesMap.get(other.speciesId);
        if (!otherSpecies) return;

        if (
          species.companionList.includes(otherSpecies.id) ||
          otherSpecies.companionList.includes(species.id)
        ) {
          cluster.push(other);
          assigned.add(other.id);
        }
      });

      clusters.push(cluster);
    });

    return clusters;
  }

  /**
   * Group plant instances by species
   */
  private groupBySpecies(instances: PlantInstance[]): Record<string, PlantInstance[]> {
    const groups: Record<string, PlantInstance[]> = {};

    instances.forEach(instance => {
      if (!groups[instance.speciesId]) {
        groups[instance.speciesId] = [];
      }
      groups[instance.speciesId].push(instance);
    });

    return groups;
  }

  /**
   * Find nearest gap outside of path
   */
  private findNearestGap(
    instance: PlantInstance,
    pathPositions: Set<number>,
    pathWidth: number
  ): number | null {
    const sorted = Array.from(pathPositions).sort((a, b) => a - b);
    
    for (let i = 0; i < sorted.length - 1; i++) {
      const gapStart = sorted[i] + pathWidth / 2;
      const gapEnd = sorted[i + 1] - pathWidth / 2;
      const gapMid = (gapStart + gapEnd) / 2;

      if (Math.abs(instance.x - gapMid) < Math.abs(instance.x - (sorted[i] - pathWidth / 2))) {
        return gapMid;
      }
    }

    return sorted[0] - pathWidth / 2 - 1;
  }

  /**
   * Get variant name based on goals
   */
  private getVariantName(goals: OptimizationGoal[]): string {
    if (goals.includes('maximize-yield')) return 'High Density Layout';
    if (goals.includes('companion-optimized')) return 'Companion Clusters';
    if (goals.includes('minimize-watering')) return 'Water Zones';
    if (goals.includes('easier-access')) return 'Easy Access';
    return 'Custom Layout';
  }

  /**
   * Get variant description based on goals
   */
  private getVariantDescription(goals: OptimizationGoal[]): string {
    const descriptions: string[] = [];

    if (goals.includes('maximize-yield')) {
      descriptions.push('Maximizes plant density for higher yields');
    }
    if (goals.includes('companion-optimized')) {
      descriptions.push('Groups beneficial companion plants together');
    }
    if (goals.includes('minimize-watering')) {
      descriptions.push('Organizes plants by water needs for efficient irrigation');
    }
    if (goals.includes('easier-access')) {
      descriptions.push('Creates clear pathways for easy maintenance');
    }

    return descriptions.join('. ') || 'Custom optimized layout';
  }
}
