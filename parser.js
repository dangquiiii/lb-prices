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
function fixItem(i){
  if(i.s&&/kensington,\s*pride/i.test(i.s))i.s=String(i.s).replace(/kensington,\s*pride/ig,'Kensington Pride');
  if(String(i.p||'').toLowerCase()==='onions'&&/(^|, )spring(,|$)/i.test(i.s||'')){i.p='Spring Onion';i.s=String(i.s).split(/\s*,\s*/).filter(function(x){return x.toLowerCase()!=='spring'}).join(', ')}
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
  if((m=t.match(/(\d+(?:\.\d+)?)\s*kg\b/i)))return parseFloat(m[1]);
  return null;
}
function perKg(it){var k=packKg(it);return(k&&typeof it.pr==='number')?it.pr/k:null}
/* Size text without the pack weight, so different pack sizes of the same product can be compared per kg. */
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
    spec=nt.filter(function(t){return !/^(spring|green|onions?)$/i.test(t)}).concat(st);
  }else if(/sweet\s+potato/i.test(name)){
    product='Sweet Potato';
    spec=nt.filter(function(t){return !/^(sweet|potato(es)?)$/i.test(t)}).concat(st);
  }else{
    var ci=-1,cn=null;
    for(var k=0;k<CANON.length&&ci<0;k++){
      for(i=0;i<nt.length;i++){if(CANON[k].re.test(nt[i])){ci=i;cn=CANON[k];break}}
    }
    if(cn){
      product=cn.name;
      spec=nt.filter(function(t,j){return cn.keep||j!==ci}).concat(st);
    }else if(ctx.head&&!NOPREFIX.test(name)){
      product=ctx.head.prod;spec=nt.concat(st).concat(ctx.head.extras);
    }else{
      var pt=[];
      nt.forEach(function(t){if(SPEC.test(t))spec.push(t);else pt.push(t)});
      spec=spec.concat(st);
      if(!pt.length&&spec.length)pt.push(spec.shift());
      product=pt.map(cap).join(' ');
    }
  }
  var seen={};
  spec=spec.map(cap).filter(function(x){var k=x.toLowerCase();if(seen[k])return false;seen[k]=1;return true});
  spec.sort(function(a,b){return a.toLowerCase()<b.toLowerCase()?-1:a.toLowerCase()>b.toLowerCase()?1:0});
  product=canonProduct(product);
  var it={c:catOf(product,ctx.groupCat),p:product,s:spec.join(', '),pr:pr};
  if(u)it.u=u;
  if(note)it.n=note;
  return fixItem(it);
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
root.LBParser={parseList:parseList,canonProduct:canonProduct,fixItem:fixItem,normSpec:normSpec,packKg:packKg,perKg:perKg,specNoPack:specNoPack};
if(typeof module!=='undefined')module.exports=root.LBParser;
})(typeof window!=='undefined'?window:globalThis);
