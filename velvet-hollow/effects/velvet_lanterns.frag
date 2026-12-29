vec4 shade(vec2 uv) {
  float t = u_time * u_set_speed;
  float sc = u_scroll * 0.00035;
  float asp = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = vec2((uv.x - 0.5) * asp, uv.y - 0.5);

  // Deep twilight plum canopy gradient
  vec3 col = mix(u_set_bg, u_set_plum, clamp(1.0 - uv.y * 0.85, 0.0, 1.0) * 0.65);

  // Soft cathedral moonlit aura framed on the right half
  float md = length(p - vec2(0.32 * asp, 0.14 - sc * 0.15));
  float mh = 1.0 - smoothstep(0.06, 0.96, md);
  col = col + u_set_teal * (mh * mh * 0.24 * u_set_glow);

  // Rolling atmospheric twilight mist ribbons
  float w1 = sin(uv.x * 5.0 + t * 0.34 + sin(uv.y * 3.2 - t * 0.18));
  float w2 = cos(uv.x * 7.8 - t * 0.25 + uv.y * 4.4);
  float band = smoothstep(0.0, 0.42, uv.y) * (1.0 - smoothstep(0.38, 0.94, uv.y));
  float mist = (0.5 + 0.3 * w1 + 0.2 * w2) * band;
  col = mix(col, u_set_plum * 1.4, mist * 0.42) + u_set_teal * (mist * (1.0 - uv.y) * 0.16 * u_set_glow);

  // Five drifting bioluminescent lantern spores (3 amber, 2 moonlit teal)
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float ox = sin(t * 0.24 + fi * 1.37) * (0.36 * asp) + (fi - 2.0) * 0.17 * asp;
    float oy = cos(t * 0.21 + fi * 2.13) * 0.28 - sc * 0.22;
    float d = length(p - vec2(ox, oy));
    float halo = 1.0 - smoothstep(0.0, 0.27, d);
    float core = 1.0 - smoothstep(0.0, 0.048, d);
    vec3 oc = i < 3 ? u_set_amber : u_set_teal;
    col = col + oc * ((halo * halo * 0.34 + core * 0.58) * u_set_glow);
  }

  // Framing vignette so foreground parchment ink stays legible
  float vig = smoothstep(0.38, 1.15, length(p * vec2(0.85, 1.25)));
  col = mix(col, u_set_bg * 0.72, vig * 0.58);

  // The words fill the left on a wide region and the top on a narrow one: a bright lantern is softened there
  float words = asp > 1.4 ? 1.0 - smoothstep(0.58, 0.74, uv.x) : smoothstep(0.32, 0.40, uv.y);
  col = clamp(col, 0.0, 1.0);
  col = col / (1.0 + words * 2.4 * dot(col, vec3(0.21, 0.72, 0.07)));

  return vec4(clamp(col, 0.0, 1.0), 1.0);
}
