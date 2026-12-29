vec4 shade(vec2 uv) {
  float t = u_time * u_set_speed;
  float sc = u_scroll * 0.00028;
  float asp = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = vec2((uv.x - 0.5) * asp, uv.y - 0.5);

  // Deep Atacama zenith void gradient
  float sky = clamp(0.14 + uv.x * 0.44 + (1.0 - uv.y) * 0.34, 0.0, 1.0);
  vec3 col = mix(u_set_void, u_set_zenith, sky * 0.78);

  // Focal radio interferometer aperture centered right of headline column
  vec2 center = vec2(0.30 * asp, 0.02 - sc * 0.14);
  vec2 dp = p - center;
  float r = length(dp);

  // Soft zenith atmospheric nebula glow around aperture center
  float coreGlow = 1.0 - smoothstep(0.0, 0.62, r);
  col = col + u_set_cyan * (coreGlow * coreGlow * 0.14 * u_set_gain);

  // Concentric UV-plane synthesis calibration rings
  float ring1 = 1.0 - smoothstep(0.0, 0.008, abs(r - 0.15));
  float ring2 = 1.0 - smoothstep(0.0, 0.007, abs(r - 0.30));
  float ring3 = 1.0 - smoothstep(0.0, 0.006, abs(r - 0.45));
  float rings = (ring1 * 0.58 + ring2 * 0.42 + ring3 * 0.28) * u_set_gain;
  col = col + u_set_cyan * (rings * 0.52);

  // Crosshair meridian axes clipped cleanly to outer aperture ring
  float apMask = 1.0 - smoothstep(0.44, 0.49, r);
  float axisH = 1.0 - smoothstep(0.0, 0.0035, abs(dp.y));
  float axisV = 1.0 - smoothstep(0.0, 0.0035, abs(dp.x));
  col = col + u_set_cyan * ((axisH + axisV) * apMask * 0.20 * u_set_gain);

  // Slow azimuth radar correlation sweep
  vec2 sweepDir = vec2(cos(t * 0.34), sin(t * 0.34));
  vec2 rayDir = dp / max(r, 0.001);
  float beam = max(0.0, dot(rayDir, sweepDir));
  float b2 = beam * beam;
  float beamSharp = b2 * b2 * b2;
  float sweepGlow = beamSharp * apMask * (1.0 - smoothstep(0.0, 0.47, r)) * 0.48 * u_set_gain;
  col = col + u_set_cyan * sweepGlow;

  // Three phased baseline interference nodes radiating constructive fringes
  float waveSum = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float ang = fi * 2.094 + t * 0.09;
    vec2 dish = center + vec2(cos(ang), sin(ang)) * 0.21;
    float d = length(p - dish);
    float env = 1.0 - smoothstep(0.02, 0.50, d);
    float fringe = 0.5 + 0.5 * sin(d * 28.0 - t * 1.45 + fi * 1.1);
    waveSum = waveSum + fringe * env * env;
    float nodeDot = 1.0 - smoothstep(0.0, 0.020, d);
    col = col + u_set_cyan * (nodeDot * 0.72 * u_set_gain);
  }
  col = col + u_set_cyan * (waveSum * 0.14 * u_set_gain);

  // Telemetry-amber exoplanet transit signal ping orbiting on middle ring
  vec2 target = center + vec2(cos(t * 0.25 + 0.85), sin(t * 0.25 + 0.85)) * 0.30;
  float td = length(p - target);
  float tHalo = 1.0 - smoothstep(0.0, 0.15, td);
  float tCore = 1.0 - smoothstep(0.0, 0.024, td);
  col = col + u_set_amber * ((tHalo * tHalo * 0.45 + tCore * 0.92) * u_set_gain);

  // Secondary dim amber calibration quasar reference beacon
  vec2 cal = center + vec2(-0.34, -0.26);
  float cd = length(p - cal);
  float calDot = 1.0 - smoothstep(0.0, 0.045, cd);
  col = col + u_set_amber * (calDot * calDot * 0.42 * u_set_gain);

  // Left-column readability mask so headline telemetry stays crisp over void black
  float leftShade = 1.0 - smoothstep(0.28, 0.68, uv.x);
  col = mix(col, u_set_void, leftShade * 0.66);

  // On a narrow region the words lie over the aperture too: its light is softened there
  float words = asp > 1.6 ? 0.0 : smoothstep(0.30, 0.36, uv.y);
  col = clamp(col, 0.0, 1.0);
  col = col / (1.0 + words * 2.4 * dot(col, vec3(0.21, 0.72, 0.07)));

  return vec4(clamp(col, 0.0, 1.0), 1.0);
}
