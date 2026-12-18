/* Hero carousel (reads hero_carousel_images from Supabase) */
    (function(){
      let RADI_CAROUSEL_IMAGES = [
        { src: "https://ipjhnynottehhzukbhje.supabase.co/storage/v1/object/public/property-media/1789073621051_92rcy.jpg", alt: "من معرض شركة المحتسب وعرفة (الراضي)" }
      ];

      const AUTOPLAY_DELAY = 4500;
      const TRANSITION_MS  = 550;
      const SWIPE_THRESHOLD = 40;

      const root  = document.getElementById('radiHeroCarousel');
      const track = document.getElementById('radiHeroTrack');
      const dotsWrap = document.getElementById('radiHeroDots');
      if(!root || !track || !dotsWrap) return;

      async function loadImagesFromDB(){
        for(let attempt = 0; attempt < 2; attempt++){
          try{
            if(typeof sb === 'undefined') return;
            const { data, error } = await sb
              .from('hero_carousel_images')
              .select('image_url, caption')
              .eq('is_active', true)
              .order('sort_order', { ascending: true })
              .order('created_at', { ascending: false });
            if(!error && Array.isArray(data) && data.length){
              RADI_CAROUSEL_IMAGES = data.map(row => ({ src: row.image_url, alt: row.caption || '' }));
              return;
            }
            if(!error) return;
          }catch(err){}
          if(attempt === 0) await new Promise(r => setTimeout(r, 1200));
        }
      }

      let total = RADI_CAROUSEL_IMAGES.length;
      let realIndex = 0;
      let pos = 1;
      let autoplayTimer = null;
      let resumeTimer = null;
      let isDragging = false;
      let startX = 0;
      let currentTranslate = 0;
      let widthPx = root.clientWidth || 1;

      function buildSlides(){
        track.innerHTML = '';
        const seq = [RADI_CAROUSEL_IMAGES[total - 1], ...RADI_CAROUSEL_IMAGES, RADI_CAROUSEL_IMAGES[0]];
        seq.forEach((img, i) => {
          const slide = document.createElement('div');
          slide.className = 'radi-hero-slide';
          const el = document.createElement('img');
          el.src = img.src;
          el.alt = img.alt || '';
          el.loading = i <= 2 ? 'eager' : 'lazy';
          el.draggable = false;
          el.addEventListener('error', function onErr(){
            if(!el.dataset.retried){
              el.dataset.retried = '1';
              setTimeout(() => { el.src = img.src + (img.src.includes('?') ? '&' : '?') + 'retry=' + Date.now(); }, 1200);
            } else {
              slide.classList.add('radi-hero-fallback');
            }
          });
          slide.appendChild(el);
          track.appendChild(slide);
        });
      }

      function buildDots(){
        dotsWrap.innerHTML = '';
        for(let i=0;i<total;i++){
          const dot = document.createElement('button');
          dot.className = 'radi-hero-dot' + (i===0 ? ' active' : '');
          dot.setAttribute('aria-label', 'الانتقال إلى الصورة ' + (i+1));
          dot.addEventListener('click', () => goToSlide(i));
          dotsWrap.appendChild(dot);
        }
      }

      function updateDots(){
        [...dotsWrap.children].forEach((d,i)=> d.classList.toggle('active', i===realIndex));
      }

      function setTrackPosition(withTransition){
        track.classList.toggle('radi-no-transition', !withTransition);
        track.style.transform = `translateX(${ -pos * 100 }%)`;
      }

      function goToPos(newPos, withTransition){
        pos = newPos;
        setTrackPosition(withTransition);
      }

      function goToSlide(index){
        realIndex = ((index % total) + total) % total;
        goToPos(realIndex + 1, true);
        updateDots();
        restartAutoplay();
      }

      function settleIfOnClone(){
        if(pos === total + 1){
          pos = 1;
          setTrackPosition(false);
          void track.offsetWidth;
        } else if(pos === 0){
          pos = total;
          setTrackPosition(false);
          void track.offsetWidth;
        }
      }

      function nextSlide(){
        settleIfOnClone();
        pos += 1;
        setTrackPosition(true);
        realIndex = (realIndex + 1) % total;
        updateDots();
        scheduleBoundaryCorrection();
      }

      function prevSlide(){
        settleIfOnClone();
        pos -= 1;
        setTrackPosition(true);
        realIndex = (realIndex - 1 + total) % total;
        updateDots();
        scheduleBoundaryCorrection();
      }

      let correctionTimer = null;
      function applyBoundaryCorrection(){
        clearTimeout(correctionTimer);
        correctionTimer = null;
        if(pos === total + 1){
          goToPos(1, false);
        } else if(pos === 0){
          goToPos(total, false);
        }
      }
      function scheduleBoundaryCorrection(){
        clearTimeout(correctionTimer);
        correctionTimer = setTimeout(applyBoundaryCorrection, TRANSITION_MS + 80);
      }
      track.addEventListener('transitionend', applyBoundaryCorrection);

      function startAutoplay(){
        stopAutoplay();
        autoplayTimer = setInterval(nextSlide, AUTOPLAY_DELAY);
      }
      function stopAutoplay(){
        if(autoplayTimer) clearInterval(autoplayTimer);
        autoplayTimer = null;
      }
      function restartAutoplay(){
        stopAutoplay();
        clearTimeout(resumeTimer);
        startAutoplay();
      }
      function pauseThenResume(){
        stopAutoplay();
        clearTimeout(resumeTimer);
        resumeTimer = setTimeout(startAutoplay, AUTOPLAY_DELAY);
      }

      function onDragStart(clientX){
        isDragging = true;
        startX = clientX;
        widthPx = root.clientWidth || 1;
        track.classList.add('radi-no-transition');
        stopAutoplay();
        clearTimeout(resumeTimer);
      }
      function onDragMove(clientX){
        if(!isDragging) return;
        const deltaPx = clientX - startX;
        let deltaPercent = (deltaPx / widthPx) * 100;
        if(deltaPercent > 100) deltaPercent = 100;
        if(deltaPercent < -100) deltaPercent = -100;
        let translate = -(pos * 100) + deltaPercent;
        const minTranslate = -((total + 1) * 100);
        if(translate > 0) translate = 0;
        if(translate < minTranslate) translate = minTranslate;
        currentTranslate = translate;
        track.style.transform = `translateX(${currentTranslate}%)`;
      }
      function onDragEnd(clientX){
        if(!isDragging) return;
        isDragging = false;
        const deltaPx = clientX - startX;
        track.classList.remove('radi-no-transition');
        if(deltaPx <= -SWIPE_THRESHOLD){
          nextSlide();
        } else if(deltaPx >= SWIPE_THRESHOLD){
          prevSlide();
        } else {
          setTrackPosition(true);
        }
        pauseThenResume();
      }

      let touchStartY = 0;
      let horizontalDragLocked = false;

      root.addEventListener('touchstart', e => {
        const t = e.touches[0];
        touchStartY = t.clientY;
        horizontalDragLocked = false;
        onDragStart(t.clientX);
      }, {passive:true});

      root.addEventListener('touchmove', e => {
        const t = e.touches[0];
        const dx = t.clientX - startX;
        const dy = t.clientY - touchStartY;
        if(!horizontalDragLocked){
          if(Math.abs(dx) > Math.abs(dy) + 4){
            horizontalDragLocked = true;
          } else if(Math.abs(dy) > Math.abs(dx) + 4){
            if(isDragging){
              isDragging = false;
              track.classList.remove('radi-no-transition');
              setTrackPosition(true);
              pauseThenResume();
            }
            return;
          } else {
            return;
          }
        }
        if(horizontalDragLocked){
          if(e.cancelable) e.preventDefault();
          onDragMove(t.clientX);
        }
      }, {passive:false});

      root.addEventListener('touchend', e => onDragEnd(e.changedTouches[0].clientX));
      root.addEventListener('touchcancel', e => onDragEnd(startX));

      let mouseDown = false;
      root.addEventListener('mousedown', e => { mouseDown = true; onDragStart(e.clientX); });
      window.addEventListener('mousemove', e => { if(mouseDown) onDragMove(e.clientX); });
      window.addEventListener('mouseup', e => { if(mouseDown){ mouseDown = false; onDragEnd(e.clientX); } });
      root.addEventListener('mouseleave', () => { if(mouseDown){ mouseDown = false; onDragEnd(startX); } });

      window.addEventListener('resize', () => { widthPx = root.clientWidth || 1; });

      function initSlider(){
        if(isDragging){ setTimeout(initSlider, 300); return; }
        total = RADI_CAROUSEL_IMAGES.length;
        if(!total) return;
        realIndex = 0;
        buildSlides();
        buildDots();
        goToPos(1, false);
        updateDots();
        restartAutoplay();
      }
      initSlider();
      loadImagesFromDB().then(initSlider);
    })();
