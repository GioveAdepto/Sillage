import { useEffect, useRef } from "react";
import { useMenoMovimento } from "./comuni";
import { tintaVapore } from "./Luce";

/* Il vapore (Boutique di vetro, tappa 7; modello nell'anteprima approvata il 17/12/2026): sale lento ai due lati,
   dietro la boccetta, del colore del profumo mescolato alla luce dell'ora; il dito (o il mouse) lo smuove come l'aria.
   È una simulazione di fluido vera (WebGL2, «stable fluids»: avvezione, vorticità, pressione); dove WebGL2 non va,
   un velo disegnato col rumore (WebGL1); con «riduci movimento», niente. Si ferma fuori schermo e con l'app in
   background. `colore`: il colore del profumo in rgb 0–1. `spinta`: cambiando numero il vapore si addensa un attimo
   («Lo metto oggi»). */
type Rgb = [number, number, number];

/* Il vapore è lento: a riposo bastano 30 fotogrammi al secondo, metà lavoro per il telefono. Mentre il dito lo smuove
   (e per poco dopo) va a piena velocità, per seguirlo da vicino. La soglia sta un po' sotto i 33 ms: uno schermo a
   60 Hz salta un fotogramma sì e uno no, senza scatti. */
const OGNI_MS = 1000 / 30 - 4;
const DOPO_IL_DITO_MS = 1200;

export default function Vapore({ colore, spinta = 0 }: { colore: Rgb; spinta?: number }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const riduci = useMenoMovimento();
  const stato = useRef({ colore, spinta: 0, ultimaSpinta: spinta });
  stato.current.colore = colore;
  if (spinta !== stato.current.ultimaSpinta) {
    stato.current.ultimaSpinta = spinta;
    stato.current.spinta = 1;
  }

  useEffect(() => {
    const cv = tela.current;
    if (!cv || riduci) return;
    const scuro = matchMedia("(prefers-color-scheme: dark)");
    let motore: Motore | null = null;
    try {
      motore = fluido(cv);
    } catch {
      motore = null;
    }
    if (!motore) {
      try {
        motore = rumore(cv);
      } catch {
        motore = null;
      }
    }
    if (!motore) return;
    const m = motore;
    let visibile = true;
    const io = new IntersectionObserver((es) => (visibile = es[0].isIntersecting));
    io.observe(cv);
    // il colore scivola verso quello nuovo, non salta
    let col: Rgb = [...stato.current.colore] as Rgb;
    let prima: { x: number; y: number } | null = null;
    let mosso = -Infinity; // l'ultima volta che il dito ha smosso il vapore
    const tocca = (cx: number, cy: number) => {
      const r = cv.getBoundingClientRect();
      if (cy < r.top || cy > r.bottom || cx < r.left || cx > r.right) {
        prima = null;
        return;
      }
      const x = (cx - r.left) / r.width,
        y = 1 - (cy - r.top) / r.height;
      if (prima) {
        const dx = Math.max(-0.05, Math.min(0.05, x - prima.x)),
          dy = Math.max(-0.05, Math.min(0.05, y - prima.y));
        if (dx || dy) {
          m.spingi(x, y, dx, dy);
          mosso = performance.now();
        }
      }
      prima = { x, y };
    };
    const mouse = (e: PointerEvent) => e.pointerType === "mouse" && tocca(e.clientX, e.clientY);
    const dito = (e: TouchEvent) => tocca(e.touches[0].clientX, e.touches[0].clientY);
    const via = () => (prima = null);
    addEventListener("pointermove", mouse, { passive: true });
    addEventListener("touchmove", dito, { passive: true });
    addEventListener("touchend", via, { passive: true });
    addEventListener("touchstart", via, { passive: true });
    m.avvia();
    let ultimo = performance.now(),
      giro = 0;
    const ciclo = (ora: number) => {
      giro = requestAnimationFrame(ciclo);
      if (ora - ultimo < OGNI_MS && ora - mosso > DOPO_IL_DITO_MS) return;
      const dt = Math.min(0.034, Math.max(0, ora - ultimo) / 1000);
      ultimo = ora;
      if (!visibile || document.hidden) return;
      const s = stato.current;
      const passi = dt * 60; // le costanti qui sotto sono tarate a 60 fotogrammi al secondo
      const verso = 1 - Math.pow(0.96, passi);
      col = col.map((v, i) => v + (s.colore[i] - v) * verso) as Rgb;
      s.spinta *= Math.pow(0.98, passi);
      const luce = tintaVapore();
      const c = col.map((v, i) => Math.min(1, v * 0.55 + luce[i] * 0.45));
      const dk = scuro.matches;
      m.disegna(dt, 1 + s.spinta * 2.5, (dk ? c.map((v) => v * 0.3 + 0.68) : c.map((v) => v * 0.25 + 0.74)) as Rgb, dk);
    };
    giro = requestAnimationFrame(ciclo);
    return () => {
      cancelAnimationFrame(giro);
      io.disconnect();
      removeEventListener("pointermove", mouse);
      removeEventListener("touchmove", dito);
      removeEventListener("touchend", via);
      removeEventListener("touchstart", via);
      m.chiudi();
    };
  }, [riduci]);

  if (riduci) return null;
  return <canvas className="vapore" ref={tela} aria-hidden="true" />;
}

