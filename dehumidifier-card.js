const VERSION = "0.2.0";

// Siluetă de turn (dezumidificator vertical) mai apropiată de proporțiile
// reale ale unui AlecoAir D14 (308 x 478mm, ~0.64 lățime/înălțime): mâner
// decupat sus, panou cu afișaj, grilă de admisie cu lamele, roți jos și
// sertar de rezervor cu apă vizibilă, nu doar o bară colorată.
function towerSvg(readout, unit, active) {
  const slats = Array.from({ length: 6 }, (_, i) => 96 + i * 12)
    .map((y) => `<rect x="52" y="${y}" width="96" height="5" rx="2.5" class="slat"></rect>`)
    .join("");
  return `<svg viewBox="0 0 200 260" class="appliance">
    <g class="swirl">
      <path d="M62,24 q18,-10 18,8 q0,18 18,8"></path>
      <path d="M120,24 q18,-10 18,8 q0,18 18,8"></path>
    </g>
    <rect x="35" y="20" width="130" height="208" rx="20" class="body"></rect>
    <rect x="78" y="7" width="44" height="15" rx="7.5" class="handlecut"></rect>
    <rect x="53" y="32" width="94" height="42" rx="11" class="panel"></rect>
    <text x="100" y="59" text-anchor="middle" class="readout">${readout}<tspan class="unit"> ${unit}</tspan></text>
    <circle cx="63" cy="82" r="3.4" class="dot"></circle>
    <circle cx="76" cy="82" r="3.4" class="dot"></circle>
    <rect x="52" y="90" width="96" height="82" rx="10" class="grille"></rect>
    ${slats}
    <rect x="44" y="180" width="112" height="42" rx="10" class="tank"></rect>
    <rect x="44" y="${180 + 42 - 42 * 0.4}" width="112" height="${42 * 0.4}" rx="6" class="tankwater"></rect>
    <rect x="90" y="194" width="20" height="6" rx="3" class="tankhandle"></rect>
    <circle cx="58" cy="234" r="8" class="wheel"></circle>
    <circle cx="142" cy="234" r="8" class="wheel"></circle>
  </svg>`;
}

const STATE_LABEL = { on: "Dezumidifică", off: "Oprit" };

class DehumidifierCard extends HTMLElement {
  setConfig(config) {
    if (!config?.entity) throw new Error("Definește entitatea humidifier (dezumidificator)");
    this.config = {
      name: "Dezumidificator",
      room: "",
      accent: "#2fa4a6",
      step: 5,
      fan_speeds: [
        { value: 50, label: "Normal" },
        { value: 100, label: "Turbo" },
      ],
      ...config,
    };
    this.attachShadow({ mode: "open" });
  }

  set hass(hass) { this._hass = hass; this.render(); }
  getCardSize() { return 8; }
  getGridOptions() { return { columns: 12, rows: 10, min_columns: 6, min_rows: 9 }; }

  state() { return this._hass?.states[this.config.entity]; }
  fanState() { return this.config.fan_entity ? this._hass?.states[this.config.fan_entity] : undefined; }

  async setHumidity(delta) {
    const s = this.state();
    if (!s) return;
    const min = Number(s.attributes.min_humidity ?? 25);
    const max = Number(s.attributes.max_humidity ?? 80);
    const next = Math.min(max, Math.max(min, Number(s.attributes.humidity) + delta * this.config.step));
    await this._hass.callService("humidifier", "set_humidity", { entity_id: this.config.entity, humidity: next });
  }
  togglePower() {
    return this._hass.callService("humidifier", "toggle", { entity_id: this.config.entity });
  }
  setFanSpeed(pct) {
    if (!this.config.fan_entity) return;
    return this._hass.callService("fan", "set_percentage", { entity_id: this.config.fan_entity, percentage: pct });
  }
  toggleSwitch(entity_id) {
    return this._hass.callService("switch", "toggle", { entity_id });
  }
  selectOption(entity_id, option) {
    return this._hass.callService("select", "select_option", { entity_id, option });
  }

