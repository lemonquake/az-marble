/**
 * main.js – Bootstrap: wire up engine, physics, input, camera, marble, platforms, editor, and start the game loop
 */
import { Engine } from './core/Engine.js';
import { Physics } from './core/Physics.js';
import { InputManager } from './core/InputManager.js';
import { CameraController } from './core/CameraController.js';
import { Marble } from './objects/Marble.js';
import { PlatformManager } from './objects/PlatformManager.js';
import { Placement } from './editor/Placement.js';

class Game {
    constructor() {
        const container = document.getElementById('canvas-container');

        // Core
        this.engine = new Engine(container);
        this.physics = new Physics();
        this.input = new InputManager(this.engine.renderer.domElement);
        this.camera = new CameraController(this.engine.camera, this.engine.renderer.domElement, this.input);

        // Objects
        this.marble = new Marble(this.engine, this.physics);
        this.platformManager = new PlatformManager(this.engine, this.physics);

        // Editor
        this.placement = new Placement(this.engine, this.input, this.platformManager);

        // State
        this.mode = 'edit'; // 'edit' | 'play'

        // Build a simple default level
        this._buildDefaultLevel();

        // Register frame update
        this.engine.onUpdate(this._update.bind(this));

        // Drag State (move selected platform)
        this.isDragging = false;
        this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        this.dragOffset = new THREE.Vector3();

        // Drag-Select State
        this.isDragSelecting = false;
        this.dragSelectStart = { x: 0, y: 0 };
        this.dragSelectEnd   = { x: 0, y: 0 };

        // Selection box overlay element
        this._selBox = document.createElement('div');
        this._selBox.id = 'drag-select-box';
        Object.assign(this._selBox.style, {
            position: 'fixed',
            border: '2px solid #22ff66',
            background: 'rgba(34,255,102,0.08)',
            boxShadow: '0 0 8px #22ff6688',
            pointerEvents: 'none',
            display: 'none',
            zIndex: '9999',
        });
        document.body.appendChild(this._selBox);

        // pointerdown (Select or Start Drag)
        this.engine.renderer.domElement.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 || this.mode !== 'edit') return;
            if (this.placement.active) return; // placement handles its own clicks
            if (e.target !== this.engine.renderer.domElement) return;

            const isMultiSelect = window._activeTool === 'multiselect';
            const hit = this.platformManager.trySelect(
                this.input.mouseNDC.x,
                this.input.mouseNDC.y,
                this.engine.camera,
                isMultiSelect || e.shiftKey
            );
            console.log("pointerdown hit:", hit ? hit.id : "null", "selected length:", this.platformManager.selectedIds.length);

