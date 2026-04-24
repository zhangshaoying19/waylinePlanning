/**
 * 航线编辑面板组件
 * 包含航线参数设置、统计信息显示
 */

class WaylinePanel {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId);
    this.options = options;
    
    this.state = {
      waylineName: options.waylineName || '新建航线',
      deviceModel: options.deviceModel || '无人机型号',
      statistics: {
        area: 0,
        length: 0,
        duration: 0
      },
      flightParams: {
        altitudeMode: 'relative_terrain',
        altitude: 60,
        terrainFollow: false,
        climbMode: 'vertical',
        climbHeight: 20,
        speed: 10,
        headingAngle: 0,
        gimbalPitch: -45,
        finishAction: 'auto_return'
      },
      expandedSections: {
        flightParams: true,
        advanced: false
      }
    };
    
    this.callbacks = {};
    this.init();
  }
  
  init() {
    this.render();
    this.bindEvents();
  }
  
  render() {
    this.container.innerHTML = `
      <div class="wayline-panel">
        ${this.renderHeader()}
        ${this.renderStatistics()}
        ${this.renderFlightParamsSection()}
        ${this.renderActions()}
      </div>
    `;
    
    this.applyStyles();
  }
  
  renderHeader() {
    return `
      <div class="panel-header">
        <div class="wayline-info">
          <input type="text" class="wayline-name-input" value="${this.state.waylineName}" placeholder="航线名称">
          <div class="device-model">
            <span class="device-icon">✈️</span>
            <span>${this.state.deviceModel}</span>
          </div>
        </div>
      </div>
    `;
  }
  
  renderStatistics() {
    const { area, length, duration } = this.state.statistics;
    const formatDuration = (seconds) => {
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins}m ${secs}s`;
    };
    
    return `
      <div class="statistics-section">
        <div class="stat-card">
          <div class="stat-icon">🗺️</div>
          <div class="stat-value">${area > 0 ? area.toFixed(2) : '--'}</div>
          <div class="stat-unit">m²</div>
          <div class="stat-label">面积</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">📏</div>
          <div class="stat-value">${length > 0 ? length.toFixed(1) : '--'}</div>
          <div class="stat-unit">m</div>
          <div class="stat-label">长度</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">⏱️</div>
          <div class="stat-value">${duration > 0 ? formatDuration(duration) : '--'}</div>
          <div class="stat-label">预计时间</div>
        </div>
      </div>
    `;
  }
  
  renderFlightParamsSection() {
    const { flightParams, expandedSections } = this.state;
    const params = flightParams;
    
    return `
      <div class="section flight-params-section">
        <div class="section-header" data-section="flightParams">
          <span class="section-icon">📐</span>
          <span class="section-title">航线参数</span>
          <span class="expand-icon">${expandedSections.flightParams ? '▼' : '▶'}</span>
        </div>
        
        ${expandedSections.flightParams ? `
          <div class="section-content">
            <div class="form-group">
              <label>航点高度模式</label>
              <div class="mode-buttons">
                ${[
                  { value: 'absolute', label: '海拔高度' },
                  { value: 'relative_takeoff', label: '相对起飞点' },
                  { value: 'relative_terrain', label: '相对地形' }
                ].map(mode => `
                  <button class="mode-btn ${params.altitudeMode === mode.value ? 'active' : ''}" data-mode="${mode.value}">
                    ${mode.label}
                  </button>
                `).join('')}
              </div>
            </div>
            
            <div class="form-group">
              <label>飞行高度: <span class="altitude-value">${params.altitude}m</span></label>
              <div class="altitude-control">
                ${[-100, -10].map(val => `
                  <button class="adjust-btn" data-value="${val}">${val}</button>
                `).join('')}
                <input type="range" class="altitude-slider" min="-100" max="100" value="${params.altitude}">
                ${[10, 100].map(val => `
                  <button class="adjust-btn" data-value="${val}">+${val}</button>
                `).join('')}
              </div>
            </div>
            
            <div class="form-group">
              <label class="checkbox-label">
                <input type="checkbox" class="terrain-follow-checkbox" ${params.terrainFollow ? 'checked' : ''}>
                <span>实时仿地</span>
              </label>
            </div>
            
            <div class="form-group">
              <label>爬升方式</label>
              <div class="climb-buttons">
                <button class="climb-btn ${params.climbMode === 'vertical' ? 'active' : ''}" data-mode="vertical">垂直爬升</button>
                <button class="climb-btn ${params.climbMode === 'tilted' ? 'active' : ''}" data-mode="tilted">倾斜爬升</button>
              </div>
            </div>
            
            <div class="form-group">
              <label>爬升高度: <span class="climb-height-value">${params.climbHeight}m</span></label>
              <div class="climb-height-control">
                ${[-100, -10].map(val => `
                  <button class="adjust-btn" data-value="${val}">${val}</button>
                `).join('')}
                <input type="number" class="climb-height-input" value="${params.climbHeight}" min="-100" max="100">
                ${[10, 100].map(val => `
                  <button class="adjust-btn" data-value="${val}">+${val}</button>
                `).join('')}
              </div>
            </div>
            
            <div class="form-group">
              <label>全局航线速度: <span class="speed-value">${params.speed}m/s</span></label>
              <div class="speed-control">
                <button class="adjust-btn speed-decrease">−</button>
                <input type="range" class="speed-slider" min="1" max="15" step="0.1" value="${params.speed}">
                <button class="adjust-btn speed-increase">+</button>
              </div>
            </div>
            
            <div class="form-group">
              <label>主航线角度: <span class="heading-value">${params.headingAngle}°</span></label>
              <div class="heading-control">
                <button class="adjust-btn heading-decrease">←</button>
                <input type="range" class="heading-slider" min="0" max="360" value="${params.headingAngle}">
                <button class="adjust-btn heading-increase">→</button>
              </div>
            </div>
            
            <div class="form-group">
              <label>云台俯仰角度: <span class="gimbal-value">${params.gimbalPitch}°</span></label>
              <input type="range" class="gimbal-slider" min="-90" max="0" value="${params.gimbalPitch}">
            </div>
            
            <div class="form-group">
              <label>完成动作</label>
              <select class="finish-action-select">
                <option value="auto_return" ${params.finishAction === 'auto_return' ? 'selected' : ''}>自动返航</option>
                <option value="hover" ${params.finishAction === 'hover' ? 'selected' : ''}>悬停</option>
                <option value="land" ${params.finishAction === 'land' ? 'selected' : ''}>原地降落</option>
                <option value="continue" ${params.finishAction === 'continue' ? 'selected' : ''}>继续执行</option>
              </select>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }
  
  renderActions() {
    return `
      <div class="panel-actions">
        <button class="btn btn-primary save-btn">💾 保存航线</button>
        <button class="btn btn-secondary clear-btn">🗑️ 清除</button>
      </div>
    `;
  }
  
  bindEvents() {
    // 航线名称输入
    this.container.querySelector('.wayline-name-input')?.addEventListener('change', (e) => {
      this.state.waylineName = e.target.value;
      this.emit('nameChange', e.target.value);
    });
    
    // 折叠/展开面板
    this.container.querySelectorAll('.section-header').forEach(header => {
      header.addEventListener('click', (e) => {
        if (e.target.closest('.switch') || e.target.closest('input')) return;
        
        const section = header.dataset.section;
        this.state.expandedSections[section] = !this.state.expandedSections[section];
        this.render();
        this.bindEvents();
      });
    });
    
    // 高度模式选择
    this.container.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.state.flightParams.altitudeMode = btn.dataset.mode;
        this.render();
        this.bindEvents();
        this.emit('flightParamsChange', this.state.flightParams);
      });
    });
    
    // 高度滑块
    this.container.querySelector('.altitude-slider')?.addEventListener('input', (e) => {
      this.state.flightParams.altitude = parseInt(e.target.value);
      this.container.querySelector('.altitude-value').textContent = e.target.value + 'm';
      this.emit('flightParamsChange', this.state.flightParams);
    });
    
    // 速度控制
    this.container.querySelector('.speed-slider')?.addEventListener('input', (e) => {
      this.state.flightParams.speed = parseFloat(e.target.value);
      this.container.querySelector('.speed-value').textContent = e.target.value + 'm/s';
      this.emit('flightParamsChange', this.state.flightParams);
    });
    
    // 航线角度
    this.container.querySelector('.heading-slider')?.addEventListener('input', (e) => {
      this.state.flightParams.headingAngle = parseInt(e.target.value);
      this.container.querySelector('.heading-value').textContent = e.target.value + '°';
      this.emit('headingChange', this.state.flightParams.headingAngle);
    });
    
    // 云台俯仰角度
    this.container.querySelector('.gimbal-slider')?.addEventListener('input', (e) => {
      this.state.flightParams.gimbalPitch = parseInt(e.target.value);
      this.container.querySelector('.gimbal-value').textContent = e.target.value + '°';
      this.emit('flightParamsChange', this.state.flightParams);
    });
    
    // 完成动作选择
    this.container.querySelector('.finish-action-select')?.addEventListener('change', (e) => {
      this.state.flightParams.finishAction = e.target.value;
      this.emit('flightParamsChange', this.state.flightParams);
    });
    
    // 爬升方式选择
    this.container.querySelectorAll('.climb-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.state.flightParams.climbMode = btn.dataset.mode;
        this.render();
        this.bindEvents();
        this.emit('flightParamsChange', this.state.flightParams);
      });
    });
    
    // 爬升高度输入
    this.container.querySelector('.climb-height-input')?.addEventListener('change', (e) => {
      this.state.flightParams.climbHeight = parseInt(e.target.value);
      this.render();
      this.bindEvents();
      this.emit('flightParamsChange', this.state.flightParams);
    });
    
    // 仿地飞行开关
    this.container.querySelector('.terrain-follow-checkbox')?.addEventListener('change', (e) => {
      this.state.flightParams.terrainFollow = e.target.checked;
      this.emit('flightParamsChange', this.state.flightParams);
    });
    
    // 保存按钮
    this.container.querySelector('.save-btn')?.addEventListener('click', () => {
      this.emit('save', this.getData());
    });
    
    // 清除按钮
    this.container.querySelector('.clear-btn')?.addEventListener('click', () => {
      this.emit('clear');
    });
  }
  
  updateStatistics(statistics) {
    this.state.statistics = { ...this.state.statistics, ...statistics };
    this.render();
    this.bindEvents();
  }
  
  getData() {
    return {
      name: this.state.waylineName,
      deviceModel: this.state.deviceModel,
      statistics: this.state.statistics,
      flightParams: this.state.flightParams
    };
  }
  
  on(event, callback) {
    this.callbacks[event] = callback;
  }
  
  emit(event, data) {
    if (this.callbacks[event]) {
      this.callbacks[event](data);
    }
  }
  
  applyStyles() {
    const styleId = 'wayline-panel-styles';
    if (document.getElementById(styleId)) return;
    
    const styles = document.createElement('style');
    styles.id = styleId;
    styles.textContent = `
      .wayline-panel {
        background: #1a1a1a;
        color: #fff;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        height: 100%;
        overflow-y: auto;
      }
      
      .panel-header {
        padding: 16px;
        border-bottom: 1px solid #333;
      }
      
      .wayline-name-input {
        width: 100%;
        background: #2a2a2a;
        border: 1px solid #444;
        color: #fff;
        padding: 8px 12px;
        border-radius: 4px;
        font-size: 16px;
        margin-bottom: 8px;
      }
      
      .device-model {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #aaa;
        font-size: 13px;
      }
      
      .statistics-section {
        display: flex;
        padding: 16px;
        gap: 12px;
        border-bottom: 1px solid #333;
      }
      
      .stat-card {
        flex: 1;
        background: #252525;
        padding: 12px;
        border-radius: 8px;
        text-align: center;
      }
      
      .stat-icon {
        font-size: 20px;
        margin-bottom: 4px;
      }
      
      .stat-value {
        font-size: 18px;
        font-weight: 600;
        color: #1890ff;
      }
      
      .stat-unit {
        font-size: 11px;
        color: #888;
      }
      
      .stat-label {
        font-size: 12px;
        color: #888;
        margin-top: 4px;
      }
      
      .section {
        border-bottom: 1px solid #333;
      }
      
      .section-header {
        display: flex;
        align-items: center;
        padding: 12px 16px;
        cursor: pointer;
        user-select: none;
      }
      
      .section-header:hover {
        background: #252525;
      }
      
      .section-icon {
        margin-right: 8px;
      }
      
      .section-title {
        flex: 1;
        font-weight: 500;
      }
      
      .expand-icon {
        margin-left: 8px;
        color: #888;
      }
      
      .section-content {
        padding: 0 16px 16px;
      }
      
      .form-group {
        margin-bottom: 16px;
      }
      
      .form-group label {
        display: block;
        margin-bottom: 8px;
        color: #ccc;
        font-size: 13px;
      }
      
      select, input[type="text"], input[type="number"] {
        width: 100%;
        background: #2a2a2a;
        border: 1px solid #444;
        color: #fff;
        padding: 8px 12px;
        border-radius: 4px;
        font-size: 14px;
      }
      
      input[type="range"] {
        width: 100%;
        margin: 8px 0;
      }
      
      .mode-buttons, .climb-buttons {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      
      .mode-btn, .climb-btn {
        flex: 1;
        min-width: 60px;
        padding: 10px;
        background: #2a2a2a;
        border: 1px solid #444;
        color: #ccc;
        border-radius: 4px;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
      }
      
      .mode-btn.active, .climb-btn.active {
        background: #1890ff;
        border-color: #1890ff;
        color: #fff;
      }
      
      .checkbox-label {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
      }
      
      .checkbox-label input[type="checkbox"] {
        width: auto;
      }
      
      .altitude-control, .climb-height-control, .speed-control, .heading-control {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      
      .adjust-btn {
        padding: 6px 10px;
        background: #2a2a2a;
        border: 1px solid #444;
        color: #ccc;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
      }
      
      .adjust-btn:hover {
        background: #3a3a3a;
      }
      
      .panel-actions {
        padding: 16px;
        display: flex;
        gap: 12px;
      }
      
      .btn {
        flex: 1;
        padding: 12px;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
      }
      
      .btn-primary {
        background: #1890ff;
        color: #fff;
      }
      
      .btn-primary:hover {
        background: #40a9ff;
      }
      
      .btn-secondary {
        background: #2a2a2a;
        color: #ccc;
        border: 1px solid #444;
      }
      
      .btn-secondary:hover {
        background: #3a3a3a;
      }
    `;
    document.head.appendChild(styles);
  }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = WaylinePanel;
}
