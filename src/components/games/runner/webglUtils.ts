import * as THREE from 'three';

export interface WebGLProbeResult {
  supported: boolean;
  isSoftwareGl: boolean;
}

/**
 * Safely detects WebGL availability and whether the browser is using a software
 * rasterizer (SwiftShader, llvmpipe, WARP, etc.), immediately releasing the
 * probe context so Chromium does not exhaust or block page WebGL contexts.
 */
export function probeWebGL(): WebGLProbeResult {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      (probeCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) as WebGL2RenderingContext | null) ||
      (probeCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) as WebGLRenderingContext | null);

    if (!gl) {
      return { supported: false, isSoftwareGl: true };
    }

    let isSoftwareGl = false;
    try {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      isSoftwareGl = false;
    }

    try {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // ignore
    }

    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

/**
 * Traverses an Object3D hierarchy and disposes geometries, materials, and
 * canvas/texture maps to prevent GPU memory leaks.
 */
export function disposeObject3D(root: THREE.Object3D | null | undefined): void {
  if (!root) return;
  root.traverse((obj) => {
    const meshLike = obj as THREE.Mesh & THREE.Points;
    if (meshLike.geometry && typeof meshLike.geometry.dispose === 'function') {
      meshLike.geometry.dispose();
    }
    const mat = meshLike.material;
    if (!mat) return;
    const list = Array.isArray(mat) ? mat : [mat];
    for (const m of list) {
      const std = m as THREE.MeshStandardMaterial & { map?: THREE.Texture | null };
      if (std.map && typeof std.map.dispose === 'function') {
        std.map.dispose();
      }
      if (typeof m.dispose === 'function') {
        m.dispose();
      }
    }
  });
}

/**
 * Safely disposes a Three.js WebGLRenderer and releases its underlying WebGL
 * context so StrictMode double-mounts and view transitions never hit browser
 * context limits.
 */
export function disposeWebGLRenderer(renderer: THREE.WebGLRenderer | null | undefined): void {
  if (!renderer) return;
  try {
    renderer.dispose();
  } catch {
    // ignore
  }
  try {
    renderer.forceContextLoss();
  } catch {
    // ignore
  }
}

/**
 * Software-WebGL frame pacing helper: waits for queued WebGL2 commands to
 * finish on CPU before pausing briefly so the main thread stays responsive.
 */
export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  setTimer: (id: number) => void,
  isCancelled: () => boolean
): void {
  try {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isCancelled()) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          setTimer(window.setTimeout(poll, 8));
        } else {
          if (sync) gl.deleteSync(sync);
          setTimer(window.setTimeout(cb, 80));
        }
      };
      setTimer(window.setTimeout(poll, 8));
      return;
    }
  } catch {
    // fall through to gentle timer
  }
  setTimer(window.setTimeout(cb, 80));
}
