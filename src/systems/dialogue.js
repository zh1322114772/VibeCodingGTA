export class DialogueSystem {
  constructor({ npcs, player, prompt, panel, title, text, onToast, onInteract }) {
    this.npcs = npcs;
    this.player = player;
    this.prompt = prompt;
    this.panel = panel;
    this.title = title;
    this.text = text;
    this.onToast = onToast;
    this.onInteract = onInteract;
    this.nearest = null;
    this.active = null;
    this.lineIndex = 0;
  }

  update() {
    this.nearest = null;
    let nearestDistance = 4.8;
    for (const npc of this.npcs) {
      if (npc.p.group.visible === false) continue;
      const distance = this.player.position.distanceTo(npc.p.group.position);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        this.nearest = npc;
      }
    }
    const label=this.nearest?.favour ? 'MARKET FAVOUR' : 'TALK';
    if(this.promptLabel!==label){
      this.promptLabel=label;
      this.prompt.lastChild.textContent='\u00a0 \u00a0 '+label;
    }
    this.prompt.style.display = !this.active && this.nearest ? 'block' : 'none';
  }

  interact() {
    if (this.active) {
      const lines = this.active.lines || [];
      this.lineIndex += 1;
      if (this.lineIndex >= lines.length) {
        this.close();
        return;
      }
      this.text.textContent = lines[this.lineIndex];
      return;
    }
    if (!this.nearest) return;
    this.active = this.nearest;
    this.onInteract?.(this.active);
    this.player.rotation.y = Math.atan2(
      this.active.p.group.position.x - this.player.position.x,
      this.active.p.group.position.z - this.player.position.z
    );
    this.lineIndex = 0;
    this.title.textContent = this.active.name || 'LOCAL';
    this.text.textContent = (this.active.lines || ['Hey. Nice day by the water.'])[0];
    this.panel.classList.add('open');
    this.onToast?.(`Talking with ${this.title.textContent}`);
  }

  close() {
    this.active = null;
    this.lineIndex = 0;
    this.panel.classList.remove('open');
  }

  get isOpen() {
    return Boolean(this.active);
  }
}
