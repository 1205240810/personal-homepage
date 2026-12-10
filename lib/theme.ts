/** Site-wide visual themes. `default` is the original paper/mech look. */
export const THEMES = ['default', 'tech'] as const;
export type ThemeId = (typeof THEMES)[number];
export const THEME_STORAGE_KEY = 'tscjj-theme';
export const THEME_EVENT = 'tscjj-theme-change';
export const THEME_LABELS: Record<ThemeId, string> = {
  default: '纸面',
  tech: '科技',
};
export const normalizeTheme = (value: unknown): ThemeId =>
  THEMES.includes(value as ThemeId) ? (value as ThemeId) : 'default';
/**
 * Runs in <head> before first paint and before hydration, so a stored theme
 * never flashes the wrong palette. Kept dependency-free and ES5-safe.
 */
// The header is usable while the client bundle is still downloading. Once
// hydrated, React handles the click and marks it handled with preventDefault.
export const THEME_BOOT_SCRIPT = `(function(){
  var key='${THEME_STORAGE_KEY}', root=document.documentElement, t='default';
  function apply(value){
    root.setAttribute('data-theme',value);
    root.style.colorScheme=value==='tech'?'dark':'';
  }
  try{if(localStorage.getItem(key)==='tech')t='tech'}catch(e){}
  apply(t);
  document.addEventListener('click',function(e){
    if(e.defaultPrevented||!e.target.closest||!e.target.closest('button[data-theme-toggle]'))return;
    var next=root.getAttribute('data-theme')==='tech'?'default':'tech';
    apply(next);
    try{localStorage.setItem(key,next)}catch(err){}
    window.dispatchEvent(new Event('${THEME_EVENT}'));
  });
})()`;
