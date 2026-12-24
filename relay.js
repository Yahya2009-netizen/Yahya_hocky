'use strict';
/* Backup route for online play: when two phones cannot connect directly, messages go
   through a free public MQTT broker over a secure WebSocket. A minimal MQTT 3.1.1
   client (QoS 0 only). Public brokers are not private: other people could read them. */
const RELAY_URLS=window.RELAYS||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
function mqttLink(url,topic,onMessage,onReady){
  const enc=new TextEncoder(),dec=new TextDecoder();
  let ws=null,dead=false,pinger=0,retry=0;
  const link={ready:false,
    publish(t,text){if(link.ready&&ws.bufferedAmount<20000)packet(0x30,[str(t),enc.encode(text)])},
    close(){dead=true;link.ready=false;clearInterval(pinger);clearTimeout(retry);if(ws)ws.close()}};
  const str=s=>{const b=enc.encode(s),o=new Uint8Array(b.length+2);o[0]=b.length>>8;o[1]=b.length&255;o.set(b,2);return o};
  function packet(type,parts){
    if(!ws||ws.readyState!==1)return;
    let len=parts.reduce((a,p)=>a+p.length,0);const head=[type];
    do{let d=len%128;len=Math.floor(len/128);if(len)d|=128;head.push(d)}while(len);
    const out=new Uint8Array(head.length+parts.reduce((a,p)=>a+p.length,0));out.set(head);
    let at=head.length;for(const p of parts){out.set(p,at);at+=p.length}
    ws.send(out);
  }
  let buf=new Uint8Array(0);
  function read(chunk){
    const n=new Uint8Array(buf.length+chunk.length);n.set(buf);n.set(chunk,buf.length);buf=n;
    for(;;){
      let i=1,len=0,mult=1,b;
      do{if(i>=buf.length||i>4)return;b=buf[i++];len+=(b&127)*mult;mult*=128}while(b&128);
      if(buf.length<i+len)return;
      const type=buf[0]>>4,body=buf.subarray(i,i+len);buf=buf.slice(i+len);
      if(type===2&&body[1]===0)packet(0x82,[new Uint8Array([0,1]),str(topic),new Uint8Array([0])]);
      else if(type===9){link.ready=true;onReady(link)}
      else if(type===3){const tl=body[0]<<8|body[1];if(tl+2<=body.length)onMessage(dec.decode(body.subarray(2+tl)),link)}
    }
  }
  function open(){
    if(dead)return;
    buf=new Uint8Array(0);
    try{ws=new WebSocket(url,'mqtt')}catch(e){retry=setTimeout(open,3000);return}
    ws.binaryType='arraybuffer';
    ws.onopen=()=>packet(0x10,[str('MQTT'),new Uint8Array([4,2,0,30]),str('yh'+Math.random().toString(36).slice(2,14))]);
    ws.onmessage=e=>read(new Uint8Array(e.data));
    ws.onclose=()=>{link.ready=false;clearInterval(pinger);if(!dead)retry=setTimeout(open,2000)};
    clearInterval(pinger);pinger=setInterval(()=>packet(0xC0,[]),20000);
  }
  open();return link;
}
/* looks like a PeerJS connection, so the game treats both routes the same way */
function relayConnection(link,target,myId,metadata){
  const handlers={},waiting={},timers={},sentAt={};
  const c={open:false,relay:true,metadata,link,
    on(ev,fn){handlers[ev]=fn},
    emit(ev,x){if(handlers[ev])handlers[ev](x)},
    send(d){
      if(d.t!=='s'&&d.t!=='m')return post(d);
      /* positions: at most about 30 a second, keeping the newest and every sound event */
      if(d.f&&waiting[d.t])d.f=(waiting[d.t].f||[]).concat(d.f);
      waiting[d.t]=d;
      if(!timers[d.t])timers[d.t]=setTimeout(()=>{timers[d.t]=0;const x=waiting[d.t];waiting[d.t]=null;if(x&&c.open)post(x)},
        Math.max(0,33-(performance.now()-(sentAt[d.t]||0))));
    },
    close(){if(!c.open)return;link.publish(target,JSON.stringify({id:myId,k:'close'}));c.open=false;c.emit('close')}
  };
  function post(d){sentAt[d.t]=performance.now();link.publish(target,JSON.stringify({id:myId,k:'data',d}))}
  return c;
}
