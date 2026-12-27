import{c as q,r as h,j as t,p as D,M as B,A as U}from"./index-BJ-FvVnE.js";const k={name:"mail",size:24,node:[["path",{d:"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7",key:"132q7q"}],["rect",{x:"2",y:"4",width:"20",height:"16",rx:"2",key:"izxlao"}]]};k.node;const V=q(k),H=`
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`,Y=`
precision highp float;
varying vec2 v_uv;
uniform float u_time;
uniform float u_aspect;
float hash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1,0,0)), u.x),
        mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), u.x), u.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), u.x),
        mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), u.x), u.y), u.z);
}
void main() {
  float t = u_time * 0.075;
  vec2 p = (v_uv - 0.5) * vec2(u_aspect, 1.0) * 1.65;
  vec2 warp = vec2(noise(vec3(p * 0.8 + 2.7, t)),
                   noise(vec3(p * 0.8 - 3.1, t * 0.85 + 7.0))) - 0.5;
  vec2 flow = p + warp * 1.8;
  float field = noise(vec3(flow * 0.72 + 5.0, t * 0.6));
  float sweep = 0.5 + 0.5 * sin(flow.x * 1.35 + flow.y * 1.05 + t * 0.8);
  vec3 blue = vec3(0.18, 0.27, 0.59);
  vec3 lilac = vec3(0.48, 0.36, 0.64);
  vec3 rose = vec3(0.66, 0.35, 0.46);
  vec3 color = mix(blue, lilac, smoothstep(0.2, 0.82, field));
  color = mix(color, rose, smoothstep(0.25, 0.95, sweep) * 0.83);
  float depth = mix(0.92, 0.34, smoothstep(0.0, 1.0, v_uv.y));
  color = mix(vec3(0.105, 0.105, 0.12), color, depth);
  // Stable subpixel dithering prevents bands on dark phone displays.
  color += (hash(vec3(gl_FragCoord.xy, 1.0)) - 0.5) / 255.0;
  gl_FragColor = vec4(color, 1.0);
}`;function I(l,x,r){const e=l.createShader(x);return e?(l.shaderSource(e,r),l.compileShader(e),e):null}function G({reduceMotion:l}){const x=h.useRef(null);return h.useEffect(()=>{const r=x.current;if(!r)return;const e=r.getContext("webgl",{alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1,powerPreference:"low-power"});if(!e)return;let i=null,m=null,o=null,d=null,u=0,v=0,y=0,A=-1/0,a=!0,f=!1;const n=window.matchMedia("(prefers-reduced-motion: reduce)"),b=()=>l||n.matches;function c(){m&&e.deleteBuffer(m),i&&e.deleteProgram(i),o&&e.deleteShader(o),d&&e.deleteShader(d),m=null,i=null,o=null,d=null}function p(){return o=I(e,e.VERTEX_SHADER,H),d=I(e,e.FRAGMENT_SHADER,Y),i=e.createProgram(),!o||!d||!i||(e.attachShader(i,o),e.attachShader(i,d),e.bindAttribLocation(i,0,"a_position"),e.linkProgram(i),!e.getProgramParameter(i,e.LINK_STATUS))||(e.useProgram(i),m=e.createBuffer(),!m)?(c(),!1):(e.bindBuffer(e.ARRAY_BUFFER,m),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),!0)}let w=null,S=null;function R(){w=e.getUniformLocation(i,"u_time"),S=e.getUniformLocation(i,"u_aspect")}function E(){!i||f||(e.uniform1f(w,16+y/1e3),e.uniform1f(S,r.width/r.height),e.drawArrays(e.TRIANGLES,0,3))}function _(){const{width:s,height:j}=r.getBoundingClientRect();if(!s||!j||f)return;const C=Math.min(window.devicePixelRatio||1,1.25,Math.sqrt(65e4/(s*j))),F=Math.max(1,Math.round(s*C)),L=Math.max(1,Math.round(j*C));(r.width!==F||r.height!==L)&&(r.width=F,r.height=L),e.viewport(0,0,F,L),E()}function N(s){u=0,!(document.hidden||!a||b()||f)&&(v&&(y+=Math.min(s-v,100)),v=s,s-A>=1e3/30&&(E(),A=s),u=requestAnimationFrame(N))}function g(){cancelAnimationFrame(u),v=0,E(),!document.hidden&&a&&!b()&&!f&&(u=requestAnimationFrame(N))}function M(s){s.preventDefault(),f=!0,cancelAnimationFrame(u)}function z(){f=!1,p()&&(R(),_(),g())}if(!p())return;R();const P=new ResizeObserver(_);P.observe(r);const T=new IntersectionObserver(([s])=>{a=s.isIntersecting,g()});return T.observe(r),r.addEventListener("webglcontextlost",M),r.addEventListener("webglcontextrestored",z),document.addEventListener("visibilitychange",g),n.addEventListener("change",g),_(),g(),()=>{cancelAnimationFrame(u),P.disconnect(),T.disconnect(),r.removeEventListener("webglcontextlost",M),r.removeEventListener("webglcontextrestored",z),document.removeEventListener("visibilitychange",g),n.removeEventListener("change",g),c()}},[l]),t.jsx("div",{className:"flow-gradient","aria-hidden":"true",children:t.jsx("canvas",{ref:x})})}function W({profile:l,onComplete:x}){const[r,e]=h.useState(l.displayName),[i,m]=h.useState(l.email),[o,d]=h.useState(!1),[u,v]=h.useState(""),y=h.useRef(null),A={...l,displayName:r.trim(),email:i.trim()},a=D(A);h.useEffect(()=>{const n=window.visualViewport;let b=0;const c=()=>{cancelAnimationFrame(b),b=requestAnimationFrame(()=>{const p=y.current;if(!p)return;p.style.top=`${n?.offsetTop??0}px`,p.style.height=`${n?.height??innerHeight}px`;const w=document.activeElement;w instanceof HTMLInputElement&&p.contains(w)&&w.scrollIntoView({block:"nearest"})})};return c(),n?.addEventListener("resize",c),n?.addEventListener("scroll",c),()=>{cancelAnimationFrame(b),n?.removeEventListener("resize",c),n?.removeEventListener("scroll",c)}},[]);function f(n){n.preventDefault(),d(!0),v(""),!(a.name||a.email)&&(x(A)||v("Your profile could not be saved. Please free up browser storage and try again."))}return t.jsxs("div",{className:"registration-screen",ref:y,children:[t.jsx("div",{className:"registration-background",children:t.jsx(G,{reduceMotion:l.preferences.reduceMotion})}),t.jsxs("section",{className:"registration-card","aria-labelledby":"registration-title",children:[t.jsx("a",{href:"./index.html",className:"registration-brand","aria-label":"Forma home",children:t.jsx(B,{small:!0})}),t.jsx("h1",{id:"registration-title",children:"Welcome to Forma"}),t.jsx("p",{children:"Preview profile · This session only."}),t.jsxs("form",{onSubmit:f,noValidate:!0,children:[t.jsx("label",{htmlFor:"registration-name",children:"Your name"}),t.jsx("input",{id:"registration-name",autoComplete:"name",value:r,onChange:n=>e(n.target.value),placeholder:"Full name",maxLength:100,required:!0,"aria-invalid":o&&!!a.name,"aria-describedby":o&&a.name?"registration-name-error":void 0}),o&&a.name&&t.jsx("p",{className:"registration-error",id:"registration-name-error",children:a.name}),t.jsx("label",{htmlFor:"registration-email",children:"Email address"}),t.jsxs("div",{className:"registration-email",children:[t.jsx(V,{size:18}),t.jsx("input",{id:"registration-email",type:"email",autoComplete:"email",value:i,onChange:n=>m(n.target.value),placeholder:"you@example.com",maxLength:254,required:!0,"aria-invalid":o&&!!a.email,"aria-describedby":o&&a.email?"registration-email-error":void 0})]}),o&&a.email&&t.jsx("p",{className:"registration-error",id:"registration-email-error",children:a.email}),t.jsxs("button",{type:"submit",className:"registration-continue",children:["Continue",t.jsx(U,{size:18})]}),u&&t.jsx("p",{className:"registration-error",role:"alert",children:u})]})]})]})}export{W as default};
