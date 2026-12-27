// Both objects use the same camera and studio lighting, in view space.
const vertexSource = `#version 300 es
layout(location = 0) in vec3 point;
layout(location = 1) in vec3 normal;
uniform vec3 angles;
uniform vec2 scale;
uniform float lens;
out vec3 position;
out vec3 surface;
out vec3 model;

mat2 rotation(float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c, s, -s, c);
}

vec3 rotate(vec3 vector) {
  vector.yz = rotation(angles.x) * vector.yz;
  vector.zx = rotation(angles.y) * vector.zx;
  vector.xy = rotation(angles.z) * vector.xy;
  return vector;
}

void main() {
  model = point;
  position = rotate(point);
  surface = rotate(normal);
  gl_Position = vec4(position.xy * scale, -position.z * 0.3, 1.0 - position.z / lens);
}
`;

const fragmentSource = `#version 300 es
precision highp float;
in vec3 position;
in vec3 surface;
in vec3 model;
uniform vec2 light;
uniform float lens;
uniform bool metal;
uniform bool touchMetal;
out vec4 color;

const vec3 lilac = vec3(.79, .39, 1.);
const vec3 white = vec3(1., .974, 1.);
const vec3 silver = vec3(.80, .75, .88);

// Anti-aliased strip lights. A soft skirt surrounds the brighter central panel.
float strip(float distance, float width, float feather) {
  float blur = feather + min(.7 * fwidth(distance), .08);
  return (1. - smoothstep(max(width - blur, 0.), width + blur, abs(distance))) * min(1., (2. * width + feather) / blur);
}

vec3 studio(vec3 ray) {
  vec3 r = normalize(ray + .30 * position - vec3(light, 0.));
  float top = r.y + .28 * r.x - .14 * r.z - .48;
  float side = r.x - .33 * r.z + .08 * r.y + .76;
  float bottom = r.y - .30 * r.x + .61;
  vec3 result = silver * (.28 * strip(top - .22, .21, .22)
                       + .40 * strip(side, .09, .09));
  result += white * (1.1 * strip(top, .028, .009)
                   + .58 * strip(top + .074, .005, .006)
                   + .62 * strip(side + .07, .007, .01));
  result += lilac * (.68 * strip(bottom, .085, .12)
                   + .34 * strip(r.z + .38 * r.y + .1, .075, .09));
  result += white * (.75 * strip(bottom + .055, .008, .016)
                   + .69 * strip(r.x + .3 * r.y - .85, .009, .008));
  float rail = r.x + .56 * r.y - .71 * r.z + .42;
  result += silver * strip(rail, .05, .027) * smoothstep(.1, .9, r.y);
  result += white * strip(rail + .08, .01, .006) * .68;
  return result;
}

vec3 glass(vec3 eye, vec3 n, float edge) {
  vec3 reflection = reflect(-eye, n);
  vec3 transmitted = refract(-eye, n, .66);
  // Approximate the second interface of the curved lens with a reversed normal.
  vec3 back = normalize(vec3(n.xy - .48 * model.xy, -n.z));
  vec3 bounce = reflect(transmitted, back);
  vec3 inner = studio(bounce);
  float thickness = abs(model.z);
  float refraction = dot(reflection, vec3(.34, .42, .91)) + .86 * thickness;
  float facet = refraction + .024 * sin(6. * model.x + 3. * model.y);
  float band = model.y + .32 * model.x - .55 * n.y + .3 * reflection.y;
  float caustic = bounce.y + .4 * bounce.x + .38 * position.y - light.y;
  vec3 dispersion = vec3(strip(caustic - .012, .012, .009),
                         strip(caustic, .012, .008),
                         strip(caustic + .012, .012, .009));
  float wash = smoothstep(-.68, .68, -position.y + .24 * n.x);
  float pool = strip(caustic + .34, .27, .33);
  vec3 base = mix(vec3(.065, .043, .092), vec3(.154, .062, .20), wash);
  base += lilac * (.15 * pool + .34 * strip(caustic + .47, .065, .14));
  base += .075 * silver * (n.z * n.z) + .13 * dispersion;
  base *= .58 + .45 * smoothstep(-.8, .75, refraction);
  base += lilac * (.48 * strip(band + .93, .12, .34) + .13 * strip(facet - .8, .08, .08));
  base += silver * (.24 * strip(facet - 1., .04, .1) + .21 * strip(facet - 1.094, .005, .005));
  base += inner * vec3(.37, .31, .46);
  vec3 highlights = studio(reflection);
  float rim = pow(edge, 4.);
  return base * (1. - .62 * edge) + highlights * (.83 + .54 * edge)
         + rim * vec3(1.05, .86, 1.15);
}

vec3 titanium(vec3 eye, vec3 n, float edge) {
  vec3 ray = reflect(-eye, n);
  float x = model.x + light.x;
  float ribbon = ray.y + .13 * sin(x * 5.) + .42 * model.y - light.y;
  vec3 ink = vec3(.034, .026, .05);
  vec3 face = ink + .14 * silver * strip(ribbon - .28, .09, .12);
  face += .22 * lilac * strip(ribbon - .06, .08, .1);
  face += .17 * silver * strip(x + .52 - .33 * model.y, .025, .09);
  if (touchMetal) {
    // A soft, diagonal strip light travels over the face as it settles.
    float band = model.x - .58 * model.y - .60 * light.x;
    face += .29 * silver * strip(band + .39, .055, .15)
          + .14 * lilac * strip(band - .46, .12, .19)
          + .16 * silver * strip(model.y - .17 + .045 * sin(6. * x), .025, .06);
  }
  vec3 bevel = studio(ray) + .19 * silver + .16 * lilac * (1. - n.y);
  return mix(face, bevel, smoothstep(.005, .33, edge)) + white * .28 * pow(edge, 4.);
}

void main() {
  vec3 eye = normalize(vec3(0., 0., lens) - position);
  vec3 n = normalize(surface);
  float edge = 1. - clamp(dot(eye, n), 0., 1.);
  vec3 value = metal ? titanium(eye, n, edge) : glass(eye, n, edge);
  color = vec4(value, 1.);
}
`;

