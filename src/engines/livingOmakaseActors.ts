import * as THREE from 'three';
import type { DisposableRegistry } from '../graphics';
import type { HinokiSeatId } from './hinoki3dEngine';
import type { OmakaseChoreographyWeights } from './omakaseActivityDirector';
import type { GinzaCameraMode } from './omakaseWorkbenchEngine';

export interface LivingOmakaseActorsController {
  readonly rootGroup: THREE.Group;
  update(
    dt: number,
    elapsedSec: number,
    weights: OmakaseChoreographyWeights,
    options: {
      readonly cameraMode: GinzaCameraMode;
      readonly activeSeatId: HinokiSeatId;
      readonly isPaused: boolean;
    }
  ): void;
}

interface ExpressiveHeadRig {
  readonly headGroup: THREE.Group;
  readonly leftBrow: THREE.Mesh;
  readonly rightBrow: THREE.Mesh;
}

interface HumanHeadOptions {
  readonly skinHex: string;
  readonly blushHex: string;
  readonly lipHex: string;
  readonly hairHex: string;
  readonly hairRoughness: number;
  readonly hairStyle: 'itamae-hachimaki' | 'kyoto-chignon' | 'ginza-groomed';
}

interface SteamPuffActor {
  readonly mesh: THREE.Mesh;
  readonly mat: THREE.MeshBasicMaterial;
  readonly phaseOffset: number;
  readonly baseX: number;
  readonly baseY: number;
  readonly baseZ: number;
  readonly riseHeight: number;
  readonly driftRadius: number;
}

interface SearMoteActor {
  readonly mesh: THREE.Mesh;
  readonly mat: THREE.MeshBasicMaterial;
  readonly phaseOffset: number;
  readonly originX: number;
  readonly originZ: number;
  readonly angle: number;
  readonly radius: number;
}

function createYanagibaHandBladeGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0.0, 0.0);
  shape.lineTo(0.36, 0.003);
  shape.quadraticCurveTo(0.42, 0.009, 0.46, 0.034);
  shape.lineTo(0.0, 0.038);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.005,
    bevelEnabled: true,
    bevelThickness: 0.0014,
    bevelSize: 0.0016,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createTetsubinBodyGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.058, 0.0),
    new THREE.Vector2(0.09, 0.028),
    new THREE.Vector2(0.102, 0.068),
    new THREE.Vector2(0.084, 0.108),
    new THREE.Vector2(0.05, 0.125),
    new THREE.Vector2(0.054, 0.136),
    new THREE.Vector2(0.044, 0.142),
    new THREE.Vector2(0.0, 0.146),
  ];
  return new THREE.LatheGeometry(pts, 28);
}

function createGuestOchokoGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.027, 0.024),
    new THREE.Vector2(0.031, 0.048),
    new THREE.Vector2(0.027, 0.049),
    new THREE.Vector2(0.023, 0.024),
    new THREE.Vector2(0.014, 0.008),
    new THREE.Vector2(0.0, 0.008),
  ];
  return new THREE.LatheGeometry(pts, 22);
}

function createCounterNigiriMesh(
  registry: DisposableRegistry,
  shariMat: THREE.MeshStandardMaterial,
  otoroMat: THREE.MeshStandardMaterial,
  marblingMat: THREE.MeshStandardMaterial
): THREE.Group {
  const group = new THREE.Group();
  const shari = new THREE.Mesh(registry.track(new THREE.SphereGeometry(0.03, 16, 12)), shariMat);
  shari.scale.set(1.48, 0.62, 0.74);
  shari.position.y = 0.017;
  shari.castShadow = true;
  group.add(shari);

  const neta = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(0.102, 0.015, 0.045, 6, 1, 4)),
    otoroMat
  );
  neta.position.y = 0.034;
  neta.castShadow = true;
  group.add(neta);

  // Delicate ivory sashi marbling stripes across the ruby otoro surface
  for (let i = -1; i <= 1; i += 1) {
    const stripe = new THREE.Mesh(
      registry.track(new THREE.BoxGeometry(0.0045, 0.0032, 0.041)),
      marblingMat
    );
    stripe.position.set(i * 0.024, 0.042, 0);
    stripe.rotation.y = 0.22;
    group.add(stripe);
  }
  return group;
}

/**
 * Builds an expressive sculpted 3D human head facing +Z with:
 * - 100% open bright forehead & smiling face (hair dome tilted strictly backward, thetaLength <= 0.46 * PI)
 * - 3D eyes (white sclera + dark iris + pupil + bright white catchlight + upper lash arc)
 * - Arched animated eyebrows, sculpted nose, warm blush, gentle smile
 */
