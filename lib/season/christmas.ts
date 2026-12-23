/**
 * Runs in <head> before the first paint and marks <html data-season="christmas"> from Dec 15
 * to Jan 6, so static pages switch to the Christmas look without a flash. Same rule as
 * resolveTheme (game/themes/resolveTheme.ts); tests/season.test.ts keeps the two in step.
 */
export const SEASON_SCRIPT = `(function(){try{var f=new URLSearchParams(location.search).get("theme"),d=new Date(),m=d.getMonth(),n=d.getDate();if(f==="christmas"||(f!=="default"&&((m===11&&n>=15)||(m===0&&n<=6))))document.documentElement.dataset.season="christmas"}catch(e){}})()`;

/** True when this page load is in the Christmas look. Browser only. */
export function isChristmasPage(): boolean {
  return document.documentElement.dataset.season === "christmas";
}
