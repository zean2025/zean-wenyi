// Coalesce input bursts into one update per paint and suppress follower feedback.
export function createScrollScheduler({source,preview,read,write,translate,enabled,requestFrame,cancelFrame}){
 let driver=null,pending=null,frame=null;const expected=new Map();
 function flush(){frame=null;const origin=pending;pending=null;if(!origin||!enabled()||origin!==driver)return;const target=origin===source?preview:source;const value=translate(origin,read(origin));if(!Number.isFinite(value)||Math.abs(read(target)-value)<.75)return;expected.set(target,value);write(target,value);}
 return {
  takeControl(origin){driver=origin;expected.delete(origin);},
  onScroll(origin){const value=read(origin),programmed=expected.get(origin);if(programmed!=null&&Math.abs(programmed-value)<1.5){expected.delete(origin);return;}if(!enabled())return;if(driver&&driver!==origin)return;driver=origin;pending=origin;if(frame===null)frame=requestFrame(flush);},
  jump(target,value){pending=null;if(frame!==null){cancelFrame(frame);frame=null;}driver=target===source?preview:source;expected.set(target,value);write(target,value);},
  stop(){pending=null;driver=null;expected.clear();if(frame!==null){cancelFrame(frame);frame=null;}}
 };
}
