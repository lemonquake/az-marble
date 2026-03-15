/**
 * Placement.js – Ghost preview + click-to-place + grid snap + face snap
 */
export class Placement {
    constructor(engine, inputManager, platformManager) {
        this.engine = engine;
        this.input = inputManager;
        this.pm = platformManager;

        this.active = false;           // Is placement mode active?
        this.placementType = 'normal'; // What type of platform to place
        this.gridSize = 1;             // Grid snap size
        this.yOffset = 0;              // Manual Y offset via arrow keys

        // Default platform size for new placements
        this.defaultSize = { x: 4, y: 0.5, z: 4 };

        // Ghost preview mesh
        this.ghost = null;
        this.ghostPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); // y=0 plane
        this.raycaster = new THREE.Raycaster();

        // Snap indicator
        this.snapIndicator = null;
        this._createSnapIndicator();

        // Event binding references
        this._onPointerDown = this._handlePointerDown.bind(this);
        this._onKeyDown = this._handleKeyDown.bind(this);
    }

    _createSnapIndicator() {
        const geo = new THREE.SphereGeometry(0.15, 12, 12);
        const mat = new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.8 });
        this.snapIndicator = new THREE.Mesh(geo, mat);
        this.snapIndicator.visible = false;
        this.engine.scene.add(this.snapIndicator);
    }

    /** Enter placement mode for a given platform type */
    startPlacement(type = 'normal') {
        this.cancelPlacement();

        this.active = true;
        this.placementType = type;
        this.yOffset = 0;              // Reset for new placement

        // Create ghost mesh
        const geo = new THREE.BoxGeometry(1, 1, 1);
        const mat = new THREE.MeshStandardMaterial({
            color: this._getTypeColor(type),
            transparent: true,
            opacity: 0.4,
            depthWrite: false,
        });
        this.ghost = new THREE.Mesh(geo, mat);
        this.ghost.scale.set(this.defaultSize.x, this.defaultSize.y, this.defaultSize.z);
        this.engine.scene.add(this.ghost);

        // Bind events
        window.addEventListener('pointerdown', this._onPointerDown);
        window.addEventListener('keydown', this._onKeyDown);
    }

    /** Cancel placement mode */
    cancelPlacement() {
        if (this.ghost) {
            this.engine.scene.remove(this.ghost);
            this.ghost.geometry.dispose();
            this.ghost.material.dispose();
            this.ghost = null;
        }
        this.active = false;
        this.snapIndicator.visible = false;

        window.removeEventListener('pointerdown', this._onPointerDown);
        window.removeEventListener('keydown', this._onKeyDown);
    }

    /** Update ghost position each frame – call from main loop */
    update() {
        if (!this.active || !this.ghost) return;

        // Raycast to ground plane
        this.raycaster.setFromCamera(this.input.mouseNDC, this.engine.camera);

        const target = new THREE.Vector3();
        const hit = this.raycaster.ray.intersectPlane(this.ghostPlane, target);

        if (hit) {
            // Grid snap
            target.x = Math.round(target.x / this.gridSize) * this.gridSize;
            target.z = Math.round(target.z / this.gridSize) * this.gridSize;
            target.y = this.defaultSize.y / 2; // sit on ground

            // Check for face snap
            const snapTarget = this.pm.snapSystem.findSnapTarget(target);
            if (snapTarget) {
                const snapPos = this.pm.snapSystem.computeSnapPosition(snapTarget, this.defaultSize);
                if (snapPos) {
                    target.copy(snapPos);
                    // Show snap indicator
                    this.snapIndicator.position.copy(snapTarget.position);
                    this.snapIndicator.visible = true;
                }
            } else {
                this.snapIndicator.visible = false;
            }

            target.y += this.yOffset;

            this.ghost.position.copy(target);
        }
    }

    _handlePointerDown(e) {
        if (e.button !== 0) return; // Left click only

        // Don't place if clicking on UI
        if (e.target !== this.engine.renderer.domElement) return;

        if (!this.active || !this.ghost) return;

        // Place platform at ghost position
        const pos = this.ghost.position;
        this.pm.add({
            type: this.placementType,
            x: pos.x,
            y: pos.y,
            z: pos.z,
            sx: this.defaultSize.x,
            sy: this.defaultSize.y,
            sz: this.defaultSize.z,
        });

        // Stay in placement mode for rapid building (click again to place more)
        // User can press Escape to exit
    }

    _handleKeyDown(e) {
        if (e.key === 'Escape') {
            this.cancelPlacement();
            if (this.onCancelPlacement) this.onCancelPlacement();
        } else if (e.key === 'ArrowUp') {
            this.yOffset += this.gridSize;
            e.preventDefault();
        } else if (e.key === 'ArrowDown') {
            this.yOffset -= this.gridSize;
            e.preventDefault();
        }
    }

    _getTypeColor(type) {
        const colors = {
            normal:    0x4a5568,
            start:     0x3b82f6,
            goal:      0x10b981,
            escalator: 0xf59e0b,
            bouncy:    0xec4899,
        };
        return colors[type] || colors.normal;
    }

    /** Callback when placement is cancelled */
    onCancelPlacement = null;
}
