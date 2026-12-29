/* Display-only fibre coordinates. Static positions and topology stay untouched. */
function tissueGeometry(id, positions, indices, dynamic = false) {
  const g = new THREE.BufferGeometry(),
    p = new THREE.Float32BufferAttribute(positions, 3);
  g.setAttribute('position', p);
  g.setIndex(indices);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  const shade = DATA.shading[id],
    uv = [],
    coeff = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    if (dynamic) uv.push((i % 20) / 20, Math.floor(i / 20) / 25);
    else if (id === 'mm' || id === 'ml') {
      const r = Math.hypot((x - (id === 'mm' ? -19 : 19)) * 0.9, z * 1.06);
      uv.push(r, y);
    } else if (id === 'acl') uv.push(x - 0.1 * y, z * 0.61 + y * 0.79);
    else if (id === 'pcl') uv.push(x + 0.16 * y, z * 0.91 - y * 0.39);
    else
      uv.push(
        x + (id === 'mcl' ? 0.21 : id === 'lcl' ? 0.08 : 0) * y,
        z + (id === 'lcl' ? -0.15 : 0.02) * y
      );
    if (!shade || dynamic) coeff.push(1, 0.9, 0.52);
    else coeff.push(shade.self[i] / 255, shade.contact[i] / 255, shade.curve[i] / 255);
  }
  // Unwrap the ring seam for the fibre map without changing geometric adjacency.
  if (dynamic) {
    uv.length = 0;
    for (let i = 0; i < p.count; i++) {
      const a = ((i % 20) * Math.PI) / 10;
      uv.push(Math.cos(a) * 4, Math.sin(a) * 4);
    }
  }
  g.setAttribute('weave', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('bake', new THREE.Float32BufferAttribute(coeff, 3));
  g.setAttribute('rest', p.clone());
  return g;
}
function tissueMaterial(id) {
  const kind = parts[id].group;
  const mat = new THREE.MeshStandardMaterial({ roughness: [0.77, 0.42, 0.54, 0.3, 0.5, id === 'synovium' ? 0.35 : 0.65][kind], metalness: 0 });
  const vars = {
    uSoft: { value: 0 },
    uEmphasis: { value: 0 },
    uContact: { value: 0.44 },
    uType: { value: id === 'fat' ? 5 : id === 'capsule' ? 6 : id === 'synovium' ? 7 : kind },
    uWindow: { value: 0 },
  };
  mat.userData.vars = vars;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, vars);
    const header = 'varying vec3 samplePos, occlusion; varying vec2 strands;\n';
    shader.vertexShader =
      header +
      'attribute vec3 rest,bake; attribute vec2 weave;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsamplePos=rest;occlusion=bake;strands=weave;'
      );
    shader.fragmentShader =
      header +
      [
        'uniform float uSoft,uEmphasis,uContact,uType,uWindow;',
        'float dice(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}',
        'float granular(vec3 p){vec3 q=floor(p),f=fract(p),a=vec3(1,0,0);f=f*f*(3.-2.*f);',
        'return mix(mix(mix(dice(q),dice(q+a.xyy),f.x),mix(dice(q+a.yxy),dice(q+a.xxy),f.x),f.y),',
        'mix(mix(dice(q+a.yyx),dice(q+a.xyx),f.x),mix(dice(q+a.yxx),dice(q+1.),f.x),f.y),f.z);}',
        'float silk(vec2 q){vec2 uv=q+.09*sin(q*.88)+.03*sin(q*3.);',
        'float band=uv.x+uv.y*.61;float alias=1.-smoothstep(.15,1.,fwidth(band)*2.35);',
        'return (granular(vec3(uv*1.6,0.))-.5)*.41 + (cos(band*13.)*.115+cos(band*24.)*.086+cos(band*5.)*.085)*alias;}',
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            [
              '#include <color_fragment>',
              'vec3 pos=samplePos;',
              'float lens=length((pos.xy-vec2(15.,11.))/vec2(14.5,13.));',
              'if(uWindow>.5 && lens<1.) discard;',
              'if(uWindow>.5 && lens<1.025) diffuseColor.rgb*=.60;',
              'float grain=granular(pos*3.65)-.5;',
              'float mottling=granular(pos*.31)-.5;',
              'float bump=0.;',
              'if(uType<.5){',
              'float axial=granular(pos*vec3(.94,.3,.94))-.5;',
              'float bone=mottling*.18+axial*.14+grain*.14+(granular(pos*1.7)-.5)*.10;',
              'diffuseColor.rgb*=vec3(1.)+vec3(.73,1.,1.28)*bone;',
              'bump=(grain*.09+axial*.19+mottling*.15);',
              'if(abs(pos.y)>109.985){float pits=smoothstep(.51,.79,granular(pos*1.05)+grain*.21);diffuseColor.rgb*=vec3(.94,.82,.7)-pits*vec3(.31,.37,.43);bump+=pits*.35;}',
              '}else if(uType<2.5){',
              'float threads=silk(strands+vec2(mottling*.19,mottling*.07));',
              'diffuseColor.rgb*=vec3(.97+threads*.82+grain*.11+mottling*.17);bump=threads*.55+grain*.045;',
              '}else if(uType>4.5 && uType<5.5){',
              'float lobes=granular(pos*.61+mottling*.22)-.5;',
              'float ridges=exp(-52.*lobes*lobes);',
              'diffuseColor.rgb*=vec3(1.+mottling*.21+grain*.09+lobes*.17)+vec3(.05,.11,.14)*ridges;',
              'bump=lobes*.47+grain*.05-ridges*.26;',
              '}else if(uType>5.5){',
              'float fibers=silk(pos.xy*vec2(.55,.36)+mottling*.55);',
              'diffuseColor.rgb*=1.+mottling*.18+grain*.07+fibers*.56;',
              'bump=fibers*.19+grain*.065+mottling*.22;',
              '}else{diffuseColor.rgb*=1.+mottling*.12+grain*.04;bump=mottling*.1;}',
              'float ao=mix(1.,occlusion.x,.96)*mix(1.,occlusion.y,uContact)*(1.+.085*(occlusion.z*2.-1.));',
              'diffuseColor.rgb*=ao;',
            ].join('\n')
          )
          .replace(
            '#include <normal_fragment_maps>',
            [
              '#include <normal_fragment_maps>',
              'vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);',
              'vec3 b1=cross(sy,normal),b2=cross(normal,sx);float jac=dot(sx,b1);',
              'vec3 gradient=(dFdx(bump)*b1+dFdy(bump)*b2)*sign(jac);',
              'normal=normalize(normal-.135*gradient/(abs(jac)+.008));',
            ].join('\n')
          )
          .replace(
            '#include <opaque_fragment>',
            [
              'float rim=pow(1.-clamp(abs(normal.z),0.,1.),2.4);',
              'outgoingLight+=rim*(vec3(.07,.12,.145)+vec3(.28,.105,.012)*uEmphasis);',
              'if(uSoft>0.){outgoingLight=mix(vec3(.082,.166,.208),vec3(.57,.91,.94),rim);diffuseColor.a*=.42+1.16*rim;}',
              '#include <opaque_fragment>',
            ].join('\n')
          ),
      ].join('\n');
  };
  return mat;
}
function tint(id, m, hot, ghost) {
  const mat = m.material,
    uniform = mat.userData.vars;
  if (mat.transparent !== ghost) {
    mat.transparent = ghost;
    mat.depthWrite = !ghost;
    mat.needsUpdate = true;
  }
  mat.opacity = ghost ? transparency : 1;
  uniform.uWindow.value = Number(id === 'capsule' && display === 'wall');
  uniform.uSoft.value = Number(ghost);
  uniform.uEmphasis.value = Number(hot);
  uniform.uContact.value =
    solo || display === 'spread'
      ? 0
      : motionMode()
        ? 0.28
        : hidden.size || display === 'xray'
          ? 0.21
          : 0.79;
  const tissue = [0xe1cbb0, 0x8eb7c8, 0xe9d9bc, 0x70aaa9][parts[id].group];
  const surface = { fat: 0xefbe65, capsule: 0xdbcbb3, synovium: 0xd97872 }[id];
  mat.color.set(surface || (hot && !solo ? 0xf8ae5c : tissue));
  m.renderOrder = ghost ? 5 : 0;
}
