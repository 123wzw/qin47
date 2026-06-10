export const TERRAIN_VERTEX_SHADER = `#version 300 es

precision highp float;

in vec3 a_position;
in vec3 a_normal;
in vec3 a_color;
in vec2 a_uv;

uniform mat4 u_modelMatrix;
uniform mat4 u_viewMatrix;
uniform mat4 u_projectionMatrix;
uniform mat4 u_normalMatrix;

out vec3 v_position;
out vec3 v_normal;
out vec3 v_color;
out vec2 v_uv;
out float v_height;

void main() {
  vec4 worldPos = u_modelMatrix * vec4(a_position, 1.0);
  v_position = worldPos.xyz;
  v_height = a_position.y;
  
  v_normal = mat3(u_normalMatrix) * a_normal;
  v_color = a_color;
  v_uv = a_uv;
  
  gl_Position = u_projectionMatrix * u_viewMatrix * worldPos;
}
`;

export const TERRAIN_FRAGMENT_SHADER = `#version 300 es

precision highp float;

in vec3 v_position;
in vec3 v_normal;
in vec3 v_color;
in vec2 v_uv;
in float v_height;

uniform vec3 u_lightDirection;
uniform vec3 u_lightColor;
uniform vec3 u_ambientColor;
uniform float u_ambientStrength;
uniform float u_seaLevel;
uniform float u_maxHeight;

out vec4 fragColor;

void main() {
  vec3 normal = normalize(v_normal);
  vec3 lightDir = normalize(u_lightDirection);
  
  float diff = max(dot(normal, lightDir), 0.0);
  vec3 diffuse = diff * u_lightColor;
  
  vec3 ambient = u_ambientColor * u_ambientStrength;
  
  float heightFactor = v_height / u_maxHeight;
  
  vec3 terrainColor = v_color;
  
  float slope = 1.0 - normal.y;
  vec3 rockColor = vec3(0.5, 0.48, 0.45);
  float rockBlend = smoothstep(0.4, 0.7, slope);
  terrainColor = mix(terrainColor, rockColor, rockBlend * 0.5);
  
  if (v_height < u_seaLevel) {
    float depth = u_seaLevel - v_height;
    float depthFactor = smoothstep(0.0, 20.0, depth);
    vec3 waterColor = vec3(0.1, 0.3, 0.6);
    terrainColor = mix(terrainColor, waterColor, depthFactor * 0.6);
  }
  
  if (v_height > u_maxHeight * 0.8 && slope < 0.3) {
    float snowFactor = smoothstep(u_maxHeight * 0.75, u_maxHeight * 0.9, v_height);
    vec3 snowColor = vec3(0.95, 0.95, 1.0);
    terrainColor = mix(terrainColor, snowColor, snowFactor * (1.0 - slope * 2.0));
  }
  
  vec3 resultColor = (ambient + diffuse) * terrainColor;
  
  float fogDensity = 0.0008;
  float dist = length(v_position - vec3(0.0, v_height, 0.0));
  float fogFactor = 1.0 - exp(-fogDensity * fogDensity * dist * dist);
  fogFactor = clamp(fogFactor, 0.0, 0.6);
  vec3 fogColor = vec3(0.75, 0.8, 0.85);
  resultColor = mix(resultColor, fogColor, fogFactor);
  
  fragColor = vec4(resultColor, 1.0);
}
`;

export const WIREFRAME_VERTEX_SHADER = `#version 300 es

precision highp float;

in vec3 a_position;
in vec3 a_color;

uniform mat4 u_modelMatrix;
uniform mat4 u_viewMatrix;
uniform mat4 u_projectionMatrix;

out vec3 v_color;

void main() {
  v_color = a_color;
  vec4 worldPos = u_modelMatrix * vec4(a_position, 1.0);
  gl_Position = u_projectionMatrix * u_viewMatrix * worldPos;
}
`;

export const WIREFRAME_FRAGMENT_SHADER = `#version 300 es

precision highp float;

in vec3 v_color;

uniform vec3 u_lineColor;

out vec4 fragColor;

void main() {
  fragColor = vec4(u_lineColor, 1.0);
}
`;

export const SKY_VERTEX_SHADER = `#version 300 es

precision highp float;

in vec3 a_position;

uniform mat4 u_projectionMatrix;
uniform mat4 u_viewMatrix;

out vec3 v_direction;

void main() {
  v_direction = a_position;
  mat4 viewNoTranslation = u_viewMatrix;
  viewNoTranslation[3] = vec4(0.0, 0.0, 0.0, 1.0);
  gl_Position = (u_projectionMatrix * viewNoTranslation * vec4(a_position, 1.0)).xyww;
}
`;

