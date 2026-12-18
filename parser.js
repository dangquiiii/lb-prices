/* LB price message reader. Used by admin.html. Turns pasted supplier price lists into structured items. */
(function(root){
var ALIAS=[[/\bbroc\b/i,'Broccoli'],[/\bcauli\b/i,'Cauliflower'],[/\breds\b/i,'Red Cabbage'],[/\bsavoy\b(?!\s*cabbage)/i,'Savoy Cabbage'],[/\bpp\b/i,'Pre-pack'],[/\bctn\b/i,'Carton'],[/\baus\b/i,'Australian'],[/^cos$/i,'Cos Lettuce'],[/\bbrussel sprouts\b/i,'Brussels Sprouts'],[/\bbroccolini\b/i,'Baby Broccoli']];

/* If a name contains one of these words, that is the product; everything else becomes the size/spec. Order matters. */
var CANON=[
 {re:/cucumber/i,name:'Cucumbers'},{re:/potato/i,name:'Potatoes'},{re:/onion/i,name:'Onions'},{re:/shallot/i,name:'Shallots'},
 {re:/garlic/i,name:'Garlic'},{re:/ginger/i,name:'Ginger'},{re:/pumpkin/i,name:'Pumpkin'},{re:/watermelon/i,name:'Watermelon'},
 {re:/carrot/i,name:'Carrots'},{re:/capsicum/i,name:'Capsicum'},{re:/eggplant/i,name:'Eggplant'},{re:/zucchini/i,name:'Zucchini'},
 {re:/tomato/i,name:'Tomatoes'},{re:/^truss$/i,name:'Tomatoes',keep:true},
 {re:/mango/i,name:'Mango'},{re:/^(r2e2|kp)$/i,name:'Mango',keep:true},
 {re:/^lemons?$/i,name:'Lemons'},{re:/apple/i,name:'Apples'},{re:/^pears?$/i,name:'Pears'},{re:/coconut/i,name:'Coconut'},
 {re:/celery/i,name:'Celery'},{re:/^corn$/i,name:'Corn'},{re:/beetroot/i,name:'Beetroot'},{re:/swede/i,name:'Swedes'},
 {re:/wombok/i,name:'Wombok'},{re:/cauliflower/i,name:'Cauliflower'},{re:/chilli/i,name:'Chilli'}
];
/* Section headings that stand for a product (items under them may only list a variety or size). */
var HEADMAP=[
 [/^onions?$|^onion bags$/i,'Onions',[]],[/^pre-?pack onions$/i,'Onions',['Pre-pack']],[/^potatoes$/i,'Potatoes',[]],
 [/^ginger$/i,'Ginger',[]],[/^garlic$/i,'Garlic',[]],[/^shallots$/i,'Shallots',[]],[/^sweet potato(es)?$/i,'Sweet Potato',[]],
 [/^pumpkins?$/i,'Pumpkin',[]],[/^watermelon seedless$/i,'Watermelon',['Seedless']],[/^coconuts?$/i,'Coconut',[]],
 [/^carrots$/i,'Carrots',[]],[/^capsicums?$/i,'Capsicum',[]],[/^tomatoes$/i,'Tomatoes',[]],[/^chill?ies$/i,'Chilli',[]]
];
var NOPREFIX=/beetroot|swede|parsnip|turnip/i;
var TOK=/class\s*\d|(?:new|old) season|all (?:sizes|varieties)|twin pack|pink lady|kensington pride|golden delicious|dutch cream|royal blue|a grade|\d+\s*x\s*\d+(?:\.\d+)?\s*(?:kg|g)\b|\d+(?:\.\d+)?\s*-?\s*(?:kg|g|pc|pcs|piece|pieces|bags|bunches|punnets|pots?|packs?)\b|size\s*\d+|[\p{L}\p{N}][\p{L}\p{N}'&\/-]*/giu;
var SPEC=/^(class\s*\d|(?:xxl|xl|xs|jumbo|large|medium|small)-(?:xxl|xl|xs|jumbo|large|medium|small)|xxxl|xxl|xl|xs|jumbo|large|medium|small|premium|loose|carton|cartons|bins?|punnets?|pre-pack|sliced|cup|flat|button|new season|old season|sa|vic|qld|nt|nsw|wa|tas|australian|washed|brushed|pallet|peeled|catering|cocktails|chats|smalls|jarrer|pickling|mildura|seedless|special|comp|all sizes|all varieties|twin pack|a grade|pink lady|kensington pride|golden delicious|dutch cream|royal blue|bags?|boxes|box|[sml]|s\d{1,2}|size\s*\d+|\d+(\.\d+)?\s*-?\s*(kg|g|pc|pcs|piece|pieces|bags|bunches|punnets|pots?|packs?)|\d+\s*x\s*\d+(\.\d+)?\s*(kg|g))$/i;

/* Product names that should be treated as the same product (whole name, lower case). */
var PRODALIAS={'plain cabbage':'Cabbage','green cabbage':'Cabbage','lettuce':'Iceberg Lettuce','bittermelon':'Bitter Melon','bitter melon indian':'Bitter Melon Indian','bittermelon indian':'Bitter Melon Indian','indian bitter melon':'Bitter Melon Indian','bittermelon baby':'Bitter Melon Baby','baby bitter melon':'Bitter Melon Baby','yam purple':'Purple Yam','broccolini':'Baby Broccoli'};
/* Some names are really a type of another product (Nashi is a pear). Move them under that product and keep the type in the size text. */
var PRODFIX={'nashi':['Pears','Nashi'],'nashi pear':['Pears','Nashi'],'nashi pears':['Pears','Nashi'],'bananas ducasse':['Bananas','Ducasse'],'dragonfruit red':['Dragonfruit','Red'],'dragonfruit white':['Dragonfruit','White'],'dragon fruit red':['Dragonfruit','Red'],'dragon fruit white':['Dragonfruit','White'],'banana ducasse':['Bananas','Ducasse'],'bananas ducasse bell':['Bananas','Ducasse, Bell'],'ducasse':['Bananas','Ducasse'],'ducasse bell':['Bananas','Ducasse, Bell'],'ksv':['Mango','KSV'],'ndm':['Mango','NDM']};
/* Names typed by hand (Edit prices, Add a line) may be in any word order, e.g. "Cucumber Continental".
   Run them through the same reader as pasted lists so they match. */
var RN={},inRN=false;
var BASEP={},BASEN={};['Bananas','Dragonfruit','Mango','Apples','Pears','Oranges','Mandarins','Lemons','Limes','Avocados','Grapes','Plums','Peaches','Nectarines','Capsicum','Chilli','Pumpkin','Carrots','Cabbage','Tomatoes','Cucumbers','Eggplant','Zucchini','Corn','Garlic','Ginger','Mushrooms','Coconut','Watermelon','Kiwifruit','Papaya','Pineapple'].concat(['Dates','Radish','Taro','Lettuce','Spinach','Melon','Yam']).forEach(function(x){BASEP[x.toLowerCase()]=1;BASEN[x.toLowerCase()]=x});
function renorm(i){
  if(inRN)return;
  var p=String(i.p||'').trim();if(!p||!/\s/.test(p))return; /* one-word names are already fine */
  var k=p+'|'+(i.s||'');
  if(!(k in RN)){
    var r=null;
    try{var line=(p+' '+String(i.s||'').replace(/,/g,' ')).replace(/[—$]/g,' ').replace(/\s+/g,' ').trim()+' — $1';
      inRN=true;var out=parseList('X:\n'+line);r=out[0]&&out[0].items[0]||null}catch(e){r=null}finally{inRN=false}
    if(r&&/^lettuce iceberg$/i.test(r.p))r.p='Iceberg Lettuce';
    /* "Ducasse Bananas", "Red Dragonfruit", "Plums Hog": a base product plus a type -> base product, type in Size / spec */
    if(r&&r.p&&/\s/.test(r.p)&&!knownPrefix(r.p)){
      var ws=r.p.trim().split(/\s+/),stem=function(x){return String(x).toLowerCase().replace(/(oes|es|s)$/,'')};
      var baseOf=function(w){var b=null;inRN=true;try{var o2=parseList('X:\n'+w+' — $1');b=o2[0]&&o2[0].items[0]&&o2[0].items[0].p}catch(e){}finally{inRN=false}if(!b)return null;if(BASEP[b.toLowerCase()])return b;var st=stem(b);for(var q in BASEP){if(stem(q)===st)return BASEN[q]}return null};
      var bp=baseOf(ws[ws.length-1]),pre,post=[];
      if(bp){pre=ws.slice(0,-1);if(stem(ws[ws.length-1])!==stem(bp))post=[ws[ws.length-1]]}
      else{bp=baseOf(ws[0]);if(bp){pre=ws.slice(1);if(stem(ws[0])!==stem(bp))pre.unshift(ws[0])}}
      if(bp){
        var kind=pre.filter(function(w){return stem(w)!==stem(bp)}).join(' ');
        var tt=[];if(kind)tt.push(kind);post.forEach(function(w){tt.push(w)});
        String(r.s||'').split(/\s*,\s*/).filter(Boolean).forEach(function(x){if(tt.map(stem).indexOf(stem(x))<0)tt.push(x)});
        r.p=bp;r.s=tt.join(', ');
      }
    }
    var m=r&&/^(bananas?|mangos?|mangoes)\s+(.+)$/i.exec(r.p);
    if(m){r.s=[m[2]].concat(String(r.s||'').split(/\s*,\s*/).filter(Boolean)).join(', ');r.p=/^banana/i.test(m[1])?'Bananas':'Mango'}
    /* commas you typed win: never join words across your own commas, or across the name and the details */
    if(r&&r.s){
      var pcs=[p].concat(String(i.s||'').split(/\s*,\s*/)).map(function(x){return x.trim().toLowerCase()}).filter(Boolean);
      var inOne=function(ph){var q=ph.toLowerCase();return pcs.some(function(x){return (' '+x+' ').indexOf(' '+q+' ')>-1})};
      var out=[];
      String(r.s).split(/\s*,\s*/).filter(Boolean).forEach(function(t){
        if(!/\s/.test(t)||/\d/.test(t)||inOne(t)){out.push(t);return}
        var w=t.split(/\s+/),k=0;
        while(k<w.length){var best=1;for(var e=w.length;e>k+1;e--){if(pcs.indexOf(w.slice(k,e).join(' ').toLowerCase())>-1){best=e-k;break}}
          out.push(w.slice(k,k+best).map(function(x,j){return j?x:cap(x)}).join(' '));k+=best}
      });
      r.s=out.join(', ');
    }
    var wc=function(x){return String(x).trim().split(/\s+/).length};
    /* only accept a result that is the same length or shorter, never a longer or odd name */
    RN[k]=r&&r.p&&r.p.toLowerCase()!==p.toLowerCase()&&wc(r.p)<=wc(p)?{p:r.p,s:r.s||''}:null;
  }
  if(RN[k]){i.p=RN[k].p;i.s=RN[k].s}
}
/* Show details in a fixed order: variety (incl. grade, region), then size, then kg / count / pack */
var ORG=/^(vic|victoria|sa|qld|nsw|tas|nt|wa|mildura|shepparton|aus|australian|local|imported|vn|thai|vietnamese|chinese|peru|mexican|turkish)$/i;
var SZ={'xs':0.5,'s':1,'small':1,'smalls':1,'sml':1,'small/medium':1.5,'small-medium':1.5,'sml/med':1.5,'m':2,'med':2,'medium':2,'mediums':2,'medium/large':2.5,'medium-large':2.5,'l':3,'lge':3,'large':3,'larges':3,'large/xl':3.5,'large-xl':3.5,'xl':4,'x/large':4,'extra large':4,'xxl':5,'xxxl':6,'jumbo':7,'all sizes':8};
var SZNAME={'s':'Small','sml':'Small','smalls':'Small','m':'Medium','med':'Medium','mediums':'Medium','l':'Large','lge':'Large','larges':'Large','x/large':'XL','extra large':'XL'};
var GRADE=/^(premium|class \d|1st grade|2nd grade|seconds|2nds|standard|choice|select|comp|comps|catering)$/i;
var RIPE=/^(green|ripe|semi ripe|semi-ripe|half ripe|ready to eat)$/i,RIPEP=/mango|banana|avocado|papaya|paw ?paw|pear|tomato|plantain/i;
/* 0 variety, 1 grade, 2 region, 3 size, 4 pack word, 5 weight / count */
function tokKind(t,p){
  var x=t.toLowerCase();
  if(/^\d+(\.\d+)?\s*(kg|g)$/.test(x)||/^\d+\s*x\s*\d/.test(x)||/^\d+\s*(pcs|pieces|punnets?|bunch(es)?|bags?|pots?|packs?|pack|trays?|ctns?|cartons?|bins?|heads?|each)$/.test(x)||/^(pallet|bin|bag|bags)\s+\d/.test(x))return 5;
  if(/^(pallet|carton|bin|bag|bags|tray|box|twin pack|loose|pre-pack|prepack|punnets|bunch)$/.test(x))return 4;
  if(SZ[x]!=null||/^size\s*\d+/.test(x))return 3;
  if(GRADE.test(x)||(p&&RIPEP.test(p)&&RIPE.test(x)))return 1;
  if(ORG.test(x))return 2;
  return 0;
}
function sizeRank(t){var x=t.toLowerCase();if(SZ[x]!=null)return SZ[x];var m=/^size\s*(\d+)/.exec(x);return m?10+(+m[1]):99}
function prettySpec(s,p){
  var t=String(s||'').split(/\s*,\s*/).filter(Boolean);
  return t.map(function(x,i){return {x:SZNAME[x.toLowerCase()]||x,k:tokKind(x,p),i:i}}).sort(function(a,b){return a.k-b.k||(a.k===3?sizeRank(a.x)-sizeRank(b.x):a.i-b.i)}).map(function(o){return o.x}).join(', ');
}
function specSortKey(s,p){
  var t=String(s||'').split(/\s*,\s*/).filter(Boolean),ty=[],sz=99,kg='';
  t.forEach(function(x){var k=tokKind(x,p);if(k===3)sz=Math.min(sz,sizeRank(x));else if(k===5){var m=/^(\d+(\.\d+)?)\s*kg$/i.exec(x);kg=m?('000000'+Math.round(+m[1]*100)).slice(-7):x.toLowerCase()}else ty.push((k?'~':'')+x.toLowerCase())});
  return ty.join(' ')+'|'+('000'+Math.round(sz*10)).slice(-4)+'|'+kg;
}
/* Product families: the type goes in Size / spec so they share one card, e.g. Red Cabbage = Cabbage, Red */
var FAMILY={'red cabbage':['Cabbage','Red'],'cabbage red':['Cabbage','Red'],'savoy cabbage':['Cabbage','Savoy'],'cabbage savoy':['Cabbage','Savoy'],'cabbage savoy cabbage':['Cabbage','Savoy'],'green cabbage':['Cabbage','Green'],'white cabbage':['Cabbage','Green'],'cabbage green':['Cabbage','Green']};
function family(i){
  var f=FAMILY[String(i.p||'').trim().toLowerCase()];if(!f)return;
  var t=String(i.s||'').split(/\s*,\s*/).filter(Boolean).filter(function(x){return x.toLowerCase()!==f[1].toLowerCase()&&x.toLowerCase()!=='cabbage'});
  i.p=f[0];i.s=[f[1]].concat(t).join(', ');
}
/* Names shown on screen in the singular: Bananas -> Banana, Tomatoes -> Tomato. Matching still uses the stored names. */
var SING={'chillies':'Chilli','chilies':'Chilli','leaves':'Leaf','potatoes':'Potato','tomatoes':'Tomato','mangoes':'Mango','mangos':'Mango','cherries':'Cherry','berries':'Berry','strawberries':'Strawberry','blueberries':'Blueberry','raspberries':'Raspberry','lychees':'Lychee','peaches':'Peach','radishes':'Radish','sprouts':'Sprout'};
var KEEP_PL=/^(asparagus|greens|chives|herbs|oats|molasses|lentils|grapefruit|swiss|brussels|hummus|citrus|octopus|cactus|mixed|salad|fruits)$/i;
function singular(w){
  var lw=w.toLowerCase();
  if(SING[lw])return SING[lw];
  if(KEEP_PL.test(lw)||lw.length<4||/(ss|us|is|ous)$/.test(lw))return w;
  var out=w;
  if(/(ches|shes|xes|sses|zes)$/.test(lw))out=w.slice(0,-2);
  else if(/oes$/.test(lw))out=w.slice(0,-2);
  else if(/ies$/.test(lw))out=w.slice(0,-3)+'y';
  else if(/s$/.test(lw))out=w.slice(0,-1);
  return out;
}
function displayName(p){
  var w=String(p||'').trim().split(/\s+/);if(!w[0])return '';
  var k=w.length-1;for(var j=1;j<w.length;j++){if(/^in$/i.test(w[j])){k=j-1;break}}
  w[k]=singular(w[k]);
  return w.join(' ');
}
var KNOWNP=['Iceberg Lettuce','Cos Lettuce','Hydro Lettuce','Baby Cos','Cos Hearts','Spring Onion','Sweet Potato','Baby Broccoli','Bitter Melon','Hairy Melon','Bok Choy','Baby Spinach','Bunch Spinach','Wild Rocket','Salad Mix','Snow Peas','Sugar Snaps','Brussels Sprouts','Purple Yam','Snake Beans','Bamboo Shoots','Kai Lan','Choy Sum','Tat Soi','Paw Paw','Green Paw Paw','Holy Basil'];
function knownPrefix(p){var lp=String(p||'').toLowerCase().trim();for(var k=0;k<KNOWNP.length;k++){var n=KNOWNP[k].toLowerCase();if(lp===n)return {p:KNOWNP[k],rest:''};if(lp.indexOf(n+' ')===0)return {p:KNOWNP[k],rest:String(p).trim().slice(n.length).trim()}}return null}
function splitKnown(i){var kp=knownPrefix(i.p);if(!kp||!kp.rest)return;i.p=kp.p;i.s=[kp.rest].concat(String(i.s||'').split(/\s*,\s*/).filter(Boolean)).join(', ')}
/* Words that belong together stay together: "Easy Open", "Off the Top", "Granny Smith".
   A plain word is one that is not a size, weight, count, region, grade, colour, pack word or code. */
var COLOUR=/^(red|green|yellow|gold|golden|brown|white|purple|black|orange|pink|blue)$/i;
var STANDALONE=/^(lebanese|continental|conti|roma|gourmet|heirloom|hydro|organic|seedless|truss|cherry|mini|baby|loose|bag|bags)$/i;
var SMALLW=/^(the|of|a|an|and|on|in|to|at|for|with|off|per)$/i;
function plainWord(x,p){
  x=String(x||'').trim();
  if(!x||/\s/.test(x)||/\d/.test(x))return false;
  if(SPEC.test(x)||COLOUR.test(x)||tokKind(x,p)!==0)return false;
  if(STANDALONE.test(x)||/^bulk$/i.test(x))return false;
  for(var c=0;c<CANON.length;c++){if(CANON[c].re.test(x))return false} /* product words: Toms, Cues, Spuds */
  if(x.length<=4&&x===x.toUpperCase()&&/[A-Z]/.test(x))return false; /* KSV, NDM, KP, HC */
  return true;
}
function phraseCase(ws){return ws.map(function(w,j){return j&&SMALLW.test(w)?w.toLowerCase():cap(w)}).join(' ')}
/* known phrases: saved lines are kept in A-Z order, so these are the only words joined there */
var PHR=['Easy Open','Off the Top','Diamond Cut','Granny Smith','Royal Gala','Red Delicious','Pink Lady','Kensington Pride','Vacuum Sealed','Single Clove','Cherry Truss','Hydro Vine','Big White','Short Head','Dutch Cream','Royal Blue','Sweet Corn','Size Pending'];
var PHRK={};PHR.forEach(function(x){PHRK[x.toLowerCase().split(' ').sort().join(' ')]=x});
/* join runs of plain words in the order they were written (used when a list is pasted) */
function joinRuns(toks,p){
  var out=[],run=[];
  function flush(){if(run.length>1){var k=run.map(function(x){return x.toLowerCase()}).sort().join(' ');out.push(PHRK[k]||phraseCase(run))}else if(run.length)out.push(run[0]);run=[]}
  toks.forEach(function(t){if(t===null){flush();return}if(plainWord(t,p))run.push(t);else{flush();out.push(t)}});
  flush();return out;
}
/* saved lines: split "10kg. off the top", then join stray single plain words */
function joinStored(i){
  if(!i.s)return;
  var t=[];String(i.s).split(/\s*,\s*/).forEach(function(x){x.split(/\.\s+/).forEach(function(y){y=y.trim().replace(/\.$/,'');if(y)t.push(y)})});
  t=t.map(function(x){var m=/^(\d+)\s*pieces?$/i.exec(x);if(m)return m[1]+' pcs';if(/^vietnamese$/i.test(x))return 'VN';return x});
  t=t.map(function(x){return /\s/.test(x)&&!/\d/.test(x)&&x.split(/\s+/).every(function(w){return plainWord(w,i.p)||SMALLW.test(w)})?phraseCase(x.split(/\s+/)):x});
  PHR.forEach(function(ph){
    var ws=ph.toLowerCase().split(' '),low=t.map(function(x){return x.toLowerCase()});
    if(ws.length<2||!ws.every(function(w){return low.indexOf(w)>-1}))return;
    var at=Math.min.apply(null,ws.map(function(w){return low.indexOf(w)}));
    t=t.filter(function(x){return ws.indexOf(x.toLowerCase())<0});t.splice(Math.min(at,t.length),0,ph);
  });
  i.s=t.join(', ');
}
function fixItem(i,fromParse){
  joinStored(i);
  renorm(i);
  splitKnown(i);
  family(i);
  if(i.s&&/kensington,\s*pride/i.test(i.s))i.s=String(i.s).replace(/kensington,\s*pride/ig,'Kensington Pride');
  if(String(i.p||'').toLowerCase()==='onions'&&/(^|, )spring(,|$)/i.test(i.s||'')){i.p='Spring Onion';i.s=String(i.s).split(/\s*,\s*/).filter(function(x){return x.toLowerCase()!=='spring'}).join(', ')}
  /* plain "Lettuce" means Iceberg, unless the details say it is Cos or mixed hydro lettuce */
  var lp0=String(i.p||'').trim().toLowerCase();
  if(lp0==='lettuce'||lp0==='iceberg lettuce'){
    var lt=String(i.s||'').split(/\s*,\s*/).filter(Boolean),ll=lt.join(',').toLowerCase();
    if(/(^|,)\s*(baby cos|cos hearts|cos)\s*(,|$)/.test(ll)){
      i.p='Cos Lettuce';i.s=lt.map(function(x){return /^baby cos$/i.test(x)?'Baby':/^cos hearts$/i.test(x)?'Hearts':x}).filter(function(x){return !/^cos$/i.test(x)}).join(', ');
    }else if(/(^|,)\s*all varieties\s*(,|$)/.test(ll)||(lp0==='lettuce'&&/(^|,)\s*hydro\s*(,|$)/.test(ll))){
      i.p='Hydro Lettuce';i.s=lt.filter(function(x){return !/^hydro$/i.test(x)}).join(', ');
    }else if(lp0==='lettuce'&&/(^|,)\s*chinese\s*(,|$)/.test(ll)){i.p='Lettuce Chinese';i.s=lt.filter(function(x){return !/^chinese$/i.test(x)}).join(', ')}
  }
  if(/^lettuce hydro$/i.test(String(i.p||'')))i.p='Hydro Lettuce';
  var f=PRODFIX[String(i.p||'').trim().toLowerCase()];
  if(f){
    i.p=f[0];
    var t=String(i.s||'').split(/\s*,\s*/).filter(Boolean);
    f[1].split(/\s*,\s*/).forEach(function(x){if(t.map(function(y){return y.toLowerCase()}).indexOf(x.toLowerCase())<0)t.push(x)});
    t.sort(function(a,b){return a.toLowerCase()<b.toLowerCase()?-1:a.toLowerCase()>b.toLowerCase()?1:0});
    i.s=t.join(', ');
    if(i.c==null||i.c==='')i.c='Fruit';
  }
  return i;
}
function canonProduct(p){var k=String(p||'').trim().toLowerCase();return PRODALIAS[k]||String(p||'').trim()}
var SZW='xxl|xl|xs|jumbo|large|medium|small',SZORD=['xs','small','medium','large','xl','xxl','jumbo'];
/* "Medium/Large" -> "Medium-Large", "X/Large" -> "XL" */
function mergeRanges(str){
  return str.replace(/\bxxx\s*\/\s*large\b/gi,'XXXL').replace(/\bxx\s*\/\s*large\b/gi,'XXL').replace(/\bx\s*\/\s*large\b/gi,'XL')
    .replace(new RegExp('\\b('+SZW+')\\s*\\/\\s*('+SZW+')\\b','gi'),function(_,a,b){
      var x=[a.toLowerCase(),b.toLowerCase()].sort(function(m,n){return SZORD.indexOf(m)-SZORD.indexOf(n)});
      return x[0].replace(/^\w/,function(c){return c.toUpperCase()})+'-'+x[1].replace(/^\w/,function(c){return c.toUpperCase()});
    });
}
/* Old saved data may hold a range as two sizes ("Large, Medium"). Show it as one range ("Medium-Large"). */
function normSpec(s){
  var t=String(s||'').split(/\s*,\s*/).filter(Boolean),idx=[];
  t.forEach(function(x,i){if(SZORD.indexOf(x.toLowerCase())>-1)idx.push(i)});
  if(idx.length===2){
    var a=t[idx[0]].toLowerCase(),b=t[idx[1]].toLowerCase();
    if(SZORD.indexOf(a)>SZORD.indexOf(b)){var z=a;a=b;b=z}
    var cp=function(w){return w.replace(/^\w/,function(c){return c.toUpperCase()})};
    t=t.filter(function(x,i){return idx.indexOf(i)<0});t.push(cp(a)+'-'+cp(b));
  }
  t=t.map(function(x){return x.replace(new RegExp('^('+SZW+')\\s*[-\u2013]\\s*('+SZW+')$','i'),function(_,a,b){var cp=function(w){return w.replace(/^\w/,function(c){return c.toUpperCase()})};return cp(a)+'-'+cp(b)})});
  t.sort(function(a,b){return a.toLowerCase()<b.toLowerCase()?-1:a.toLowerCase()>b.toLowerCase()?1:0});
  return t.join(', ');
}
/* Pack weight in kg for the price shown (null if the line does not say). */
var WTOK=/^(\d+(?:\.\d+)?\s*kg|\d+\s*x\s*\d+(?:\.\d+)?\s*(?:kg|g))$/i;
function packKg(it){
  var u=String(it.u||'').toLowerCase().trim(),m;
  if(u==='kg')return 1;
  if((m=u.match(/^(\d+(?:\.\d+)?)\s*kg$/)))return parseFloat(m[1]);
  if((m=u.match(/^(\d+)\s*x\s*(\d+(?:\.\d+)?)\s*(kg|g)$/)))return parseInt(m[1],10)*parseFloat(m[2])/(m[3]==='g'?1000:1);
  if(u&&!/^(ctns?|cartons?|box(?:es)?|bags?|bins?|trays?|crates?|pack)$/.test(u))return null;
  var t=String(it.s||'');
  if((m=t.match(/(\d+)\s*x\s*(\d+(?:\.\d+)?)\s*(kg|g)\b/i)))return parseInt(m[1],10)*parseFloat(m[2])/(m[3].toLowerCase()==='g'?1000:1);
  var kg=null;
  if((m=t.match(/(\d+(?:\.\d+)?)\s*kg\b/i)))kg=parseFloat(m[1]);
  else if((m=t.match(/(\d+(?:\.\d+)?)\s*g\b/i)))kg=parseFloat(m[1])/1000;
  if(kg==null)return null;
  /* small packs: "20 pack, 500g" = 10kg. A small pre-pack with no count is a carton of unknown size: no per kg. */
  if(kg<=3){
    var c=packCount(it);
    if(c&&/^(pack|bag|punnet|pot|tray)$/.test(c.unit))return c.n*kg;
    if(/pre-?pack/i.test(t)||/g\b/i.test(t.replace(/kg\b/ig,'')))return /(\d+(?:\.\d+)?)\s*kg\b/i.test(t)&&!/pre-?pack/i.test(t)?kg:null;
  }
  return kg;
}
/* How many pieces / punnets / bunches / packs the price buys (null if the line does not say).
   Mango: "Size 10" means 10 mangoes in the tray. */
var CUNIT={pcs:'pc',pc:'pc',piece:'pc',pieces:'pc',each:'pc',head:'pc',heads:'pc',punnet:'punnet',punnets:'punnet',bunch:'bunch',bunches:'bunch',bag:'bag',bags:'bag',pack:'pack',packs:'pack',pot:'pot',pots:'pot',tray:'tray',trays:'tray'};
function packCount(it){
  var u=String(it.u||'').toLowerCase().trim(),m;
  if(u&&(CUNIT[u]||u==='kg'||/kg$/.test(u)))return null; /* already priced per piece / per kg */
  var t=String(it.s||'').split(/\s*,\s*/).filter(Boolean),i;
  for(i=0;i<t.length;i++){
    var x=t[i].toLowerCase();
    if(/pallet/.test(x))continue;
    if((m=x.match(/^(\d+)\s*-?\s*(pcs|pc|pieces?|heads?|punnets?|bunch(?:es)?|bags?|packs?|pots?|trays?)$/)))return {n:+m[1],unit:CUNIT[m[2]]};
    if((m=x.match(/^(\d+)\s*per\s*(bag|box|tray|carton)$/)))return {n:+m[1],unit:'pc'};
  }
  for(i=0;i<t.length;i++){if((m=t[i].match(/^(\d+)\s*x\s*\d/i)))return {n:+m[1],unit:'pack'}}
  /* standing pack rules when the supplier gives no count and no weight */
  var lp=String(it.p||'').toLowerCase(),ls=String(it.s||'').toLowerCase();
  if(!/\d+(\.\d+)?\s*k?g\b/.test(ls)){
    if(/^cucumbers?$/.test(lp)&&/continental|conti/.test(ls))return {n:15,unit:'pc',assumed:true};
    if(lp==='iceberg lettuce'||lp==='lettuce')return {n:12,unit:'pc',assumed:true};
  }
  if(/^mango/i.test(String(it.p||''))){
    for(i=0;i<t.length;i++){if((m=t[i].toLowerCase().match(/^size\s*(\d+)(?:\s*-\s*(\d+))?$/))){var a=+m[1],b=m[2]?+m[2]:a;return {n:a,hi:b,unit:'pc'}}}
  }
  return null;
}
/* price for one piece / punnet / bunch; for a size range gives lo and hi */
function perUnit(it){
  var c=packCount(it);if(!c||typeof it.pr!=='number'||!c.n)return null;
  var r={v:it.pr/c.n,unit:c.unit};if(c.hi&&c.hi!==c.n){r.lo=it.pr/c.hi;r.hi=it.pr/c.n;r.v=it.pr/((c.n+c.hi)/2)}
  return r;
}
function unitWord(u){return u==='pc'?'each':'/'+u}
function specKey(s){return String(s||'').toLowerCase().split(/[\s,]+/).filter(Boolean).sort().join(' ')}
function perKg(it){var k=packKg(it);return(k&&typeof it.pr==='number')?it.pr/k:null}
/* Size text without the pack weight, so different pack sizes of the same product can be compared per kg. */
function specNoCount(it){
  var t=String(it.s||'').split(/\s*,\s*/).filter(Boolean);
  if(packCount(it))t=t.filter(function(x){return !/^(\d+)\s*-?\s*(pcs|pc|pieces?|heads?|punnets?|bunch(es)?|bags?|packs?|pots?|trays?)$/i.test(x.trim())&&!/^size\s*\d/i.test(x.trim())});
  return normSpec(t.join(', '));
}
function specNoPack(it){
  var t=String(it.s||'').split(/\s*,\s*/).filter(Boolean);
  if(packKg(it)!=null)t=t.filter(function(x){return !WTOK.test(x.trim())});
  return normSpec(t.join(', '));
}

function cap(s){return s.replace(/^\w/,function(c){return c.toUpperCase()})}
function tokensOf(str){
  var t=(str.match(TOK)||[]).map(function(x){x=x.trim();if(/^\d{2,3}$/.test(x))return 'Size '+x;return x});
  return t;
}
function groupCat(text){
  if(/mushroom/i.test(text))return 'Mushrooms';
  if(/fruit/i.test(text)||/^imported products$/i.test(text))return 'Fruit';
  return '';
}
function catOf(prod,group){
  if(group)return group;
  var t=prod.toLowerCase();
  if(/mushroom/.test(t))return 'Mushrooms';
  if(/lemongrass|basil|pandan|galangal|parsley|coriander|mint|dill|chives|rosemary|thyme|sage/.test(t))return 'Herbs';
  if(/bitter|hairy|winter/.test(t))return 'Vegetables';
  if(/apple|pear|mango|lemon|orange|mandarin|dragonfruit|banana|plantain|jujube|dates|nashi|melon|berry|berries|peach|plum|pineapple|avocado|kiwi|papaya|grape|coconut|lime|ducasse/.test(t))return 'Fruit';
  return 'Vegetables';
}
function normSup(n){
  return n.split(/\s+/).map(function(w){return (w===w.toUpperCase()&&w.length>3)?cap(w.toLowerCase()):w}).join(' ');
}

function parseItem(line,ctx){
  var m=line.match(/^(.*?)\s*(?:[—–-])?\s*\$\s*(NA|N\/A|[\d,]+(?:\.\d+)?)?\s*(?:\/\s*([\w.-]+(?:\s+(?:bunches|bags|boxes|box|pc|pcs|packs?))?))?\s*(.*)$/i);
  if(!m)return null;
  var pr=null;
  if(m[2]&&/^[\d,]+(\.\d+)?$/.test(m[2]))pr=parseFloat(m[2].replace(/,/g,''));
  var u=(m[3]||'').toLowerCase();
  var note=(m[4]||'').trim().replace(/^\((.*)\)$/,'$1');
  var name=m[1].replace(/[—–-]\s*$/,'').trim();
  if(!name)return null;

  var parts=[];
  name=mergeRanges(name);
  name=name.replace(/\(([^)]*)\)/g,function(_,x){parts.push(mergeRanges(x));return ' '});
  name=name.replace(/(\w)\/(\w)/g,'$1 $2');
  ALIAS.forEach(function(a){name=name.replace(a[0],a[1])});
  var nt=tokensOf(name),st=[];
  parts.forEach(function(x){
    var tk=tokensOf(x.replace(/(\w)\/(\w)/g,'$1 $2'));
    var looksSpec=tk.some(function(t){return SPEC.test(t)||/\d/.test(t)});
    if(!looksSpec){note=note?note+'; '+x.trim():x.trim();return}
    x.split(',').forEach(function(y){st=st.concat(tokensOf(y.replace(/(\w)\/(\w)/g,'$1 $2')))});
  });

  var product='',spec=[],i;
  var isMush=ctx.group==='Mushrooms'||/mushroom|shiitake|enoki|oyster|swiss/i.test(name);
  if(isMush){
    var all=nt.concat(st),low=all.join(' ').toLowerCase(),kind='',fmt=[];
    if(/oyster/.test(low))kind='Oyster ';else if(/shiitake/.test(low))kind='Shiitake ';else if(/enoki/.test(low))kind='Enoki ';else if(/swiss/.test(low))kind='Swiss Brown ';
    ['cup','flat','button','sliced','pre-pack'].forEach(function(w){if(all.some(function(t){return t.toLowerCase()===w}))fmt.push(cap(w))});
    spec=fmt.concat(all.filter(function(t){return !/^(mushrooms?|oyster|shiitake|enoki|swiss|brown|cup|flat|button|sliced|pre-pack)$/i.test(t)}));
    product=kind+'Mushrooms';
  }else if(/\b(spring|green)\s+onions?\b/i.test(name)){
    product='Spring Onion';
    spec=joinRuns(nt.map(function(t){return /^(spring|green|onions?)$/i.test(t)?null:t}),'Spring Onion').concat(joinRuns(st,'Spring Onion'));
  }else if(/sweet\s+potato/i.test(name)){
    product='Sweet Potato';
    spec=joinRuns(nt.map(function(t){return /^(sweet|potato(es)?)$/i.test(t)?null:t}),'Sweet Potato').concat(joinRuns(st,'Sweet Potato'));
  }else{
    var ci=-1,cn=null;
    for(var k=0;k<CANON.length&&ci<0;k++){
      for(i=0;i<nt.length;i++){if(CANON[k].re.test(nt[i])){ci=i;cn=CANON[k];break}}
    }
    if(cn){
      product=cn.name;
      spec=joinRuns(nt.map(function(t,j){return (cn.keep||j!==ci)?t:null}),cn.name).concat(joinRuns(st,cn.name));
    }else if(ctx.head&&!NOPREFIX.test(name)){
      product=ctx.head.prod;spec=joinRuns(nt,product).concat(joinRuns(st,product)).concat(ctx.head.extras);
    }else{
      var pt=[];
      nt.forEach(function(t){if(SPEC.test(t))spec.push(t);else pt.push(t)});
      spec=spec.concat(st);
      if(!pt.length&&spec.length)pt.push(spec.shift());
      product=pt.map(cap).join(' ');
    }
  }
  var seen={};
  spec=spec.map(function(x){return /\s/.test(x)?x:cap(x)}).filter(function(x){var k=x.toLowerCase();if(seen[k])return false;seen[k]=1;return true});
  spec.sort(function(a,b){return a.toLowerCase()<b.toLowerCase()?-1:a.toLowerCase()>b.toLowerCase()?1:0});
  product=canonProduct(product);
  var it={c:catOf(product,ctx.groupCat),p:product,s:spec.join(', '),pr:pr};
  if(u)it.u=u;
  if(note)it.n=note;
  return fixItem(it,true);
}

function parseList(text){
  var sups=[],cur=null,ctx={head:null,group:'',groupCat:''};
  function ensure(){if(!cur){cur={name:'',items:[]};sups.push(cur)}return cur}
  String(text).split(/\r?\n/).forEach(function(raw){
    var line=raw.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu,'').replace(/\s+/g,' ').trim();
    if(!line){ctx={head:null,group:'',groupCat:''};return}
    if(line.indexOf('$')<0){
      var sm=line.match(/^(.+?):$/);
      if(sm){cur={name:normSup(sm[1].trim()),items:[]};sups.push(cur);ctx={head:null,group:'',groupCat:''};return}
      var h=line.replace(/:$/,'').trim();
      ctx={head:null,group:groupCat(h)==='Mushrooms'?'Mushrooms':'',groupCat:groupCat(h)==='Fruit'?'Fruit':''};
      if(ctx.group==='Mushrooms')ctx.groupCat='';
      for(var i=0;i<HEADMAP.length;i++){if(HEADMAP[i][0].test(h)){ctx.head={prod:HEADMAP[i][1],extras:HEADMAP[i][2]};break}}
      return;
    }
    var it=parseItem(line,ctx);
    if(it&&it.pr!=null)ensure().items.push(it); /* lines with no price (NA / blank) are skipped */
  });
  return sups.filter(function(s){return s.items.length});
}
root.LBParser={parseList:parseList,canonProduct:canonProduct,fixItem:fixItem,prettySpec:prettySpec,displayName:displayName,specSortKey:specSortKey,normSpec:normSpec,packKg:packKg,perKg:perKg,specNoPack:specNoPack,specKey:specKey,packCount:packCount,perUnit:perUnit,unitWord:unitWord,specNoCount:specNoCount};
if(typeof module!=='undefined')module.exports=root.LBParser;
})(typeof window!=='undefined'?window:globalThis);
