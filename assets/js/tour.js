/* Virtual tour. Zones come from #tour-data. A zone with "pano" (equirectangular 2:1 image) gets a 360 viewer; others show a photo sequence. */
(function(){
  var dataEl=document.getElementById('tour-data');if(!dataEl)return;
  var D=JSON.parse(dataEl.textContent),Z=D.zones,root=document.getElementById('tour');
  var stage=root.querySelector('.tour-stage'),ph=stage.querySelector('.tour-ph'),cv=stage.querySelector('.tour-pano'),
      title=root.querySelector('.tour-cap h2'),count=root.querySelector('.tour-count'),
      mapBox=root.querySelector('.tour-map'),zl=root.querySelector('.tour-zones'),info=root.querySelector('.tour-info'),
      b360=root.querySelector('.tour-360'),opener=null,zi=0,pi=0,pad=function(n){return(n<10?'0':'')+n};
  /* optional entrance video */
  var entry=document.querySelector('.tour-entry');
  if(D.entryVideo&&entry){var v=document.createElement('video');v.src=D.entryVideo;v.muted=true;v.loop=true;v.autoplay=true;v.playsInline=true;v.setAttribute('aria-hidden','true');entry.insertBefore(v,entry.firstChild);var im=entry.querySelector(':scope>img');if(im)v.poster=im.src;}
  /* build map pins and zone list */
  Z.forEach(function(z,i){
    var p=document.createElement('button');p.type='button';p.className='tour-pin'+(z.edge?' edge':'');p.style.setProperty('--x',z.x+'%');p.style.setProperty('--y',z.y+'%');p.textContent=i+1;p.setAttribute('aria-label',z.title);p.dataset.i=i;mapBox.appendChild(p);
    var li=document.createElement('li'),b=document.createElement('button');b.type='button';b.dataset.i=i;b.innerHTML='<span>'+pad(i+1)+'</span>'+z.title;li.appendChild(b);zl.appendChild(li);
  });
  function show(){
    var z=Z[zi],ph0=z.photos[pi];
    if(!pano.on){ph.src=ph0.src;ph.alt=ph0.alt;ph.style.animation='none';void ph.offsetWidth;ph.style.animation=''}
    title.textContent=z.title;
    count.innerHTML='<span>'+pad(pi+1)+'</span><i></i><span>'+pad(z.photos.length)+'</span>';
    info.innerHTML='<h3></h3><p></p><a></a>';info.querySelector('h3').textContent=z.title;info.querySelector('p').textContent=z.text;
    var a=info.querySelector('a');a.href=z.href;a.textContent=z.cta||'Visit this page';
    root.querySelectorAll('[data-i]').forEach(function(e){if(+e.dataset.i===zi)e.setAttribute('aria-current','true');else e.removeAttribute('aria-current')});
    b360.classList.toggle('show',!!z.pano);
    var cl=root.querySelector('.tour-cap a');if(cl){cl.href=z.href;cl.textContent=z.cta||'Visit this page'}
  }
  function zone(i){zi=(i+Z.length)%Z.length;pi=0;pano.stop();show();preload()}
  function step(d){var n=Z[zi].photos.length;if(pano.on)return;pi+=d;if(pi<0){zone(zi-1);pi=Z[zi].photos.length-1;show();return}if(pi>=n){zone(zi+1);return}show();preload()}
  function preload(){var z=Z[zi],n=z.photos[pi+1];if(n){var i=new Image();i.src=n.src}}
  /* WebGL equirectangular viewer, only started when a zone has a pano image */
  var pano={on:false,gl:null,raf:0,yaw:0,pitch:0,fov:1.2,
    start:function(src){
      var gl=cv.getContext('webgl');if(!gl)return false;
      var vs='attribute vec2 p;varying vec2 u;void main(){u=p;gl_Position=vec4(p,0.,1.);}';
      var fs='precision mediump float;varying vec2 u;uniform sampler2D t;uniform vec3 c;uniform float f,a;const float PI=3.14159265;void main(){vec3 fw=vec3(sin(c.x)*cos(c.y),sin(c.y),cos(c.x)*cos(c.y));vec3 rt=normalize(cross(vec3(0.,1.,0.),fw));vec3 up=cross(fw,rt);float h=tan(f*.5);vec3 d=normalize(fw+rt*u.x*h*a+up*u.y*h);vec2 uv=vec2(atan(d.x,d.z)/(2.*PI)+.5,.5-asin(d.y)/PI);gl_FragColor=texture2D(t,uv);}';
      function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o}
      var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);gl.useProgram(pr);
      var bf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      var loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
      var tx=gl.createTexture(),img=new Image();img.crossOrigin='anonymous';
      var self=this;self.on=true;self.gl=gl;stage.classList.add('is-pano');
      img.onload=function(){if(!self.on)return;gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        (function loop(){if(!self.on)return;var w=cv.clientWidth*devicePixelRatio|0,h=cv.clientHeight*devicePixelRatio|0;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);
          gl.uniform3f(gl.getUniformLocation(pr,'c'),self.yaw,self.pitch,0);gl.uniform1f(gl.getUniformLocation(pr,'f'),self.fov);gl.uniform1f(gl.getUniformLocation(pr,'a'),w/h);
          gl.drawArrays(gl.TRIANGLE_STRIP,0,4);self.raf=requestAnimationFrame(loop)})()};
      img.src=src;return true},
    stop:function(){this.on=false;cancelAnimationFrame(this.raf);stage.classList.remove('is-pano');if(this.gl){var l=this.gl.getExtension('WEBGL_lose_context');if(l)l.loseContext();this.gl=null;var n=cv.cloneNode(false);cv.parentNode.replaceChild(n,cv);cv=n;bind()}}};
  function bind(){var d=null;cv.addEventListener('pointerdown',function(e){d={x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId)});
    cv.addEventListener('pointermove',function(e){if(!d)return;pano.yaw-=(e.clientX-d.x)*.004*pano.fov;pano.pitch=Math.max(-1.4,Math.min(1.4,pano.pitch+(e.clientY-d.y)*.004*pano.fov));d={x:e.clientX,y:e.clientY}});
    cv.addEventListener('pointerup',function(){d=null});
    cv.addEventListener('wheel',function(e){e.preventDefault();pano.fov=Math.max(.6,Math.min(1.7,pano.fov+e.deltaY*.001))},{passive:false})}
  bind();
  b360.addEventListener('click',function(){var z=Z[zi];if(pano.on){pano.stop();show();return}if(z.pano&&pano.start(z.pano)){title.textContent=z.title+' · 360°'}});
  /* open / close */
  function setMap(on){root.classList.toggle('map-open',on);mapbtn.setAttribute('aria-expanded',on)}
  var mapbtn=root.querySelector('.tour-mapbtn');mapbtn.addEventListener('click',function(){setMap(!root.classList.contains('map-open'))});
  function open(from){opener=from||document.activeElement;root.classList.add('open');setMap(innerWidth>860);root.removeAttribute('aria-hidden');document.body.classList.add('tour-lock');zone(zi);root.querySelector('.tour-close').focus()}
  function close(){pano.stop();root.classList.remove('open');root.setAttribute('aria-hidden','true');document.body.classList.remove('tour-lock');if(opener)opener.focus();if(location.hash==='#tour')history.replaceState(null,'',location.pathname)}
  document.querySelectorAll('[data-tour-open]').forEach(function(b){b.addEventListener('click',function(){open(b)})});
  document.querySelectorAll('[data-place]').forEach(function(b){b.addEventListener('click',function(){var i=Z.findIndex(function(z){return z.id===b.dataset.place});if(i>-1){zi=i;open(b)}})});
  root.querySelector('.tour-close').addEventListener('click',close);
  root.querySelector('.tour-arr.l').addEventListener('click',function(){step(-1)});
  root.querySelector('.tour-arr.r').addEventListener('click',function(){step(1)});
  root.addEventListener('click',function(e){var t=e.target.closest('[data-i]');if(t)zone(+t.dataset.i)});
  document.addEventListener('keydown',function(e){if(!root.classList.contains('open'))return;
    if(e.key==='Escape')close();else if(e.key==='ArrowRight')step(1);else if(e.key==='ArrowLeft')step(-1);
    else if(e.key==='Tab'){var f=[].slice.call(root.querySelectorAll('button,a[href]')).filter(function(x){return x.offsetParent});var a=f[0],z=f[f.length-1];
      if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
  /* swipe on the photo */
  var sx=null;stage.addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});
  stage.addEventListener('touchend',function(e){if(sx===null||pano.on)return;var dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50)step(dx<0?1:-1);sx=null});
  if(location.hash==='#tour'||/[?&]open=1/.test(location.search))setTimeout(function(){open(document.querySelector('[data-tour-open]'))},50);
  window.LALUNA_TOUR={zone:zone,panoPlugin:pano};
})();
