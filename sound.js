// Adapted from Banana Game 3
const audioDemo=new Audio();let soundEpoch=0,cancelClip,audioQueue=Promise.resolve(),inAudioQueue=0;
function stopAudio(){
  soundEpoch++;
  audioDemo.pause();
  cancelClip?.(false);
  audioQueue=Promise.resolve();
  inAudioQueue=0;
}
function playDemo(file,volume=.72,optional=false,onPlaying){
  
  if(optional && inAudioQueue)return Promise.resolve(false);
  const epoch=soundEpoch;
  inAudioQueue++;
  const current=audioQueue.then(()=>{
    if(epoch!==soundEpoch)return false;
    return new Promise(resolve=>{
      let settled=false;
      const finish=ok=>{
        if(settled)return;
        settled=true;
        clearTimeout(timeout);
        audioDemo.removeEventListener('ended',end);
        audioDemo.removeEventListener('error',error);
        audioDemo.removeEventListener('playing',playing);
        if(cancelClip===finish)cancelClip=null;
        resolve(ok);
      };
      const end=()=>finish(true), error=()=>finish(false);
      const timeout=setTimeout(()=>{audioDemo.pause();finish(false);},5000);
      const playing=()=>{clearTimeout(timeout);onPlaying?.();};
      cancelClip=finish;
      audioDemo.addEventListener('ended',end);
      audioDemo.addEventListener('error',error);
      audioDemo.addEventListener('playing',playing,{once:true});
      audioDemo.src=lesson.audio[file].path;
      audioDemo.volume=volume;
      if(epoch===soundEpoch)audioDemo.play().catch(error);
    });
  });
  audioQueue=current.finally(()=>{if(epoch===soundEpoch)inAudioQueue--;});
  return current;
}
