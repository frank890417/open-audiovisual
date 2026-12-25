// @openav/world-webtoe — perform a WebToe patch as an openav World.
//
// WebToe (https://webtoe.openaudiovisual.com · github.com/frank890417/WebToe)
// is the sister project: a web-native, node-based dataflow engine that speaks
// TouchDesigner. This adapter embeds the WebToe app in an iframe and streams
// resolved openav params into it every frame via postMessage; inside the patch,
// any parameter written as  ext('name', fallback)  listens.
//
//   stage.register(webtoeWorld({
//     project: new URL('./garden.webtoe.json', import.meta.url).href,
//     params: [
//       { key: 'speed', min: 0, max: 1, def: 0.5 },
//       { key: 'hue',   min: 0, max: 360, def: 205 },
//     ],
//   }));
//
// The contract stays pure: the World reads params, never inputs. Which knob,
// hand, or timeline drives 'speed' is the mapper's business — same as any World.

// An https page may not read a file off http://localhost or a LAN address: Chrome refuses it without asking (an iframe has no
// prompt of its own), Safari calls it mixed content. So on `node serve.js` the app never got the patch and showed its own
// default one instead. This page can read the file, so it does, and hands the text over in a message.
const needsHandover = (project, app, here) => new URL(project, here).protocol === 'http:' && new URL(app, here).protocol === 'https:';
const dataUrl = (text) => 'data:application/json;charset=utf-8,' + encodeURIComponent(text);

export function webtoeWorld({
  name = 'webtoe',
  app = 'https://webtoe.openaudiovisual.com/',
  project = null,          // URL of a .webtoe.json (on another https origin: CORS must allow the app)
  params = [],             // openav param schema; keys are the ext() names in the patch
  extra = null,            // (state, out) => void — derive additional ext values per frame
} = {}) {
  return {
    name,
    params,
    init({ container }) {
      this.frame = document.createElement('iframe');
      const src = new URL(app);
      let patch = null;
      if (project && needsHandover(project, src.href, location.href)) {
        patch = fetch(project).then((r) => { if (!r.ok) throw new Error(`${r.status} ${r.statusText}`.trim()); return r.text(); });
        patch.catch((e) => console.error(`[webtoe] could not read the patch ${project}: ${e.message}. Check the project address; WebToe shows its own default patch meanwhile.`));
      } else if (project) src.searchParams.set('project', project);
      const frame = this.frame;
      frame.addEventListener('load', () => {
        this._last = {};                       // what was posted before the app listened is lost: send every value again
        patch?.then((text) => frame.contentWindow?.postMessage({ type: 'webtoe:load', url: dataUrl(text) }, '*'), () => {});
      });
      this.frame.src = src.href;
      this.frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#000;';
      this.frame.allow = 'camera; microphone';
      container.appendChild(this.frame);
      this._last = {};
    },
    update(dt, state) {
      const win = this.frame?.contentWindow;
      if (!win) return;
      const values = { ...state };
      if (extra) extra(state, values);
      // send only when something moved — patches cook regardless, no need to spam
      let changed = false;
      for (const k of Object.keys(values)) if (values[k] !== this._last[k]) { changed = true; break; }
      if (!changed) return;
      this._last = values;
      try { win.postMessage({ type: 'webtoe:ext', values }, '*'); } catch (e) {}
    },
    render() { /* the iframe paints itself */ },
    dispose() { this.frame?.remove(); this.frame = null; },
  };
}
