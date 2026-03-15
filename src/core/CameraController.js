/**
 * CameraController.js – Edit-mode OrbitControls + Play-mode 3rd-person follow camera
 */
export class CameraController {
    constructor(camera, domElement, inputManager) {
        this.camera = camera;
        this.domElement = domElement;
        this.input = inputManager;
        this.mode = 'edit'; // 'edit' | 'play'

        // ---- Edit mode: OrbitControls ----
        this.orbitControls = new THREE.OrbitControls(camera, domElement);
        this.orbitControls.enableDamping = true;
        this.orbitControls.dampingFactor = 0.08;
        this.orbitControls.mouseButtons = {
            LEFT: null,            // reserved for selection / placement
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.ROTATE
        };
        this.orbitControls.minDistance = 5;
        this.orbitControls.maxDistance = 80;

        // ---- Play mode: 3rd-person ----
        this.followTarget = null;      // THREE.Object3D to follow
        this.azimuth = 0;              // horizontal angle (radians)
        this.elevation = 0.4;          // vertical angle (radians, 0 = level)
        this.followDistance = 10;      // distance from target
        this.followDistanceMin = 3;
        this.followDistanceMax = 25;
        this.smoothness = 5;           // lerp speed
        this._currentPos = new THREE.Vector3();
        this._currentLookAt = new THREE.Vector3();
        this._initialized = false;
    }

    setMode(mode) {
        this.mode = mode;
        if (mode === 'edit') {
            this.orbitControls.enabled = true;
            this.input.exitPointerLock();
            this._initialized = false;
        } else {
            this.orbitControls.enabled = false;
        }
    }

    setFollowTarget(obj) {
        this.followTarget = obj;
    }

    update(dt) {
        if (this.mode === 'edit') {
            const panSpeed = 30 * dt;
            const forward = this.getForwardXZ();
            const right = this.getRightXZ();
            let dx = 0, dz = 0;

            if (this.input.isKeyDown('w')) { dx += forward.x * panSpeed; dz += forward.z * panSpeed; }
            if (this.input.isKeyDown('s')) { dx -= forward.x * panSpeed; dz -= forward.z * panSpeed; }
            if (this.input.isKeyDown('a')) { dx -= right.x * panSpeed;   dz -= right.z * panSpeed; }
            if (this.input.isKeyDown('d')) { dx += right.x * panSpeed;   dz += right.z * panSpeed; }

            if (dx !== 0 || dz !== 0) {
                this.camera.position.x += dx;
                this.camera.position.z += dz;
                this.orbitControls.target.x += dx;
                this.orbitControls.target.z += dz;
            }

            this.orbitControls.update();
        } else if (this.mode === 'play' && this.followTarget) {
            this._updatePlayCamera(dt);
        }
    }

    _updatePlayCamera(dt) {
        const md = this.input.consumeMouseDelta();
        const sensitivity = 0.003;
        this.azimuth -= md.x * sensitivity;
        this.elevation += md.y * sensitivity;

        // Clamp elevation
        this.elevation = Math.max(-0.2, Math.min(1.2, this.elevation));

        // Scroll zoom
        const scroll = this.input.consumeScrollDelta();
        this.followDistance += scroll * 0.01;
        this.followDistance = Math.max(this.followDistanceMin, Math.min(this.followDistanceMax, this.followDistance));

        // Compute ideal camera position (spherical coords around target)
        const targetPos = this.followTarget.position;
        const offsetX = this.followDistance * Math.sin(this.azimuth) * Math.cos(this.elevation);
        const offsetY = this.followDistance * Math.sin(this.elevation);
        const offsetZ = this.followDistance * Math.cos(this.azimuth) * Math.cos(this.elevation);

        const idealPos = new THREE.Vector3(
            targetPos.x + offsetX,
            targetPos.y + offsetY + 2, // slight upward offset
            targetPos.z + offsetZ
        );

        const idealLookAt = new THREE.Vector3(
            targetPos.x,
            targetPos.y + 0.5,
            targetPos.z
        );

        // Initialize on first frame to avoid lerp from distant position
        if (!this._initialized) {
            this._currentPos.copy(idealPos);
            this._currentLookAt.copy(idealLookAt);
            this._initialized = true;
        }

        // Smooth lerp
        const t = 1 - Math.exp(-this.smoothness * dt);
        this._currentPos.lerp(idealPos, t);
        this._currentLookAt.lerp(idealLookAt, t);

        this.camera.position.copy(this._currentPos);
        this.camera.lookAt(this._currentLookAt);
    }

    /** Get the camera's forward direction projected onto the XZ plane (for WASD relative to camera) */
    getForwardXZ() {
        const forward = new THREE.Vector3(0, 0, -1);
        forward.applyQuaternion(this.camera.quaternion);
        forward.y = 0;
        forward.normalize();
        return forward;
    }

    getRightXZ() {
        const right = new THREE.Vector3(1, 0, 0);
        right.applyQuaternion(this.camera.quaternion);
        right.y = 0;
        right.normalize();
        return right;
    }
}
