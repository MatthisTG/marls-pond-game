// The camera only changes when you zoom, so the still parts of the table are drawn once into a picture that keeps its depth.
// Each frame then costs one copy of that picture plus the pieces that can move (layer 1).
export const MOVES = 1;
export function layered({ THREE, renderer, scene, camera }) {
  const still = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const tiny = new THREE.WebGLRenderTarget(1, 1), size = new THREE.Vector2(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), page = new THREE.Scene();
  const copy = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { tColor: { value: still.texture }, tDepth: { value: still.depthTexture } }, depthFunc: THREE.AlwaysDepth,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tColor; uniform highp sampler2D tDepth; varying vec2 vUv;
void main(){ gl_FragColor = vec4(texture2D(tColor, vUv).rgb, 1.0); gl_FragDepth = texture2D(tDepth, vUv).r;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
  copy.frustumCulled = false; page.add(copy);
  scene.traverse((o) => { if (o.isLight) o.layers.enable(MOVES); });
  const plain = new THREE.MeshBasicMaterial();
  let stale = true, patch = null, bakes = 0, patches = 0;
  // Redraw one part of the still picture (fractions of the view, from the top left): enough when one piece is lifted out.
  const mend = () => {
    const [a, b, c, d] = patch, x = Math.floor(Math.max(0, a) * size.x) - 2, y = Math.floor(Math.max(0, 1 - d) * size.y) - 2, w = Math.ceil(Math.min(1, c) * size.x) + 2 - x, h = Math.ceil(Math.min(1, 1 - b) * size.y) + 2 - y;
    if (w > 0 && h > 0) { still.scissor.set(Math.max(0, x), Math.max(0, y), w, h); still.scissorTest = true; camera.layers.set(0); renderer.setRenderTarget(still); renderer.render(scene, camera); renderer.setRenderTarget(null); still.scissorTest = false; patches++; }
    patch = null;
  };
  const bake = () => {
    camera.layers.set(0); camera.layers.enable(MOVES);            // shadows of everything, moving pieces included
    renderer.shadowMap.needsUpdate = true; scene.overrideMaterial = plain; renderer.setRenderTarget(tiny); renderer.render(scene, camera); scene.overrideMaterial = null;
    camera.layers.set(0); renderer.setRenderTarget(still); renderer.render(scene, camera); renderer.setRenderTarget(null);
    stale = false; patch = null; bakes++;
  };
  return {
    refresh() { stale = true; }, bakes: () => [bakes, patches],
    touch(b) { patch = patch ? [Math.min(patch[0], b[0]), Math.min(patch[1], b[1]), Math.max(patch[2], b[2]), Math.max(patch[3], b[3])] : [...b]; },
    draw() {
      renderer.getDrawingBufferSize(size); renderer.shadowMap.needsUpdate = false;
      if (still.width !== size.x || still.height !== size.y) { still.setSize(size.x, size.y); stale = true; }
      if (stale) bake(); else if (patch) mend();
      const back = scene.background, auto = renderer.autoClear;
      renderer.autoClear = false; renderer.clear(); renderer.render(page, flat);
      scene.background = null; camera.layers.set(MOVES); renderer.render(scene, camera);
      scene.background = back; renderer.autoClear = auto; camera.layers.set(0);
    },
  };
}
