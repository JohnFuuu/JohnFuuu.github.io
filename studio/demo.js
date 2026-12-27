(() => {
  const apply = mode => {
    document.documentElement.dataset.mode=mode
    window.dispatchEvent(new Event('resize'))
  }
  let mode = matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'
  try { mode=localStorage.getItem('jf-mode')||mode } catch {}
  apply(mode)
  addEventListener('message',event=>{
    if(event.origin===location.origin && event.source===parent && ['light','dark'].includes(event.data?.journalMode))apply(event.data.journalMode)
  })
  if(window.frameElement) {
    const main = document.querySelector('main')
    new ResizeObserver(()=>{window.frameElement.style.height=Math.ceil(main.getBoundingClientRect().height+2)+'px'}).observe(main)
  }
})()