function buildExpressiveHead(
  registry: DisposableRegistry,
  opts: HumanHeadOptions,
  goldAccentMat: THREE.MeshStandardMaterial,
  vermilionMat: THREE.MeshStandardMaterial
): ExpressiveHeadRig {
  const headGroup = new THREE.Group();

  const skinMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: opts.skinHex,
      roughness: 0.56,
      metalness: 0.02,
    })
  );
  const hairMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: opts.hairHex,
      roughness: opts.hairRoughness,
      metalness: 0.08,
    })
  );
  const scleraMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#fbf9f5',
      roughness: 0.16,
      metalness: 0.02,
    })
  );
  const irisMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#211610',
      roughness: 0.14,
      metalness: 0.12,
    })
  );
  const pupilMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#080707',
      roughness: 0.1,
    })
  );
  const catchlightMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
    })
  );
  const browMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#1b1614',
      roughness: 0.65,
    })
  );
  const lipMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: opts.lipHex,
      roughness: 0.44,
    })
  );
  const blushMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: opts.blushHex,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );

  // Smooth oval cranium + gentle jaw contour
  const cranium = new THREE.Mesh(registry.track(new THREE.SphereGeometry(0.104, 22, 18)), skinMat);
  cranium.scale.set(0.94, 1.06, 0.98);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const jaw = new THREE.Mesh(registry.track(new THREE.SphereGeometry(0.066, 16, 12)), skinMat);
  jaw.scale.set(1.02, 0.86, 0.92);
  jaw.position.set(0, -0.044, 0.022);
  headGroup.add(jaw);

  // Subtle sculpted ears on +-X
  const earGeo = registry.track(new THREE.SphereGeometry(0.022, 10, 8));
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.38, 0.92, 0.56);
    ear.position.set(side * 0.095, -0.004, -0.008);
    headGroup.add(ear);
  }

  // Distinct 3D Eyes on +Z (white sclera + dark iris + pupil + bright white catchlight + upper lash arc)
  const scleraGeo = registry.track(new THREE.SphereGeometry(0.0165, 14, 10));
  const irisGeo = registry.track(new THREE.SphereGeometry(0.0112, 12, 10));
  const pupilGeo = registry.track(new THREE.SphereGeometry(0.0056, 10, 8));
  const catchGeo = registry.track(new THREE.SphereGeometry(0.0034, 8, 8));
  const lashGeo = registry.track(new THREE.TorusGeometry(0.0175, 0.0022, 6, 12, Math.PI * 0.78));

  for (const side of [-1, 1] as const) {
    const eyeX = side * 0.036;
    const eyeY = 0.011;
    const eyeZ = 0.088;

    const sclera = new THREE.Mesh(scleraGeo, scleraMat);
    sclera.scale.set(1.16, 0.82, 0.5);
    sclera.position.set(eyeX, eyeY, eyeZ);
    headGroup.add(sclera);

    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.scale.set(1.0, 1.0, 0.45);
    iris.position.set(eyeX, eyeY, eyeZ + 0.0052);
    headGroup.add(iris);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.scale.set(1.0, 1.0, 0.4);
    pupil.position.set(eyeX, eyeY, eyeZ + 0.0082);
    headGroup.add(pupil);

    const catchlight = new THREE.Mesh(catchGeo, catchlightMat);
    catchlight.position.set(eyeX + 0.0042, eyeY + 0.004, eyeZ + 0.0108);
    headGroup.add(catchlight);

    const lash = new THREE.Mesh(lashGeo, browMat);
    lash.position.set(eyeX, eyeY + 0.001, eyeZ + 0.006);
    lash.rotation.z = Math.PI * 0.11;
    headGroup.add(lash);
  }

  // Expressive arched eyebrows (strictly below the back-tilted hairline!)
  const browGeo = registry.track(new THREE.TorusGeometry(0.024, 0.0032, 6, 12, Math.PI * 0.52));
  const leftBrow = new THREE.Mesh(browGeo, browMat);
  leftBrow.position.set(0.036, 0.025, 0.091);
  leftBrow.rotation.set(0.08, 0.12, Math.PI * 0.24);
  headGroup.add(leftBrow);

  const rightBrow = new THREE.Mesh(browGeo, browMat);
  rightBrow.position.set(-0.036, 0.025, 0.091);
  rightBrow.rotation.set(0.08, -0.12, Math.PI * 0.24);
  headGroup.add(rightBrow);

  // Subtle sculpted nose
  const nose = new THREE.Mesh(registry.track(new THREE.CapsuleGeometry(0.0072, 0.018, 6, 10)), skinMat);
  nose.position.set(0, -0.009, 0.099);
  nose.rotation.x = 0.22;
  headGroup.add(nose);

  // Warm soft cheek blush
  const blushGeo = registry.track(new THREE.CircleGeometry(0.016, 12));
  for (const side of [-1, 1] as const) {
    const blush = new THREE.Mesh(blushGeo, blushMat);
    blush.position.set(side * 0.054, -0.015, 0.083);
    blush.rotation.y = side * 0.42;
    headGroup.add(blush);
  }

  // Gentle warm smiling mouth
  const smile = new THREE.Mesh(
    registry.track(new THREE.TorusGeometry(0.021, 0.0033, 8, 14, Math.PI * 0.62)),
    lipMat
  );
  smile.position.set(0, -0.028, 0.091);
  smile.rotation.z = Math.PI + Math.PI * 0.19;
  headGroup.add(smile);

  // Back-tilted sculpted hair dome (thetaLength <= 0.46*PI, rotation.x <= -0.56, z <= -0.015)
  // Guaranteed 100% open bright forehead & smiling face (+Z)!
  const hairDome = new THREE.Mesh(
    registry.track(new THREE.SphereGeometry(0.111, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.46)),
    hairMat
  );
  hairDome.scale.set(0.97, 1.04, 1.02);
  hairDome.position.set(0, 0.014, -0.016);
  hairDome.rotation.x = -0.6;
  hairDome.castShadow = true;
  headGroup.add(hairDome);

  // Lower nape/back hair cushion strictly behind Z < -0.02 for refined 3/4 & rear silhouette
  const backHair = new THREE.Mesh(registry.track(new THREE.SphereGeometry(0.096, 16, 12)), hairMat);
  backHair.scale.set(0.95, 0.9, 0.74);
  backHair.position.set(0, -0.004, -0.044);
  headGroup.add(backHair);

  // Clean groomed side-temple hair contour strictly behind the eye line (Z = -0.018)
  const templeGeo = registry.track(new THREE.SphereGeometry(0.036, 10, 8));
  for (const side of [-1, 1] as const) {
    const temple = new THREE.Mesh(templeGeo, hairMat);
    temple.scale.set(0.45, 1.15, 0.95);
    temple.position.set(side * 0.088, 0.032, -0.018);
    headGroup.add(temple);
  }

  if (opts.hairStyle === 'itamae-hachimaki') {
    // Crisp white traditional woven cotton hachimaki headband positioned cleanly above forehead
    const hachimakiMat = registry.track(
      new THREE.MeshStandardMaterial({
        color: '#faf7f0',
        roughness: 0.76,
        metalness: 0.02,
      })
    );
    const band = new THREE.Mesh(
      registry.track(new THREE.TorusGeometry(0.104, 0.0145, 10, 28)),
      hachimakiMat
    );
    band.scale.set(0.96, 1.02, 1.0);
    band.position.set(0, 0.058, -0.006);
    band.rotation.x = Math.PI / 2 - 0.24;
    band.castShadow = true;
    headGroup.add(band);

    // Traditional folded hachimaki knot + two neat cotton tails at back-right of head
    const knot = new THREE.Mesh(registry.track(new THREE.SphereGeometry(0.02, 10, 8)), hachimakiMat);
    knot.position.set(-0.048, 0.036, -0.102);
    headGroup.add(knot);

    const tailGeo = registry.track(new THREE.BoxGeometry(0.022, 0.088, 0.006));
    const tailA = new THREE.Mesh(tailGeo, hachimakiMat);
    tailA.position.set(-0.062, -0.004, -0.112);
    tailA.rotation.set(0.18, 0.25, -0.26);
    headGroup.add(tailA);

    const tailB = new THREE.Mesh(tailGeo, hachimakiMat);
    tailB.position.set(-0.036, -0.006, -0.114);
    tailB.rotation.set(0.22, -0.15, 0.18);
    headGroup.add(tailB);
  } else if (opts.hairStyle === 'kyoto-chignon') {
    // Elegant Kyoto low chignon bun + gold & vermilion Kanzashi ornamental hairpin
    const chignon = new THREE.Mesh(registry.track(new THREE.SphereGeometry(0.056, 16, 14)), hairMat);
    chignon.scale.set(1.06, 0.92, 0.88);
    chignon.position.set(0, -0.004, -0.116);
    chignon.castShadow = true;
    headGroup.add(chignon);

    const pinShaft = new THREE.Mesh(
      registry.track(new THREE.CylinderGeometry(0.0032, 0.0022, 0.165, 8)),
      goldAccentMat
    );
    pinShaft.position.set(0.008, 0.014, -0.118);
    pinShaft.rotation.z = 0.82;
    headGroup.add(pinShaft);

    const pinBead = new THREE.Mesh(registry.track(new THREE.SphereGeometry(0.012, 12, 10)), vermilionMat);
    pinBead.position.set(-0.054, 0.064, -0.116);
    headGroup.add(pinBead);
  }

  return { headGroup, leftBrow, rightBrow };
}

/**
 * Mounts the Living Ginza Omakase World inside the Hinoki Sanctuary:
 * - Master Itamae Sushi Chef ("Itamae Kenji") behind the Kiso Hinoki counter with Yanagiba blade & Hibashi tongs
 * - 2 Seated VIP Guests ("Lady Aoi" on S04 & "Mr. Haruto" on S08) with articulated cups & chopsticks
 * - Black Slate Geta Tray with freshly plated Ruby Otoro Nigiri, Otoro Saku block on Manaita
 * - Cast-Iron Tetsubin Teapot with animated rising translucent steam plumes
 * - Warm Amber Binchotan Aburi Sear Halo & ember sparkle motes (no PointLights)
 */
