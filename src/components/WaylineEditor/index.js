/**
 * 航线编辑器主组件
 * 整合地图、面板、工具栏等所有功能
 */

class WaylineEditor {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId);
    this.options = {
      center: [116.397428, 39.90923],
      zoom: 15,
      ...options
    };
    
    this.mapViewer = null;
    this.waylinePanel = null;
    this.toolbar = null;
    
    this.state = {
      isDrawing: false,
      isEditing: false,
      currentWayline: null
    };
    
    this.init();
  }
  
  init() {
    this.renderLayout();
    this.initComponents();
    this.bindEvents();
  }
  
  renderLayout() {
    this.container.innerHTML = `
      <div class="wayline-editor">
        <!-- 顶部工具栏 -->
        <div class="editor-toolbar">
          <div class="toolbar-left">
            <button class="toolbar-btn draw-btn" title="绘制测区">
              <span class="icon">✏️</span>
              <span>绘制测区</span>
            </button>
            <button class="toolbar-btn edit-btn" title="编辑测区" disabled>
              <span class="icon">✋</span>
              <span>编辑</span>
            </button>
            <button class="toolbar-btn clear-btn" title="清除">
              <span class="icon">🗑️</span>
              <span>清除</span>
            </button>
          </div>
          <div class="toolbar-center">
            <span class="editor-title">航线编辑器</span>
          </div>
          <div class="toolbar-right">
            <button class="toolbar-btn view-2d-btn active" title="2D视图">
              <span>2D</span>
            </button>
            <button class="toolbar-btn view-3d-btn" title="3D视图">
              <span>3D</span>
            </button>
            <button class="toolbar-btn fullscreen-btn" title="全屏">
              <span class="icon">⛶</span>
            </button>
          </div>
        </div>
        
        <!-- 主内容区 -->
        <div class="editor-main">
          <!-- 左侧面板 -->
          <div class="editor-sidebar">
            <div id="wayline-panel"></div>
          </div>
          
          <!-- 地图区域 -->
          <div class="editor-map-container">
            <div id="map-viewer"></div>
            
            <!-- 地图工具栏 -->
            <div class="map-toolbar">
              <button class="map-tool-btn zoom-in" title="放大">+</button>
              <button class="map-tool-btn zoom-out" title="缩小">−</button>
              <button class="map-tool-btn reset-view" title="重置视图">⌂</button>
              <button class="map-tool-btn measure" title="测量">📏</button>
            </div>
            
            <!-- 地图状态栏 -->
            <div class="map-statusbar">
              <span class="status-item zoom-level">缩放: 15</span>
              <span class="status-item coordinates">116.3974°E, 39.9092°N</span>
              <span class="status-item altitude">海拔: 50m</span>
            </div>
            
            <!-- 操作提示 -->
            <div class="map-hint">
              <div class="hint-content">
                <span class="hint-icon">💡</span>
                <span class="hint-text">点击地图开始绘制测区，右键完成绘制</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    
    this.applyStyles();
  }
  
  initComponents() {
    // 初始化地图查看器
    this.mapViewer = new MapViewer('map-viewer', {
      center: this.options.center,
      zoom: this.options.zoom,
      headingAngle: 0,
      altitude: 60,
      speed: 10,
      spacing: 50
    });
    
    // 初始化航线面板
    this.waylinePanel = new WaylinePanel('wayline-panel', {
      waylineName: '新建巡逻航线',
      deviceModel: 'Matrice 4D'
    });
    
    // 绑定地图事件
    this.mapViewer.on('drawComplete', (polygon) => {
      this.handleDrawComplete(polygon);
    });
    
    this.mapViewer.on('areaChange', (polygon) => {
      this.handleAreaChange(polygon);
    });
    
    this.mapViewer.on('waypointUpdate', (waypoints) => {
      this.handleWaypointUpdate(waypoints);
    });
    
    this.mapViewer.on('mousemove', (coords) => {
      this.updateCoordinates(coords);
    });
    
    // 绑定面板事件
    this.waylinePanel.on('flightParamsChange', (params) => {
      this.handleFlightParamsChange(params);
    });
    
    this.waylinePanel.on('headingChange', (angle) => {
      this.handleHeadingChange(angle);
    });
    
    this.waylinePanel.on('save', (data) => {
      this.handleSave(data);
    });
    
    this.waylinePanel.on('clear', () => {
      this.handleClear();
    });
  }
  
  bindEvents() {
    // 绘制按钮
    this.container.querySelector('.draw-btn').addEventListener('click', () => {
      this.startDrawing();
    });
    
    // 编辑按钮
    this.container.querySelector('.edit-btn').addEventListener('click', () => {
      this.toggleEditMode();
    });
    
    // 清除按钮
    this.container.querySelector('.clear-btn').addEventListener('click', () => {
      this.handleClear();
    });
    
    // 2D/3D切换
    this.container.querySelector('.view-2d-btn').addEventListener('click', () => {
      this.switchViewMode('2d');
    });
    
    this.container.querySelector('.view-3d-btn').addEventListener('click', () => {
      this.switchViewMode('3d');
    });
    
    // 全屏按钮
    this.container.querySelector('.fullscreen-btn').addEventListener('click', () => {
      this.toggleFullscreen();
    });
    
    // 地图工具栏
    this.container.querySelector('.zoom-in').addEventListener('click', () => {
      this.mapViewer.viewer.camera.zoomIn();
    });
    
    this.container.querySelector('.zoom-out').addEventListener('click', () => {
      this.mapViewer.viewer.camera.zoomOut();
    });
    
    this.container.querySelector('.reset-view').addEventListener('click', () => {
      this.resetView();
    });
    
    // 键盘快捷键
    document.addEventListener('keydown', (e) => {
      this.handleKeyDown(e);
    });
  }
  
  startDrawing() {
    this.state.isDrawing = true;
    this.state.isEditing = false;
    
    // 更新UI状态
    this.updateToolbarState();
    
    // 显示提示
    this.showHint('点击地图添加顶点，右键完成绘制');
    
    // 开始地图绘制
    this.mapViewer.startDrawing();
  }
  
  toggleEditMode() {
    this.state.isEditing = !this.state.isEditing;
    this.updateToolbarState();
    
    if (this.state.isEditing) {
      this.mapViewer.startEditing();
      this.showHint('拖拽顶点编辑测区形状');
    } else {
      this.mapViewer.stop();
      this.hideHint();
    }
  }
  
  handleDrawComplete(polygon) {
    this.state.isDrawing = false;
    this.state.isEditing = true;
    
    this.updateToolbarState();
    this.showHint('测区绘制完成，可以拖拽顶点进行编辑');
    
    // 更新统计信息
    this.updateStatistics();
  }
  
  handleAreaChange(polygon) {
    // 测区发生变化时重新计算统计
    this.updateStatistics();
  }
  
  handleWaypointUpdate(waypoints) {
    // 航点更新时的处理
    console.log('航点已更新:', waypoints.length, '个');
  }
  
  handleFlightParamsChange(params) {
    // 更新地图上的航线预览
    if (this.mapViewer.state.polygon) {
      this.mapViewer.options.altitude = params.altitude;
      this.mapViewer.options.speed = params.speed;
      this.mapViewer.options.gimbalPitch = params.gimbalPitch;
      this.mapViewer.generateWayline();
      this.updateStatistics();
    }
  }
  
  handleHeadingChange(angle) {
    // 更新航线角度
    this.mapViewer.options.headingAngle = angle;
    if (this.mapViewer.state.polygon) {
      this.mapViewer.generateWayline();
    }
  }
  
  updateStatistics() {
    const stats = this.mapViewer.getStatistics();
    this.waylinePanel.updateStatistics({
      area: stats.area,
      length: stats.length,
      duration: stats.duration
    });
  }
  
  updateCoordinates(coords) {
    const coordText = `${coords.longitude.toFixed(4)}°E, ${coords.latitude.toFixed(4)}°N`;
    this.container.querySelector('.coordinates').textContent = coordText;
  }
  
  updateToolbarState() {
    const drawBtn = this.container.querySelector('.draw-btn');
    const editBtn = this.container.querySelector('.edit-btn');
    
    drawBtn.classList.toggle('active', this.state.isDrawing);
    editBtn.classList.toggle('active', this.state.isEditing);
    editBtn.disabled = !this.mapViewer.state.polygon;
  }
  
  showHint(text) {
    const hintEl = this.container.querySelector('.hint-text');
    hintEl.textContent = text;
    this.container.querySelector('.map-hint').classList.add('show');
  }
  
  hideHint() {
    this.container.querySelector('.map-hint').classList.remove('show');
  }
  
  switchViewMode(mode) {
    const btn2d = this.container.querySelector('.view-2d-btn');
    const btn3d = this.container.querySelector('.view-3d-btn');
    
    if (mode === '2d') {
      btn2d.classList.add('active');
      btn3d.classList.remove('active');
      this.mapViewer.viewer.scene.mode = Cesium.SceneMode.SCENE2D;
    } else {
      btn2d.classList.remove('active');
      btn3d.classList.add('active');
      this.mapViewer.viewer.scene.mode = Cesium.SceneMode.SCENE3D;
    }
  }
  
  resetView() {
    this.mapViewer.viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(
        this.options.center[0],
        this.options.center[1],
        1000
      ),
      orientation: {
        heading: Cesium.Math.toRadians(0),
        pitch: Cesium.Math.toRadians(-90),
        roll: 0
      }
    });
  }
  
  toggleFullscreen() {
    if (!document.fullscreenElement) {
      this.container.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }
  
  handleKeyDown(e) {
    switch (e.key) {
      case 'Escape':
        if (this.state.isDrawing) {
          this.mapViewer.stop();
          this.state.isDrawing = false;
          this.updateToolbarState();
        }
        break;
      case 'Delete':
        if (this.state.isEditing) {
          // 删除选中顶点（需要实现）
        }
        break;
      case 's':
        if (e.ctrlKey) {
          e.preventDefault();
          this.handleSave(this.waylinePanel.getData());
        }
        break;
    }
  }
  
  handleSave(data) {
    const waylineData = {
      ...data,
      polygon: this.mapViewer.state.polygon,
      waypoints: this.mapViewer.state.waypoints,
      createdAt: new Date().toISOString()
    };
    
    console.log('保存航线:', waylineData);
    
    // 触发保存事件
    if (this.options.onSave) {
      this.options.onSave(waylineData);
    }
    
    // 显示保存成功提示
    this.showNotification('航线保存成功', 'success');
  }
  
  handleClear() {
    if (confirm('确定要清除当前测区和航线吗？')) {
      this.mapViewer.clearAll();
      this.state.isDrawing = false;
      this.state.isEditing = false;
      this.updateToolbarState();
      this.waylinePanel.updateStatistics({ area: 0, length: 0, duration: 0 });
      this.hideHint();
    }
  }
  
  showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.classList.add('show');
    }, 10);
    
    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }
  
  applyStyles() {
    const styleId = 'wayline-editor-styles';
    if (document.getElementById(styleId)) return;
    
    const styles = document.createElement('style');
    styles.id = styleId;
    styles.textContent = `
      .wayline-editor {
        display: flex;
        flex-direction: column;
        height: 100vh;
        background: #0a0a0a;
        color: #fff;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }
      
      /* 工具栏 */
      .editor-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 16px;
        background: #1a1a1a;
        border-bottom: 1px solid #333;
        height: 48px;
      }
      
      .toolbar-left, .toolbar-right {
        display: flex;
        gap: 8px;
      }
      
      .toolbar-btn {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 12px;
        background: #2a2a2a;
        border: 1px solid #444;
        color: #ccc;
        border-radius: 4px;
        cursor: pointer;
        font-size: 13px;
        transition: all 0.2s;
      }
      
      .toolbar-btn:hover:not(:disabled) {
        background: #3a3a3a;
        border-color: #555;
      }
      
      .toolbar-btn.active {
        background: #1890ff;
        border-color: #1890ff;
        color: #fff;
      }
      
      .toolbar-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      
      .toolbar-btn .icon {
        font-size: 14px;
      }
      
      .editor-title {
        font-size: 16px;
        font-weight: 500;
      }
      
      /* 主内容区 */
      .editor-main {
        display: flex;
        flex: 1;
        overflow: hidden;
      }
      
      /* 侧边栏 */
      .editor-sidebar {
        width: 360px;
        min-width: 360px;
        background: #1a1a1a;
        border-right: 1px solid #333;
        overflow-y: auto;
      }
      
      /* 地图容器 */
      .editor-map-container {
        flex: 1;
        position: relative;
        overflow: hidden;
      }
      
      #map-viewer {
        width: 100%;
        height: 100%;
      }
      
      /* 地图工具栏 */
      .map-toolbar {
        position: absolute;
        right: 16px;
        top: 16px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      
      .map-tool-btn {
        width: 36px;
        height: 36px;
        background: rgba(26, 26, 26, 0.9);
        border: 1px solid #444;
        color: #ccc;
        border-radius: 4px;
        cursor: pointer;
        font-size: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
      }
      
      .map-tool-btn:hover {
        background: #3a3a3a;
      }
      
      /* 状态栏 */
      .map-statusbar {
        position: absolute;
        left: 16px;
        bottom: 16px;
        display: flex;
        gap: 16px;
        padding: 8px 16px;
        background: rgba(26, 26, 26, 0.9);
        border-radius: 4px;
        font-size: 12px;
        color: #aaa;
      }
      
      .status-item {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      
      /* 操作提示 */
      .map-hint {
        position: absolute;
        left: 50%;
        bottom: 60px;
        transform: translateX(-50%);
        opacity: 0;
        transition: opacity 0.3s;
        pointer-events: none;
      }
      
      .map-hint.show {
        opacity: 1;
      }
      
      .hint-content {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 16px;
        background: rgba(24, 144, 255, 0.9);
        border-radius: 4px;
        font-size: 13px;
      }
      
      .hint-icon {
        font-size: 14px;
      }
      
      /* 通知 */
      .notification {
        position: fixed;
        top: 60px;
        right: 20px;
        padding: 12px 20px;
        background: #2a2a2a;
        border: 1px solid #444;
        border-radius: 4px;
        color: #fff;
        font-size: 14px;
        transform: translateX(120%);
        transition: transform 0.3s;
        z-index: 1000;
      }
      
      .notification.show {
        transform: translateX(0);
      }
      
      .notification.success {
        border-color: #52c41a;
        background: rgba(82, 196, 26, 0.1);
      }
      
      .notification.error {
        border-color: #ff4d4f;
        background: rgba(255, 77, 79, 0.1);
      }
      
      /* 滚动条 */
      .editor-sidebar::-webkit-scrollbar {
        width: 6px;
      }
      
      .editor-sidebar::-webkit-scrollbar-track {
        background: #1a1a1a;
      }
      
      .editor-sidebar::-webkit-scrollbar-thumb {
        background: #444;
        border-radius: 3px;
      }
      
      .editor-sidebar::-webkit-scrollbar-thumb:hover {
        background: #555;
      }
    `;
    document.head.appendChild(styles);
  }
  
  // 公共API
  getWaylineData() {
    return {
      ...this.waylinePanel.getData(),
      polygon: this.mapViewer.state.polygon,
      waypoints: this.mapViewer.state.waypoints
    };
  }
  
  loadWayline(data) {
    // 加载已有航线数据
    if (data.polygon) {
      // 在地图上显示测区
      this.mapViewer.state.polygon = data.polygon;
      this.mapViewer.updatePolygonDisplay();
      this.mapViewer.generateWayline();
    }
    
    // 更新面板
    if (data.name) {
      this.waylinePanel.state.waylineName = data.name;
    }
    if (data.flightParams) {
      this.waylinePanel.state.flightParams = { ...data.flightParams };
    }
    if (data.intelligentDetection) {
      this.waylinePanel.state.intelligentDetection = { ...data.intelligentDetection };
    }
    
    this.waylinePanel.render();
    this.waylinePanel.bindEvents();
    this.updateStatistics();
  }
  
  destroy() {
    if (this.mapViewer) {
      this.mapViewer.destroy();
    }
    document.removeEventListener('keydown', this.handleKeyDown);
  }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = WaylineEditor;
}
