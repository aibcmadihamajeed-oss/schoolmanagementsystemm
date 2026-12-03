import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw } from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  AnimatedRig,
  buildDeskAndChair,
  buildLecternAndChalkboard,
  buildStudentModel,
  buildTeacherModel,
} from '../three/characterBuilder';
import {
  createChalkboardTexture,
  createContactShadowTexture,
  createFloorTileTexture,
  createWoodGrainTexture,
} from '../three/textures';

type CameraPreset = 'overview' | 'teacher' | 'students' | 'overhead';

interface SelectedActor {
  type: 'teacher' | 'student';
  id: string;
}

const _tmpVec = new THREE.Vector3();

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  overview: { pos: [5.4, 3.6, 6.8], target: [0, 1.0, -0.6], label: 'Classroom' },
  teacher: { pos: [-0.8, 2.0, 0.9], target: [-0.2, 1.3, -2.5], label: 'Teacher' },
  students: { pos: [4.2, 2.3, 4.4], target: [0, 0.85, 0.8], label: 'Students' },
  overhead: { pos: [0.01, 8.6, 4.2], target: [0, 0.5, -0.3], label: 'Overhead' },
};

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat) continue;
        for (const val of Object.values(mat)) {
          if (val instanceof THREE.Texture) {
            val.dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

export function Classroom3DView() {
  const { db } = useSchool();
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [selectedClassId, setSelectedClassId] = useState(db.classes[0]?.id ?? 'cls-1');
  const [gradeFilter, setGradeFilter] = useState<'all' | number>('all');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [animPlaying, setAnimPlaying] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [selectedActor, setSelectedActor] = useState<SelectedActor | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const activeClass = useMemo(
    () => db.classes.find((c) => c.id === selectedClassId) ?? db.classes[0],
    [db.classes, selectedClassId],
  );
  const activeTeacher = useMemo(
    () => db.faculty.find((f) => f.id === activeClass?.teacherId) ?? db.faculty[0],
    [db.faculty, activeClass],
  );

  const visibleStudents = useMemo(() => {
    const pool = db.students.filter((s) => {
      if (s.status === 'Graduated') return false;
      if (gradeFilter !== 'all') return s.gradeLevel === gradeFilter;
      return true;
    });
    return pool.slice(0, 9);
  }, [db.students, gradeFilter]);

  const animPlayingRef = useRef(animPlaying);
  animPlayingRef.current = animPlaying;

  const sceneControllerRef = useRef<{
    setCameraTarget: (pos: [number, number, number], target: [number, number, number]) => void;
    focusActor: (type: 'teacher' | 'student', id: string) => void;
    rebuildActors: () => void;
  } | null>(null);

  const latestDataRef = useRef({
    activeTeacher,
    activeClass,
    visibleStudents,
    facultyIndex: Math.max(
      0,
      db.faculty.findIndex((f) => f.id === activeTeacher?.id),
    ),
  });
  latestDataRef.current = {
    activeTeacher,
    activeClass,
    visibleStudents,
    facultyIndex: Math.max(
      0,
      db.faculty.findIndex((f) => f.id === activeTeacher?.id),
    ),
  };

  // Keyboard shortcut 'H' to collapse/expand HUD dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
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
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 960, container.clientHeight || 560);
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xefeae0);
    scene.fog = new THREE.Fog(0xefeae0, 14, 34);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      44,
      (container.clientWidth || 960) / (container.clientHeight || 560),
      0.1,
      80,
    );
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.minDistance = 2.4;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minPolarAngle = 0.15;

    // 3-point warm/cool studio rig
    const hemiLight = new THREE.HemisphereLight(0xf6f3ea, 0x8b7e66, 0.72);
    hemiLight.position.set(0, 12, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4df, 1.55);
    keyLight.position.set(6.5, 9.5, 6.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -7.5;
    keyLight.shadow.camera.right = 7.5;
    keyLight.shadow.camera.top = 7.5;
    keyLight.shadow.camera.bottom = -7.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd8e8e0, 0.55);
    rimLight.position.set(-6, 5, -6);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const floorTex = createFloorTileTexture(maxAniso);
    const woodTex = createWoodGrainTexture(maxAniso);
    const contactShadowTex = createContactShadowTexture();

    // Grounded classroom floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.78,
        metalness: 0.02,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle courtyard perimeter trim around classroom zone
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x163229,
      roughness: 0.65,
      metalness: 0.08,
    });
    const borderStrip = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.03, 0.16), trimMat);
    borderStrip.position.set(0, 0.015, 4.4);
    scene.add(borderStrip);

    // Selection floor ring
    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.52, 32),
      new THREE.MeshBasicMaterial({
        color: 0xc89d45,
        side: THREE.DoubleSide,
      }),
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.position.y = 0.012;
    selectionRing.visible = false;
    scene.add(selectionRing);

    const stageGroup = new THREE.Group();
    const actorsGroup = new THREE.Group();
    scene.add(stageGroup, actorsGroup);

    let animatedRigs: AnimatedRig[] = [];
    const clickableRoots: THREE.Object3D[] = [];
    const actorMap = new Map<string, THREE.Group>();

    const shadowPlaneGeo = new THREE.PlaneGeometry(1.15, 1.15);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });

    const addShadowDisc = (parent: THREE.Object3D, x: number, z: number, scale = 1) => {
      const disc = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(x, 0.008, z);
      disc.scale.setScalar(scale);
      parent.add(disc);
    };

    const rebuildActors = () => {
      disposeObjectTree(stageGroup);
      stageGroup.clear();
      disposeObjectTree(actorsGroup);
      actorsGroup.clear();

      animatedRigs = [];
      clickableRoots.length = 0;
      actorMap.clear();

      const { activeTeacher: teacher, activeClass: course, visibleStudents: students, facultyIndex } =
        latestDataRef.current;

      const boardTex = createChalkboardTexture(
        teacher?.name ?? 'Faculty Instructor',
        course ? `${course.courseCode} · ${course.subjectName}` : 'General Assembly',
        maxAniso,
      );
      const stage = buildLecternAndChalkboard(woodTex, boardTex);
      stageGroup.add(stage);

      // Place Teacher near lectern at front center-left
      if (teacher) {
        const teacherRig = buildTeacherModel(teacher, facultyIndex);
        teacherRig.root.position.set(-0.35, 0, -2.35);
        teacherRig.root.rotation.y = 0.14;
        actorsGroup.add(teacherRig.root);
        addShadowDisc(actorsGroup, -0.35, -2.35, 0.95);
        animatedRigs.push(teacherRig);
        clickableRoots.push(teacherRig.root);
        actorMap.set(`teacher:${teacher.id}`, teacherRig.root);
      }

      // Place up to 9 Students in a 3x3 desk grid facing the chalkboard (-Z)
      const cols = 3;
      const colSpacing = 2.05;
      const rowSpacing = 1.85;

      students.forEach((stu, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = (col - 1) * colSpacing;
        const z = -0.35 + row * rowSpacing;

        const deskUnit = buildDeskAndChair(woodTex);
        deskUnit.position.set(x, 0, z);
        deskUnit.rotation.y = Math.PI; // face toward -Z chalkboard
        actorsGroup.add(deskUnit);
        addShadowDisc(actorsGroup, x, z - 0.15, 1.35);

        const studentRig = buildStudentModel(stu, idx, true);
        studentRig.root.position.set(x, 0, z);
        studentRig.root.rotation.y = Math.PI;
        actorsGroup.add(studentRig.root);
        animatedRigs.push(studentRig);
        clickableRoots.push(studentRig.root);
        actorMap.set(`student:${stu.id}`, studentRig.root);
      });

      selectionRing.visible = false;
    };

    rebuildActors();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth camera transition state
    let transitionActive = false;
    const goalPos = new THREE.Vector3(...CAMERA_PRESETS.overview.pos);
    const goalTarget = new THREE.Vector3(...CAMERA_PRESETS.overview.target);

    const cancelTransition = () => {
      transitionActive = false;
    };
    controls.addEventListener('start', cancelTransition);

    sceneControllerRef.current = {
      setCameraTarget: (pos, target) => {
        goalPos.set(...pos);
        goalTarget.set(...target);
        transitionActive = true;
      },
      focusActor: (type, id) => {
        const obj = actorMap.get(`${type}:${id}`);
        if (!obj) return;
        selectionRing.position.set(obj.position.x, 0.012, obj.position.z);
        selectionRing.visible = true;
        goalTarget.set(obj.position.x, 1.05, obj.position.z);
        goalPos.set(obj.position.x + 1.9, 2.05, obj.position.z + 2.6);
        transitionActive = true;
      },
      rebuildActors,
    };

    // Raycasting for click & hover
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverCheck = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (dist > 6) return; // ignore orbit drags

      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableRoots, true);
      if (hits.length > 0) {
        const data = hits[0].object.userData as {
          entityType?: 'teacher' | 'student';
          entityId?: string;
        };
        if (data.entityType && data.entityId) {
          setSelectedActor({ type: data.entityType, id: data.entityId });
          sceneControllerRef.current?.focusActor(data.entityType, data.entityId);
        }
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableRoots, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    // Animation loop with software WebGL pacing
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let elapsedTotal = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      if (animPlayingRef.current) {
        elapsedTotal += delta;
        for (const rig of animatedRigs) {
          const t = elapsedTotal + rig.phase;
          if (rig.kind === 'teacher') {
            rig.head.rotation.y = Math.sin(t * 0.7) * 0.18;
            rig.head.rotation.x = Math.sin(t * 1.1) * 0.05;
            rig.rightArm.rotation.x = -0.38 + Math.sin(t * 1.4) * 0.14;
            rig.leftArm.rotation.x = -0.08 + Math.cos(t * 1.1) * 0.06;
          } else {
            rig.head.rotation.y = Math.sin(t * 0.55) * 0.12;
            rig.head.rotation.x = -0.05 + Math.sin(t * 0.9) * 0.04;
          }
        }
      }

      if (transitionActive) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, goalPos.x, 5.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, goalPos.y, 5.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, goalPos.z, 5.5, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, goalTarget.x, 5.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, goalTarget.y, 5.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, goalTarget.z, 5.5, delta);

        const posDist = _tmpVec.copy(camera.position).distanceTo(goalPos);
        if (posDist < 0.03) {
          transitionActive = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelTransition);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      disposeObjectTree(stageGroup);
      disposeObjectTree(actorsGroup);
      floor.geometry.dispose();
      (floor.material as THREE.Material).dispose();
      floorTex.dispose();
      woodTex.dispose();
      contactShadowTex.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Rebuild 3D teachers & students when course or grade filter changes
  useEffect(() => {
    sceneControllerRef.current?.rebuildActors();
  }, [activeTeacher?.id, activeClass?.id, visibleStudents]);

  const handlePresetClick = (preset: CameraPreset) => {
    setCameraPreset(preset);
    const cfg = CAMERA_PRESETS[preset];
    sceneControllerRef.current?.setCameraTarget(cfg.pos, cfg.target);
  };

  const selectedTeacherRecord =
    selectedActor?.type === 'teacher'
      ? db.faculty.find((f) => f.id === selectedActor.id) ?? null
      : null;
  const selectedStudentRecord =
    selectedActor?.type === 'student'
      ? db.students.find((s) => s.id === selectedActor.id) ?? null
      : null;

  return (
    <div className="space-y-4">
      <div className="relative w-full h-[640px] sm:h-[700px] rounded-xl border border-[#DDD7C8] bg-[#EFEAE0] overflow-hidden select-none">
        {/* Isolated WebGL Mount Container */}
        <div ref={mountRef} className="w-full h-full" />

        {contextLost && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#FAF8F3] p-6 text-center z-20">
            <h2 className="text-lg font-semibold text-[#18201D] font-display">
              3D Classroom Viewport Unavailable
            </h2>
            <p className="text-sm text-[#646158] mt-1 max-w-md">
              Your browser suspended WebGL rendering. Reload the page or switch to standard directory views.
            </p>
          </div>
        )}

        {/* Top-Left Compact Title & Selected Teacher/Student Inspector */}
        <div className="absolute top-4 left-4 z-10 max-w-xs bg-[#11251E]/95 text-[#F5F2EB] border border-[#28473C] rounded-xl px-4 py-3 shadow-md pointer-events-auto">
          <div className="text-[11px] font-medium text-[#D4AF63]">
            Commander Public School · 3D Classroom
          </div>
          {selectedTeacherRecord ? (
            <div className="mt-1.5">
              <div className="text-sm font-semibold font-display text-white">
                {selectedTeacherRecord.name}
              </div>
              <div className="text-xs text-[#C8C3B4] mt-0.5">
                {selectedTeacherRecord.roleTitle} · {selectedTeacherRecord.department}
              </div>
              <div className="text-xs font-mono text-[#D4AF63] mt-1">
                {selectedTeacherRecord.facultyCode} · {selectedTeacherRecord.officeRoom}
              </div>
            </div>
          ) : selectedStudentRecord ? (
            <div className="mt-1.5">
              <div className="text-sm font-semibold font-display text-white">
                {selectedStudentRecord.firstName} {selectedStudentRecord.lastName}
              </div>
              <div className="text-xs text-[#C8C3B4] mt-0.5">
                Grade {selectedStudentRecord.gradeLevel} · Section {selectedStudentRecord.section} ·{' '}
                {selectedStudentRecord.status}
              </div>
              <div className="text-xs font-mono text-[#D4AF63] mt-1">
                {selectedStudentRecord.studentCode} · Guardian: {selectedStudentRecord.guardianName}
              </div>
            </div>
          ) : (
            <div className="mt-1 text-xs text-[#D6D2C4]">
              Click any 3D teacher or student to inspect their live school record. Drag to orbit, scroll to zoom.
            </div>
          )}
        </div>

        {/* Collapsible Bottom Control Dock */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 z-10 w-[min(920px,calc(100%-24px))] transition-transform duration-200 ${
            dockCollapsed ? 'bottom-3 translate-y-[calc(100%-36px)]' : 'bottom-4 translate-y-0'
          }`}
        >
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setDockCollapsed((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-[#11251E] text-[#E5D7B7] border border-b-0 border-[#28473C] rounded-t-lg hover:text-white transition-colors"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Show Controls (H)</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Hide Controls (H)</span>
                </>
              )}
            </button>
          </div>

          <div className="bg-[#11251E]/95 border border-[#28473C] rounded-xl p-3 shadow-lg flex flex-wrap items-center justify-between gap-3 text-xs text-[#F5F2EB]">
            {/* Camera Presets */}
            <div className="flex items-center gap-1 p-1 bg-[#183128] rounded-lg">
              {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handlePresetClick(key)}
                  className={`px-2.5 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                    cameraPreset === key
                      ? 'bg-[#C89D45] text-[#0F1E18] font-semibold'
                      : 'text-[#D6D2C4] hover:text-white'
                  }`}
                >
                  {CAMERA_PRESETS[key].label}
                </button>
              ))}
            </div>

            {/* Course / Faculty Selector */}
            <div className="flex items-center gap-2">
              <label htmlFor="three-course-select" className="text-[#C8B998] whitespace-nowrap">
                Instructor:
              </label>
              <select
                id="three-course-select"
                value={selectedClassId}
                onChange={(e) => {
                  setSelectedClassId(e.target.value);
                  setSelectedActor(null);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#183128] border border-[#28473C] text-white text-xs focus:outline-none focus:border-[#C89D45]"
              >
                {db.classes.map((cls) => {
                  const fac = db.faculty.find((f) => f.id === cls.teacherId);
                  return (
                    <option key={cls.id} value={cls.id}>
                      {fac?.name ?? 'Teacher'} — {cls.subjectName}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Grade Filter */}
            <div className="flex items-center gap-1 p-1 bg-[#183128] rounded-lg">
              {(['all', 9, 10, 11, 12] as const).map((g) => (
                <button
                  key={String(g)}
                  type="button"
                  onClick={() => {
                    setGradeFilter(g);
                    setSelectedActor(null);
                  }}
                  className={`px-2.5 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                    gradeFilter === g
                      ? 'bg-[#C89D45] text-[#0F1E18] font-semibold'
                      : 'text-[#D6D2C4] hover:text-white'
                  }`}
                >
                  {g === 'all' ? 'All' : `Gr ${g}`}
                </button>
              ))}
            </div>

            {/* Animation & Reset */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAnimPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#183128] hover:bg-[#1F3F33] border border-[#28473C] text-[#F5F2EB] font-medium whitespace-nowrap"
              >
                {animPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Animate</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedActor(null);
                  handlePresetClick('overview');
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#183128] hover:bg-[#1F3F33] border border-[#28473C] text-[#D6D2C4] hover:text-white whitespace-nowrap"
                title="Reset camera view"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
