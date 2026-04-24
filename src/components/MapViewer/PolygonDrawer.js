/**
 * 多边形绘制器
 * 封装区域绘制、编辑相关功能
 */

class PolygonDrawer {
  constructor(viewer, options = {}) {
    this.viewer = viewer;
    this.drawHandler = null;
    this.editHandler = null;
    this.options = {
      fillColor: options.fillColor || "#ff4d4f",
      fillAlpha: options.fillAlpha || 0.2,
      outlineColor: options.outlineColor || "#ff4d4f",
      outlineWidth: options.outlineWidth || 2,
      vertexColor: options.vertexColor || "#ffffff",
      vertexSize: options.vertexSize || 10,
      ...options,
    };

    this.state = {
      isDrawing: false,
      isEditing: false,
      positions: [],
      vertexEntities: [],
      polygonEntity: null,
      lineEntity: null,
      previewLineEntity: null,
      previewPolygonEntity: null,
      selectedVertex: null,
    };

    this.callbacks = {
      onDrawComplete: null,
      onAreaChange: null,
      onVertexDrag: null,
    };

    this.init();
  }

  init() {
    this.drawHandler = new Cesium.ScreenSpaceEventHandler(this.viewer.canvas);
    this.editHandler = new Cesium.ScreenSpaceEventHandler(this.viewer.canvas);
  }

