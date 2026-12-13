'use client';

import { useEffect, useRef } from 'react';
import { CONTACT_EMAIL } from '../../../lib/site';
import { compileShader, createProgram, RIPPLE_SLOTS } from './poolGL';

const MAX_DEVICE_PIXEL_RATIO = 2;
const HEADLINE = "Let's build something";

export default function UnderwaterPoolCanvas() {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const gl = (canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')) as WebGLRenderingContext | WebGL2RenderingContext | null;
    if (!gl) return; // CSS gradient fallback on .pool-band carries visuals

    const program = createProgram(gl);
    if (!program) return;
    gl.useProgram(program);

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    const aPosition = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(program, 'uTime');
    const uResolution = gl.getUniformLocation(program, 'uResolution');
    const uRipples = gl.getUniformLocation(program, 'uRipples');
    const uTextTex = gl.getUniformLocation(program, 'uTextTex');
    const uInputRect = gl.getUniformLocation(program, 'uInputRect');
    const uInputTex = gl.getUniformLocation(program, 'uInputTex');
    const uInputActive = gl.getUniformLocation(program, 'uInputActive');

    // --- headline text texture, re-rendered on resize only ---
    const textCanvas = document.createElement('canvas');
    const textCtx = textCanvas.getContext('2d');
    const textTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, textTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    function drawTextTexture(widthPx: number, heightPx: number, dpr: number) {
      if (!textCtx) return;
      textCanvas.width = Math.round(widthPx * dpr);
      textCanvas.height = Math.round(heightPx * dpr);
      textCtx.clearRect(0, 0, textCanvas.width, textCanvas.height);
      textCtx.scale(dpr, dpr);
      textCtx.fillStyle = '#1e3a8a';
      textCtx.textAlign = 'center';
      textCtx.textBaseline = 'middle';

      const narrow = widthPx < 560;
      const lines = narrow ? ["Let's build", 'something'] : [HEADLINE];
      let fontSize = narrow ? widthPx * 0.12 : Math.min(widthPx * 0.085, heightPx * 0.26);
      textCtx.font = `700 ${fontSize}px Fraunces, serif`;
      // shrink to fit if the single-line version is too wide
      if (!narrow) {
        while (textCtx.measureText(HEADLINE).width > widthPx * 0.86 && fontSize > 18) {
          fontSize -= 2;
          textCtx.font = `700 ${fontSize}px Fraunces, serif`;
        }
      }
      const lineHeight = fontSize * 1.08;
      // Leaves room below for the contact form/chip, which sit lower in
      // the band rather than dead-center (see .pool-form/.pool-overlay).
      const centerYFrac = narrow ? 0.27 : 0.44;
      const startY = heightPx * centerYFrac - ((lines.length - 1) * lineHeight) / 2;
      lines.forEach((line, i) => {
        textCtx.fillText(line, widthPx / 2, startY + i * lineHeight);
      });
      textCtx.setTransform(1, 0, 0, 1, 0, 0);

      gl!.bindTexture(gl!.TEXTURE_2D, textTexture);
      gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, true);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, textCanvas);
    }

    // --- optional HTML-in-Canvas augmentation (experimental, Chromium-only, ---
    // --- behind an Origin Trial as of early 2026 — inert everywhere else) ---
    const supportsHtmlInCanvas =
      typeof HTMLCanvasElement !== 'undefined' && 'content' in HTMLCanvasElement.prototype;
    let htmlInCanvasBroken = !supportsHtmlInCanvas;
    const captureCanvas = document.createElement('canvas');
    const captureCtx = captureCanvas.getContext('2d') as (CanvasRenderingContext2D & {
      drawElementImage?: (el: Element, x?: number, y?: number) => unknown;
    }) | null;
    if (supportsHtmlInCanvas) {
      try {
        captureCanvas.setAttribute('content', 'drawable');
      } catch {
        htmlInCanvasBroken = true;
      }
    }
    const inputTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, inputTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let inputRectPx = { x: 0, y: 0, w: 0, h: 0 };
    let inputFocused = false;
    let frameCount = 0;

    function captureInputIfSupported(width: number, height: number) {
      if (htmlInCanvasBroken || !inputFocused || !captureCtx || !inputRef.current || !wrapper) return;
      frameCount++;
      if (frameCount % 3 !== 0) return; // throttle the experimental capture
      try {
        const inputRect = inputRef.current.getBoundingClientRect();
        const wrapperRect = wrapper.getBoundingClientRect();
        captureCanvas.width = Math.max(1, Math.round(inputRect.width));
        captureCanvas.height = Math.max(1, Math.round(inputRect.height));
        captureCtx.clearRect(0, 0, captureCanvas.width, captureCanvas.height);
        if (typeof captureCtx.drawElementImage === 'function') {
          captureCtx.drawElementImage(inputRef.current, 0, 0);
        } else {
          htmlInCanvasBroken = true;
          return;
        }
        gl!.bindTexture(gl!.TEXTURE_2D, inputTexture);
        gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, captureCanvas);

        const left = inputRect.left - wrapperRect.left;
        const top = inputRect.top - wrapperRect.top;
        inputRectPx = {
          x: left,
          y: height - (top + inputRect.height),
          w: inputRect.width,
          h: inputRect.height,
        };
      } catch {
        htmlInCanvasBroken = true;
      }
    }

    // --- ripple ring buffer ---
    const ripples = new Float32Array(RIPPLE_SLOTS * 4);
    for (let i = 0; i < RIPPLE_SLOTS; i++) ripples[i * 4 + 2] = -999;
    let rippleWriteIndex = 0;
    let elapsed = 0;

    function addRipple(nx: number, ny: number, strength: number) {
      const i = rippleWriteIndex % RIPPLE_SLOTS;
      ripples[i * 4 + 0] = nx;
      ripples[i * 4 + 1] = ny;
      ripples[i * 4 + 2] = elapsed;
      ripples[i * 4 + 3] = strength;
      rippleWriteIndex++;
    }

    function clientPointToUv(clientX: number, clientY: number) {
      const rect = wrapper!.getBoundingClientRect();
      const nx = (clientX - rect.left) / rect.width;
      const ny = 1 - (clientY - rect.top) / rect.height;
      return { nx, ny };
    }

    let lastPointerSpawn = 0;
    let lastPointerPos = { x: -1, y: -1 };
    function handlePointerMove(e: PointerEvent) {
      const now = performance.now();
      const moved = Math.hypot(e.clientX - lastPointerPos.x, e.clientY - lastPointerPos.y);
      if (now - lastPointerSpawn < 70 && moved < 18) return;
      lastPointerSpawn = now;
      lastPointerPos = { x: e.clientX, y: e.clientY };
      const { nx, ny } = clientPointToUv(e.clientX, e.clientY);
      addRipple(nx, ny, 1);
    }
    function handlePointerDown(e: PointerEvent) {
      const { nx, ny } = clientPointToUv(e.clientX, e.clientY);
      addRipple(nx, ny, 1.8);
    }
    wrapper.addEventListener('pointermove', handlePointerMove);
    wrapper.addEventListener('pointerdown', handlePointerDown);

    function handleExternalRipple(e: Event) {
      const detail = (e as CustomEvent<{ clientX: number; clientY: number; strength?: number }>).detail;
      if (!detail) return;
      const { nx, ny } = clientPointToUv(detail.clientX, detail.clientY);
      addRipple(nx, ny, detail.strength ?? 2.2);
    }
    window.addEventListener('pool-ripple', handleExternalRipple as EventListener);

    function handleInputKeydown() {
      if (!inputRef.current || !wrapper) return;
      const rect = inputRef.current.getBoundingClientRect();
      const { nx, ny } = clientPointToUv(rect.left + rect.width / 2, rect.top + rect.height / 2);
      addRipple(nx, ny, 1.2);
    }
    function handleInputFocus() {
      inputFocused = true;
    }
    function handleInputBlur() {
      inputFocused = false;
    }
    const inputEl = inputRef.current;
    inputEl?.addEventListener('keydown', handleInputKeydown);
    inputEl?.addEventListener('focus', handleInputFocus);
    inputEl?.addEventListener('blur', handleInputBlur);

    // --- sizing ---
    let width = 0;
    let height = 0;
    let dpr = 1;

    function resize() {
      const rect = wrapper!.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;
      gl!.viewport(0, 0, canvas!.width, canvas!.height);
      drawTextTexture(width, height, dpr);
    }
    resize();
    window.addEventListener('resize', resize);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => drawTextTexture(width, height, dpr)).catch(() => {});
    }

    // --- visibility gating ---
    let isVisible = true;
    let isTabVisible = document.visibilityState !== 'hidden';
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) isVisible = entry.isIntersecting;
    });
    io.observe(wrapper);
    function handleVisibilityChange() {
      isTabVisible = document.visibilityState !== 'hidden';
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // --- render ---
    let rafId = 0;
    let lastTime = performance.now();

    function renderFrame() {
      gl!.useProgram(program);
      gl!.uniform1f(uTime, elapsed);
      gl!.uniform2f(uResolution, canvas!.width, canvas!.height);
      gl!.uniform4fv(uRipples, ripples);

      gl!.activeTexture(gl!.TEXTURE0);
      gl!.bindTexture(gl!.TEXTURE_2D, textTexture);
      gl!.uniform1i(uTextTex, 0);

      captureInputIfSupported(canvas!.width, canvas!.height);
      gl!.activeTexture(gl!.TEXTURE1);
      gl!.bindTexture(gl!.TEXTURE_2D, inputTexture);
      gl!.uniform1i(uInputTex, 1);
      const active = !htmlInCanvasBroken && inputFocused && inputRectPx.w > 0;
      gl!.uniform1f(uInputActive, active ? 1 : 0);
      gl!.uniform4f(
        uInputRect,
        inputRectPx.x * dpr,
        inputRectPx.y * dpr,
        inputRectPx.w * dpr,
        inputRectPx.h * dpr
      );

      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    }

    if (reducedMotion) {
      renderFrame();
    } else {
      function frame(now: number) {
        rafId = requestAnimationFrame(frame);
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        if (!isVisible || !isTabVisible) return;
        elapsed += dt;
        renderFrame();
      }
      rafId = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pool-ripple', handleExternalRipple as EventListener);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      wrapper!.removeEventListener('pointermove', handlePointerMove);
      wrapper!.removeEventListener('pointerdown', handlePointerDown);
      inputEl?.removeEventListener('keydown', handleInputKeydown);
      inputEl?.removeEventListener('focus', handleInputFocus);
      inputEl?.removeEventListener('blur', handleInputBlur);
      io.disconnect();
      gl!.deleteTexture(textTexture);
      gl!.deleteTexture(inputTexture);
      gl!.deleteBuffer(vbo);
      gl!.deleteProgram(program);
    };
  }, []);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = inputRef.current?.value?.trim() ?? '';
    const body = value ? `?body=${encodeURIComponent(value)}` : '';
    window.location.href = `mailto:${CONTACT_EMAIL}${body}`;
  }

  return (
    <div ref={wrapperRef} className="pool-canvas-wrap">
      <canvas ref={canvasRef} aria-hidden="true" className="pool-canvas" />
      <form className="pool-form" onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          type="text"
          name="message"
          placeholder="Tell us about your project…"
          aria-label="Tell us about your project"
          autoComplete="off"
        />
        <button type="submit" className="btn btn-primary">
          Send
        </button>
      </form>
    </div>
  );
}
