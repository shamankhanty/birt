function methodologyBlocks(extract, page) {
  const lines=extract.replace(/\r\n?/g,"\n").split("\n").map(line=>line.trim());
  if(lines[0]?.startsWith(String(page)+" ")) lines[0]=lines[0].slice(String(page).length+1);
  const blocks=[];
  let current=[];
  const flush=()=>{if(current.length){blocks.push(current.join(" "));current=[];}};
  for(let i=0;i<lines.length;i++){
    const line=lines[i];
    if(!line){flush();continue;}
    const next=lines[i+1]||"";
    const previous=lines[i-1]||"";
    const symbol=/^[ДКФ][\p{L}\d_]+$/u;
    const start=/^(?:[•●▪]|[-–]\s|OID\s+\d|Источники информации:|Критерии расч[её]та показателя:|Периодичность расч[её]та показателя:|Виды СЭМД|Методические рекомендации|Ежемесячно|Ежеквартально|Ежегодно|[ДКФ][\p{L}\d_]+\s*[–—-]\s*)/u;
    const math=/^(?:[ДКФ][\p{L}\d_]+(?:\s*=.*)?|[=+×÷−]|[×*]\s*\d[\d\s%]*|\d+|[ДКФ][\p{L}\d_]+(?:\s*[+−]\s*[ДКФ][\p{L}\d_]+)+)$/u;
    if(symbol.test(line)&&/^[–—-]/u.test(next)){flush();current.push(line);continue;}
    if(/^[–—-]/u.test(line)&&symbol.test(previous)&&current.length===1){current.push(line);continue;}
    if(math.test(line)){flush();blocks.push(line);continue;}
    if(start.test(line)||/[:;.!?]$/u.test(previous))flush();
    current.push(line);
  }
  flush();return blocks;
}

function simpleFederalFormula(extract) {
  const symbol="[ДКФ][\\p{L}\\d_]+";
  const re=new RegExp("^("+symbol+")[ \\t]*(?:\\n[ \\t]*)?=[ \\t]*\\n[ \\t]*("+symbol+")[ \\t]*\\n[ \\t]*("+symbol+")[ \\t]*\\n[ \\t]*×[ \\t]*100[ \\t]*(%?)[ \\t]*$","gmu");
  const matches=[...extract.matchAll(re)];
  if(matches.length!==1)return null;
  const [,result,numerator,denominator,percent]=matches[0];
  const lines=extract.split(/\r?\n/).map(x=>x.trim());
  const definition=(name)=>{
    const prefix=new RegExp("^"+name+"\\s*[–—-]\\s*((?:количество|число|общее количество|плановое количество|фактическое количество|сумма значений|оценка численности|численность)(?=\\s).*)$","iu");
    for(let i=0;i<lines.length;i++){
      const joined=lines[i]===name?name+" "+(lines[i+1]||""):lines[i];
      const m=joined.match(prefix);
      if(!m)continue;
      let j=i+(lines[i]===name?1:0);
      const parts=[m[1]];
      while(j<lines.length){
        const last=parts[parts.length-1];
        if(/(?:[;.]|(?:единица|единиц|процент))$/iu.test(last))return parts.join(" ");
        const next=lines[++j];
        if(!next||/^(?:[ДКФ][\p{L}\d_]+(?:\s*[–—=-]|$)|[•●▪]|OID\s+\d|Источники информации:|Критерии расч[её]та показателя:|Периодичность расч[её]та показателя:)/u.test(next))break;
        parts.push(next);
      }
    }
    return null;
  };
  const n=definition(numerator),d=definition(denominator);
  if(!n||!d||n.length>900||d.length>900)return null;
  return {result,numerator,denominator,percent:percent||"",numeratorText:n,denominatorText:d};
}

export { methodologyBlocks, simpleFederalFormula };
