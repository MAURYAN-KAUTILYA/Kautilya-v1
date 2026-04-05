import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
const THREE_CDN_ID = "kautilya-intro-three-cdn";
const THREE_CDN_SRC = "https://cdnjs.cloudflare.com/ajax/libs/three.js/89/three.min.js";
export default function IntroShaderLines({ className }) {
    const containerRef = useRef(null);
    useEffect(() => {
        const container = containerRef.current;
        if (!container) {
            return;
        }
        let mounted = true;
        let animationFrame = 0;
        let geometry = null;
        let material = null;
        let renderer = null;
        let removeResizeListener = null;
        const initialize = () => {
            if (!mounted || !container || !window.THREE) {
                return;
            }
            const THREE = window.THREE;
            container.innerHTML = "";
            const camera = new THREE.Camera();
            camera.position.z = 1;
            const scene = new THREE.Scene();
            geometry = new THREE.PlaneBufferGeometry(2, 2);
            const uniforms = {
                time: { value: 1.0 },
                resolution: { value: new THREE.Vector2() },
            };
            material = new THREE.ShaderMaterial({
                uniforms,
                vertexShader: `
          void main() {
            gl_Position = vec4(position, 1.0);
          }
        `,
                fragmentShader: `
          precision highp float;

          uniform vec2 resolution;
          uniform float time;

          float random(in float x) {
            return fract(sin(x) * 1e4);
          }

          float random(vec2 st) {
            return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
          }

          void main(void) {
            vec2 uv = (gl_FragCoord.xy * 2.0 - resolution.xy) / min(resolution.x, resolution.y);

            vec2 mosaicScale = vec2(4.0, 2.0);
            vec2 screenSize = vec2(256.0, 256.0);

            uv.x = floor(uv.x * screenSize.x / mosaicScale.x) / (screenSize.x / mosaicScale.x);
            uv.y = floor(uv.y * screenSize.y / mosaicScale.y) / (screenSize.y / mosaicScale.y);

            float t = time * 0.06 + random(uv.x) * 0.4;
            float lineWidth = 0.0008;

            vec3 color = vec3(0.0);
            for (int channel = 0; channel < 3; channel++) {
              for (int i = 0; i < 5; i++) {
                color[channel] += lineWidth * float(i * i)
                  / abs(fract(t - 0.01 * float(channel) + float(i) * 0.01) - length(uv));
              }
            }

            gl_FragColor = vec4(color[2], color[1], color[0], 1.0);
          }
        `,
            });
            const mesh = new THREE.Mesh(geometry, material);
            scene.add(mesh);
            renderer = new THREE.WebGLRenderer({
                alpha: true,
                antialias: true,
            });
            renderer.setClearColor(0x01050b, 0);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            container.appendChild(renderer.domElement);
            const handleResize = () => {
                const { width, height } = container.getBoundingClientRect();
                renderer.setSize(width, height, false);
                uniforms.resolution.value.set(renderer.domElement.width, renderer.domElement.height);
            };
            handleResize();
            window.addEventListener("resize", handleResize);
            removeResizeListener = () => window.removeEventListener("resize", handleResize);
            const animate = () => {
                if (!mounted) {
                    return;
                }
                animationFrame = window.requestAnimationFrame(animate);
                uniforms.time.value += 0.05;
                renderer.render(scene, camera);
            };
            animate();
        };
        let script = document.getElementById(THREE_CDN_ID);
        const createdScript = !script;
        const handleLoad = () => initialize();
        const handleError = () => {
            console.error("Kautilya intro shader could not load Three.js from CDN.");
        };
        if (window.THREE) {
            initialize();
        }
        else {
            if (!script) {
                script = document.createElement("script");
                script.id = THREE_CDN_ID;
                script.src = THREE_CDN_SRC;
                script.async = true;
                document.head.appendChild(script);
            }
            script.addEventListener("load", handleLoad);
            script.addEventListener("error", handleError);
        }
        return () => {
            mounted = false;
            if (animationFrame) {
                window.cancelAnimationFrame(animationFrame);
            }
            removeResizeListener?.();
            material?.dispose?.();
            geometry?.dispose?.();
            if (renderer) {
                renderer.dispose?.();
                renderer.forceContextLoss?.();
                if (renderer.domElement && renderer.domElement.parentNode === container) {
                    container.removeChild(renderer.domElement);
                }
            }
            if (script) {
                script.removeEventListener("load", handleLoad);
                script.removeEventListener("error", handleError);
                if (createdScript && script.parentNode) {
                    script.parentNode.removeChild(script);
                }
            }
        };
    }, []);
    return _jsx("div", { ref: containerRef, "aria-hidden": "true", className: cn("intro-shader-lines", className) });
}
