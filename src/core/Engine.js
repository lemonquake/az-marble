/**
 * Engine.js – Three.js scene, renderer, lighting, grid, animation loop
 */
export class Engine {
    constructor(container) {
        this.container = container;
        this.clock = new THREE.Clock();
        this.updateCallbacks = [];

        this._initScene();
        this._initRenderer();
        this._initLighting();
        this._initGrid();
        this._initResize();
    }

    _initScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0f0f1a);
        this.scene.fog = new THREE.FogExp2(0x0f0f1a, 0.012);

        this.camera = new THREE.PerspectiveCamera(
            60, window.innerWidth / window.innerHeight, 0.1, 1000
        );
        this.camera.position.set(0, 25, 30);
        this.camera.lookAt(0, 0, 0);
    }

    _initRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
        this.container.appendChild(this.renderer.domElement);
    }

    _initLighting() {
        // Ambient
        const ambient = new THREE.AmbientLight(0xffffff, 0.35);
        this.scene.add(ambient);

        // Main directional (sun)
        const sun = new THREE.DirectionalLight(0xfff0dd, 1.2);
        sun.position.set(25, 50, 25);
        sun.castShadow = true;
        sun.shadow.mapSize.width = 2048;
        sun.shadow.mapSize.height = 2048;
        sun.shadow.camera.near = 0.5;
        sun.shadow.camera.far = 120;
        sun.shadow.camera.left = -40;
        sun.shadow.camera.right = 40;
        sun.shadow.camera.top = 40;
        sun.shadow.camera.bottom = -40;
        sun.shadow.bias = -0.001;
        this.scene.add(sun);

        // Fill light
        const fill = new THREE.DirectionalLight(0x88bbff, 0.4);
        fill.position.set(-20, 10, -20);
        this.scene.add(fill);

        // Hemisphere for nice sky/ground bounce
        const hemi = new THREE.HemisphereLight(0x6688cc, 0x223344, 0.3);
        this.scene.add(hemi);
    }

    _initGrid() {
        this.gridHelper = new THREE.GridHelper(100, 100, 0x3a3a5a, 0x1e1e35);
        this.gridHelper.position.y = -0.01;
        this.scene.add(this.gridHelper);
    }

    _initResize() {
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    /** Register a callback to be called each frame with (dt) */
    onUpdate(fn) {
        this.updateCallbacks.push(fn);
    }

    /** Remove an update callback */
    offUpdate(fn) {
        const i = this.updateCallbacks.indexOf(fn);
        if (i > -1) this.updateCallbacks.splice(i, 1);
    }

    showGrid(visible) {
        this.gridHelper.visible = visible;
    }

    start() {
        const loop = () => {
            requestAnimationFrame(loop);
            const dt = this.clock.getDelta();
            for (const cb of this.updateCallbacks) cb(dt);
            this.renderer.render(this.scene, this.camera);
        };
        loop();
    }
}
