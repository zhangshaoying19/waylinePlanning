// 航线规划系统 - 类型定义

/**
 * 航线数据模型
 */
export interface Wayline {
  id: string;
  name: string;
  deviceModel: string;
  area: number;
  length: number;
  estimatedTime: number;
  flightParams: FlightParams;
  geometry: Geometry;
  waypoints: Waypoint[];
  createdAt: string;
  updatedAt: string;
}

/**
 * 飞行参数
 */
export interface FlightParams {
  altitudeMode: AltitudeMode;
  altitude: number;
  terrainFollow: boolean;
  terrainDataSource?: TerrainDataSource;
  climbMode: ClimbMode;
  climbHeight: number;
  speed: number;
  headingAngle: number;
  gimbalPitch: number;
  finishAction: FinishAction;
}

/**
 * 高度模式
 */
export type AltitudeMode = 'absolute' | 'relative_takeoff' | 'relative_terrain';

/**
 * 地形数据源
 */
export type TerrainDataSource = 'global' | 'file';

/**
 * 爬升模式
 */
export type ClimbMode = 'vertical' | 'tilted';

/**
 * 完成动作
 */
export type FinishAction = 'auto_return' | 'hover' | 'land' | 'continue';

/**
 * 几何数据
 */
export interface Geometry {
  type: 'Polygon';
  coordinates: number[][][];
}

/**
 * 航点
 */
export interface Waypoint {
  index: number;
  latitude: number;
  longitude: number;
  altitude: number;
  action?: WaypointAction;
  speed?: number;
  gimbalPitch?: number;
}

/**
 * 航点动作
 */
export interface WaypointAction {
  type: 'photo' | 'video_start' | 'video_stop' | 'hover' | 'rotate';
  params?: Record<string, any>;
}

/**
 * 设备信息
 */
export interface Device {
  id: string;
  model: string;
  name: string;
  sn: string;
  status: DeviceStatus;
  batteryLevel?: number;
}

/**
 * 设备状态
 */
export type DeviceStatus = 'online' | 'offline' | 'flying' | 'charging' | 'error';

/**
 * 项目信息
 */
export interface Project {
  id: string;
  name: string;
  organizationId: string;
  createdAt: string;
  members: Member[];
}

/**
 * 成员信息
 */
export interface Member {
  id: string;
  name: string;
  role: 'admin' | 'operator' | 'viewer';
}

/**
 * 自定义飞行区
 */
export interface CustomFlightArea {
  id: string;
  name: string;
  type: 'restriction' | 'permission';
  geometry: Geometry;
  maxAltitude?: number;
  minAltitude?: number;
}

/**
 * 地图配置
 */
export interface MapConfig {
  baseMap: BaseMapType;
  showLabels: boolean;
  labelSize: 'small' | 'medium' | 'large';
  showMeasurements: boolean;
  viewMode: '2d' | '3d';
}

/**
 * 底图类型
 */
export type BaseMapType = 'satellite' | 'satellite_mark' | 'terrain';

/**
 * 用户设置
 */
export interface UserSettings {
  language: 'zh-CN' | 'en-US';
  mapConfig: MapConfig;
  defaultFlightParams: FlightParams;
}
