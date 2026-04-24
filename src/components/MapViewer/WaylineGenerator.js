/**
 * 航线生成器
 * 封装航线规划、计算、平滑处理相关功能
 */

class WaylineGenerator {
  constructor(options = {}) {
    this.options = {
      altitude: options.altitude || 60,
      speed: options.speed || 10,
      headingAngle: options.headingAngle || 0,
      spacing: options.spacing || 50,
      gimbalPitch: options.gimbalPitch || -90,
      cornerSmoothRatio: options.cornerSmoothRatio || 0.15,
      cornerCurveSegments: options.cornerCurveSegments || 8,
      ...options,
    };
  }

  /**
   * 更新选项
   */
  setOptions(newOptions) {
    this.options = { ...this.options, ...newOptions };
  }

  /**
   * 生成航线
   * @param {Object} polygon - 多边形数据
   * @returns {Array} 航点数组
   */
  generate(polygon) {
    if (!polygon) return [];

    const coords = polygon.coordinates[0];
    const vertices = coords.slice(0, -1);

    // 应用云台俯仰角偏移
    const offsetVertices = this.applyGimbalOffset(
      vertices,
      this.options.gimbalPitch,
    );

    // 计算航点
    const waypoints = this.calculateWaypoints(
      offsetVertices,
      this.options.headingAngle,
      this.options.spacing,
    );

    return waypoints;
  }

  /**
   * 应用云台俯仰角偏移
   * 当云台不是垂直向下时，相机拍摄的地面区域会偏移
   */
  applyGimbalOffset(vertices, gimbalPitch) {
    if (gimbalPitch === -90) return vertices;

    const pitchRad = ((gimbalPitch + 90) * Math.PI) / 180;
    const altitude = this.options.altitude;
    const offsetDistance = altitude * Math.tan(pitchRad);
    const offsetDeg = offsetDistance / 111320;
    const headingAngle = this.options.headingAngle;
    const headingRad = (headingAngle * Math.PI) / 180;

    const offsetX = offsetDeg * Math.cos(headingRad);
    const offsetY = offsetDeg * Math.sin(headingRad);

    return vertices.map((vertex) => [vertex[0] - offsetX, vertex[1] - offsetY]);
  }

  /**
   * 计算航点
   */
  calculateWaypoints(vertices, headingAngle, spacing) {
    const waypoints = [];

    if (vertices.length < 3) return waypoints;

    const spacingDeg = spacing / 111320;
    const angleRad = (headingAngle * Math.PI) / 180;
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);
    const perpX = -sin;
    const perpY = cos;

    const bounds = this.calculateBounds(vertices);
    const diagonal = Math.sqrt(
      Math.pow(bounds.maxX - bounds.minX, 2) +
        Math.pow(bounds.maxY - bounds.minY, 2),
    );

    const numLines = Math.ceil(diagonal / spacingDeg);
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerY = (bounds.minY + bounds.maxY) / 2;

    for (let i = -numLines; i <= numLines; i++) {
      const offset = i * spacingDeg;
      const scanCenterX = centerX + offset * perpX;
      const scanCenterY = centerY + offset * perpY;

      const lineStart = [
        scanCenterX - diagonal * cos,
        scanCenterY - diagonal * sin,
      ];
      const lineEnd = [
        scanCenterX + diagonal * cos,
        scanCenterY + diagonal * sin,
      ];

      const intersections = this.calculateIntersections(
        { start: lineStart, end: lineEnd },
        vertices,
      );

      if (intersections.length >= 2) {
        intersections.sort((a, b) => a.distance - b.distance);

        for (let j = 0; j < intersections.length - 1; j += 2) {
          const start = intersections[j].point;
          const end = intersections[j + 1].point;

          const midX = (start[0] + end[0]) / 2;
          const midY = (start[1] + end[1]) / 2;

          if (this.isPointInPolygon([midX, midY], vertices)) {
            const isReverse = i % 2 !== 0;

            if (isReverse) {
              waypoints.push({
                index: waypoints.length,
                longitude: end[0],
                latitude: end[1],
                altitude: 0,
              });
              waypoints.push({
                index: waypoints.length,
                longitude: start[0],
                latitude: start[1],
                altitude: 0,
              });
            } else {
              waypoints.push({
                index: waypoints.length,
                longitude: start[0],
                latitude: start[1],
                altitude: 0,
              });
              waypoints.push({
                index: waypoints.length,
                longitude: end[0],
                latitude: end[1],
                altitude: 0,
              });
            }
          }
        }
      }
    }

