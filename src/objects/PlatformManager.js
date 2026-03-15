/**
 * PlatformManager.js – CRUD, selection, raycaster selection, auto-snap, merge
 */
import { Platform } from './Platform.js';
import { SnapSystem } from '../editor/SnapSystem.js';

export class PlatformManager {
    constructor(engine, physics) {
        this.engine = engine;
        this.physics = physics;
        this.platforms = [];
        this.selectedIds = [];
        this.snapSystem = new SnapSystem(this);

        // Raycaster for selection
        this.raycaster = new THREE.Raycaster();

        // Callbacks (React UI hooks)
        this.onSelectionChange = null;
        this.onPlatformsChange = null;
    }

    add(data, autoSnap = true) {
        const platform = new Platform(this.engine.scene, this.physics, data);
        if (autoSnap) {
            this.snapSystem.snapPlatform(platform);
        }
        this.platforms.push(platform);
        this._notifyChange();
        return platform;
    }

    remove(id) {
        const index = this.platforms.findIndex(p => p.id === id);
        if (index === -1) return;

        const plat = this.platforms[index];
        plat.dispose();
        this.platforms.splice(index, 1);

        if (this.selectedIds.includes(id)) {
            this.deselect(id);
        }
        this._notifyChange();
    }

    update(id, newProps, autoSnap = true) {
        const plat = this.platforms.find(p => p.id === id);
        if (!plat) return;

        plat.updateProps(newProps);

        if (autoSnap && ('x' in newProps || 'y' in newProps || 'z' in newProps)) {
            this.snapSystem.snapPlatform(plat);
        }

        if (plat.props.type === 'start') {
            this._notifyStartChange(plat);
        }

        this._notifyChange();
        if (this.selectedIds.includes(id) && this.onSelectionChange) {
            const first = this.platforms.find(p => p.id === this.selectedIds[0]);
            this.onSelectionChange([...this.selectedIds], first ? { ...first.props } : null);
        }
    }

    // --- Selection ---

    selectOnly(id) {
        for (const p of this.platforms) p.setHighlight(false);
        this.selectedIds = id ? [id] : [];
        if (id) {
            const plat = this.getById(id);
            if (plat) plat.setHighlight(true);
        }
        this._notifySelection();
    }

    selectAppend(id) {
        if (!this.selectedIds.includes(id)) {
            this.selectedIds.push(id);
            const plat = this.getById(id);
            if (plat) plat.setHighlight(true);
            this._notifySelection();
        }
    }

    deselect(id) {
        this.selectedIds = this.selectedIds.filter(x => x !== id);
        const plat = this.getById(id);
        if (plat) plat.setHighlight(false);
        this._notifySelection();
    }

    clearSelection() {
        for (const p of this.platforms) p.setHighlight(false);
        this.selectedIds = [];
        this._notifySelection();
    }

    trySelect(ndcX, ndcY, camera, toggle = false) {
        this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
        const meshes = this.platforms.map(p => p.mesh);
        const intersects = this.raycaster.intersectObjects(meshes);

        let hitPlat = null;
        if (intersects.length > 0) {
            hitPlat = this.platforms.find(p => p.mesh === intersects[0].object);
        }

        if (hitPlat) {
            if (toggle) {
                if (this.selectedIds.includes(hitPlat.id)) this.deselect(hitPlat.id);
                else this.selectAppend(hitPlat.id);
            } else {
                if (!this.selectedIds.includes(hitPlat.id)) {
                    this.selectOnly(hitPlat.id);
                }
            }
        } else if (!toggle) {
            this.clearSelection();
        }
        return hitPlat;
    }

    _notifySelection() {
        if (this.onSelectionChange) {
            const first = this.selectedIds.length > 0 ? this.getById(this.selectedIds[0]) : null;
            this.onSelectionChange([...this.selectedIds], first ? { ...first.props } : null);
        }
    }

    getSelected() {
        return this.platforms.filter(p => this.selectedIds.includes(p.id));
    }

    getById(id) {
        return this.platforms.find(p => p.id === id) || null;
    }

    clear() {
        for (const p of this.platforms) p.dispose();
        this.platforms = [];
        this.selectedIds = [];
        this._notifyChange();
        this._notifySelection();
    }

    getStartPosition() {
        const startPlat = this.platforms.find(p => p.props.type === 'start');
        if (startPlat) {
            return new THREE.Vector3(startPlat.props.x, startPlat.props.y + startPlat.props.sy / 2 + 1, startPlat.props.z);
        }
        return new THREE.Vector3(0, 5, 0);
    }

    _notifyStartChange(plat) {}

    _notifyChange() {
        if (this.onPlatformsChange) {
            this.onPlatformsChange(this.platforms.map(p => ({ id: p.id, ...p.props })));
        }
    }

