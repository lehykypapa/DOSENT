import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Check,
  Edit3,
  Plus,
  Share2,
  Volume2,
} from 'lucide-react';
import { ERAS } from '../data/artifacts';
import { EraType, ExhibitData, MuseumData } from '../types/museum';

interface Museum3DViewProps {
  museum: MuseumData;
  exhibits: ExhibitData[];
  isPublishedView: boolean;
  isOwner: boolean;
  publishedMuseumId: string | null;
  guestbookCount?: number;
  onSelectExhibit: (index: number) => void;
  onOpenAddArtifact: (era: EraType) => void;
  onOpenStudio: () => void;
  onOpenGuestbook?: () => void;
}

interface PedestalRecord {
  exhibitIndex: number;
  exhibit: ExhibitData;
  position: THREE.Vector3;
  collarMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
}

interface EraBayInfo {
  era: EraType;
  startZ: number;
  endZ: number;
  centerZ: number;
  count: number;
}

function createWoodFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#B8956A';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row += 1) {
    const y = row * plankH;
    const offset = (row % 2) * 128;
    for (let col = -1; col < 3; col += 1) {
      const x = col * 256 + offset;
      const shade = 15 + ((row * 7 + col * 13) & 15);
      ctx.fillStyle = `rgb(${168 + shade}, ${134 + Math.round(shade * 0.7)}, ${96 + Math.round(shade * 0.5)})`;
      ctx.fillRect(x + 2, y + 2, 252, plankH - 4);

      ctx.strokeStyle = 'rgba(72, 48, 28, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, 254, plankH - 2);

      // Wood grain streaks
      ctx.strokeStyle = 'rgba(92, 62, 34, 0.14)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 5; g += 1) {
        const gy = y + 10 + g * 11;
        ctx.beginPath();
        ctx.moveTo(x + 8, gy);
        ctx.lineTo(x + 244, gy + ((g % 2 === 0 ? 1 : -1) * 2));
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 16);
  return tex;
}

function createLimestoneWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#EAE3D5';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 600; i += 1) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 120, 105, 0.08)' : 'rgba(255, 252, 245, 0.18)';
    ctx.fillRect(x, y, 3, 3);
  }

  ctx.strokeStyle = 'rgba(140, 130, 115, 0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 0, 256, 128);
  ctx.strokeRect(0, 128, 256, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  return tex;
}

