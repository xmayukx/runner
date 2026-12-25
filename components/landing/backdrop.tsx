import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { Progress } from "./scene";

const COBALT = new THREE.Color("#2432D9");
const CHALK = new THREE.Color("#F3F4FF");
const FAR = 90;

// Glass can only refract what is inside the 3D scene, so the background and the
// wordmark are redrawn here, lined up with their HTML twins (the fallback).
export function Backdrop({ progress }: { progress: Progress }) {
  const { size, gl } = useThree();
  const mesh = useRef<THREE.Mesh>(null);
  const [word, setWord] = useState<{
    texture: THREE.CanvasTexture;
    top: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    let texture: THREE.CanvasTexture | undefined;
    document.fonts.ready.then(() => {
      const el = document.querySelector<HTMLElement>("[data-wordmark]");
      if (!el || cancelled) return;
      const css = getComputedStyle(el);
      const font = parseFloat(css.fontSize);
      const height = font * 1.3;
      const ratio = Math.min(2, window.devicePixelRatio, 2600 / size.width);
      const canvas = document.createElement("canvas");
      canvas.width = size.width * ratio;
      canvas.height = height * ratio;
      const g = canvas.getContext("2d")!;
      g.scale(ratio, ratio);
      g.font = `${css.fontWeight} ${font}px ${css.fontFamily}`;
      if ("letterSpacing" in g) g.letterSpacing = css.letterSpacing;
      g.textAlign = "center";
      g.fillStyle = "#fff";
      const m = g.measureText("Runner");
      const baseline =
        (height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
      g.fillText("Runner", size.width / 2, baseline);
      texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = gl.capabilities.getMaxAnisotropy();
      setWord({ texture, top: el.offsetTop + font / 2 - height / 2, height });
    });
    return () => {
      cancelled = true;
      texture?.dispose();
    };
  }, [size.width, size.height, gl]);

  useFrame(({ camera }) => {
    const m = mesh.current;
    if (!m || !word) return;
    const view = 2 * FAR * Math.tan(THREE.MathUtils.degToRad(17.5));
    const perPixel = view / size.height;
    // pinned to the camera, so it behaves like part of the page
    m.position.set(0, (size.height / 2 - word.top - word.height / 2) * perPixel, -FAR);
    m.position.applyMatrix4(camera.matrixWorld);
    m.quaternion.copy(camera.quaternion);
    m.scale.set(size.width * perPixel, word.height * perPixel, 1);
    // fades by blending into the blue: it has to stay opaque to be refracted
    const fade = THREE.MathUtils.clamp(progress.current / 0.72, 0, 1);
    (m.material as THREE.MeshBasicMaterial).color.lerpColors(CHALK, COBALT, fade);
    m.visible = fade < 1;
  });

  return (
    <>
      <color attach="background" args={["#2432D9"]} />
      {word && (
        <mesh ref={mesh} frustumCulled={false}>
          <planeGeometry />
          <meshBasicMaterial map={word.texture} alphaTest={0.5} />
        </mesh>
      )}
    </>
  );
}
