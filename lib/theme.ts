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
 * One document listener owns the button from first paint onward. Vinext can
 * hydrate at document level, so a second React click handler would undo the
 * first toggle. The visible and accessible labels both follow data-theme.
 */
export const THEME_BOOT_SCRIPT = `(function(){
  if(document.__mechaThemeReady)return;
  document.__mechaThemeReady=true;
  var key='${THEME_STORAGE_KEY}', root=document.documentElement;
  function apply(value,notify){
    var next=value==='tech'?'tech':'default';
    if(root.getAttribute('data-theme')===next)return;
    root.setAttribute('data-theme',next);
    root.style.colorScheme=next==='tech'?'dark':'';
    if(notify)window.dispatchEvent(new Event('${THEME_EVENT}'));
  }
  var saved;
  try{saved=localStorage.getItem(key)}catch(e){}
  apply(saved,false);
  document.addEventListener('click',function(e){
    if(e.defaultPrevented||!e.target.closest||!e.target.closest('button[data-theme-toggle]'))return;
    var next=root.getAttribute('data-theme')==='tech'?'default':'tech';
    try{localStorage.setItem(key,next)}catch(err){}
    apply(next,true);
  });
  window.addEventListener('storage',function(e){
    if(e.key!==null&&e.key!==key)return;
    try{if(e.storageArea===localStorage)apply(localStorage.getItem(key),true)}catch(err){}
  });
})()`;
