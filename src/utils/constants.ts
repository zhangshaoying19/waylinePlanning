// 航线规划系统 - 常量配置

/**
 * 设备型号列表
 */
export const DEVICE_MODELS = [
  { value: 'Model-A', label: 'Model A' },
  { value: 'Model-B', label: 'Model B' },
  { value: 'Model-C', label: 'Model C' },
] as const;

/**
 * 高度模式选项
 */
export const ALTITUDE_MODES = [
  { value: 'absolute', label: '海拔高度' },
  { value: 'relative_takeoff', label: '相对起飞点高度' },
  { value: 'relative_terrain', label: '相对地形高度' },
] as const;

/**
 * 爬升模式选项
 */
export const CLIMB_MODES = [
  { value: 'vertical', label: '垂直爬升' },
  { value: 'tilted', label: '倾斜爬升' },
] as const;

/**
 * 完成动作选项
 */
export const FINISH_ACTIONS = [
  { value: 'auto_return', label: '自动返航' },
  { value: 'hover', label: '悬停' },
  { value: 'land', label: '原地降落' },
  { value: 'continue', label: '继续执行' },
] as const;

/**
 * 底图类型选项
 */
export const BASE_MAP_TYPES = [
  { value: 'satellite', label: '卫星图' },
  { value: 'satellite_mark', label: '卫星标注图' },
  { value: 'terrain', label: '地形图' },
] as const;

/**
 * 字体大小选项
 */
export const LABEL_SIZES = [
  { value: 'small', label: '小' },
  { value: 'medium', label: '中' },
  { value: 'large', label: '大' },
] as const;

/**
 * 参数限制配置
 */
export const PARAM_LIMITS = {
  altitude: {
    min: -100,
    max: 100,
    step: 1,
    quickAdjustValues: [-100, -10, 10, 100],
  },
  speed: {
    min: 1,
    max: 15,
    step: 0.1,
    default: 10,
  },
  headingAngle: {
    min: 0,
    max: 360,
    step: 1,
    default: 0,
  },
  gimbalPitch: {
    min: -90,
    max: 0,
    step: 1,
    default: -45,
  },
  climbHeight: {
    min: -100,
    max: 100,
    step: 1,
    quickAdjustValues: [-100, -10, 10, 100],
  },
} as const;

/**
 * 线段长度限制
 */
export const LINE_SEGMENT_LIMITS = {
  maxLength: 3000, // 米
  warningMessage: '线段长度超过3000m，无法绘制',
} as const;

/**
 * 提示信息
 */
export const MESSAGES = {
  takeoffPoint: {
    notSet: '参考起飞点未设置',
    hint: '"起飞点"仅做航线规划参考，飞机执行航线时以飞机真实的起飞点为准。',
  },
  terrain: {
    globalDataHint: '全球高程数据仅供参考，请注意飞行安全。',
  },
  customArea: {
    description: '自定义限飞区绘制后，飞行器不能在绘制区域内飞行',
  },
} as const;

/**
 * 地图配置
 */
export const MAP_CONFIG = {
  defaultCenter: [116.397428, 39.90923], // 北京
  defaultZoom: 15,
  minZoom: 3,
  maxZoom: 20,
  coordinateSystem: 'WGS84',
} as const;

/**
 * 键盘快捷键
 */
export const KEYBOARD_SHORTCUTS = {
  pan: { mouse: '拖拽', key: '' },
  rotate: { mouse: '', key: 'Ctrl + 拖拽' },
  zoom: { mouse: '滚轮', key: '' },
  lookAround: { mouse: '', key: 'Alt + 拖拽' },
  viewVertical: { mouse: '', key: 'Shift + 拖拽' },
  exitEdit: { mouse: '', key: 'Esc' },
} as const;

/**
 * 默认航线配置
 */
export const DEFAULT_WAYLINE_CONFIG = {
  name: '新建航线',
  flightParams: {
    altitudeMode: 'relative_terrain' as const,
    altitude: 60,
    terrainFollow: false,
    climbMode: 'vertical' as const,
    climbHeight: 20,
    speed: 10,
    headingAngle: 0,
    gimbalPitch: -45,
    finishAction: 'auto_return' as const,
  },
} as const;