    // --- Merge ---
    mergeSelected() {
        if (this.selectedIds.length < 2) return false;

        const selected = this.getSelected();

        // Ensure they all have same y, type, curve
        const first = selected[0].props;
        for (const p of selected) {
            if (Math.abs(p.props.y - first.y) > 0.01 || p.props.type !== first.type || p.props.curve !== first.curve) {
                console.warn("Cannot merge platforms with different Y, Type, or Curve");
                return false;
            }
        }

        // --- Step 1: Find the smallest tile unit (GCD of all platform sizes) ---
        const PREC = 1000;
        const snap = v => Math.round(v * PREC) / PREC;
        const gcd = (a, b) => { a = Math.round(Math.abs(a)); b = Math.round(Math.abs(b)); while (b) { [a, b] = [b, a % b]; } return a; };

        let tileXi = Math.round(selected[0].props.sx * PREC);
        let tileZi = Math.round(selected[0].props.sz * PREC);
        for (const p of selected) {
            tileXi = gcd(tileXi, Math.round(p.props.sx * PREC));
            tileZi = gcd(tileZi, Math.round(p.props.sz * PREC));
        }
        const tileX = tileXi / PREC;
        const tileZ = tileZi / PREC;

        // --- Step 2: Global reference origin (min edge of all platforms, snapped to tile grid) ---
        // All cell indices are relative to this origin so reconstruction is always correct.
        let minOriginX = Infinity, minOriginZ = Infinity;
        for (const p of selected) {
            minOriginX = Math.min(minOriginX, p.props.x - p.props.sx / 2);
            minOriginZ = Math.min(minOriginZ, p.props.z - p.props.sz / 2);
        }
        const globalOriginX = Math.round(minOriginX / tileX) * tileX;
        const globalOriginZ = Math.round(minOriginZ / tileZ) * tileZ;

        // --- Step 3: Decompose every selected platform into unit cells relative to globalOrigin ---
        const cells = new Set();
        for (const p of selected) {
            const numX = Math.round(p.props.sx / tileX);
            const numZ = Math.round(p.props.sz / tileZ);
            const originX = p.props.x - p.props.sx / 2;
            const originZ = p.props.z - p.props.sz / 2;
            const baseCX = Math.round((originX - globalOriginX) / tileX);
            const baseCZ = Math.round((originZ - globalOriginZ) / tileZ);
            for (let ix = 0; ix < numX; ix++) {
                for (let iz = 0; iz < numZ; iz++) {
                    cells.add(`${baseCX + ix},${baseCZ + iz}`);
                }
            }
        }

        // --- Step 4: Greedy horizontal merge — combine consecutive cells in each row ---
        const rowMap = new Map(); // cz -> sorted array of cx
        for (const key of cells) {
            const [cx, cz] = key.split(',').map(Number);
            if (!rowMap.has(cz)) rowMap.set(cz, []);
            rowMap.get(cz).push(cx);
        }

        // hStrips: horizontal strips { startCX, endCX, cz }
        const hStrips = [];
        for (const [cz, cols] of rowMap) {
            cols.sort((a, b) => a - b);
            let runStart = cols[0];
            for (let i = 1; i <= cols.length; i++) {
                if (i === cols.length || cols[i] !== cols[i - 1] + 1) {
                    hStrips.push({ startCX: runStart, endCX: cols[i - 1], cz });
                    runStart = cols[i];
                }
            }
        }

        // --- Step 5: Vertical merge — combine strips with same column span across consecutive rows ---
        const spanMap = new Map(); // "startCX,endCX" -> sorted array of cz
        for (const s of hStrips) {
            const key = `${s.startCX},${s.endCX}`;
            if (!spanMap.has(key)) spanMap.set(key, []);
            spanMap.get(key).push(s.cz);
        }

        const rects = []; // final rectangles: { startCX, endCX, startCZ, endCZ }
        for (const [key, czArr] of spanMap) {
            const [startCX, endCX] = key.split(',').map(Number);
            czArr.sort((a, b) => a - b);
            let runStart = czArr[0];
            for (let i = 1; i <= czArr.length; i++) {
                if (i === czArr.length || czArr[i] !== czArr[i - 1] + 1) {
                    rects.push({ startCX, endCX, startCZ: runStart, endCZ: czArr[i - 1] });
                    runStart = czArr[i];
                }
            }
        }

        // --- Step 6: Remove old platforms and create merged rectangles ---
        const idsToDelete = [...this.selectedIds];
        for (const id of idsToDelete) this.remove(id);

        let lastAdded = null;
        for (const rect of rects) {
            const sx = (rect.endCX - rect.startCX + 1) * tileX;
            const sz = (rect.endCZ - rect.startCZ + 1) * tileZ;
            // World center = global origin + cell offset * tileSize + half size
            const x = globalOriginX + rect.startCX * tileX + sx / 2;
            const z = globalOriginZ + rect.startCZ * tileZ + sz / 2;
            const props = { ...first, x: snap(x), z: snap(z), sx: snap(sx), sz: snap(sz) };
            lastAdded = this.add(props, false);
        }

        if (lastAdded) this.selectOnly(lastAdded.id);
        return true;
    }

    handleSpecialPlatforms(marble) {
        const mPos = marble.body.position;
        for (const plat of this.platforms) {
            if (plat.props.type === 'normal' && plat.props.acceleration === 0) continue;

            const pPos = plat.mesh.position;
            const pScale = plat.mesh.scale;

            const dx = Math.abs(mPos.x - pPos.x);
            const dz = Math.abs(mPos.z - pPos.z);
            const dy = mPos.y - pPos.y;

            if (dx < pScale.x / 2 + 0.5 && dz < pScale.z / 2 + 0.5 && dy > 0 && dy < pScale.y / 2 + 1.0) {
                const forward = plat.getForward();

                if (plat.props.type === 'escalator') {
                    const speed = plat.props.escalatorSpeed * 10;
                    marble.applyForce(forward.x * speed, forward.y * speed, forward.z * speed);
                } else if (plat.props.acceleration > 0) {
                    const boost = plat.props.acceleration;
                    marble.applyForce(forward.x * boost, 0, forward.z * boost);
                } else if (plat.props.type === 'goal') {
                    marble.reset();
                }
            }
        }
    }
}
