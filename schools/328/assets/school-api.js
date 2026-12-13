/* AIQ School online gateway v1. No credentials, explicit online consent in concierge UI. */
(function(){'use strict';
 const origin=location.origin;
 const allowed=['https://aiqbase.app','https://www.aiqbase.app','https://localhost','capacitor://localhost'];
 const enabled=allowed.includes(origin);
 const gateway='https://school-api.aiqbase.app';
 async function request(endpoint,body){
  if(!enabled||!['publication','school-assistant'].includes(endpoint))throw Error('School gateway unavailable');
  const post=endpoint==='school-assistant';if(post!==!!body)throw Error('Invalid method');
  const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),post?45000:5000);
  try{const response=await fetch(gateway+'/schools/328/api/'+endpoint,{method:post?'POST':'GET',...(post?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});
   if(!response.ok||!/^application\/json(?:;|$)/i.test(response.headers.get('content-type')||''))throw Error('School gateway response unavailable');
   const data=await response.json();if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid response');return data;
  }finally{clearTimeout(timer)}
 }
 window.AIQSchoolAPI=Object.freeze({enabled,request});
})();
