/**
 * SnapSystem.js – Auto-snap platforms to nearby edges/faces and smart Y adjustment
 */
export class SnapSystem {
    constructor(platformManager) {
        this.pm = platformManager;
        this.snapThreshold = 1.5;       // Max distance to trigger horizontal snap
        this.enabled = true;
    }

    /**
     * Attempt to snap `platform` to the nearest face of any existing platform.
     * Also auto adjusts height (Y) to +1, 0, or -1 of the nearest platform.
     * Modifies platform position in-place.
     */
    snapPlatform(platform) {
        if (!this.enabled) return false;

        const p = platform.props;
        let bestDistXZ = this.snapThreshold;
        let bestSnap = null;

        const myAnchors = platform.getSnapAnchors();

        for (const other of this.pm.platforms) {
            if (other.id === platform.id) continue;

            const dx = p.x - other.props.x;
            const dz = p.z - other.props.z;
            const distXZ = Math.sqrt(dx * dx + dz * dz);

            if (distXZ < bestDistXZ + Math.max(p.sx, p.sz)) {
                const otherAnchors = other.getSnapAnchors();

                for (const a of myAnchors) {
                    if (Math.abs(a.normal.y) > 0.5) continue; // horizontal only

                    for (const b of otherAnchors) {
                        if (Math.abs(b.normal.y) > 0.5) continue; 

                        // Opposing faces
                        if (a.normal.dot(b.normal) < -0.7) {
                            const dist = Math.sqrt(Math.pow(a.position.x - b.position.x, 2) + Math.pow(a.position.z - b.position.z, 2));

                            if (dist < bestDistXZ) {
                                bestDistXZ = dist;
                                bestSnap = {
                                    targetY: other.props.y,
                                    offsetX: b.position.x - a.position.x,
                                    offsetZ: b.position.z - a.position.z
                                };
                            }
                        }
                    }
                }
            }
        }

        if (bestSnap) {
            // Apply X/Z snap exactly
            p.x += bestSnap.offsetX;
            p.z += bestSnap.offsetZ;

            // Apply Y smart snap (intervals of 1) relative to target's Y
            p.y = bestSnap.targetY + Math.round(p.y - bestSnap.targetY);

            platform.updateProps(p);
            return true;
        } else {
            // If no edge snap, still apply smart Y snap to nearest platform within 4 units
            let nearestDist = 4;
            let nearestProg = null;
            for (const other of this.pm.platforms) {
                if (other.id === platform.id) continue;
                const dx = p.x - other.props.x;
                const dz = p.z - other.props.z;
                const distXZ = Math.sqrt(dx * dx + dz * dz);
                if (distXZ < nearestDist) {
                    nearestDist = distXZ;
                    nearestProg = other;
                }
            }
            if (nearestProg) {
                p.y = nearestProg.props.y + Math.round(p.y - nearestProg.props.y);
                platform.updateProps(p);
            }
        }
        return false;
    }

    findSnapTarget(worldPos, excludeId = null) {
        if (!this.enabled) return null;

        let bestDistXZ = this.snapThreshold;
        let bestAnchor = null;

        for (const plat of this.pm.platforms) {
            if (plat.id === excludeId) continue;

            const anchors = plat.getSnapAnchors();
            for (const anchor of anchors) {
                if (Math.abs(anchor.normal.y) > 0.5) continue; 
                
                const dist = worldPos.distanceTo(anchor.position);
                if (dist < bestDistXZ) {
                    bestDistXZ = dist;
                    bestAnchor = anchor;
                }
            }
        }

        return bestAnchor;
    }

    computeSnapPosition(anchorTarget, platformSize) {
        if (!anchorTarget) return null;

        const { position, normal } = anchorTarget;
        const halfSize = new THREE.Vector3(platformSize.x / 2, platformSize.y / 2, platformSize.z / 2);

        const absN = new THREE.Vector3(Math.abs(normal.x), Math.abs(normal.y), Math.abs(normal.z));
        let offset;
        if (absN.x > absN.y && absN.x > absN.z) {
            offset = normal.clone().multiplyScalar(halfSize.x);
        } else if (absN.y > absN.z) {
            offset = normal.clone().multiplyScalar(halfSize.y);
        } else {
            offset = normal.clone().multiplyScalar(halfSize.z);
        }

        return position.clone().add(offset);
    }
}
