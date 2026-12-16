export const parts = {
  head: { label: '头部', names: ['单目巡察', '光带扫描', '双筒观测'] },
  hull: { label: '机身', names: ['圆心核心', '重型散热', '远征背架'] },
  arms: { label: '手臂', names: ['标准手爪', '精密采样', '救援吊臂'] },
  base: { label: '底盘', names: ['步行足', '液压足', '双履带'] },
} as const;
export const palettes = [
  { name: '陶瓷白', shell: '#ede6d7', trim: '#ef6027' },
  { name: '远洋蓝', shell: '#3f647e', trim: '#ffb35a' },
  { name: '苔原绿', shell: '#829c88', trim: '#eee4c7' },
  { name: '施工黄', shell: '#e19a2f', trim: '#faf0d8' },
  { name: '碳素灰', shell: '#3c4149', trim: '#cb6033' },
  { name: '霞光红', shell: '#ac4134', trim: '#ffe6c6' },
] as const;
export const signals = [
  { name: '琥珀', color: '#ffa038' },
  { name: '冰蓝', color: '#46e3ff' },
  { name: '薄荷', color: '#58ffba' },
  { name: '紫晶', color: '#d69eff' },
] as const;
export const finishes = ['哑光', '金属', '亮釉'];
export type ModuleId = keyof typeof parts;
export const moduleKeys = Object.keys(parts) as ModuleId[];
export type Build = Record<ModuleId, number> & {
  palette: number;
  light: number;
  finish: number;
  serial: string;
};
export const standard: Build = {
  head: 0,
  hull: 0,
  arms: 0,
  base: 0,
  palette: 0,
  light: 0,
  finish: 0,
  serial: '07',
};
export const storageKey = 'tscjj.forge.v1';
export function validBuild(raw: unknown): raw is Build {
  if (!raw || typeof raw !== 'object') return false;
  const b = raw as Build;
  return (
    [...moduleKeys, 'palette', 'light', 'finish'].every((id) => {
      const v = b[id as Exclude<keyof Build, 'serial'>];
      return (
        Number.isInteger(v) &&
        v >= 0 &&
        v <
          (id === 'palette'
            ? palettes.length
            : id === 'light'
              ? signals.length
              : 3)
      );
    }) &&
    typeof b.serial === 'string' &&
    /^[A-Z0-9]{1,4}$/.test(b.serial)
  );
}
export function rollBuild(): Build {
  const n = (max = 3) => Math.floor(Math.random() * max);
  return {
    head: n(),
    hull: n(),
    arms: n(),
    base: n(),
    palette: n(palettes.length),
    light: n(signals.length),
    finish: n(),
    serial: String(n(100)).padStart(2, '0'),
  };
}