interface Motore {
  avvia(): void;
  disegna(dt: number, forza: number, col: Rgb, scuro: boolean): void;
  spingi(x: number, y: number, dx: number, dy: number): void;
  chiudi(): void;
}

const perdi = (gl: WebGLRenderingContext | WebGL2RenderingContext) => gl.getExtension("WEBGL_lose_context")?.loseContext();

/* ——— la simulazione di fluido (WebGL2) ——— */
function fluido(cv: HTMLCanvasElement): Motore | null {
  const gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  if (!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) {
    perdi(gl);
    return null;
  }
  const VS = `#version 300 es
in vec2 a;out vec2 v,vL,vR,vT,vB;uniform vec2 tx;
void main(){v=a*.5+.5;vL=v-vec2(tx.x,0.);vR=v+vec2(tx.x,0.);vT=v+vec2(0.,tx.y);vB=v-vec2(0.,tx.y);gl_Position=vec4(a,0.,1.);}`;
  const H = `#version 300 es
precision highp float;precision highp sampler2D;in vec2 v,vL,vR,vT,vB;out vec4 o;`;
  const FS: Record<string, string> = {
    adv: `uniform sampler2D U,S;uniform vec2 st;uniform float dt,ds;void main(){vec2 c=v-dt*texture(U,v).xy*st;o=texture(S,c)/(1.+ds*dt);}`,
    spl: `uniform sampler2D T;uniform float ar,rd;uniform vec2 pt;uniform vec3 col;void main(){vec2 p=v-pt;p.x*=ar;o=vec4(texture(T,v).xyz+col*exp(-dot(p,p)/rd),1.);}`,
    crl: `uniform sampler2D U;void main(){float L=texture(U,vL).y,R=texture(U,vR).y,T=texture(U,vT).x,B=texture(U,vB).x;o=vec4(.5*(R-L-T+B),0.,0.,1.);}`,
    vor: `uniform sampler2D U,C;uniform float cu,dt;void main(){float L=texture(C,vL).x,R=texture(C,vR).x,T=texture(C,vT).x,B=texture(C,vB).x,c=texture(C,v).x;vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L));f/=length(f)+1e-4;f*=cu*c;f.y*=-1.;o=vec4(clamp(texture(U,v).xy+f*dt,-1000.,1000.),0.,1.);}`,
    div: `uniform sampler2D U;void main(){vec2 c=texture(U,v).xy;float L=texture(U,vL).x,R=texture(U,vR).x,T=texture(U,vT).y,B=texture(U,vB).y;if(vL.x<0.)L=-c.x;if(vR.x>1.)R=-c.x;if(vT.y>1.)T=-c.y;if(vB.y<0.)B=-c.y;o=vec4(.5*(R-L+T-B),0.,0.,1.);}`,
    clr: `uniform sampler2D T;uniform float k;void main(){o=k*texture(T,v);}`,
    prs: `uniform sampler2D P,D;void main(){float L=texture(P,vL).x,R=texture(P,vR).x,T=texture(P,vT).x,B=texture(P,vB).x;o=vec4((L+R+B+T-texture(D,v).x)*.25,0.,0.,1.);}`,
    grd: `uniform sampler2D P,U;void main(){float L=texture(P,vL).x,R=texture(P,vR).x,T=texture(P,vT).x,B=texture(P,vB).x;o=vec4(texture(U,v).xy-vec2(R-L,T-B),0.,1.);}`,
    dsp: `uniform sampler2D T;uniform vec3 col;uniform float k;void main(){float d=max(texture(T,v).x,0.);float a=(1.-exp(-d*k))*smoothstep(.2,.36,v.y)*smoothstep(1.,.72,v.y);o=vec4(col*a,a);}`
  };
  const sh = (t: number, s: string) => {
    const x = gl.createShader(t)!;
    gl.shaderSource(x, s);
    gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) || "shader");
    return x;
  };
  const vs = sh(gl.VERTEX_SHADER, VS);
  const Pg: Record<string, { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }> = {};
  for (const k in FS) {
    const p = gl.createProgram()!;
    gl.attachShader(p, vs);
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, H + FS[k]));
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "programma");
    const u: Record<string, WebGLUniformLocation | null> = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const nm = gl.getActiveUniform(p, i)!.name;
      u[nm] = gl.getUniformLocation(p, nm);
    }
    Pg[k] = { p, u };
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  type Fbo = { t: WebGLTexture; f: WebGLFramebuffer; w: number; h: number };
  const fbo = (w: number, h: number): Fbo => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    const f = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("fbo");
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h };
  };
  type Doppio = { r: Fbo; w: Fbo; sw(): void };
  const dbl = (w: number, h: number): Doppio => ({
    r: fbo(w, h),
    w: fbo(w, h),
    sw() {
      const x = this.r;
      this.r = this.w;
      this.w = x;
    }
  });
  let S = { w: 0, h: 0 },
    ar = 1;
  let vel: Doppio, dye: Doppio, prs: Doppio, dv: Fbo, cu: Fbo;
  const crea = () => {
    const d = Math.min(2, devicePixelRatio || 1) * 0.75;
    cv.width = Math.round((cv.clientWidth || 390) * d);
    cv.height = Math.round((cv.clientHeight || 324) * d);
    ar = cv.width / cv.height;
    S = { w: Math.round(128 * ar), h: 128 };
    vel = dbl(S.w, S.h);
    prs = dbl(S.w, S.h);
    dv = fbo(S.w, S.h);
    cu = fbo(S.w, S.h);
    dye = dbl(Math.round(384 * ar), 384);
  };
  crea();
  const ro = new ResizeObserver(() => {
    if (cv.clientWidth && Math.abs(cv.clientWidth * 0.75 * Math.min(2, devicePixelRatio || 1) - cv.width) > 4) crea();
  });
  ro.observe(cv);
  const usa = (k: string, tx: [number, number]) => {
    const P = Pg[k];
    gl.useProgram(P.p);
    if (P.u.tx) gl.uniform2f(P.u.tx, tx[0], tx[1]);
    return P.u;
  };
  const tex = (loc: WebGLUniformLocation | null, unit: number, f: Fbo) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, f.t);
    gl.uniform1i(loc, unit);
  };
  const blit = (f: Fbo | null) => {
    if (f) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f.f);
      gl.viewport(0, 0, f.w, f.h);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, cv.width, cv.height);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const splat = (D: Doppio, x: number, y: number, c: Rgb, rd: number) => {
    const u = usa("spl", [1 / D.r.w, 1 / D.r.h]);
    tex(u.T, 0, D.r);
    gl.uniform1f(u.ar, ar);
    gl.uniform1f(u.rd, rd);
    gl.uniform2f(u.pt, x, y);
    gl.uniform3f(u.col, c[0], c[1], c[2]);
    blit(D.w);
    D.sw();
  };
  const passo = (dt: number) => {
    const st: [number, number] = [1 / S.w, 1 / S.h];
    let u = usa("crl", st);
    tex(u.U, 0, vel.r);
    blit(cu);
    u = usa("vor", st);
    tex(u.U, 0, vel.r);
    tex(u.C, 1, cu);
    gl.uniform1f(u.cu, 7);
    gl.uniform1f(u.dt, dt);
    blit(vel.w);
    vel.sw();
    u = usa("div", st);
    tex(u.U, 0, vel.r);
    blit(dv);
    u = usa("clr", st);
    tex(u.T, 0, prs.r);
    gl.uniform1f(u.k, 0.8);
    blit(prs.w);
    prs.sw();
    u = usa("prs", st);
    tex(u.D, 1, dv);
    for (let i = 0; i < 20; i++) {
      tex(u.P, 0, prs.r);
      blit(prs.w);
      prs.sw();
    }
    u = usa("grd", st);
    tex(u.P, 0, prs.r);
    tex(u.U, 1, vel.r);
    blit(vel.w);
    vel.sw();
    u = usa("adv", st);
    gl.uniform2f(u.st, st[0], st[1]);
    gl.uniform1f(u.dt, dt);
    tex(u.U, 0, vel.r);
    tex(u.S, 1, vel.r);
    gl.uniform1f(u.ds, 0.5);
    blit(vel.w);
    vel.sw();
    tex(u.U, 0, vel.r);
    tex(u.S, 1, dye.r);
    gl.uniform1f(u.ds, 0.22);
    blit(dye.w);
    dye.sw();
  };
  let t = 0;
  const emetti = (dt: number, forza: number) => {
    t += dt;
    for (const s of [-1, 1]) {
      const j = Math.sin(t * 1.3 + s * 2) * 0.5 + (Math.random() - 0.5);
      splat(vel, 0.5 + s * 0.15 + j * 0.015, 0.29, [(j * 3 - s) * dt * 60, (6 + Math.random() * 3) * dt * 60, 0], 0.0018);
      splat(dye, 0.5 + s * 0.15 + j * 0.015, 0.29, [(0.9 + Math.random() * 0.6) * dt * 60 * 0.02 * forza, 0, 0], 0.0022);
    }
    if (Math.random() < 0.25 * dt * 60) {
      const x = 0.3 + Math.random() * 0.4,
        y = 0.45 + Math.random() * 0.4;
      splat(vel, x, y, [(Math.random() - 0.5) * 7, (Math.random() - 0.5) * 4, 0], 0.005);
    }
  };
  return {
    avvia() {
      // parte già alzato, non da zero
      for (let i = 0; i < 150; i++) {
        emetti(1 / 60, 1);
        passo(1 / 60);
      }
    },
    disegna(dt, forza, col, scuro) {
      emetti(dt, forza);
      passo(dt);
      gl.disable(gl.BLEND);
      const u = usa("dsp", [0, 0]);
      tex(u.T, 0, dye.r);
      gl.uniform3f(u.col, col[0], col[1], col[2]);
      gl.uniform1f(u.k, scuro ? 1.5 : 1.9);
      gl.clearColor(0, 0, 0, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clear(gl.COLOR_BUFFER_BIT);
      blit(null);
    },
    spingi(x, y, dx, dy) {
      splat(vel, x, y, [dx * S.w * 12, dy * S.h * 12, 0], 0.008);
    },
    chiudi() {
      ro.disconnect();
      perdi(gl);
    }
  };
}

