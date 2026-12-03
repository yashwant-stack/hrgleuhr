// The link's secret sits after "#", so it is never sent to the server in the page address or kept in history.
const token=location.hash.slice(1);history.replaceState(null,'',location.pathname);
const el=id=>document.getElementById(id);
async function call(payload={}){const r=await fetch('/api/password-link',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,...payload})});const d=await r.json();if(!r.ok)throw Error(d.error);return d;}
function showMessage(text,error=false){el('message').textContent=text;el('message').classList.toggle('error',error);}
call().then(d=>{
 el('title').textContent=d.newAccount?'Welcome to the Gleuhr HR Portal':'Choose a new password';
 el('intro').textContent=d.newAccount?'Your account is ready. Set a password to sign in.':'Set a new password for your account.';
 el('email').textContent=d.email;el('role').textContent=d.role==='admin'?'HR / Admin':'Trainer';el('account').hidden=false;
 el('fullName').value=d.name||'';el('passwordForm').hidden=false;
}).catch(e=>{el('title').textContent='This link cannot be used';el('intro').textContent='';el('help').hidden=true;showMessage(e.message,true);el('signIn').hidden=false;});
el('passwordForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 if(f.get('password')!==f.get('repeat')){showMessage('The two passwords do not match.',true);return;}
 const b=el('submit');b.disabled=true;b.textContent='Saving…';
 try{const d=await call({submit:true,name:f.get('name'),password:f.get('password')});el('passwordForm').hidden=true;el('title').textContent='Password saved';el('intro').textContent='';showMessage('You can now sign in with '+d.email+' and your new password.');el('signIn').hidden=false;}
 catch(error){showMessage(error.message,true);}
 finally{b.disabled=false;b.textContent='Save password →';}
};
