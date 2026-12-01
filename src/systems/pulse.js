import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

export class PulseSystem {
  constructor({ scene, player, npcs, ammoLabel, onToast, isBlocked }) {
    this.scene = scene;
    this.player = player;
    this.npcs = npcs;
    this.ammoLabel = ammoLabel;
    this.onToast = onToast;
    this.isBlocked = isBlocked;
    this.ammo = 8;
    this.bolts = [];
    this.refreshHud();
  }

  refreshHud() {
    this.ammoLabel.textContent = `${this.ammo} / 8`;
  }

  fire() {
    if (this.ammo <= 0) {
      this.onToast('Pulse cell empty · press R to recharge');
      return false;
    }
    this.ammo -= 1;
    this.refreshHud();
    const facing = new THREE.Vector3(
      Math.sin(this.player.rotation.y), 0, Math.cos(this.player.rotation.y),
    );
    let aimTarget = null;
    let nearestDistance = 14;
    for (const npc of this.npcs) {
      const offset = npc.p.group.position.clone().sub(this.player.position);
      const distance = Math.hypot(offset.x, offset.z);
      const directionToNpc = new THREE.Vector3(offset.x, 0, offset.z).normalize();
      if (distance < nearestDistance && facing.dot(directionToNpc) > .12) {
        nearestDistance = distance;
        aimTarget = npc.p.group.position.clone().add(new THREE.Vector3(0, 1, 0));
      }
    }
    const origin = this.player.position.clone()
      .add(new THREE.Vector3(0, 1.5, 0))
      .addScaledVector(facing, .8);
    const direction = aimTarget ? aimTarget.sub(origin).normalize() : facing;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(.19, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#a9ff73' }),
    );
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.bolts.push({ mesh, direction, life: 1.8 });
    return true;
  }

  recharge() {
    if (this.ammo === 8) return false;
    this.ammo = 8;
    this.refreshHud();
    this.onToast('Pulse cell recharged');
    return true;
  }

  update(dt, time) {
    for (let i = this.bolts.length - 1; i >= 0; i -= 1) {
      const bolt = this.bolts[i];
      bolt.mesh.position.addScaledVector(bolt.direction, dt * 28);
      bolt.life -= dt;
      const stoppedByWorld = this.isBlocked?.(bolt.mesh.position);
      const hit = stoppedByWorld ? null : this.npcs.find((npc) => time >= npc.stunnedUntil
        && bolt.mesh.position.distanceTo(npc.p.group.position.clone().add(new THREE.Vector3(0, 1, 0))) < 1.05);

      if (hit) {
        hit.stunnedUntil = time + 3;
        hit.p.group.rotation.x = -.7;
        this.onToast(`${hit.name} is dazed`);
      }

      if (hit || stoppedByWorld || bolt.life <= 0) {
        this.scene.remove(bolt.mesh);
        bolt.mesh.geometry.dispose();
        bolt.mesh.material.dispose();
        this.bolts.splice(i, 1);
      }
    }
  }
}
