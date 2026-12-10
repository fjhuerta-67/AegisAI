import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DeltaProject } from '../../types';
import { RotateCcw, Play, Pause, Layers, Sun, Moon } from 'lucide-react';

interface Prioritization3DPlotProps {
  projects: DeltaProject[];
  selectedProjectId?: string | null;
  onSelectProject: (project: DeltaProject) => void;
  height?: number;
  initialTheme?: 'light' | 'dark';
}

export const Prioritization3DPlot: React.FC<Prioritization3DPlotProps> = ({
  projects,
  selectedProjectId,
  onSelectProject,
  height = 540,
  initialTheme = 'light',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const spheresGroupRef = useRef<THREE.Group | null>(null);
  const requestRef = useRef<number | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(initialTheme);

  const [hoveredProject, setHoveredProject] = useState<{
    project: DeltaProject;
    x: number;
    y: number;
  } | null>(null);
  const [isAutoRotating, setIsAutoRotating] = useState(false);

  // Colors per wave
  const getWaveColor = (wave: string) => {
    if (wave.includes('Ola 1')) return { hex: 0x10b981, css: '#10b981' }; // Emerald
    if (wave.includes('Ola 2')) return { hex: 0xf59e0b, css: '#f59e0b' }; // Amber
    return { hex: 0xef4444, css: '#ef4444' }; // Crimson
  };

  // Convert 0..100 domain into 3D box coordinates (-40..40)
  const mapTo3D = (val: number) => {
    return ((val - 50) / 50) * 40;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const currentHeight = height;

    const isLight = theme === 'light';

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isLight ? 0xf8fafc : 0x0b1329); // slate-50 in light, deep navy in dark
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / currentHeight, 0.5, 1000);
    camera.position.set(85, 75, 100);
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, currentHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isLight ? 1.05 : 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 250;
    controls.minDistance = 25;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    // 5. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, isLight ? 1.2 : 0.85);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(isLight ? 0xffffff : 0x60a5fa, isLight ? 1.1 : 1.2);
    dirLight1.position.set(60, 100, 70);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(isLight ? 0xe2e8f0 : 0x34d399, isLight ? 0.7 : 0.8);
    dirLight2.position.set(-60, -50, -50);
    scene.add(dirLight2);

    const pointLight = new THREE.PointLight(0xffffff, isLight ? 0.9 : 1.5, 200);
    pointLight.position.set(0, 60, 0);
    scene.add(pointLight);

    // 6. Coordinate Box & Grids (Floor & Walls)
    const boxSize = 80; // from -40 to 40
    const halfBox = boxSize / 2;

    const gridBaseColor = isLight ? 0xe2e8f0 : 0x1e293b;
    const floorGridColor = isLight ? 0x1a73e8 : 0x3b82f6;
    const backGridColor = isLight ? 0x10b981 : 0x10b981;
    const leftGridColor = isLight ? 0xf59e0b : 0xf59e0b;

    // Floor Grid (XZ plane at Y = -halfBox) -> Represents X (Business Impact) and Z (Regulatory Viability)
    const floorGrid = new THREE.GridHelper(boxSize, 10, floorGridColor, gridBaseColor);
    floorGrid.position.y = -halfBox;
    scene.add(floorGrid);

    // Back Wall Grid (XY plane at Z = -halfBox) -> Represents X (Business Impact) and Y (Technical Feasibility)
    const backGrid = new THREE.GridHelper(boxSize, 10, backGridColor, gridBaseColor);
    backGrid.position.z = -halfBox;
    backGrid.rotation.x = Math.PI / 2;
    scene.add(backGrid);

    // Left Wall Grid (ZY plane at X = -halfBox) -> Represents Z (Regulatory Viability) and Y (Technical Feasibility)
    const leftGrid = new THREE.GridHelper(boxSize, 10, leftGridColor, gridBaseColor);
    leftGrid.position.x = -halfBox;
    leftGrid.rotation.z = Math.PI / 2;
    scene.add(leftGrid);

    // Bounding wireframe cube
    const cubeGeometry = new THREE.BoxGeometry(boxSize, boxSize, boxSize);
    const edges = new THREE.EdgesGeometry(cubeGeometry);
    const lineMaterial = new THREE.LineBasicMaterial({
      color: isLight ? 0xcbd5e1 : 0x334155,
      transparent: true,
      opacity: isLight ? 0.8 : 0.6,
    });
    const wireframeCube = new THREE.LineSegments(edges, lineMaterial);
    scene.add(wireframeCube);

    // 7. Axis Indicator Lines with colors
    // X Axis: Business Impact (Orange)
    const xMat = new THREE.LineBasicMaterial({ color: isLight ? 0xea580c : 0xf97316, linewidth: 2 });
    const xGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-halfBox, -halfBox, -halfBox),
      new THREE.Vector3(halfBox + 8, -halfBox, -halfBox),
    ]);
    scene.add(new THREE.Line(xGeo, xMat));

    // Y Axis: Technical Feasibility (Emerald)
    const yMat = new THREE.LineBasicMaterial({ color: isLight ? 0x059669 : 0x10b981, linewidth: 2 });
    const yGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-halfBox, -halfBox, -halfBox),
      new THREE.Vector3(-halfBox, halfBox + 8, -halfBox),
    ]);
    scene.add(new THREE.Line(yGeo, yMat));

    // Z Axis: Regulatory Viability (Blue)
    const zMat = new THREE.LineBasicMaterial({ color: isLight ? 0x1d4ed8 : 0x38bdf8, linewidth: 2 });
    const zGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-halfBox, -halfBox, -halfBox),
      new THREE.Vector3(-halfBox, -halfBox, halfBox + 8),
    ]);
    scene.add(new THREE.Line(zGeo, zMat));

    // 8. Projects Spheres Group
    const spheresGroup = new THREE.Group();
    scene.add(spheresGroup);
    spheresGroupRef.current = spheresGroup;

    // Raycasting setup
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handleMouseMove = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(spheresGroup.children, true);

      if (intersects.length > 0) {
        let target = intersects[0].object;
        while (target.parent && target.parent !== spheresGroup) {
          target = target.parent;
        }
        const proj = target.userData?.project as DeltaProject | undefined;
        if (proj) {
          setHoveredProject({
            project: proj,
            x: event.clientX - rect.left,
            y: event.clientY - rect.top,
          });
          container.style.cursor = 'pointer';
          return;
        }
      }
      setHoveredProject(null);
      container.style.cursor = 'default';
    };

    const handleClick = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(spheresGroup.children, true);

      if (intersects.length > 0) {
        let target = intersects[0].object;
        while (target.parent && target.parent !== spheresGroup) {
          target = target.parent;
        }
        const proj = target.userData?.project as DeltaProject | undefined;
        if (proj) {
          onSelectProject(proj);
        }
      }
    };

    renderer.domElement.addEventListener('mousemove', handleMouseMove);
    renderer.domElement.addEventListener('click', handleClick);

    // 9. Render Loop
    const animate = () => {
      requestRef.current = requestAnimationFrame(animate);

      if (controls.autoRotate) {
        controls.update();
      } else {
        controls.update();
      }

      // Gentle floating pulse for selected project sphere
      spheresGroup.children.forEach((child) => {
        if (child.userData?.isSelected) {
          const time = Date.now() * 0.004;
          const scale = 1.35 + Math.sin(time) * 0.12;
          child.scale.set(scale, scale, scale);
        }
      });

      renderer.render(scene, camera);
    };
    animate();

    // Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const newWidth = entry.contentRect.width;
        camera.aspect = newWidth / currentHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(newWidth, currentHeight);
      }
    });
    resizeObserver.observe(container);

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('mousemove', handleMouseMove);
      renderer.domElement.removeEventListener('click', handleClick);
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [height, onSelectProject, theme]);

  // Update spheres when projects or selectedProjectId changes
  useEffect(() => {
    const spheresGroup = spheresGroupRef.current;
    if (!spheresGroup) return;

    const isLight = theme === 'light';

    // Clear previous spheres
    while (spheresGroup.children.length > 0) {
      const obj = spheresGroup.children[0];
      spheresGroup.remove(obj);
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    }

    // Sphere geometry
    const sphereGeo = new THREE.SphereGeometry(3.6, 32, 32);
    const ringGeo = new THREE.RingGeometry(4.8, 5.6, 32);

    projects.forEach((proj) => {
      const isSelected = selectedProjectId === proj.id;
      const waveColor = getWaveColor(proj.implementationWave);

      // Group for this project point
      const pointGroup = new THREE.Group();
      pointGroup.userData = { project: proj, isSelected };

      // Map coordinates to 3D space:
      // X = Business Impact (0..100 -> -40..40)
      // Y = Technical Feasibility (0..100 -> -40..40)
      // Z = Regulatory Viability (0..100 -> -40..40)
      const posX = mapTo3D(proj.businessImpact);
      const posY = mapTo3D(proj.technicalFeasibility);
      const posZ = mapTo3D(proj.regulatoryViability);
      pointGroup.position.set(posX, posY, posZ);

      // Material with specular reflections
      const sphereMat = new THREE.MeshPhysicalMaterial({
        color: waveColor.hex,
        emissive: waveColor.hex,
        emissiveIntensity: isSelected ? (isLight ? 0.45 : 0.6) : (isLight ? 0.2 : 0.25),
        roughness: 0.2,
        metalness: isLight ? 0.15 : 0.1,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
      });

      const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
      pointGroup.add(sphereMesh);

      // Halo ring if selected
      if (isSelected) {
        const ringMat = new THREE.MeshBasicMaterial({
          color: isLight ? 0x1a73e8 : 0xffffff,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = Math.PI / 2;
        pointGroup.add(ringMesh);
        pointGroup.scale.set(1.35, 1.35, 1.35);
      } else {
        pointGroup.scale.set(1, 1, 1);
      }

      // Vertical guide drop line to floor (XZ plane at -40)
      const dropLineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -40 - posY, 0),
      ]);
      const dropLineMat = new THREE.LineDashedMaterial({
        color: waveColor.hex,
        dashSize: 1.5,
        gapSize: 1,
        transparent: true,
        opacity: isLight ? 0.5 : 0.35,
      });
      const dropLine = new THREE.Line(dropLineGeo, dropLineMat);
      dropLine.computeLineDistances();
      pointGroup.add(dropLine);

      spheresGroup.add(pointGroup);
    });
  }, [projects, selectedProjectId, theme]);

  // View reset helpers
  const setCameraView = (type: 'iso' | 'top' | 'front' | 'side') => {
    if (!cameraRef.current || !controlsRef.current) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;

    controls.target.set(0, 0, 0);

    if (type === 'iso') {
      camera.position.set(85, 75, 100);
    } else if (type === 'top') {
      // Look from top down: X (Impact) vs Z (Normativa)
      camera.position.set(0, 140, 0.1);
    } else if (type === 'front') {
      // Front view: X (Impact) vs Y (Feasibility)
      camera.position.set(0, 0, 140);
    } else if (type === 'side') {
      // Side view: Z (Normativa) vs Y (Feasibility)
      camera.position.set(140, 0, 0);
    }
    controls.update();
  };

  const toggleAutoRotate = () => {
    if (!controlsRef.current) return;
    const next = !isAutoRotating;
    setIsAutoRotating(next);
    controlsRef.current.autoRotate = next;
    controlsRef.current.autoRotateSpeed = 1.8;
  };

  const isLight = theme === 'light';

  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden border transition-colors ${
        isLight
          ? 'border-slate-200/90 bg-slate-50/50 shadow-xs'
          : 'border-slate-700/60 bg-slate-950 shadow-2xl'
      }`}
    >
      {/* 3D WebGL Canvas Container */}
      <div ref={mountRef} style={{ height: `${height}px`, width: '100%' }} />

      {/* Floating 3D Control Bar */}
      <div
        className={`absolute top-4 left-4 z-20 flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl backdrop-blur-md text-xs shadow-sm border ${
          isLight
            ? 'bg-white/95 text-slate-700 border-slate-200/90'
            : 'bg-slate-900/85 text-slate-200 border-slate-700/60'
        }`}
      >
        <span className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200 mr-2">
          <Layers className="w-4 h-4 text-[#1A73E8]" />
          Espacio 3D Delta
        </span>

        <button
          onClick={() => setCameraView('iso')}
          className={`px-2.5 py-1 rounded-lg transition-colors border text-xs font-medium ${
            isLight
              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700/60'
          }`}
        >
          Isométrica
        </button>

        <button
          onClick={() => setCameraView('front')}
          className={`px-2.5 py-1 rounded-lg transition-colors border text-xs font-medium ${
            isLight
              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700/60'
          }`}
        >
          Negocio vs Técnica (2D)
        </button>

        <button
          onClick={() => setCameraView('top')}
          className={`px-2.5 py-1 rounded-lg transition-colors border text-xs font-medium ${
            isLight
              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700/60'
          }`}
        >
          Negocio vs Normativa (Planta)
        </button>

        <button
          onClick={() => setCameraView('side')}
          className={`px-2.5 py-1 rounded-lg transition-colors border text-xs font-medium ${
            isLight
              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700/60'
          }`}
        >
          Técnica vs Normativa
        </button>

        <button
          onClick={toggleAutoRotate}
          title="Auto rotación orbital"
          className={`p-1.5 rounded-lg transition-colors border ${
            isAutoRotating
              ? isLight
                ? 'bg-blue-100 text-[#1A73E8] border-blue-300'
                : 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
              : isLight
              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              : 'bg-slate-800 hover:bg-slate-700 border-slate-700/60 text-slate-300'
          }`}
        >
          {isAutoRotating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>

        <button
          onClick={() => setCameraView('iso')}
          title="Resetear vista"
          className={`p-1.5 rounded-lg transition-colors border ${
            isLight
              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              : 'bg-slate-800 hover:bg-slate-700 border-slate-700/60 text-slate-300'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-0.5" />

        <button
          onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
          title={`Cambiar a lienzo 3D ${isLight ? 'oscuro' : 'claro'}`}
          className={`px-2 py-1 rounded-lg transition-colors border flex items-center gap-1.5 text-[11px] font-semibold ${
            isLight
              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700/60'
          }`}
        >
          {isLight ? <Moon className="w-3.5 h-3.5 text-slate-600" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
          <span>{isLight ? 'Lienzo Oscuro' : 'Lienzo Claro'}</span>
        </button>
      </div>

      {/* 3D Axis Legend overlay */}
      <div
        className={`absolute top-4 right-4 z-20 flex flex-col gap-1.5 px-3.5 py-2.5 rounded-xl backdrop-blur-md shadow-sm border text-[11px] ${
          isLight
            ? 'bg-white/95 text-slate-700 border-slate-200/90'
            : 'bg-slate-900/85 text-slate-200 border-slate-700/60'
        }`}
      >
        <span className="font-semibold text-slate-900 dark:text-slate-100 mb-0.5">Ejes de Priorización 3D</span>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shadow-xs" />
          <span>
            <strong>Eje X:</strong> Impacto Negocio (0 → 100)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-xs" />
          <span>
            <strong>Eje Y:</strong> Factibilidad Técnica (0 → 100)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#1A73E8] shadow-xs" />
          <span>
            <strong>Eje Z:</strong> Viabilidad Normativa (0 → 100)
          </span>
        </div>
      </div>

      {/* Implementation Waves Color Key overlay */}
      <div
        className={`absolute bottom-4 left-4 z-20 flex flex-wrap items-center gap-3 px-3.5 py-2 rounded-xl backdrop-blur-md shadow-sm border text-xs ${
          isLight
            ? 'bg-white/95 text-slate-700 border-slate-200/90'
            : 'bg-slate-900/90 text-slate-200 border-slate-700/60'
        }`}
      >
        <span className="font-semibold text-slate-600 dark:text-slate-400">Olas de Ejecución:</span>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          <span className="text-emerald-700 dark:text-emerald-300 font-semibold">Ola 1: Fast-Track Inmediato</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          <span className="text-amber-800 dark:text-amber-300 font-semibold">Ola 2: Hardening Requerido</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          <span className="text-rose-700 dark:text-rose-300 font-semibold">Ola 3: Alto Riesgo / Sandbox</span>
        </div>
      </div>

      {/* Floating Interactive Tooltip */}
      {hoveredProject && (
        <div
          className={`absolute pointer-events-none z-30 rounded-2xl p-4 shadow-xl max-w-sm text-left transition-all duration-75 border ${
            isLight
              ? 'bg-white/98 backdrop-blur-md border-slate-200 text-slate-800 shadow-slate-300/50'
              : 'bg-slate-900/95 backdrop-blur-md border-cyan-500/40 text-slate-100'
          }`}
          style={{
            left: `${Math.min(hoveredProject.x + 15, (mountRef.current?.clientWidth || 800) - 290)}px`,
            top: `${Math.max(10, Math.min(hoveredProject.y - 40, height - 190))}px`,
          }}
        >
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                isLight
                  ? 'bg-slate-100 text-slate-700 border-slate-200'
                  : 'bg-slate-800 text-cyan-400 border-slate-700'
              }`}
            >
              {hoveredProject.project.id}
            </span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                hoveredProject.project.implementationWave.includes('Ola 1')
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : hoveredProject.project.implementationWave.includes('Ola 2')
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {hoveredProject.project.implementationWave.split(':')[0]}
            </span>
          </div>

          <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
            {hoveredProject.project.name}
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5 mb-2.5">
            {hoveredProject.project.description}
          </p>

          <div
            className={`grid grid-cols-3 gap-1.5 py-1.5 px-2 rounded-lg text-center border text-[11px] mb-2 ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/70 border-slate-800'
            }`}
          >
            <div>
              <span className="text-slate-500 dark:text-slate-400 block text-[9px] uppercase font-semibold">
                Negocio (X)
              </span>
              <strong className="text-orange-600 font-mono text-xs">{hoveredProject.project.businessImpact}%</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block text-[9px] uppercase font-semibold">
                Técnica (Y)
              </span>
              <strong className="text-emerald-600 font-mono text-xs">
                {hoveredProject.project.technicalFeasibility}%
              </strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block text-[9px] uppercase font-semibold">
                Normativa (Z)
              </span>
              <strong className="text-[#1A73E8] font-mono text-xs">
                {hoveredProject.project.regulatoryViability}%
              </strong>
            </div>
          </div>

          <div
            className={`flex items-center justify-between text-xs pt-1.5 border-t ${
              isLight ? 'border-slate-100' : 'border-slate-800'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">Rank Delta:</span>
              <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                #{hoveredProject.project.deltaOriginalRank}
              </span>
              <span className="text-slate-400">➔</span>
              <span className="text-slate-500">Aegis:</span>
              <span className="font-mono font-bold text-[#1A73E8]">
                #{hoveredProject.project.aegisFinalRank}
              </span>
            </div>
            <div>
              {hoveredProject.project.rankShift > 0 && (
                <span className="text-emerald-600 font-bold font-mono">▲ +{hoveredProject.project.rankShift}</span>
              )}
              {hoveredProject.project.rankShift < 0 && (
                <span className="text-rose-600 font-bold font-mono">▼ {hoveredProject.project.rankShift}</span>
              )}
              {hoveredProject.project.rankShift === 0 && (
                <span className="text-slate-400 font-mono">= 0</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
