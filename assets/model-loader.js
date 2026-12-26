/* Shared GLB loading: binary on web hosts; script payloads for file:// previews. */
(function () {
  'use strict';
  const models = {
    shark: 'SHARK', bait: 'BAIT', yellowtail: 'YELLOW',
    barracuda: 'CUDA', stingray: 'STINGRAY',
    grouper: 'GROUPER', hogfish: 'HOGFISH', lobster: 'LOBSTER', 'great-white': 'GREAT_WHITE'
  };
  const pending = new Map();

  function localBytes(id) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const key = 'MEG_' + models[id] + '_G64';
      script.src = 'assets/models/' + id + '.js';
      function cleanup() { delete window[key]; script.remove(); }
      script.onload = () => {
        try {
          const binary = atob(window[key]);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          cleanup();
          resolve(bytes.buffer);
        } catch (error) { cleanup(); reject(error); }
      };
      script.onerror = () => { cleanup(); reject(new Error('Could not load model: ' + id)); };
      document.head.appendChild(script);
    });
  }

  async function parse(THREE, id) {
    let buffer;
    if (window.location.protocol === 'file:') buffer = await localBytes(id);
    else {
      const response = await fetch('assets/models/' + id + '.glb');
      if (!response.ok) throw new Error('Model request failed: ' + id + ' (' + response.status + ')');
      buffer = await response.arrayBuffer();
    }
    const header = new DataView(buffer);
    if (buffer.byteLength < 12 || header.getUint32(0, true) !== 0x46546c67 ||
        header.getUint32(4, true) !== 2 || header.getUint32(8, true) !== buffer.byteLength) {
      throw new Error('Invalid GLB: ' + id);
    }
    return new Promise((resolve, reject) => {
      new THREE.GLTFLoader().parse(buffer, '', resolve, reject);
    });
  }

  window.MegModelAssets = Object.freeze({
    load(THREE, id, onLoad, onError) {
      if (!Object.prototype.hasOwnProperty.call(models, id)) {
        const error = new Error('Unknown model: ' + id);
        if (onError) { onError(error); return Promise.resolve(null); }
        return Promise.reject(error);
      }
      if (!pending.has(id)) {
        pending.set(id, parse(THREE, id).catch(error => { pending.delete(id); throw error; }));
      }
      return pending.get(id).then(model => { if (onLoad) onLoad(model); return model; })
        .catch(error => { if (onError) { onError(error); return null; } throw error; });
    }
  });
})();