const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });

if (gl) start();

function compile(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader));
  }
  return shader;
}

function createProgram() {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
  }
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  return Object.fromEntries(['angles', 'light', 'scale', 'lens', 'metal', 'touchMetal'].map(name =>
    [name, gl.getUniformLocation(program, name)]));
}

// The first four bytes hold the vertex count. Each vertex packs position and normal.
function upload(data) {
  const count = new DataView(data).getUint32(0, true);
  const indices = new Uint16Array(data, 4 + 12 * count);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Int16Array(data, 4, count * 6), gl.STATIC_DRAW);
  for (const index of [0, 1]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, 3, gl.SHORT, true, 12, 6 * index);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  return { vao, count: indices.length };
}

function start() {
  const scenes = [
    { host: document.querySelector('.crystal'), file: 'mark.mesh', metal: false },
    { host: document.querySelector('.signature'), file: 'wordmark.mesh', metal: true },
  ];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width: 760px), (pointer: coarse)');
  let active;
  let uniforms;
  let frame;
  let lastTime = 0;
  let clock = 0;
  let x = 0;
  let y = 0;
  let aimX = 0;
  let aimY = 0;
  let scroll = 0;
  let reveal = 0;

  async function prepare(scene) {
    try {
      const response = await fetch('./assets/' + scene.file);
      if (!response.ok) throw new Error('Mesh unavailable: ' + scene.file);
      scene.data = await response.arrayBuffer();
      if (gl.isContextLost()) return;
      uniforms ??= createProgram();
      scene.mesh = upload(scene.data);
      chooseScene();
    } catch (error) {
      console.warn('Dufro: using still artwork.', error);
    }
  }

  function schedule() {
    if (!frame && active && !document.hidden && !gl.isContextLost()) {
      frame = requestAnimationFrame(draw);
    }
  }

  function resize() {
    if (!active) return;
    const density = Math.min(Math.max(devicePixelRatio, active.metal ? 1.35 : 1), 1.8, 1850 / canvas.clientWidth);
    const width = Math.round(canvas.clientWidth * density);
    const height = Math.round(canvas.clientHeight * density);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    scrollPosition();
    schedule();
  }

  function scrollPosition() {
    if (!active) return;
    const box = active.host.getBoundingClientRect();
    if (active.metal && phone.matches) {
      // Use the actual space left below the wordmark. Rubber-banding past
      // the footer and a changing address bar must never reverse its tilt.
      const bottom = active.section.getBoundingClientRect().bottom;
      const remaining = bottom - document.documentElement.clientHeight;
      scroll = remaining < 1 ? 0 : Math.min(1, remaining / Math.max(1, box.height));
      return;
    }
    const progress = active.metal
      ? (box.top + box.height * .5 - innerHeight * .74) / (innerHeight * .45)
      : -active.section.getBoundingClientRect().top / (active.section.offsetHeight * .76);
    scroll = Math.max(0, Math.min(1, progress));
  }

  function chooseScene() {
    const next = scenes.find(scene => scene.visible && scene.mesh);
    if (next === active) return;
    if (active) active.host.classList.remove('has-model');
    canvas.remove();
    cancelAnimationFrame(frame);
    frame = 0;
    active = next;
    if (!active) return;
    x = y = aimX = aimY = 0;
    active.host.append(canvas);
    if (active.metal) canvas.style.transform = '';
    resize();
    reveal = scroll;
  }

  function draw(time) {
    frame = 0;
    const elapsed = (time - lastTime) * .001;
    const dt = Math.min(elapsed, .05);
    lastTime = time;
    const still = reduced.matches;
    if (!still) clock += dt;
    const phase = still ? 0 : clock;
    const progress = still ? 0 : scroll;
    const damping = 1 - Math.exp(-7 * dt);
    x = still ? 0 : x + (aimX - x) * damping;
    y = still ? 0 : y + (aimY - y) * damping;
    const drift = Math.sin(phase * .72);
    const { metal, mesh, host } = active;
    const touchMetal = metal && phone.matches;
    if (touchMetal) {
      reveal = still ? 0 : reveal + (progress - reveal) * (1 - Math.exp(-11 * elapsed));
    }
    gl.uniform1i(uniforms.touchMetal, Number(touchMetal));
    const zoom = metal ? .97 : .66 - .12 * progress ** 2;
    gl.uniform2f(uniforms.scale, zoom, zoom * canvas.width / canvas.height);
    gl.uniform1i(uniforms.metal, Number(metal));
    gl.uniform1f(uniforms.lens, metal ? 9 : 8);
    if (metal) {
      const tilt = touchMetal ? -.13 - .64 * reveal : -.25 + y * .14 - progress * .65;
      gl.uniform3f(uniforms.angles, tilt, .065 * x, 0);
    } else {
      const turn = progress * (1.45 - .45 * progress);
      const retreat = 1 - turn;
      gl.uniform3f(uniforms.angles, -.225 + .32 * y * retreat + drift * .044 - .46 * turn,
        .36 + x * .43 * retreat + .08 * Math.sin(phase * .54) + 3.9 * turn,
        .20 + drift * .036 - turn * .76);
      canvas.style.transform = 'translate3d(' + (progress * 13) + '%, ' + (-progress * 38) + '%, 0)';
    }
    if (touchMetal) {
      gl.uniform2f(uniforms.light, .42 * Math.sin(phase * .58) - .82 * reveal, .14 + .075 * drift);
    } else {
      gl.uniform2f(uniforms.light, x * .33 + .15 * drift, .26 * y + .09 * Math.sin(phase * .93));
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
    if (!host.classList.contains('has-model')) host.classList.add('has-model');
    if (!still) schedule();
  }

  const preload = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      preload.unobserve(entry.target);
      prepare(scenes.find(scene => scene.host === entry.target));
    }
  }, { rootMargin: '850px' });
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      scenes.find(scene => scene.host === entry.target).visible = entry.isIntersecting;
    }
    chooseScene();
  }, { rootMargin: '0px 0px 120px' });

  for (const scene of scenes) {
    scene.section = scene.host.closest('section, footer');
    preload.observe(scene.host);
    visibility.observe(scene.host);
  }

  // The navigation sits above the hero. Crossing it should not reset the light.
  document.addEventListener('pointermove', event => {
    if (!active || event.pointerType === 'touch' || reduced.matches) return;
    const rect = active.section.getBoundingClientRect();
    if (event.clientY < rect.top || event.clientY > rect.bottom) {
      aimX = aimY = 0;
      return;
    }
    aimX = (event.clientX - rect.left) / rect.width * 2 - 1;
    aimY = (event.clientY - rect.top) / rect.height * 2 - 1;
  });
  document.documentElement.addEventListener('pointerleave', () => { aimX = aimY = 0; });

  new ResizeObserver(resize).observe(canvas);
  window.addEventListener('scroll', scrollPosition, { passive: true });
  window.addEventListener('resize', scrollPosition, { passive: true });
  reduced.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    for (const scene of scenes) scene.mesh = null;
    chooseScene();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    uniforms = createProgram();
    for (const scene of scenes) {
      if (scene.data) scene.mesh = upload(scene.data);
    }
    chooseScene();
  });
}
