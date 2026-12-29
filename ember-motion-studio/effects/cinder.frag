// Slow heat: warped sine folds dragged upward, brightest at the floor, bent toward the pointer.
// u_noise is sampled in hard blocks, so the folds are made of sines instead.
vec4 shade(vec2 uv) {
  vec2 p = vec2(uv.x * u_resolution.x / u_resolution.y, uv.y) * u_set_scale;
  float t = u_time * u_set_speed;
  p = vec2(p.x, p.y - t * 0.35);
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    p = vec2(p.x * 1.6 + sin(p.y * 1.9 + t * 0.6) * 0.8, p.y * 1.5 + sin(p.x * 1.7 - t * 0.4) * 0.8);
    v = v + (sin(p.x) * cos(p.y) * 0.5 + 0.5) * a;
    a = a * 0.6;
  }
  float d = length(uv - u_pointer);
  float heat = v * 0.95 - uv.y * 0.62 + (1.0 - smoothstep(0.0, 0.5, d)) * 0.14;
  vec3 c = mix(u_set_low, u_set_mid, smoothstep(0.12, 0.5, heat));
  // The words are cream and end 600 px from the left: only the red is dark enough under them, so the orange fades out there
  float words = (1.0 - smoothstep(600.0, 1100.0, uv.x * u_resolution.x)) * smoothstep(-0.06, 0.15, uv.y);
  c = mix(c, u_set_high, smoothstep(0.5, 0.82, heat) * (1.0 - words));
  return vec4(c, 1.0);
}
