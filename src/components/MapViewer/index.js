/**
 * 地图查看器组件
 * 基于 Cesium 的 3D 地图功能
 */

class MapViewer {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId);
    this.options = {
      center: options.center || [116.397428, 39.90923],
      zoom: options.zoom || 15,
      ...options,
    };

    this.viewer = null;
    this.polygonDrawer = null;
    this.waylineGenerator = null;
    this.terrainService = null;

    this.callbacks = {
      onAreaChange: null,
      onWaypointUpdate: null,
      onDrawComplete: null,
    };

    this.state = {
      polygon: null,
      waypoints: [],
      flightPathEntity: null,
      waypointEntities: [],
    };

    this.init();
  }

  init() {
    this.initViewer();
    this.initServices();
    this.initEventHandlers();
  }

  /**
   * 初始化 Cesium Viewer
   */
  initViewer() {
    Cesium.Ion.defaultAccessToken =
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiI2ZmU5ODRiYS1hZDkyLTQ1YTQtOTZkZS0xMGNlMTkzZTU3NWUiLCJpZCI6OTY1MTEsImlhdCI6MTY1NDU2NTI4MX0.nsLG1hdjAixB1jFMPwQjes8XhJJ9cSwnV8ziJrnri9A";

    this.viewer = new Cesium.Viewer(this.container, {
      terrain: Cesium.Terrain.fromWorldTerrain(),
      baseLayerPicker: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      animation: false,
      timeline: false,
      fullscreenButton: false,
    });

    // 设置初始位置
    this.viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(
        this.options.center[0],
        this.options.center[1],
        1000,
      ),
      orientation: {
        heading: Cesium.Math.toRadians(0),
        pitch: Cesium.Math.toRadians(-90),
        roll: 0,
      },
    });
  }

  /**
   * 初始化服务
   */
  initServices() {
    // 多边形绘制器
    this.polygonDrawer = new PolygonDrawer(this.viewer, {
      fillColor: "#ff4d4f",
      fillAlpha: 0.2,
      outlineColor: "#ff4d4f",
    });

    // 设置绘制器回调
    this.polygonDrawer.setCallbacks({
      onDrawComplete: (polygon) => this.handleDrawComplete(polygon),
      onAreaChange: (polygon) => this.handleAreaChange(polygon),
    });

    // 航线生成器
    this.waylineGenerator = new WaylineGenerator({
      altitude: this.options.altitude || 60,
      speed: this.options.speed || 10,
      headingAngle: this.options.headingAngle || 0,
      spacing: this.options.spacing || 50,
      gimbalPitch: this.options.gimbalPitch || -90,
    });

    // 地形服务
    this.terrainService = new TerrainService(this.viewer);
  }

  /**
   * 初始化事件处理
   */
  initEventHandlers() {
    // 鼠标移动事件
    this.viewer.screenSpaceEventHandler.setInputAction((movement) => {
      const cartesian = this.viewer.camera.pickEllipsoid(
        movement.endPosition,
        this.viewer.scene.globe.ellipsoid,
      );
      if (cartesian) {
        const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
        this.emit("mousemove", {
          longitude: Cesium.Math.toDegrees(cartographic.longitude),
          latitude: Cesium.Math.toDegrees(cartographic.latitude),
        });
      }
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

    // 点击事件
    this.viewer.screenSpaceEventHandler.setInputAction((click) => {
      this.handleMapClick(click);
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  }

  /**
   * 处理地图点击
   */
  handleMapClick(click) {
    if (
      this.polygonDrawer?.state?.isDrawing ||
      this.polygonDrawer?.state?.isEditing
    ) {
      return;
    }

    const cartesian = this.viewer.camera.pickEllipsoid(
      click.position,
      this.viewer.scene.globe.ellipsoid,
    );

    if (cartesian) {
      const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
      this.emit("mapClick", {
        longitude: Cesium.Math.toDegrees(cartographic.longitude),
        latitude: Cesium.Math.toDegrees(cartographic.latitude),
        cartesian,
      });
    }
  }

  /**
   * 开始绘制区域
   */
  startDrawing() {
    this.clearFlightPath();
    this.polygonDrawer?.startDrawing();
  }

  /**
   * 处理绘制完成
   */
  async handleDrawComplete(polygon) {
    this.state.polygon = polygon;
    await this.generateWayline();

    if (this.callbacks.onDrawComplete) {
      this.callbacks.onDrawComplete(polygon);
    }
  }

  /**
   * 处理区域变化
   */
  async handleAreaChange(polygon) {
    this.state.polygon = polygon;
    await this.generateWayline();

    if (this.callbacks.onAreaChange) {
      this.callbacks.onAreaChange(polygon);
    }
  }

  /**
   * 生成航线
   */
  async generateWayline() {
    if (!this.state.polygon) return;

    // 生成基础航点
    const waypoints = this.waylineGenerator.generate(this.state.polygon);

    // 应用仿地飞行高度
    const waypointsWithHeight = await this.terrainService.applyTerrainFollowing(
      waypoints,
      this.options.altitude || 60,
      80,
    );

    this.state.waypoints = waypointsWithHeight;

    // 显示航线
    this.displayFlightPath(waypointsWithHeight);

    // 回调通知
    if (this.callbacks.onWaypointUpdate) {
      this.callbacks.onWaypointUpdate(waypointsWithHeight);
    }
  }

  /**
   * 显示航线
   */
  displayFlightPath(waypoints) {
    this.clearFlightPath();

    if (waypoints.length < 2) return;

    // 使用贝塞尔曲线平滑航线
    const smoothedPositions = this.waylineGenerator.smoothWaypoints(waypoints);

    // 创建航线实体
    this.state.flightPathEntity = this.viewer.entities.add({
      polyline: {
        positions: smoothedPositions,
        width: 3,
        material: Cesium.Color.fromCssColorString("#52c41a"),
        clampToGround: false,
      },
    });

    // 添加航点标记
    waypoints.forEach((wp, index) => {
      const entity = this.viewer.entities.add({
        position: Cesium.Cartesian3.fromDegrees(
          wp.longitude,
          wp.latitude,
          wp.altitude,
        ),
        point: {
          pixelSize: 8,
          color: Cesium.Color.fromCssColorString("#52c41a"),
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
        },
        label: {
          text: String(index + 1),
          font: "10px sans-serif",
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -5),
        },
      });
      this.state.waypointEntities.push(entity);
    });
  }

  /**
   * 清除航线显示
   */
  clearFlightPath() {
    if (this.state.flightPathEntity) {
      this.viewer.entities.removeById(this.state.flightPathEntity.id);
      this.state.flightPathEntity = null;
    }

    this.state.waypointEntities.forEach((entity) => {
      this.viewer.entities.removeById(entity.id);
    });
    this.state.waypointEntities = [];
  }

  /**
   * 清除所有内容
   */
  clearAll() {
    this.polygonDrawer?.clear();
    this.clearFlightPath();
    this.state.polygon = null;
    this.state.waypoints = [];
  }

  /**
   * 更新飞行参数
   */
  async updateFlightParams(params) {
    this.options = { ...this.options, ...params };
    this.waylineGenerator?.setOptions(params);

    if (this.state.polygon) {
      await this.generateWayline();
    }
  }

  /**
   * 计算航线统计信息
   */
  getStatistics() {
    return this.waylineGenerator?.calculateStatistics(this.state.waypoints);
  }

  /**
   * 设置回调函数
   */
  on(event, callback) {
    this.callbacks[event] = callback;
  }

  /**
   * 触发事件
   */
  emit(event, data) {
    if (this.callbacks[event]) {
      this.callbacks[event](data);
    }
  }

  /**
   * 获取当前多边形
   */
  getPolygon() {
    return this.state.polygon;
  }

  /**
   * 获取当前航点
   */
  getWaypoints() {
    return this.state.waypoints;
  }

  /**
   * 销毁
   */
  destroy() {
    this.polygonDrawer?.destroy();
    this.viewer?.destroy();
  }
}
