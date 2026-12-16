// PNG raster codec for Chrome screenshot files. No DOM, Image.decode, canvas or worker required.
// Supports 8-bit, non-interlaced PNGs normally returned by captureVisibleTab.
const signature=[137,80,78,71,13,10,26,10];
const concat=arrays=>{const result=new Uint8Array(arrays.reduce((n,a)=>n+a.length,0));let offset=0;for(const a of arrays){result.set(a,offset);offset+=a.length;}return result;};
const stream=async(bytes,kind,format)=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(kind==='decompress'?new DecompressionStream(format):new CompressionStream(format))).arrayBuffer());
const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
export function dataURLBytes(url){
  if(typeof url!=='string'||!url.startsWith('data:image/png;base64,'))throw Error('Ekran görüntüsü PNG olarak alınamadı.');
  const raw=atob(url.slice(url.indexOf(',')+1)),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return bytes;
}
export async function decodePNG(input){
  const bytes=input instanceof Uint8Array?input:new Uint8Array(input);
  if(signature.some((b,i)=>bytes[i]!==b))throw Error('Geçersiz PNG dosyası.');
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  let width=0,height=0,depth=0,type=0,interlace=0,palette=null,alpha=null,offset=8;const idats=[];
  while(offset+12<=bytes.length){
    const n=v.getUint32(offset);if(n>bytes.length-offset-12)throw Error('PNG dosyası eksik.');
    const name=String.fromCharCode(...bytes.subarray(offset+4,offset+8)),data=bytes.subarray(offset+8,offset+8+n);
    if(name==='IHDR'){const h=new DataView(data.buffer,data.byteOffset,data.byteLength);width=h.getUint32(0);height=h.getUint32(4);depth=data[8];type=data[9];interlace=data[12];}
    else if(name==='IDAT')idats.push(data);
    else if(name==='PLTE')palette=data;
    else if(name==='tRNS')alpha=data;
    else if(name==='IEND')break;
    offset+=12+n;
  }
  const channels=({0:1,2:3,3:1,4:2,6:4})[type];
  if(!channels||depth!==8||interlace!==0||width<=0||height<=0||width*height>40000000||!idats.length)throw Error('Desteklenmeyen PNG ekran görüntüsü biçimi.');
  const stride=width*channels,raw=await stream(concat(idats),'decompress','deflate');
  if(raw.length!==(stride+1)*height)throw Error('PNG piksel verisi eksik.');
  const pixels=new Uint8Array(stride*height);
  for(let y=0;y<height;y++){
    const filter=raw[y*(stride+1)],row=y*stride;
    if(filter>4)throw Error('Geçersiz PNG filtresi.');
    for(let x=0;x<stride;x++){
      const a=x>=channels?pixels[row+x-channels]:0,b=y?pixels[row+x-stride]:0,c=y&&x>=channels?pixels[row+x-stride-channels]:0;
      const predictor=filter===0?0:filter===1?a:filter===2?b:filter===3?((a+b)>>1):paeth(a,b,c);
      pixels[row+x]=(raw[y*(stride+1)+1+x]+predictor)&255;
    }
  }
  const gray=new Uint8Array(width*height);
  for(let i=0;i<gray.length;i++){
    const p=i*channels;let value,opacity=255;
    if(type===0||type===4){value=pixels[p];if(type===4)opacity=pixels[p+1];}
    else if(type===3){const k=pixels[p]*3;value=palette?Math.round(.299*palette[k]+.587*palette[k+1]+.114*palette[k+2]):0;opacity=alpha?.[pixels[p]]??255;}
    else {value=Math.round(.299*pixels[p]+.587*pixels[p+1]+.114*pixels[p+2]);if(type===6)opacity=pixels[p+3];}
    gray[i]=Math.round((value*opacity+255*(255-opacity))/255);
  }
  return {width,height,gray};
}
const table=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(name,data){
  const out=new Uint8Array(data.length+12),view=new DataView(out.buffer);view.setUint32(0,data.length);
  for(let i=0;i<4;i++)out[4+i]=name.charCodeAt(i);out.set(data,8);
  let crc=0xffffffff;for(let i=4;i<out.length-4;i++)crc=table[(crc^out[i])&255]^(crc>>>8);view.setUint32(out.length-4,(crc^0xffffffff)>>>0);return out;
}
export async function encodeGrayPNG({width,height,gray}){
  const header=new Uint8Array(13),view=new DataView(header.buffer);view.setUint32(0,width);view.setUint32(4,height);header[8]=8;header[9]=0;
  const scan=new Uint8Array((width+1)*height);for(let y=0;y<height;y++)scan.set(gray.subarray(y*width,(y+1)*width),y*(width+1)+1);
  return concat([Uint8Array.from(signature),chunk('IHDR',header),chunk('IDAT',await stream(scan,'compress','deflate')),chunk('IEND',new Uint8Array())]);
}
export function cropRaster(src,rect){
  const sx=src.width/rect.vw,sy=src.height/rect.vh,m=1;
  const x=Math.max(0,Math.min(src.width-1,Math.floor((rect.x-m)*sx))),y=Math.max(0,Math.min(src.height-1,Math.floor((rect.y-m)*sy)));
  const w=Math.max(1,Math.min(src.width-x,Math.ceil((rect.w+2*m)*sx))),h=Math.max(1,Math.min(src.height-y,Math.ceil((rect.h+2*m)*sy)));
  // Tiny comic lettering needs more samples than ordinary web text.
  const scale=Math.min(6,Math.max(2,170/Math.min(h,50)),Math.max(0.4,2200/Math.max(w,h)));
  const pad=20,iw=Math.max(1,Math.round(w*scale)),ih=Math.max(1,Math.round(h*scale)),width=iw+2*pad,height=ih+2*pad;
  const gray=new Uint8Array(width*height);gray.fill(255);
  for(let j=0;j<ih;j++){const yy=y+Math.min(h-1,Math.max(0,(j+.5)/scale-.5)),y0=Math.floor(yy),y1=Math.min(y+h-1,y0+1),fy=yy-y0;
    for(let i=0;i<iw;i++){const xx=x+Math.min(w-1,Math.max(0,(i+.5)/scale-.5)),x0=Math.floor(xx),x1=Math.min(x+w-1,x0+1),fx=xx-x0;const g=src.gray;gray[(j+pad)*width+i+pad]=Math.round((g[y0*src.width+x0]*(1-fx)+g[y0*src.width+x1]*fx)*(1-fy)+(g[y1*src.width+x0]*(1-fx)+g[y1*src.width+x1]*fx)*fy);}
  }
  return {width,height,gray,pad};
}
export function contrastRaster(src,thresholded,polarity="auto"){
  const {width,height,pad}=src,gray=src.gray.slice(),hist=new Uint32Array(256);let count=0,sum=0,edge=0,nEdge=0;
  for(let y=pad;y<height-pad;y++)for(let x=pad;x<width-pad;x++){const g=gray[y*width+x];hist[g]++;count++;sum+=g;if(x<pad+3||x>=width-pad-3||y<pad+3||y>=height-pad-3){edge+=g;nEdge++;}}
  const invert=polarity==="light-on-dark"||(polarity==="auto"&&sum/Math.max(1,count)<128);let left=0,leftSum=0,best=-1,t=127;
  for(let g=0;g<256;g++){left+=hist[g];leftSum+=g*hist[g];if(!left)continue;const right=count-left;if(!right)break;const d=leftSum/left-(sum-leftSum)/right,score=left*right*d*d;if(score>best){best=score;t=g;}}
  for(let y=pad;y<height-pad;y++)for(let x=pad;x<width-pad;x++){const i=y*width+x;let g=gray[i];if(thresholded)g=g>t?255:0;if(invert)g=255-g;gray[i]=g;}
  return {...src,gray};
}

