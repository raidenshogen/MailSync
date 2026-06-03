let config = { 
  mode: 'scroll', 
  direction: 'vertical', 
  interval: 3000, 
  currentPage: 1, 
  maxPages: 100, 
  selector: '' 
};
let active = false;

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'initialize') {
    config = { ...config, ...request.config };
    sendResponse({ status: 'initialized' });
  } else if (request.action === 'run') {
    active = true;
    runLoop();
    sendResponse({ status: 'running' });
  } else if (request.action === 'pause') {
    active = false;
    sendResponse({ status: 'paused' });
  }
  return true;
});

async function runLoop() {
  if (!active) return;
  chrome.runtime.sendMessage({ action: 'capturePage', pageNum: config.currentPage });
  
  if (config.currentPage >= config.maxPages) {
    active = false;
    return;
  }

  console.log(`Advancing from page ${config.currentPage}...`);
  
  // Navigation Delay - ensuring capture message is handled
  await new Promise(r => setTimeout(r, 200));

  if (config.mode === 'scroll') {
    const scrollAmountY = (config.direction === 'vertical') ? window.innerHeight : 0;
    const scrollAmountX = (config.direction === 'ltr') ? window.innerWidth : (config.direction === 'rtl') ? -window.innerWidth : 0;
    
    const oldX = window.scrollX;
    const oldY = window.scrollY;
    window.scrollBy(scrollAmountX, scrollAmountY);
    
    if (window.scrollX === oldX && window.scrollY === oldY) {
        console.log("Window scroll failed, targeting scrollable elements...");
        const elements = Array.from(document.querySelectorAll('*'));
        let bestMatch = null;
        let maxScore = 0;
        elements.forEach(el => {
            const style = window.getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') return;
            const isY = el.scrollHeight > el.clientHeight + 1;
            const isX = el.scrollWidth > el.clientWidth + 1;
            const relevant = (config.direction === 'vertical') ? isY : isX;
            if (relevant) {
                const rect = el.getBoundingClientRect();
                const visibleArea = Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0)) * 
                                   Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
                const score = visibleArea * (el.scrollHeight + el.scrollWidth);
                if (score > maxScore) {
                    maxScore = score;
                    bestMatch = el;
                }
            }
        });
        if (bestMatch) {
            console.log("Scrolling element:", bestMatch);
            bestMatch.scrollBy(scrollAmountX, scrollAmountY);
        }
    }
  } else if (config.mode === 'click') {
    let handled = false;
    if (config.selector) {
        const btn = document.querySelector(config.selector);
        if (btn) {
            console.log("Button found, triggering clicks...");
            const events = ['mousedown', 'mouseup', 'click'];
            events.forEach(evType => {
                btn.dispatchEvent(new MouseEvent(evType, { view: window, bubbles: true, cancelable: true, buttons: 1 }));
            });
            const sub = btn.querySelector('img, span');
            if (sub) sub.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            handled = true;
        }
    }

    // Fallback: Keyboard arrow keys (often works if button click fails or selector is wrong)
    if (!handled) {
        console.log("No button found, falling back to keyboard navigation...");
        const key = config.direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
        const ev = new KeyboardEvent('keydown', { key, keyCode: (key === 'ArrowLeft' ? 37 : 39), bubbles: true });
        document.dispatchEvent(ev);
        window.dispatchEvent(ev);
    }
  }

  config.currentPage++;
  setTimeout(runLoop, config.interval);
}