    return waypoints;
  }

  /**
   * 计算边界
   */
  calculateBounds(vertices) {
    let minX = Infinity,
      minY = Infinity;
    let maxX = -Infinity,
      maxY = -Infinity;

    vertices.forEach((v) => {
      minX = Math.min(minX, v[0]);
      minY = Math.min(minY, v[1]);
      maxX = Math.max(maxX, v[0]);
      maxY = Math.max(maxY, v[1]);
    });

    return { minX, minY, maxX, maxY };
  }

  /**
   * 计算线段与多边形边的交点
   */
  calculateIntersections(line, vertices) {
    const intersections = [];

    for (let i = 0; i < vertices.length; i++) {
      const j = (i + 1) % vertices.length;
      const intersection = this.lineIntersection(
        line.start,
        line.end,
        vertices[i],
        vertices[j],
      );

      if (intersection) {
        const dist = this.distance(line.start, intersection);
        intersections.push({ point: intersection, distance: dist });
      }
    }

    return intersections;
  }

  /**
   * 判断点是否在多边形内（射线法）
   */
  isPointInPolygon(point, vertices) {
    let inside = false;
    const x = point[0];
    const y = point[1];

    for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
      const xi = vertices[i][0];
      const yi = vertices[i][1];
      const xj = vertices[j][0];
      const yj = vertices[j][1];

      const intersect =
        yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;

      if (intersect) inside = !inside;
    }

    return inside;
  }

  /**
   * 计算两条线段的交点
   */
  lineIntersection(a1, a2, b1, b2) {
    const d =
      (a2[0] - a1[0]) * (b2[1] - b1[1]) - (a2[1] - a1[1]) * (b2[0] - b1[0]);

    if (d === 0) return null;

    const t =
      ((b1[0] - a1[0]) * (b2[1] - b1[1]) - (b1[1] - a1[1]) * (b2[0] - b1[0])) /
      d;
    const u =
      -((a2[0] - a1[0]) * (b1[1] - a1[1]) - (a2[1] - a1[1]) * (b1[0] - a1[0])) /
      d;

    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return [a1[0] + t * (a2[0] - a1[0]), a1[1] + t * (a2[1] - a1[1])];
    }

    return null;
  }

  /**
   * 计算两点间距离
   */
  distance(p1, p2) {
    return Math.sqrt(Math.pow(p2[0] - p1[0], 2) + Math.pow(p2[1] - p1[1], 2));
  }

  /**
   * 使用贝塞尔曲线平滑航点（在拐点处局部圆滑）
   */
  smoothWaypoints(waypoints) {
    if (waypoints.length < 3) {
      return waypoints.map((wp) => ({
        ...wp,
        cartesian: Cesium.Cartesian3.fromDegrees(
          wp.longitude,
          wp.latitude,
          wp.altitude,
        ),
      }));
    }

    const positions = [];
    const { cornerCurveSegments, cornerSmoothRatio } = this.options;

    // 添加第一个航点
    positions.push(
      Cesium.Cartesian3.fromDegrees(
        waypoints[0].longitude,
        waypoints[0].latitude,
        waypoints[0].altitude,
      ),
    );

    for (let i = 1; i < waypoints.length - 1; i++) {
      const prev = waypoints[i - 1];
      const curr = waypoints[i];
      const next = waypoints[i + 1];

      const distPrev = this.distance(
        [prev.longitude, prev.latitude],
        [curr.longitude, curr.latitude],
      );
      const distNext = this.distance(
        [curr.longitude, curr.latitude],
        [next.longitude, next.latitude],
      );

      const minDist = Math.min(distPrev, distNext);
      const smoothDist = minDist * cornerSmoothRatio;

      const entryPoint = this.interpolatePoint(prev, curr, 1 - smoothDist / distPrev);
      const exitPoint = this.interpolatePoint(curr, next, smoothDist / distNext);

      // 添加入航段直线部分
      if (i === 1) {
        const lineSegments = 5;
        for (let t = 0; t <= 1; t += 1 / lineSegments) {
          const pt = this.interpolatePoint(prev, entryPoint, t);
          if (t > 0) {
            positions.push(
              Cesium.Cartesian3.fromDegrees(pt.longitude, pt.latitude, pt.altitude),
            );
          }
        }
      } else {
        positions.push(
          Cesium.Cartesian3.fromDegrees(
            entryPoint.longitude,
            entryPoint.latitude,
            entryPoint.altitude,
          ),
        );
      }

      // 在拐点处使用二次贝塞尔曲线圆滑过渡
      for (let t = 0; t <= 1; t += 1 / cornerCurveSegments) {
        const point = this.quadraticBezier(entryPoint, curr, exitPoint, t);
        if (t > 0) {
          positions.push(
            Cesium.Cartesian3.fromDegrees(
              point.longitude,
              point.latitude,
              point.altitude,
            ),
          );
        }
      }

      // 如果是最后一个拐点，添加出航段直线部分
      if (i === waypoints.length - 2) {
        const lineSegments = 5;
        for (let t = 0; t <= 1; t += 1 / lineSegments) {
          const pt = this.interpolatePoint(exitPoint, next, t);
          if (t > 0) {
            positions.push(
              Cesium.Cartesian3.fromDegrees(pt.longitude, pt.latitude, pt.altitude),
            );
          }
        }
      }
    }

    return positions;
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
   * 二次贝塞尔曲线插值
   */
  quadraticBezier(p0, p1, p2, t) {
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;

    return {
      longitude: uu * p0.longitude + 2 * u * t * p1.longitude + tt * p2.longitude,
      latitude: uu * p0.latitude + 2 * u * t * p1.latitude + tt * p2.latitude,
      altitude: uu * p0.altitude + 2 * u * t * p1.altitude + tt * p2.altitude,
    };
  }

  /**
   * 计算航线统计信息
   */
  calculateStatistics(waypoints) {
    if (!waypoints || waypoints.length < 2) {
      return { distance: 0, time: 0, waypointCount: 0 };
    }

    let totalDistance = 0;

    for (let i = 1; i < waypoints.length; i++) {
      const p1 = waypoints[i - 1];
      const p2 = waypoints[i];

      const dx = p2.longitude - p1.longitude;
      const dy = p2.latitude - p1.latitude;
      const dz = p2.altitude - p1.altitude;

      const dist = Math.sqrt(
        Math.pow(dx * 111320 * Math.cos((p1.latitude * Math.PI) / 180), 2) +
          Math.pow(dy * 111320, 2) +
          Math.pow(dz, 2),
      );

      totalDistance += dist;
    }

    const time = totalDistance / this.options.speed;

    return {
      distance: totalDistance,
      time: time,
      waypointCount: waypoints.length,
    };
  }
}