// Remove connected artwork/bubble outlines from a binarized *selected crop*.
// No expansion beyond the selection and no AI reconstruction of missing text.
export function cleanLettering(src){
  const {width:w,height:h,pad:p}=src,gray=src.gray.slice(),seen=new Uint8Array(gray.length),queue=new Int32Array(gray.length);
  for(let y=p;y<h-p;y++)for(let x=p;x<w-p;x++){
    const start=y*w+x;if(seen[start]||gray[start]>127)continue;
    seen[start]=1;queue[0]=start;let head=0,tail=1,minX=x,maxX=x,minY=y,maxY=y;
    while(head<tail){
      const n=queue[head++],nx=n%w,ny=Math.floor(n/w);
      minX=Math.min(minX,nx);maxX=Math.max(maxX,nx);minY=Math.min(minY,ny);maxY=Math.max(maxY,ny);
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        if(!dx&&!dy)continue;
        const ax=nx+dx,ay=ny+dy;if(ax<p||ax>=w-p||ay<p||ay>=h-p)continue;
        const i=ay*w+ax;if(seen[i]||gray[i]>127)continue;seen[i]=1;queue[tail++]=i;
      }
    }
    const cw=maxX-minX+1,ch=maxY-minY+1,iw=w-2*p,ih=h-2*p;
    const touches=minX===p||maxX===w-p-1||minY===p||maxY===h-p-1;
    // Remove only very large connected borders/artwork, not normal glyphs.
    if((cw>iw*.72&&ch>ih*.62)||(touches&&tail>iw*ih*.14)){
      for(let i=0;i<tail;i++)gray[queue[i]]=255;
    }
  }
  return {...src,gray};
}
// Horizontal projection isolates lines for PSM 7. A line must have enough
// foreground pixels across several adjacent rows; ignore tiny specks.
export function letteringLines(src){
  const {width:w,height:h,pad:p,gray}=src,rows=[];
  const minInk=Math.max(2,Math.round((w-2*p)*.014));
  let start=-1,last=-1;
  for(let y=p;y<h-p;y++){
    let count=0;for(let x=p;x<w-p;x++)if(gray[y*w+x]<128)count++;
    if(count>=minInk){if(start<0)start=y;last=y;}
    else if(start>=0&&y-last>2){if(last-start+1>=5)rows.push([start,last+1]);start=-1;}
  }
  if(start>=0&&last-start+1>=5)rows.push([start,last+1]);
  if(rows.length<2||rows.length>12)return [];
  const typical=rows.map(([a,b])=>b-a).sort((a,b)=>a-b)[Math.floor(rows.length/2)];
  const good=rows.filter(([a,b])=>b-a>=Math.max(5,typical*.5)&&b-a<=typical*2.5);
  // Ensure there are distinct plausible text lines, not merely isolated strokes.
  if(good.length<2||good.length!==rows.length||good.some(([a,b])=>b-a>=(h-2*p)*.76))return [];
  return good.map(([a,b],i)=>{
    const top=Math.max(p,a-(i?Math.min(3,Math.floor((a-good[i-1][1])/2)):3));
    const bottom=Math.min(h-p,b+(i<good.length-1?Math.min(3,Math.floor((good[i+1][0]-b)/2)):3));
    const height=bottom-top+2*p,output=new Uint8Array(w*height);output.fill(255);
    for(let y=top;y<bottom;y++)output.set(gray.subarray(y*w,(y+1)*w),(y-top+p)*w);
    return {width:w,height,gray:output,pad:p};
  });
}
// White speech balloons often sit against dark, textured artwork. Find the
// central connected near-white interior and whiten only the outside region.
// Its row envelopes preserve dark lettering (holes inside the light region).
export function isolateLightBubble(src){
  const {width:w,height:h,pad:p,gray}=src,iw=w-2*p,ih=h-2*p;
  const seen=new Uint8Array(gray.length),q=new Int32Array(gray.length);let best=null,bestCount=0;
  for(let y=p;y<h-p;y++)for(let x=p;x<w-p;x++){
    const start=y*w+x;if(seen[start]||gray[start]<205)continue;
    seen[start]=1;q[0]=start;let head=0,tail=1,minX=x,maxX=x,minY=y,maxY=y;
    while(head<tail){
      const i=q[head++],cx=i%w,cy=Math.floor(i/w);
      minX=Math.min(minX,cx);maxX=Math.max(maxX,cx);minY=Math.min(minY,cy);maxY=Math.max(maxY,cy);
      for(let d=0;d<4;d++){
        const nx=cx+(d===0?-1:d===1?1:0),ny=cy+(d===2?-1:d===3?1:0);
        if(nx<p||nx>=w-p||ny<p||ny>=h-p)continue;
        const j=ny*w+nx;if(seen[j]||gray[j]<205)continue;seen[j]=1;q[tail++]=j;
      }
    }
    if(tail>bestCount&&tail>=iw*ih*.25&&tail<=iw*ih*.95&&minX<w/2&&maxX>w/2&&minY<h/2&&maxY>h/2&&maxX-minX>iw*.45&&maxY-minY>ih*.45){
      best=q.slice(0,tail);bestCount=tail;
    }
  }
  if(!best)return null;
  const left=new Int32Array(h).fill(w),right=new Int32Array(h).fill(-1);
  for(const i of best){const x=i%w,y=Math.floor(i/w);left[y]=Math.min(left[y],x);right[y]=Math.max(right[y],x);}
  const output=new Uint8Array(gray.length);output.fill(255);
  for(let y=p;y<h-p;y++){
    const l=left[y],r=right[y];if(r-l<iw*.18)continue;
    const margin=Math.max(1,Math.round(iw*.004));
    const from=l+margin,to=r-margin+1;
    if(to>from)output.set(gray.subarray(y*w+from,y*w+to),y*w+from);
  }
  return {...src,gray:output};
}