export const SKY_FRAGMENT_SHADER = `#version 300 es

precision highp float;

in vec3 v_direction;

uniform vec3 u_sunDirection;
uniform float u_timeOfDay;

out vec4 fragColor;

void main() {
  vec3 dir = normalize(v_direction);
  
  float sunHeight = u_sunDirection.y;
  
  vec3 horizonColor = vec3(0.8, 0.6, 0.5);
  vec3 zenithColor = vec3(0.3, 0.5, 0.8);
  vec3 nightHorizon = vec3(0.05, 0.05, 0.15);
  vec3 nightZenith = vec3(0.02, 0.02, 0.08);
  
  float dayFactor = smoothstep(-0.2, 0.3, sunHeight);
  
  vec3 topColor = mix(nightZenith, zenithColor, dayFactor);
  vec3 bottomColor = mix(nightHorizon, horizonColor, dayFactor);
  
  float heightFactor = smoothstep(-0.2, 0.8, dir.y);
  vec3 skyColor = mix(bottomColor, topColor, heightFactor);
  
  float sunDot = max(dot(dir, normalize(u_sunDirection)), 0.0);
  float sunDisc = smoothstep(0.995, 0.999, sunDot);
  vec3 sunColor = vec3(1.0, 0.95, 0.8);
  skyColor += sunColor * sunDisc * dayFactor;
  
  float sunGlow = pow(sunDot, 32.0) * 0.3;
  skyColor += sunColor * sunGlow * dayFactor;
  
  float stars = 0.0;
  if (dayFactor < 0.5) {
    vec3 starDir = normalize(dir) * 100.0;
    float starNoise = fract(sin(dot(floor(starDir), vec3(12.9898, 78.233, 45.543))) * 43758.5453);
    stars = step(0.995, starNoise) * (1.0 - dayFactor * 2.0);
    skyColor += vec3(stars);
  }
  
  fragColor = vec4(skyColor, 1.0);
}
`;

export const WATER_VERTEX_SHADER = `#version 300 es

precision highp float;

in vec3 a_position;
in vec2 a_uv;

uniform mat4 u_modelMatrix;
uniform mat4 u_viewMatrix;
uniform mat4 u_projectionMatrix;
uniform float u_time;
uniform float u_waveHeight;
uniform float u_waveSpeed;

out vec3 v_position;
out vec3 v_normal;
out vec2 v_uv;

void main() {
  vec3 pos = a_position;
  
  float wave1 = sin(pos.x * 0.1 + u_time * u_waveSpeed) * u_waveHeight;
  float wave2 = sin(pos.z * 0.15 + u_time * u_waveSpeed * 0.7) * u_waveHeight * 0.7;
  pos.y += wave1 + wave2;
  
  float dx = cos(pos.x * 0.1 + u_time * u_waveSpeed) * 0.1 * u_waveHeight;
  float dz = cos(pos.z * 0.15 + u_time * u_waveSpeed * 0.7) * 0.15 * u_waveHeight * 0.7;
  
  vec3 normal = normalize(vec3(-dx, 1.0, -dz));
  
  vec4 worldPos = u_modelMatrix * vec4(pos, 1.0);
  v_position = worldPos.xyz;
  v_normal = normal;
  v_uv = a_uv;
  
  gl_Position = u_projectionMatrix * u_viewMatrix * worldPos;
}
`;

export const WATER_FRAGMENT_SHADER = `#version 300 es

precision highp float;

in vec3 v_position;
in vec3 v_normal;
in vec2 v_uv;

uniform vec3 u_cameraPosition;
uniform vec3 u_lightDirection;
uniform vec3 u_lightColor;
uniform float u_ambientStrength;
uniform vec3 u_waterColor;

out vec4 fragColor;

void main() {
  vec3 normal = normalize(v_normal);
  vec3 viewDir = normalize(u_cameraPosition - v_position);
  vec3 lightDir = normalize(u_lightDirection);
  
  float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);
  
  vec3 reflectDir = reflect(-viewDir, normal);
  float spec = pow(max(dot(reflectDir, lightDir), 0.0), 64.0);
  vec3 specular = spec * u_lightColor * 0.8;
  
  float diff = max(dot(normal, lightDir), 0.0) * 0.5;
  
  vec3 ambient = u_waterColor * u_ambientStrength;
  vec3 diffuse = u_waterColor * diff * u_lightColor;
  
  vec3 deepColor = u_waterColor * 0.5;
  vec3 surfaceColor = u_waterColor * 1.2;
  vec3 waterColor = mix(deepColor, surfaceColor, fresnel * 0.5 + 0.3);
  
  vec3 result = ambient + diffuse + specular;
  result = result * 0.7 + waterColor * 0.3;
  
  float alpha = 0.7 + fresnel * 0.2;
  
  fragColor = vec4(result, alpha);
}
`;
