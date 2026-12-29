// Two low tones in one room: where the pressure waves meet, the light stands still.
vec4 shade(vec2 uv) {
  float a = u_resolution.x / u_resolution.y;
  vec2 p = vec2(uv.x * a, uv.y);
  float t = u_time * u_set_speed;
  float d1 = length(p - vec2(a * 0.12, 0.2));
  float d2 = length(p - vec2(a * 0.88, 0.75));
  float w = sin(d1 * u_set_tone - t) + sin(d2 * u_set_tone * 1.06 + t * 0.8);
  float n = texture(u_noise, p * 3.0).r * 0.05;
  float v = smoothstep(0.0, 1.9, abs(w)) + n;
  return vec4(mix(u_set_low, u_set_high, clamp(v, 0.0, 1.0)), 1.0);
}
