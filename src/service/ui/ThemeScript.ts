/** Runs in <head> before the first paint, so the stored theme never flashes. */
export default class ThemeScript {
    static readonly STORAGE_KEY = 'meter-reader-theme';

    static source(): string {
        return `(function(){try{var c=localStorage.getItem('${ThemeScript.STORAGE_KEY}');if(c!=='light'&&c!=='dark'){c='system';}var d=c==='system'?(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):c;var h=document.documentElement;h.setAttribute('data-theme',d);h.setAttribute('data-theme-choice',c);}catch(e){}})();`;
    }
}
