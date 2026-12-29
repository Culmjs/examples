// A ceiling of lamps seen as pools of light, with one slow dark front crossing them.
vec4 shade(vec2 uv) {
  float a = u_resolution.x / u_resolution.y;
  vec2 p = vec2((uv.x - 0.5) * a, uv.y);
  float depth = 1.0 / (0.35 + uv.y);
  float row = sin(depth * 14.0);
  float col = sin(p.x * depth * 9.0);
  float pool = smoothstep(0.1, 1.0, row * row * col * col);
  float front = 0.5 + 0.5 * sin(p.x * 1.6 + uv.y * 1.2 - u_time * u_set_speed);
  float v = clamp(0.18 + pool * front * 0.8 + front * 0.22, 0.0, 1.0);
  return vec4(mix(u_set_low, u_set_high, v), 1.0);
}
