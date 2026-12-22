/* The moth of the entrance: it rests over the title on the closed curtain (nest) and on the title scroll behind it (perch), and
   flies between the two. One moth for the room (js/room.js) and for phones (js/mcurtain.js); its looks are in css/room.css.
   Moth(nest, perch, {reduced, closed}): closed() says whether the curtains have come to rest shut. */
window.Moth = function (nest, perch, opts) {
  'use strict';
  function smooth(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  var moth=document.createElement('span');
  moth.id='traveller'; moth.setAttribute('aria-hidden','true');
  moth.innerHTML='<i class="wingL"></i><i class="wingR"></i><i class="thorax"></i>';
  nest.appendChild(moth);
  var trip=0, flight=null, geometryDirty=false;
  var wings=[moth.children[0],moth.children[1]];
  function restPose(anchor) {
    var r=anchor.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,angle:anchor===perch?17:0};
  }
  function land(at) {
    if(trip) cancelAnimationFrame(trip);
    trip=0; flight=null;
    if(moth.parentNode!==at) at.appendChild(moth);
    moth.removeAttribute('style');
    wings.forEach(function(w){w.removeAttribute('style')});
  }
  function fly(to) {
    if(opts.reduced) {land(to);return}
    if(flight ? flight.to===to : moth.parentNode===to) return;
    var from=flight ? flight.pose : restPose(moth.parentNode);
    var end=restPose(to);
    if(!from.w || !end.w) {land(to);return}
    if(trip) cancelAnimationFrame(trip);
    geometryDirty=false;
    flight={from:from,pose:from,to:to,end:end,begin:performance.now(),descent:null};
    document.body.appendChild(moth);
    glide(flight.begin);
  }
  function glide(now) {
    var f=flight, a=f.from, back=f.to===nest;
    if(geometryDirty){f.end=restPose(f.to);geometryDirty=false}
    var b=f.end, ms=Math.max(0,now-f.begin), t, x,y,w,angle,amplitude;
    var u, lift;
    if(back) {
      // Stay above the lettering until both panels have settled.
      if(ms>=930 && opts.closed() && f.descent===null) f.descent=now;
      t=f.descent===null?0:Math.min(1,(now-f.descent)/480);
      if(t>=1){land(nest);return}
      u=smooth(0,1,t);
      var arc=Math.min(1,ms/850), drift=(ms-850)*.005;
      var radius=Math.min(b.w*.55,innerWidth*.095);
      var hx=b.x-radius*Math.cos(drift), hy=b.y-b.w*.78-radius*.33*Math.sin(drift);
      var approach=smooth(0,1,arc);
      var rise=Math.sin(arc*Math.PI);
      x=(a.x+(hx-a.x)*approach+radius*.48*rise)*(1-u)+b.x*u;
      y=(a.y+(hy-a.y)*approach-Math.min(a.y*.34,36)*rise+rise*12*Math.sin(arc*9))*(1-u)+b.y*u;
      w=a.w+(b.w-a.w)*(.72*approach+.28*u);
      angle=(a.angle*(1-approach)-32*rise+approach*15*Math.sin(drift))*(1-u);
      amplitude=Math.min(1,ms/90)*(1-smooth(.55,1,t));
    } else {
      t=Math.min(1,ms/1280);
      if(t>=1){land(perch);return}
      u=smooth(0,1,t); lift=Math.sin(Math.PI*t);
      x=a.x+(b.x-a.x)*u-a.w*.45*Math.sin(t*2*Math.PI)*lift;
      y=a.y+(b.y-a.y)*u-a.w*.39*lift+lift*11*Math.sin(t*5*Math.PI);
      w=a.w+(b.w-a.w)*u;
      angle=a.angle+(b.angle-a.angle)*u+lift*24*Math.sin(6*t);
      amplitude=Math.min(1,lift*4);
    }
    f.pose={x:x,y:y,w:w,angle:angle};
    moth.style.transform='translate3d('+(x-64)+'px,'+(y-34.2857)+'px,0) rotate('+angle+'deg) scale('+(w/128)+')';
    var beat=(1-Math.cos(ms*.039+1.45*Math.sin(ms*.005)))*34*amplitude;
    wings[0].style.transform='rotateY('+beat+'deg)';
    wings[1].style.transform='rotateY('+(-beat)+'deg)';
    trip=requestAnimationFrame(glide);
  }
  function dirty(){geometryDirty=true}
  addEventListener('resize',dirty); addEventListener('scroll',dirty,{passive:true});   // a phone's page can be scrolled under it
  // come to rest there, unless it is already on its way
  function settle(at) { if(!flight || flight.to!==at) land(at); }
  return {fly:fly, land:land, settle:settle};
};