/* ——— il ripiego: un velo disegnato col rumore (WebGL1) ——— */
function rumore(cv: HTMLCanvasElement): Motore | null {
  const gl = cv.getContext("webgl", { premultipliedAlpha: true, alpha: true });
  if (!gl) return null;
  const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FS = `precision mediump float;uniform vec2 r,pm,pv;uniform float t,k,pa;uniform vec3 c;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=vec2((uv.x-.5)*r.x/r.y,uv.y-.2);
 if(p.y<0.){gl_FragColor=vec4(0);return;}
 vec2 d=p-pm;float fa=exp(-dot(d,d)/.07)*pa;
 float an=fa*.35;d=mat2(cos(an),-sin(an),sin(an),cos(an))*d;p=pm+d-pv*fa*.6;
 vec2 q=vec2(p.x*2.3,p.y*1.5-t*.17);
 vec2 w=vec2(fb(q+vec2(0.,t*.05)),fb(q+vec2(5.2,1.3-t*.04)));
 float m=fb(q+w*1.5);
 float v=smoothstep(.32,.85,m)+.3*pow(1.-abs(m*2.-1.),3.);
 float y=max(p.y,0.),sx=p.x+sin(y*4.+t*.3)*.05*y;
 float of=.1+y*.12,wd=.13+y*.36,dx=abs(sx)-of;float col=exp(-dx*dx/(wd*wd));
 float fd=smoothstep(0.,.16,uv.y-.2)*smoothstep(.82,.32,uv.y-.2);
 float a=clamp(v*col*fd*k*(1.-.12*fa),0.,1.);gl_FragColor=vec4(c*a,a);}`;
  const sh = (ty: number, s: string) => {
    const o = gl.createShader(ty)!;
    gl.shaderSource(o, s);
    gl.compileShader(o);
    return o;
  };
  const pr = gl.createProgram()!;
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const la = gl.getAttribLocation(pr, "a");
  gl.enableVertexAttribArray(la);
  gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
  const U = (n: string) => gl.getUniformLocation(pr, n);
  const u = { pm: U("pm"), pv: U("pv"), pa: U("pa"), r: U("r"), t: U("t"), k: U("k"), c: U("c") };
  const misura = () => {
    const d = Math.min(1.5, devicePixelRatio || 1) * 0.6;
    cv.width = (cv.clientWidth || 390) * d;
    cv.height = (cv.clientHeight || 324) * d;
    gl.viewport(0, 0, cv.width, cv.height);
  };
  const ro = new ResizeObserver(misura);
  ro.observe(cv);
  misura();
  const P = { x: 0, y: 0.4, vx: 0, vy: 0, a: 0, ult: 0, tx: 0, ty: 0.4 };
  const t0 = performance.now();
  return {
    avvia() {},
    disegna(dt, forza, col, scuro) {
      const passi = dt * 60,
        verso = (q: number) => 1 - Math.pow(1 - q, passi);
      const vivo = performance.now() - P.ult < 1200;
      P.a += ((vivo ? 1 : 0) - P.a) * verso(vivo ? 0.03 : 0.015);
      P.vx *= Math.pow(0.97, passi);
      P.vy *= Math.pow(0.97, passi);
      P.x += (P.tx - P.x) * verso(0.08);
      P.y += (P.ty - P.y) * verso(0.08);
      gl.uniform2f(u.pm, P.x, P.y);
      gl.uniform2f(u.pv, P.vx, P.vy);
      gl.uniform1f(u.pa, P.a);
      gl.uniform2f(u.r, cv.width, cv.height);
      gl.uniform1f(u.t, (performance.now() - t0) / 1000);
      gl.uniform1f(u.k, (scuro ? 1.15 : 1.5) * (1 + (forza - 1) * 0.5));
      gl.uniform3fv(u.c, col);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    spingi(x, y, dx, dy) {
      const ar = cv.width / cv.height;
      const px = (x - 0.5) * ar,
        py = y - 0.2;
      P.vx += (dx * ar * 4 * 10 - P.vx) * 0.12;
      P.vy += (dy * 4 * 10 - P.vy) * 0.12;
      P.tx = px;
      P.ty = py;
      P.ult = performance.now();
    },
    chiudi() {
      ro.disconnect();
      perdi(gl);
    }
  };
}
