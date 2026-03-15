/**
 * Marble.js – Marble mesh, physics body, material presets, reset logic
 */
export class Marble {
    constructor(engine, physics) {
        this.engine = engine;
        this.physics = physics;
        this.radius = 0.5;
        this.startPosition = new THREE.Vector3(0, 5, 0);

        this._initMaterials();
        this._initMesh();
        this._initBody();
        this.reset();
    }

    _initMaterials() {
        this.skins = {
            'Shiny Red': new THREE.MeshPhysicalMaterial({
                color: 0xff1111, metalness: 0.2, roughness: 0.1,
                clearcoat: 1.0, clearcoatRoughness: 0.1
            }),
            'Matte Blue': new THREE.MeshStandardMaterial({
                color: 0x1144ff, metalness: 0.1, roughness: 0.8
            }),
            'Glowing Gold': new THREE.MeshStandardMaterial({
                color: 0xffaa00, emissive: 0xaa5500, emissiveIntensity: 0.8,
                metalness: 0.8, roughness: 0.2
            }),
            'Glass': new THREE.MeshPhysicalMaterial({
                color: 0xffffff, metalness: 0.1, roughness: 0.05,
                transmission: 0.9, thickness: 1.0
            }),
            'Chrome': new THREE.MeshStandardMaterial({
                color: 0xffffff, metalness: 1.0, roughness: 0.0
            }),
        };
        this.activeSkin = 'Shiny Red';
    }

    _initMesh() {
        const geo = new THREE.SphereGeometry(this.radius, 32, 32);
        this.mesh = new THREE.Mesh(geo, this.skins[this.activeSkin]);
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;
        this.engine.scene.add(this.mesh);
    }

    _initBody() {
        const shape = new CANNON.Sphere(this.radius);
        this.body = new CANNON.Body({
            mass: 5,
            material: this.physics.materials.marble,
            linearDamping: 0.1,
            angularDamping: 0.1,
        });
        this.body.addShape(shape);
        this.physics.addBody(this.body);
    }

    setSkin(name) {
        if (this.skins[name]) {
            this.activeSkin = name;
            this.mesh.material = this.skins[name];
        }
    }

    getSkinNames() {
        return Object.keys(this.skins);
    }

    reset() {
        this.body.position.set(this.startPosition.x, this.startPosition.y, this.startPosition.z);
        this.body.velocity.set(0, 0, 0);
        this.body.angularVelocity.set(0, 0, 0);
        this.body.quaternion.set(0, 0, 0, 1);
        this.sync();
    }

    sync() {
        this.mesh.position.copy(this.body.position);
        this.mesh.quaternion.copy(this.body.quaternion);
    }

    applyForce(x, y, z) {
        this.body.applyForce(
            new CANNON.Vec3(x, y, z),
            this.body.position
        );
    }

    setStartPosition(pos) {
        this.startPosition.copy(pos);
    }
}