export function createLivingOmakaseActors(
  scene: THREE.Scene,
  registry: DisposableRegistry
): LivingOmakaseActorsController {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'LivingOmakaseActorsGroup';
  scene.add(rootGroup);

  // Shared artisanal PBR materials (calibrated Hemisphere + Directional + Emissive)
  const chefCoatMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#f5f1e8',
      roughness: 0.72,
      metalness: 0.02,
    })
  );
  const chefTrimMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#2c343f',
      roughness: 0.78,
      metalness: 0.04,
    })
  );
  const slateApronMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#202731',
      roughness: 0.82,
      metalness: 0.04,
    })
  );
  const chefSkinMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#efc4a6',
      roughness: 0.56,
      metalness: 0.02,
    })
  );
  const guest1SkinMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#f4d1b9',
      roughness: 0.54,
      metalness: 0.02,
    })
  );
  const guest2SkinMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#e8bd9d',
      roughness: 0.56,
      metalness: 0.02,
    })
  );
  const bladeSteelMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#f5f8fc',
      emissive: '#6e7f91',
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.88,
      envMapIntensity: 2.0,
    })
  );
  const hinokiHandleMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#e3c699',
      roughness: 0.45,
      metalness: 0.04,
    })
  );
  const ebonyMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#171412',
      roughness: 0.34,
      metalness: 0.14,
    })
  );
  const goldAccentMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#d4b47c',
      roughness: 0.24,
      metalness: 0.92,
    })
  );
  const vermilionMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#b83b2a',
      roughness: 0.32,
      metalness: 0.12,
    })
  );
  const slateTrayMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#1b1c1f',
      roughness: 0.72,
      metalness: 0.14,
    })
  );
  const shariMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#ede0c9',
      roughness: 0.68,
      metalness: 0.02,
    })
  );
  const otoroRubyMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#c43b49',
      roughness: 0.22,
      metalness: 0.06,
      envMapIntensity: 1.45,
    })
  );
  const marblingMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#fae9e2',
      roughness: 0.26,
    })
  );
  const sasaLeafMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#2c5b3b',
      roughness: 0.56,
      side: THREE.DoubleSide,
    })
  );
  const ceramicCupMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#efe8da',
      roughness: 0.26,
      metalness: 0.06,
      envMapIntensity: 1.35,
    })
  );
  const castIronMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#201f1e',
      roughness: 0.58,
      metalness: 0.64,
    })
  );
  const hotCoalMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#ff9632',
      emissive: '#ff5e12',
      emissiveIntensity: 2.2,
      roughness: 0.35,
    })
  );

  // =========================================================================
  // 1. MASTER ITAMAE SUSHI CHEF ("Itamae Kenji") behind the Hinoki Counter
  // =========================================================================
  const chefRoot = new THREE.Group();
  chefRoot.name = 'ItamaeKenji';
  chefRoot.position.set(0.06, 0, -0.84);
  rootGroup.add(chefRoot);

  // Standing legs & slate trousers (completely clear behind chefWorkCounter at Z = -0.61)
  const chefLegGeo = registry.track(new THREE.CylinderGeometry(0.068, 0.056, 0.86, 12));
  for (const side of [-1, 1] as const) {
    const leg = new THREE.Mesh(chefLegGeo, slateApronMat);
    leg.position.set(side * 0.1, 0.43, 0);
    chefRoot.add(leg);
  }
  const chefApronSkirt = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.162, 0.19, 0.56, 16)),
    slateApronMat
  );
  chefApronSkirt.scale.set(1.14, 1.0, 0.76);
  chefApronSkirt.position.set(0, 0.68, 0.01);
  chefRoot.add(chefApronSkirt);

  // Waist pivot for warm welcoming bows & natural breathing
  const chefTorsoPivot = new THREE.Group();
  chefTorsoPivot.position.set(0, 0.96, 0);
  chefRoot.add(chefTorsoPivot);

  // Crisp white obi waist tie over slate apron
  const apronWaistBand = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.158, 0.162, 0.064, 18)),
    chefCoatMat
  );
  apronWaistBand.scale.set(1.14, 1.0, 0.76);
  apronWaistBand.position.set(0, 0.02, 0);
  chefTorsoPivot.add(apronWaistBand);

  // Tailored double-breasted snow-white Itamae chef coat (natural anatomical taper)
  const chefTorso = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.172, 0.148, 0.46, 20)),
    chefCoatMat
  );
  chefTorso.scale.set(1.16, 1.0, 0.72);
  chefTorso.position.set(0, 0.25, 0);
  chefTorso.castShadow = true;
  chefTorso.receiveShadow = true;
  chefTorsoPivot.add(chefTorso);

  // Smooth sloped trapezius shoulder bridge blended flush into torso (no boxy/donut collar!)
  const chefShoulders = new THREE.Mesh(
    registry.track(new THREE.SphereGeometry(0.17, 18, 12)),
    chefCoatMat
  );
  chefShoulders.scale.set(1.18, 0.34, 0.72);
  chefShoulders.position.set(0, 0.455, 0);
  chefShoulders.castShadow = true;
  chefTorsoPivot.add(chefShoulders);

  // Authentic crossed Japanese V-neck collar lapel (\/ converging cleanly toward lower chest!)
  const lapelGeo = registry.track(new THREE.BoxGeometry(0.024, 0.22, 0.016));
  const lapelLeft = new THREE.Mesh(lapelGeo, chefTrimMat);
  lapelLeft.position.set(0.042, 0.385, 0.12);
  lapelLeft.rotation.set(-0.06, 0.14, -0.34);
  chefTorsoPivot.add(lapelLeft);

  const lapelRight = new THREE.Mesh(lapelGeo, chefTrimMat);
  lapelRight.position.set(-0.032, 0.375, 0.124);
  lapelRight.rotation.set(-0.06, -0.14, 0.36);
  chefTorsoPivot.add(lapelRight);

  // Double-breasted artisan wooden knot ties on right-chest overlap
  const knotButtonGeo = registry.track(new THREE.SphereGeometry(0.0085, 8, 6));
  for (let b = 0; b < 2; b += 1) {
    const btn = new THREE.Mesh(knotButtonGeo, chefTrimMat);
    btn.position.set(-0.056, 0.3 - b * 0.068, 0.125);
    chefTorsoPivot.add(btn);
  }

  // Subtle dark slate apron bib crest accent at waist
  const apronBib = new THREE.Mesh(registry.track(new THREE.BoxGeometry(0.24, 0.11, 0.02)), slateApronMat);
  apronBib.position.set(0, 0.055, 0.115);
  chefTorsoPivot.add(apronBib);

  // Neck + Sculpted Expressive Head with White Hachimaki Headband
  const chefNeck = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.048, 0.056, 0.1, 14)),
    chefSkinMat
  );
  chefNeck.position.set(0, 0.505, 0.008);
  chefTorsoPivot.add(chefNeck);

  const chefHeadRig = buildExpressiveHead(
    registry,
    {
      skinHex: '#efc4a6',
      blushHex: '#de8a78',
      lipHex: '#b8655c',
      hairHex: '#1b1817',
      hairRoughness: 0.62,
      hairStyle: 'itamae-hachimaki',
    },
    goldAccentMat,
    vermilionMat
  );
  chefHeadRig.headGroup.position.set(0, 0.59, 0.015);
  chefTorsoPivot.add(chefHeadRig.headGroup);

  // Articulated Right Arm (-X when facing +Z) holding Gleaming Yanagiba Blade & Aburi Hibashi Tongs
  const chefRightShoulder = new THREE.Group();
  chefRightShoulder.position.set(-0.205, 0.425, 0.015);
  chefTorsoPivot.add(chefRightShoulder);

  const shoulderCapGeo = registry.track(new THREE.SphereGeometry(0.056, 12, 10));
  const chefRightCap = new THREE.Mesh(shoulderCapGeo, chefCoatMat);
  chefRightShoulder.add(chefRightCap);

  const chefUpperArmGeo = registry.track(new THREE.CapsuleGeometry(0.05, 0.2, 8, 12));
  const chefRightUpper = new THREE.Mesh(chefUpperArmGeo, chefCoatMat);
  chefRightUpper.position.set(0, -0.125, 0);
  chefRightUpper.castShadow = true;
  chefRightShoulder.add(chefRightUpper);

  const chefRightElbow = new THREE.Group();
  chefRightElbow.position.set(0, -0.25, 0);
  chefRightShoulder.add(chefRightElbow);

  const chefForearmGeo = registry.track(new THREE.CapsuleGeometry(0.037, 0.18, 8, 12));
  const chefRightForearm = new THREE.Mesh(chefForearmGeo, chefSkinMat);
  chefRightForearm.position.set(0, -0.115, 0);
  chefRightForearm.castShadow = true;
  chefRightElbow.add(chefRightForearm);

  const chefHandGeo = registry.track(new THREE.SphereGeometry(0.036, 12, 10));
  const chefRightHand = new THREE.Mesh(chefHandGeo, chefSkinMat);
  chefRightHand.scale.set(0.92, 1.08, 0.72);
  chefRightHand.position.set(0, -0.235, 0.01);
  chefRightElbow.add(chefRightHand);

  // Gleaming Yanagiba Sushi Blade oriented cleanly horizontally across the Hinoki cutting board (+X/+Z)!
  const handYanagibaGroup = new THREE.Group();
  handYanagibaGroup.position.set(0.015, -0.24, 0.015);
  // In elbow-local coords during Otoro Slice, elbow -Y points horizontally forward (+Z),
  // so orienting the blade along local (+X, -Y) makes it glide cleanly flat over the Otoro Saku block!
  handYanagibaGroup.rotation.set(Math.PI / 2, 0.25, -0.35);

  const handBlade = new THREE.Mesh(registry.track(createYanagibaHandBladeGeometry()), bladeSteelMat);
  handBlade.castShadow = true;
  handYanagibaGroup.add(handBlade);

  const handFerrule = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.012, 0.013, 0.026, 8)),
    ebonyMat
  );
  handFerrule.rotation.z = Math.PI / 2;
  handFerrule.position.set(-0.013, 0.006, -0.013);
  handYanagibaGroup.add(handFerrule);

  const handWaHandle = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.013, 0.012, 0.125, 8)),
    hinokiHandleMat
  );
  handWaHandle.rotation.z = Math.PI / 2;
  handWaHandle.position.set(-0.085, 0.006, -0.013);
  handYanagibaGroup.add(handWaHandle);
  chefRightElbow.add(handYanagibaGroup);

  // Forged Hibashi Charcoal Tongs with White-Hot Glowing Binchotan Coal (visible in Binchotan Aburi phase!)
  const aburiTongsGroup = new THREE.Group();
  aburiTongsGroup.position.set(0.01, -0.24, 0.01);
  aburiTongsGroup.rotation.set(Math.PI / 2, 0.18, 0);
  aburiTongsGroup.visible = false;
  const tongProngGeo = registry.track(new THREE.CylinderGeometry(0.0045, 0.0032, 0.3, 8));
  const tongA = new THREE.Mesh(tongProngGeo, bladeSteelMat);
  tongA.rotation.x = Math.PI / 2;
  tongA.position.set(-0.01, 0, 0.15);
  aburiTongsGroup.add(tongA);

  const tongB = new THREE.Mesh(tongProngGeo, bladeSteelMat);
  tongB.rotation.x = Math.PI / 2;
  tongB.position.set(0.01, 0, 0.15);
  aburiTongsGroup.add(tongB);

  const glowingCoalPiece = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.024, 0.028, 0.072, 10)),
    hotCoalMat
  );
  glowingCoalPiece.rotation.z = Math.PI / 2;
  glowingCoalPiece.position.set(0, -0.004, 0.295);
  aburiTongsGroup.add(glowingCoalPiece);
  chefRightElbow.add(aburiTongsGroup);

  // Articulated Left Arm (+X when facing +Z) for hand-pressing & plating Ruby Otoro Nigiri
  const chefLeftShoulder = new THREE.Group();
  chefLeftShoulder.position.set(0.205, 0.425, 0.015);
  chefTorsoPivot.add(chefLeftShoulder);

  const chefLeftCap = new THREE.Mesh(shoulderCapGeo, chefCoatMat);
  chefLeftShoulder.add(chefLeftCap);

  const chefLeftUpper = new THREE.Mesh(chefUpperArmGeo, chefCoatMat);
  chefLeftUpper.position.set(0, -0.125, 0);
  chefLeftUpper.castShadow = true;
  chefLeftShoulder.add(chefLeftUpper);

  const chefLeftElbow = new THREE.Group();
  chefLeftElbow.position.set(0, -0.25, 0);
  chefLeftShoulder.add(chefLeftElbow);

  const chefLeftForearm = new THREE.Mesh(chefForearmGeo, chefSkinMat);
  chefLeftForearm.position.set(0, -0.115, 0);
  chefLeftForearm.castShadow = true;
  chefLeftElbow.add(chefLeftForearm);

  const chefLeftHand = new THREE.Mesh(chefHandGeo, chefSkinMat);
  chefLeftHand.scale.set(0.92, 1.08, 0.72);
  chefLeftHand.position.set(0, -0.235, 0.01);
  chefLeftElbow.add(chefLeftHand);

  // =========================================================================
  // 2. COUNTER CULINARY PROPS: Slate Geta Tray, Ruby Otoro Saku, Tetsubin Teapot
  // =========================================================================
  // Otoro Saku block resting on Hinoki Manaita cutting board (X = 0.04, Y = 0.936, Z = -0.32)
  const sakuBlockGroup = new THREE.Group();
  sakuBlockGroup.position.set(0.04, 0.938, -0.32);
  const sakuBlock = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(0.19, 0.044, 0.09)),
    otoroRubyMat
  );
  sakuBlock.position.y = 0.022;
  sakuBlock.castShadow = true;
  sakuBlockGroup.add(sakuBlock);
  for (let i = -2; i <= 2; i += 1) {
    const vein = new THREE.Mesh(registry.track(new THREE.BoxGeometry(0.0055, 0.004, 0.086)), marblingMat);
    vein.position.set(i * 0.034, 0.045, 0);
    vein.rotation.y = 0.25;
    sakuBlockGroup.add(vein);
  }
  rootGroup.add(sakuBlockGroup);

  // Dedicated Black Slate Geta Tray right on the pale Kiso Hinoki counter
  const slateGetaGroup = new THREE.Group();
  slateGetaGroup.position.set(-0.22, 0.928, 0.18);
  rootGroup.add(slateGetaGroup);

  const slateBoard = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(0.36, 0.016, 0.18)),
    slateTrayMat
  );
  slateBoard.position.y = 0.026;
  slateBoard.castShadow = true;
  slateBoard.receiveShadow = true;
  slateGetaGroup.add(slateBoard);

  const getaFootGeo = registry.track(new THREE.BoxGeometry(0.034, 0.018, 0.165));
  for (const fx of [-0.115, 0.115] as const) {
    const foot = new THREE.Mesh(getaFootGeo, ebonyMat);
    foot.position.set(fx, 0.009, 0);
    slateGetaGroup.add(foot);
  }

  // Sculpted sasa bamboo leaf accent on slate geta
  const sasaLeaf = new THREE.Mesh(registry.track(new THREE.PlaneGeometry(0.26, 0.115)), sasaLeafMat);
  sasaLeaf.rotation.set(-Math.PI / 2, 0.16, 0);
  sasaLeaf.position.set(-0.01, 0.0355, 0.005);
  slateGetaGroup.add(sasaLeaf);

  // 2 plated gleaming ruby otoro nigiri resting on the black slate geta tray
  const platedNigiri1 = createCounterNigiriMesh(registry, shariMat, otoroRubyMat, marblingMat);
  platedNigiri1.position.set(-0.1, 0.036, 0.008);
  platedNigiri1.rotation.y = 0.18;
  slateGetaGroup.add(platedNigiri1);

  const platedNigiri2 = createCounterNigiriMesh(registry, shariMat, otoroRubyMat, marblingMat);
  platedNigiri2.position.set(0.0, 0.036, -0.006);
  platedNigiri2.rotation.y = 0.16;
  slateGetaGroup.add(platedNigiri2);

  // 3rd live-animated ruby otoro nigiri that glides cleanly onto the slate geta during Otoro Slice!
  const animatedNigiri = createCounterNigiriMesh(registry, shariMat, otoroRubyMat, marblingMat);
  animatedNigiri.position.set(0.1, 0.036, 0.006);
  animatedNigiri.rotation.y = 0.14;
  slateGetaGroup.add(animatedNigiri);

  // Nambu Tekki Cast-Iron Tetsubin Teapot on Bronze Trivet (X = 1.04, Y = 0.928, Z = 0.16)
  const tetsubinGroup = new THREE.Group();
  tetsubinGroup.position.set(1.04, 0.928, 0.16);
  rootGroup.add(tetsubinGroup);

  const trivet = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.09, 0.094, 0.014, 24)),
    goldAccentMat
  );
  trivet.position.y = 0.007;
  tetsubinGroup.add(trivet);

  const teapotBody = new THREE.Mesh(registry.track(createTetsubinBodyGeometry()), castIronMat);
  teapotBody.position.y = 0.014;
  teapotBody.castShadow = true;
  teapotBody.receiveShadow = true;
  tetsubinGroup.add(teapotBody);

  const teapotKnob = new THREE.Mesh(registry.track(new THREE.SphereGeometry(0.015, 12, 10)), goldAccentMat);
  teapotKnob.position.set(0, 0.168, 0);
  tetsubinGroup.add(teapotKnob);

  const teapotHandle = new THREE.Mesh(
    registry.track(new THREE.TorusGeometry(0.084, 0.0068, 8, 22, Math.PI)),
    castIronMat
  );
  teapotHandle.position.set(0, 0.125, 0);
  teapotHandle.rotation.y = 0.35;
  tetsubinGroup.add(teapotHandle);

  const teapotSpout = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.011, 0.02, 0.088, 12)),
    castIronMat
  );
  teapotSpout.position.set(-0.098, 0.096, 0.024);
  teapotSpout.rotation.z = 0.85;
  tetsubinGroup.add(teapotSpout);

  // =========================================================================
  // 3. TWO SEATED VIP OMAKASE GUESTS ON HINOKI COUNTER STOOLS (S04 & S08)
  // =========================================================================

  // --- Guest 1: Lady Aoi on Stool S04 (X = -1.30, Z = 1.18) in Silk Evening Kimono ---
  const guest1Root = new THREE.Group();
  guest1Root.name = 'VipGuestLadyAoi';
  guest1Root.position.set(-1.3, 0, 1.18);
  guest1Root.rotation.y = Math.PI;
  rootGroup.add(guest1Root);

  const kimonoSilkMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#6e2436',
      roughness: 0.44,
      metalness: 0.08,
    })
  );
  const kimonoObiMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#d2ac6b',
      roughness: 0.34,
      metalness: 0.36,
    })
  );
  const ivorySilkMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#f5efe2',
      roughness: 0.56,
    })
  );

  // Seated hips & kimono skirt resting cleanly on stool cushion (Y = 0.654, knees tucked cleanly under slab Y = 0.82)
  const g1Pelvis = new THREE.Mesh(
    registry.track(new THREE.SphereGeometry(0.15, 16, 12)),
    kimonoSilkMat
  );
  g1Pelvis.scale.set(1.06, 0.7, 1.04);
  g1Pelvis.position.set(0, 0.69, 0.01);
  g1Pelvis.castShadow = true;
  guest1Root.add(g1Pelvis);

  const thighGeo = registry.track(new THREE.CapsuleGeometry(0.064, 0.24, 8, 12));
  const shinGeo = registry.track(new THREE.CapsuleGeometry(0.048, 0.36, 8, 12));
  for (const side of [-1, 1] as const) {
    const thigh = new THREE.Mesh(thighGeo, kimonoSilkMat);
    thigh.rotation.x = Math.PI / 2 - 0.1;
    thigh.position.set(side * 0.082, 0.69, 0.18);
    guest1Root.add(thigh);

    const shin = new THREE.Mesh(shinGeo, kimonoSilkMat);
    shin.position.set(side * 0.078, 0.44, 0.3);
    shin.rotation.x = -0.12;
    guest1Root.add(shin);

    const shoe = new THREE.Mesh(registry.track(new THREE.BoxGeometry(0.064, 0.036, 0.13)), ebonyMat);
    shoe.position.set(side * 0.078, 0.23, 0.28);
    guest1Root.add(shoe);
  }

  const g1TorsoPivot = new THREE.Group();
  g1TorsoPivot.position.set(0, 0.74, 0.0);
  guest1Root.add(g1TorsoPivot);

  const g1Torso = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.135, 0.13, 0.44, 18)),
    kimonoSilkMat
  );
  g1Torso.scale.set(1.1, 1.0, 0.72);
  g1Torso.position.set(0, 0.23, 0);
  g1Torso.castShadow = true;
  g1TorsoPivot.add(g1Torso);

  // Woven champagne-gold kimono Obi waist sash + authentic folded back Otaiko knot
  const g1Obi = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.142, 0.143, 0.14, 20)),
    kimonoObiMat
  );
  g1Obi.scale.set(1.12, 1.0, 0.76);
  g1Obi.position.set(0, 0.12, 0);
  g1TorsoPivot.add(g1Obi);

  const g1ObiBow = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(0.175, 0.135, 0.072)),
    kimonoObiMat
  );
  g1ObiBow.position.set(0, 0.13, -0.13);
  g1ObiBow.castShadow = true;
  g1TorsoPivot.add(g1ObiBow);

  // Smooth sloped shoulders blended into kimono + crisp ivory juban inner silk collar
  const g1Shoulders = new THREE.Mesh(
    registry.track(new THREE.SphereGeometry(0.138, 16, 12)),
    kimonoSilkMat
  );
  g1Shoulders.scale.set(1.14, 0.34, 0.72);
  g1Shoulders.position.set(0, 0.435, 0);
  g1TorsoPivot.add(g1Shoulders);

  const g1Collar = new THREE.Mesh(
    registry.track(new THREE.TorusGeometry(0.064, 0.013, 8, 18)),
    ivorySilkMat
  );
  g1Collar.rotation.x = Math.PI / 2 + 0.28;
  g1Collar.position.set(0, 0.458, 0.018);
  g1TorsoPivot.add(g1Collar);

  const g1Neck = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.04, 0.046, 0.095, 14)),
    guest1SkinMat
  );
  g1Neck.position.set(0, 0.49, 0.008);
  g1TorsoPivot.add(g1Neck);

  const g1HeadRig = buildExpressiveHead(
    registry,
    {
      skinHex: '#f4d1b9',
      blushHex: '#e48586',
      lipHex: '#be4e52',
      hairHex: '#18161a',
      hairRoughness: 0.42,
      hairStyle: 'kyoto-chignon',
    },
    goldAccentMat,
    vermilionMat
  );
  g1HeadRig.headGroup.scale.set(0.92, 0.94, 0.92);
  g1HeadRig.headGroup.position.set(0, 0.57, 0.016);
  g1TorsoPivot.add(g1HeadRig.headGroup);

  // Lady Aoi Right Arm (-X local = +X world toward counter center!) holding Ceramic Sake Ochoko Cup
  const g1ShoulderCapGeo = registry.track(new THREE.SphereGeometry(0.048, 10, 8));
  const g1RightShoulder = new THREE.Group();
  g1RightShoulder.position.set(-0.165, 0.405, 0.015);
  g1TorsoPivot.add(g1RightShoulder);
  g1RightShoulder.add(new THREE.Mesh(g1ShoulderCapGeo, kimonoSilkMat));

  const g1UpperArmGeo = registry.track(new THREE.CapsuleGeometry(0.044, 0.19, 8, 12));
  const g1RightUpper = new THREE.Mesh(g1UpperArmGeo, kimonoSilkMat);
  g1RightUpper.position.set(0, -0.115, 0);
  g1RightShoulder.add(g1RightUpper);

  const g1RightElbow = new THREE.Group();
  g1RightElbow.position.set(0, -0.23, 0);
  g1RightShoulder.add(g1RightElbow);

  const g1ForearmGeo = registry.track(new THREE.CapsuleGeometry(0.032, 0.17, 8, 10));
  const g1RightForearm = new THREE.Mesh(g1ForearmGeo, guest1SkinMat);
  g1RightForearm.position.set(0, -0.105, 0);
  g1RightElbow.add(g1RightForearm);

  const g1HandGeo = registry.track(new THREE.SphereGeometry(0.03, 10, 8));
  const g1RightHand = new THREE.Mesh(g1HandGeo, guest1SkinMat);
  g1RightHand.position.set(0, -0.21, 0.01);
  g1RightElbow.add(g1RightHand);

  // Ceramic Sake Ochoko Cup with gold rim in Lady Aoi's right hand
  const guestCupGeo = registry.track(createGuestOchokoGeometry());
  const g1CupGroup = new THREE.Group();
  g1CupGroup.position.set(0.0, -0.215, 0.042);
  g1CupGroup.rotation.x = Math.PI / 2;
  const g1Cup = new THREE.Mesh(guestCupGeo, ceramicCupMat);
  g1Cup.castShadow = true;
  g1CupGroup.add(g1Cup);
  const g1CupRim = new THREE.Mesh(
    registry.track(new THREE.TorusGeometry(0.029, 0.0024, 6, 18)),
    goldAccentMat
  );
  g1CupRim.rotation.x = Math.PI / 2;
  g1CupRim.position.y = 0.048;
  g1CupGroup.add(g1CupRim);
  g1RightElbow.add(g1CupGroup);

  // Lady Aoi Left Arm (+X local) with sleek horizontal lacquered chopsticks
  const g1LeftShoulder = new THREE.Group();
  g1LeftShoulder.position.set(0.165, 0.405, 0.015);
  g1TorsoPivot.add(g1LeftShoulder);
  g1LeftShoulder.add(new THREE.Mesh(g1ShoulderCapGeo, kimonoSilkMat));

  const g1LeftUpper = new THREE.Mesh(g1UpperArmGeo, kimonoSilkMat);
  g1LeftUpper.position.set(0, -0.115, 0);
  g1LeftShoulder.add(g1LeftUpper);

  const g1LeftElbow = new THREE.Group();
  g1LeftElbow.position.set(0, -0.23, 0);
  g1LeftShoulder.add(g1LeftElbow);

  const g1LeftForearm = new THREE.Mesh(g1ForearmGeo, guest1SkinMat);
  g1LeftForearm.position.set(0, -0.105, 0);
  g1LeftElbow.add(g1LeftForearm);

  const g1LeftHand = new THREE.Mesh(g1HandGeo, guest1SkinMat);
  g1LeftHand.position.set(0, -0.21, 0.01);
  g1LeftElbow.add(g1LeftHand);

  const chopstickGeo = registry.track(new THREE.CylinderGeometry(0.0022, 0.0034, 0.21, 6));
  const g1Chopsticks = new THREE.Group();
  // Oriented forward along elbow -Y axis so sticks point gracefully horizontally toward counter dish
  g1Chopsticks.position.set(0, -0.25, 0.012);
  for (const offset of [-0.006, 0.006] as const) {
    const stick = new THREE.Mesh(chopstickGeo, ebonyMat);
    stick.position.set(offset, -0.06, 0);
    stick.rotation.z = offset * 3.0;
    g1Chopsticks.add(stick);
  }
  g1LeftElbow.add(g1Chopsticks);

  // --- Guest 2: Mr. Haruto on Stool S08 (X = +1.30, Z = 1.18) in Tailored Charcoal Ginza Blazer ---
  const guest2Root = new THREE.Group();
  guest2Root.name = 'VipGuestMrHaruto';
  guest2Root.position.set(1.3, 0, 1.18);
  guest2Root.rotation.y = Math.PI;
  rootGroup.add(guest2Root);

  const blazerMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#232834',
      roughness: 0.64,
      metalness: 0.08,
    })
  );
  const trousersMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#181b23',
      roughness: 0.76,
    })
  );
  const knitShirtMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#ede5d5',
      roughness: 0.68,
    })
  );

  const g2Pelvis = new THREE.Mesh(
    registry.track(new THREE.SphereGeometry(0.158, 16, 12)),
    trousersMat
  );
  g2Pelvis.scale.set(1.08, 0.7, 1.04);
  g2Pelvis.position.set(0, 0.69, 0.01);
  g2Pelvis.castShadow = true;
  guest2Root.add(g2Pelvis);

  for (const side of [-1, 1] as const) {
    const thigh = new THREE.Mesh(thighGeo, trousersMat);
    thigh.rotation.x = Math.PI / 2 - 0.1;
    thigh.position.set(side * 0.092, 0.695, 0.185);
    guest2Root.add(thigh);

    const shin = new THREE.Mesh(shinGeo, trousersMat);
    shin.position.set(side * 0.088, 0.44, 0.305);
    shin.rotation.x = -0.12;
    guest2Root.add(shin);

    const shoe = new THREE.Mesh(registry.track(new THREE.BoxGeometry(0.072, 0.04, 0.145)), ebonyMat);
    shoe.position.set(side * 0.088, 0.23, 0.285);
    guest2Root.add(shoe);
  }

  const g2TorsoPivot = new THREE.Group();
  g2TorsoPivot.position.set(0, 0.74, 0.0);
  guest2Root.add(g2TorsoPivot);

  const g2Torso = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.162, 0.144, 0.47, 18)),
    blazerMat
  );
  g2Torso.scale.set(1.16, 1.0, 0.72);
  g2Torso.position.set(0, 0.245, 0);
  g2Torso.castShadow = true;
  g2TorsoPivot.add(g2Torso);

  const g2Shoulders = new THREE.Mesh(
    registry.track(new THREE.SphereGeometry(0.164, 18, 12)),
    blazerMat
  );
  g2Shoulders.scale.set(1.16, 0.34, 0.72);
  g2Shoulders.position.set(0, 0.46, 0);
  g2Shoulders.castShadow = true;
  g2TorsoPivot.add(g2Shoulders);

  // Warm ivory cashmere knit mock-neck + blazer pocket square
  const g2ShirtFront = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(0.078, 0.21, 0.022)),
    knitShirtMat
  );
  g2ShirtFront.position.set(0, 0.37, 0.114);
  g2TorsoPivot.add(g2ShirtFront);

  const pocketSquare = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(0.038, 0.012, 0.012)),
    goldAccentMat
  );
  pocketSquare.position.set(0.09, 0.35, 0.118);
  pocketSquare.rotation.z = 0.08;
  g2TorsoPivot.add(pocketSquare);

  const g2Neck = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.048, 0.054, 0.095, 14)),
    guest2SkinMat
  );
  g2Neck.position.set(0, 0.515, 0.008);
  g2TorsoPivot.add(g2Neck);

  const g2HeadRig = buildExpressiveHead(
    registry,
    {
      skinHex: '#e8bd9d',
      blushHex: '#d88875',
      lipHex: '#b4625a',
      hairHex: '#1f1d1c',
      hairRoughness: 0.52,
      hairStyle: 'ginza-groomed',
    },
    goldAccentMat,
    vermilionMat
  );
  g2HeadRig.headGroup.scale.set(0.98, 1.0, 0.98);
  g2HeadRig.headGroup.position.set(0, 0.6, 0.015);
  g2TorsoPivot.add(g2HeadRig.headGroup);

  // Mr. Haruto Left Arm (+X local = -X world toward counter center!) holding Ceramic Sake Ochoko Cup
  const g2ShoulderCapGeo = registry.track(new THREE.SphereGeometry(0.054, 10, 8));
  const g2LeftShoulder = new THREE.Group();
  g2LeftShoulder.position.set(0.195, 0.425, 0.015);
  g2TorsoPivot.add(g2LeftShoulder);
  g2LeftShoulder.add(new THREE.Mesh(g2ShoulderCapGeo, blazerMat));

  const g2UpperArmGeo = registry.track(new THREE.CapsuleGeometry(0.05, 0.2, 8, 12));
  const g2LeftUpper = new THREE.Mesh(g2UpperArmGeo, blazerMat);
  g2LeftUpper.position.set(0, -0.125, 0);
  g2LeftShoulder.add(g2LeftUpper);

  const g2LeftElbow = new THREE.Group();
  g2LeftElbow.position.set(0, -0.245, 0);
  g2LeftShoulder.add(g2LeftElbow);

  const g2ForearmGeo = registry.track(new THREE.CapsuleGeometry(0.039, 0.19, 8, 10));
  const g2LeftForearm = new THREE.Mesh(g2ForearmGeo, blazerMat);
  g2LeftForearm.position.set(0, -0.11, 0);
  g2LeftElbow.add(g2LeftForearm);

  const g2LeftHand = new THREE.Mesh(chefHandGeo, guest2SkinMat);
  g2LeftHand.scale.set(0.88, 1.02, 0.7);
  g2LeftHand.position.set(0, -0.22, 0.012);
  g2LeftElbow.add(g2LeftHand);

  const g2CupGroup = new THREE.Group();
  g2CupGroup.position.set(0, -0.225, 0.046);
  g2CupGroup.rotation.x = Math.PI / 2;
  const g2Cup = new THREE.Mesh(guestCupGeo, ceramicCupMat);
  g2Cup.castShadow = true;
  g2CupGroup.add(g2Cup);
  const g2CupRim = new THREE.Mesh(
    registry.track(new THREE.TorusGeometry(0.029, 0.0024, 6, 18)),
    goldAccentMat
  );
  g2CupRim.rotation.x = Math.PI / 2;
  g2CupRim.position.y = 0.048;
  g2CupGroup.add(g2CupRim);
  g2LeftElbow.add(g2CupGroup);

  // Mr. Haruto Right Arm (-X local) holding sleek horizontal lacquered chopsticks
  const g2RightShoulder = new THREE.Group();
  g2RightShoulder.position.set(-0.195, 0.425, 0.015);
  g2TorsoPivot.add(g2RightShoulder);
  g2RightShoulder.add(new THREE.Mesh(g2ShoulderCapGeo, blazerMat));

  const g2RightUpper = new THREE.Mesh(g2UpperArmGeo, blazerMat);
  g2RightUpper.position.set(0, -0.125, 0);
  g2RightShoulder.add(g2RightUpper);

  const g2RightElbow = new THREE.Group();
  g2RightElbow.position.set(0, -0.245, 0);
  g2RightShoulder.add(g2RightElbow);

  const g2RightForearm = new THREE.Mesh(g2ForearmGeo, blazerMat);
  g2RightForearm.position.set(0, -0.11, 0);
  g2RightElbow.add(g2RightForearm);

  const g2RightHand = new THREE.Mesh(chefHandGeo, guest2SkinMat);
  g2RightHand.scale.set(0.88, 1.02, 0.7);
  g2RightHand.position.set(0, -0.22, 0.012);
  g2RightElbow.add(g2RightHand);

  const g2Chopsticks = new THREE.Group();
  g2Chopsticks.position.set(0, -0.255, 0.012);
  for (const offset of [-0.006, 0.006] as const) {
    const stick = new THREE.Mesh(chopstickGeo, ebonyMat);
    stick.position.set(offset, -0.06, 0);
    stick.rotation.z = offset * 3.0;
    g2Chopsticks.add(stick);
  }
  g2RightElbow.add(g2Chopsticks);

  // =========================================================================
  // 4. RISING TRANSLUCENT TETSUBIN STEAM + BINCHOTAN ABURI SEAR HALO + TOAST GLINT
  //    (100% Emissive/Additive Meshes)
  // =========================================================================
  const steamPuffGeo = registry.track(new THREE.SphereGeometry(0.044, 12, 10));
  const steamPuffs: SteamPuffActor[] = [];
  for (let i = 0; i < 9; i += 1) {
    const isTetsubin = i < 7;
    const mat = registry.track(
      new THREE.MeshBasicMaterial({
        color: '#fff6e6',
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    const mesh = new THREE.Mesh(steamPuffGeo, mat);
    rootGroup.add(mesh);
    steamPuffs.push({
      mesh,
      mat,
      phaseOffset: i / (isTetsubin ? 7 : 2),
      baseX: isTetsubin ? 0.96 : -0.22,
      baseY: isTetsubin ? 1.09 : 0.99,
      baseZ: isTetsubin ? 0.18 : 0.18,
      riseHeight: isTetsubin ? 0.68 : 0.36,
      driftRadius: isTetsubin ? 0.048 : 0.032,
    });
  }

  // Warm Amber Binchotan Aburi Sear Glow Halo over counter dish & slate geta
  const aburiOuterMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#ff8a24',
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const aburiCoreMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#ffd984',
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const aburiRingMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#ffab44',
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const aburiHaloGroup = new THREE.Group();
  aburiHaloGroup.position.set(-0.22, 0.985, 0.18);
  rootGroup.add(aburiHaloGroup);

  const aburiDomeOuter = new THREE.Mesh(registry.track(new THREE.SphereGeometry(0.24, 18, 12)), aburiOuterMat);
  aburiDomeOuter.scale.set(1.35, 0.55, 1.05);
  aburiHaloGroup.add(aburiDomeOuter);

  const aburiDomeCore = new THREE.Mesh(registry.track(new THREE.SphereGeometry(0.12, 16, 10)), aburiCoreMat);
  aburiDomeCore.scale.set(1.25, 0.45, 0.95);
  aburiHaloGroup.add(aburiDomeCore);

  const aburiCounterDisc = new THREE.Mesh(registry.track(new THREE.CircleGeometry(0.36, 28)), aburiRingMat);
  aburiCounterDisc.rotation.x = -Math.PI / 2;
  aburiCounterDisc.position.y = -0.052;
  aburiHaloGroup.add(aburiCounterDisc);

  const heroAburiHalo = new THREE.Mesh(registry.track(new THREE.SphereGeometry(0.21, 16, 10)), aburiOuterMat);
  heroAburiHalo.scale.set(1.2, 0.48, 1.2);
  heroAburiHalo.position.set(0.35, 0.99, 0.18);
  rootGroup.add(heroAburiHalo);

  // Subtle spotlight sheen ring over the Black Slate Geta Tray during Otoro Slice plating
  const platingSheenMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#ffe8be',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const platingSheenDisc = new THREE.Mesh(
    registry.track(new THREE.RingGeometry(0.16, 0.24, 32)),
    platingSheenMat
  );
  platingSheenDisc.rotation.x = -Math.PI / 2;
  platingSheenDisc.position.set(-0.22, 0.935, 0.18);
  rootGroup.add(platingSheenDisc);

  // 10 pre-allocated warm glowing sear spark motes rising over the counter dishes during Binchotan Aburi
  const moteGeo = registry.track(new THREE.SphereGeometry(0.0085, 8, 6));
  const searMotes: SearMoteActor[] = [];
  for (let i = 0; i < 10; i += 1) {
    const mat = registry.track(
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#ffd778' : '#ff7b24',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const mesh = new THREE.Mesh(moteGeo, mat);
    rootGroup.add(mesh);
    const onHero = i >= 6;
    searMotes.push({
      mesh,
      mat,
      phaseOffset: i * 0.1,
      originX: onHero ? 0.35 : -0.22,
      originZ: 0.18,
      angle: i * 1.4,
      radius: 0.06 + (i % 3) * 0.045,
    });
  }

  // Soft golden shimmer aura around lifted Sake cups during Sake Toast
  const toastShimmerMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#ffe2a6',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const shimmerGeo = registry.track(new THREE.SphereGeometry(0.068, 12, 10));
  const g1ToastShimmer = new THREE.Mesh(shimmerGeo, toastShimmerMat);
  g1ToastShimmer.position.set(0, 0.045, 0);
  g1CupGroup.add(g1ToastShimmer);

  const g2ToastShimmer = new THREE.Mesh(shimmerGeo, toastShimmerMat);
  g2ToastShimmer.position.set(0, 0.045, 0);
  g2CupGroup.add(g2ToastShimmer);

  // Smoothly damped state scalars (zero allocations inside frame loop!)
  let smoothBow = 0.72;
  let smoothKnife = 0.0;
  let smoothAburi = 0.0;
  let smoothToast = 0.0;
  let smoothLean = 0.2;
  let smoothSteam = 0.92;
  let smoothChopsticks = 0.0;
  let smoothTea = 0.88;
  let smoothNigiri = 0.2;

  const damp = (cur: number, tgt: number, speed: number, dt: number): number => {
    const alpha = 1 - Math.exp(-speed * dt);
    return cur + (tgt - cur) * alpha;
  };

  return {
    rootGroup,
    update(dt, elapsedSec, weights, options) {
      const clampedDt = dt > 0 ? Math.min(0.05, dt) : 0.016;
      const t = elapsedSec;

      // Never clip camera into a VIP guest's head when inspecting their exact Seat POV
      const hideGuest1 = options.cameraMode === 'seat-pov' && options.activeSeatId === 'S04';
      const hideGuest2 = options.cameraMode === 'seat-pov' && options.activeSeatId === 'S08';
      guest1Root.visible = !hideGuest1;
      guest2Root.visible = !hideGuest2;

      if (!options.isPaused) {
        smoothBow = damp(smoothBow, weights.chefBowIntensity, 5.5, clampedDt);
        smoothKnife = damp(smoothKnife, weights.knifeGlideIntensity, 6.2, clampedDt);
        smoothAburi = damp(smoothAburi, weights.aburiSearGlow, 6.5, clampedDt);
        smoothToast = damp(smoothToast, weights.guestToastLift, 5.8, clampedDt);
        smoothLean = damp(smoothLean, weights.guestLeanIn, 5.2, clampedDt);
        smoothSteam = damp(smoothSteam, weights.teaSteamLevel, 4.0, clampedDt);
        smoothChopsticks = damp(smoothChopsticks, weights.guestChopstickPoise, 5.4, clampedDt);
        smoothTea = damp(smoothTea, weights.guestTeaCradle, 5.0, clampedDt);
        smoothNigiri = damp(smoothNigiri, weights.nigiriPresentProgress, 5.2, clampedDt);
      }

      // ---- A. ITAMAE KENJI ANIMATION (Warm Bow, Precision Horizontal Yanagiba Slice, Aburi Sear) ----
      const breath = Math.sin(t * 2.1) * 0.011;
      chefTorsoPivot.position.y = 0.96 + breath;
      chefTorsoPivot.rotation.x = 0.04 + smoothBow * 0.24 + smoothKnife * 0.1 + smoothAburi * 0.15;
      chefTorsoPivot.rotation.y = Math.sin(t * 0.65) * 0.045 - smoothKnife * 0.06 + smoothToast * 0.04;

      // Expressive head glance & proud nodding
      chefHeadRig.headGroup.rotation.x =
        0.04 + smoothBow * 0.16 + smoothKnife * 0.18 + smoothAburi * 0.16 + Math.sin(t * 1.9) * 0.03;
      chefHeadRig.headGroup.rotation.y =
        Math.sin(t * 0.72) * 0.12 * (1 - smoothKnife * 0.72) - smoothKnife * 0.05;
      const chefBrowLift = 0.025 + smoothToast * 0.005 + smoothBow * 0.003;
      chefHeadRig.leftBrow.position.y = chefBrowLift;
      chefHeadRig.rightBrow.position.y = chefBrowLift;

      // Show Yanagiba blade actively in Kenji's hand during Otoro Slice, Hibashi tongs during Binchotan Aburi,
      // and open welcoming hands during Welcome Tea / Sake Toast for unmistakable phase choreography!
      const showTongs = smoothAburi > 0.35;
      const showHandBlade = smoothKnife > 0.25 && !showTongs;
      handYanagibaGroup.visible = showHandBlade;
      aburiTongsGroup.visible = showTongs;

      // Precision Yanagiba single-pull slicing stroke horizontally over the Hinoki cutting board
      const sliceWave = Math.sin(t * 2.6);
      const sliceArc = Math.cos(t * 2.6);

      // Right arm (-X side): Welcome respectful bow -> Horizontal Yanagiba glide over Saku -> Aburi Tongs -> Toast
      chefRightShoulder.rotation.x =
        -0.28 -
        smoothKnife * (0.34 + sliceWave * 0.12) -
        smoothAburi * (0.58 + Math.sin(t * 3.1) * 0.06) -
        smoothToast * 0.32;
      chefRightShoulder.rotation.z =
        -0.1 - smoothKnife * (0.16 + sliceArc * 0.08) - smoothAburi * 0.08 + smoothBow * 0.14;
      chefRightShoulder.rotation.y = smoothKnife * (0.24 + sliceWave * 0.14) + smoothAburi * 0.12;

      chefRightElbow.rotation.x =
        -0.54 -
        smoothKnife * (0.32 - sliceWave * 0.14) -
        smoothAburi * 0.24 -
        smoothToast * 0.28;
      chefRightElbow.rotation.y = smoothKnife * (0.2 + sliceWave * 0.12);

      // Keep gleaming Yanagiba blade level across the cutting board with broad mirror-steel face catching camera & pendant light!
      handYanagibaGroup.rotation.set(
        1.82 + sliceArc * 0.08,
        -0.32 + sliceWave * 0.16,
        0.08
      );

      // Left arm (+X side): Respectful welcome poise -> Plating Ruby Otoro Nigiri forward -> Warm toast gesture
      const plateGlide = 0.5 - 0.5 * Math.cos(t * 1.9);
      chefLeftShoulder.rotation.x =
        -0.28 -
        smoothKnife * (0.48 + plateGlide * 0.22) -
        smoothAburi * 0.42 -
        smoothToast * 0.58;
      chefLeftShoulder.rotation.z =
        0.1 + smoothKnife * 0.06 + smoothToast * 0.18 - smoothBow * 0.14;
      chefLeftElbow.rotation.x =
        -0.54 - smoothKnife * (0.24 - plateGlide * 0.1) - smoothToast * 0.36;

      // Animate 3rd Ruby Otoro Nigiri sliding cleanly into place on the Black Slate Geta Tray
      animatedNigiri.position.set(
        0.1,
        0.036 + (1 - smoothNigiri) * 0.075 + smoothKnife * Math.max(0, sliceArc) * 0.012,
        0.006 - (1 - smoothNigiri) * 0.24
      );
      animatedNigiri.rotation.y = 0.14 + (1 - smoothNigiri) * 0.32;

      // Subtle warm accent ring highlighting freshly plated slate geta during Otoro Slice
      platingSheenMat.opacity = smoothKnife * (0.22 + 0.08 * Math.sin(t * 3.4));
      platingSheenDisc.visible = platingSheenMat.opacity > 0.02;

      // ---- B. VIP GUEST 1 ("Lady Aoi", S04) ANIMATION ----
      const g1Breath = Math.sin(t * 2.35 + 0.7) * 0.008;
      g1TorsoPivot.position.y = 0.74 + g1Breath;
      g1TorsoPivot.rotation.y = -0.48 - smoothToast * 0.22;
      g1TorsoPivot.rotation.x = 0.06 + smoothLean * 0.2 + smoothTea * 0.09;
      g1HeadRig.headGroup.rotation.y = -0.24 - smoothToast * 0.24 + Math.sin(t * 0.85) * 0.06;
      g1HeadRig.headGroup.rotation.x =
        -0.02 + Math.sin(t * 2.1 + 0.4) * (0.045 + smoothKnife * 0.03 + smoothToast * 0.035) + smoothLean * 0.08;
      const g1BrowY = 0.025 + smoothToast * 0.005 + smoothAburi * 0.004;
      g1HeadRig.leftBrow.position.y = g1BrowY;
      g1HeadRig.rightBrow.position.y = g1BrowY;

      // Lady Aoi Right Arm (-X local = +X world, toward counter center): lifts Ceramic Sake Ochoko Cup on Toast!
      const toastPulse1 = Math.sin(t * 2.4) * 0.04;
      g1RightShoulder.rotation.x =
        -0.46 - smoothToast * (0.62 + toastPulse1) - smoothTea * 0.16 - smoothLean * 0.08;
      g1RightShoulder.rotation.z = -0.04 - smoothToast * 0.16;
      g1RightElbow.rotation.x = -0.66 - smoothToast * 0.44 - smoothTea * 0.16;

      // Lady Aoi Left Arm (+X local): holds sleek horizontal chopsticks poised during Otoro Slice
      g1LeftShoulder.rotation.x = -0.46 - smoothChopsticks * 0.26 - smoothTea * 0.12;
      g1LeftElbow.rotation.x = -0.72 - smoothChopsticks * 0.22;
      g1Chopsticks.visible = smoothChopsticks > 0.18 || smoothAburi > 0.15;

      // ---- C. VIP GUEST 2 ("Mr. Haruto", S08) ANIMATION ----
      const g2Breath = Math.sin(t * 2.15 + 1.9) * 0.008;
      g2TorsoPivot.position.y = 0.74 + g2Breath;
      g2TorsoPivot.rotation.y = 0.5 + smoothToast * 0.26;
      g2TorsoPivot.rotation.x = 0.06 + smoothLean * 0.21 + smoothTea * 0.09;
      g2HeadRig.headGroup.rotation.y = 0.28 + smoothToast * 0.26 + Math.cos(t * 0.78) * 0.06;
      g2HeadRig.headGroup.rotation.x =
        -0.02 + Math.sin(t * 1.95 + 1.4) * (0.045 + smoothKnife * 0.03 + smoothToast * 0.04) + smoothLean * 0.07;
      const g2BrowY = 0.025 + smoothToast * 0.005 + smoothAburi * 0.004;
      g2HeadRig.leftBrow.position.y = g2BrowY;
      g2HeadRig.rightBrow.position.y = g2BrowY;

      // Mr. Haruto Left Arm (+X local = -X world, toward counter center): raises Ceramic Sake Ochoko Cup on Toast!
      const toastPulse2 = Math.sin(t * 2.4 + 0.5) * 0.04;
      g2LeftShoulder.rotation.x =
        -0.46 - smoothToast * (0.64 + toastPulse2) - smoothTea * 0.16 - smoothLean * 0.08;
      g2LeftShoulder.rotation.z = 0.04 + smoothToast * 0.16;
      g2LeftElbow.rotation.x = -0.66 - smoothToast * 0.44 - smoothTea * 0.16;

      // Mr. Haruto Right Arm (-X local): holds horizontal chopsticks poised during Otoro Slice
      g2RightShoulder.rotation.x = -0.46 - smoothChopsticks * 0.26 - smoothTea * 0.12;
      g2RightElbow.rotation.x = -0.72 - smoothChopsticks * 0.22;
      g2Chopsticks.visible = smoothChopsticks > 0.18 || smoothAburi > 0.15;

      // ---- D. RISING TRANSLUCENT TETSUBIN & DISH STEAM PLUMES ----
      const steamSpeed = 0.26 + smoothSteam * 0.16;
      for (let i = 0; i < steamPuffs.length; i += 1) {
        const puff = steamPuffs[i]!;
        const cycle = (t * steamSpeed + puff.phaseOffset) % 1;
        const fadeIn = Math.min(1, cycle * 4.2);
        const fadeOut = 1 - Math.max(0, (cycle - 0.46) / 0.54);
        const alpha = fadeIn * fadeOut * (0.42 * smoothSteam);

        const swirlAngle = t * 1.3 + i * 1.25 + cycle * 4.2;
        const spread = puff.driftRadius * (0.35 + cycle * 1.45);
        puff.mesh.position.set(
          puff.baseX + Math.cos(swirlAngle) * spread,
          puff.baseY + cycle * puff.riseHeight,
          puff.baseZ + Math.sin(swirlAngle) * spread
        );
        const s = 0.72 + cycle * 1.9;
        puff.mesh.scale.set(s, s * 1.22, s);
        puff.mat.opacity = alpha;
        puff.mesh.visible = alpha > 0.01;
      }

      // ---- E. WARM AMBER BINCHOTAN ABURI SEAR GLOW HALO & SPARK MOTES ----
      const aburiPulse = 0.88 + 0.12 * Math.sin(t * 7.2);
      const aburiEnergy = smoothAburi * aburiPulse;
      aburiOuterMat.opacity = aburiEnergy * 0.38;
      aburiCoreMat.opacity = aburiEnergy * 0.5;
      aburiRingMat.opacity = aburiEnergy * 0.36;
      aburiHaloGroup.visible = aburiEnergy > 0.02;
      heroAburiHalo.visible = aburiEnergy > 0.02;
      if (aburiHaloGroup.visible) {
        const haloScale = 0.94 + 0.12 * Math.sin(t * 5.6);
        aburiHaloGroup.scale.set(haloScale, haloScale, haloScale);
        heroAburiHalo.scale.set(1.2 * haloScale, 0.48 * haloScale, 1.2 * haloScale);
      }

      for (let i = 0; i < searMotes.length; i += 1) {
        const m = searMotes[i]!;
        const c = (t * 0.92 + m.phaseOffset) % 1;
        const a = Math.sin(c * Math.PI) * smoothAburi * 0.92;
        m.mesh.visible = a > 0.02;
        if (m.mesh.visible) {
          const theta = m.angle + t * 1.8;
          m.mesh.position.set(
            m.originX + Math.cos(theta) * m.radius * (0.5 + c * 0.9),
            0.97 + c * 0.34,
            m.originZ + Math.sin(theta) * m.radius * (0.5 + c * 0.9)
          );
          const sc = 0.6 + Math.sin(c * Math.PI) * 0.9;
          m.mesh.scale.set(sc, sc, sc);
          m.mat.opacity = a;
        }
      }

      // ---- F. ARTISAN SAKE TOAST SHIMMER ----
      const toastGlow = smoothToast * (0.28 + 0.08 * Math.sin(t * 4.2));
      toastShimmerMat.opacity = toastGlow;
      g1ToastShimmer.visible = toastGlow > 0.02;
      g2ToastShimmer.visible = toastGlow > 0.02;
    },
  };
}