  /**
   * 设置回调函数
   */
  setCallbacks(callbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  /**
   * 开始绘制多边形
   */
  startDrawing() {
    this.state.isDrawing = true;
    this.state.isEditing = false;
    this.clear();

    const positions = [];
    let previewLineEntity = null;
    let previewPolygonEntity = null;

    // 点击添加顶点
    this.drawHandler.setInputAction(async (click) => {
      const cartesian = this.viewer.camera.pickEllipsoid(
        click.position,
        this.viewer.scene.globe.ellipsoid,
      );

      if (!cartesian) return;

      positions.push(cartesian);
      this.addVertexMarker(cartesian, positions.length - 1);

      // 更新预览线（从最后一个顶点到鼠标位置）
      this.updateMouseLine(positions, previewLineEntity);

      // 更新多边形预览
      if (positions.length >= 3) {
        this.updatePolygonPreview(positions, previewPolygonEntity);
      }

      // 双击完成绘制
      if (this.isDoubleClick(click)) {
        await this.finishDrawing(positions);
      }
      this.updateLastClick(click.position);
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    // 右键完成绘制
    this.drawHandler.setInputAction(async () => {
      if (positions.length >= 3) {
        await this.finishDrawing(positions);
      }
    }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);

    // 鼠标移动更新预览线
    this.drawHandler.setInputAction((movement) => {
      this.updateMouseLine(positions, previewLineEntity, movement);
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);
  }

  /**
   * 更新鼠标跟随线（从最后一个顶点到鼠标位置）
   */
  updateMouseLine(positions, lineEntity, movement) {
    if (positions.length === 0) return;

    // 如果有鼠标位置，使用它；否则只显示已有点之间的线
    let dynamicPositions = [...positions];
    
    if (movement) {
      const cartesian = this.viewer.camera.pickEllipsoid(
        movement.endPosition,
        this.viewer.scene.globe.ellipsoid,
      );
      if (cartesian) {
        dynamicPositions = [...positions, cartesian];
      }
    }

    // 移除旧的预览线
    if (this.state.previewLineEntity) {
      this.viewer.entities.remove(this.state.previewLineEntity);
    }

    // 创建新的预览线
    this.state.previewLineEntity = this.viewer.entities.add({
      polyline: {
        positions: dynamicPositions,
        width: 2,
        material: Cesium.Color.fromCssColorString(this.options.outlineColor),
        clampToGround: true,
      },
    });
  }

  /**
   * 更新多边形预览
   */
  updatePolygonPreview(positions, polygonEntity) {
    if (positions.length < 3) return;

    // 移除旧的多边形
    if (this.state.previewPolygonEntity) {
      this.viewer.entities.remove(this.state.previewPolygonEntity);
    }

    // 创建新的多边形预览
    this.state.previewPolygonEntity = this.viewer.entities.add({
      polygon: {
        hierarchy: new Cesium.PolygonHierarchy(positions),
        material: Cesium.Color.fromCssColorString(
          this.options.fillColor,
        ).withAlpha(this.options.fillAlpha),
        outline: true,
        outlineColor: Cesium.Color.fromCssColorString(
          this.options.outlineColor,
        ),
        outlineWidth: this.options.outlineWidth,
      },
    });
  }

  /**
   * 完成绘制
   */
  async finishDrawing(positions) {
    this.state.isDrawing = false;
    this.removeInputActions();

    // 保存多边形数据
    const polygon = this.createPolygonData(positions);
    this.state.polygon = polygon;

    // 清除预览实体，但保留多边形和顶点
    if (this.state.previewLineEntity) {
      this.viewer.entities.remove(this.state.previewLineEntity);
      this.state.previewLineEntity = null;
    }

    // 将预览多边形转为正式多边形
    if (this.state.previewPolygonEntity) {
      this.state.polygonEntity = this.state.previewPolygonEntity;
      this.state.previewPolygonEntity = null;
    } else {
      // 创建最终多边形显示
      this.createPolygonEntity(positions);
    }

    // 进入编辑模式
    this.startEditing();

    if (this.callbacks.onDrawComplete) {
      this.callbacks.onDrawComplete(polygon);
    }

    return polygon;
  }

  /**
   * 创建多边形数据对象
   */
  createPolygonData(positions) {
    const coordinates = positions.map((cartesian) => {
      const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
      return [
        Cesium.Math.toDegrees(cartographic.longitude),
        Cesium.Math.toDegrees(cartographic.latitude),
      ];
    });

    // 闭合多边形
    if (coordinates.length > 0) {
      coordinates.push([...coordinates[0]]);
    }

    return {
      type: "Polygon",
      coordinates: [coordinates],
    };
  }

  /**
   * 创建多边形实体
   */
  createPolygonEntity(positions) {
    this.state.polygonEntity = this.viewer.entities.add({
      polygon: {
        hierarchy: new Cesium.PolygonHierarchy(positions),
        material: Cesium.Color.fromCssColorString(
          this.options.fillColor,
        ).withAlpha(this.options.fillAlpha),
        outline: true,
        outlineColor: Cesium.Color.fromCssColorString(
          this.options.outlineColor,
        ),
        outlineWidth: this.options.outlineWidth,
      },
    });
  }

  /**
   * 开始编辑模式
   */
  startEditing() {
    this.state.isEditing = true;
    let isDragging = false;
    let selectedVertex = null;

    // 鼠标按下选择顶点
    this.editHandler.setInputAction((click) => {
      const picked = this.viewer.scene.pick(click.position);

      if (picked && picked.id && picked.id.vertexIndex !== undefined) {
        isDragging = true;
        selectedVertex = picked.id.vertexIndex;

        // 禁用地图交互
        this.disableCameraControls();
        this.highlightVertex(selectedVertex);
      }
    }, Cesium.ScreenSpaceEventType.LEFT_DOWN);

    // 鼠标移动更新顶点位置
    this.editHandler.setInputAction((movement) => {
      if (isDragging && selectedVertex !== null) {
        const cartesian = this.viewer.camera.pickEllipsoid(
          movement.endPosition,
          this.viewer.scene.globe.ellipsoid,
        );

        if (cartesian) {
          this.updateVertexPosition(selectedVertex, cartesian);
          if (this.callbacks.onVertexDrag) {
            this.callbacks.onVertexDrag(selectedVertex, cartesian);
          }
        }
      }
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

    // 鼠标释放结束编辑
    this.editHandler.setInputAction(async () => {
      if (isDragging) {
        isDragging = false;
        selectedVertex = null;

        // 恢复地图交互
        this.enableCameraControls();

        if (this.callbacks.onAreaChange) {
          this.callbacks.onAreaChange(this.state.polygon);
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_UP);
  }

  /**
   * 添加顶点标记
   */
  addVertexMarker(cartesian, index) {
    const entity = this.viewer.entities.add({
      position: cartesian,
      point: {
        pixelSize: this.options.vertexSize,
        color: Cesium.Color.fromCssColorString(this.options.vertexColor),
        outlineColor: Cesium.Color.fromCssColorString(
          this.options.outlineColor,
        ),
        outlineWidth: 2,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      },
      vertexIndex: index,
    });

    this.state.vertexEntities.push(entity);
  }

  /**
   * 更新顶点位置
   */
  updateVertexPosition(index, cartesian) {
    // 更新实体位置
    if (this.state.vertexEntities[index]) {
      this.state.vertexEntities[index].position = cartesian;
    }

    // 更新多边形数据
    const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
    const coords = this.state.polygon.coordinates[0];
    coords[index] = [
      Cesium.Math.toDegrees(cartographic.longitude),
      Cesium.Math.toDegrees(cartographic.latitude),
    ];

    // 更新闭合点
    if (index === 0) {
      coords[coords.length - 1] = [...coords[0]];
    }

    // 更新多边形实体
    if (this.state.polygonEntity) {
      this.viewer.entities.remove(this.state.polygonEntity);
    }

    const positions = coords.slice(0, -1).map((coord) =>
      Cesium.Cartesian3.fromDegrees(coord[0], coord[1]),
    );

    this.createPolygonEntity(positions);
  }

  /**
   * 高亮顶点
   */
  highlightVertex(index) {
    this.state.vertexEntities.forEach((entity, i) => {
      entity.point.color =
        i === index
          ? Cesium.Color.fromCssColorString("#1890ff")
          : Cesium.Color.fromCssColorString(this.options.vertexColor);
    });
  }

  /**
   * 禁用相机控制
   */
  disableCameraControls() {
    this.viewer.scene.screenSpaceCameraController.enableRotate = false;
    this.viewer.scene.screenSpaceCameraController.enableTranslate = false;
    this.viewer.scene.screenSpaceCameraController.enableZoom = false;
    this.viewer.scene.screenSpaceCameraController.enableTilt = false;
    this.viewer.scene.screenSpaceCameraController.enableLook = false;
  }

  /**
   * 启用相机控制
   */
  enableCameraControls() {
    this.viewer.scene.screenSpaceCameraController.enableRotate = true;
    this.viewer.scene.screenSpaceCameraController.enableTranslate = true;
    this.viewer.scene.screenSpaceCameraController.enableZoom = true;
    this.viewer.scene.screenSpaceCameraController.enableTilt = true;
    this.viewer.scene.screenSpaceCameraController.enableLook = true;
  }

  /**
   * 移除输入事件
   */
  removeInputActions() {
    this.drawHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK);
    this.drawHandler.removeInputAction(Cesium.ScreenSpaceEventType.RIGHT_CLICK);
    this.drawHandler.removeInputAction(Cesium.ScreenSpaceEventType.MOUSE_MOVE);
  }

  /**
   * 清除所有绘制内容
   */
  clear() {
    this.viewer.entities.removeAll();
    this.state.vertexEntities = [];
    this.state.polygonEntity = null;
    this.state.lineEntity = null;
    this.state.previewLineEntity = null;
    this.state.previewPolygonEntity = null;
    this.state.polygon = null;
    this.state.positions = [];
  }

  /**
   * 获取当前多边形
   */
  getPolygon() {
    return this.state.polygon;
  }

  /**
   * 检查是否为双击
   */
  isDoubleClick(click) {
    return (
      click.position.x === this.lastClickX &&
      click.position.y === this.lastClickY
    );
  }

  /**
   * 更新上次点击位置
   */
  updateLastClick(position) {
    this.lastClickX = position.x;
    this.lastClickY = position.y;
  }

  /**
   * 销毁
   */
  destroy() {
    this.clear();
    this.drawHandler.destroy();
    this.editHandler.destroy();
  }
}