            if (hit && this.platformManager.selectedIds.length === 1 && !isMultiSelect && !e.shiftKey) {
                // Prepare single-platform drag
                this.isDragging = true;
                this.camera.orbitControls.enabled = false;
                this.dragPlane.constant = -hit.props.y;

                const raycaster = new THREE.Raycaster();
                raycaster.setFromCamera(this.input.mouseNDC, this.engine.camera);
                const inter = new THREE.Vector3();
                const intersectObj = raycaster.ray.intersectPlane(this.dragPlane, inter);
                console.log("Start drag intersect:", intersectObj ? inter : "null", "dragPlane const:", this.dragPlane.constant);
                if (intersectObj) {
                    this.dragOffset.copy(hit.mesh.position).sub(inter);
                }
            } else if (!hit && (isMultiSelect || e.shiftKey)) {
                // Start drag-select box
                this.isDragSelecting = true;
                this.camera.orbitControls.enabled = false;
                this.dragSelectStart = { x: e.clientX, y: e.clientY };
                this.dragSelectEnd   = { x: e.clientX, y: e.clientY };
                this._updateSelBox();
            }
        });

        // pointermove (Drag platform OR update drag-select box)
        window.addEventListener('pointermove', (e) => {
            if (this.mode !== 'edit') return;

            if (this.isDragSelecting) {
                this.dragSelectEnd = { x: e.clientX, y: e.clientY };
                this._updateSelBox();
                return;
            }

            if (!this.isDragging) return;
            const selIds = this.platformManager.selectedIds;
            if (selIds.length === 1) {
                const sel = this.platformManager.getById(selIds[0]);
                if (sel) {
                    // Force up-to-date NDC
                    const rect = this.engine.renderer.domElement.getBoundingClientRect();
                    const mx = e.clientX - rect.left;
                    const my = e.clientY - rect.top;
                    const ndcX = (mx / rect.width) * 2 - 1;
                    const ndcY = -(my / rect.height) * 2 + 1;

                    const raycaster = new THREE.Raycaster();
                    raycaster.setFromCamera({x: ndcX, y: ndcY}, this.engine.camera);
                    const inter = new THREE.Vector3();
                    
                    if (raycaster.ray.intersectPlane(this.dragPlane, inter)) {
                        inter.add(this.dragOffset);
                        
                        // Grid snap while dragging
                        inter.x = Math.round(inter.x * 2) / 2;
                        inter.z = Math.round(inter.z * 2) / 2;

                        console.log("Dragging to:", inter.x, inter.z);
                        this.platformManager.update(sel.id, { x: inter.x, z: inter.z }, false);
                    }
                }
            }
        });

        // pointerup (End platform drag OR finalize drag-select)
        window.addEventListener('pointerup', (e) => {
            if (this.isDragSelecting) {
                this.isDragSelecting = false;
                this._selBox.style.display = 'none';
                this.camera.orbitControls.enabled = true;
                this._finalizeDragSelect();
                return;
            }

            if (this.isDragging) {
                console.log("pointerup ending drag");
                this.isDragging = false;
                this.camera.orbitControls.enabled = true;
                
                const selIds = this.platformManager.selectedIds;
                if (selIds.length === 1) {
                    const sel = this.platformManager.getById(selIds[0]);
                    if (sel) {
                        this.platformManager.snapSystem.snapPlatform(sel);
                    }
                }
            }
        });

        // Keyboard Actions
        window.addEventListener('keydown', (e) => {
            if (this.mode === 'edit' && !this.isDragging) {
                // Delete selected
                if (e.key === 'Delete' || e.key === 'Backspace') {
                    const ids = [...this.platformManager.selectedIds];
                    for (const id of ids) {
                        this.platformManager.remove(id);
                    }
                } 
                // Move selected up/down
                else if (e.key === 'ArrowUp') {
                    const ids = [...this.platformManager.selectedIds];
                    if (ids.length > 0) {
                        for (const id of ids) {
                            const plat = this.platformManager.getById(id);
                            if (plat) {
                                this.platformManager.update(id, { y: plat.props.y + 1 }, false);
                            }
                        }
                        this.platformManager.onSelectionChange(this.platformManager.selectedIds, this.platformManager.getById(ids[0])?.props);
                        e.preventDefault();
                    }
                }
                else if (e.key === 'ArrowDown') {
                    const ids = [...this.platformManager.selectedIds];
                    if (ids.length > 0) {
                        for (const id of ids) {
                            const plat = this.platformManager.getById(id);
                            if (plat) {
                                this.platformManager.update(id, { y: plat.props.y - 1 }, false);
                            }
                        }
                        this.platformManager.onSelectionChange(this.platformManager.selectedIds, this.platformManager.getById(ids[0])?.props);
                        e.preventDefault();
                    }
                }
            }
        });

        // Start
        this.engine.start();
    }

    /** Update the green selection box div to match dragSelectStart/End */
    _updateSelBox() {
        const x1 = Math.min(this.dragSelectStart.x, this.dragSelectEnd.x);
        const y1 = Math.min(this.dragSelectStart.y, this.dragSelectEnd.y);
        const x2 = Math.max(this.dragSelectStart.x, this.dragSelectEnd.x);
        const y2 = Math.max(this.dragSelectStart.y, this.dragSelectEnd.y);
        Object.assign(this._selBox.style, {
            display: 'block',
            left:   x1 + 'px',
            top:    y1 + 'px',
            width:  (x2 - x1) + 'px',
            height: (y2 - y1) + 'px',
        });
    }

    /** Project all platforms into screen space and select those inside the drag box */
    _finalizeDragSelect() {
        const x1 = Math.min(this.dragSelectStart.x, this.dragSelectEnd.x);
        const y1 = Math.min(this.dragSelectStart.y, this.dragSelectEnd.y);
        const x2 = Math.max(this.dragSelectStart.x, this.dragSelectEnd.x);
        const y2 = Math.max(this.dragSelectStart.y, this.dragSelectEnd.y);

        if (x2 - x1 < 4 && y2 - y1 < 4) return; // ignore tiny accidental drags

        const canvas = this.engine.renderer.domElement;
        const rect   = canvas.getBoundingClientRect();
        const proj   = new THREE.Vector3();

        for (const plat of this.platformManager.platforms) {
            proj.set(plat.props.x, plat.props.y, plat.props.z);
            proj.project(this.engine.camera);

            // Convert NDC -> screen pixels
            const sx = (proj.x *  0.5 + 0.5) * rect.width  + rect.left;
            const sy = (proj.y * -0.5 + 0.5) * rect.height + rect.top;

            if (sx >= x1 && sx <= x2 && sy >= y1 && sy <= y2) {
                this.platformManager.selectAppend(plat.id);
            }
        }
    }

    _buildDefaultLevel() {
        const pm = this.platformManager;

        // Start platform
        pm.add({ type: 'start', x: 0, y: 3, z: 0, sx: 5, sy: 0.5, sz: 5 }, false);

        // Set marble start position
        this.marble.setStartPosition(pm.getStartPosition());
        this.marble.reset();
    }

    setMode(newMode) {
        this.mode = newMode;

        if (newMode === 'edit') {
            this.engine.showGrid(true);
            this.camera.setMode('edit');
            this.marble.setStartPosition(this.platformManager.getStartPosition());
            this.marble.reset();
            this.input.exitPointerLock();
        } else {
            this.engine.showGrid(false);
            this.camera.setMode('play');
            this.camera.setFollowTarget(this.marble.mesh);
            this.placement.cancelPlacement();
            this.platformManager.select(null);
            this.marble.setStartPosition(this.platformManager.getStartPosition());
            this.marble.reset();
            // Request pointer lock for mouse-look
            this.input.requestPointerLock();
        }
    }

    _update(dt) {
        if (this.mode === 'play') {
            // Physics
            this.physics.step(dt);
            this.marble.sync();

            // Player input -> forces (camera-relative)
            const forceMag = 15;
            const forward = this.camera.getForwardXZ();
            const right = this.camera.getRightXZ();
            let fx = 0, fz = 0;

            if (this.input.isKeyDown('w')) { fx += forward.x * forceMag; fz += forward.z * forceMag; }
            if (this.input.isKeyDown('s')) { fx -= forward.x * forceMag; fz -= forward.z * forceMag; }
            if (this.input.isKeyDown('a')) { fx -= right.x * forceMag;   fz -= right.z * forceMag; }
            if (this.input.isKeyDown('d')) { fx += right.x * forceMag;   fz += right.z * forceMag; }

            if (fx !== 0 || fz !== 0) {
                this.marble.applyForce(fx, 0, fz);
            }

            // Special platforms (escalators, boost, goal)
            this.platformManager.handleSpecialPlatforms(this.marble);

            // Fall reset
            if (this.marble.body.position.y < -20) {
                this.marble.reset();
            }

            // Camera follow (consume mouse delta for look)
            this.camera.update(dt);
        } else {
            // Edit mode
            this.camera.update(dt);
            this.placement.update();
            this.marble.sync();
        }
    }
}

// Initialize game once DOM is ready
window._game = new Game();
window._gameReady = true;
