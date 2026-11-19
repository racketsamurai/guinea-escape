export function frameSeconds(milliseconds,gameId,resumed=false){
  if(resumed||!Number.isFinite(milliseconds))return 0;
  const seconds=Math.max(0,milliseconds/1000);
  return gameId==='seed'?seconds:Math.min(seconds,.05);
}
