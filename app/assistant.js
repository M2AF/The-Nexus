(() => {
 const dialog=document.getElementById('settings-dialog');if(!dialog)return;
 const section=document.createElement('section'),heading=document.createElement('h3'),label=document.createElement('label'),checkbox=document.createElement('input'),description=document.createElement('p'),status=document.createElement('p');
 heading.textContent='Nebula assistant';checkbox.type='checkbox';checkbox.id='assistant-enabled';label.append(checkbox,document.createTextNode(' Enable local assistant controls'));
 description.className='muted';description.textContent='Let local assistant apps search your library, launch games, manage favorites, and rescan. Access uses a private local token. Disable this to disconnect assistants.';status.setAttribute('role','status');
 section.append(heading,label,description,status);dialog.append(section);
 const refresh=async()=>{try{const result=await window.nexus.assistantStatus();if(result.error)throw Error(result.error);checkbox.checked=result.enabled;status.textContent=result.enabled?'Local connector ready':'Local connector disabled';}catch(e){status.textContent=e.message;}};
 checkbox.addEventListener('change',async()=>{checkbox.disabled=true;try{const result=await window.nexus.assistantConfigure(checkbox.checked);if(result.error)throw Error(result.error);await refresh();}catch(e){checkbox.checked=!checkbox.checked;status.textContent=e.message;}finally{checkbox.disabled=false;}});
 new MutationObserver(()=>{if(dialog.open)void refresh();}).observe(dialog,{attributes:true,attributeFilter:['open']});void refresh();
})();
