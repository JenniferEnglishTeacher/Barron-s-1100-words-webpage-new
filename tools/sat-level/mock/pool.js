const fs=require('fs');global.window={};
for(const f of ['all-words.js','hot-words.js','mk-words.js','va-words.js','teacher-exam/assets/sat-vocab.js','sat-level/assets/extra-vocab.js']) eval(fs.readFileSync('/home/claude/jenniferenglishteacher/barron-s-1100-words-webpage-new/'+f,'utf8'));
const W=window, out={};
const add=(idx,src)=>{for(const [w,v] of Object.entries(idx||{})){const k=w.toLowerCase();out[k]=out[k]||{s:[]};out[k].s.push(src);out[k].d=out[k].d||v[2];out[k].c=out[k].c||v[3];}};
add(W.BARRONS_INDEX,'B');add(W.HOT_INDEX,'H');add(W.MK_INDEX,'M');add(W.VA_INDEX,'V');
const tv=W.TK_VOCAB||{};for(const k in out){const t=tv[k];if(t)out[k].p=t.p;}
console.log(Object.keys(W).join(','),Object.keys(out).length, Object.values(out).filter(x=>x.p).length);
fs.writeFileSync('pool.json',JSON.stringify(out));
