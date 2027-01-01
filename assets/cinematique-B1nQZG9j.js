import{V as m,aq as k,f as V,A as z,i as q,D as C,v as D,w as L,a as P,x as _,y as j,P as Q,G as F,Q as N,aI as W,c as Y,u as H}from"./three-CYzZ_42L.js";import{G as X,b as Z}from"./world-Q8YINZmN.js";import{h7 as b,dh as s,h8 as J,di as K,h9 as ee,ha as te}from"./index-BHJe5B_t.js";import{q as G}from"./jauge-poussiere-DuYqcEmw.js";import"./fanions-Bvv7XAaR.js";const M=120,se=3400,I=.42,ie=4200,T=`
  float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float bruit(vec3 x) {
    vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float nuage(vec3 p) { return bruit(p) * 0.55 + bruit(p * 2.1 + 7.0) * 0.3 + bruit(p * 4.3 + 19.0) * 0.15; }
`,oe=`
  varying vec3 vP; varying vec3 vN; varying vec3 vVue; varying vec2 vUv;
  void main() {
    vP = position; vUv = uv; vN = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vVue = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`,ae=`
  uniform vec3 uAxe; uniform float uAngle; uniform float uFeu; uniform float uAlpha; uniform float uTemps;
  varying vec3 vP; varying vec3 vN; varying vec3 vVue; varying vec2 vUv;
  ${T}
  void main() {
    vec3 d = normalize(vP);
    float a = acos(clamp(dot(d, uAxe), -1.0, 1.0));
    float n = nuage(d * 9.0 + vec3(0.0, uTemps * 0.25, 0.0));
    float bord = uAngle - a + (n - 0.5) * 0.22;
    float dedans = smoothstep(0.0, 0.1, bord);
    float feu = exp(-pow(bord / 0.05, 2.0)) * (1.0 - smoothstep(0.9, 2.4, uAngle));
    float lum = 0.45 + 0.55 * max(0.0, dot(vN, vVue));
    vec3 c = mix(vec3(0.05, 0.038, 0.03), vec3(0.3, 0.24, 0.185), smoothstep(0.25, 0.75, n)) * lum + vec3(1.0, 0.45, 0.12) * feu * uFeu;
    gl_FragColor = vec4(c, max(dedans * (0.72 + 0.28 * n), feu * 0.9) * uAlpha);
  }
`,re=`
  uniform float uT; uniform float uTemps;
  varying vec3 vP; varying vec3 vN; varying vec3 vVue; varying vec2 vUv;
  ${T}
  void main() {
    vP = position; vUv = uv;
    float n = nuage(position * 2.4 + vec3(0.0, -uTemps * 0.35, 0.0));
    vec3 p = position * (0.55 + 0.95 * n);
    p.y *= 0.75 + 0.35 * uT;
    vN = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vVue = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`,ne=`
  uniform float uT; uniform float uTemps; uniform float uFeu;
  varying vec3 vP; varying vec3 vN; varying vec3 vVue; varying vec2 vUv;
  ${T}
  void main() {
    float n = nuage(vP * 3.5 + vec3(0.0, -uTemps * 0.7, 0.0));
    float face = max(0.0, dot(vN, vVue));
    float chaud = clamp(1.2 - uT * 0.55 + (n - 0.5) * 2.2, 0.0, 1.0);
    vec3 c = mix(vec3(0.2, 0.15, 0.115) * (0.25 + 1.3 * n), mix(vec3(0.9, 0.2, 0.03), vec3(1.0, 0.72, 0.35), chaud) * (0.7 + 1.3 * chaud), smoothstep(0.15, 0.75, chaud));
    float a = smoothstep(0.02, 0.55, face * (0.6 + 0.8 * n)) * (1.0 - smoothstep(1.6, 3.2, uT));
    gl_FragColor = vec4(c * uFeu, a);
  }
`,ce=`
  uniform float uTemps; uniform float uAlpha;
  varying vec3 vP; varying vec3 vN; varying vec3 vVue; varying vec2 vUv;
  ${T}
  void main() {
    float l = vUv.y;
    float n = nuage(vec3(vP.x * 2.6, vP.y * 0.7 - uTemps * 3.0, vP.z * 2.6));
    float a = pow(1.0 - l, 1.7) * smoothstep(0.02, 0.2, l) * smoothstep(0.0, 0.8, abs(dot(vN, vVue))) * (0.35 + n);
    vec3 c = mix(vec3(1.0, 0.5, 0.16), vec3(0.85, 0.17, 0.03), smoothstep(0.05, 0.5, l));
    gl_FragColor = vec4(c * a * 0.6 * uAlpha, 1.0);
  }
`,he=`
  uniform float uAlpha;
  varying vec3 vP; varying vec3 vN; varying vec3 vVue; varying vec2 vUv;
  void main() {
    float f = pow(1.0 - max(0.0, dot(vN, vVue)), 2.2);
    float avant = smoothstep(0.35, -0.9, normalize(vP).y);
    gl_FragColor = vec4(vec3(1.0, 0.42, 0.12) * (f * 0.8 + 0.12 * avant) * avant * uAlpha, 1.0);
  }
`,le=`
  uniform float uTemps; uniform float uAlpha;
  varying vec3 vP; varying vec3 vN; varying vec3 vVue; varying vec2 vUv;
  ${T}
  void main() {
    vec3 p = vec3(vUv.x * 14.0, vUv.y * 3.2 - uTemps * 0.9, uTemps * 0.5);
    float n = nuage(p); float n2 = nuage(p * 2.7 + 3.0);
    float haut = 0.62 + 0.3 * nuage(vec3(vUv.x * 7.0, uTemps * 0.6, 4.0));
    float a = 1.0 - smoothstep(haut - 0.22, haut + 0.05, vUv.y + (n - 0.5) * 0.25);
    a *= smoothstep(0.0, 0.1, vUv.x) * (1.0 - smoothstep(0.9, 1.0, vUv.x));
    vec3 c = mix(vec3(0.045, 0.034, 0.027), vec3(0.42, 0.33, 0.25), smoothstep(0.3, 0.72, n * 0.6 + n2 * 0.4)) * (0.45 + 0.8 * vUv.y);
    c += vec3(0.9, 0.34, 0.08) * pow(max(0.0, 1.0 - vUv.y), 3.0) * n2 * 0.35;
    gl_FragColor = vec4(c, a * uAlpha);
  }
`,ue=`
  attribute vec3 vitesse; attribute float taille;
  uniform float uT; uniform float uEchelle;
  varying float vA; varying float vChaud;
  void main() {
    vec3 p = vitesse * uT; p.y -= 26.0 * uT * uT;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vA = smoothstep(0.0, 0.08, uT) * (1.0 - smoothstep(2.2, 3.4, uT)) * step(-6.0, p.y);
    vChaud = 1.0 - smoothstep(0.6, 2.8, uT);
    gl_PointSize = clamp(taille * uEchelle / max(1.0, -mv.z), 1.0, 7.0);
    gl_Position = projectionMatrix * mv;
  }
`,ve=`
  varying float vA; varying float vChaud;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5 || vA < 0.01) discard;
    gl_FragColor = vec4(mix(vec3(0.3, 0.24, 0.19), vec3(1.5, 0.5, 0.12), vChaud), vA * (1.0 - r));
  }
`,A=(S,e,i)=>{const t=document.createElement("div");return t.setAttribute("aria-hidden","true"),t.className=e,t.style.cssText=`position:absolute;pointer-events:none;${i}`,S.appendChild(t),t};function pe(S){const e=new H(1,S),i=e.attributes.position,t=G(2027),o=Array.from({length:22},()=>({v:new m(t()*2-1,t()*2-1,t()*2-1).normalize(),r:.12+t()*.26})),u=Array.from({length:9},()=>({v:new m(t()*2-1,t()*2-1,t()*2-1).multiplyScalar(2+t()*5),p:t()*6})),l=new Float32Array(i.count*3),r=new m,d=new V("#6b5d52"),n=new V("#2c2521"),v=new V("#ff6a1c"),h=new V;for(let a=0;a<i.count;a++){r.fromBufferAttribute(i,a).normalize();let f=0;for(const p of u)f+=Math.sin(r.dot(p.v)*1.6+p.p);let x=1+f*.022,c=0;for(const p of o){const y=r.distanceTo(p.v)/p.r;y<1.25&&(x+=y<1?-.1*p.r*2.4*(1-y*y):.05*p.r*(1.25-y)*4,c=Math.max(c,1-y))}i.setXYZ(a,r.x*x*1.08,r.y*x,r.z*x*.94);const g=Math.max(0,-r.y-.25)*Math.max(0,Math.sin(f*2.2+r.x*9)*.7+.35);h.copy(d).lerp(n,Math.min(1,Math.max(0,c*.9+f*.05))).lerp(v,Math.min(1,g*1.5)),l[a*3]=h.r,l[a*3+1]=h.g,l[a*3+2]=h.b}return e.setAttribute("color",new P(l,3)),e.computeVertexNormals(),e}class be{constructor(e,i,t){this.o=t;const o=t.rayonM;this.centre=new m(0,-o,0),this.racine.name="cinematique-prestige",this.racine.userData.cinematique=!0;const u=new k({vertexColors:!0,emissive:new V("#3a1c0c"),emissiveIntensity:.55,fog:!1});this.mats.push(u),this.roche=this.mesh(pe(t.leger?9:16),u,this.meteore),this.roche.userData[X]=!0,this.halo=this.shader(he,{uAlpha:{value:1}},{blending:z}),this.mesh(new q(1.16,40,24),this.halo,this.meteore),this.trainee=this.shader(ce,{uTemps:{value:0},uAlpha:{value:1}},{blending:z,side:C});const l=new D(1.12,11,40,12,!0);l.translate(0,5.4,0),this.mesh(l,this.trainee,this.meteore),this.racine.add(this.meteore),this.matOnde=this.shader(ae,{uAxe:{value:new m(0,1,0)},uAngle:{value:0},uFeu:{value:t.flashsReduits||t.calme?.55:2.2},uAlpha:{value:1},uTemps:{value:0}}),this.onde=this.mesh(new q(o+30,96,64),this.matOnde,this.racine),this.onde.position.copy(this.centre),this.onde.renderOrder=4,this.matBoule=this.shader(ne,{uT:{value:0},uTemps:{value:0},uFeu:{value:t.flashsReduits||t.calme?.45:1}},{vertexShader:re}),this.boule=this.mesh(new q(1,72,48),this.matBoule,this.racine),this.boule.renderOrder=6;const r=G(77),d=Math.round(ie*(t.leger?.3:1)),n=new Float32Array(d*3),v=new Float32Array(d);for(let c=0;c<d;c++){const g=r()*Math.PI*2,p=.35+r()*.95,y=90+r()*r()*330;n[c*3]=Math.cos(g)*Math.cos(p)*y,n[c*3+1]=Math.sin(p)*y*.8,n[c*3+2]=Math.sin(g)*Math.cos(p)*y,v[c]=3+r()*r()*16}const h=new L;h.setAttribute("position",new P(new Float32Array(d*3),3)),h.setAttribute("vitesse",new P(n,3)),h.setAttribute("taille",new P(v,1)),this.geos.push(h),this.matGrains=new _({uniforms:{uT:{value:0},uEchelle:{value:900}},vertexShader:ue,fragmentShader:ve,transparent:!0,depthWrite:!1,fog:!1}),this.mats.push(this.matGrains),this.grains=new j(h,this.matGrains),this.grains.frustumCulled=!1,this.grains.renderOrder=5,this.racine.add(this.grains),this.matMur=this.shader(le,{uTemps:{value:0},uAlpha:{value:1}},{side:C});const a=new Q(1500,190,24,1),f=a.attributes.position;for(let c=0;c<f.count;c++)f.setZ(c,(f.getX(c)/750)**2*260);if(a.translate(0,70,0),this.mur=this.mesh(a,this.matMur,this.racine),this.mur.renderOrder=7,!t.calme){const c=(y,O,E,B,R,$=1)=>{y.group.scale.setScalar($);const U=new F;U.add(y.group),this.racine.add(U),this.debris.push({o:U,dispose:()=>y.dispose(),x:O,y:E,v:B,dep:R,rx:2+r()*5,ry:1+r()*4})},g=["balai","brosse-a-recurer","balayeuse-poussee","brosse-a-dents"],p=t.modeles;c(p.outil(g[0]),-1.4,1.9,34,0,1.2),c(p.outil(g[2]),1.9,1.5,30,.25),t.leger||(c(p.vehicule("balayeuse-autoportee"),-3.4,2.8,32,.45),c(p.outil(g[1]),.7,2.6,38,.55,1.6),c(p.outil(g[0]),2.8,3.1,36,.7,1.2))}this.fusee=t.modeles.fusee(),this.racine.add(this.fusee.group);{const c=t.modeles.outil("brosse-a-dents"),g=new F;g.add(c.group),this.racine.add(g),this.brosse={o:g,dispose:()=>c.dispose()}}this.voile=A(i,"cine-voile","inset:0;opacity:0;background:radial-gradient(circle at 50% 60%, #a08e7c 0%, #6f6156 60%, #3b332d 100%);"),this.noir=A(i,"cine-noir","inset:0;opacity:0;background:#000;");const x="left:-10%;right:-10%;height:0;background:#000;box-shadow:0 0 60px 40px #000;visibility:hidden;";this.haut=A(i,"cine-paupiere",`top:0;border-radius:0 0 50% 50%;${x}`),this.bas=A(i,"cine-paupiere",`bottom:0;border-radius:50% 50% 0 0;${x}`),this.flash=A(i,"monde-flash","inset:0;opacity:0;background:radial-gradient(circle at 50% 45%, #fff 0%, #fff1d6 45%, #ffc98a 100%);"),this.decor=[this.onde,this.boule,this.grains,this.mur,...this.debris.map(c=>c.o),this.brosse.o,this.fusee.group],this.racine.traverse(c=>{c.layers.enable(Z),c.frustumCulled=!1}),this.cacher(),e.add(this.racine)}racine=new F;mats=[];geos=[];meteore=new F;roche;trainee;halo;onde;matOnde;boule;matBoule;grains;matGrains;mur;matMur;debris=[];brosse=null;fusee;decor;noir;haut;bas;voile;flash;styles=new Map;centre;cote=new m;dirImpact=new m;impact=new m;dirMeteore=new m;tmp=new m;tmp2=new m;cible=new m;verticale=new m;qA=new N;qB=new N;posCasque=new m;shader(e,i,t={}){const o=new _({uniforms:i,vertexShader:oe,fragmentShader:e,transparent:!0,depthWrite:!1,side:W,fog:!1,...t});return this.mats.push(o),o}mesh(e,i,t){const o=new Y(e,i);return this.geos.push(e),t.add(o),o}style(e,i,t){const o=`${i}:${t}`;i!=="visibility"&&this.styles.get(e)===o||(i!=="visibility"&&this.styles.set(e,o),e.style[i]=t)}cacher(){for(const e of this.decor)e.scale.setScalar(1);this.meteore.visible=this.onde.visible=this.boule.visible=this.grains.visible=this.mur.visible=!1;for(const e of this.debris)e.o.visible=!1;this.brosse&&(this.brosse.o.visible=!1),this.fusee&&(this.fusee.group.visible=!1)}prechauffer(e){for(const i of this.decor)i.visible=!0,i.position.copy(e),i.scale.setScalar(1e-5)}axes(e){this.cote.set(-e.z,0,e.x),this.dirImpact.set(0,Math.cos(I),0).addScaledVector(e,Math.sin(I)).normalize(),this.impact.copy(this.centre).addScaledVector(this.dirImpact,this.o.rayonM),this.dirMeteore.set(0,.29,0).addScaledVector(e,.94).addScaledVector(this.cote,.14).normalize()}poserMeteore(e,i,t){this.meteore.visible=!0,this.meteore.position.copy(e),this.meteore.scale.setScalar(i),this.meteore.quaternion.setFromUnitVectors(w,this.dirMeteore),this.roche.rotation.y=this.o.calme?.6:t%600*.35,this.trainee.uniforms.uTemps.value=this.o.calme?0:t%600}update(e,i,t,o){this.cacher(),this.axes(o.avant);const{calme:u}=this.o;if(e.phase==="preavis"){const n=Math.max(0,Math.min(1,e.t/e.duree)),v=16+420*n**2.6;return this.tmp.copy(t.position).addScaledVector(this.dirMeteore,se),this.poserMeteore(this.tmp,v,i),e.t>1&&e.t<e.duree-1&&this.prechauffer(this.tmp),this.trainee.uniforms.uAlpha.value=this.halo.uniforms.uAlpha.value=Math.min(1,e.t/1.5),this.style(this.noir,"opacity",b(e.duree-.25,e.duree,e.t).toFixed(3)),.35*n*n}const l=e.t;l<s.impact&&(this.trainee.uniforms.uAlpha.value=this.halo.uniforms.uAlpha.value=1,this.poserMeteore(this.positionMeteore(l,this.tmp),M,i));const r=l-s.impact,d=l<(u?s.noir:s.sol);if(r>=0&&d&&(this.onde.visible=!0,this.onde.position.copy(this.centre),this.matOnde.uniforms.uAxe.value.copy(this.dirImpact),this.matOnde.uniforms.uAngle.value=.06+3.3*(r/(s.ondeFin-s.impact))**.8,this.matOnde.uniforms.uTemps.value=i%600,this.boule.visible=r<3.2,this.boule.position.copy(this.impact),this.boule.scale.setScalar(110+360*(1-Math.exp(-r*1.3))),this.boule.quaternion.setFromUnitVectors(w,this.dirImpact),this.matBoule.uniforms.uT.value=r,this.matBoule.uniforms.uTemps.value=i%600,this.grains.visible=!u&&r<3.4,this.grains.position.copy(this.impact),this.grains.quaternion.setFromUnitVectors(w,this.dirImpact),this.matGrains.uniforms.uT.value=r),!u&&l>=s.sol&&l<s.noir){const n=(l-s.sol)/(s.choc-s.sol),v=760*(1-n)+3;this.mur.visible=n<1.02,this.mur.position.copy(o.agent).addScaledVector(o.avant,v),this.mur.rotation.y=Math.atan2(-o.avant.x,-o.avant.z),this.matMur.uniforms.uTemps.value=i%600;for(const h of this.debris){const a=l-(s.sol+.3+h.dep),f=30-h.v*.62*a;h.o.visible=a>0&&f>-4,h.o.visible&&(h.o.position.copy(o.agent).addScaledVector(o.avant,f).addScaledVector(this.cote,h.x),h.o.position.y+=h.y+Math.sin(a*3)*.7,h.o.rotation.set(a*h.rx,a*h.ry,0))}}if(this.fusee&&l>=s.fusee&&(this.fusee.group.visible=!0,this.fusee.group.position.copy(o.rampe),this.fusee.setDecollage(J(l))),this.brosse&&l>=s.brosse&&l<s.brosseFin){const n=(l-s.brosse)/(s.brosseFin-s.brosse);this.tmp.copy(o.agent).addScaledVector(o.avant,1.1),this.tmp.y=o.agent.y+1.35,this.brosse.o.visible=!0,this.brosse.o.position.lerpVectors(o.rampe,this.tmp,n),this.brosse.o.position.y+=5.5*4*n*(1-n)*.55+1.2*(1-n),this.brosse.o.scale.setScalar(5-3.6*n),this.brosse.o.rotation.set(u?.4:n*9,n*2,.5)}return this.calques(l),0}calques(e){const{calme:i,flashsReduits:t}=this.o,o=ee(e,i);this.style(this.noir,"opacity",o.toFixed(3));const u=1-te(e,i),l=u>.001&&o<.999;if(this.haut.style.visibility=this.bas.style.visibility=l?"visible":"hidden",l){const a=`${(u*58).toFixed(1)}%`;this.style(this.haut,"height",a),this.style(this.bas,"height",a)}const r=i?0:b(s.choc-.35,s.choc+.1,e)*(e<s.reveil?1:0),d=this.o.survie&&e<s.noir?.8*b(s.impact+.2,s.ondeFin,e):0,n=e>=s.bascule?.5*(1-b(s.reveil+.5,s.fuseePosee,e)):0;this.style(this.voile,"opacity",Math.max(r*.96,n,d).toFixed(3));const v=e-s.impact,h=t||i||v<0?0:v<.12?v/.12:Math.max(0,1-(v-.12)/.9);this.style(this.flash,"opacity",(.9*h).toFixed(3))}positionMeteore(e,i){const t=1-(Math.max(0,e)/s.impact)**1.5;return i.copy(this.impact).addScaledVector(this.dirMeteore,(this.o.calme?1900:this.o.leger?2300:3600)*t+M*.3)}cadrer(e,i,t,o){this.axes(o.avant);const{calme:u,leger:l,rayonM:r}=this.o;this.posCasque.copy(t.position),this.qA.copy(t.quaternion),this.verticale.copy(w);let d=.12,n=0;if(!u&&e<s.planLarge){const a=this.positionMeteore(e,this.tmp);t.position.copy(a).addScaledVector(this.dirMeteore,M*(2.3+.35*e)).addScaledVector(this.cote,M*(4.1-.45*e)).addScaledVector(w,M*1.2),this.cible.copy(this.centre).lerp(a,.8),d=8,n=2.5}else if(e<s.sol||u&&e<s.noir){const a=u?0:e-s.planLarge;this.tmp2.set(0,.5,0).addScaledVector(this.cote,.86).addScaledVector(o.avant,.05-.03*a).normalize(),t.position.copy(this.centre).addScaledVector(this.tmp2,r+(l?900:1500)+30*a),this.cible.copy(this.centre).lerp(this.impact,.72),d=12,n=e<s.impact?0:26*Math.exp(-(e-s.impact)*1.6)}else if(e<s.bascule){if(t.position.copy(o.agent),t.position.y+=1.7,this.cible.copy(t.position).addScaledVector(o.avant,30),this.cible.y+=5,n=.02+.09*b(s.sol,s.choc,e),e>s.choc){const a=b(s.choc,s.noir,e);t.position.y-=1.2*a,this.cible.y+=40*a}}else{const a=u?1:b(s.reveil+2.6,s.fuseePosee,e);if(this.tmp2.copy(o.agent).sub(o.dome).setY(0).normalize(),t.position.copy(o.agent).addScaledVector(this.tmp2,4),t.position.y=Math.max(o.sol(t.position.x,t.position.z),o.agent.y-1)+.35+1.5*a,this.cible.copy(o.rampe),this.cible.y+=4+(e<s.fuseePosee?Math.min(34,K(e)):0),this.tmp.copy(o.rampe).lerp(o.dome,.6),this.tmp.y+=2.6,this.cible.lerp(this.tmp,b(s.fuseePosee-.6,s.dome+.5,e)),!u){const f=1.15*(1-a);this.verticale.set(0,Math.cos(f),0).addScaledVector(this.cote,Math.sin(f)),n=.03*Math.exp(-(((e-s.fuseePosee)/.35)**2))}}const v=n*this.o.secousse;if(v>0){const a=i*31;t.position.x+=(Math.sin(a)+Math.sin(a*1.73+1))*.5*v,t.position.y+=(Math.sin(a*1.31+2)+Math.sin(a*2.11))*.5*v,t.position.z+=Math.sin(a*1.57+4)*.5*v}t.up.copy(this.verticale),t.lookAt(this.cible),t.up.set(0,1,0);const h=b(s.casque,s.duree,e);return h>0&&(t.position.lerp(this.posCasque,h),this.qB.copy(t.quaternion),t.quaternion.slerpQuaternions(this.qB,this.qA,h)),t.updateMatrixWorld(),d}dispose(){for(const e of this.debris)e.o.removeFromParent(),e.dispose();this.debris.length=0,this.brosse&&(this.brosse.o.removeFromParent(),this.brosse.dispose(),this.brosse=null),this.fusee&&(this.fusee.group.removeFromParent(),this.fusee.dispose(),this.fusee=null),this.racine.removeFromParent();for(const e of this.geos)e.dispose();for(const e of this.mats)e.dispose();for(const e of[this.noir,this.haut,this.bas,this.voile,this.flash])e.remove()}}const w=new m(0,1,0);export{be as CinematiquePrestige};
