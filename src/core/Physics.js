/**
 * Physics.js – Cannon.js world, materials, contact materials
 */
export class Physics {
    constructor() {
        this.world = new CANNON.World();
        this.world.gravity.set(0, -20, 0);
        this.world.broadphase = new CANNON.SAPBroadphase(this.world);
        this.world.solver.iterations = 10;

        this._initMaterials();
    }

    _initMaterials() {
        this.materials = {
            default: new CANNON.Material('default'),
            marble:  new CANNON.Material('marble'),
            slippery: new CANNON.Material('slippery'),
            bouncy:  new CANNON.Material('bouncy'),
        };

        // Marble on default surface
        this.world.addContactMaterial(new CANNON.ContactMaterial(
            this.materials.marble, this.materials.default,
            { friction: 0.3, restitution: 0.25 }
        ));

        // Marble on slippery (ice)
        this.world.addContactMaterial(new CANNON.ContactMaterial(
            this.materials.marble, this.materials.slippery,
            { friction: 0.01, restitution: 0.1 }
        ));

        // Marble on bouncy
        this.world.addContactMaterial(new CANNON.ContactMaterial(
            this.materials.marble, this.materials.bouncy,
            { friction: 0.3, restitution: 0.85 }
        ));
    }

    step(dt) {
        // Fixed timestep at 60fps, with up to 3 substeps
        this.world.step(1 / 60, dt, 3);
    }

    addBody(body) {
        this.world.addBody(body);
    }

    removeBody(body) {
        this.world.removeBody(body);
    }
}
