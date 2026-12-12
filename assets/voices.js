/* Voices and harmonies: pick a melody note, get a harmony, hear them together. */
window.Voices=(function(){
var SHARP=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"],FLAT=["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"],FLATKEYS=[1,3,5,8,10],OFFS=[0,2,4,5,7,9,11];
var CHORDS=[["1",[0,2,4],0,""],["2m",[1,3,5],2,"m"],["3m",[2,4,6],4,"m"],["4",[3,5,0],5,""],["5",[4,6,1],7,""],["6m",[5,0,2],9,"m"]];
var IV={1:"minor 2nd",2:"major 2nd",3:"minor 3rd",4:"major 3rd",5:"4th",6:"tritone",7:"5th",8:"minor 6th",9:"major 6th",10:"minor 7th",11:"major 7th",12:"octave"};
var st={key:7,deg:0,oct:4,chord:-1,mode:"together"},rowsData=[],AC=null,master=null;

/* ---- sound: a soft sung "ah" (sawtooth through vowel filters, with a little vibrato) ---- */
function ctx(){
  if(!AC){var C=window.AudioContext||window.webkitAudioContext;AC=new C();master=AC.createDynamicsCompressor();var g=AC.createGain();g.gain.value=.9;master.connect(g);g.connect(AC.destination)}
  if(AC.state==="suspended")AC.resume();return AC;
}
function voice(ac,dest,m,t,d){
  var f=440*Math.pow(2,(m-69)/12),o=ac.createOscillator();o.type="sawtooth";o.frequency.value=f;
  var lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=5.2;lg.gain.value=f*.007;lfo.connect(lg);lg.connect(o.frequency);
  var out=ac.createGain();out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(.4,t+.12);out.gain.setValueAtTime(.4,Math.max(t+.13,t+d-.25));out.gain.linearRampToValueAtTime(0,t+d);
  [[700,6,1],[1150,8,.7],[2600,10,.25]].forEach(function(F){var b=ac.createBiquadFilter();b.type="bandpass";b.frequency.value=F[0];b.Q.value=F[1];var g=ac.createGain();g.gain.value=F[2];o.connect(b);b.connect(g);g.connect(out)});
  out.connect(dest);o.start(t);lfo.start(t);o.stop(t+d+.05);lfo.stop(t+d+.05);
}
function play(ms){
  var ac=ctx(),t=ac.currentTime+.05;
  if(st.mode==="together"){ms.forEach(function(m){voice(ac,master,m,t,2.2)});return}
  ms.forEach(function(m,i){voice(ac,master,m,t+i*1.0,1.05)});
  ms.forEach(function(m){voice(ac,master,m,t+ms.length*1.0,2.2)});
}

/* ---- harmony logic ---- */
function render(){
  var root=document.getElementById("vx");if(!root)return;
  var rm=12*(st.oct+1)+st.key,names=FLATKEYS.indexOf(st.key)>-1?FLAT:SHARP;
  function M(s){return rm+OFFS[((s%7)+7)%7]+12*Math.floor(s/7)}
  function N(m){return names[m%12]}
  function D(s){return ((s%7)+7)%7+1}
  var s0=st.deg,mel=M(s0),rows=[];rowsData=[];
  function add(title,sub,steps){
    var ms=[mel].concat(steps.map(M));rowsData.push(ms);
    rows.push('<div class="row"><div class="nm">'+title+'<small>'+sub+'</small></div><div class="ch"><span class="c">'+N(mel)+'</span>'+
      steps.map(function(s){return '<span class="slash">+</span><span class="c">'+N(M(s))+'</span>'}).join("")+
      '<button class="vplay" data-play="'+(rowsData.length-1)+'">&#9654; Play</button></div></div>');
  }
  function iv(s){return IV[Math.abs(M(s)-mel)]||""}
  var hint="";
  if(st.chord<0){
    add("Third above","The classic harmony: "+iv(s0+2)+", scale degree "+D(s0+2),[s0+2]);
    add("Fifth above","Open and full: "+iv(s0+4)+", scale degree "+D(s0+4),[s0+4]);
    add("Third below","A lower harmony: "+iv(s0-2)+", scale degree "+D(s0-2),[s0-2]);
    add("Three-part","Melody, third above, and fifth above together",[s0+2,s0+4]);
  }else{
    var c=CHORDS[st.chord],tone=function(dir){for(var d=2;d<=4;d++){var s=s0+dir*d;if(c[1].indexOf(((s%7)+7)%7)>-1)return s}return null};
    var up=tone(1),dn=tone(-1);
    if(up!==null)add("Harmony above","Fits the chord: "+iv(up)+", scale degree "+D(up),[up]);
    if(dn!==null)add("Harmony below","Fits the chord: "+iv(dn)+", scale degree "+D(dn),[dn]);
    if(up!==null&&dn!==null)add("Three-part","Melody with a harmony above and below",[up,dn]);
    if(c[1].indexOf(((s0%7)+7)%7)<0)hint='<p class="lead">'+N(mel)+' is not in this chord, which is fine for a passing note. The harmony still uses notes from the chord.</p>';
  }
  var btn=function(attr,val,label,on){return '<button type="button" data-'+attr+'="'+val+'" aria-pressed="'+on+'">'+label+'</button>'};
  var notes=OFFS.map(function(_,i){return btn("note",i,N(M(i))+' ('+(i+1)+')',st.deg===i)}).join("");
  var octs=[3,4,5].map(function(o){return btn("oct",o,o,st.oct===o)}).join("");
  var chords=btn("chord",-1,"Any",st.chord<0)+CHORDS.map(function(c,i){return btn("chord",i,names[(st.key+c[2])%12]+c[3]+' ('+c[0]+')',st.chord===i)}).join("");
  var modes=btn("mode","together","Together",st.mode==="together")+btn("mode","steps","Step by step",st.mode==="steps");
  root.innerHTML='<h2>Voices and harmonies</h2><p class="lead">Pick the note the melody is singing and we will find a harmony to sing with it, in the key of <b>'+names[st.key]+'</b> (change the key with the bar above). Press play to hear them.</p>'+
    '<h3 class="vh">Melody note</h3><div class="keys">'+notes+'</div>'+
    '<h3 class="vh">Octave</h3><div class="keys">'+octs+'<button type="button" class="vplay" id="vMel">&#9654; Hear the melody note</button></div>'+
    '<h3 class="vh">Chord underneath (optional)</h3><div class="keys">'+chords+'</div>'+
    '<h3 class="vh">Play as</h3><div class="keys">'+modes+'</div><p class="lead" style="margin-top:8px">Step by step plays the melody, then each harmony note, then everything together.</p>'+
    '<h3 class="vh">Harmony</h3>'+hint+'<div>'+rows.join("")+'</div>';
}
function set(k){st.key=k;render()}
document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("#vx button");if(!b)return;
  var d=b.dataset;
  if(d.note!==undefined)st.deg=+d.note;else if(d.oct!==undefined)st.oct=+d.oct;else if(d.chord!==undefined)st.chord=+d.chord;else if(d.mode!==undefined)st.mode=d.mode;
  else if(d.play!==undefined){play(rowsData[+d.play]);return}
  else if(b.id==="vMel"){var rm=12*(st.oct+1)+st.key;play([rm+OFFS[st.deg]]);return}
  render();
});
var css=document.createElement("style");
css.textContent=".vh{font:700 1.05rem Figtree,system-ui,sans-serif;margin:24px 0 10px}.vplay{font:500 .95rem Figtree,system-ui,sans-serif;min-height:40px;padding:0 16px;border:0;border-radius:999px;background:var(--chip-on)!important;color:var(--chip-on-ink)!important;cursor:pointer}.keys button[aria-pressed=true]:not(.vplay){background:var(--chip-on);color:var(--chip-on-ink)}#vx .keys button:not(.vplay){padding:0 12px}";
document.head.appendChild(css);
return {set:set,_voice:voice};
})();
