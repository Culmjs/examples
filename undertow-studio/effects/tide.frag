// Slow caustics. The page limits how fast a pixel may change, so every period here is long.
vec4 shade(vec2 uv) {
  vec2 p = vec2(uv.x * u_resolution.x / u_resolution.y, uv.y) * u_set_scale;
  float t = u_time * u_set_speed;
  float v = 0.0;
  for (int i = 0; i < 5; i++) {
    p = vec2(p.x * 1.22 + sin(p.y * 1.7 + t) * 0.7, p.y * 1.22 + sin(p.x * 1.4 - t * 0.7) * 0.7);
    v = v + abs(sin(p.x + p.y * 0.6));
  }
  v = 1.0 - v * 0.2;
  v = smoothstep(0.12, 0.78, v);
  return vec4(mix(u_set_low, u_set_high, v), 1.0);
}
