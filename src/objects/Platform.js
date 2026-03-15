/**
 * Platform.js – Single platform: mesh + physics body + snap anchors
 */

// Color palette for platform types
const TYPE_COLORS = {
    normal:    0x4a5568,
    start:     0x3b82f6,
    goal:      0x10b981,
    escalator: 0xf59e0b,
    bouncy:    0xec4899,
};

let _platformIdCounter = 0;

export class Platform {
    constructor(scene, physics, data = {}) {
        this.id = 'plat_' + (++_platformIdCounter) + '_' + Math.random().toString(36).substr(2, 5);
        this.scene = scene;
        this.physics = physics;

        // Properties (editable)
        this.props = {
            type:           data.type || 'normal',
            x:              data.x ?? 0,
            y:              data.y ?? 0,
            z:              data.z ?? 0,
            sx:             data.sx ?? 4,       // width
            sy:             data.sy ?? 0.5,     // height
            sz:             data.sz ?? 4,       // depth
            rx:             data.rx ?? 0,       // pitch
            ry:             data.ry ?? 0,       // yaw
            rz:             data.rz ?? 0,       // roll
            friction:       data.friction ?? 0.3,
            escalatorSpeed: data.escalatorSpeed ?? 5,
            acceleration:   data.acceleration ?? 0,
            curve:          data.curve ?? 0,     // 0 = flat, positive = upward arc
        };

        this._createMesh();
        this._createBody();
    }

    _createMesh() {
        const p = this.props;
        // Use more segments for Z if curve is > 0
        const zSegments = p.curve !== 0 ? Math.max(4, Math.floor(p.sz * 2)) : 1;
        const geo = new THREE.BoxGeometry(1, 1, 1, 1, 1, zSegments);
        
        // Apply curve to geometry
        if (p.curve !== 0) {
            const pos = geo.attributes.position;
            const v = new THREE.Vector3();
            for (let i = 0; i < pos.count; i++) {
                v.fromBufferAttribute(pos, i);
                // v.z goes from -0.5 to 0.5. Normalize to -1 to 1
                const zNorm = v.z * 2; 
                // Parabolic curve: curve amount * zNorm^2
                v.y += p.curve * (zNorm * zNorm);
                pos.setY(i, v.y);
            }
            geo.computeVertexNormals();
        }

        const color = TYPE_COLORS[p.type] || TYPE_COLORS.normal;
        this.material = new THREE.MeshStandardMaterial({
            color,
            roughness: 0.65,
            metalness: 0.1,
        });
        this.mesh = new THREE.Mesh(geo, this.material);
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;
        this._applyTransform();
        this.scene.add(this.mesh);
    }

    _createBody() {
        const p = this.props;
        const mat = p.friction < 0.05
            ? this.physics.materials.slippery
            : (p.type === 'bouncy' ? this.physics.materials.bouncy : this.physics.materials.default);

        this.body = new CANNON.Body({ mass: 0, material: mat });

        if (p.curve !== 0) {
            // physics body for curved mesh requires Trimesh
            const geo = this.mesh.geometry.clone();
            geo.scale(p.sx, p.sy, p.sz);
            
            const vertices = Array.from(geo.attributes.position.array);
            const indices = Array.from(geo.index.array);
            const trimeshShape = new CANNON.Trimesh(vertices, indices);
            this.body.addShape(trimeshShape);
        } else {
            // default box
            const shape = new CANNON.Box(new CANNON.Vec3(p.sx / 2, p.sy / 2, p.sz / 2));
            this.body.addShape(shape);
        }

        this.body.position.set(p.x, p.y, p.z);
        this.body.quaternion.copy(this.mesh.quaternion);
        this.physics.addBody(this.body);
    }

    _applyTransform() {
        const p = this.props;
        this.mesh.position.set(p.x, p.y, p.z);
        this.mesh.scale.set(p.sx, p.sy, p.sz);
        this.mesh.rotation.set(p.rx, p.ry, p.rz);
    }

    /** Update properties and rebuild physics */
    updateProps(newProps) {
        Object.assign(this.props, newProps);
        const p = this.props;

        // Update visual
        this._applyTransform();

        // Update color based on type
        const color = TYPE_COLORS[p.type] || TYPE_COLORS.normal;
        this.material.color.setHex(color);

        // Rebuild physics body
        this.physics.removeBody(this.body);
        this._createBody();
    }

    /** Set selection highlight */
    setHighlight(on) {
        if (on) {
            this.material.emissive.setHex(0x222244);
            this.material.emissiveIntensity = 1;
        } else {
            this.material.emissive.setHex(0x000000);
            this.material.emissiveIntensity = 0;
        }
    }

    /**
     * Get snap anchors: 6 face centers in world space
     * Returns array of { position: Vector3, normal: Vector3 }
     */
    getSnapAnchors() {
        const p = this.props;
        const anchors = [
            { local: new THREE.Vector3( p.sx / 2, 0, 0), normal: new THREE.Vector3(1, 0, 0) },   // +X
            { local: new THREE.Vector3(-p.sx / 2, 0, 0), normal: new THREE.Vector3(-1, 0, 0) },   // -X
            { local: new THREE.Vector3(0,  p.sy / 2, 0), normal: new THREE.Vector3(0, 1, 0) },    // +Y (top)
            { local: new THREE.Vector3(0, -p.sy / 2, 0), normal: new THREE.Vector3(0, -1, 0) },   // -Y (bottom)
            { local: new THREE.Vector3(0, 0,  p.sz / 2), normal: new THREE.Vector3(0, 0, 1) },    // +Z
            { local: new THREE.Vector3(0, 0, -p.sz / 2), normal: new THREE.Vector3(0, 0, -1) },   // -Z
        ];

        const worldAnchors = [];
        for (const a of anchors) {
            const worldPos = a.local.clone().applyEuler(this.mesh.rotation).add(this.mesh.position);
            const worldNormal = a.normal.clone().applyEuler(this.mesh.rotation).normalize();
            worldAnchors.push({ position: worldPos, normal: worldNormal, platformId: this.id });
        }
        return worldAnchors;
    }

    /** Get the forward direction of this platform in world space */
    getForward() {
        const euler = new THREE.Euler(this.props.rx, this.props.ry, this.props.rz, 'XYZ');
        return new THREE.Vector3(0, 0, -1).applyEuler(euler);
    }

    dispose() {
        this.scene.remove(this.mesh);
        this.physics.removeBody(this.body);
        this.mesh.geometry.dispose();
        this.material.dispose();
    }
}
