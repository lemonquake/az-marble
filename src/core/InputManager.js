/**
 * InputManager.js – Centralized keyboard, mouse, and scroll input tracking
 */
export class InputManager {
    constructor(domElement) {
        this.domElement = domElement;

        // Keyboard
        this.keys = {};

        // Mouse (NDC coordinates -1..1)
        this.mouseNDC = new THREE.Vector2(0, 0);
        this.mouseClient = { x: 0, y: 0 };
        this.mouseDelta = { x: 0, y: 0 };
        this.mouseButtons = { left: false, middle: false, right: false };
        this.scrollDelta = 0;

        // Pointer lock state
        this.isPointerLocked = false;

        this._bind();
    }

    _bind() {
        // Keyboard
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            this.keys[e.key.toLowerCase()] = true;
        });
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
            this.keys[e.key.toLowerCase()] = false;
        });

        // Mouse move
        window.addEventListener('mousemove', (e) => {
            this.mouseClient.x = e.clientX;
            this.mouseClient.y = e.clientY;
            this.mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
            this.mouseDelta.x += e.movementX || 0;
            this.mouseDelta.y += e.movementY || 0;
        });

        // Mouse buttons
        window.addEventListener('mousedown', (e) => {
            if (e.button === 0) this.mouseButtons.left = true;
            if (e.button === 1) this.mouseButtons.middle = true;
            if (e.button === 2) this.mouseButtons.right = true;
        });
        window.addEventListener('mouseup', (e) => {
            if (e.button === 0) this.mouseButtons.left = false;
            if (e.button === 1) this.mouseButtons.middle = false;
            if (e.button === 2) this.mouseButtons.right = false;
        });

        // Scroll
        window.addEventListener('wheel', (e) => {
            this.scrollDelta += e.deltaY;
        }, { passive: true });

        // Pointer lock change
        document.addEventListener('pointerlockchange', () => {
            this.isPointerLocked = document.pointerLockElement === this.domElement;
        });

        // Prevent context menu
        this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    isKeyDown(key) {
        return !!this.keys[key];
    }

    /** Consume and reset mouse delta (call once per frame) */
    consumeMouseDelta() {
        const dx = this.mouseDelta.x;
        const dy = this.mouseDelta.y;
        this.mouseDelta.x = 0;
        this.mouseDelta.y = 0;
        return { x: dx, y: dy };
    }

    /** Consume and reset scroll delta (call once per frame) */
    consumeScrollDelta() {
        const d = this.scrollDelta;
        this.scrollDelta = 0;
        return d;
    }

    requestPointerLock() {
        this.domElement.requestPointerLock();
    }

    exitPointerLock() {
        if (document.pointerLockElement) {
            document.exitPointerLock();
        }
    }
}