  render() {
    const s = this.state();
    if (!s || !this.shadowRoot) return;
    const on = s.state === "on";
    const current = Number(s.attributes.current_humidity);
    const target = Number(s.attributes.humidity);
    const min = Number(s.attributes.min_humidity ?? 25);
    const max = Number(s.attributes.max_humidity ?? 80);
    const active = on && Number.isFinite(current) && current > target;
    const ACCENT = this.config.accent;
    const label = STATE_LABEL[s.state] || s.state;
    const readout = Number.isFinite(current) ? Math.round(current) : "--";
    const fan = this.fanState();
    const fanPct = fan ? Number(fan.attributes.percentage) : null;

    this.shadowRoot.innerHTML = `<style>
      :host{display:block;height:100%}ha-card{height:100%;box-sizing:border-box;overflow:hidden;position:relative;padding:20px;border-radius:26px;background:linear-gradient(160deg,var(--ha-card-background,var(--card-background-color)) 30%,color-mix(in srgb,${ACCENT} 12%,var(--ha-card-background,var(--card-background-color))));transition:background .5s ease}
      ha-card:before{content:"";position:absolute;width:280px;height:280px;border-radius:50%;right:-110px;top:-130px;background:${ACCENT};filter:blur(58px);opacity:${active ? ".22" : ".08"};animation:${active ? "breathe 2.4s ease-in-out infinite" : "none"}}@keyframes breathe{50%{transform:scale(1.22);opacity:.32}}
      .head,.title,.status,.trim,.facts,.selects,.switches{display:flex;align-items:center}.head{position:relative;justify-content:space-between}.title{gap:11px}.title ha-icon{--mdc-icon-size:30px;color:${ACCENT}}.title strong{display:block;font-size:18px}.title small{opacity:.62}.status{gap:7px;padding:7px 12px;border-radius:99px;font-weight:700;background:color-mix(in srgb,${ACCENT} 15%,transparent);color:${ACCENT}}.status i{width:9px;height:9px;border-radius:50%;background:currentColor;animation:${active ? "pulse 1.5s infinite" : "none"}}@keyframes pulse{70%{box-shadow:0 0 0 10px transparent}0%{box-shadow:0 0 0 0 currentColor}}
      .appliance-wrap{margin:8px auto 4px;max-width:130px}.appliance{width:100%;height:auto;display:block;overflow:visible}
      .appliance .body{fill:color-mix(in srgb,var(--card-background-color) 92%,white 8%);stroke:color-mix(in srgb,var(--secondary-text-color) 24%,transparent);stroke-width:2}
      .appliance .handlecut{fill:color-mix(in srgb,var(--secondary-text-color) 20%,transparent);stroke:color-mix(in srgb,var(--secondary-text-color) 30%,transparent);stroke-width:1.5}
      .appliance .panel{fill:#17181c}
      .appliance .dot{fill:color-mix(in srgb,var(--secondary-text-color) 55%,transparent)}
      .appliance .grille{fill:color-mix(in srgb,var(--secondary-text-color) 8%,transparent);stroke:color-mix(in srgb,var(--secondary-text-color) 20%,transparent);stroke-width:1.5}
      .appliance .slat{fill:color-mix(in srgb,var(--secondary-text-color) 32%,transparent)}
      .appliance .tank{fill:color-mix(in srgb,var(--card-background-color) 88%,var(--secondary-text-color) 12%);stroke:color-mix(in srgb,var(--secondary-text-color) 26%,transparent);stroke-width:1.5}
      .appliance .tankwater{fill:${ACCENT};opacity:.5}
      .appliance .tankhandle{fill:color-mix(in srgb,var(--secondary-text-color) 35%,transparent)}
      .appliance .wheel{fill:color-mix(in srgb,var(--secondary-text-color) 45%,transparent)}
      .appliance .readout{font:700 22px/1 ui-monospace,'DejaVu Sans Mono',monospace;fill:${ACCENT};filter:drop-shadow(0 0 5px color-mix(in srgb,${ACCENT} 65%,transparent))}
      .appliance .readout .unit{font-size:12px;fill:color-mix(in srgb,${ACCENT} 65%,white 15%)}
      .appliance .swirl path{fill:none;stroke:${ACCENT};stroke-width:3;stroke-linecap:round;opacity:${active ? ".55" : "0"};transition:opacity .4s;animation:${active ? "drift 2.2s ease-in-out infinite" : "none"}}
      @keyframes drift{0%,100%{transform:translateY(0)}50%{transform:translateY(4px)}}
      .trim{justify-content:center;gap:14px;margin:6px 0 10px}.trim .ctl{border:0;width:38px;height:38px;border-radius:50%;background:var(--card-background-color);color:var(--primary-text-color);font-size:19px;cursor:pointer;transition:.2s;box-shadow:0 2px 6px rgba(0,0,0,.14),0 0 0 1px color-mix(in srgb,var(--secondary-text-color) 14%,transparent) inset}.trim .ctl:active{transform:scale(.9)}.trim .trimlabel{font-size:12px;opacity:.7;min-width:110px;text-align:center}
      .facts{justify-content:center;gap:26px;margin:4px 0 12px}.fact{text-align:center}.fact b{display:block;font-size:15px}.fact span{font-size:11px;opacity:.62}
      .selects{gap:8px;flex-wrap:wrap;margin-bottom:10px}.selects label{display:flex;flex-direction:column;gap:3px;font-size:10px;opacity:.62;flex:1;min-width:110px}select{font:inherit;font-size:13px;padding:7px 8px;border-radius:10px;border:1px solid color-mix(in srgb,var(--secondary-text-color) 22%,transparent);background:var(--card-background-color);color:var(--primary-text-color)}
      .switches{gap:8px;flex-wrap:wrap;margin-bottom:10px}.chip{display:flex;align-items:center;gap:6px;padding:6px 12px;border-radius:99px;border:0;font-size:12px;font-weight:600;cursor:pointer;background:color-mix(in srgb,var(--secondary-text-color) 9%,transparent);color:var(--primary-text-color)}.chip.on{background:${ACCENT};color:#fff}
      .actions{display:grid;grid-template-columns:repeat(${this.config.fan_speeds.length + 1},1fr);gap:9px}.act{border:0;border-radius:14px;padding:10px 6px;background:color-mix(in srgb,var(--secondary-text-color) 9%,transparent);color:var(--primary-text-color);font-weight:700;cursor:pointer;font-size:13px}.act.primary{color:#fff;background:${ACCENT}}.act ha-icon{--mdc-icon-size:16px;vertical-align:middle;margin-right:4px}
    </style><ha-card>
      <div class="head"><div class="title"><ha-icon icon="mdi:air-humidifier"></ha-icon><div><strong>${this.config.name}</strong><small>${this.config.room}</small></div></div><div class="status"><i></i>${label}</div></div>
      <div class="appliance-wrap">${towerSvg(readout, "%", active)}</div>
      <div class="trim"><button class="ctl minus">−</button><span class="trimlabel">țintă ${Number.isFinite(target) ? target : "--"}%</span><button class="ctl plus">+</button></div>
      <div class="facts">
        <div class="fact"><b>${Number.isFinite(current) ? current.toFixed(0) : "--"}%</b><span>Umiditate cameră</span></div>
        ${fan ? `<div class="fact"><b>${fan.state === 'on' ? (fanPct >= 100 ? 'Turbo' : 'Normal') : 'Oprit'}</b><span>Ventilator</span></div>` : ""}
      </div>
      <div class="selects">${(this.config.countdown_entity && this._hass.states[this.config.countdown_entity]) ? (() => {
        const es = this._hass.states[this.config.countdown_entity];
        const opts = (es.attributes.options || []).map((o) => `<option value="${o}" ${o === es.state ? "selected" : ""}>${o}</option>`).join("");
        return `<label>Oprire automată<select class="countdown">${opts}</select></label>`;
      })() : ""}</div>
      <div class="switches">
        ${(this.config.ionizer_entity && this._hass.states[this.config.ionizer_entity]) ? `<button class="chip ${this._hass.states[this.config.ionizer_entity].state === 'on' ? 'on' : ''}" data-sw="${this.config.ionizer_entity}">Ionizator</button>` : ""}
        ${(this.config.child_lock_entity && this._hass.states[this.config.child_lock_entity]) ? `<button class="chip ${this._hass.states[this.config.child_lock_entity].state === 'on' ? 'on' : ''}" data-sw="${this.config.child_lock_entity}">Blocare copii</button>` : ""}
      </div>
      <div class="actions">
        ${this.config.fan_speeds.map((f) => `<button class="act ${fan && fan.state === 'on' && fanPct === f.value ? 'primary' : ''}" data-fan="${f.value}">${f.label}</button>`).join("")}
        <button class="act ${on ? 'primary' : ''}" data-power="1"><ha-icon icon="mdi:power"></ha-icon>${on ? 'Oprit' : 'Pornit'}</button>
      </div>
    </ha-card>`;

    this.shadowRoot.querySelector(".minus").onclick = () => this.setHumidity(-1);
    this.shadowRoot.querySelector(".plus").onclick = () => this.setHumidity(1);
    const countdownSel = this.shadowRoot.querySelector(".countdown");
    if (countdownSel) countdownSel.onchange = () => this.selectOption(this.config.countdown_entity, countdownSel.value);
    this.shadowRoot.querySelectorAll("[data-sw]").forEach((el) => {
      el.onclick = () => this.toggleSwitch(el.dataset.sw);
    });
    this.shadowRoot.querySelectorAll("[data-fan]").forEach((el) => {
      el.onclick = () => this.setFanSpeed(Number(el.dataset.fan));
    });
    this.shadowRoot.querySelector("[data-power]").onclick = () => this.togglePower();
  }
}

customElements.define("dehumidifier-card", DehumidifierCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: "dehumidifier-card", name: "Dehumidifier Card", description: "Card animat pentru dezumidificatoare, cu siluetă de turn și rezervor de apă" });
console.info(`%c DEHUMIDIFIER-CARD %c v${VERSION} `, "color:white;background:#2fa4a6;font-weight:700", "color:#2fa4a6;background:white");
