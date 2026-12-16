interface PerceptionFieldHandle {
  dispose: () => void;
}

interface FrameLoopHandle {
  stop: () => void;
}

/**
 * Mounts the monochrome perception-field shader on a canvas. Everything is
 * progressive enhancement: if WebGPU is unavailable or initialization fails,
 * the static poster fallback stays visible. The loop stops offscreen and
 * respects prefers-reduced-motion by drawing one still frame.
 */
export function createPerceptionField(
  canvas: HTMLCanvasElement,
  onReady: () => void
): PerceptionFieldHandle {
  let disposed = false;
  let cleanup: (() => void) | undefined;

  const initialize = async () => {
    const [
      { init, effect, surface, frame, frameLoop, clock },
      { default: shaderSource },
    ] = await Promise.all([import('vgpu'), import('./perception-field.wgsl')]);

    if (disposed) return;

    const gpu = await init();
    if (disposed) {
      gpu.dispose();
      return;
    }

    const output = surface(gpu, canvas, { dpr: [1, 2] });
    const shader = effect(gpu, shaderSource);
    const clockSource = clock(gpu);
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    let pointer: [number, number] = [0.5, 0.5];
    let pointerTarget: [number, number] = [0.5, 0.5];
    let strength = 0;
    let strengthTarget = 0;
    let loop: FrameLoopHandle | undefined;
    let inView = true;
    let dark = document.documentElement.classList.contains('dark') ? 1 : 0;

    const setParams = (time: number) => {
      shader.set({
        params: {
          time,
          aspect,
          pointer: [pointer[0], pointer[1]],
          pointer_strength: strength,
          dark,
        },
      });
    };

    const drawOnce = (time: number) => {
      setParams(time);
      frame(gpu, (f) => f.pass(output, shader));
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerTarget = [
        Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
        Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
      ];
      strengthTarget = 1;
    };

    const handlePointerLeave = () => {
      strengthTarget = 0;
    };

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('pointercancel', handlePointerLeave);

    const stop = () => {
      loop?.stop();
      loop = undefined;
    };

    const start = () => {
      if (loop || disposed || !inView || reduceMotion) return;
      loop = frameLoop(
        gpu,
        (f) => {
          pointer[0] += (pointerTarget[0] - pointer[0]) * 0.075;
          pointer[1] += (pointerTarget[1] - pointer[1]) * 0.075;
          strength += (strengthTarget - strength) * 0.06;
          setParams(clockSource.time);
          f.pass(output, shader);
        },
        { fps: 60 }
      );
    };

    const updateAspect = () => {
      const width = canvas.clientWidth;
      const height = Math.max(1, canvas.clientHeight);
      aspect = width / height;
      if (reduceMotion || !inView)
        drawOnce(reduceMotion ? 0 : clockSource.time);
    };

    const unsubscribeResize = output.onResize(updateAspect);
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry?.isIntersecting ?? true;
        if (inView) start();
        else stop();
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);

    // next-themes toggles the class on <html>; follow it so the shader
    // switches between ink-on-paper and silver-on-black without a reload.
    const themeObserver = new MutationObserver(() => {
      const nextDark = document.documentElement.classList.contains('dark')
        ? 1
        : 0;
      if (nextDark === dark) return;
      dark = nextDark;
      if (reduceMotion || !inView) {
        drawOnce(reduceMotion ? 0 : clockSource.time);
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    await shader.compile({ colors: [output.format] });
    if (disposed) {
      unsubscribeResize();
      observer.disconnect();
      themeObserver.disconnect();
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('pointercancel', handlePointerLeave);
      stop();
      gpu.dispose();
      return;
    }

    drawOnce(0);
    onReady();

    if (reduceMotion) {
      // One still frame is enough; pointer moves are ignored.
      cleanup = () => {
        unsubscribeResize();
        observer.disconnect();
        themeObserver.disconnect();
        canvas.removeEventListener('pointermove', handlePointerMove);
        canvas.removeEventListener('pointerleave', handlePointerLeave);
        canvas.removeEventListener('pointercancel', handlePointerLeave);
        gpu.dispose();
      };
      return;
    }

    start();

    cleanup = () => {
      stop();
      observer.disconnect();
      themeObserver.disconnect();
      unsubscribeResize();
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('pointercancel', handlePointerLeave);
      gpu.dispose();
    };
  };

  void initialize().catch(() => {
    // Keep the static fallback; WebGPU is an enhancement, not a requirement.
  });

  return {
    dispose: () => {
      if (disposed) return;
      disposed = true;
      cleanup?.();
      cleanup = undefined;
    },
  };
}
