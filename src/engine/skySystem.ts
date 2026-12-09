import * as THREE from 'three';

/**
 * Lightweight 60-FPS Atmospheric Sky System:
 * - Dynamic sky gradient (sunrise, noon, sunset, starry night)
 * - Smooth orbiting Sun & Moon discs
 * - Twinkling starry night dome
 * - Stylized drifting 3D clouds
 * - Dynamic Rain particles
 */
export class AtmosphericSky {
  public readonly group = new THREE.Group();
  private sunMesh: THREE.Mesh;
  private moonMesh: THREE.Mesh;
  private stars: THREE.Points;
  private starMat: THREE.PointsMaterial;
  private clouds: THREE.Group;
  private rain: THREE.Points;
  private rainPositions: Float32Array;
  private rainInitialized = false;

  public currentSkyColor = new THREE.Color(0x60a5fa);

  constructor() {
    // Sun & Moon
    this.sunMesh = new THREE.Mesh(
      new THREE.CircleGeometry(7.5, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide, fog: false })
    );
    this.moonMesh = new THREE.Mesh(
      new THREE.CircleGeometry(5.8, 16),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide, fog: false })
    );
    this.group.add(this.sunMesh, this.moonMesh);

    // Starry Night Points
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.46;
      const r = 135;
      starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
      starPos[i * 3 + 1] = Math.sin(phi) * r + 15;
      starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.9,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.group.add(this.stars);

    // Stylized 3D Clouds
    this.clouds = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      fog: false,
    });
    for (let i = 0; i < 14; i++) {
      const puff = new THREE.Group();
      const main = new THREE.Mesh(new THREE.BoxGeometry(14 + (i % 3) * 5, 2.2, 8 + (i % 2) * 4), cloudMat);
      const lobe = new THREE.Mesh(new THREE.BoxGeometry(9, 1.8, 6), cloudMat);
      lobe.position.set(4, 0.8, 2);
      puff.add(main, lobe);
      puff.position.set(((i * 37) % 160) - 80, 44 + (i % 3) * 3, ((i * 53) % 160) - 80);
      this.clouds.add(puff);
    }
    this.group.add(this.clouds);

    // Pooled Rain Particles
    const rainCount = 320;
    this.rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 36;
      this.rainPositions[i * 3 + 1] = Math.random() * 20;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 36;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.rain = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.16, transparent: true, opacity: 0.7 })
    );
    this.rain.visible = false;
    this.group.add(this.rain);
  }

  /**
   * timeOfDay: 0.0..0.5 = Exact 3-min Day, 0.5..1.0 = Exact 3-min Night
   * getHighestSolidY(x, z): returns top Y of highest rain-blocking block at column (x, z).
   */
  public update(
    dt: number,
    timeOfDay: number,
    playerPos: THREE.Vector3,
    raining: boolean,
    getHighestSolidY?: (x: number, z: number) => number
  ): number {
    this.group.position.set(playerPos.x, 0, playerPos.z);

    // Orbit angle: 0 at sunrise (time=0), PI/2 at noon (0.25), PI at sunset (0.5), 3PI/2 at midnight (0.75)
    const angle = timeOfDay * Math.PI * 2;
    const orbitR = 120;
    this.sunMesh.position.set(Math.cos(angle) * orbitR, Math.sin(angle) * orbitR + 12, -25);
    this.sunMesh.lookAt(playerPos.x, 12, playerPos.z);

    this.moonMesh.position.set(-Math.cos(angle) * orbitR, -Math.sin(angle) * orbitR + 12, -25);
    this.moonMesh.lookAt(playerPos.x, 12, playerPos.z);

    const sinH = Math.sin(angle);
    const dayFactor = Math.max(0, Math.min(1, sinH * 1.15 + 0.2));

    const noonSky = new THREE.Color(raining ? 0x64748b : 0x56b4f9);
    const dawnSunsetSky = new THREE.Color(0xf97316);
    const nightSky = new THREE.Color(0x090d1e);

    const sky = nightSky.clone().lerp(noonSky, dayFactor);
    const twilight = Math.max(0, 1 - Math.abs(sinH) * 3.5);
    if (!raining && twilight > 0) {
      sky.lerp(dawnSunsetSky, twilight * 0.52);
    }
    this.currentSkyColor.copy(sky);

    // Stars twinkle at night when not raining
    this.starMat.opacity = raining ? 0 : Math.max(0, (1 - dayFactor * 1.6) * 0.9);

    // Drift stylized clouds slowly
    for (const c of this.clouds.children) {
      c.position.x += dt * 1.6;
      if (c.position.x > 85) c.position.x = -85;
    }

    // Rain update with true per-column roof & wall occlusion (60 FPS Android-safe)
    this.rain.visible = raining;
    if (raining) {
      // Keep rain in world-Y space (group X/Z follows player; Y stays world-aligned!)
      this.rain.position.set(0, 0, 0);
      const attr = this.rain.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const px = playerPos.x;
      const py = playerPos.y;
      const pz = playerPos.z;
      const fallStep = 24 * dt;

      for (let i = 0; i < arr.length; i += 3) {
        if (!this.rainInitialized) {
          const lx = (Math.random() - 0.5) * 36;
          const lz = (Math.random() - 0.5) * 36;
          const roofY = getHighestSolidY ? getHighestSolidY(px + lx, pz + lz) : py - 3;
          const minY = roofY + 0.3;
          const maxY = Math.max(py + 20, roofY + 14);
          arr[i] = lx;
          arr[i + 1] = minY + Math.random() * Math.max(4, maxY - minY);
          arr[i + 2] = lz;
          continue;
        }

        const wx = px + arr[i];
        const wz = pz + arr[i + 2];
        const nextY = arr[i + 1] - fallStep;
        const roofY = getHighestSolidY ? getHighestSolidY(wx, wz) : py - 3;

        // Strictly recycle upon impacting roof top (y <= highestSolidY + 0.15)
        // or if the drop entered a taller wall/building column as the player moved!
        if (nextY <= roofY + 0.15 || nextY < py - 4) {
          const lx = (Math.random() - 0.5) * 36;
          const lz = (Math.random() - 0.5) * 36;
          const newRoofY = getHighestSolidY ? getHighestSolidY(px + lx, pz + lz) : py - 3;
          const spawnBase = Math.max(py + 16, newRoofY + 2.5);
          arr[i] = lx;
          arr[i + 1] = spawnBase + Math.random() * 7;
          arr[i + 2] = lz;
        } else {
          arr[i + 1] = nextY;
        }
      }
      this.rainInitialized = true;
      attr.needsUpdate = true;
    } else {
      this.rainInitialized = false;
    }

    return dayFactor;
  }

  /**
   * Diagnostic helper: returns current raindrop local/world positions for verification.
   */
  public getRainPositions(): Float32Array {
    return this.rainPositions;
  }
}
