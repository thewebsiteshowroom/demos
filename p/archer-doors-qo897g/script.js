(function(){
  var bar=document.getElementById('previewBar');
  document.getElementById('dismissBar').addEventListener('click',function(){bar.classList.add('hidden');});
  var t=document.getElementById('navToggle'),n=document.getElementById('siteNav');
  t.addEventListener('click',function(){var o=n.classList.toggle('open');t.setAttribute('aria-expanded',o);});
  n.addEventListener('click',function(e){if(e.target.tagName==='A'){n.classList.remove('open');t.setAttribute('aria-expanded','false');}});
  document.getElementById('enquiry').addEventListener('submit',function(e){
    e.preventDefault();
    var m=document.getElementById('formMsg');
    m.textContent='Thanks – this is a sample preview, so nothing has been sent.';
  });
})();
