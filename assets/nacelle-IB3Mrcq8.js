import{_ as h}from"./index-DAttRAau.js";import{aP as P,a8 as N,B as E,x as A,aJ as F,aK as M,aM as S,D as T,c as x,G as b,j as L,P as R}from"./three-D4LWvft8.js";import{m as _,s as O,d as U,S as I,b as V}from"./jauge-poussiere-pNnhaQ9b.js";import{c as B,d as D}from"./world-DXGfZZLF.js";import"./fanions-wxsiozq-.js";const z=[[.235,0],[.225,.15],[.17,.45],[.09,.78],[.01,1]],C=1.5,j=[.55,.6],Y="0.25",H=`
  attribute float aCoeur;
  attribute float aGraine;
  uniform float uTemps; uniform float uLongueur;
  varying vec2 vUv; varying float vCoeur; varying float vGraine; varying vec3 vN; varying vec3 vV;
  void main() {
    vUv = uv; vCoeur = aCoeur; vGraine = aGraine;
    vec3 p = position;
    float bas = 1.0 - uv.y;
    p.y += -bas * (uLongueur - 1.0) * (aCoeur > 0.0 ? aCoeur : 1.0);
    p.x += sin(uTemps * 13.0 + aGraine * 9.0 + bas * 4.0) * 0.035 * bas * bas;
    p.z += cos(uTemps * 11.0 + aGraine * 7.0 + bas * 5.0) * 0.035 * bas * bas;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vN = normalMatrix * normal; vV = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`,q=`
  uniform float uTemps; uniform vec3 uBord; uniform vec3 uCoeur;
  varying vec2 vUv; varying float vCoeur; varying float vGraine; varying vec3 vN; varying vec3 vV;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // Bruit qui se referme tous les t carreaux autour de la flamme (aucune couture).
  float n(vec2 p, float t) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    float a = mod(i.x, t), b = mod(i.x + 1.0, t);
    return mix(mix(h(vec2(a, i.y)), h(vec2(b, i.y)), f.x), mix(h(vec2(a, i.y + 1.0)), h(vec2(b, i.y + 1.0)), f.x), f.y); }
  void main() {
    float y = vUv.y; // 1 à la tuyère, 0 à la pointe
    float g = vGraine * 37.0;
    float bruit = n(vec2(vUv.x * 7.0, y * 4.0 + uTemps * 9.0 + g), 7.0) * 0.6 + n(vec2(vUv.x * 15.0, y * 9.0 + uTemps * 16.0 + g), 15.0) * 0.4;
    float face = abs(dot(normalize(vN), normalize(vV))); // le bord de la silhouette s'efface : un volume, pas un cône
    float a = smoothstep(0.02, 0.75, face) * smoothstep(0.0, 0.3, y) * (0.65 + 0.35 * bruit);
    a *= mix(1.0, smoothstep(0.0, 0.22, bruit + y * 1.25 - 0.62), ${Y});
    bool coeur = vCoeur > 0.0;
    vec3 c = coeur ? mix(uCoeur, vec3(1.0), smoothstep(0.75, 1.0, y) * 0.6) : mix(uBord, uCoeur * vec3(0.25, 0.6, 1.0), smoothstep(0.5, 1.25, y + bruit * 0.2));
    a *= coeur ? 0.75 : 0.8;
    gl_FragColor = vec4(c * a * (coeur ? 1.3 : 1.15), a * 0.95);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;function J(p,d=!1){const i=p.map((r,u)=>{const t=[0,1].map(a=>{const[l,e]=a?j:[1,1],o=new P(z.map(([n,G])=>new N(n*l,-G*e)).reverse(),18),m=o.attributes.position;for(let n=0;n<m.count;n++)o.attributes.uv.setY(n,1+m.getY(n)/e);return o.setAttribute("aCoeur",new E(new Float32Array(m.count).fill(a*e),1)),o.setAttribute("aGraine",new E(new Float32Array(m.count).fill(u*.37+a*.1),1)),o}),v=_(t,!1);for(const a of t)a.dispose();return v}),s={value:0},g={value:C},f=new A({uniforms:{uTemps:s,uLongueur:g,uBord:{value:new x("#0b4dff")},uCoeur:{value:new x("#8fd4ff")}},vertexShader:H,fragmentShader:q,transparent:!0,depthWrite:!1,side:T,blending:S,blendSrc:M,blendDst:F}),c=new b;return c.name="nacelle-flammes",i.forEach((r,u)=>{const t=new L(r,f);t.position.set(...p[u]),t.renderOrder=2,t.castShadow=t.receiveShadow=!1,t.userData.ombreFixee=!0,t.frustumCulled=!1,c.add(t)}),{group:c,animer(r,u){d||(s.value=r),g.value=C*(.3+.7*u)*(d?1:1+Math.sin(r*41)*.05)},dispose(){for(const r of i)r.dispose();f.dispose(),c.removeFromParent()}}}const y={x:1.45,y:.44,z:1.05},w=90;async function Q(p=!1,d=!1){const i=new b;i.name="nacelle";const s=new b;i.add(s);const g=d?(await h(async()=>{const{NACELLE_LEGER:e}=await import("./nacelle_leger-Bn5a5Rf9.js");return{NACELLE_LEGER:e}},[],import.meta.url)).NACELLE_LEGER:(await h(async()=>{const{NACELLE:e}=await import("./nacelle-B2knK1Bv.js");return{NACELLE:e}},[],import.meta.url)).NACELLE,f=["nacelle","cuve","hublot"].map(e=>O(g,e)),c=_(f,!1);for(const e of f)e.dispose();const r=new L(c,U());r.name="nacelle-corps",r.castShadow=r.receiveShadow=!0,s.add(r);const u=new R(1,1),t=I(["CNL","LIVRAISON DE POUSSIÈRE"],{w:512,h:224,fond:"#1c2a3c",couleur:"#f4f1e9",cadre:"#ff7a1a"});for(const e of[-1,1])V(u,t,s,[e*.99,1.12,0],[0,e*Math.PI/2,0],[1.06,.46,1]);const v=J([-1,1].flatMap(e=>[-1,1].map(o=>[e*y.x,y.y,o*y.z])),p);s.add(v.group);const a=B({longueur:6,rayonHaut:.8,rayonBas:.35,grains:420,tailleGrain:.3,couleur:"#6b6152"});a.group.rotation.x=Math.PI,a.setFaisceau(!1),s.add(a.group);const l=D({taillePx:4,trainee:45,largeurTrainee:1.6});return i.add(l.group),{group:i,animer(e,o,m){const n=o>w;s.visible=o<w*4,l.group.visible=n,n&&l.animer(e),s.visible&&(v.animer(e,m),a.animer(e))},verser(e,o){if(e===null){a.setFaisceau(!1);return}a.group.position.y=-e,a.setLongueur(e,.35),o&&a.setCouleur(o),a.setFaisceau(!0,.8)},dispose(){a.dispose(),l.dispose();for(const e of[c,u])e.dispose();v.dispose(),i.removeFromParent()}}}export{Q as creerNacelle};
