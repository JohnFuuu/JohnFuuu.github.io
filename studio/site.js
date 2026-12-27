(() => {
  const $ = selector => document.querySelector(selector)
  const mode = $('.mode')
  const root = document.documentElement
  const system = matchMedia('(prefers-color-scheme: dark)')
  function setMode(value) {
    root.dataset.mode = value
    mode.setAttribute('aria-pressed',String(value==='dark'))
    $('#comments iframe.utterances-frame')?.contentWindow?.postMessage(
      {type:'set-theme',theme:'github-'+value}, 'https://utteranc.es')
    for (const frame of document.querySelectorAll('iframe[src^="/"]')) {
      frame.contentWindow?.postMessage({journalMode:value},location.origin)
    }
  }
  mode.onclick = () => {
    setMode(root.dataset.mode==='dark'?'light':'dark')
    try { localStorage.setItem('jf-mode',root.dataset.mode) } catch {}
  }
  setMode(root.dataset.mode || 'light')
  system.addEventListener('change',e=>{
    try { if(!localStorage.getItem('jf-mode'))setMode(e.matches?'dark':'light') } catch {}
  })
  const placeholder = $('#comments script[data-src]')
  if (placeholder) {
    const loadComments = () => {
      const script = document.createElement('script')
      for (const name of ['repo','issue-term','crossorigin','label']) {
        if (placeholder.hasAttribute(name)) script.setAttribute(name,placeholder.getAttribute(name))
      }
      script.setAttribute('theme','github-'+root.dataset.mode)
      script.async=true
      script.src=placeholder.dataset.src
      script.onerror=()=>{
        const info=$('#comments .comment-info')
        info.firstChild.textContent=root.lang.startsWith('zh')?'评论加载失败，请前往 GitHub 查看。 ':'Comments couldn’t load. Try GitHub instead. '
      }
      placeholder.replaceWith(script)
    }
    if (!window.IntersectionObserver || location.hash==='#comments' || new URLSearchParams(location.search).has('utterances')) {
      loadComments()
    } else {
      const observer=new IntersectionObserver(entries=>{
        if(entries.some(entry=>entry.isIntersecting)) {
          observer.disconnect()
          loadComments()
        }
      },{rootMargin:'400px'})
      observer.observe($('#comments'))
    }
  }
  const clock = $('#clock')
  if(clock) {
    const format = new Intl.DateTimeFormat('en-NZ',{timeZone:'Pacific/Auckland',hour:'2-digit',minute:'2-digit',hour12:false})
    const tick = ()=>clock.textContent=format.format(new Date())
    tick()
    setInterval(tick,15000)
  }
  const progress = $('#progress')
  if(progress) {
    const article = $('.article')
    const update = ()=>{
      const bounds=article.getBoundingClientRect()
      progress.style.transform='scaleX('+Math.min(1,Math.max(0,-bounds.top/Math.max(1,bounds.height-innerHeight)))+')'
    }
    new ResizeObserver(update).observe(article)
    addEventListener('scroll',update,{passive:true})
    addEventListener('resize',update)
    update()
  }
  addEventListener('keydown',e=>{
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k' && $('.navbar-main .search')) {
      e.preventDefault()
      $('.navbar-main .search').click()
    }
  })
  const photos = [...document.querySelectorAll('[data-photo]')]
  if(photos.length && typeof HTMLDialogElement!=='undefined') {
    const dialog=document.createElement('dialog')
    dialog.className='viewer'
    dialog.setAttribute('aria-label','Photography')
    dialog.innerHTML='<img alt=""><div><button aria-label="Previous photo">‹</button><span aria-live="polite"></span><button aria-label="Next photo">›</button><button aria-label="Close">×</button></div>'
    document.body.append(dialog)
    let index=0
    function show(n) {
      index=(n+photos.length)%photos.length
      const photo=photos[index]
      dialog.querySelector('img').src=photo.href
      dialog.querySelector('img').alt=photo.querySelector('img').alt
      dialog.querySelector('span').textContent=photo.textContent
    }
    const [prev,next,close]=dialog.querySelectorAll('button')
    prev.onclick=()=>show(index-1)
    next.onclick=()=>show(index+1)
    close.onclick=()=>dialog.close()
    dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
    dialog.onkeydown=e=>{
      if(e.key==='ArrowLeft')prev.click()
      if(e.key==='ArrowRight')next.click()
    }
    photos.forEach((photo,i)=>photo.onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey)return
      e.preventDefault()
      show(i)
      dialog.showModal()
    })
  }
  const ring=$('#ring')
  if(!ring)return
  const button=$('#ring button')
  const colors=['#2185c0','#149879','#c57728','#a562d7']
  const name=i=>'ABCD'[i]
  const keys=Array.from({length:24},(_,i)=>i*15+7.5)
  const owner=(angle,nodes)=>nodes.findIndex(deg=>deg>=angle)===-1?0:nodes.findIndex(deg=>deg>=angle)
  const start=[0,120,240]
  const extra=[...start,315]
  function draw(added) {
    const nodes=added?extra:start
    const counts=nodes.map(()=>0)
    let moved=0
    const point=(angle,r)=>[160+r*Math.sin(angle*Math.PI/180),160-r*Math.cos(angle*Math.PI/180)]
    const dots=keys.map(angle=>{
      const i=owner(angle,nodes)
      counts[i]++
      const changed=i!==owner(angle,start)
      if(changed)moved++
      const [x,y]=point(angle,115)
      return `<circle cx="${x}" cy="${y}" r="${changed?8:5}" fill="${colors[i]}"/>`
    })
    const labels=nodes.map((angle,i)=>{
      const [x,y]=point(angle,143)
      return `<text x="${x}" y="${y+5}" text-anchor="middle" fill="currentColor" font-weight="bold">${name(i)}</text>
        <path transform="rotate(${angle} 160 160)" d="M154 45l6-7 6 7-6 7Z" fill="${colors[i]}"/>`
    })
    $('#ring svg').innerHTML='<circle cx="160" cy="160" r="115" fill="none" stroke="var(--line)" stroke-width="3"/>'+dots.join('')+labels.join('')+
      '<text x="160" y="158" text-anchor="middle" fill="currentColor" font-size="27">24 keys</text><text x="160" y="184" text-anchor="middle" fill="currentColor">Clockwise ↻</text>'
    $('#ring ul').innerHTML=counts.map((count,i)=>`<li><span style="color:${colors[i]}">●</span> Server ${name(i)} · ${count} keys</li>`).join('')
    $('#ring [aria-live]').textContent=added?`${moved} keys moved from A to D. ${24-moved} stayed put.`:'Three servers share 24 keys equally.'
    button.textContent=added?'Remove server D':'Add server D'
    button.setAttribute('aria-pressed',String(added))
  }
  button.onclick=()=>draw(button.getAttribute('aria-pressed')!=='true')
  draw(false)
})()
