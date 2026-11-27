import { Difficulty } from '../types';
import { ERAS, getEra } from '../data/eras';

export interface EnemyAICallbacks {
  onSpawnEnemyWave: (era: number, count: number) => void;
  onEnemyEraUp: (newEra: number, eraName: string) => void;
  onBuildEnemyTower: (era: number) => void;
}

const DIFFICULTY_TUNING: Record<
  Difficulty,
  { eraSeconds: number; waveSeconds: number; baseWaveCount: number }
> = {
  facil: { eraSeconds: 85, waveSeconds: 26, baseWaveCount: 2 },
  normal: { eraSeconds: 58, waveSeconds: 18, baseWaveCount: 3 },
  dificil: { eraSeconds: 38, waveSeconds: 13, baseWaveCount: 4 },
};

export class EnemyAI {
  public era = 1;
  public difficulty: Difficulty = 'normal';
  private eraTimer = 0;
  private waveTimer = 10;
  private towerCount = 0;
  public paused = false;

  constructor(private callbacks: EnemyAICallbacks) {}

  public reset(difficulty: Difficulty, startEra = 1) {
    this.difficulty = difficulty;
    this.era = startEra;
    this.eraTimer = 0;
    this.waveTimer = 12;
    this.towerCount = 0;
  }

  public update(dt: number, redBaseAlive: boolean) {
    if (this.paused || !redBaseAlive) return;

    const cfg = DIFFICULTY_TUNING[this.difficulty];

    // Evolve enemy era over time
    if (this.era < ERAS.length) {
      this.eraTimer += dt;
      if (this.eraTimer >= cfg.eraSeconds) {
        this.eraTimer = 0;
        this.era++;
        const e = getEra(this.era);
        this.callbacks.onEnemyEraUp(this.era, e.name);
        if (this.era >= 2 && this.towerCount < 3) {
          this.towerCount++;
          this.callbacks.onBuildEnemyTower(this.era);
        }
      }
    }

    // Periodic patrol / attack waves
    this.waveTimer -= dt;
    if (this.waveTimer <= 0) {
      this.waveTimer = cfg.waveSeconds;
      const bonus = this.era >= 6 ? 1 : 0;
      this.callbacks.onSpawnEnemyWave(this.era, cfg.baseWaveCount + bonus);
    }
  }
}
