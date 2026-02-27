import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  LayoutPlan,
  PlantInstance,
  GardenSpace,
  PlantSpecies,
  LayoutVariant,
} from '../types/gardenPlanner';
import { EfficiencyEngine } from './efficiencyEngine';

const LAYOUT_PLANS_KEY = '@garden_layout_plans';
const GARDEN_SPACES_KEY = '@garden_spaces';

export class LayoutService {
  private undoStack: LayoutPlan[] = [];
  private redoStack: LayoutPlan[] = [];
  private efficiencyEngine: EfficiencyEngine;

  constructor(plantSpecies: PlantSpecies[]) {
    this.efficiencyEngine = new EfficiencyEngine(plantSpecies);
  }

  async getLayoutPlans(): Promise<LayoutPlan[]> {
    try {
      const data = await AsyncStorage.getItem(LAYOUT_PLANS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading layout plans:', error);
      return [];
    }
  }

  async getLayoutPlan(id: string): Promise<LayoutPlan | null> {
    const plans = await this.getLayoutPlans();
    return plans.find(p => p.id === id) || null;
  }

  async saveLayoutPlan(plan: LayoutPlan): Promise<void> {
    try {
      const plans = await this.getLayoutPlans();
      const index = plans.findIndex(p => p.id === plan.id);

      if (index >= 0) {
        plans[index] = { ...plan, updatedAt: new Date() };
      } else {
        plans.push({ ...plan, createdAt: new Date(), updatedAt: new Date() });
      }

      await AsyncStorage.setItem(LAYOUT_PLANS_KEY, JSON.stringify(plans));
    } catch (error) {
      console.error('Error saving layout plan:', error);
      throw error;
    }
  }

  async deleteLayoutPlan(id: string): Promise<void> {
    try {
      const plans = await this.getLayoutPlans();
      const filtered = plans.filter(p => p.id !== id);
      await AsyncStorage.setItem(LAYOUT_PLANS_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error('Error deleting layout plan:', error);
      throw error;
    }
  }

  async getGardenSpaces(): Promise<GardenSpace[]> {
    try {
      const data = await AsyncStorage.getItem(GARDEN_SPACES_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading garden spaces:', error);
      return [];
    }
  }

  async saveGardenSpace(space: GardenSpace): Promise<void> {
    try {
      const spaces = await this.getGardenSpaces();
      const index = spaces.findIndex(s => s.id === space.id);

      if (index >= 0) {
        spaces[index] = { ...space, updatedAt: new Date() };
      } else {
        spaces.push({ ...space, createdAt: new Date(), updatedAt: new Date() });
      }

      await AsyncStorage.setItem(GARDEN_SPACES_KEY, JSON.stringify(spaces));
    } catch (error) {
      console.error('Error saving garden space:', error);
      throw error;
    }
  }

  addPlantInstance(plan: LayoutPlan, plant: PlantInstance): LayoutPlan {
    this.pushToUndoStack(plan);
    return {
      ...plan,
      plantInstances: [...plan.plantInstances, plant],
      updatedAt: new Date(),
    };
  }

  removePlantInstance(plan: LayoutPlan, plantId: string): LayoutPlan {
    this.pushToUndoStack(plan);
    return {
      ...plan,
      plantInstances: plan.plantInstances.filter(p => p.id !== plantId),
      updatedAt: new Date(),
    };
  }

  updatePlantInstance(
    plan: LayoutPlan,
    plantId: string,
    updates: Partial<PlantInstance>
  ): LayoutPlan {
    this.pushToUndoStack(plan);
    return {
      ...plan,
      plantInstances: plan.plantInstances.map(p =>
        p.id === plantId ? { ...p, ...updates } : p
      ),
      updatedAt: new Date(),
    };
  }

  movePlantInstance(plan: LayoutPlan, plantId: string, x: number, y: number): LayoutPlan {
    return this.updatePlantInstance(plan, plantId, { x, y });
  }

  undo(): LayoutPlan | null {
    const previous = this.undoStack.pop();
    if (previous) {
      this.redoStack.push(previous);
      return previous;
    }
    return null;
  }

  redo(): LayoutPlan | null {
    const next = this.redoStack.pop();
    if (next) {
      this.undoStack.push(next);
      return next;
    }
    return null;
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  private pushToUndoStack(plan: LayoutPlan): void {
    this.undoStack.push(JSON.parse(JSON.stringify(plan)));
    this.redoStack = [];
    if (this.undoStack.length > 50) {
      this.undoStack.shift();
    }
  }

  async computeEfficiency(plan: LayoutPlan, space: GardenSpace): Promise<LayoutPlan> {
    const score = this.efficiencyEngine.calculateEfficiencyScore(plan, space);
    return {
      ...plan,
      efficiencyScore: score,
    };
  }

  generateSquareFootLayout(
    gardenSpace: GardenSpace,
    selectedSpecies: PlantSpecies[]
  ): LayoutPlan {
    const plantInstances: PlantInstance[] = [];
    const gridSize = 1;
    let plantIndex = 0;

    for (let x = 0.5; x < gardenSpace.width; x += gridSize) {
      for (let y = 0.5; y < gardenSpace.height; y += gridSize) {
        if (plantIndex < selectedSpecies.length) {
          const species = selectedSpecies[plantIndex % selectedSpecies.length];
          const plantsPerCell = species.plantsPerSquareFoot;

          if (plantsPerCell >= 1) {
            for (let i = 0; i < plantsPerCell && i < 4; i++) {
              const offsetX = (i % 2) * 0.4 - 0.2;
              const offsetY = Math.floor(i / 2) * 0.4 - 0.2;

              plantInstances.push({
                id: `plant-${Date.now()}-${plantInstances.length}`,
                speciesId: species.id,
                x: x + offsetX,
                y: y + offsetY,
              });
            }
          } else {
            plantInstances.push({
              id: `plant-${Date.now()}-${plantInstances.length}`,
              speciesId: species.id,
              x,
              y,
            });
          }

          plantIndex++;
        }
      }
    }

    return {
      id: `layout-${Date.now()}`,
      versionId: '1',
      gardenSpaceId: gardenSpace.id,
      name: 'Square Foot Layout',
      plantInstances,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  generateTriangularLayout(
    gardenSpace: GardenSpace,
    selectedSpecies: PlantSpecies[]
  ): LayoutPlan {
    const plantInstances: PlantInstance[] = [];
    let plantIndex = 0;

    const avgSpacing = selectedSpecies.reduce((sum, s) => sum + s.spacingIdeal, 0) / selectedSpecies.length;
    const rowSpacing = avgSpacing * 0.866;

    for (let row = 0; row * rowSpacing < gardenSpace.height; row++) {
      const y = row * rowSpacing + 0.5;
      const offset = (row % 2) * (avgSpacing / 2);

      for (let col = 0; col * avgSpacing + offset < gardenSpace.width; col++) {
        const x = col * avgSpacing + offset + 0.5;

        if (plantIndex < selectedSpecies.length * 10) {
          const species = selectedSpecies[plantIndex % selectedSpecies.length];

          plantInstances.push({
            id: `plant-${Date.now()}-${plantInstances.length}`,
            speciesId: species.id,
            x,
            y,
          });

          plantIndex++;
        }
      }
    }

    return {
      id: `layout-${Date.now()}`,
      versionId: '1',
      gardenSpaceId: gardenSpace.id,
      name: 'Triangular High-Density Layout',
      plantInstances,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  generateCompanionLayout(
    gardenSpace: GardenSpace,
    selectedSpecies: PlantSpecies[]
  ): LayoutPlan {
    const plantInstances: PlantInstance[] = [];
    const clusters: { species: PlantSpecies; companions: PlantSpecies[] }[] = [];

    selectedSpecies.forEach(species => {
      const companions = selectedSpecies.filter(s =>
        species.companionList.includes(s.id)
      );
      if (companions.length > 0) {
        clusters.push({ species, companions });
      }
    });

    const gridSize = 3;
    let clusterIndex = 0;

    for (let x = 1.5; x < gardenSpace.width - 1.5; x += gridSize) {
      for (let y = 1.5; y < gardenSpace.height - 1.5; y += gridSize) {
        if (clusterIndex < clusters.length) {
          const cluster = clusters[clusterIndex];

          plantInstances.push({
            id: `plant-${Date.now()}-${plantInstances.length}`,
            speciesId: cluster.species.id,
            x,
            y,
          });

          cluster.companions.forEach((companion, i) => {
            const angle = (i / cluster.companions.length) * 2 * Math.PI;
            const radius = 1;
            plantInstances.push({
              id: `plant-${Date.now()}-${plantInstances.length}`,
              speciesId: companion.id,
              x: x + Math.cos(angle) * radius,
              y: y + Math.sin(angle) * radius,
            });
          });

          clusterIndex++;
        }
      }
    }

    return {
      id: `layout-${Date.now()}`,
      versionId: '1',
      gardenSpaceId: gardenSpace.id,
      name: 'Companion-Optimized Layout',
      plantInstances,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  generateLayoutVariants(
    gardenSpace: GardenSpace,
    selectedSpecies: PlantSpecies[]
  ): LayoutVariant[] {
    return [
      {
        id: 'square-foot',
        name: 'Square Foot Intensive',
        description: 'Maximize yield with 1ft grid spacing',
        layoutPlan: this.generateSquareFootLayout(gardenSpace, selectedSpecies),
        pattern: 'square-foot',
      },
      {
        id: 'triangular',
        name: 'Triangular High-Density',
        description: 'Offset rows for 15% more plants',
        layoutPlan: this.generateTriangularLayout(gardenSpace, selectedSpecies),
        pattern: 'triangular',
      },
      {
        id: 'companion',
        name: 'Companion Clusters',
        description: 'Group beneficial plant combinations',
        layoutPlan: this.generateCompanionLayout(gardenSpace, selectedSpecies),
        pattern: 'companion-optimized',
      },
    ];
  }
}
