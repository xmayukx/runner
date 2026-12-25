import { useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Apple-style continuous corners: straight sides that ease into the curve,
// drawn as superellipse quadrants rather than circular arcs.
function squircle(w: number, h: number, r: number) {
  const n = 3.6;
  const points: THREE.Vector2[] = [];
  const corners = [
    [w / 2 - r, h / 2 - r],
    [-w / 2 + r, h / 2 - r],
    [-w / 2 + r, -h / 2 + r],
    [w / 2 - r, -h / 2 + r],
  ];
  corners.forEach(([cx, cy], q) => {
    for (let i = 0; i <= 24; i++) {
      const a = (q + i / 24) * (Math.PI / 2);
      const c = Math.cos(a);
      const s = Math.sin(a);
      points.push(
        new THREE.Vector2(
          cx + Math.sign(c) * r * Math.abs(c) ** (2 / n),
          cy + Math.sign(s) * r * Math.abs(s) ** (2 / n),
        ),
      );
    }
  });
  return new THREE.Shape(points);
}

// The specular edge, painted onto the curved shoulder itself: bright where light
// enters (top left) and leaves (bottom right), faint in between.
function addRim(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vLocalNormal;")
    .replace(
      "#include <beginnormal_vertex>",
      "#include <beginnormal_vertex>\nvLocalNormal = objectNormal;",
    );
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vLocalNormal;")
    .replace(
      "#include <opaque_fragment>",
      `#include <opaque_fragment>
      vec3 rimN = normalize(vLocalNormal);
      float lit = dot(normalize(rimN.xy + 1e-5), normalize(vec2(-1.0, 1.0)));
      float glint = 0.12 + 0.88 * pow(abs(lit), 5.0) * (lit > 0.0 ? 1.0 : 0.7);
      float shoulder = smoothstep(0.6, 0.98, length(rimN.xy)) * step(0.0, rimN.z + 0.05);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), shoulder * glint * 0.9);`,
    );
}

export function GlassSlab({
  width,
  height,
  radius,
  depth = 0.55,
}: {
  width: number;
  height: number;
  radius: number;
  depth?: number;
}) {
  const bevel = Math.min(0.16, radius * 0.6, depth * 0.38);
  const body = useMemo(() => {
    const raw = new THREE.ExtrudeGeometry(
      squircle(width - bevel * 2, height - bevel * 2, radius - bevel * 0.5),
      {
        depth: depth - bevel * 2,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 16,
        curveSegments: 1,
      },
    );
    raw.center();
    // welding the vertices gives smooth normals, so highlights don't facet
    raw.deleteAttribute("uv");
    raw.deleteAttribute("normal");
    const smooth = mergeVertices(raw);
    smooth.computeVertexNormals();
    raw.dispose();
    return smooth;
  }, [width, height, radius, depth, bevel]);

  return (
      <mesh geometry={body}>
        <meshPhysicalMaterial
          color="#ffffff"
          transmission={1}
          thickness={1.1}
          ior={1.42}
          roughness={0.22}
          dispersion={3}
          clearcoat={1}
          clearcoatRoughness={0.04}
          envMapIntensity={1.1}
          // the faint milkiness that separates glass from the blue behind it
          emissive="#ffffff"
          emissiveIntensity={0.14}
          attenuationColor="#dfe4ff"
          attenuationDistance={4}
          onBeforeCompile={addRim}
        />
      </mesh>
  );
}
