const fs=require('fs');
const {Document,Packer,Paragraph,TextRun,HeadingLevel,AlignmentType,Table,TableRow,TableCell,WidthType,ShadingType,PageBreak,Footer,PageNumber,BorderStyle}=require('docx');
const D=JSON.parse(fs.readFileSync('mock.json'));
const F='Calibri',ZH='Microsoft JhengHei';
const r=(t,o={})=>new TextRun({text:t,font:{ascii:F,hAnsi:F,eastAsia:ZH},size:22,...o});
const P=(runs,o={})=>new Paragraph({children:Array.isArray(runs)?runs:[runs],spacing:{after:80},...o});
const kids=[];
kids.push(new Paragraph({heading:HeadingLevel.TITLE,alignment:AlignmentType.CENTER,children:[r('SAT 詞彙題：模擬題 500 題',{size:40,bold:true})]}));
kids.push(P(r('Vocabulary in Context — Mock Test (高中英文教甄難度)',{size:26,italics:true}),{alignment:AlignmentType.CENTER}));
[ '題型：每題一段約 50 字的英文短文（44–54 字，平均 49 字），空格處選出最適當的詞彙。',
  '難度：CEFR B2–C1，依高中英文教師甄試字彙題難度命題；選項皆為同詞性、同字形。',
  '詞彙：每題（短文＋四個選項）至少含 8 個 SAT 詞彙（平均約 10 個），來源為 Barron\'s 1100 Words、Hot Words for the SAT、SAT Must-Know 306/386、Verbal Advantage Level 1–5。',
  '答案分布：A、B、C、D 各 125 題。500 個正解互不重複。',
  '編排：第一部分為試題（25 回 × 20 題）；第二部分為各回答案表；第三部分為逐題解析（四個選項中文意思、本題 SAT 詞彙）。',
  '線上版：Barron\'s 1100 網站「SAT 難度詞彙題」→「模擬題 Mock Test」，可即時對答案並自動登錄錯題本。'
].forEach(t=>kids.push(P(r('• '+t))));
kids.push(new Paragraph({children:[new PageBreak()]}));
kids.push(new Paragraph({heading:HeadingLevel.HEADING_1,children:[r('第一部分　試題',{size:32,bold:true})]}));
for(let s=0;s<25;s++){
  kids.push(new Paragraph({heading:HeadingLevel.HEADING_2,pageBreakBefore:s>0,children:[r(`Mock ${s+1}（第 ${s*20+1}–${s*20+20} 題）`,{size:28,bold:true})]}));
  for(const q of D.slice(s*20,s*20+20)){
    kids.push(new Paragraph({keepNext:true,spacing:{before:160,after:60},children:[r(q.n+'. ',{bold:true}),r(q.passage)]}));
    kids.push(new Paragraph({spacing:{after:60},indent:{left:360},children:q.opts.flatMap((o,i)=>[r(`(${'ABCD'[i]}) ${o}`),...(i<3?[r('\t')]:[])]),tabStops:[{type:'left',position:2600},{type:'left',position:4800},{type:'left',position:7000}]}));
  }
}
kids.push(new Paragraph({heading:HeadingLevel.HEADING_1,pageBreakBefore:true,children:[r('第二部分　答案表',{size:32,bold:true})]}));
const W=9000,cw=Array(10).fill(900);
for(let s=0;s<25;s++){
  kids.push(P(r(`Mock ${s+1}`,{bold:true}),{spacing:{before:120,after:40},keepNext:true}));
  const qs=D.slice(s*20,s*20+20);const rows=[];
  for(let h=0;h<2;h++){
    const part=qs.slice(h*10,h*10+10);
    rows.push(new TableRow({children:part.map(q=>new TableCell({width:{size:900,type:WidthType.DXA},shading:{type:ShadingType.CLEAR,fill:'E8EEF7',color:'auto'},children:[P(r(String(q.n),{size:18,bold:true}),{alignment:AlignmentType.CENTER,spacing:{after:0}})]}))}));
    rows.push(new TableRow({children:part.map(q=>new TableCell({width:{size:900,type:WidthType.DXA},children:[P(r(q.ans,{size:20}),{alignment:AlignmentType.CENTER,spacing:{after:0}})]}))}));
  }
  kids.push(new Table({width:{size:W,type:WidthType.DXA},columnWidths:cw,rows}));
}
kids.push(new Paragraph({heading:HeadingLevel.HEADING_1,pageBreakBefore:true,children:[r('第三部分　逐題解析',{size:32,bold:true})]}));
for(let s=0;s<25;s++){
  kids.push(new Paragraph({heading:HeadingLevel.HEADING_2,spacing:{before:240,after:120},keepNext:true,children:[r(`Mock ${s+1}`,{size:26,bold:true})]}));
  for(const q of D.slice(s*20,s*20+20)){
    const k='ABCD'.indexOf(q.ans), g=q.gloss[k];
    const ch=[r(`${q.n}. 答案 (${q.ans}) ${g.w}`,{bold:true,size:20}),r(`　${g.zh}`,{size:20})];
    if(g.d) ch.push(r(`　— ${g.d}`,{size:20,italics:true,color:'444444'}));
    kids.push(new Paragraph({keepNext:true,spacing:{before:100,after:20},children:ch}));
    kids.push(P(r('選項：'+q.gloss.map((x,i)=>`(${'ABCD'[i]}) ${x.w} ${x.zh}`).join('｜'),{size:18}),{indent:{left:300},spacing:{after:20},keepNext:true}));
    kids.push(P(r(`本題 SAT 詞彙（${q.sat.length}）：`+q.sat.join(', '),{size:18,color:'555555'}),{indent:{left:300},spacing:{after:60}}));
  }
}
const doc=new Document({
  styles:{default:{document:{run:{font:{ascii:F,hAnsi:F,eastAsia:ZH},size:22}}},
   paragraphStyles:[
    {id:'Title',name:'Title',basedOn:'Normal',run:{font:F,size:40,bold:true},paragraph:{spacing:{before:0,after:120},keepNext:true}},
    {id:'Heading1',name:'Heading 1',basedOn:'Normal',next:'Normal',quickFormat:true,run:{font:F,size:32,bold:true,color:'1F3864'},paragraph:{spacing:{before:240,after:160},keepNext:true,outlineLevel:0}},
    {id:'Heading2',name:'Heading 2',basedOn:'Normal',next:'Normal',quickFormat:true,run:{font:F,size:28,bold:true,color:'2E5597'},paragraph:{spacing:{before:200,after:120},keepNext:true,outlineLevel:1}}]},
  sections:[{properties:{page:{margin:{top:1080,bottom:1080,left:1200,right:1200}}},
    footers:{default:new Footer({children:[new Paragraph({alignment:AlignmentType.CENTER,children:[r('SAT 詞彙題：模擬題 — ',{size:16,color:'777777'}),new TextRun({children:[PageNumber.CURRENT],size:16,color:'777777'})]})]})},
    children:kids}]});
Packer.toBuffer(doc).then(b=>{fs.writeFileSync('out/SAT詞彙題_模擬題500題.docx',b);console.log('ok',b.length)});