function createPlaqueTexture(title: string, subtitle: string, darkBg = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = darkBg ? '#1E1A16' : '#FBF9F5';
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = darkBg ? '#B38B59' : '#8C3B1A';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.fillStyle = darkBg ? '#D6CEBE' : '#8C3B1A';
  ctx.font = '600 22px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(subtitle.slice(0, 26), 256, 66);

  ctx.fillStyle = darkBg ? '#FFFFFF' : '#1C1917';
  ctx.font = 'bold 34px "Gowun Batang", Georgia, serif';
  ctx.fillText(title.slice(0, 18), 256, 124);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, 'rgba(18, 14, 10, 0.55)');
  grad.addColorStop(1, 'rgba(18, 14, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Reusable pre-allocated math helpers outside render loop
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();

export function Museum3DView({
  museum,
  exhibits,
  isPublishedView,
  isOwner,
  publishedMuseumId,
  guestbookCount = 0,
  onSelectExhibit,
  onOpenAddArtifact,
  onOpenStudio,
  onOpenGuestbook,
}: Museum3DViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectExhibit);
  onSelectRef.current = onSelectExhibit;

  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [currentEra, setCurrentEra] = useState<EraType>('선사시대');
  const [nearbyExhibit, setNearbyExhibit] = useState<{
    index: number;
    exhibit: ExhibitData;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Movement & camera target refs shared with Three.js loop
  const keysRef = useRef<Record<string, boolean>>({});
  const touchMoveRef = useRef({ forward: 0, strafe: 0, turn: 0 });
  const teleportTargetRef = useRef<{ pos: THREE.Vector3; yaw: number } | null>(null);

  const eraBays = useMemo<EraBayInfo[]>(() => {
    let cursorZ = 14;
    const bays: EraBayInfo[] = [];
    for (const era of ERAS) {
      const count = exhibits.filter((ex) => ex.era === era).length;
      const rows = Math.max(1, Math.ceil(count / 2));
      const depth = rows * 5.2 + 4.0;
      const startZ = cursorZ;
      const endZ = cursorZ - depth;
      bays.push({
        era,
        startZ,
        endZ,
        centerZ: (startZ + endZ) / 2,
        count,
      });
      cursorZ = endZ - 1.5;
    }
    return bays;
  }, [exhibits]);

  const eraBaysRef = useRef(eraBays);
  eraBaysRef.current = eraBays;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const handleContextRestored = () => {
      setWebglUnavailable(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1B1815');
    scene.fog = new THREE.Fog('#1B1815', 22, 62);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 80);
    const firstBay = eraBays[0];
    camera.position.set(0, 1.65, firstBay ? firstBay.startZ - 0.5 : 13.5);
    let yaw = 0; // 0 looks toward -Z (down the gallery)
    let pitch = -0.03;

    // Warm/Cool Studio Museum Lighting
    const hemiLight = new THREE.HemisphereLight(0xf6efe2, 0x3b332b, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.45);
    keyLight.position.set(6, 10, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 45;
      keyLight.shadow.camera.left = -16;
      keyLight.shadow.camera.right = 16;
      keyLight.shadow.camera.top = 18;
      keyLight.shadow.camera.bottom = -18;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xcdd9ea, 0.45);
    fillLight.position.set(-8, 6, -12);
    scene.add(fillLight);

    const disposables: { dispose: () => void }[] = [envTexture];
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Calculate hall Z bounds
    const northZ = (eraBays[eraBays.length - 1]?.endZ ?? -20) - 3;
    const southZ = (eraBays[0]?.startZ ?? 16) + 3;
    const hallLength = southZ - northZ;
    const hallCenterZ = (southZ + northZ) / 2;
    const hallWidth = 15.6;
    const wallH = 5.8;

    // Floor + Central Stone Runner
    const floorTex = createWoodFloorTexture();
    floorTex.anisotropy = maxAniso;
    floorTex.repeat.set(6, Math.max(8, Math.round(hallLength / 2.8)));
    disposables.push(floorTex);

    const floorGeo = new THREE.PlaneGeometry(hallWidth, hallLength);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.45,
      metalness: 0.05,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, 0, hallCenterZ);
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);
    disposables.push(floorGeo, floorMat);

    const runnerGeo = new THREE.PlaneGeometry(3.8, hallLength - 2);
    const runnerMat = new THREE.MeshStandardMaterial({
      color: 0x352e28,
      roughness: 0.85,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const runnerMesh = new THREE.Mesh(runnerGeo, runnerMat);
    runnerMesh.rotation.x = -Math.PI / 2;
    runnerMesh.position.set(0, 0.02, hallCenterZ);
    runnerMesh.receiveShadow = !isSoftwareGl;
    scene.add(runnerMesh);
    disposables.push(runnerGeo, runnerMat);

    // Limestone Gallery Walls + Trim
    const wallTex = createLimestoneWallTexture();
    wallTex.anisotropy = maxAniso;
    wallTex.repeat.set(Math.round(hallLength / 4), 2);
    disposables.push(wallTex);

    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.82,
      metalness: 0.02,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x3c2e22,
      roughness: 0.55,
      metalness: 0.25,
    });
    disposables.push(wallMat, trimMat);

    const sideWallGeo = new THREE.BoxGeometry(0.4, wallH, hallLength);
    const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
    leftWall.position.set(-hallWidth / 2, wallH / 2, hallCenterZ);
    const rightWall = new THREE.Mesh(sideWallGeo, wallMat);
    rightWall.position.set(hallWidth / 2, wallH / 2, hallCenterZ);
    scene.add(leftWall, rightWall);
    disposables.push(sideWallGeo);

    const endWallGeo = new THREE.BoxGeometry(hallWidth, wallH, 0.4);
    const northWall = new THREE.Mesh(endWallGeo, wallMat);
    northWall.position.set(0, wallH / 2, northZ);
    const southWall = new THREE.Mesh(endWallGeo, wallMat);
    southWall.position.set(0, wallH / 2, southZ);
    scene.add(northWall, southWall);
    disposables.push(endWallGeo);

    // Ceiling & Skylight Panels
    const ceilGeo = new THREE.PlaneGeometry(hallWidth, hallLength);
    const ceilMat = new THREE.MeshStandardMaterial({
      color: 0x26211c,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    const ceiling = new THREE.Mesh(ceilGeo, ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, wallH, hallCenterZ);
    scene.add(ceiling);
    disposables.push(ceilGeo, ceilMat);

    // Architectural Era Headers & Skylights
    const skylightGeo = new THREE.BoxGeometry(4.4, 0.08, 2.2);
    const skylightMat = new THREE.MeshStandardMaterial({
      color: 0xfff8ec,
      emissive: 0xffe9c7,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    const beamGeo = new THREE.BoxGeometry(hallWidth - 0.6, 0.35, 0.35);
    disposables.push(skylightGeo, skylightMat, beamGeo);

    eraBays.forEach((bay, idx) => {
      const skylight = new THREE.Mesh(skylightGeo, skylightMat);
      skylight.position.set(0, wallH - 0.08, bay.centerZ);
      scene.add(skylight);

      const beam = new THREE.Mesh(beamGeo, trimMat);
      beam.position.set(0, wallH - 0.45, bay.startZ - 0.3);
      scene.add(beam);

      // Hanging Era Banner Sign
      const bannerTex = createPlaqueTexture(
        `${bay.era} 전시실`,
        `0${idx + 1} · GALLERY ZONE`,
        true,
      );
      bannerTex.anisotropy = maxAniso;
      disposables.push(bannerTex);
      const bannerGeo = new THREE.BoxGeometry(3.2, 1.0, 0.08);
      const bannerMat = new THREE.MeshStandardMaterial({
        map: bannerTex,
        roughness: 0.4,
        metalness: 0.15,
      });
      const bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
      bannerMesh.position.set(0, 4.3, bay.startZ - 0.3);
      scene.add(bannerMesh);
      disposables.push(bannerGeo, bannerMat);

      // Wooden Museum Bench in wider bays
      const benchGroup = new THREE.Group();
      const seatGeo = new THREE.BoxGeometry(1.8, 0.1, 0.65);
      const seatMat = new THREE.MeshStandardMaterial({ color: 0x6b4b32, roughness: 0.6 });
      const legGeo = new THREE.BoxGeometry(0.1, 0.42, 0.52);
      const seat = new THREE.Mesh(seatGeo, seatMat);
      seat.position.y = 0.47;
      const legL = new THREE.Mesh(legGeo, trimMat);
      legL.position.set(-0.7, 0.21, 0);
      const legR = new THREE.Mesh(legGeo, trimMat);
      legR.position.set(0.7, 0.21, 0);
      benchGroup.add(seat, legL, legR);
      benchGroup.position.set(0, 0, bay.centerZ);
      scene.add(benchGroup);
      disposables.push(seatGeo, seatMat, legGeo);
    });

    // Composite Display Pedestals for every exhibit
    const contactTex = createContactShadowTexture();
    disposables.push(contactTex);
    const contactMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    });
    const contactGeo = new THREE.PlaneGeometry(2.4, 2.4);

    const plinthBaseGeo = new THREE.BoxGeometry(1.45, 0.16, 1.45);
    const plinthColGeo = new THREE.BoxGeometry(1.12, 0.92, 1.12);
    const collarGeo = new THREE.BoxGeometry(1.22, 0.08, 1.22);
    const glassHoodGeo = new THREE.BoxGeometry(1.06, 1.18, 1.06);
    const frameBackGeo = new THREE.BoxGeometry(0.86, 0.96, 0.08);
    const artPlaneGeo = new THREE.PlaneGeometry(0.76, 0.76);
    const nameplateGeo = new THREE.PlaneGeometry(0.88, 0.32);
    const hitBoxGeo = new THREE.BoxGeometry(1.6, 2.4, 1.6);

    const basaltMat = new THREE.MeshStandardMaterial({ color: 0x26221e, roughness: 0.85, metalness: 0.08 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xddd4c3, roughness: 0.68, metalness: 0.05 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.1,
      metalness: 0.05,
      transparent: true,
      opacity: isSoftwareGl ? 0.18 : 0.22,
      depthWrite: false,
    });
    const brassFrameMat = new THREE.MeshStandardMaterial({
      color: 0xb0864b,
      roughness: 0.26,
      metalness: 0.88,
    });
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    disposables.push(
      contactMat,
      contactGeo,
      plinthBaseGeo,
      plinthColGeo,
      collarGeo,
      glassHoodGeo,
      frameBackGeo,
      artPlaneGeo,
      nameplateGeo,
      hitBoxGeo,
      basaltMat,
      stoneMat,
      glassMat,
      brassFrameMat,
      hitMat,
    );

    const textureLoader = new THREE.TextureLoader();
    const pedestals: PedestalRecord[] = [];
    const clickableMeshes: THREE.Object3D[] = [];

    // Group exhibits by era and place neatly Left / Right along each bay
    const eraOffsets = new Map<EraType, number>();

    exhibits.forEach((exhibit, globalIdx) => {
      const bay = eraBays.find((b) => b.era === exhibit.era) || eraBays[0];
      const slotInEra = eraOffsets.get(exhibit.era) ?? 0;
      eraOffsets.set(exhibit.era, slotInEra + 1);

      const isLeft = slotInEra % 2 === 0;
      const rowInEra = Math.floor(slotInEra / 2);
      const xPos = isLeft ? -4.2 : 4.2;
      const zPos = bay.startZ - 3.6 - rowInEra * 5.2;

      const group = new THREE.Group();
      group.position.set(xPos, 0, zPos);
      // Face toward center aisle (+X if on left, -X if on right)
      group.rotation.y = isLeft ? Math.PI / 2 : -Math.PI / 2;

      // 1. Contact shadow
      const shadowPlane = new THREE.Mesh(contactGeo, contactMat);
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = 0.015;
      group.add(shadowPlane);

      // 2. Stepped basalt base (y = 0..0.16)
      const baseMesh = new THREE.Mesh(plinthBaseGeo, basaltMat);
      baseMesh.position.y = 0.08;
      baseMesh.receiveShadow = !isSoftwareGl;
      group.add(baseMesh);

      // 3. Limestone column (y = 0.16..1.08)
      const colMesh = new THREE.Mesh(plinthColGeo, stoneMat);
      colMesh.position.y = 0.62;
      colMesh.castShadow = !isSoftwareGl;
      colMesh.receiveShadow = !isSoftwareGl;
      group.add(colMesh);

      // 4. Brushed bronze highlight collar (cloned so individual pedestals glow when approached)
      const collarMat = new THREE.MeshStandardMaterial({
        color: 0xa67c47,
        roughness: 0.25,
        metalness: 0.88,
        emissive: 0x000000,
        emissiveIntensity: 0,
      });
      disposables.push(collarMat);
      const collarMesh = new THREE.Mesh(collarGeo, collarMat);
      collarMesh.position.y = 1.12;
      group.add(collarMesh);

      // 5. Brass artifact showcase frame inside vitrine
      const frameBack = new THREE.Mesh(frameBackGeo, brassFrameMat);
      frameBack.position.set(0, 1.72, 0);
      group.add(frameBack);

      // Load artifact photo texture (with safe Canvas fallback)
      const fallbackTex = createPlaqueTexture(exhibit.name, exhibit.era, true);
      disposables.push(fallbackTex);
      const artMat = new THREE.MeshStandardMaterial({
        map: fallbackTex,
        roughness: 0.4,
        metalness: 0.05,
        side: THREE.DoubleSide,
      });
      disposables.push(artMat);

      textureLoader.load(
        exhibit.imageUrl,
        (loadedTex) => {
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          loadedTex.anisotropy = maxAniso;
          artMat.map = loadedTex;
          artMat.needsUpdate = true;
          disposables.push(loadedTex);
        },
        undefined,
        () => {
          // Keep graceful Canvas plaque texture on error
        },
      );

      const artFront = new THREE.Mesh(artPlaneGeo, artMat);
      artFront.position.set(0, 1.74, 0.045);
      const artBack = new THREE.Mesh(artPlaneGeo, artMat);
      artBack.position.set(0, 1.74, -0.045);
      artBack.rotation.y = Math.PI;
      group.add(artFront, artBack);

      // 6. Protective Glass Vitrine (rendered after interior frame)
      const glassHood = new THREE.Mesh(glassHoodGeo, glassMat);
      glassHood.position.y = 1.75;
      glassHood.renderOrder = 3;
      group.add(glassHood);

      // 7. Korean Front Nameplate Plaque
      const plateTex = createPlaqueTexture(
        exhibit.name,
        `${exhibit.era} · 눌러서 말 걸기`,
        false,
      );
      plateTex.anisotropy = maxAniso;
      const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.45 });
      disposables.push(plateTex, plateMat);
      const plateMesh = new THREE.Mesh(nameplateGeo, plateMat);
      plateMesh.position.set(0, 0.84, 0.565);
      group.add(plateMesh);

      // 8. Raycast Hit Proxy on Layer 1
      const hitMesh = new THREE.Mesh(hitBoxGeo, hitMat);
      hitMesh.position.y = 1.25;
      hitMesh.layers.set(1);
      hitMesh.userData.exhibitIndex = globalIdx;
      group.add(hitMesh);
      clickableMeshes.push(hitMesh);

      scene.add(group);
      pedestals.push({
        exhibitIndex: globalIdx,
        exhibit,
        position: new THREE.Vector3(xPos, 0, zPos),
        collarMesh,
        hitMesh,
      });
    });

    // Compile shaders on GPU for zero first-interaction hitch
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer Drag Look + Tap-to-Select Raycasting
    _raycaster.layers.set(1);
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let totalDragDist = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      totalDragDist = 0;
      teleportTargetRef.current = null;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      totalDragDist += Math.hypot(dx, dy);

      yaw += dx * 0.0042;
      pitch = THREE.MathUtils.clamp(pitch + dy * 0.0032, -0.55, 0.55);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;

      if (totalDragDist < 8) {
        const rect = renderer.domElement.getBoundingClientRect();
        _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        _raycaster.setFromCamera(_pointerNdc, camera);
        const hits = _raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const idx = hits[0].object.userData.exhibitIndex as number;
          if (typeof idx === 'number') {
            onSelectRef.current(idx);
          }
        }
      }
    };

    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      keysRef.current[e.code] = true;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        teleportTargetRef.current = null;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastReportedEra: EraType | null = null;
    let lastNearbyIdx = -1;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);

      const keys = keysRef.current;
      const touch = touchMoveRef.current;

      const moveForward =
        (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) -
        (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) +
        touch.forward;
      const moveStrafe =
        (keys['KeyD'] ? 1 : 0) -
        (keys['KeyA'] ? 1 : 0) +
        touch.strafe;
      const turnInput =
        (keys['KeyQ'] || keys['ArrowLeft'] ? 1 : 0) -
        (keys['KeyE'] || keys['ArrowRight'] ? 1 : 0) +
        touch.turn;

      if (turnInput !== 0) {
        yaw += turnInput * 1.9 * delta;
      }

      if (teleportTargetRef.current) {
        const t = teleportTargetRef.current;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, t.pos.x, 6, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, t.pos.z, 6, delta);
        yaw = THREE.MathUtils.damp(yaw, t.yaw, 6, delta);
        pitch = THREE.MathUtils.damp(pitch, -0.04, 6, delta);
        if (
          Math.abs(camera.position.x - t.pos.x) < 0.04 &&
          Math.abs(camera.position.z - t.pos.z) < 0.04
        ) {
          teleportTargetRef.current = null;
        }
      } else if (moveForward !== 0 || moveStrafe !== 0) {
        const walkSpeed = 5.4;
        _forward.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
        _right.set(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();

        let nextX = camera.position.x + (_forward.x * moveForward + _right.x * moveStrafe) * walkSpeed * delta;
        let nextZ = camera.position.z + (_forward.z * moveForward + _right.z * moveStrafe) * walkSpeed * delta;

        // Clamp strictly inside hall walls
        const maxSide = hallWidth / 2 - 1.1;
        nextX = THREE.MathUtils.clamp(nextX, -maxSide, maxSide);
        nextZ = THREE.MathUtils.clamp(nextZ, northZ + 1.4, southZ - 1.4);

        // Collision check against pedestals
        for (let i = 0; i < pedestals.length; i += 1) {
          const p = pedestals[i].position;
          const dx = nextX - p.x;
          const dz = nextZ - p.z;
          const distSq = dx * dx + dz * dz;
          const minR = 1.45;
          if (distSq < minR * minR && distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            nextX = p.x + (dx / dist) * minR;
            nextZ = p.z + (dz / dist) * minR;
          }
        }

        camera.position.x = nextX;
        camera.position.z = nextZ;
      }

      camera.rotation.order = 'YXZ';
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      // Update current Era indicator
      for (const b of eraBaysRef.current) {
        if (camera.position.z <= b.startZ + 0.5 && camera.position.z >= b.endZ - 0.8) {
          if (lastReportedEra !== b.era) {
            lastReportedEra = b.era;
            setCurrentEra(b.era);
          }
          break;
        }
      }

      // Highlight nearest pedestal within 4.1m
      let closestIdx = -1;
      let closestDist = 4.1;
      for (let i = 0; i < pedestals.length; i += 1) {
        const rec = pedestals[i];
        const d = Math.hypot(
          camera.position.x - rec.position.x,
          camera.position.z - rec.position.z,
        );
        const collarMat = rec.collarMesh.material as THREE.MeshStandardMaterial;
        if (d < closestDist) {
          closestDist = d;
          closestIdx = i;
        }
        collarMat.emissive.setHex(0xc49a6c);
        collarMat.emissiveIntensity = d < 4.1 ? 0.55 : 0.0;
      }

      if (closestIdx !== lastNearbyIdx) {
        lastNearbyIdx = closestIdx;
        if (closestIdx >= 0) {
          setNearbyExhibit({
            index: pedestals[closestIdx].exhibitIndex,
            exhibit: pedestals[closestIdx].exhibit,
          });
        } else {
          setNearbyExhibit(null);
        }
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [exhibits, eraBays]);

  const handleJumpToEra = (era: EraType) => {
    const bay = eraBays.find((b) => b.era === era);
    if (!bay) return;
    setCurrentEra(era);
    teleportTargetRef.current = {
      pos: new THREE.Vector3(0, 1.65, bay.startZ - 0.6),
      yaw: 0,
    };
  };

  const shareUrl = publishedMuseumId
    ? `${window.location.origin}/?museum=${encodeURIComponent(publishedMuseumId)}`
    : null;

  const handleCopyShare = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <div className="relative h-[calc(100vh-3.5rem)] w-full overflow-hidden bg-[#1B1815] text-[#F7F4EE]">
      {/* Dedicated WebGL Mount Container (Zero React children inside) */}
      <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* WebGL Unavailable Fallback */}
      {webglUnavailable && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#1B1815] p-6 text-center">
          <h2 className="font-serif text-2xl font-bold text-white">{museum.title}</h2>
          <p className="mt-2 max-w-md text-sm text-[#D6CEBE]">
            3D 전시실 그래픽을 초기화할 수 없어 유물 선택 목록으로 안내해 드립니다.
          </p>
          <div className="mt-6 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
            {exhibits.map((ex, idx) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => onSelectExhibit(idx)}
                className="rounded-xl border border-white/15 bg-white/5 p-3 text-left hover:bg-white/10"
              >
                <p className="text-[11px] text-[#C49A6C]">{ex.era}</p>
                <p className="mt-1 font-serif text-sm font-bold text-white">{ex.name}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Top Museum Info & Quick Actions Strip (No backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex flex-wrap items-start justify-between gap-2 sm:top-4 sm:left-6 sm:right-6">
        <div className="pointer-events-auto rounded-xl border border-white/15 bg-[#1C1917]/90 px-4 py-2.5">
          <p className="text-[11px] text-[#D6CEBE]">
            <span>{museum.curatorName}</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>현재 위치: {currentEra} 전시실</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span className="tabular-nums">총 {exhibits.length}점</span>
          </p>
          <h1 className="mt-0.5 font-serif text-sm sm:text-base font-bold text-white">
            {museum.title}
          </h1>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {(!isPublishedView || isOwner) && (
            <button
              type="button"
              onClick={() => onOpenAddArtifact(currentEra)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#8C3B1A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#A04520] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>유물 추가</span>
            </button>
          )}

          {isPublishedView && onOpenGuestbook && (
            <button
              type="button"
              onClick={onOpenGuestbook}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#1C1917]/90 px-3.5 py-2 text-xs font-medium text-[#F7F4EE] hover:bg-[#2E2924] whitespace-nowrap"
            >
              <span className="tabular-nums">방명록 ({guestbookCount})</span>
            </button>
          )}

          {shareUrl && (
            <button
              type="button"
              onClick={handleCopyShare}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#1C1917]/90 px-3.5 py-2 text-xs font-medium text-[#F7F4EE] hover:bg-[#2E2924] whitespace-nowrap"
            >
              {copiedLink ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  <span>링크 복사됨</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#C49A6C]" />
                  <span>링크 복사</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenStudio}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#1C1917]/90 px-3.5 py-2 text-xs font-medium text-[#F7F4EE] hover:bg-[#2E2924] whitespace-nowrap"
          >
            {isPublishedView && !isOwner ? (
              <>
                <Share2 className="h-4 w-4" />
                <span>내 박물관 만들기</span>
              </>
            ) : (
              <>
                <Edit3 className="h-4 w-4" />
                <span>스튜디오 편집</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Subtle Center Reticle Dot */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 z-10 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/60"
      />

      {/* Mobile / Touch First-Person Movement Pad (Bottom Left) */}
      {!hudCollapsed && (
        <div
          aria-label="전시관 이동 조이스틱"
          className="pointer-events-auto absolute bottom-32 left-3 z-10 grid grid-cols-3 gap-1 sm:bottom-24 sm:left-6"
        >
          <div />
          <button
            type="button"
            aria-label="앞으로 걷기"
            onPointerDown={() => {
              teleportTargetRef.current = null;
              touchMoveRef.current.forward = 1;
            }}
            onPointerUp={() => {
              touchMoveRef.current.forward = 0;
            }}
            onPointerLeave={() => {
              touchMoveRef.current.forward = 0;
            }}
            className="h-11 w-11 flex items-center justify-center rounded-lg border border-white/20 bg-[#1C1917]/88 text-white active:bg-[#8C3B1A]"
          >
            <ChevronUp className="h-5 w-5" />
          </button>
          <div />

          <button
            type="button"
            aria-label="왼쪽으로 둘러보기"
            onPointerDown={() => {
              teleportTargetRef.current = null;
              touchMoveRef.current.turn = 1;
            }}
            onPointerUp={() => {
              touchMoveRef.current.turn = 0;
            }}
            onPointerLeave={() => {
              touchMoveRef.current.turn = 0;
            }}
            className="h-11 w-11 flex items-center justify-center rounded-lg border border-white/20 bg-[#1C1917]/88 text-white active:bg-[#8C3B1A]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            aria-label="뒤로 걷기"
            onPointerDown={() => {
              teleportTargetRef.current = null;
              touchMoveRef.current.forward = -1;
            }}
            onPointerUp={() => {
              touchMoveRef.current.forward = 0;
            }}
            onPointerLeave={() => {
              touchMoveRef.current.forward = 0;
            }}
            className="h-11 w-11 flex items-center justify-center rounded-lg border border-white/20 bg-[#1C1917]/88 text-white active:bg-[#8C3B1A]"
          >
            <ChevronDown className="h-5 w-5" />
          </button>

          <button
            type="button"
            aria-label="오른쪽으로 둘러보기"
            onPointerDown={() => {
              teleportTargetRef.current = null;
              touchMoveRef.current.turn = -1;
            }}
            onPointerUp={() => {
              touchMoveRef.current.turn = 0;
            }}
            onPointerLeave={() => {
              touchMoveRef.current.turn = 0;
            }}
            className="h-11 w-11 flex items-center justify-center rounded-lg border border-white/20 bg-[#1C1917]/88 text-white active:bg-[#8C3B1A]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Nearby Pedestal Interaction Prompt */}
      {nearbyExhibit && (
        <div className="pointer-events-auto absolute bottom-32 right-3 sm:bottom-24 sm:right-6 z-20">
          <button
            type="button"
            onClick={() => onSelectExhibit(nearbyExhibit.index)}
            className="min-h-[48px] flex items-center gap-2.5 rounded-xl border border-[#C49A6C] bg-[#8C3B1A] px-4 py-2.5 text-left text-white shadow-xl hover:bg-[#A04520] active:scale-[0.98] transition-transform"
          >
            <Volume2 className="h-5 w-5 shrink-0" />
            <div>
              <p className="text-[11px] text-[#FDE68A]">{nearbyExhibit.exhibit.era}</p>
              <p className="text-xs sm:text-sm font-bold whitespace-nowrap">
                {nearbyExhibit.exhibit.name} · 말 걸어보기
              </p>
            </div>
          </button>
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="pointer-events-none absolute bottom-16 md:bottom-4 left-1/2 z-10 w-[94vw] max-w-[900px] -translate-x-1/2 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setHudCollapsed((c) => !c)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1 rounded-t-lg border border-b-0 border-white/15 bg-[#1C1917]/92 px-3 py-1 text-[11px] font-medium text-[#D6CEBE] hover:text-white"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>전시실 안내 열기</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>전시실 안내 접기</span>
            </>
          )}
        </button>

        {!hudCollapsed && (
          <div className="pointer-events-auto w-full rounded-2xl border border-white/15 bg-[#1C1917]/92 p-2.5 sm:px-4 sm:py-2.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
                {eraBays.map((bay) => {
                  const active = currentEra === bay.era;
                  return (
                    <button
                      key={bay.era}
                      type="button"
                      onClick={() => handleJumpToEra(bay.era)}
                      className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#8C3B1A] text-white font-semibold'
                          : 'bg-white/8 text-[#D6CEBE] hover:bg-white/15 hover:text-white'
                      }`}
                    >
                      {bay.era} ({bay.count})
                    </button>
                  );
                })}
              </div>

              <p className="hidden lg:block text-[11px] text-[#A8A29E] whitespace-nowrap">
                WASD / 방향키 이동 · 화면 드래그로 둘러보기 · 유물 진열대 클릭
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
