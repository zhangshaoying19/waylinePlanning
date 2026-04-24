/**
 * 地形服务
 * 封装地形高度采样、仿地飞行相关功能
 */

class TerrainService {
  constructor(viewer) {
    this.viewer = viewer;
  }

  /**
   * 获取地形提供者
   */
  getTerrainProvider() {
    return this.viewer.terrainProvider;
  }

  /**
   * 采样地形高度
   * @param {Array} positions - 经纬度数组 [[lng, lat], ...]
   * @returns {Promise<Array>} 带高度信息的位置数组
   */
  async sampleTerrain(positions) {
    const terrainProvider = this.getTerrainProvider();

    if (!terrainProvider || positions.length === 0) {
      console.warn("地形提供者不可用，使用默认高度0");
      return positions.map((pos) => ({
        longitude: pos[0],
        latitude: pos[1],
        height: 0,
      }));
    }

    const cartographics = positions.map((pos) =>
      Cesium.Cartographic.fromDegrees(pos[0], pos[1]),
    );

    try {
      console.log("采样地形高度，点数:", positions.length);
      const updatedPositions = await Cesium.sampleTerrainMostDetailed(
        terrainProvider,
        cartographics,
      );

      return updatedPositions.map((cartographic) => ({
        longitude: Cesium.Math.toDegrees(cartographic.longitude),
        latitude: Cesium.Math.toDegrees(cartographic.latitude),
        height: cartographic.height || 0,
      }));
    } catch (error) {
      console.warn("地形采样失败:", error);
      return positions.map((pos) => ({
        longitude: pos[0],
        latitude: pos[1],
        height: 0,
      }));
    }
  }

  /**
   * 获取单点地形高度
   * @param {number} longitude - 经度
   * @param {number} latitude - 纬度
   * @returns {Promise<number>} 地形高度
   */
  async getTerrainHeight(longitude, latitude) {
    const results = await this.sampleTerrain([[longitude, latitude]]);
    return results[0]?.height || 0;
  }

  /**
   * 在航段间插值，生成更多点以跟随地形
   * @param {Array} waypoints - 原始航点数组
   * @param {number} interval - 插值间隔（米）
   * @returns {Array} 插值后的航点数组
   */
  interpolateWaypoints(waypoints, interval = 80) {
    if (waypoints.length < 2) return [...waypoints];

    const interpolated = [];

    for (let i = 0; i < waypoints.length; i++) {
      const current = waypoints[i];
      interpolated.push({ ...current });

      if (i < waypoints.length - 1) {
        const next = waypoints[i + 1];
        const distance = this.calculateDistance(
          current.longitude,
          current.latitude,
          next.longitude,
          next.latitude,
        );

        // 如果距离大于插值间隔，进行插值
        if (distance > interval) {
          const numPoints = Math.floor(distance / interval);

          for (let j = 1; j <= numPoints; j++) {
            const t = j / (numPoints + 1);
            const interpolatedPoint = this.interpolatePoint(current, next, t);
            interpolated.push(interpolatedPoint);
          }
        }
      }
    }

    return interpolated;
  }

  /**
   * 计算两点间距离（米）
   */
  calculateDistance(lng1, lat1, lng2, lat2) {
    const dx = lng2 - lng1;
    const dy = lat2 - lat1;
    return Math.sqrt(dx * dx + dy * dy) * 111320;
  }

  /**
   * 两点间线性插值
   */
  interpolatePoint(p1, p2, t) {
    return {
      longitude: p1.longitude + (p2.longitude - p1.longitude) * t,
      latitude: p1.latitude + (p2.latitude - p1.latitude) * t,
      altitude: p1.altitude + (p2.altitude - p1.altitude) * t,
    };
  }

  /**
   * 应用仿地飞行高度
   * @param {Array} waypoints - 航点数组
   * @param {number} relativeAltitude - 相对飞行高度
   * @param {number} interpolateInterval - 插值间隔（米）
   * @returns {Promise<Array>} 处理后的航点数组
   */
  async applyTerrainFollowing(
    waypoints,
    relativeAltitude = 60,
    interpolateInterval = 80,
  ) {
    if (!waypoints || waypoints.length === 0) {
      console.warn("没有航点需要处理");
      return waypoints;
    }

    console.log("开始仿地飞行处理，原始航点数:", waypoints.length);

    // 在航段间插值
    const interpolatedWaypoints = this.interpolateWaypoints(
      waypoints,
      interpolateInterval,
    );
    console.log("插值后航点数:", interpolatedWaypoints.length);

    // 采样地形高度
    const positions = interpolatedWaypoints.map((wp) => [
      wp.longitude,
      wp.latitude,
    ]);
    const terrainData = await this.sampleTerrain(positions);

    console.log("地形采样完成，数据点数:", terrainData.length);

    // 计算仿地飞行高度
    terrainData.forEach((data, index) => {
      const newAltitude = data.height + relativeAltitude;
      console.log(`航点 ${index}: 地形高度=${data.height.toFixed(2)}m, 飞行高度=${newAltitude.toFixed(2)}m`);
      interpolatedWaypoints[index].altitude = newAltitude;
    });

    // 重新编号
    interpolatedWaypoints.forEach((wp, index) => {
      wp.index = index;
    });

    return interpolatedWaypoints;
  }

  /**
   * 计算地形剖面
   * @param {Array} start - 起点 [lng, lat]
   * @param {Array} end - 终点 [lng, lat]
   * @param {number} numSamples - 采样点数
   * @returns {Promise<Array>} 地形剖面数据
   */
  async getTerrainProfile(start, end, numSamples = 50) {
    const positions = [];

    for (let i = 0; i <= numSamples; i++) {
      const t = i / numSamples;
      const lng = start[0] + (end[0] - start[0]) * t;
      const lat = start[1] + (end[1] - start[1]) * t;
      positions.push([lng, lat]);
    }

    return await this.sampleTerrain(positions);
  }
}
