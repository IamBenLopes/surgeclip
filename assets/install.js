document.querySelector('#copysetup').addEventListener('click', async function() {
  const t=document.querySelector('#installtext'), result=document.querySelector('#copyresult');
  try{await navigator.clipboard.writeText(t.value); result.textContent='Copied. Paste it into Claude Code.'}
  catch{t.closest('details').open=true; t.focus(); t.select();result.textContent='Select Copy from the menu or press Ctrl+C.'}
});
