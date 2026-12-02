export class MissionSystem {
  constructor({ element, state, title, detail, distance, onToast, onComplete }) {
    this.element = element;
    this.state = state;
    this.title = title;
    this.detail = detail;
    this.distance = distance;
    this.onToast = onToast;
    this.onComplete = onComplete;
    this.started = false;
    this.completed = false;
    this.elapsedSeconds = 0;
    this.challengeStarted = false;
    this.challengeClockStart = 0;
    if (this.distance) this.distance.textContent = '';
    this.destination = { x: 286, z: 620 };
    this.objectiveName = 'Palm Heights';
    this.kind = 'coast';
  }

  onTalk(npc) {
    if (this.started && !this.completed) return;
    this.elapsedSeconds = 0;
    this.challengeStarted = false;
    if (npc?.name === 'Harper Mills') {
      this.kind = 'coast';
      this.destination = { x: 286, z: 620 };
      this.objectiveName = 'Palm Heights';
      this.state.textContent = 'ACTIVE ACTIVITY';
      this.title.textContent = 'COAST SURVEY';
      this.detail.textContent = 'Visit the Palm Heights lookout';
      this.onToast?.('Flight check started · Palm Heights lookout');
    } else if (npc?.name === 'Victoria Ríos') {
      this.kind = 'streetcar';
      this.destination = { x: -150, z: 270 };
      this.objectiveName = 'Neon Mile';
      this.state.textContent = 'ACTIVE ACTIVITY';
      this.title.textContent = 'OLD STREETCAR STOP';
      this.detail.textContent = 'Find the old stop on Neon Mile';
      this.onToast?.('City errand started · Neon Mile');
    } else if (npc?.name === 'Mónica Cabrera') {
      this.kind = 'lighthouse';
      this.destination = { x: 385, z: -620 };
      this.objectiveName = 'Starfish Light';
      this.state.textContent = 'ACTIVE ACTIVITY';
      this.title.textContent = 'STARFISH LIGHTHOUSE';
      this.detail.textContent = 'Find the rotating beacon on Starfish Key';
      this.onToast?.('Island visit started · Starfish Light');
    } else if (npc?.name === 'Felipe Navarro') {
      this.kind = 'harbor';
      this.destination = { x: -300, z: 340 };
      this.objectiveName = 'Port Azure';
      this.state.textContent = 'ACTIVE ACTIVITY';
      this.title.textContent = 'HARBOR DELIVERY';
      this.detail.textContent = 'Carry the freight slip to the west pier';
      this.onToast?.('Harbor delivery started · Port Azure');
    } else if (npc?.name === 'Rafael Torres') {
      this.kind = 'boatRun';
      this.destination = { x: 430, z: -620 };
      this.objectiveName = 'East Channel Buoy';
      this.state.textContent = 'ACTIVE ACTIVITY';
      this.title.textContent = 'CAUSEWAY CHANNEL RUN';
      this.detail.textContent = 'Take the motorboat around Starfish Key to the east buoy';
      this.onToast?.('Channel run started · board the causeway motorboat');
    } else if (npc?.name === 'Mark Bell') {
      this.kind = 'range';
      this.destination = { x: -300, z: 920 };
      this.objectiveName = 'Northern Range';
      this.state.textContent = 'ACTIVE ACTIVITY';
      this.title.textContent = 'MOUNTAIN OUTLOOK';
      this.detail.textContent = 'Follow the signed foothill trail to the ridge';
      this.onToast?.('Mountain walk started · Northern Range');
    } else if (npc?.name === 'Asha Cole') {
      this.kind = 'airMail';
      this.destination = { x: 0, z: -136 };
      this.objectiveName = 'Ocean Drive';
      this.state.textContent = 'ACTIVE ACTIVITY';
      this.title.textContent = 'COASTAL AIR MAIL';
      this.detail.textContent = 'Climb to 80 m, then fly the lost postbag to Ocean Drive';
      this.onToast?.('Air-mail run started · board the prop plane');
    } else if (npc?.name === 'Nico Flores') {
      this.kind = 'footTrial';
      this.destination = { x: -150, z: 270 };
      this.objectiveName = 'Neon Mile';
      this.state.textContent = 'TRIAL READY';
      this.title.textContent = 'NEON MILE DASH';
      this.detail.textContent = 'Reach Neon Mile on foot as quickly as you can';
      this.onToast?.('Foot trial ready · reach Neon Mile');
    } else if (npc?.name === 'Marta Ibáñez') {
      this.kind = 'carTrial';
      this.destination = { x: 286, z: 620 };
      this.objectiveName = 'Palm Heights';
      this.state.textContent = 'TRIAL READY';
      this.title.textContent = 'PALM HEIGHTS SPRINT';
      this.detail.textContent = 'Drive to Palm Heights · enter a car to start the clock';
      this.onToast?.('Road trial ready · board a car to start');
    } else if (npc?.name === 'Laura Escobar') {
      this.kind = 'boatTrial';
      this.destination = { x: 430, z: -620 };
      this.objectiveName = 'East Channel Buoy';
      this.state.textContent = 'TRIAL READY';
      this.title.textContent = 'EAST CHANNEL CIRCUIT';
      this.detail.textContent = 'Reach the East Channel Buoy by boat';
      this.onToast?.('Boat trial ready · board a boat to start');
    } else return;
    this.started = true;
    this.completed = false;
    this.element.classList.add('show');
  }

  serialize() {
    if (!this.started) return null;
    return {
      kind: this.kind,
      started: this.started,
      completed: this.completed,
      destination: { x: this.destination.x, z: this.destination.z },
      objectiveName: this.objectiveName,
      title: this.title.textContent,
      detail: this.detail.textContent,
      state: this.state.textContent,
      elapsedSeconds: this.elapsedSeconds,
    };
  }

  restore(saved) {
    if (!saved || !saved.started || !saved.destination) return false;
    const kinds = new Set(['coast', 'streetcar', 'lighthouse', 'harbor', 'boatRun', 'range', 'airMail', 'footTrial', 'carTrial', 'boatTrial']);
    if (!kinds.has(saved.kind) || !Number.isFinite(saved.destination.x) || !Number.isFinite(saved.destination.z)) return false;
    this.kind = saved.kind;
    this.started = true;
    this.completed = Boolean(saved.completed);
    this.destination = { x: saved.destination.x, z: saved.destination.z };
    this.objectiveName = typeof saved.objectiveName === 'string' ? saved.objectiveName.slice(0, 80) : '';
    this.title.textContent = typeof saved.title === 'string' ? saved.title.slice(0, 160) : 'SAVED ACTIVITY';
    this.detail.textContent = typeof saved.detail === 'string' ? saved.detail.slice(0, 160) : '';
    this.state.textContent = typeof saved.state === 'string' ? saved.state.slice(0, 160) : this.completed ? 'ACTIVITY COMPLETE' : 'ACTIVE ACTIVITY';
    this.elapsedSeconds = Number.isFinite(saved.elapsedSeconds) ? Math.max(0, Math.min(86400, saved.elapsedSeconds)) : 0;
    this.challengeStarted = false;
    if (this.distance) this.distance.textContent = '';
    this.element.classList.add('show');
    return true;
  }

  update(position, { inBoat = false, inPlane = false, inCar = false, now = performance.now() / 1000 } = {}) {
    if (!this.started || this.completed) return;
    if (this.kind === 'boatRun' && !inBoat) {
      if (this.distance) this.distance.textContent = 'BOAT ROUTE REQUIRED';
      return;
    }
    if (this.kind === 'airMail' && !inPlane) {
      if (this.distance) this.distance.textContent = 'AIRCRAFT REQUIRED';
      return;
    }
    if (this.kind === 'airMail' && position.y < 80) {
      if (this.distance) this.distance.textContent = `CLIMB TO 80 M · NOW ${Math.max(0, Math.floor(position.y))} M`;
      return;
    }
    const challengeModes = { footTrial: !inBoat && !inPlane && !inCar, carTrial: inCar, boatTrial: inBoat };
    const challengeMode = Object.hasOwn(challengeModes, this.kind);
    if (challengeMode && !challengeModes[this.kind]) {
      if (this.distance) this.distance.textContent = this.kind === 'carTrial' ? 'ENTER A CAR TO START' : this.kind === 'boatTrial' ? 'BOARD A BOAT TO START' : 'ON FOOT TRIAL';
      return;
    }
    if (challengeMode && !this.challengeStarted) {
      this.challengeStarted = true;
      this.challengeClockStart = now;
      this.state.textContent = 'TRIAL IN PROGRESS';
    }
    const remaining = Math.hypot(position.x - this.destination.x, position.z - this.destination.z);
    const bearing = (Math.atan2(this.destination.x - position.x, this.destination.z - position.z) * 180 / Math.PI + 360) % 360;
    const elapsed = this.elapsedSeconds + (challengeMode ? Math.max(0, now - this.challengeClockStart) : 0);
    if (challengeMode) {
      this.elapsedSeconds = elapsed;
      this.challengeClockStart = now;
    }
    if (this.distance) this.distance.textContent = challengeMode
      ? `${Math.max(0, Math.round(remaining))} M · ${elapsed.toFixed(1)} S`
      : `WAYPOINT · ${Math.max(0, Math.round(remaining))} M · BRG ${String(Math.round(bearing) % 360).padStart(3, '0')}°`;
    if (remaining > 16) return;
    this.completed = true;
    if (challengeMode) this.elapsedSeconds = elapsed;
    const rewards = { coast: 120, streetcar: 90, lighthouse: 150, harbor: 180, boatRun: 220, range: 130, airMail: 200, footTrial: 100, carTrial: 180, boatTrial: 220 };
    const reward = { kind: this.kind, amount: rewards[this.kind] ?? 100 };
    if (challengeMode) reward.elapsedSeconds = this.elapsedSeconds;
    if (this.distance) this.distance.textContent = '';
    this.state.textContent = 'ACTIVITY COMPLETE';
    if (challengeMode) {
      this.detail.textContent = `Completed in ${this.elapsedSeconds.toFixed(1)} seconds · repeatable trial`;
      this.onToast?.(`${this.title.textContent} · ${this.elapsedSeconds.toFixed(1)} seconds`);
      this.onComplete?.(reward);
      return;
    }
    if (this.kind === 'streetcar') {
      this.title.textContent = 'STREETCAR STOP FOUND';
      this.detail.textContent = 'Neon Mile · Victoria will want to know';
      setTimeout(() => this.onToast?.('Streetcar stop found · Neon Mile'), 650);
    } else if (this.kind === 'lighthouse') {
      this.title.textContent = 'BEACON IN VIEW';
      this.detail.textContent = 'Starfish Key · the harbor light guides you home';
      setTimeout(() => this.onToast?.('Beacon spotted · Starfish Key'), 650);
    } else if (this.kind === 'range') {
      this.title.textContent = 'RIDGELINE REACHED';
      this.detail.textContent = 'Northern Range · the city falls away below';
      setTimeout(() => this.onToast?.('Mountain outlook reached · Northern Range'), 650);
    } else if (this.kind === 'harbor') {
      this.title.textContent = 'HARBOR DELIVERY COMPLETE';
      this.detail.textContent = 'Port Azure · freight slip delivered';
      setTimeout(() => this.onToast?.('Freight delivered · Port Azure'), 650);
    } else if (this.kind === 'boatRun') {
      this.title.textContent = 'CHANNEL RUN COMPLETE';
      this.detail.textContent = 'East Channel · buoy reached by motorboat';
      setTimeout(() => this.onToast?.('Channel buoy reached · Starfish Key'), 650);
    } else if (this.kind === 'airMail') {
      this.title.textContent = 'AIR MAIL DELIVERED';
      this.detail.textContent = 'Ocean Drive · the pier crew has the postbag';
      setTimeout(() => this.onToast?.('Air mail delivered · Ocean Drive'), 650);
    } else {
      this.title.textContent = 'COAST SURVEY COMPLETE';
      this.detail.textContent = 'Palm Heights · return to the city';
      setTimeout(() => this.onToast?.('Coast survey complete · Palm Heights'), 650);
    }
    this.onComplete?.(reward);
  }
}
