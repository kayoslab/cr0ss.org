struct Params {
  time: f32,
  aspect: f32,
  pointer: vec2f,
  pointer_strength: f32,
  dark: f32,
}

@group(0) @binding(0) var<uniform> params: Params;

fn hash21(p: vec2f) -> f32 {
  var q = fract(p * vec2f(123.34, 456.21));
  q += dot(q, q + 45.32);
  return fract(q.x * q.y);
}

fn value_noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  let a = hash21(i);
  let b = hash21(i + vec2f(1.0, 0.0));
  let c = hash21(i + vec2f(0.0, 1.0));
  let d = hash21(i + vec2f(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

fn fbm(p_in: vec2f) -> f32 {
  var p = p_in;
  var sum = 0.0;
  var amplitude = 0.5;
  for (var i = 0; i < 4; i += 1) {
    sum += amplitude * value_noise(p);
    p = p * 2.03 + vec2f(11.3, 7.7);
    amplitude *= 0.5;
  }
  return sum;
}

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let aspect = max(params.aspect, 0.001);
  let p = (uv - vec2f(0.5)) * vec2f(aspect, 1.0);
  let pointer = (params.pointer - vec2f(0.5)) * vec2f(aspect, 1.0);
  let t = params.time;

  let d = distance(p, pointer);
  let influence = exp(-d * d * 5.5) * params.pointer_strength;

  // Two fbm layers give the contours a slow tectonic drift.
  let q = p * 1.25;
  let warp = vec2f(
    fbm(q + vec2f(1.7, 9.2) + vec2f(0.0, t * 0.035)),
    fbm(q + vec2f(8.3, 2.8) - vec2f(t * 0.028, 0.0))
  );
  let field = fbm(q * 1.45 + warp * 1.35 + vec2f(0.0, t * 0.018));
  let ripple = sin(d * 22.0 - t * 1.9) * influence * 0.22;
  let contours = field * 4.2 + ripple;

  let band = fract(contours);
  let edge = min(band, 1.0 - band);
  let line = 1.0 - smoothstep(0.0, 0.045, edge);

  // Faint micro-contours add depth without turning into noise.
  let fine = fract(contours * 3.0 + 0.35);
  let fine_edge = min(fine, 1.0 - fine);
  let hairline = (1.0 - smoothstep(0.0, 0.12, fine_edge)) * 0.12;

  let radial = length(p);
  let vignette = smoothstep(1.15, 0.25, radial);
  let glow = exp(-dot(p, p) * 1.35) * 0.07;
  let base = 0.012 + 0.035 * field + glow;
  let silver =
    line * (0.34 + 0.30 * field + 0.30 * influence) +
    hairline * (0.5 + influence);
  let grain =
    (hash21(uv * vec2f(920.0, 920.0) + vec2f(t * 0.7, 0.0)) - 0.5) * 0.018;

  // Dark mode: pale silver contours on near-black glass.
  let luminance = (base + silver + grain) * (0.55 + 0.45 * vignette);
  let dark_color = vec3f(luminance) * vec3f(0.96, 0.98, 1.0);

  // Light mode: warm paper with ink contours, echoing the editorial surfaces.
  let paper = vec3f(0.957, 0.951, 0.937);
  let ink = vec3f(0.065, 0.065, 0.06);
  let paper_wash = paper - vec3f((base - 0.012) * 0.35);
  let ink_mix = clamp(silver * 1.15 + (base - 0.012) * 0.6 + grain * 0.6, 0.0, 0.86);
  let light_color = mix(paper_wash, ink, ink_mix) * (0.95 + 0.05 * vignette);

  let color = mix(light_color, dark_color, clamp(params.dark, 0.0, 1.0));
  return vec4f(clamp(color, vec3f(0.0), vec3f(1.0)), 1.0);
}
